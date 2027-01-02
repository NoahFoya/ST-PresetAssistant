/**
 * Note v3 state machine:
 * - Strictly executes `modify -> delete -> add`
 * - Enforces `sent_note_ids` whitelist & `locked` guard for AI sources
 * - AI delete performs soft-archive (`archived: true, archived_by: "ai"`)
 * - Bounded 30-step rollback history
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

import {
  deepClone,
  ensureMemoryStore,
  MAX_NOTES_HISTORY,
  normalizeKeywords,
  nowIso,
} from "./store.mjs";

const AI_GUARDED_SOURCES = new Set(["ai", "tool", "tag"]);

/**
 * Apply note operations strictly in `modify -> delete -> add` order.
 */
export function applyNoteOperations(store, ops, options = {}) {
  const { source = "tool", turnId = null } = options;
  const s = ensureMemoryStore(store);
  const opList = Array.isArray(ops) ? ops : [];

  if (opList.length === 0) {
    return {
      store: s,
      applied: [],
      blocked: [],
      history_entry: null,
    };
  }

  const guarded = AI_GUARDED_SOURCES.has(source);
  const sentSet = new Set(s.notes.sent_note_ids);
  const beforeItems = deepClone(s.notes.items);

  const modifies = [];
  const deletes = [];
  const adds = [];
  for (const op of opList) {
    if (!op || typeof op !== "object") continue;
    const kind = String(op.op || op.type || "").toLowerCase();
    if (kind === "modify" || kind === "update") modifies.push({ ...op, op: "modify" });
    else if (kind === "delete" || kind === "archive" || kind === "remove") deletes.push({ ...op, op: "delete" });
    else if (kind === "add" || kind === "create") adds.push({ ...op, op: "add" });
    else if (kind === "restore" || kind === "unarchive") modifies.push({ ...op, op: "restore" });
    else if (kind === "lock" || kind === "unlock") modifies.push({ ...op, op: kind });
  }

  const applied = [];
  const blocked = [];
  const ts = nowIso();
  const findItem = (id) => s.notes.items.find((it) => Number(it.id) === Number(id));

  // 1. Modify / Lock / Unlock / Restore
  for (const op of modifies) {
    const id = Number(op.id);
    const item = findItem(id);
    if (!item) {
      blocked.push({ op: op.op, id: op.id, reason: "not_found" });
      continue;
    }
    if (guarded && !sentSet.has(id)) {
      blocked.push({ op: op.op, id, reason: "not_in_sent_whitelist" });
      continue;
    }
    if (op.op === "modify") {
      if (guarded && item.locked) {
        blocked.push({ op: "modify", id, reason: "locked" });
        continue;
      }
      if (typeof op.text === "string") item.text = op.text.trim();
      if (op.keywords !== undefined) item.keywords = normalizeKeywords(op.keywords);
      if (turnId !== null && turnId !== undefined) item.updated_turn_id = turnId;
      applied.push({ op: "modify", id, keywords: deepClone(item.keywords), text: item.text });
    } else if (op.op === "restore") {
      if (guarded) {
        blocked.push({ op: "restore", id, reason: "manual_only" });
        continue;
      }
      item.archived = false;
      item.archived_at = null;
      item.archived_by = "";
      applied.push({ op: "restore", id });
    } else if (op.op === "lock" || op.op === "unlock") {
      if (guarded) {
        blocked.push({ op: op.op, id, reason: "manual_only" });
        continue;
      }
      item.locked = op.op === "lock";
      applied.push({ op: op.op, id });
    }
  }

  // 2. Delete (soft-archive)
  for (const op of deletes) {
    const id = Number(op.id);
    const item = findItem(id);
    if (!item) {
      blocked.push({ op: "delete", id: op.id, reason: "not_found" });
      continue;
    }
    if (guarded && !sentSet.has(id)) {
      blocked.push({ op: "delete", id, reason: "not_in_sent_whitelist" });
      continue;
    }
    if (guarded && item.locked) {
      blocked.push({ op: "delete", id, reason: "locked" });
      continue;
    }
    if (item.archived) {
      blocked.push({ op: "delete", id, reason: "already_archived" });
      continue;
    }
    item.archived = true;
    item.archived_at = ts;
    item.archived_by = guarded ? "ai" : "manual";
    if (turnId !== null && turnId !== undefined) item.updated_turn_id = turnId;
    applied.push({ op: "delete", id, archived_by: item.archived_by });
  }

  // 3. Add
  for (const op of adds) {
    const text = String(op.text || "").trim();
    if (!text) {
      blocked.push({ op: "add", reason: "empty_text" });
      continue;
    }
    const id = s.notes.next_id++;
    const item = {
      id,
      keywords: normalizeKeywords(op.keywords),
      text,
      locked: Boolean(!guarded && op.locked),
      archived: false,
      archived_at: null,
      archived_by: "",
      updated_turn_id: turnId ?? null,
    };
    s.notes.items.push(item);
    applied.push({ op: "add", id, keywords: deepClone(item.keywords), text: item.text });
  }

  let historyEntry = null;
  if (applied.length > 0 || blocked.length > 0) {
    historyEntry = {
      seq: s.notes.next_seq++,
      at: ts,
      source,
      ops: applied,
      blocked,
      before_items: beforeItems,
    };
    s.notes.history.push(historyEntry);
    const maxHist = s.notes.max_history || MAX_NOTES_HISTORY;
    if (s.notes.history.length > maxHist) {
      s.notes.history = s.notes.history.slice(s.notes.history.length - maxHist);
    }
  }

  return { store: s, applied, blocked, history_entry: historyEntry };
}

