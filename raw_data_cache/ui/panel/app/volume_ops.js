import { VOLUME_COVER_EXTRA_KEY, VOLUME_EXTRA_KEY, VOLUME_MSG_NAME } from "../core/constants.js";
import { buildMessageFingerprint, buildSwipeExtraUpdatePayload, buildVolumeSummaryPrompt, computeAutoVolumeBatch, extractRecapInnerText, extractVolumeSourceMessages, formatVolumeRecapMessage, generateVolumeId, getMessageVolumeCoverId, isMessageHiddenFlag, isVolumeMessage, isVolumesModuleEnabled, normalizeVolumeApiConfig, resolveAnchoredVolumeTargets, scanChatVolumes } from "../core/memory/index.js";
import { normalizeRegexList, resolveSummaryDepthConfig } from "../core/regex.js";
import { collectVolumeHostContext, executeVolumeSummaryGeneration, isHostGenerating, loadMemoryPrefs, resolveActiveChatId, resolveChatMessagesApi, resolveGenerateRawApi, resolvePresetApi, resolveRegexApi, resolveVolumeGenHelpers } from "../host/adapters.js";

// Volume summary insertion, swipe-safe hiding/rollback, and automatic batch trigger.
function createVolumeOps(deps) {
  const { store, queues, getUi, onMemoryRefresh } = deps;

  function readPresetMemoryDepth(preset) {
    const regexApi = resolveRegexApi();
    let liveList = [];
    if (regexApi && regexApi.getTavernRegexes) {
      try {
        const res = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
        if (Array.isArray(res)) liveList = res;
      } catch (e) {}
    }
    const presetScripts = (preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts))
      ? preset.extensions.regex_scripts
      : [];
    const normalized = normalizeRegexList(liveList.length ? liveList : presetScripts);
    return resolveSummaryDepthConfig(normalized).memoryDepth;
  }

  function loadAllChatMessagesWithSwipesSafe(chatApi) {
    if (!chatApi || !chatApi.getChatMessages) return null;
    try {
      const lastId = chatApi.getLastMessageId ? chatApi.getLastMessageId() : -1;
      if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) return [];
      const res = chatApi.getChatMessages("0-" + lastId, { include_swipes: true });
      return Array.isArray(res) ? res : [];
    } catch (e) {
      return null;
    }
  }

  function loadAllChatMessagesPlainSafe(chatApi) {
    if (!chatApi || !chatApi.getChatMessages) return null;
    try {
      const lastId = chatApi.getLastMessageId ? chatApi.getLastMessageId() : -1;
      if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) return [];
      const res = chatApi.getChatMessages("0-" + lastId);
      return Array.isArray(res) ? res : [];
    } catch (e) {
      return null;
    }
  }

  function commitVolumeOperation(taskFn) {
    return queues.runVolumeOp(async function () {
      let outcome;
      try {
        outcome = await taskFn();
      } catch (err) {
        outcome = { ok: false, error: "总结操作失败：" + (err && err.message ? err.message : String(err)) };
      }
      const ui = getUi();
      if (outcome && outcome.ok === false && outcome.error && !store.isCleaned() && ui && ui.showToast) {
        ui.showToast(outcome.error, true);
      }
      return outcome || { ok: false, error: "操作未执行" };
    });
  }

  function commitNewVolumeFloor(params) {
    const p = params && typeof params === "object" ? params : {};
    return commitVolumeOperation(async function () {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.createChatMessages) {
        return { ok: false, error: "未检测到酒馆助手 createChatMessages 接口，请确认版本" };
      }
      const chatState = resolveActiveChatId();
      if (chatState.known && !chatState.chatId) {
        return { ok: false, error: "当前未打开聊天会话，操作已取消" };
      }
      if (p.expectedChatId !== undefined && p.expectedChatId !== null && chatState.known && chatState.chatId !== p.expectedChatId) {
        return { ok: false, error: "聊天会话已切换，操作已取消" };
      }
      const plainMsgs = loadAllChatMessagesPlainSafe(chatApi);
      if (!Array.isArray(plainMsgs) || !plainMsgs.length) {
        return { ok: false, error: "读取聊天记录失败或当前无消息" };
      }
      const scan = scanChatVolumes(plainMsgs);
      const volId = generateVolumeId(scan.volumes);
      const cleanTitle = String(p.title || "").replace(/[\r\n]+/g, " ").trim() || ("第 " + scan.nextVolumeSeq + " 卷");
      const formattedMsg = formatVolumeRecapMessage(cleanTitle, p.text, p.keywords);

      let targetIds;
      if (Array.isArray(p.targetFingerprints) && p.targetFingerprints.length > 0) {
        const resolved = resolveAnchoredVolumeTargets(plainMsgs, p.targetFingerprints);
        if (!resolved.ok) {
          return { ok: false, error: resolved.error };
        }
        targetIds = resolved.targetIds;
      } else if (Array.isArray(p.targetMessageIds) && p.targetMessageIds.length > 0) {
        targetIds = p.targetMessageIds.slice().sort(function (a, b) { return a - b; });
      } else {
        targetIds = plainMsgs.filter(function (m, idx) {
          if (!m || isVolumeMessage(m) || isMessageHiddenFlag(m)) return false;
          const mid = (typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
          return mid >= p.startFloor && mid <= p.endFloor;
        }).map(function (m, idx) {
          return (typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
        });
      }

      const insertBefore = targetIds.length > 0 ? (targetIds[targetIds.length - 1] + 1) : (Math.floor(Number(p.endFloor) || 0) + 1);
      const shouldHide = p.hideFloors !== false;
      const hiddenRollback = [];
      const markUpdates = [];

      if (targetIds.length > 0) {
        const swipeMsgs = loadAllChatMessagesWithSwipesSafe(chatApi) || [];
        const swipeById = {};
        swipeMsgs.forEach(function (sm, idx) {
          const mid = (sm && typeof sm.message_id === "number" && isFinite(sm.message_id)) ? Math.floor(sm.message_id) : idx;
          swipeById[mid] = sm;
        });
        const plainById = {};
        plainMsgs.forEach(function (pm, idx) {
          const mid = (pm && typeof pm.message_id === "number" && isFinite(pm.message_id)) ? Math.floor(pm.message_id) : idx;
          plainById[mid] = pm;
        });
        targetIds.forEach(function (tid) {
          const srcMsg = swipeById[tid] || plainById[tid];
          if (!srcMsg || isVolumeMessage(srcMsg)) return;
          const prevHidden = Boolean(plainById[tid] && (plainById[tid].is_hidden || plainById[tid].is_system));
          if (prevHidden) return;
          const prevCoverId = getMessageVolumeCoverId(srcMsg);
          const upd = buildSwipeExtraUpdatePayload(srcMsg, function (info) {
            info[VOLUME_COVER_EXTRA_KEY] = volId;
          }, shouldHide ? true : prevHidden);
          if (upd) {
            markUpdates.push(upd);
            const revert = buildSwipeExtraUpdatePayload(srcMsg, function (info) {
              if (prevCoverId) {
                info[VOLUME_COVER_EXTRA_KEY] = prevCoverId;
              } else {
                delete info[VOLUME_COVER_EXTRA_KEY];
              }
            }, prevHidden);
            if (revert) hiddenRollback.push(revert);
          }
        });
      }

      store.beginSelfUpdate();
      try {
        if (markUpdates.length > 0) {
          await Promise.resolve(chatApi.setChatMessages(markUpdates, { refresh: "none" }));
        }
        const extraObj = {};
        extraObj[VOLUME_EXTRA_KEY] = { id: volId, title: cleanTitle, isVolume: true };
        try {
          await Promise.resolve(chatApi.createChatMessages([{
            role: "assistant",
            name: VOLUME_MSG_NAME,
            message: formattedMsg,
            is_hidden: false,
            extra: extraObj,
          }], { insert_before: insertBefore, refresh: "all" }));
        } catch (insertErr) {
          if (hiddenRollback.length > 0) {
            try { await Promise.resolve(chatApi.setChatMessages(hiddenRollback, { refresh: "none" })); } catch (e) {}
          }
          throw insertErr;
        }
      } finally {
        store.endSelfUpdate();
      }
      if (onMemoryRefresh) onMemoryRefresh();
      const ui = getUi();
      if (!store.isCleaned() && ui && ui.showToast) {
        ui.showToast(p.okToast || ("已插入「" + cleanTitle + "」总结楼层" + (shouldHide && markUpdates.length > 0 ? ("，并隐藏 " + markUpdates.length + " 条原楼层") : "")));
      }
      return { ok: true, id: volId, title: cleanTitle, hiddenCount: shouldHide ? markUpdates.length : 0 };
    });
  }

  function queueAutoVolumeCheck() {
    if (isHostGenerating()) return Promise.resolve();
    return queues.runAutoVolume(async function () {
      if (isHostGenerating()) return;
      const api = resolvePresetApi();
      let curPreset = null;
      try { curPreset = api && api.getPreset ? api.getPreset("in_use") : null; } catch (e) {}
      if (!isVolumesModuleEnabled(curPreset && curPreset.prompts)) return;
      const memPrefs = loadMemoryPrefs();
      if (!memPrefs.autoVolumeEnabled) return;
      const chatApi = resolveChatMessagesApi();
      const apiCfg = normalizeVolumeApiConfig(memPrefs.summaryApi);
      const canGenerate = apiCfg.mode === "profile"
        ? resolveVolumeGenHelpers().hasProfileService()
        : Boolean(resolveGenerateRawApi());
      if (!chatApi || !chatApi.createChatMessages || !canGenerate) return;
      const chatState = resolveActiveChatId();
      if (chatState.known && !chatState.chatId) return;
      const plainMsgs = loadAllChatMessagesPlainSafe(chatApi);
      if (!Array.isArray(plainMsgs) || !plainMsgs.length) return;
      const keepRawFloors = readPresetMemoryDepth(curPreset);
      const plan = computeAutoVolumeBatch(plainMsgs, keepRawFloors, memPrefs.volumeBatchSize);
      if (!plan.shouldTrigger) return;

      const targetIds = plan.targetFloors.map(function (f) { return f.messageId; });
      const targetSet = {};
      targetIds.forEach(function (id) { targetSet[id] = true; });
      const pickedMsgs = plainMsgs.filter(function (m, idx) {
        const mid = (m && typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
        return Boolean(targetSet[mid]);
      });
      const targetFingerprints = pickedMsgs.map(function (m, idx) {
        return buildMessageFingerprint(m, idx);
      });
      let srcMsgs = [];
      try {
        srcMsgs = extractVolumeSourceMessages(pickedMsgs, plan.startFloor, plan.endFloor);
      } catch (e) {
        return;
      }
      if (!srcMsgs.length) return;

      const snapChatId = chatState.chatId;
      const ui = getUi();
      if (ui && ui.showToast) ui.showToast("正在后台自动总结「" + plan.title + "」（" + targetIds.length + " 层）…");
      try {
        if (isHostGenerating()) return;
        const hostContext = await collectVolumeHostContext(srcMsgs, memPrefs.summaryContext);
        if (store.isCleaned() || isHostGenerating()) return;
        const reqPayload = Object.assign({}, buildVolumeSummaryPrompt(srcMsgs, {
          historyVolumes: plan.historyVolumes,
          contextConfig: memPrefs.summaryContext,
          hostContext: hostContext,
          summaryPrompt: memPrefs.summaryPrompt,
          apiConfig: memPrefs.summaryApi,
        }), {
          should_silence: true,
        });
        const outText = await executeVolumeSummaryGeneration(reqPayload, memPrefs.summaryApi);
        if (store.isCleaned()) return;
        const curChat = resolveActiveChatId();
        if (snapChatId !== null && curChat.known && curChat.chatId !== snapChatId) {
          if (ui && ui.showToast) ui.showToast("聊天已切换，自动总结结果已丢弃");
          return;
        }
        if (!outText) {
          if (ui && ui.showToast) ui.showToast("自动总结返回为空，未隐藏原楼层", true);
          return;
        }
        const latestApi = resolvePresetApi();
        const latestPreset = latestApi && latestApi.getPreset ? latestApi.getPreset("in_use") : curPreset;
        if (!isVolumesModuleEnabled(latestPreset && latestPreset.prompts) || !loadMemoryPrefs().autoVolumeEnabled) {
          return;
        }
        const verifyMsgs = loadAllChatMessagesPlainSafe(chatApi) || [];
        const verifyScan = scanChatVolumes(verifyMsgs);
        const stillEligible = {};
        verifyScan.unrolledFloors.forEach(function (f) { stillEligible[f.messageId] = true; });
        const safeTargetIds = targetIds.filter(function (id) { return Boolean(stillEligible[id]); });
        if (!safeTargetIds.length) return;

        await commitNewVolumeFloor({
          title: plan.title,
          startFloor: safeTargetIds[0],
          endFloor: safeTargetIds[safeTargetIds.length - 1],
          targetMessageIds: safeTargetIds,
          targetFingerprints: targetFingerprints.filter(function (fp) { return safeTargetIds.indexOf(fp.messageId) !== -1; }),
          text: extractRecapInnerText(outText),
          hideFloors: true,
          expectedChatId: snapChatId,
          okToast: "已自动总结「" + plan.title + "」，隐藏 " + safeTargetIds.length + " 条原楼层",
        });
      } catch (err) {
        const uiErr = getUi();
        if (!store.isCleaned() && uiErr && uiErr.showToast) {
          uiErr.showToast("自动总结失败：" + (err && err.message ? err.message : String(err)), true);
        }
      }
    });
  }

  return {
    readPresetMemoryDepth: readPresetMemoryDepth,
    commitVolumeOperation: commitVolumeOperation,
    commitNewVolumeFloor: commitNewVolumeFloor,
    queueAutoVolumeCheck: queueAutoVolumeCheck,
  };
}

export { createVolumeOps };
