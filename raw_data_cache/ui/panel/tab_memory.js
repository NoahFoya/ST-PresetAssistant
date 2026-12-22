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

  function renderNotesSection(view, preset) {
    const prompts = preset && preset.prompts;
    const toggleOn = isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false);
    const activeTask = resolveActiveCoreTask(prompts);
    const taskAllows = Boolean(!activeTask || !activeTask.spec || activeTask.spec.enableRenders);
    const enabled = toggleOn && taskAllows;
    syncSectionVisibility(view, "notes");
    view.catDescEl.textContent = "独立保存在当前会话变量中，开启后仅在「续写故事」时附带发送。";
    view.notesDisabledBanner.textContent = !toggleOn
      ? "当前已关闭「启用笔记」，发送时不会附带创作便笺，也不接收 <update_notes> 更新。"
      : "当前处于非「续写故事」模式，发送时不会附带创作便笺，也不接收 <update_notes> 更新。";
    view.notesDisabledBanner.style.display = enabled ? "none" : "";

    Object.keys(view.notesSubBtns).forEach(function (k) {
      view.notesSubBtns[k].classList.toggle("is-active", notesSubView === k);
    });

    const loaded = readChatNotesStoreSafe();
    if (lastObservedChatId !== null && loaded.chatId !== lastObservedChatId) {
      handleChatChanged();
    }
    lastObservedChatId = loaded.chatId;
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);
    view.latestNotesStore = loaded.store;

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen);
    view.addNoteBtn.disabled = false;
    view.addNoteBtn.classList.toggle("is-disabled", !canAdd);
    view.addNoteBtn.setAttribute("aria-disabled", String(!canAdd));
    view.notesExtraBtn.style.display = "none";

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.notesStatsEl.textContent = "无法读取笔记";
      if (view.headCountEl) view.headCountEl.textContent = "";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.notesStatsEl.textContent = "未打开聊天会话";
      if (view.headCountEl) view.headCountEl.textContent = "0 条";
      view.feed.innerHTML = "";
      const noChatEl = hd.createElement("div");
      noChatEl.className = "yd-mem-empty";
      noChatEl.setAttribute("data-yd-mem-no-chat", "true");
      noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理笔记。";
      view.feed.appendChild(noChatEl);
      return;
    }

    const store = loaded.store;
    const totalActive = store.active.pending.length + store.active.direction.length;
    view.feed.innerHTML = "";

    if (notesSubView === "active") {
      view.notesStatsEl.textContent = "待承接 " + store.active.pending.length + " · 方向 " + store.active.direction.length;
      if (view.headCountEl) view.headCountEl.textContent = totalActive + " 条";
      if (totalActive === 0) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "当前暂无笔记条目；点击右上角「+ 新增」，或在对话中由模型按规则输出 <update_notes> 自动记录。";
        view.feed.appendChild(emptyEl);
        return;
      }
      let idxCursor = 0;
      [
        { key: "pending", title: "待承接事项", items: store.active.pending },
        { key: "direction", title: "创作方向", items: store.active.direction },
      ].forEach(function (sec) {
        if (!sec.items.length) return;
        const secHead = hd.createElement("div");
        secHead.className = "yd-mem-group-head";
        secHead.textContent = sec.title;
        const cntSpan = hd.createElement("span");
        cntSpan.textContent = sec.items.length + " 条";
        secHead.appendChild(cntSpan);
        view.feed.appendChild(secHead);

        sec.items.forEach(function (it) {
          const displayIdx = idxCursor++;
          const row = hd.createElement("div");
          row.className = "yd-mem-note-row";
          row.setAttribute("data-yd-note-id", it.id);
          row.setAttribute("data-yd-note-list", sec.key);

          const noteBody = hd.createElement("div");
          noteBody.className = "yd-mem-note-body";
          const tagsRow = hd.createElement("div");
          tagsRow.className = "yd-mem-note-tags";
          const idxPill = hd.createElement("span");
          idxPill.className = "yd-mem-idx-pill";
          idxPill.textContent = "[" + displayIdx + "]";
          tagsRow.appendChild(idxPill);
          if (it.locked) {
            const lkPill = hd.createElement("span");
            lkPill.className = "yd-mem-cat-pill";
            lkPill.textContent = "已锁定";
            tagsRow.appendChild(lkPill);
          }
          const txtEl = hd.createElement("div");
          txtEl.className = "yd-mem-note-text";
          txtEl.textContent = it.text;
          noteBody.appendChild(tagsRow);
          noteBody.appendChild(txtEl);

          const acts = hd.createElement("div");
          acts.className = "yd-mem-note-actions";

          const lockBtn = hd.createElement("button");
          lockBtn.type = "button";
          lockBtn.className = "yd-icon-action" + (it.locked ? " is-locked" : "");
          lockBtn.title = it.locked ? "取消锁定（模型不可见）" : "锁定（模型不可见，防止自动修改或归档）";
          lockBtn.setAttribute("data-yd-note-lock", it.id);
          lockBtn.appendChild(createSvgIcon("0 0 24 24", it.locked ? ICON_SPECS.lock : ICON_SPECS.unlock, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          lockBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return toggleManualNoteLocked(curStore, it.id);
            }, { expectedChatId: view.latestChatId, okToast: it.locked ? "已取消锁定" : "已锁定该条目" });
          });

          const editBtn = hd.createElement("button");
          editBtn.type = "button";
          editBtn.className = "yd-icon-action";
          editBtn.title = "编辑该条目";
          editBtn.setAttribute("data-yd-note-edit", it.id);
          editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          editBtn.addEventListener("click", function () {
            openNoteItemModal({ mode: "edit", listKey: sec.key, item: it, chatId: view.latestChatId });
          });

          const archBtn = hd.createElement("button");
          archBtn.type = "button";
          archBtn.className = "yd-mini-link";
          archBtn.textContent = "归档";
          archBtn.title = "移入已归档（后续不再发给模型）";
          archBtn.setAttribute("data-yd-note-archive", it.id);
          archBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return archiveManualNote(curStore, it.id, "手动归档");
            }, { expectedChatId: view.latestChatId, okToast: "已归档，后续不再发给模型" });
          });

          acts.appendChild(lockBtn);
          acts.appendChild(editBtn);
          acts.appendChild(archBtn);
          row.appendChild(noteBody);
          row.appendChild(acts);
          view.feed.appendChild(row);
        });
      });
      return;
    }

    if (notesSubView === "history") {
      const list = store.history.slice().reverse();
      view.notesStatsEl.textContent = "最近 " + list.length + " / " + MAX_NOTES_HISTORY + " 条变更";
      if (view.headCountEl) view.headCountEl.textContent = list.length + " 条记录";
      if (!list.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "暂无变更记录；每次 AI 更新、手动改动或恢复都会在此留存明细。";
        view.feed.appendChild(emptyEl);
        return;
      }
      list.forEach(function (h) {
        const card = hd.createElement("div");
        card.className = "yd-mem-card";
        card.setAttribute("data-yd-notes-history-seq", String(h.seq));

        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        const badge = hd.createElement("span");
        badge.className = "yd-mem-badge" + (h.source === "manual" ? " is-summary" : (h.source === "restore" ? " is-recap" : ""));
        badge.textContent = h.source === "manual" ? "手动" : (h.source === "restore" ? "恢复" : "AI 更新");
        const metaSpan = hd.createElement("span");
        metaSpan.className = "yd-mem-floor";
        const ts = formatHistoryTime(h.at);
        metaSpan.textContent = "#" + h.seq + (ts ? " · " + ts : "");
        metaLeft.appendChild(badge);
        metaLeft.appendChild(metaSpan);

        const revertBtn = hd.createElement("button");
        revertBtn.type = "button";
        revertBtn.className = "yd-mini-link";
        revertBtn.textContent = "恢复到此前状态";
        revertBtn.setAttribute("data-yd-notes-revert", String(h.seq));
        revertBtn.addEventListener("click", function () {
          mutateSessionNotes(function (curStore) {
            return restoreNotesToBeforeHistory(curStore, h.seq);
          }, { expectedChatId: view.latestChatId, okToast: "已恢复到变更 #" + h.seq + " 之前的状态" });
        });
        cardHead.appendChild(metaLeft);
        cardHead.appendChild(revertBtn);
        card.appendChild(cardHead);

        const opsWrap = hd.createElement("div");
        opsWrap.className = "yd-mem-note-list";
        (h.ops || []).forEach(function (op) {
          const opRow = hd.createElement("div");
          opRow.className = "yd-mem-op-row";
          const opTag = hd.createElement("span");
          opTag.className = "yd-mem-op-tag" + (op.op === "archive" ? " is-archive" : (op.op === "blocked" ? " is-blocked" : ""));
          const labelMap = { add: "新增", modify: "修改", archive: "归档", blocked: "已拦截", restore: "恢复" };
          const listLabel = op.list === "direction" ? "创作方向" : (op.list === "pending" ? "待承接事项" : "");
          opTag.textContent = (labelMap[op.op] || op.op) + (listLabel ? "·" + listLabel : "");
          const opBody = hd.createElement("div");
          opBody.className = "yd-mem-op-body";
          if (op.op === "modify") {
            opBody.textContent = op.before + " → " + op.after;
          } else if (op.op === "archive") {
            opBody.textContent = op.before + (op.reason ? "（依据：" + op.reason + "）" : "");
          } else if (op.op === "blocked") {
            opBody.textContent = "锁定保护：" + (op.text || "") + (op.attemptedOp === "archive" ? "（未执行归档）" : "（未执行修改）");
          } else {
            opBody.textContent = op.after || op.text || "";
          }
          opRow.appendChild(opTag);
          opRow.appendChild(opBody);
          opsWrap.appendChild(opRow);
        });
        card.appendChild(opsWrap);
        view.feed.appendChild(card);
      });
      return;
    }

    if (notesSubView === "archived") {
      const list = store.archived;
      view.notesStatsEl.textContent = "共 " + list.length + " 条已归档（不发给模型）";
      if (view.headCountEl) view.headCountEl.textContent = list.length + " 条归档";
      if (list.length > 0) {
        view.notesExtraBtn.textContent = "清空归档";
        view.notesExtraBtn.style.display = "";
      }
      if (!list.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "暂无已归档条目。归档后的内容不会再发给模型，但可在此恢复。";
        view.feed.appendChild(emptyEl);
        return;
      }
      list.forEach(function (it) {
        const row = hd.createElement("div");
        row.className = "yd-mem-note-row is-archived";
        row.setAttribute("data-yd-archived-id", it.id);

        const noteBody = hd.createElement("div");
        noteBody.className = "yd-mem-note-body";
        const tagsRow = hd.createElement("div");
        tagsRow.className = "yd-mem-note-tags";
        const listPill = hd.createElement("span");
        listPill.className = "yd-mem-arch-pill";
        listPill.textContent = it.list === "direction" ? "创作方向" : "待承接事项";
        tagsRow.appendChild(listPill);
        const txtEl = hd.createElement("div");
        txtEl.className = "yd-mem-note-text";
        txtEl.textContent = it.text;
        noteBody.appendChild(tagsRow);
        noteBody.appendChild(txtEl);
        if (it.reason) {
          const rEl = hd.createElement("div");
          rEl.className = "yd-mem-floor";
          rEl.textContent = "依据：" + it.reason;
          noteBody.appendChild(rEl);
        }

        const acts = hd.createElement("div");
        acts.className = "yd-mem-note-actions";
        const restoreBtn = hd.createElement("button");
        restoreBtn.type = "button";
        restoreBtn.className = "yd-mini-link";
        restoreBtn.textContent = "恢复";
        restoreBtn.setAttribute("data-yd-archived-restore", it.id);
        restoreBtn.addEventListener("click", function () {
          mutateSessionNotes(function (curStore) {
            return restoreArchivedNote(curStore, it.id);
          }, { expectedChatId: view.latestChatId, okToast: "已恢复到当前笔记" });
        });
        const delBtn = hd.createElement("button");
        delBtn.type = "button";
        delBtn.className = "yd-icon-action is-danger";
        delBtn.title = "永久删除";
        delBtn.setAttribute("data-yd-archived-del", it.id);
        delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        delBtn.addEventListener("click", function () {
          mutateSessionNotes(function (curStore) {
            return { store: deleteArchivedNote(curStore, it.id), ok: true };
          }, { expectedChatId: view.latestChatId, okToast: "已删除归档条目" });
        });
        acts.appendChild(restoreBtn);
        acts.appendChild(delBtn);
        row.appendChild(noteBody);
        row.appendChild(acts);
        view.feed.appendChild(row);
      });
      return;
    }

    const previewText = renderNotesModuleBlock(store.active).text;
    view.notesStatsEl.textContent = "实际发送预览 · " + previewText.length + " 字符";
    if (view.headCountEl) view.headCountEl.textContent = previewText.length + " 字";
    view.notesExtraBtn.textContent = "复制";
    view.notesExtraBtn.style.display = "";
    const pre = hd.createElement("pre");
    pre.className = "yd-mem-preview-pre";
    pre.setAttribute("data-yd-notes-preview", "true");
    pre.textContent = previewText;
    view.feed.appendChild(pre);
  }

  function renderSummarySection(view, summaryDepth) {
    syncSectionVisibility(view, "summary");
    view.catDescEl.textContent = "随 AI 回复写入楼层末尾；仅显示未归卷楼层，超出分层楼层后改发摘要。";

    const loaded = loadAllChatMessagesSafe(false);
    if (lastObservedChatId !== null && loaded.chatId !== lastObservedChatId) {
      handleChatChanged();
    }
    lastObservedChatId = loaded.chatId;
    view.latestMessages = loaded.messages || [];
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen && view.latestMessages.length > 0);
    view.addMemBtn.disabled = false;
    view.addMemBtn.classList.toggle("is-disabled", !canAdd);
    view.addMemBtn.setAttribute("aria-disabled", String(!canAdd));

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.summaryStatsEl.textContent = "无法读取聊天楼层";
      if (view.headCountEl) view.headCountEl.textContent = "";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.summaryStatsEl.textContent = "未打开聊天会话";
      if (view.headCountEl) view.headCountEl.textContent = "0 条";
      view.feed.innerHTML = "";
      const noChatEl = hd.createElement("div");
      noChatEl.className = "yd-mem-empty";
      noChatEl.setAttribute("data-yd-mem-no-chat", "true");
      noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理摘要。";
      view.feed.appendChild(noChatEl);
      return;
    }

    // 与 SillyTavern 原生 depth 一致：仅未隐藏消息参与 depth 计数；展示时进一步排除已归卷楼层与独立总结楼层。
    const usableMessages = view.latestMessages.filter(function (m) {
      return m && typeof m === "object" && !isMessageHiddenFlag(m);
    });
    const timeline = buildMemoryTimeline(usableMessages, summaryDepth);
    const visibleCards = [];
    timeline.forEach(function (floor) {
      const origMsg = usableMessages.find(function (m, idx) { return getMsgFloorId(m, idx) === floor.messageId; });
      if (origMsg && (isVolumeMessage(origMsg) || getMessageVolumeCoverId(origMsg))) return;
      floor.blocks.forEach(function (blk) {
        if (blk.kind !== "summary") return;
        visibleCards.push({ floor: floor, blk: blk });
      });
    });

    view.summaryStatsEl.textContent = "未归卷 " + visibleCards.length + " 条摘要 · 分层 " + (summaryDepth > 0 ? (summaryDepth + " 层") : "关闭");
    if (view.headCountEl) view.headCountEl.textContent = visibleCards.length + " 条";

    view.feed.innerHTML = "";
    if (!visibleCards.length) {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-mem-empty";
      emptyEl.textContent = view.latestMessages.length === 0
        ? "当前会话暂无消息，发送或生成对话后可在此查看和编辑 <summary>。"
        : "当前没有未归卷的 <summary> 摘要；开启「启用摘要」后会在回复末尾生成，也可点击「+ 新增摘要」手动添加。";
      view.feed.appendChild(emptyEl);
      return;
    }

    let dividerInserted = false;
    visibleCards.forEach(function (entry) {
      const floor = entry.floor;
      const blk = entry.blk;
      if (summaryDepth > 0 && !dividerInserted && floor.depth >= summaryDepth) {
        dividerInserted = true;
        const divEl = hd.createElement("div");
        divEl.className = "yd-mem-divider";
        divEl.setAttribute("data-yd-mem-divider", "true");
        divEl.textContent = "以下超出最近 " + summaryDepth + " 层原文范围";
        view.feed.appendChild(divEl);
      }

      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (floor.isFarLayer ? " is-far" : "");
      card.setAttribute("data-yd-mem-kind", blk.kind);
      card.setAttribute("data-yd-mem-floor", String(floor.floorNumber));

      const cardHead = hd.createElement("div");
      cardHead.className = "yd-mem-card-head";
      const metaLeft = hd.createElement("div");
      metaLeft.className = "yd-mem-card-meta";
      const badge = hd.createElement("span");
      badge.className = "yd-mem-badge is-summary";
      badge.textContent = "摘要";
      const floorSpan = hd.createElement("span");
      floorSpan.className = "yd-mem-floor";
      const depthTag = floor.depth === 0 ? "最新" : ("D" + floor.depth);
      floorSpan.textContent = "#" + floor.floorNumber + " · " + depthTag + (floor.isFarLayer ? " · 发送摘要" : " · 发送原文");
      metaLeft.appendChild(badge);
      metaLeft.appendChild(floorSpan);

      const acts = hd.createElement("div");
      acts.className = "yd-rx-row-actions";
      const editBlkBtn = hd.createElement("button");
      editBlkBtn.type = "button";
      editBlkBtn.className = "yd-icon-action";
      editBlkBtn.title = "编辑摘要";
      editBlkBtn.setAttribute("data-yd-mem-edit-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
      editBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
        fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
      }));
      editBlkBtn.addEventListener("click", function () {
        openMemoryModal({
          mode: "edit-block",
          kind: blk.kind,
          messageId: floor.messageId,
          blockIndex: blk.blockIndex,
          rawInner: blk.inner,
          chatId: view.latestChatId,
        });
      });

      const delBlkBtn = hd.createElement("button");
      delBlkBtn.type = "button";
      delBlkBtn.className = "yd-icon-action is-danger";
      delBlkBtn.title = "删除整块摘要";
      delBlkBtn.setAttribute("data-yd-mem-del-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
      delBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
        fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
      }));
      delBlkBtn.addEventListener("click", function () {
        const snapChatId = view.latestChatId;
        openConfirmModal({
          title: "确认删除摘要",
          message: "确认从第 #" + floor.floorNumber + " 楼删除该摘要块？正文叙述将保留，该操作会同步改写聊天消息。",
          confirmLabel: "确认删除",
          cancelLabel: "取消",
          danger: true,
          isMemoryConfirm: true,
          onConfirm: function () {
            return applyChatMemoryUpdate(floor.messageId, function (raw) {
              return deleteMemoryBlockInText(raw, blk.kind, blk.blockIndex);
            }, "已从第 #" + floor.floorNumber + " 楼移除摘要", snapChatId);
          },
        });
      });

      acts.appendChild(editBlkBtn);
      acts.appendChild(delBlkBtn);
      cardHead.appendChild(metaLeft);
      cardHead.appendChild(acts);
      card.appendChild(cardHead);

      const textDiv = hd.createElement("div");
      textDiv.className = "yd-mem-text";
      textDiv.textContent = blk.inner || "（空内容）";
      card.appendChild(textDiv);
      view.feed.appendChild(card);
    });
  }

  function renderVolumesSection(view, preset, keepRawFloors) {
    syncSectionVisibility(view, "volumes");
    const prompts = preset && preset.prompts;
    const toggleOn = isVolumesModuleToggleOn(prompts);
    const activeTask = resolveActiveCoreTask(prompts);
    const isIdle = Boolean(activeTask && activeTask.id === "yd_task_idle");
    view.catDescEl.textContent = "每卷以独立总结楼层（<recap>）插入区间之后并隐藏原楼层；生成时参考全部已有总结。";
    view.volumesDisabledBanner.textContent = !toggleOn
      ? "当前已关闭「启用总结」，已暂停自动总结与新插入操作；已有总结楼层维持原样。"
      : "当前处于「空载模式」，已暂停自动总结；已有总结楼层维持原样。";
    view.volumesDisabledBanner.style.display = (!toggleOn || isIdle) ? "" : "none";

    const loaded = loadAllChatMessagesSafe(false);
    if (lastObservedChatId !== null && loaded.chatId !== lastObservedChatId) {
      handleChatChanged();
    }
    lastObservedChatId = loaded.chatId;
    view.latestMessages = loaded.messages || [];
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen && toggleOn);
    view.addVolBtn.disabled = false;
    view.addVolBtn.classList.toggle("is-disabled", !canAdd);
    view.addVolBtn.setAttribute("aria-disabled", String(!canAdd));

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.volumesStatsEl.textContent = "无法读取聊天楼层";
      if (view.headCountEl) view.headCountEl.textContent = "";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.volumesStatsEl.textContent = "未打开聊天会话";
      if (view.headCountEl) view.headCountEl.textContent = "0 卷";
      view.feed.innerHTML = "";
      const noChatEl = hd.createElement("div");
      noChatEl.className = "yd-mem-empty";
      noChatEl.setAttribute("data-yd-mem-no-chat", "true");
      noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理总结。";
      view.feed.appendChild(noChatEl);
      return;
    }

    const scan = scanChatVolumes(view.latestMessages);
    const vols = scan.volumes;
    const eligible = Math.max(0, scan.unrolledFloors.length - Math.max(0, keepRawFloors || 0));
    const memPrefs = loadMemoryPrefs();
    view.volumesStatsEl.textContent = "已归 " + vols.length + " 卷 · 待归卷 " + eligible + "/" + memPrefs.volumeBatchSize + " 楼";
    if (view.headCountEl) view.headCountEl.textContent = vols.length + " 卷";

    view.feed.innerHTML = "";
    if (!vols.length) {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-mem-empty";
      emptyEl.textContent = "当前暂无独立总结楼层。点击上方「+ 生成总结」或输入栏快捷按钮即可生成并插入。";
      view.feed.appendChild(emptyEl);
      return;
    }

    vols.forEach(function (vol) {
      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (vol.isHidden ? " is-far" : "");
      card.setAttribute("data-yd-volume-id", vol.id);
      card.setAttribute("data-yd-volume-floor", String(vol.messageId));

      const cardHead = hd.createElement("div");
      cardHead.className = "yd-mem-card-head";
      const metaLeft = hd.createElement("div");
      metaLeft.className = "yd-mem-card-meta";
      const badge = hd.createElement("span");
      badge.className = "yd-mem-badge is-recap";
      badge.textContent = vol.title;
      const floorSpan = hd.createElement("span");
      floorSpan.className = "yd-mem-floor";
      floorSpan.textContent = "#" + vol.messageId;
      const statusPill = hd.createElement("span");
      statusPill.className = vol.isHidden ? "yd-mem-arch-pill" : "yd-mem-cat-pill";
      statusPill.textContent = vol.isHidden ? "已停用" : "发送中";
      metaLeft.appendChild(badge);
      metaLeft.appendChild(floorSpan);
      metaLeft.appendChild(statusPill);
      if (vol.coveredCount > 0) {
        const hidePill = hd.createElement("span");
        hidePill.className = "yd-mem-arch-pill";
        hidePill.textContent = vol.hiddenCoveredCount === vol.coveredCount
          ? ("原楼层已隐藏(" + vol.coveredCount + ")")
          : (vol.hiddenCoveredCount > 0 ? ("部分隐藏(" + vol.hiddenCoveredCount + "/" + vol.coveredCount + ")") : ("原楼层可见(" + vol.coveredCount + ")"));
        metaLeft.appendChild(hidePill);
      }

      const delBtn = hd.createElement("button");
      delBtn.type = "button";
      delBtn.className = "yd-icon-action is-danger";
      delBtn.title = "删除该总结楼层";
      delBtn.setAttribute("data-yd-vol-del", vol.id);
      delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
        fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
      }));
      delBtn.addEventListener("click", function () {
        const snapChatId = view.latestChatId;
        openConfirmModal({
          title: "删除总结楼层",
          message: "确认删除「" + vol.title + "」（#" + vol.messageId + "）？" + (vol.hiddenCoveredCount > 0 ? ("删除后将一并恢复该卷隐藏的 " + vol.hiddenCoveredCount + " 条原楼层。") : "关联的原聊天存档不受影响。"),
          confirmLabel: "确认删除",
          cancelLabel: "取消",
          danger: true,
          isMemoryConfirm: true,
          onConfirm: function () {
            return deleteVolumeFloor(vol, snapChatId);
          },
        });
      });

      cardHead.appendChild(metaLeft);
      cardHead.appendChild(delBtn);
      card.appendChild(cardHead);

      const textDiv = hd.createElement("div");
      textDiv.className = "yd-mem-text";
      textDiv.textContent = vol.text || "（空内容）";
      card.appendChild(textDiv);

      const actRow = hd.createElement("div");
      actRow.className = "yd-mem-vol-actions";

      const enBtn = hd.createElement("button");
      enBtn.type = "button";
      enBtn.className = "yd-mini-link" + (vol.isHidden ? "" : " is-active");
      enBtn.setAttribute("data-yd-vol-toggle", vol.id);
      enBtn.textContent = vol.isHidden ? "启用本卷" : "停用本卷";
      enBtn.addEventListener("click", function () {
        toggleSingleVolumeHidden(vol, !vol.isHidden, view.latestChatId);
      });
      actRow.appendChild(enBtn);

      if (vol.coveredCount > 0) {
        const allHidden = vol.hiddenCoveredCount === vol.coveredCount;
        const hideBtn = hd.createElement("button");
        hideBtn.type = "button";
        hideBtn.className = "yd-mini-link";
        hideBtn.setAttribute("data-yd-vol-hide-toggle", vol.id);
        hideBtn.textContent = allHidden ? "恢复原楼层" : "隐藏原楼层";
        hideBtn.addEventListener("click", function () {
          toggleCoveredFloorsHidden(vol, !allHidden, view.latestChatId);
        });
        actRow.appendChild(hideBtn);
      }

      const editBtn = hd.createElement("button");
      editBtn.type = "button";
      editBtn.className = "yd-mini-link";
      editBtn.setAttribute("data-yd-vol-edit", vol.id);
      editBtn.textContent = "编辑";
      editBtn.addEventListener("click", function () {
        openGenerateVolumeDialog(vol);
      });
      actRow.appendChild(editBtn);

      card.appendChild(actRow);
      view.feed.appendChild(card);
    });
  }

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
