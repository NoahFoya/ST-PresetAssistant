import { DEFAULT_MEMORY_DEPTH, DEFAULT_VOLUME_BATCH_SIZE, MAX_NOTES_HISTORY, MAX_VOLUME_BATCH_SIZE, MIN_VOLUME_BATCH_SIZE, NOTES_MODULE_ID, SUMMARY_MODULE_ID, VOLUMES_MODULE_ID, VOLUME_COVER_EXTRA_KEY, VOLUME_EXTRA_KEY } from "../../core/constants.js";
import { archiveManualNote, buildMemoryTimeline, buildSwipeExtraUpdatePayload, clearArchivedNotes, createEmptyNotesStore, deleteArchivedNote, deleteMemoryBlockInText, formatVolumeRecapMessage, getMessageVolumeCoverId, getMsgFloorId, getMsgRawText, getVolumeMeta, isMessageHiddenFlag, isVolumeMessage, isVolumesModuleToggleOn, renderNotesModuleBlock, restoreArchivedNote, restoreNotesToBeforeHistory, scanChatVolumes, toggleManualNoteLocked } from "../../core/memory/index.js";
import { getPromptId, resolveActiveCoreTask } from "../../core/prompts_tasks.js";
import { applyMemoryDepthToPreset, applyMemoryDepthToTavernList, mergePresetRegexes, parseDepthInt, resolveSummaryDepthConfig } from "../../core/regex.js";
import { loadMemoryPrefs, readChatNotesStoreSafe, resolveActiveChatId, resolveChatMessagesApi, resolvePresetApi, resolveRegexApi, saveMemoryPrefs } from "../../host/adapters.js";

import { createNotesViewRenderer } from "./notes_view.js";
import { createSummaryViewRenderer } from "./summary_view.js";
import { createVolumesViewRenderer } from "./volumes_view.js";

