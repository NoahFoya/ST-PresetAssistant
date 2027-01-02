/**
 * L1/L2 memory windowing and FNV-1a fingerprinted non-destructive volume archiving.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

import {
  DEFAULT_KEEP_RAW_TURNS,
  DEFAULT_KEEP_SCENE_TURNS,
  DEFAULT_VOLUME_BATCH_SIZE,
  deepClone,
  ensureMemoryStore,
  normalizeKeywords,
} from "./store.mjs";

export class VolumeFingerprintError extends Error {
  /**
   * @param {string} message
   * @param {{ expected?: string, actual?: string }} [details]
   */
  constructor(message, details = {}) {
    super(message);
    this.name = "VolumeFingerprintError";
    this.expected = details.expected ?? "";
    this.actual = details.actual ?? "";
  }
}

/**
 * Select L1/L2 memory window mirroring upstream depth semantics:
 * - `depth 0 .. keep_raw_turns-1`: raw clean narrative only (no summary)
 * - `depth >= keep_raw_turns` (not archived in a volume): summary replaces raw when available, else fallback to raw
 * - `scenes`: last `keep_scene_turns` scene entries
 * - `volumes`: all committed volume recaps
 */
export function selectMemoryWindow(store, config = {}) {
  const s = ensureMemoryStore(store);
  const memCfg = config?.memory || config || {};
  const keepRaw = Number.isInteger(memCfg.keep_raw_turns)
    ? Math.max(0, memCfg.keep_raw_turns)
    : DEFAULT_KEEP_RAW_TURNS;
  const keepScenes = Number.isInteger(memCfg.keep_scene_turns)
    ? Math.max(0, memCfg.keep_scene_turns)
    : DEFAULT_KEEP_SCENE_TURNS;

  const unarchivedTurns = s.turns.filter((t) => !t.volume_id);
  const total = unarchivedTurns.length;
  const rawTurns = [];
  const summaryTurns = [];

  for (let i = 0; i < total; i += 1) {
    const turn = unarchivedTurns[i];
    const depth = total - 1 - i; // 0 = newest
    if (depth < keepRaw) {
      rawTurns.push(deepClone(turn));
    } else if (turn.summary && typeof turn.summary.text === "string" && turn.summary.text.trim()) {
      summaryTurns.push(deepClone(turn));
    } else {
      rawTurns.push(deepClone(turn));
    }
  }

  const recentScenes = keepScenes > 0 ? s.scenes.slice(-keepScenes).map((sc) => deepClone(sc)) : [];
  const volumes = memCfg.volumes === false ? [] : s.volumes.map((v) => deepClone(v));

  return {
    volumes,
    summary_turns: summaryTurns,
    raw_turns: rawTurns,
    recent_scenes: recentScenes,
    volume_count: volumes.length,
    summary_turn_ids: summaryTurns.map((t) => t.turn_id),
    raw_turn_ids: rawTurns.map((t) => t.turn_id),
    scene_turn_ids: recentScenes.map((sc) => sc.turn_id),
  };
}

/**
 * Compute unsigned 32-bit FNV-1a hash as 8-char lowercase hex (UTF-8, zero Node Buffer).
 */
export function computeFnv1a32(text) {
  const str = String(text ?? "");
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    const bytes =
      code < 0x80
        ? [code]
        : code < 0x800
          ? [0xc0 | (code >> 6), 0x80 | (code & 0x3f)]
          : code >= 0xd800 && code <= 0xdbff && i + 1 < str.length
            ? (() => {
                const next = str.charCodeAt(++i);
                const cp = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
                return [
                  0xf0 | (cp >> 18),
                  0x80 | ((cp >> 12) & 0x3f),
                  0x80 | ((cp >> 6) & 0x3f),
                  0x80 | (cp & 0x3f),
                ];
              })()
            : [0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f)];
    for (const b of bytes) {
      hash ^= b;
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * Build canonical `fnv1a:<8-hex>` fingerprint for a slice of turns.
 */
export function buildVolumeFingerprint(turns) {
  const canonical = (Array.isArray(turns) ? turns : [])
    .map((t) => `${t.turn_id}|${String(t.user_input || "").trim()}|${String(t.narrative || "").trim()}`)
    .join("\n---\n");
  return `fnv1a:${computeFnv1a32(canonical)}`;
}

/**
 * Check whether unarchived turns exceed `keep_raw_turns + volume_batch_size`.
 */
export function shouldTriggerAutoVolume(store, config = {}) {
  const s = ensureMemoryStore(store);
  const memCfg = config?.memory || config || {};
  if (memCfg.volumes === false) return false;
  if (!memCfg.auto_volume) return false;
  const keepRaw = Number.isInteger(memCfg.keep_raw_turns) ? memCfg.keep_raw_turns : DEFAULT_KEEP_RAW_TURNS;
  const batchSize = Number.isInteger(memCfg.volume_batch_size)
    ? memCfg.volume_batch_size
    : DEFAULT_VOLUME_BATCH_SIZE;
  const unarchived = s.turns.filter((t) => !t.volume_id).length;
  return unarchived - keepRaw >= batchSize;
}

/**
 * Commit a volume recap after verifying the FNV-1a fingerprint of target turns.
 * Never mutates or deletes original turn text — only stamps `volume_id`.
 */
export function commitVolumeRecap(store, payload) {
  const s = ensureMemoryStore(store);
  const {
    title,
    from_turn_id,
    to_turn_id,
    source_fingerprint,
    body,
    keywords = [],
    volume_id = null,
  } = payload || {};

  const fromId = Number(from_turn_id);
  const toId = Number(to_turn_id);
  const targetTurns = s.turns.filter(
    (t) => Number(t.turn_id) >= fromId && Number(t.turn_id) <= toId
  );
  if (targetTurns.length === 0) {
    throw new Error(`No turns found in range [${fromId}, ${toId}]`);
  }

  const expectedFingerprint = buildVolumeFingerprint(targetTurns);
  if (String(source_fingerprint || "").trim() !== expectedFingerprint) {
    throw new VolumeFingerprintError(
      `Volume fingerprint mismatch for turns [${fromId}, ${toId}]: expected ${expectedFingerprint}, got ${source_fingerprint}`,
      { expected: expectedFingerprint, actual: String(source_fingerprint || "") }
    );
  }

  const nextIdx = s.volumes.length + 1;
  const volId = volume_id || `vol_${String(nextIdx).padStart(3, "0")}`;
  const volume = {
    volume_id: volId,
    title: String(title || `第${nextIdx}卷`).trim(),
    from_turn_id: fromId,
    to_turn_id: toId,
    source_fingerprint: expectedFingerprint,
    keywords: normalizeKeywords(keywords),
    body: String(body || "").trim(),
  };

  s.volumes.push(volume);
  for (const t of s.turns) {
    if (Number(t.turn_id) >= fromId && Number(t.turn_id) <= toId) {
      t.volume_id = volId;
    }
  }

  return { store: s, volume };
}
