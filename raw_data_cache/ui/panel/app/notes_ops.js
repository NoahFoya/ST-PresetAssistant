import { applyUpdateNotesToStore, isNotesModuleEnabled, parseUpdateNotesOps, renderNotesModuleBlock } from "../core/memory/index.js";
import { readChatNotesStoreSafe, readLatestAssistantMessage, resolveChatMessagesApi, resolvePresetApi, syncChatNotesPromptVar, writeChatNotesStoreAndPrompt } from "../host/adapters.js";

// Session notes synchronization, manual mutation, and post-reply settlement controller.
function createNotesOps(deps) {
  const { store, queues, getUi, onMemoryRefresh } = deps;
  let lastSyncedNotesEnabled = null;

  function isLiveNotesEnabled() {
    const api = resolvePresetApi();
    if (!api || !api.getPreset) return false;
    try {
      const cur = api.getPreset("in_use");
      return isNotesModuleEnabled(cur && cur.prompts);
    } catch (e) {
      return false;
    }
  }

  function getLastSyncedEnabled() {
    return lastSyncedNotesEnabled;
  }

  function syncNotesPromptForActiveChat(presetHint) {
    return queues.enqueueNotes(async function () {
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok || !loaded.sessionOpen) return;
      const enabled = presetHint
        ? isNotesModuleEnabled(presetHint.prompts)
        : isLiveNotesEnabled();
      lastSyncedNotesEnabled = enabled;
      try {
        await syncChatNotesPromptVar(loaded.store, enabled);
      } catch (e) {}
    });
  }

  function mutateSessionNotes(updaterFn, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    let outcome = { ok: false, error: "" };
    return queues.enqueueNotes(async function () {
      const ui = getUi();
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok) {
        outcome = { ok: false, error: loaded.error || "读取创作便笺失败" };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
        return;
      }
      if (!loaded.sessionOpen) {
        outcome = { ok: false, error: "当前未打开聊天会话，操作已取消" };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
        return;
      }
      if (options.expectedChatId !== undefined && options.expectedChatId !== null && loaded.chatId !== options.expectedChatId) {
        outcome = { ok: false, error: "聊天会话已切换，操作已取消" };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
        return;
      }
      const res = updaterFn(loaded.store);
      if (!res || res.ok === false) {
        outcome = res || { ok: false, error: "操作未执行" };
        return;
      }
      const nextStore = res.store || res;
      if (res.unchanged) {
        outcome = res;
        return;
      }
      try {
        const enabled = isLiveNotesEnabled();
        lastSyncedNotesEnabled = enabled;
        await writeChatNotesStoreAndPrompt(nextStore, enabled);
        outcome = res;
        if (onMemoryRefresh) onMemoryRefresh();
        if (options.okToast && ui && ui.showToast) ui.showToast(options.okToast);
      } catch (err) {
        outcome = { ok: false, error: "保存创作便笺失败：" + (err && err.message ? err.message : String(err)) };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
      }
    }).then(function () { return outcome; });
  }

  function queueNotesSettlement(hintId) {
    return queues.enqueueNotes(async function () {
      const enabled = isLiveNotesEnabled();
      if (!enabled) {
        store.runtime.pendingNotesGen = null;
        return;
      }
      const chatApi = resolveChatMessagesApi();
      const target = readLatestAssistantMessage(chatApi, hintId);
      if (!target || !target.text) return;
      const parsed = parseUpdateNotesOps(target.text);
      if (!parsed.hasBlock) return;
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok || !loaded.sessionOpen) return;
      const settleKey = (loaded.chatId || "") + "::" + target.messageId + "::" + parsed.rawBlock;
      if (settleKey === store.runtime.lastSettledNoteMsgKey) return;
      const pending = store.runtime.pendingNotesGen;
      const snapFloorIds = (pending && pending.chatId === loaded.chatId && Array.isArray(pending.sentFloorIds))
        ? pending.sentFloorIds
        : renderNotesModuleBlock(loaded.store).sentFloorIds;
      store.runtime.pendingNotesGen = null;
      store.runtime.lastSettledNoteMsgKey = settleKey;
      const res = applyUpdateNotesToStore(loaded.store, snapFloorIds, parsed.ops, { source: "ai" });
      if (!res.changed && res.blockedCount === 0) return;
      try {
        await writeChatNotesStoreAndPrompt(res.store, enabled);
        if (onMemoryRefresh) onMemoryRefresh();
        const ui = getUi();
        if (res.blockedCount > 0 && ui && ui.showToast) {
          ui.showToast("已拦截 " + res.blockedCount + " 条对锁定便笺的改动");
        }
      } catch (e) {}
    });
  }

  return {
    isLiveNotesEnabled: isLiveNotesEnabled,
    getLastSyncedEnabled: getLastSyncedEnabled,
    syncNotesPromptForActiveChat: syncNotesPromptForActiveChat,
    mutateSessionNotes: mutateSessionNotes,
    queueNotesSettlement: queueNotesSettlement,
  };
}

export { createNotesOps };
