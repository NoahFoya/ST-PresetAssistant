/**
 * Core v3 MemoryStore schema defaults, helpers, and atomic turn/scene/summary mutators.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

export const MAX_NOTES_HISTORY = 30;
export const DEFAULT_KEEP_RAW_TURNS = 10;
export const DEFAULT_KEEP_SCENE_TURNS = 4;
export const DEFAULT_VOLUME_BATCH_SIZE = 20;

export function deepClone(value) {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

export function normalizeKeywords(keywords) {
  if (!keywords) return [];
  if (Array.isArray(keywords)) {
    return [...new Set(keywords.map((k) => String(k || "").trim()).filter(Boolean))];
  }
  return [
    ...new Set(
      String(keywords)
        .split(/[、,，;；\s]+/)
        .map((k) => k.trim())
        .filter(Boolean)
    ),
  ];
}

export function nowIso() {
  return new Date().toISOString();
}

/**
 * Create a fresh v3 MemoryStore object.
 */
export function createEmptyMemoryStore() {
  return {
    schema_version: 3,
    notes: {
      next_id: 1,
      next_seq: 1,
      max_history: MAX_NOTES_HISTORY,
      sent_note_ids: [],
      items: [],
      history: [],
    },
    scenes: [],
    turns: [],
    volumes: [],
  };
}

/**
 * Normalize an arbitrary object into a valid v3 MemoryStore structure.
 */
export function ensureMemoryStore(store) {
  const base = createEmptyMemoryStore();
  if (!store || typeof store !== "object") return base;

  const out = deepClone(store);
  out.schema_version = 3;

  if (!out.notes || typeof out.notes !== "object") {
    out.notes = base.notes;
  } else {
    out.notes.items = Array.isArray(out.notes.items) ? out.notes.items : [];
    out.notes.history = Array.isArray(out.notes.history) ? out.notes.history : [];
    out.notes.sent_note_ids = Array.isArray(out.notes.sent_note_ids)
      ? out.notes.sent_note_ids.map((n) => Number(n)).filter(Number.isInteger)
      : [];
    out.notes.max_history =
      Number.isInteger(out.notes.max_history) && out.notes.max_history > 0
        ? out.notes.max_history
        : MAX_NOTES_HISTORY;

    const maxId = out.notes.items.reduce((m, it) => Math.max(m, Number(it?.id) || 0), 0);
    out.notes.next_id = Math.max(Number(out.notes.next_id) || 1, maxId + 1);

    const maxSeq = out.notes.history.reduce((m, h) => Math.max(m, Number(h?.seq) || 0), 0);
    out.notes.next_seq = Math.max(Number(out.notes.next_seq) || 1, maxSeq + 1);
  }

  out.scenes = Array.isArray(out.scenes) ? out.scenes : [];
  out.turns = Array.isArray(out.turns) ? out.turns : [];
  out.volumes = Array.isArray(out.volumes) ? out.volumes : [];
  return out;
}

/**
 * Record a scene state snapshot (appends to `store.scenes`).
 */
export function recordSceneState(store, scene) {
  const s = ensureMemoryStore(store);
  const entry = {
    turn_id: Number(scene?.turn_id ?? s.turns.length + 1),
    time: String(scene?.time || "").trim(),
    location: String(scene?.location || "").trim(),
    present_characters: Array.isArray(scene?.present_characters)
      ? scene.present_characters.map((c) => String(c || "").trim()).filter(Boolean)
      : String(scene?.present_characters || "")
          .split(/[、,，]/)
          .map((c) => c.trim())
          .filter(Boolean),
    transition: scene?.transition ? String(scene.transition).trim() : "",
  };
  s.scenes.push(entry);
  return { store: s, scene: entry };
}

/**
 * Save or update a turn summary on the specified turn in `store.turns`.
 */
export function saveTurnSummary(store, turnId, summary) {
  const s = ensureMemoryStore(store);
  const target = s.turns.find((t) => Number(t.turn_id) === Number(turnId));
  if (!target) {
    throw new Error(`Turn not found for turn_id=${turnId}`);
  }
  const normalized =
    typeof summary === "string"
      ? { keywords: [], text: summary.trim(), knowledge_boundaries: "" }
      : {
          keywords: normalizeKeywords(summary?.keywords),
          text: String(summary?.text || summary?.summary || "").trim(),
          knowledge_boundaries: String(summary?.knowledge_boundaries || "").trim(),
        };
  target.summary = normalized;
  return { store: s, turn: deepClone(target) };
}

/**
 * Append a completed turn to `store.turns` (or update existing by `turn_id`).
 */
export function recordTurn(store, turn) {
  const s = ensureMemoryStore(store);
  const turnId = Number(
    turn?.turn_id ??
      s.turns.reduce((max, t) => Math.max(max, Number(t.turn_id) || 0), 0) + 1
  );
  const normalized = {
    turn_id: turnId,
    user_input: String(turn?.user_input || ""),
    narrative: String(turn?.narrative || ""),
    summary: turn?.summary
      ? typeof turn.summary === "string"
        ? { keywords: [], text: turn.summary.trim(), knowledge_boundaries: "" }
        : {
            keywords: normalizeKeywords(turn.summary.keywords),
            text: String(turn.summary.text || turn.summary.summary || "").trim(),
            knowledge_boundaries: String(turn.summary.knowledge_boundaries || "").trim(),
          }
      : null,
    volume_id: turn?.volume_id ?? null,
  };
  const existingIdx = s.turns.findIndex((t) => Number(t.turn_id) === turnId);
  if (existingIdx >= 0) {
    normalized.volume_id = s.turns[existingIdx].volume_id ?? normalized.volume_id;
    s.turns[existingIdx] = normalized;
  } else {
    s.turns.push(normalized);
  }
  return { store: s, turn: deepClone(normalized) };
}
