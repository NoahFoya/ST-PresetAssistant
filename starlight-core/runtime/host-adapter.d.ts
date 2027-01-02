import type {
  AgentRole,
  ComposerOutput,
  CoreTask,
  FeatureProfile,
  InteractionMode,
  LayoutMode,
  ModelParams,
  OutputProtocol,
  ParamProfile,
  SessionConfig,
  StarlightManifest,
  StoryContext,
} from "./composer.d.ts";
import type {
  MemoryStore,
  NoteOperation,
  ParsedStoryOption,
  SceneState,
  StoryTurn,
  TurnSummary,
  VolumeRecap,
} from "./memory-engine.d.ts";

export interface StorageAdapter {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  remove(key: string): void;
}

export interface HostBridge {
  getStoryContext?: () => StoryContext | null;
  onConfigChange?: (config: SessionConfig, modelParams: ModelParams) => void;
  onRequestVolumeRecap?: (
    batch: {
      from_turn_id: number;
      to_turn_id: number;
      source_fingerprint: string;
      turns: StoryTurn[];
      system_prompt: string;
    } | null,
    snapshot: PluginSnapshot
  ) => unknown;
  onSelectStoryOption?: (option: ParsedStoryOption, mode: "fill" | "send") => void;
}

export interface UiPrefs {
  accent: string;
  panelWidth: number;
  panelHeight: number;
  edgePeek: boolean;
  expandedCategories: Record<string, boolean>;
  activeTab: "features" | "params" | "memory" | "appearance";
  memorySubTab: "notes" | "summaries" | "volumes" | "settings";
  fabPos: { side: "left" | "right"; yRatio: number };
}

export interface PluginSnapshot {
  config: SessionConfig;
  modelParams: ModelParams;
  memoryStore: MemoryStore;
  uiPrefs: UiPrefs;
  featureProfiles: FeatureProfile[];
  paramProfiles: ParamProfile[];
  builtinFeatureProfileIds: string[];
  builtinParamProfileIds: string[];
}

export type PluginEventType = "change" | "config" | "profile" | "memory" | "ui" | "reset";

export interface StarlightPluginController {
  manifest: StarlightManifest;
  getSnapshot(): PluginSnapshot;
  subscribe(listener: (snapshot: PluginSnapshot, eventType: PluginEventType) => void): () => void;

  setMode(mode: InteractionMode): void;
  setTask(task: CoreTask): void;
  setOption(groupId: string, value: string | string[] | null): void;
  toggleMultiOption(groupId: string, optionKey: string): void;
  updateConfig(patch: Partial<SessionConfig>): void;

  applyFeatureProfileById(profileId: string): boolean;
  saveCustomFeatureProfile(input: {
    id?: string;
    label: string;
    description?: string;
    selections?: Record<string, string | string[] | null> | null;
  }): FeatureProfile;
  renameFeatureProfile(profileId: string, newLabel: string): boolean;
  deleteFeatureProfile(profileId: string): boolean;

  applyParamProfileById(profileId: string): boolean;
  setModelParam<K extends keyof ModelParams>(key: K, value: ModelParams[K]): void;
  resetPenalties(): void;
  saveCustomParamProfile(input: {
    id?: string;
    label: string;
    badge?: string;
    description?: string;
  }): ParamProfile;
  deleteParamProfile(profileId: string): boolean;

  applyNotes(
    ops: NoteOperation[],
    options?: { source?: "ai" | "tool" | "tag" | "manual"; turnId?: number | null }
  ): {
    store: MemoryStore;
    applied: Array<Record<string, unknown>>;
    blocked: Array<Record<string, unknown>>;
  };
  rollbackNotesTo(seq: number): { store: MemoryStore; restored_to_seq: number };
  prepareVolumeRecap(
    fromTurnId?: number | null,
    toTurnId?: number | null
  ): {
    from_turn_id: number;
    to_turn_id: number;
    source_fingerprint: string;
    turns: StoryTurn[];
    system_prompt: string;
  } | null;
  commitVolume(payload: {
    title?: string;
    from_turn_id: number;
    to_turn_id: number;
    source_fingerprint: string;
    body: string;
    keywords?: string[] | string;
    volume_id?: string | null;
  }): { store: MemoryStore; volume: VolumeRecap };
  requestVolumeRecap(): unknown;

  updateUiPrefs(patch: Partial<UiPrefs>): void;
  resetFactoryDefaults(options?: { keepMemory?: boolean }): void;

  composeTurn(options?: {
    storyContext?: StoryContext | null;
    userInput?: string;
    scenePlan?: string | Record<string, unknown> | null;
    role?: AgentRole | null;
    layout?: LayoutMode | null;
    protocol?: OutputProtocol | null;
  }): ComposerOutput;

  processAssistantReply(options: {
    rawText: string;
    userInput?: string;
    turnId?: number | null;
  }): {
    narrative: string;
    draft: string;
    scenes: Array<Omit<SceneState, "turn_id">>;
    note_ops: NoteOperation[];
    summary: TurnSummary | null;
    options: ParsedStoryOption[];
    store: MemoryStore | null;
    should_trigger_auto_volume: boolean;
  };
}

export function createMemoryStorageAdapter(initial?: Record<string, unknown>): StorageAdapter;
export function createLocalStorageAdapter(prefix?: string): StorageAdapter;
export function createDefaultUiPrefs(manifest?: StarlightManifest | null): UiPrefs;

export function createPluginController(options: {
  manifest: StarlightManifest;
  promptTexts: Record<string, string> | Map<string, string>;
  featureProfiles?: { profiles: FeatureProfile[] } | null;
  paramProfiles?: { profiles: ParamProfile[] } | null;
  storage?: StorageAdapter;
  hostBridge?: HostBridge | null;
  initialConfig?: Partial<SessionConfig> | null;
  initialMemoryStore?: MemoryStore | null;
}): StarlightPluginController;