/**
 * Roll back notes state to the snapshot immediately before `targetSeq`.
 */
export function rollbackNotes(store, targetSeq) {
  const s = ensureMemoryStore(store);
  const entry = s.notes.history.find((h) => Number(h.seq) === Number(targetSeq));
  if (!entry) {
    throw new Error(`Note history entry not found for seq=${targetSeq}`);
  }
  const beforeItems = deepClone(s.notes.items);
  s.notes.items = deepClone(entry.before_items || []);
  const restoreEntry = {
    seq: s.notes.next_seq++,
    at: nowIso(),
    source: "restore",
    ops: [{ op: "restore_seq", target_seq: Number(targetSeq) }],
    blocked: [],
    before_items: beforeItems,
  };
  s.notes.history.push(restoreEntry);
  const maxHist = s.notes.max_history || MAX_NOTES_HISTORY;
  if (s.notes.history.length > maxHist) {
    s.notes.history = s.notes.history.slice(s.notes.history.length - maxHist);
  }
  return { store: s, restored_to_seq: Number(targetSeq), history_entry: restoreEntry };
}

/**
 * Query notes with optional keyword and archive filters.
 */
export function listNotes(store, options = {}) {
  const { keyword = null, includeArchived = false } = options;
  const s = ensureMemoryStore(store);
  const kw = keyword ? String(keyword).trim().toLowerCase() : "";
  return s.notes.items
    .filter((item) => {
      if (!includeArchived && item.archived) return false;
      if (!kw) return true;
      const inText = String(item.text || "").toLowerCase().includes(kw);
      const inKw = (item.keywords || []).some((k) => String(k).toLowerCase().includes(kw));
      return inText || inKw;
    })
    .map((item) => deepClone(item));
}

/**
 * Render active notes into a clean prompt block and optionally update `sent_note_ids`.
 */
export function renderActiveNotes(store, options = {}) {
  const { updateSentIds = true } = options;
  const s = ensureMemoryStore(store);
  const active = s.notes.items.filter((item) => !item.archived);
  const sentIds = active.map((item) => item.id);
  if (updateSentIds && store && typeof store === "object" && store.notes) {
    store.notes.sent_note_ids = [...sentIds];
  }
  s.notes.sent_note_ids = [...sentIds];

  if (active.length === 0) {
    return { text: "", sent_note_ids: sentIds };
  }

  const lines = active.map((item) => {
    const header = item.locked ? `#${item.id} [锁定]` : `#${item.id}`;
    const kwLine =
      Array.isArray(item.keywords) && item.keywords.length > 0
        ? `关键词：${item.keywords.join("、")}\n`
        : "";
    return `${header}\n${kwLine}${item.text}`;
  });

  return { text: lines.join("\n\n"), sent_note_ids: sentIds };
}