// Memory tab controller: unified 记忆管理 settings header with 笔记 / 摘要 / 总结 category views.
function createMemoryTab(ctx) {
  const { hd, body } = ctx;

  const {
    ICON_SPECS,
    createSvgIcon,
    hideToast,
    isMemoryUndoToastActive,
    showToast,
    buildHelpHead,
    openConfirmModal,
    closeMemoryConfirmModal,
    closeMemoryModal,
    openMemoryModal,
    openNoteItemModal,
    openVolumeModal,
  } = ctx.ui;

  const {
    isCleaned,
    beginSelfUpdate,
    endSelfUpdate,
    mutatePreset,
    syncRegexChange,
    renderFromPreset,
    mutateSessionNotes,
    commitNewVolumeFloor,
    commitVolumeOperation,
  } = ctx;

  let memoryView = null;
  let memoryMode = "notes";      // "notes" | "summary" | "volumes"
  let notesSubView = "active";   // "active" | "history" | "archived" | "preview"
  let memoryQueue = Promise.resolve();
  let lastUndoRecord = null;
  let lastObservedChatId = null;

  function readLiveMemoryDepth(preset) {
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
    const merged = mergePresetRegexes(liveList, presetScripts);
    return resolveSummaryDepthConfig(merged);
  }

  function isPresetPromptEnabled(prompts, moduleId, fallbackWhenMissing) {
    const list = Array.isArray(prompts) ? prompts : [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p && getPromptId(p) === moduleId) {
        return Boolean(p.enabled);
      }
    }
    return Boolean(fallbackWhenMissing);
  }

  async function togglePresetMemoryModule(moduleId, labelText) {
    if (isCleaned() || typeof mutatePreset !== "function") return;
    let nextEnabled = false;
    let found = false;
    try {
      await mutatePreset(function (p) {
        const list = (p && Array.isArray(p.prompts)) ? p.prompts : [];
        for (let i = 0; i < list.length; i++) {
          if (list[i] && getPromptId(list[i]) === moduleId) {
            nextEnabled = !Boolean(list[i].enabled);
            list[i].enabled = nextEnabled;
            found = true;
            break;
          }
        }
      });
      if (!found) {
        showToast("当前预设中未找到「" + labelText + "」开关模块", true);
        return;
      }
      if (!isCleaned()) {
        showToast((nextEnabled ? "已开启" : "已关闭") + "「" + labelText + "」");
      }
    } catch (err) {
      if (!isCleaned()) {
        showToast("切换「" + labelText + "」失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }
  }

  function setSwitchVisual(btn, checked, ariaLabel) {
    if (!btn) return;
    const flag = Boolean(checked);
    btn.classList.toggle("is-checked", flag);
    btn.setAttribute("aria-checked", String(flag));
    if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
  }

  function createCompactSwitchRow(titleText, attrKey, onToggle) {
    const row = hd.createElement("div");
    row.className = "yd-mem-switch-row";
    row.setAttribute("data-yd-mem-setting-row", attrKey);
    const titleEl = hd.createElement("span");
    titleEl.className = "yd-mem-switch-title";
    titleEl.textContent = titleText;

    const sw = hd.createElement("button");
    sw.type = "button";
    sw.className = "yd-switch";
    sw.setAttribute("role", "switch");
    sw.setAttribute("data-yd-mem-toggle", attrKey);
    const thumb = hd.createElement("span");
    thumb.className = "yd-switch-thumb";
    sw.appendChild(thumb);
    sw.addEventListener("click", onToggle);

    row.appendChild(titleEl);
    row.appendChild(sw);
    return { row: row, sw: sw };
  }

  function loadAllChatMessagesSafe(includeSwipes) {
    const chatApi = resolveChatMessagesApi();
    if (!chatApi) {
      return {
        ok: false,
        sessionOpen: false,
        chatId: null,
        error: "未检测到聊天记录接口，请确认已启用酒馆助手",
        messages: [],
      };
    }
    const chatState = resolveActiveChatId();
    if (chatState.known && !chatState.chatId) {
      return {
        ok: true,
        sessionOpen: false,
        chatId: null,
        error: "",
        messages: [],
      };
    }
    try {
      let messages = [];
      const opts = includeSwipes ? { include_swipes: true } : undefined;
      if (typeof chatApi.getLastMessageId === "function") {
        const lastId = chatApi.getLastMessageId();
        if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) {
          return {
            ok: true,
            sessionOpen: chatState.known,
            chatId: chatState.chatId,
            error: "",
            messages: [],
          };
        }
        messages = opts
          ? chatApi.getChatMessages("0-" + Math.floor(lastId), opts)
          : chatApi.getChatMessages("0-" + Math.floor(lastId));
      } else if (!chatState.known) {
        return {
          ok: true,
          sessionOpen: false,
          chatId: null,
          error: "",
          messages: [],
        };
      } else {
        messages = opts
          ? chatApi.getChatMessages("0-{{lastMessageId}}", opts)
          : chatApi.getChatMessages("0-{{lastMessageId}}");
      }
      if (!Array.isArray(messages)) {
        return {
          ok: true,
          sessionOpen: chatState.known,
          chatId: chatState.chatId,
          error: "",
          messages: [],
        };
      }
      return {
        ok: true,
        sessionOpen: chatState.known ? true : messages.length > 0,
        chatId: chatState.chatId,
        error: "",
        messages: messages,
      };
    } catch (err) {
      return {
        ok: false,
        sessionOpen: false,
        chatId: chatState.chatId,
        error: "读取聊天记录失败：" + (err && err.message ? err.message : String(err)),
        messages: [],
      };
    }
  }

  function handleChatChanged() {
    lastUndoRecord = null;
    if (typeof closeMemoryConfirmModal === "function") closeMemoryConfirmModal();
    if (typeof closeMemoryModal === "function") closeMemoryModal();
    if (typeof isMemoryUndoToastActive === "function" && isMemoryUndoToastActive() && typeof hideToast === "function") {
      hideToast();
    }
  }

  function isChatMismatch(expectedChatId, currentChatId) {
    return expectedChatId !== undefined && expectedChatId !== null && currentChatId !== expectedChatId;
  }

  function resolveCurrentPresetSafe() {
    const api = resolvePresetApi();
    if (!api || !api.getPreset) return null;
    try {
      return api.getPreset("in_use");
    } catch (e) {
      return null;
    }
  }

  async function editVolumeFloor(volume, nextTitle, nextBody, expectedChatId) {
    return commitVolumeOperation(async function () {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        return { ok: false, error: "未检测到酒馆消息写入接口" };
      }
      const loadedPlain = loadAllChatMessagesSafe(false);
      if (!loadedPlain.ok || !loadedPlain.sessionOpen) {
        return { ok: false, error: loadedPlain.error || "当前未打开聊天会话，操作已取消" };
      }
      if (isChatMismatch(expectedChatId, loadedPlain.chatId)) {
        return { ok: false, error: "聊天会话已切换，操作已取消" };
      }
      const loadedSwipes = loadAllChatMessagesSafe(true);
      const swipeMsg = loadedSwipes.ok
        ? loadedSwipes.messages.find(function (m, idx) { return getMsgFloorId(m, idx) === volume.messageId; })
        : null;
      const plainMsg = loadedPlain.messages.find(function (m, idx) { return getMsgFloorId(m, idx) === volume.messageId; });
      const targetMsg = plainMsg || swipeMsg;
      if (!targetMsg) {
        return { ok: false, error: "未找到该总结楼层，可能已被删除" };
      }
      const cleanTitle = String(nextTitle || "").replace(/[\r\n]+/g, " ").trim() || volume.title;
      const formatted = formatVolumeRecapMessage(cleanTitle, nextBody);
      const extraMeta = Object.assign({}, (targetMsg.extra && typeof targetMsg.extra === "object") ? targetMsg.extra : {});
      const nextVolMeta = { id: volume.id, title: cleanTitle, isVolume: true };
      extraMeta[VOLUME_EXTRA_KEY] = nextVolMeta;
      if (extraMeta.extra && typeof extraMeta.extra === "object" && !Array.isArray(extraMeta.extra)) {
        extraMeta.extra = Object.assign({}, extraMeta.extra);
        extraMeta.extra[VOLUME_EXTRA_KEY] = nextVolMeta;
      }
      const updateMsg = {
        message_id: volume.messageId,
        message: formatted,
        extra: extraMeta,
      };
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages([updateMsg], { refresh: "affected" }));
      } finally {
        endSelfUpdate();
      }
      if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
      if (!isCleaned()) showToast("已更新「" + cleanTitle + "」总结");
      return { ok: true };
    });
  }

  async function toggleSingleVolumeHidden(volume, hiddenFlag, expectedChatId) {
    return commitVolumeOperation(async function () {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        return { ok: false, error: "未检测到酒馆消息写入接口" };
      }
      const loaded = loadAllChatMessagesSafe(false);
      if (!loaded.ok || !loaded.sessionOpen) {
        return { ok: false, error: loaded.error || "当前未打开聊天会话" };
      }
      if (isChatMismatch(expectedChatId, loaded.chatId)) {
        return { ok: false, error: "聊天会话已切换，操作已取消" };
      }
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages([{ message_id: volume.messageId, is_hidden: Boolean(hiddenFlag) }], { refresh: "affected" }));
      } finally {
        endSelfUpdate();
      }
      if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
      if (!isCleaned()) showToast(hiddenFlag ? ("已停用「" + volume.title + "」（保留楼层，不发给 AI）") : ("已启用「" + volume.title + "」"));
      return { ok: true };
    });
  }

  async function toggleCoveredFloorsHidden(volume, hiddenFlag, expectedChatId) {
    return commitVolumeOperation(async function () {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        return { ok: false, error: "未检测到酒馆消息写入接口" };
      }
      if (!volume || !Array.isArray(volume.coveredMessageIds) || !volume.coveredMessageIds.length) {
        return { ok: false, error: "该总结未关联原楼层" };
      }
      const loaded = loadAllChatMessagesSafe(false);
      if (!loaded.ok || !loaded.sessionOpen) {
        return { ok: false, error: loaded.error || "当前未打开聊天会话" };
      }
      if (isChatMismatch(expectedChatId, loaded.chatId)) {
        return { ok: false, error: "聊天会话已切换，操作已取消" };
      }
      const payload = volume.coveredMessageIds.map(function (mid) {
        return { message_id: mid, is_hidden: Boolean(hiddenFlag) };
      });
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages(payload, { refresh: "affected" }));
      } finally {
        endSelfUpdate();
      }
      if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
      if (!isCleaned()) {
        showToast((hiddenFlag ? "已隐藏 " : "已恢复显示 ") + payload.length + " 条原楼层（保留存档）");
      }
      return { ok: true };
    });
  }

  async function deleteVolumeFloor(volume, expectedChatId) {
    return commitVolumeOperation(async function () {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.deleteChatMessages) {
        return { ok: false, error: "未检测到酒馆助手 deleteChatMessages 接口，请确认版本" };
      }
      const loadedPlain = loadAllChatMessagesSafe(false);
      if (!loadedPlain.ok || !loadedPlain.sessionOpen) {
        return { ok: false, error: loadedPlain.error || "当前未打开聊天会话" };
      }
      if (isChatMismatch(expectedChatId, loadedPlain.chatId)) {
        return { ok: false, error: "聊天会话已切换，操作已取消" };
      }
      const loadedSwipes = loadAllChatMessagesSafe(true);
      const swipeById = {};
      if (loadedSwipes.ok) {
        loadedSwipes.messages.forEach(function (sm, idx) {
          swipeById[getMsgFloorId(sm, idx)] = sm;
        });
      }
      const plainById = {};
      loadedPlain.messages.forEach(function (pm, idx) {
        plainById[getMsgFloorId(pm, idx)] = pm;
      });
      const volMsgId = volume.messageId;
      const liveVolMsg = plainById[volMsgId];
      if (!liveVolMsg || !isVolumeMessage(liveVolMsg)) {
        return { ok: false, error: "未找到对应总结楼层，可能已被删除或移动" };
      }
      const liveVolMeta = getVolumeMeta(liveVolMsg);
      const liveVolId = String((liveVolMeta && liveVolMeta.id) || volume.id || "").trim();
      if (liveVolId !== String(volume.id || "").trim()) {
        return { ok: false, error: "总结楼层索引已变化，请刷新列表后重试" };
      }
      const restoreUpdates = [];
      loadedPlain.messages.forEach(function (pm, idx) {
        if (!pm || isVolumeMessage(pm)) return;
        const cid = getMsgFloorId(pm, idx);
        const src = swipeById[cid] || pm;
        if (getMessageVolumeCoverId(src) !== liveVolId && getMessageVolumeCoverId(pm) !== liveVolId) return;
        const upd = buildSwipeExtraUpdatePayload(src, function (info) {
          delete info[VOLUME_COVER_EXTRA_KEY];
        }, false);
        if (upd) restoreUpdates.push(upd);
      });

      beginSelfUpdate();
      try {
        if (restoreUpdates.length > 0) {
          await Promise.resolve(chatApi.setChatMessages(restoreUpdates, { refresh: "none" }));
        }
        await Promise.resolve(chatApi.deleteChatMessages([volume.messageId], { refresh: "all" }));
      } finally {
        endSelfUpdate();
      }
      if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
      if (!isCleaned()) {
        showToast("已删除「" + volume.title + "」" + (restoreUpdates.length > 0 ? ("，并恢复 " + restoreUpdates.length + " 条原楼层") : ""));
      }
      return { ok: true };
    });
  }

  function openGenerateVolumeDialog(existingVolume) {
    if (isCleaned()) return;
    const preset = resolveCurrentPresetSafe();
    if (!existingVolume && !isVolumesModuleToggleOn(preset && preset.prompts)) {
      showToast("请先开启「启用总结」后再生成总结", true);
      return;
    }
    const loadedMsgs = loadAllChatMessagesSafe(false);
    if (!loadedMsgs.ok) {
      showToast(loadedMsgs.error || "读取聊天记录失败", true);
      return;
    }
    if (!loadedMsgs.sessionOpen) {
      showToast("当前未打开聊天会话，请先打开一个对话后再生成总结", true);
      return;
    }
    if (!loadedMsgs.messages.length) {
      showToast("当前会话暂无消息，无法生成总结", true);
      return;
    }
    const depthCfg = readLiveMemoryDepth(preset);
    const memPrefs = loadMemoryPrefs();
    openVolumeModal({
      mode: existingVolume ? "edit" : "create",
      volume: existingVolume || null,
      messages: loadedMsgs.messages,
      keepRawFloors: depthCfg.memoryDepth,
      batchSize: memPrefs.volumeBatchSize,
      chatId: loadedMsgs.chatId,
      onSave: async function (payload) {
        if (payload.mode === "edit" && payload.existingVolume) {
          return editVolumeFloor(payload.existingVolume, payload.title, payload.text, payload.expectedChatId);
        }
        return commitNewVolumeFloor({
          title: payload.title,
          startFloor: payload.startFloor,
          endFloor: payload.endFloor,
          text: payload.text,
          hideFloors: payload.hideFloors,
          expectedChatId: payload.expectedChatId,
        });
      },
    });
  }

  function applyChatMemoryUpdate(messageId, updaterFn, okToast, expectedChatId) {
    memoryQueue = memoryQueue.then(async function () {
      if (isCleaned()) return;
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        showToast("未检测到酒馆消息写入接口", true);
        return;
      }
      const loaded = loadAllChatMessagesSafe(false);
      if (!loaded.ok) {
        showToast(loaded.error || "读取聊天记录失败", true);
        return;
      }
      if (!loaded.sessionOpen) {
        showToast("当前未打开聊天会话，操作已取消", true);
        return;
      }
      if (isChatMismatch(expectedChatId, loaded.chatId)) {
        showToast("聊天会话已切换，操作已取消", true);
        return;
      }
      const targetMsg = loaded.messages.find(function (m, idx) {
        return getMsgFloorId(m, idx) === messageId;
      });
      if (!targetMsg) {
        showToast("未找到第 #" + messageId + " 楼消息，可能已被删除", true);
        if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        return;
      }
      const rawText = getMsgRawText(targetMsg);
      const nextText = updaterFn(rawText);
      if (nextText === rawText) return;
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages([{ message_id: messageId, message: nextText }], { refresh: "affected" }));
        if (isCleaned()) return;
        const undoSnap = { chatId: loaded.chatId, messageId: messageId, prevText: rawText, nextText: nextText };
        lastUndoRecord = undoSnap;
        if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        if (okToast) {
          showToast({
            msg: okToast,
            durationMs: 4800,
            actionLabel: "撤销",
            isMemoryUndoToast: true,
            onAction: function () {
              return undoLastMemoryUpdate(undoSnap);
            },
          });
        }
      } catch (err) {
        if (!isCleaned()) showToast("更新楼层记忆失败：" + (err && err.message ? err.message : String(err)), true);
      } finally {
        endSelfUpdate();
      }
    });
    return memoryQueue;
  }

  function undoLastMemoryUpdate(undoSnap) {
    if (!undoSnap || undoSnap !== lastUndoRecord) return memoryQueue;
    memoryQueue = memoryQueue.then(async function () {
      if (isCleaned() || undoSnap !== lastUndoRecord) return;
      lastUndoRecord = null;
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        showToast("未检测到酒馆消息写入接口", true);
        return;
      }
      const loaded = loadAllChatMessagesSafe(false);
      if (!loaded.ok) {
        showToast(loaded.error || "读取聊天记录失败", true);
        return;
      }
      if (!loaded.sessionOpen) {
        showToast("当前未打开聊天会话，无法撤销", true);
        return;
      }
      if (isChatMismatch(undoSnap.chatId, loaded.chatId)) {
        showToast("聊天会话已切换，已取消撤销", true);
        return;
      }
      const targetMsg = loaded.messages.find(function (m, idx) {
        return getMsgFloorId(m, idx) === undoSnap.messageId;
      });
      if (!targetMsg) {
        showToast("目标楼层已不存在，无法撤销", true);
        return;
      }
      const curText = getMsgRawText(targetMsg);
      if (curText !== undoSnap.nextText) {
        showToast("该楼层内容已再次改动，已取消撤销", true);
        return;
      }
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages([{ message_id: undoSnap.messageId, message: undoSnap.prevText }], { refresh: "affected" }));
        if (isCleaned()) return;
        if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        showToast("已撤销刚才的记忆修改");
      } catch (err) {
        if (!isCleaned()) showToast("撤销失败：" + (err && err.message ? err.message : String(err)), true);
      } finally {
        endSelfUpdate();
      }
    });
    return memoryQueue;
  }

  function formatHistoryTime(ts) {
    if (!ts || !isFinite(ts)) return "";
    try {
      const d = new Date(ts);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      const ss = String(d.getSeconds()).padStart(2, "0");
      return hh + ":" + mm + ":" + ss;
    } catch (e) {
      return "";
    }
  }

  function createMemoryView() {
    const wrap = hd.createElement("div");
    wrap.className = "yd-sec";
    wrap.setAttribute("data-yd-section", "memory-manager");

    const head = buildHelpHead(wrap, "记忆管理", "memory_panel", "", null, {
      getContext: function () {
        return { kind: "memory", title: "记忆管理" };
      },
    });
    const headCountEl = head ? head.querySelector(".yd-sec-count") : null;

    const settingsBox = hd.createElement("div");
    settingsBox.className = "yd-mem-settings-box";
    settingsBox.setAttribute("data-yd-mem-settings-box", "true");

    const switchGrid = hd.createElement("div");
    switchGrid.className = "yd-mem-switch-grid";
    const notesToggleRow = createCompactSwitchRow("启用笔记", "notes", function () {
      togglePresetMemoryModule(NOTES_MODULE_ID, "启用笔记");
    });
    const summaryToggleRow = createCompactSwitchRow("启用摘要", "summary", function () {
      togglePresetMemoryModule(SUMMARY_MODULE_ID, "启用摘要");
    });
    const volumesToggleRow = createCompactSwitchRow("启用总结", "volumes", function () {
      togglePresetMemoryModule(VOLUMES_MODULE_ID, "启用总结");
    });
    const autoVolToggleRow = createCompactSwitchRow("启用自动总结", "auto-volume", function () {
      const cur = loadMemoryPrefs();
      const nextFlag = !cur.autoVolumeEnabled;
      saveMemoryPrefs({ autoVolumeEnabled: nextFlag });
      renderMemoryTab(resolveCurrentPresetSafe());
      showToast(nextFlag ? "已开启「启用自动总结」" : "已关闭「启用自动总结」");
    });
    switchGrid.appendChild(notesToggleRow.row);
    switchGrid.appendChild(summaryToggleRow.row);
    switchGrid.appendChild(volumesToggleRow.row);
    switchGrid.appendChild(autoVolToggleRow.row);
    settingsBox.appendChild(switchGrid);

    const paramGrid = hd.createElement("div");
    paramGrid.className = "yd-mem-param-grid";

    const layerItem = hd.createElement("label");
    layerItem.className = "yd-rx-param-item";
    layerItem.setAttribute("data-yd-mem-param-row", "memory-depth");
    layerItem.title = "最近 N 楼发送完整原文（不发 <summary>），自动总结也会留出这 N 楼";
    const layerLbl = hd.createElement("span");
    layerLbl.className = "yd-rx-param-label";
    layerLbl.textContent = "记忆分层楼层";
    const layerCtrl = hd.createElement("span");
    layerCtrl.className = "yd-rx-param-ctrl";
    const rawFloorsInput = hd.createElement("input");
    rawFloorsInput.type = "number";
    rawFloorsInput.min = "0";
    rawFloorsInput.max = "999";
    rawFloorsInput.step = "1";
    rawFloorsInput.className = "yd-rx-param-input";
    rawFloorsInput.setAttribute("data-yd-mem-param", "memory-depth");
    rawFloorsInput.setAttribute("aria-label", "记忆分层楼层（层数）");
    const layerUnit = hd.createElement("span");
    layerUnit.className = "yd-rx-param-unit";
    layerUnit.textContent = "层";
    layerCtrl.appendChild(rawFloorsInput);
    layerCtrl.appendChild(layerUnit);
    layerItem.appendChild(layerLbl);
    layerItem.appendChild(layerCtrl);

    const batchItem = hd.createElement("label");
    batchItem.className = "yd-rx-param-item";
    batchItem.setAttribute("data-yd-mem-param-row", "volume-batch-size");
    batchItem.title = "未总结可见楼层减去「记忆分层楼层」达到此值时，自动总结最前一批";
    const batchLbl = hd.createElement("span");
    batchLbl.className = "yd-rx-param-label";
    batchLbl.textContent = "自动总结间隔";
    const batchCtrl = hd.createElement("span");
    batchCtrl.className = "yd-rx-param-ctrl";
    const batchInput = hd.createElement("input");
    batchInput.type = "number";
    batchInput.min = String(MIN_VOLUME_BATCH_SIZE);
    batchInput.max = String(MAX_VOLUME_BATCH_SIZE);
    batchInput.step = "1";
    batchInput.className = "yd-rx-param-input";
    batchInput.setAttribute("data-yd-mem-param", "volume-batch-size");
    batchInput.setAttribute("aria-label", "自动总结间隔（楼数）");
    const batchUnit = hd.createElement("span");
    batchUnit.className = "yd-rx-param-unit";
    batchUnit.textContent = "楼";
    batchCtrl.appendChild(batchInput);
    batchCtrl.appendChild(batchUnit);
    batchItem.appendChild(batchLbl);
    batchItem.appendChild(batchCtrl);

    paramGrid.appendChild(layerItem);
    paramGrid.appendChild(batchItem);
    settingsBox.appendChild(paramGrid);

    const modeTabs = hd.createElement("div");
    modeTabs.className = "yd-mem-mode-tabs";
    const modeBtns = {};
    [
      { key: "notes", label: "笔记" },
      { key: "summary", label: "摘要" },
      { key: "volumes", label: "总结" },
    ].forEach(function (md) {
      const mBtn = hd.createElement("button");
      mBtn.type = "button";
      mBtn.className = "yd-mem-mode-btn" + (memoryMode === md.key ? " is-active" : "");
      mBtn.setAttribute("data-yd-mem-mode", md.key);
      mBtn.textContent = md.label;
      mBtn.addEventListener("click", function () {
        memoryMode = md.key;
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      modeBtns[md.key] = mBtn;
      modeTabs.appendChild(mBtn);
    });

    const catDescEl = hd.createElement("div");
    catDescEl.className = "yd-mem-desc";
    catDescEl.setAttribute("data-yd-mem-desc", "true");

    // 笔记区块
    const notesToolbar = hd.createElement("div");
    notesToolbar.className = "yd-mem-toolbar";
    const notesSubWrap = hd.createElement("div");
    notesSubWrap.className = "yd-mem-filters";
    const notesSubBtns = {};
    [
      { key: "active", label: "当前" },
      { key: "history", label: "记录" },
      { key: "archived", label: "已归档" },
      { key: "preview", label: "预览" },
    ].forEach(function (sv) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-mem-filter-btn" + (notesSubView === sv.key ? " is-active" : "");
      btn.setAttribute("data-yd-notes-view", sv.key);
      btn.textContent = sv.label;
      btn.addEventListener("click", function () {
        notesSubView = sv.key;
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      notesSubBtns[sv.key] = btn;
      notesSubWrap.appendChild(btn);
    });

    const addNoteBtn = hd.createElement("button");
    addNoteBtn.type = "button";
    addNoteBtn.className = "yd-btn-sm";
    addNoteBtn.setAttribute("data-yd-action", "new-note");
    addNoteBtn.textContent = "+ 新增";
    notesToolbar.appendChild(notesSubWrap);
    notesToolbar.appendChild(addNoteBtn);

    const notesSubbar = hd.createElement("div");
    notesSubbar.className = "yd-mem-subbar";
    const notesStatsEl = hd.createElement("span");
    const notesExtraBtn = hd.createElement("button");
    notesExtraBtn.type = "button";
    notesExtraBtn.className = "yd-mini-link";
    notesExtraBtn.style.display = "none";
    notesSubbar.appendChild(notesStatsEl);
    notesSubbar.appendChild(notesExtraBtn);

    const notesDisabledBanner = hd.createElement("div");
    notesDisabledBanner.className = "yd-mem-banner-muted";
    notesDisabledBanner.setAttribute("data-yd-notes-disabled-banner", "true");
    notesDisabledBanner.style.display = "none";

    // 摘要区块
    const summaryToolbar = hd.createElement("div");
    summaryToolbar.className = "yd-mem-toolbar";
    const summaryStatsEl = hd.createElement("span");
    summaryStatsEl.className = "yd-muted";
    const addMemBtn = hd.createElement("button");
    addMemBtn.type = "button";
    addMemBtn.className = "yd-btn-sm";
    addMemBtn.setAttribute("data-yd-action", "new-memory");
    addMemBtn.textContent = "+ 新增摘要";
    summaryToolbar.appendChild(summaryStatsEl);
    summaryToolbar.appendChild(addMemBtn);

    // 总结区块
    const volumesDisabledBanner = hd.createElement("div");
    volumesDisabledBanner.className = "yd-mem-banner-muted";
    volumesDisabledBanner.setAttribute("data-yd-volumes-disabled-banner", "true");
    volumesDisabledBanner.style.display = "none";

    const volumesToolbar = hd.createElement("div");
    volumesToolbar.className = "yd-mem-toolbar";
    const volumesStatsEl = hd.createElement("span");
    volumesStatsEl.className = "yd-muted";
    const addVolBtn = hd.createElement("button");
    addVolBtn.type = "button";
    addVolBtn.className = "yd-btn-sm";
    addVolBtn.setAttribute("data-yd-action", "new-volume");
    addVolBtn.textContent = "+ 生成总结";
    volumesToolbar.appendChild(volumesStatsEl);
    volumesToolbar.appendChild(addVolBtn);

    const errEl = hd.createElement("div");
    errEl.className = "yd-error-banner";
    errEl.setAttribute("data-yd-memory-load-error", "true");
    errEl.style.display = "none";

    const feed = hd.createElement("div");
    feed.className = "yd-mem-feed";
    feed.setAttribute("data-yd-mem-feed", "true");

    wrap.appendChild(settingsBox);
    wrap.appendChild(modeTabs);
    wrap.appendChild(catDescEl);
    wrap.appendChild(notesToolbar);
    wrap.appendChild(notesSubbar);
    wrap.appendChild(notesDisabledBanner);
    wrap.appendChild(summaryToolbar);
    wrap.appendChild(volumesDisabledBanner);
    wrap.appendChild(volumesToolbar);
    wrap.appendChild(errEl);
    wrap.appendChild(feed);
    body.appendChild(wrap);

    const viewObj = {
      wrap: wrap,
      headCountEl: headCountEl,
      notesToggleBtn: notesToggleRow.sw,
      summaryToggleBtn: summaryToggleRow.sw,
      volumesToggleBtn: volumesToggleRow.sw,
      autoVolToggleBtn: autoVolToggleRow.sw,
      rawFloorsInput: rawFloorsInput,
      batchInput: batchInput,
      prevMemoryDepth: DEFAULT_MEMORY_DEPTH,
      prevBatchSize: DEFAULT_VOLUME_BATCH_SIZE,
      modeBtns: modeBtns,
      catDescEl: catDescEl,
      notesToolbar: notesToolbar,
      notesSubBtns: notesSubBtns,
      addNoteBtn: addNoteBtn,
      notesSubbar: notesSubbar,
      notesStatsEl: notesStatsEl,
      notesExtraBtn: notesExtraBtn,
      notesDisabledBanner: notesDisabledBanner,
      summaryToolbar: summaryToolbar,
      summaryStatsEl: summaryStatsEl,
      addMemBtn: addMemBtn,
      volumesDisabledBanner: volumesDisabledBanner,
      volumesToolbar: volumesToolbar,
      volumesStatsEl: volumesStatsEl,
      addVolBtn: addVolBtn,
      errEl: errEl,
      feed: feed,
      latestMessages: [],
      latestChatId: null,
      latestSessionOpen: false,
      latestNotesStore: createEmptyNotesStore(),
    };

    async function commitMemoryDepthChange(rawStr) {
      if (isCleaned()) return;
      const fallbackDepth = typeof viewObj.prevMemoryDepth === "number" ? viewObj.prevMemoryDepth : DEFAULT_MEMORY_DEPTH;
      let nextDepth;
      try {
        nextDepth = parseDepthInt(rawStr, "记忆分层楼层");
      } catch (err) {
        rawFloorsInput.value = String(fallbackDepth);
        showToast(err && err.message ? err.message : String(err), true);
        return;
      }
      if (nextDepth === fallbackDepth) return;
      try {
        await syncRegexChange({
          tavernUpdater: function (list) {
            return applyMemoryDepthToTavernList(list, nextDepth);
          },
          presetUpdater: function (p) {
            applyMemoryDepthToPreset(p, nextDepth);
          },
        });
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast(nextDepth === 0
          ? "已关闭记忆分层楼层"
          : ("已设记忆分层楼层为最近 " + nextDepth + " 层"));
      } catch (err) {
        rawFloorsInput.value = String(fallbackDepth);
        showToast("更新记忆分层楼层失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }

    function commitBatchSizeChange(rawStr) {
      if (isCleaned()) return;
      const fallback = viewObj.prevBatchSize || DEFAULT_VOLUME_BATCH_SIZE;
      const n = Number(String(rawStr || "").trim());
      if (!isFinite(n) || Math.floor(n) !== n || n < MIN_VOLUME_BATCH_SIZE || n > MAX_VOLUME_BATCH_SIZE) {
        batchInput.value = String(fallback);
        showToast("自动总结间隔需为 " + MIN_VOLUME_BATCH_SIZE + "–" + MAX_VOLUME_BATCH_SIZE + " 的整数", true);
        return;
      }
      if (n === fallback) return;
      saveMemoryPrefs({ volumeBatchSize: n });
      viewObj.prevBatchSize = n;
      showToast("已设自动总结间隔为 " + n + " 楼");
      renderMemoryTab(resolveCurrentPresetSafe());
    }

    rawFloorsInput.addEventListener("change", function () {
      commitMemoryDepthChange(rawFloorsInput.value);
    });
    rawFloorsInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        rawFloorsInput.blur();
      }
    });

    batchInput.addEventListener("change", function () {
      commitBatchSizeChange(batchInput.value);
    });
    batchInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        batchInput.blur();
      }
    });

    addNoteBtn.addEventListener("click", function () {
      const live = readChatNotesStoreSafe();
      viewObj.latestChatId = live.chatId;
      viewObj.latestSessionOpen = Boolean(live.sessionOpen);
      if (!live.ok) {
        showToast(live.error || "读取创作便笺失败", true);
        return;
      }
      if (!live.sessionOpen) {
        showToast("当前未打开聊天会话，请先打开一个对话后再新增笔记", true);
        return;
      }
      openNoteItemModal({ mode: "create", listKey: "pending", chatId: live.chatId });
    });

    notesExtraBtn.addEventListener("click", function () {
      if (notesSubView === "archived") {
        const snapChatId = viewObj.latestChatId;
        openConfirmModal({
          title: "清空已归档笔记",
          message: "确认永久清空当前会话的所有已归档笔记？此操作不可撤销。",
          confirmLabel: "确认清空",
          cancelLabel: "取消",
          danger: true,
          isMemoryConfirm: true,
          onConfirm: function () {
            return mutateSessionNotes(function (store) {
              return { store: clearArchivedNotes(store), ok: true };
            }, { expectedChatId: snapChatId, okToast: "已清空已归档笔记" });
          },
        });
      } else if (notesSubView === "preview") {
        const text = renderNotesModuleBlock(viewObj.latestNotesStore.active).text;
        copyTextToClipboard(text).then(function (ok) {
          showToast(ok ? "已复制实际发送内容" : "复制失败", !ok);
        });
      }
    });

    addMemBtn.addEventListener("click", function () {
      const live = loadAllChatMessagesSafe(false);
      viewObj.latestMessages = live.messages || [];
      viewObj.latestChatId = live.chatId;
      viewObj.latestSessionOpen = Boolean(live.sessionOpen);
      if (!live.ok) {
        showToast(live.error || "读取聊天记录失败", true);
        return;
      }
      if (!live.sessionOpen) {
        showToast("当前未打开聊天会话，请先打开一个对话后再新增摘要", true);
        return;
      }
      if (!viewObj.latestMessages.length) {
        showToast("当前会话暂无消息，无法写入摘要", true);
        return;
      }
      openMemoryModal({
        mode: "create",
        kind: "summary",
        messages: viewObj.latestMessages,
        chatId: live.chatId,
      });
    });

    addVolBtn.addEventListener("click", function () {
      openGenerateVolumeDialog(null);
    });

    return viewObj;
  }

  function syncTopSettings(view, preset) {
    const prompts = preset && preset.prompts;
    setSwitchVisual(view.notesToggleBtn, isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false), "启用笔记");
    setSwitchVisual(view.summaryToggleBtn, isPresetPromptEnabled(prompts, SUMMARY_MODULE_ID, false), "启用摘要");
    setSwitchVisual(view.volumesToggleBtn, isPresetPromptEnabled(prompts, VOLUMES_MODULE_ID, true), "启用总结");
    const memPrefs = loadMemoryPrefs();
    setSwitchVisual(view.autoVolToggleBtn, memPrefs.autoVolumeEnabled, "启用自动总结");

    const depthCfg = readLiveMemoryDepth(preset);
    view.prevMemoryDepth = depthCfg.memoryDepth;
    view.rawFloorsInput.disabled = !(depthCfg.nearPresent || depthCfg.farPresent);
    if (hd.activeElement !== view.rawFloorsInput && view.rawFloorsInput.value !== String(depthCfg.memoryDepth)) {
      view.rawFloorsInput.value = String(depthCfg.memoryDepth);
    }

    view.prevBatchSize = memPrefs.volumeBatchSize;
    if (hd.activeElement !== view.batchInput && view.batchInput.value !== String(memPrefs.volumeBatchSize)) {
      view.batchInput.value = String(memPrefs.volumeBatchSize);
    }
    return depthCfg.memoryDepth;
  }

  function syncSectionVisibility(view, activeKey) {
    view.notesToolbar.style.display = activeKey === "notes" ? "" : "none";
    view.notesSubbar.style.display = activeKey === "notes" ? "" : "none";
    if (activeKey !== "notes") view.notesDisabledBanner.style.display = "none";
    view.summaryToolbar.style.display = activeKey === "summary" ? "" : "none";
    view.volumesToolbar.style.display = activeKey === "volumes" ? "" : "none";
    if (activeKey !== "volumes") view.volumesDisabledBanner.style.display = "none";
  }


  function observeChatId(chatId) {
    if (lastObservedChatId !== null && chatId !== lastObservedChatId) {
      handleChatChanged();
    }
    lastObservedChatId = chatId;
  }

  const renderNotesSection = createNotesViewRenderer({
    hd, ICON_SPECS, createSvgIcon, showToast, openConfirmModal, openNoteItemModal,
    mutateSessionNotes, formatHistoryTime, isPresetPromptEnabled,
    syncSectionVisibility: syncSectionVisibility,
    getSubView: function () { return notesSubView; },
    setSubView: function (next) { notesSubView = next; },
    observeChatId: observeChatId,
    renderMemoryTab, resolveCurrentPresetSafe,
  });
  const renderSummarySection = createSummaryViewRenderer({
    hd, ICON_SPECS, createSvgIcon, showToast, openConfirmModal, openMemoryModal,
    loadAllChatMessagesSafe, applyChatMemoryUpdate, isPresetPromptEnabled,
    syncSectionVisibility: syncSectionVisibility,
    observeChatId: observeChatId,
    resolveCurrentPresetSafe, renderMemoryTab,
  });
  const renderVolumesSection = createVolumesViewRenderer({
    hd, ICON_SPECS, createSvgIcon, showToast, openConfirmModal, loadAllChatMessagesSafe,
    openGenerateVolumeDialog, toggleSingleVolumeHidden, toggleCoveredFloorsHidden, deleteVolumeFloor,
    syncSectionVisibility: syncSectionVisibility,
    observeChatId: observeChatId,
  });

  function renderMemoryTab(preset) {
    if (!memoryView) {
      memoryView = createMemoryView();
    }
    const view = memoryView;
    const savedScrollTop = body.scrollTop;
    const keepRawFloors = syncTopSettings(view, preset);
    Object.keys(view.modeBtns).forEach(function (k) {
      view.modeBtns[k].classList.toggle("is-active", memoryMode === k);
    });
    if (memoryMode === "summary") {
      renderSummarySection(view, keepRawFloors);
    } else if (memoryMode === "volumes") {
      renderVolumesSection(view, preset, keepRawFloors);
    } else {
      renderNotesSection(view, preset);
    }
    body.scrollTop = savedScrollTop;
  }

  return {
    renderMemoryTab: renderMemoryTab,
    refreshMemoryTab: function () {
      if (isCleaned()) return;
      renderMemoryTab(resolveCurrentPresetSafe());
    },
    openGenerateVolumeDialog: openGenerateVolumeDialog,
    handleChatChanged: handleChatChanged,
    applyChatMemoryUpdate: applyChatMemoryUpdate,
    resetView: function () { memoryView = null; },
  };
}

export { createMemoryTab };
