export const MAX_NOTES_HISTORY: number;
export const DEFAULT_KEEP_RAW_TURNS: number;
export const DEFAULT_KEEP_SCENE_TURNS: number;
export const DEFAULT_VOLUME_BATCH_SIZE: number;

export interface NoteItem {
  id: number;
  keywords: string[];
  text: string;
  locked: boolean;
  archived: boolean;
  archived_at: string | null;
  archived_by: "ai" | "manual" | "";
  updated_turn_id: number | null;
}

export interface NoteOperation {
  op: "add" | "modify" | "delete" | "restore" | "lock" | "unlock";
  id?: number;
  keywords?: string[] | string;
  text?: string;
  locked?: boolean;
}

export interface NoteHistoryEntry {
  seq: number;
  at: string;
  source: "ai" | "tool" | "tag" | "manual" | "restore";
  ops: Array<Record<string, unknown>>;
  blocked: Array<Record<string, unknown>>;
  before_items: NoteItem[];
}

export interface SceneState {
  turn_id: number;
  time: string;
  location: string;
  present_characters: string[];
  transition?: string;
  raw?: string;
}

export interface TurnSummary {
  keywords: string[];
  text: string;
  knowledge_boundaries: string;
}

export interface StoryTurn {
  turn_id: number;
  user_input: string;
  narrative: string;
  summary: TurnSummary | null;
  volume_id: string | null;
}

export interface VolumeRecap {
  volume_id: string;
  title: string;
  from_turn_id: number;
  to_turn_id: number;
  source_fingerprint: string;
  keywords: string[];
  body: string;
}

export interface MemoryStore {
  schema_version: 3;
  notes: {
    next_id: number;
    next_seq: number;
    max_history: number;
    sent_note_ids: number[];
    items: NoteItem[];
    history: NoteHistoryEntry[];
  };
  scenes: SceneState[];
  turns: StoryTurn[];
  volumes: VolumeRecap[];
}

export interface MemoryWindow {
  volumes: VolumeRecap[];
  summary_turns: StoryTurn[];
  raw_turns: StoryTurn[];
  recent_scenes: SceneState[];
  volume_count: number;
  summary_turn_ids: number[];
  raw_turn_ids: number[];
  scene_turn_ids: number[];
}

export interface ParsedStoryOption {
  id: string;
  title: string;
  action: string;
}

export class VolumeFingerprintError extends Error {
  expected: string;
  actual: string;
  constructor(message: string, details?: { expected?: string; actual?: string });
}

export function createEmptyMemoryStore(): MemoryStore;
export function ensureMemoryStore(store?: Partial<MemoryStore> | null): MemoryStore;

export function applyNoteOperations(
  store: MemoryStore,
  ops: NoteOperation[],
  options?: { source?: "ai" | "tool" | "tag" | "manual"; turnId?: number | null }
): {
  store: MemoryStore;
  applied: Array<Record<string, unknown>>;
  blocked: Array<Record<string, unknown>>;
  history_entry: NoteHistoryEntry | null;
};

export function rollbackNotes(
  store: MemoryStore,
  targetSeq: number
): { store: MemoryStore; restored_to_seq: number; history_entry: NoteHistoryEntry };

export function listNotes(
  store: MemoryStore,
  options?: { keyword?: string | null; includeArchived?: boolean }
): NoteItem[];

export function renderActiveNotes(
  store: MemoryStore,
  options?: { updateSentIds?: boolean }
): { text: string; sent_note_ids: number[] };

export function recordSceneState(
  store: MemoryStore,
  scene: Partial<SceneState> & { present_characters?: string[] | string }
): { store: MemoryStore; scene: SceneState };

export function saveTurnSummary(
  store: MemoryStore,
  turnId: number,
  summary: string | Partial<TurnSummary>
): { store: MemoryStore; turn: StoryTurn };

export function recordTurn(
  store: MemoryStore,
  turn: Partial<StoryTurn> & { summary?: string | Partial<TurnSummary> | null }
): { store: MemoryStore; turn: StoryTurn };

export function sanitizeReasoningTags(text: string): string;
export function stripNativeThoughts(text: string): string;
export function stripProtocolTags(text: string): string;

export function parseStructuredTags(
  rawText: string,
  options?: {
    store?: MemoryStore | null;
    turnId?: number | null;
    userInput?: string;
    applyToStore?: boolean | null;
  }
): {
  narrative: string;
  draft: string;
  scenes: Array<Omit<SceneState, "turn_id">>;
  note_ops: NoteOperation[];
  summary: TurnSummary | null;
  options: ParsedStoryOption[];
  store: MemoryStore | null;
  note_result: ReturnType<typeof applyNoteOperations> | null;
};

export function selectMemoryWindow(
  store: MemoryStore,
  config?: { memory?: Record<string, unknown> } & Record<string, unknown>
): MemoryWindow;

export function computeFnv1a32(text: string): string;
export function buildVolumeFingerprint(turns: Pick<StoryTurn, "turn_id" | "user_input" | "narrative">[]): string;
export function shouldTriggerAutoVolume(
  store: MemoryStore,
  config?: { memory?: Record<string, unknown> } & Record<string, unknown>
): boolean;

export function commitVolumeRecap(
  store: MemoryStore,
  payload: {
    title?: string;
    from_turn_id: number;
    to_turn_id: number;
    source_fingerprint: string;
    body: string;
    keywords?: string[] | string;
    volume_id?: string | null;
  }
): { store: MemoryStore; volume: VolumeRecap };
