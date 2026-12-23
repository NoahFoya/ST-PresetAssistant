import { VOLUME_COVER_EXTRA_KEY, VOLUME_EXTRA_KEY } from "../../core/constants.js";
import { buildSwipeExtraUpdatePayload, createEmptyNotesStore, deleteMemoryBlockInText, formatVolumeRecapMessage, getMessageVolumeCoverId, getMsgFloorId, getMsgRawText, getVolumeMeta, isVolumeMessage, isVolumesModuleToggleOn, renderNotesModuleBlock } from "../../core/memory/index.js";
import { getPromptId } from "../../core/prompts_tasks.js";
import { applyMemoryDepthToPreset, applyMemoryDepthToTavernList, mergePresetRegexes, resolveSummaryDepthConfig } from "../../core/regex.js";
import { loadMemoryPrefs, readChatNotesStoreSafe, resolveActiveChatId, resolveChatMessagesApi, resolvePresetApi, resolveRegexApi } from "../../host/adapters.js";

import { createNotesViewRenderer } from "./notes_view.js";
import { createSummaryViewRenderer } from "./summary_view.js";
import { createVolumesViewRenderer } from "./volumes_view.js";
import { createMemorySettingsPane } from "./settings_view.js";

// Memory tab controller: 4-way sub-tabs (笔记 / 摘要 / 总结 / 设置), flat layout, and on-demand multi-select batch ops.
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
    copyTextToClipboard,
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
  let memoryMode = "notes";      // "notes" | "summary" | "volumes" | "settings"
  let notesSubView = "active";   // "active" | "history" | "archived" | "preview"
  let selectMode = false;
  let selectedKeys = {};
  let memoryQueue = Promise.resolve();
  let lastUndoRecord = null;
  let lastObservedChatId = null;

  const selection = {
    isActive: function () { return selectMode; },
    has: function (key) { return Boolean(selectedKeys[key]); },
    toggle: function (key) {
      if (selectedKeys[key]) delete selectedKeys[key];
      else selectedKeys[key] = true;
      renderMemoryTab(resolveCurrentPresetSafe());
    },
    toggleMode: function () {
      selectMode = !selectMode;
      selectedKeys = {};
      renderMemoryTab(resolveCurrentPresetSafe());
    },
    exit: function () {
      selectMode = false;
      selectedKeys = {};
    },
    pruneToKeys: function (validKeys) {
      const allowed = {};
      (validKeys || []).forEach(function (k) { allowed[k] = true; });
      Object.keys(selectedKeys).forEach(function (k) {
        if (!allowed[k]) delete selectedKeys[k];
      });
    },
    selectedList: function (orderedKeys) {
      return (orderedKeys || []).filter(function (k) { return Boolean(selectedKeys[k]); });
    },
    setAll: function (orderedKeys, checked) {
      selectedKeys = {};
      if (checked) {
        (orderedKeys || []).forEach(function (k) { selectedKeys[k] = true; });
      }
      renderMemoryTab(resolveCurrentPresetSafe());
    },
  };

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

  function createSelectCheckbox(itemKey, checked) {
    const chk = hd.createElement("input");
    chk.type = "checkbox";
    chk.className = "yd-mem-check";
    chk.checked = Boolean(checked);
    chk.setAttribute("aria-label", "选中条目");
    chk.setAttribute("data-yd-mem-select-item", itemKey);
    chk.addEventListener("change", function (ev) {
      ev.stopPropagation();
      selection.toggle(itemKey);
    });
    return chk;
  }

  function setBannerWithLink(bannerEl, messageText, showSettingsLink) {
    bannerEl.innerHTML = "";
    const txt = hd.createElement("span");
    txt.textContent = messageText;
    bannerEl.appendChild(txt);
    if (showSettingsLink) {
      const linkBtn = hd.createElement("button");
      linkBtn.type = "button";
      linkBtn.className = "yd-mem-banner-link";
      linkBtn.setAttribute("data-yd-action", "mem-goto-settings");
      linkBtn.textContent = "前往设置";
      linkBtn.addEventListener("click", function () {
        selection.exit();
        memoryMode = "settings";
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      bannerEl.appendChild(linkBtn);
    }
  }

  function renderBatchBar(barEl, orderedKeys, actions) {
    const picked = selection.selectedList(orderedKeys);
    const allSelected = orderedKeys.length > 0 && picked.length === orderedKeys.length;
    barEl.innerHTML = "";
    barEl.style.display = "";

    const topRow = hd.createElement("div");
    topRow.className = "yd-mem-batch-top";
    const toggleAllBtn = hd.createElement("button");
    toggleAllBtn.type = "button";
    toggleAllBtn.className = "yd-mini-link";
    toggleAllBtn.setAttribute("data-yd-action", "mem-batch-toggle-all");
    toggleAllBtn.textContent = allSelected ? "取消全选" : "全选";
    toggleAllBtn.addEventListener("click", function () {
      selection.setAll(orderedKeys, !allSelected);
    });

    const countEl = hd.createElement("span");
    countEl.className = "yd-mem-batch-count";
    countEl.textContent = "已选 " + picked.length + " / " + orderedKeys.length + " 项";
    topRow.appendChild(toggleAllBtn);
    topRow.appendChild(countEl);

    const actRow = hd.createElement("div");
    actRow.className = "yd-mem-batch-actions";
    (actions || []).forEach(function (act) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = act.danger ? "yd-mini-link is-danger" : "yd-mini-link";
      btn.setAttribute("data-yd-mem-batch-action", act.key);
      btn.textContent = act.label;
      btn.disabled = picked.length === 0;
      btn.addEventListener("click", function () {
        if (!picked.length) return;
        act.onClick(picked);
      });
      actRow.appendChild(btn);
    });

    barEl.appendChild(topRow);
    barEl.appendChild(actRow);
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
    selection.exit();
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
    return batchToggleVolumesHidden([volume], hiddenFlag, expectedChatId,
      hiddenFlag ? ("已停用「" + volume.title + "」（保留楼层，不发给 AI）") : ("已启用「" + volume.title + "」")
    );
  }

  async function batchToggleVolumesHidden(volumes, hiddenFlag, expectedChatId, customToast) {
    return commitVolumeOperation(async function () {
      const list = Array.isArray(volumes) ? volumes.filter(Boolean) : [];
      if (!list.length) return { ok: false, error: "未选中总结楼层" };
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
      const payload = list.map(function (v) {
        return { message_id: v.messageId, is_hidden: Boolean(hiddenFlag) };
      });
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages(payload, { refresh: "affected" }));
      } finally {
        endSelfUpdate();
      }
      if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
      if (!isCleaned()) {
        showToast(customToast || ((hiddenFlag ? "已停用 " : "已启用 ") + payload.length + " 卷总结"));
      }
      return { ok: true };
    });
  }

  async function toggleCoveredFloorsHidden(volume, hiddenFlag, expectedChatId) {
    return batchToggleCoveredFloorsHidden([volume], hiddenFlag, expectedChatId);
  }

  async function batchToggleCoveredFloorsHidden(volumes, hiddenFlag, expectedChatId) {
    return commitVolumeOperation(async function () {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        return { ok: false, error: "未检测到酒馆消息写入接口" };
      }
      const seen = {};
      const ids = [];
      (Array.isArray(volumes) ? volumes : []).forEach(function (v) {
        if (!v || !Array.isArray(v.coveredMessageIds)) return;
        v.coveredMessageIds.forEach(function (mid) {
          if (seen[mid]) return;
          seen[mid] = true;
          ids.push(mid);
        });
      });
      if (!ids.length) {
        return { ok: false, error: "所选总结未关联原楼层" };
      }
      const loaded = loadAllChatMessagesSafe(false);
      if (!loaded.ok || !loaded.sessionOpen) {
        return { ok: false, error: loaded.error || "当前未打开聊天会话" };
      }
      if (isChatMismatch(expectedChatId, loaded.chatId)) {
        return { ok: false, error: "聊天会话已切换，操作已取消" };
      }
      const payload = ids.map(function (mid) {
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
    return batchDeleteVolumeFloors([volume], expectedChatId, true);
  }

  async function batchDeleteVolumeFloors(volumes, expectedChatId, singleMode) {
    return commitVolumeOperation(async function () {
      const targets = Array.isArray(volumes) ? volumes.filter(Boolean) : [];
      if (!targets.length) return { ok: false, error: "未选中总结楼层" };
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

      const validVolIds = {};
      const deleteMsgIds = [];
      for (let i = 0; i < targets.length; i++) {
        const vol = targets[i];
        const liveVolMsg = plainById[vol.messageId];
        if (!liveVolMsg || !isVolumeMessage(liveVolMsg)) {
          return { ok: false, error: "未找到对应总结楼层，可能已被删除或移动" };
        }
        const liveVolMeta = getVolumeMeta(liveVolMsg);
        const liveVolId = String((liveVolMeta && liveVolMeta.id) || vol.id || "").trim();
        if (liveVolId !== String(vol.id || "").trim()) {
          return { ok: false, error: "总结楼层索引已变化，请刷新列表后重试" };
        }
        validVolIds[liveVolId] = true;
        deleteMsgIds.push(vol.messageId);
      }
      deleteMsgIds.sort(function (a, b) { return a - b; });

      const restoreUpdates = [];
      loadedPlain.messages.forEach(function (pm, idx) {
        if (!pm || isVolumeMessage(pm)) return;
        const cid = getMsgFloorId(pm, idx);
        const src = swipeById[cid] || pm;
        const coverId = getMessageVolumeCoverId(src) || getMessageVolumeCoverId(pm);
        if (!coverId || !validVolIds[coverId]) return;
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
        await Promise.resolve(chatApi.deleteChatMessages(deleteMsgIds, { refresh: "all" }));
      } finally {
        endSelfUpdate();
      }
      if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
      if (!isCleaned()) {
        const headText = singleMode
          ? ("已删除「" + targets[0].title + "」")
          : ("已删除 " + targets.length + " 卷总结");
        showToast(headText + (restoreUpdates.length > 0 ? ("，并恢复 " + restoreUpdates.length + " 条原楼层") : ""));
      }
      return { ok: true };
    });
  }

  function batchDeleteSummaryBlocks(targets, expectedChatId) {
    memoryQueue = memoryQueue.then(async function () {
      if (isCleaned()) return;
      const list = Array.isArray(targets) ? targets.filter(Boolean) : [];
      if (!list.length) return;
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        showToast("未检测到酒馆消息写入接口", true);
        return;
      }
      const loaded = loadAllChatMessagesSafe(false);
      if (!loaded.ok || !loaded.sessionOpen) {
        showToast(loaded.error || "当前未打开聊天会话，操作已取消", true);
        return;
      }
      if (isChatMismatch(expectedChatId, loaded.chatId)) {
        showToast("聊天会话已切换，操作已取消", true);
        return;
      }
      const grouped = {};
      list.forEach(function (t) {
        const key = String(t.messageId);
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(t);
      });
      const updates = [];
      let removedCount = 0;
      Object.keys(grouped).forEach(function (midStr) {
        const messageId = Number(midStr);
        const targetMsg = loaded.messages.find(function (m, idx) {
          return getMsgFloorId(m, idx) === messageId;
        });
        if (!targetMsg) return;
        const rawText = getMsgRawText(targetMsg);
        let nextText = rawText;
        grouped[midStr]
          .slice()
          .sort(function (a, b) { return b.blockIndex - a.blockIndex; })
          .forEach(function (item) {
            const updated = deleteMemoryBlockInText(nextText, item.kind, item.blockIndex);
            if (updated !== nextText) {
              nextText = updated;
              removedCount += 1;
            }
          });
        if (nextText !== rawText) {
          updates.push({ message_id: messageId, message: nextText });
        }
      });
      if (!updates.length) return;
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages(updates, { refresh: "affected" }));
        if (isCleaned()) return;
        if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        showToast("已删除 " + removedCount + " 条摘要");
      } catch (err) {
        if (!isCleaned()) showToast("批量删除摘要失败：" + (err && err.message ? err.message : String(err)), true);
      } finally {
        endSelfUpdate();
      }
    });
    return memoryQueue;
  }

  function openGenerateVolumeDialog(existingVolume) {
    if (isCleaned()) return;
    const preset = resolveCurrentPresetSafe();
    if (!existingVolume && !isVolumesModuleToggleOn(preset && preset.prompts)) {
      showToast("请先在「记忆 → 设置」开启「启用总结」后再新增总结", true);
      return;
    }
    const loadedMsgs = loadAllChatMessagesSafe(false);
    if (!loadedMsgs.ok) {
      showToast(loadedMsgs.error || "读取聊天记录失败", true);
      return;
    }
    if (!loadedMsgs.sessionOpen) {
      showToast("当前未打开聊天会话，请先打开一个对话后再新增总结", true);
      return;
    }
    if (!loadedMsgs.messages.length) {
      showToast("当前会话暂无消息，无法新增总结", true);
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
    // 1. 4-way sub-tabs: 笔记 | 摘要 | 总结 | 设置
    const modeTabs = hd.createElement("div");
    modeTabs.className = "yd-mem-mode-tabs";
    const modeBtns = {};
    [
      { key: "notes", label: "笔记" },
      { key: "summary", label: "摘要" },
      { key: "volumes", label: "总结" },
      { key: "settings", label: "设置" },
    ].forEach(function (md) {
      const mBtn = hd.createElement("button");
      mBtn.type = "button";
      mBtn.className = "yd-mem-mode-btn" + (memoryMode === md.key ? " is-active" : "");
      mBtn.setAttribute("data-yd-mem-mode", md.key);
      mBtn.textContent = md.label;
      mBtn.addEventListener("click", function () {
        if (memoryMode === md.key) return;
        selection.exit();
        memoryMode = md.key;
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      modeBtns[md.key] = mBtn;
      modeTabs.appendChild(mBtn);
    });

    // 2. Settings sub-tab pane (kept mounted so DOM hooks stay live & input focus never resets)
    const settingsController = createMemorySettingsPane({
      hd,
      buildHelpHead,
      showToast,
      isCleaned,
      syncRegexChange,
      applyMemoryDepthToTavernList,
      applyMemoryDepthToPreset,
      renderFromPreset,
      togglePresetMemoryModule,
      resolveCurrentPresetSafe,
      renderMemoryTab,
      setSwitchVisual,
      isPresetPromptEnabled,
      readLiveMemoryDepth,
    });

    // 3. Notes sub-tab filters + toolbar + disabled banner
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
        if (notesSubView === sv.key) return;
        selection.exit();
        notesSubView = sv.key;
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      notesSubBtns[sv.key] = btn;
      notesSubWrap.appendChild(btn);
    });

    const notesToolbar = hd.createElement("div");
    notesToolbar.className = "yd-rx-toolbar yd-mem-toolbar";
    const notesStatsEl = hd.createElement("span");
    notesStatsEl.className = "yd-muted";
    const notesToolBtns = hd.createElement("div");
    notesToolBtns.className = "yd-mem-toolbar-actions";
    const notesExtraBtn = hd.createElement("button");
    notesExtraBtn.type = "button";
    notesExtraBtn.className = "yd-mini-link";
    notesExtraBtn.style.display = "none";
    const notesSelectBtn = hd.createElement("button");
    notesSelectBtn.type = "button";
    notesSelectBtn.className = "yd-mini-link";
    notesSelectBtn.setAttribute("data-yd-action", "mem-select-toggle");
    notesSelectBtn.textContent = "多选";
    notesSelectBtn.style.display = "none";
    notesSelectBtn.addEventListener("click", function () { selection.toggleMode(); });
    const addNoteBtn = hd.createElement("button");
    addNoteBtn.type = "button";
    addNoteBtn.className = "yd-btn-sm";
    addNoteBtn.setAttribute("data-yd-action", "new-note");
    addNoteBtn.textContent = "新增";
    notesToolBtns.appendChild(notesExtraBtn);
    notesToolBtns.appendChild(notesSelectBtn);
    notesToolBtns.appendChild(addNoteBtn);
    notesToolbar.appendChild(notesStatsEl);
    notesToolbar.appendChild(notesToolBtns);

    const notesDisabledBanner = hd.createElement("div");
    notesDisabledBanner.className = "yd-mem-banner-muted";
    notesDisabledBanner.setAttribute("data-yd-notes-disabled-banner", "true");
    notesDisabledBanner.style.display = "none";

    // 4. Summary toolbar
    const summaryToolbar = hd.createElement("div");
    summaryToolbar.className = "yd-rx-toolbar yd-mem-toolbar";
    const summaryStatsEl = hd.createElement("span");
    summaryStatsEl.className = "yd-muted";
    const summaryToolBtns = hd.createElement("div");
    summaryToolBtns.className = "yd-mem-toolbar-actions";
    const summarySelectBtn = hd.createElement("button");
    summarySelectBtn.type = "button";
    summarySelectBtn.className = "yd-mini-link";
    summarySelectBtn.setAttribute("data-yd-action", "mem-select-toggle");
    summarySelectBtn.textContent = "多选";
    summarySelectBtn.style.display = "none";
    summarySelectBtn.addEventListener("click", function () { selection.toggleMode(); });
    const addMemBtn = hd.createElement("button");
    addMemBtn.type = "button";
    addMemBtn.className = "yd-btn-sm";
    addMemBtn.setAttribute("data-yd-action", "new-memory");
    addMemBtn.textContent = "新增";
    summaryToolBtns.appendChild(summarySelectBtn);
    summaryToolBtns.appendChild(addMemBtn);
    summaryToolbar.appendChild(summaryStatsEl);
    summaryToolbar.appendChild(summaryToolBtns);

    // 5. Volumes disabled banner + toolbar
    const volumesDisabledBanner = hd.createElement("div");
    volumesDisabledBanner.className = "yd-mem-banner-muted";
    volumesDisabledBanner.setAttribute("data-yd-volumes-disabled-banner", "true");
    volumesDisabledBanner.style.display = "none";

    const volumesToolbar = hd.createElement("div");
    volumesToolbar.className = "yd-rx-toolbar yd-mem-toolbar";
    const volumesStatsEl = hd.createElement("span");
    volumesStatsEl.className = "yd-muted";
    const volumesToolBtns = hd.createElement("div");
    volumesToolBtns.className = "yd-mem-toolbar-actions";
    const volumesSelectBtn = hd.createElement("button");
    volumesSelectBtn.type = "button";
    volumesSelectBtn.className = "yd-mini-link";
    volumesSelectBtn.setAttribute("data-yd-action", "mem-select-toggle");
    volumesSelectBtn.textContent = "多选";
    volumesSelectBtn.style.display = "none";
    volumesSelectBtn.addEventListener("click", function () { selection.toggleMode(); });
    const addVolBtn = hd.createElement("button");
    addVolBtn.type = "button";
    addVolBtn.className = "yd-btn-sm";
    addVolBtn.setAttribute("data-yd-action", "new-volume");
    addVolBtn.textContent = "新增";
    volumesToolBtns.appendChild(volumesSelectBtn);
    volumesToolBtns.appendChild(addVolBtn);
    volumesToolbar.appendChild(volumesStatsEl);
    volumesToolbar.appendChild(volumesToolBtns);

    // 6. Shared batch bar, load error banner, and feed list
    const batchBar = hd.createElement("div");
    batchBar.className = "yd-mem-batch-bar";
    batchBar.setAttribute("data-yd-mem-batch-bar", "true");
    batchBar.style.display = "none";

    const errEl = hd.createElement("div");
    errEl.className = "yd-error-banner";
    errEl.setAttribute("data-yd-memory-load-error", "true");
    errEl.style.display = "none";

    const feed = hd.createElement("div");
    feed.className = "yd-mem-feed";
    feed.setAttribute("data-yd-mem-feed", "true");

    body.appendChild(modeTabs);
    body.appendChild(settingsController.pane);
    body.appendChild(notesSubWrap);
    body.appendChild(notesDisabledBanner);
    body.appendChild(notesToolbar);
    body.appendChild(summaryToolbar);
    body.appendChild(volumesDisabledBanner);
    body.appendChild(volumesToolbar);
    body.appendChild(batchBar);
    body.appendChild(errEl);
    body.appendChild(feed);

    const viewObj = {
      modeBtns: modeBtns,
      settingsController: settingsController,
      notesSubWrap: notesSubWrap,
      notesSubBtns: notesSubBtns,
      notesToolbar: notesToolbar,
      notesStatsEl: notesStatsEl,
      notesExtraBtn: notesExtraBtn,
      notesSelectBtn: notesSelectBtn,
      addNoteBtn: addNoteBtn,
      notesDisabledBanner: notesDisabledBanner,
      summaryToolbar: summaryToolbar,
      summaryStatsEl: summaryStatsEl,
      summarySelectBtn: summarySelectBtn,
      addMemBtn: addMemBtn,
      volumesDisabledBanner: volumesDisabledBanner,
      volumesToolbar: volumesToolbar,
      volumesStatsEl: volumesStatsEl,
      volumesSelectBtn: volumesSelectBtn,
      addVolBtn: addVolBtn,
      batchBar: batchBar,
      errEl: errEl,
      feed: feed,
      latestMessages: [],
      latestChatId: null,
      latestSessionOpen: false,
      latestNotesStore: createEmptyNotesStore(),
    };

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
      if (notesSubView === "preview") {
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
        showToast("当前会话暂无消息，无法新增摘要", true);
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

  function syncSectionVisibility(view, activeKey) {
    const isSettings = activeKey === "settings";
    view.settingsController.pane.style.display = isSettings ? "" : "none";
    view.notesSubWrap.style.display = activeKey === "notes" ? "" : "none";
    view.notesToolbar.style.display = activeKey === "notes" ? "" : "none";
    if (activeKey !== "notes") view.notesDisabledBanner.style.display = "none";
    view.summaryToolbar.style.display = activeKey === "summary" ? "" : "none";
    view.volumesToolbar.style.display = activeKey === "volumes" ? "" : "none";
    if (activeKey !== "volumes") view.volumesDisabledBanner.style.display = "none";
    if (isSettings) {
      view.batchBar.style.display = "none";
      view.errEl.style.display = "none";
      view.feed.style.display = "none";
    } else {
      view.feed.style.display = "";
    }
  }

  function observeChatId(chatId) {
    if (lastObservedChatId !== null && chatId !== lastObservedChatId) {
      handleChatChanged();
    }
    lastObservedChatId = chatId;
  }

  const renderNotesSection = createNotesViewRenderer({
    hd,
    ICON_SPECS,
    createSvgIcon,
    openConfirmModal,
    openNoteItemModal,
    mutateSessionNotes,
    formatHistoryTime,
    isPresetPromptEnabled,
    syncSectionVisibility: syncSectionVisibility,
    getSubView: function () { return notesSubView; },
    observeChatId: observeChatId,
    setBannerWithLink: setBannerWithLink,
    renderBatchBar: renderBatchBar,
    selection: selection,
    createSelectCheckbox: createSelectCheckbox,
  });
  const renderSummarySection = createSummaryViewRenderer({
    hd,
    ICON_SPECS,
    createSvgIcon,
    openConfirmModal,
    openMemoryModal,
    loadAllChatMessagesSafe,
    applyChatMemoryUpdate,
    batchDeleteSummaryBlocks: batchDeleteSummaryBlocks,
    syncSectionVisibility: syncSectionVisibility,
    observeChatId: observeChatId,
    renderBatchBar: renderBatchBar,
    selection: selection,
    createSelectCheckbox: createSelectCheckbox,
  });
  const renderVolumesSection = createVolumesViewRenderer({
    hd,
    ICON_SPECS,
    createSvgIcon,
    openConfirmModal,
    loadAllChatMessagesSafe,
    openGenerateVolumeDialog,
    toggleSingleVolumeHidden,
    toggleCoveredFloorsHidden,
    deleteVolumeFloor,
    batchToggleVolumesHidden: batchToggleVolumesHidden,
    batchToggleCoveredFloorsHidden: batchToggleCoveredFloorsHidden,
    batchDeleteVolumeFloors: batchDeleteVolumeFloors,
    syncSectionVisibility: syncSectionVisibility,
    observeChatId: observeChatId,
    setBannerWithLink: setBannerWithLink,
    renderBatchBar: renderBatchBar,
    selection: selection,
    createSelectCheckbox: createSelectCheckbox,
  });

  function renderMemoryTab(preset) {
    if (!memoryView) {
      memoryView = createMemoryView();
    }
    const view = memoryView;
    const savedScrollTop = body.scrollTop;
    const keepRawFloors = view.settingsController.syncSettings(preset);
    Object.keys(view.modeBtns).forEach(function (k) {
      view.modeBtns[k].classList.toggle("is-active", memoryMode === k);
    });
    if (memoryMode === "settings") {
      syncSectionVisibility(view, "settings");
    } else if (memoryMode === "summary") {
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
    resetView: function () {
      memoryView = null;
      selection.exit();
    },
  };
}

export { createMemoryTab };
