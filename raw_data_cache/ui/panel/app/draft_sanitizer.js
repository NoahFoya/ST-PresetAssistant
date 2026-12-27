import { sanitizeDraftInnerTags } from "../core/regex.js";
import { isHostGenerating, readLatestAssistantMessage, resolveChatMessagesApi } from "../host/adapters.js";

// Serialized <draft> inner-tag sanitizer backed by queues.enqueueDraft dedup.
function createDraftSanitizer(deps) {
  const { store, queues } = deps;

  async function run(targetIdHint) {
    if (store.isCleaned() || isHostGenerating()) return false;
    const chatApi = resolveChatMessagesApi();
    if (!chatApi) return false;
    const target = readLatestAssistantMessage(chatApi, targetIdHint);
    if (!target || !target.text) return false;
    const nextText = sanitizeDraftInnerTags(target.text);
    if (nextText === target.text) return false;
    store.beginSelfUpdate();
    try {
      await Promise.resolve(
        chatApi.setChatMessages([{ message_id: target.messageId, message: nextText }], { refresh: "affected" })
      );
      return true;
    } finally {
      store.endSelfUpdate();
    }
  }

  function queue(targetIdHint) {
    if (store.isCleaned()) return;
    const id = Number.isFinite(targetIdHint) && targetIdHint >= 0 ? Math.floor(targetIdHint) : null;
    const key = id !== null ? String(id) : "__latest__";
    const pending = queues.enqueueDraft(key, function () {
      return run(id);
    });
    if (!pending || typeof pending.catch !== "function") return pending;
    return pending.catch(function (err) {
      if (typeof console !== "undefined" && typeof console.warn === "function") {
        console.warn("[ST-PresetAssistant] draft sanitize failed:", err);
      }
      return false;
    });
  }

  return { run: run, queue: queue };
}

export { createDraftSanitizer };
