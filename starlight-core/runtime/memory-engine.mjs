/**
 * Unified facade barrel for Starlight's v3 memory engine.
 * Re-exports cohesive browser-safe submodules under `./memory/`:
 * - `./memory/store.mjs`
 * - `./memory/notes.mjs`
 * - `./memory/tag-parser.mjs`
 * - `./memory/window-volume.mjs`
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

export {
  MAX_NOTES_HISTORY,
  DEFAULT_KEEP_RAW_TURNS,
  DEFAULT_KEEP_SCENE_TURNS,
  DEFAULT_VOLUME_BATCH_SIZE,
  createEmptyMemoryStore,
  ensureMemoryStore,
  recordSceneState,
  saveTurnSummary,
  recordTurn,
} from "./memory/store.mjs";

export {
  applyNoteOperations,
  rollbackNotes,
  listNotes,
  renderActiveNotes,
} from "./memory/notes.mjs";

export {
  sanitizeReasoningTags,
  stripNativeThoughts,
  stripProtocolTags,
  parseStructuredTags,
} from "./memory/tag-parser.mjs";

export {
  VolumeFingerprintError,
  selectMemoryWindow,
  computeFnv1a32,
  buildVolumeFingerprint,
  shouldTriggerAutoVolume,
  commitVolumeRecap,
} from "./memory/window-volume.mjs";
