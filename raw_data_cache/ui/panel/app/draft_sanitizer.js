import { sanitizeDraftInnerTags } from "../core/regex.js";
import { readLatestAssistantMessage, resolveChatMessagesApi } from "../host/adapters.js";

// Serialized <draft> inner-tag sanitizer with per-message deduplication.
function createDraftSanitizer(deps) {
  const { store, queues } = deps;
  const queuedIds = new Set();
  let isSanitizing = false;
  let activeId = null;

  async function run(targetIdHint) {
    if (store.isCleaned()) return false;
    const chatApi = resolveChatMessagesApi();
    if (!chatApi) return false;
    const target = readLatestAssistantMessage(chatApi, targetIdHint);
    if (!target || !target.text) return false;
    const nextText = sanitizeDraftInnerTags(target.text);
    if (nextText === target.text) return false;
    isSanitizing = true;
    activeId = target.messageId;
    store.beginSelfUpdate();
    try {
      await Promise.resolve(
        chatApi.setChatMessages([{ message_id: target.messageId, message: nextText }], { refresh: "affected" })
      );
      return true;
    } catch (e) {
      return false;
    } finally {
      isSanitizing = false;
      activeId = null;
      store.endSelfUpdate();
    }
  }

  function queue(targetIdHint) {
    if (store.isCleaned()) return;
    const hasNumericId = typeof targetIdHint === "number" && isFinite(targetIdHint) && targetIdHint >= 0;
    const key = hasNumericId ? Math.floor(targetIdHint) : "__latest__";
    if (isSanitizing && key === activeId) return;
    if (queuedIds.has(key)) return;
    queuedIds.add(key);
    return queues.enqueueDraft(function () {
      queuedIds.delete(key);
      return run(key === "__latest__" ? null : key);
    }).catch(function () {
      queuedIds.delete(key);
    });
  }

  return { run: run, queue: queue };
}

export { createDraftSanitizer };
