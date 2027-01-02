import type { MemoryStore } from "./memory-engine.d.ts";

export type InteractionMode = "story" | "roleplay";
export type CoreTask = "continue" | "discuss" | "idle";
export type AgentRole = "full" | "planner" | "writer" | "archivist";
export type LayoutMode = "cache_first" | "recency_anchored";
export type OutputProtocol = "tools" | "structured_tags" | "plain_narrative";
export type LorebookMode = "static" | "hybrid" | "on_demand";

export interface ModelParams {
  reasoning_effort: "auto" | "low" | "medium" | "high" | "max";
  max_completion_tokens: number;
  max_context_tokens: number;
  temperature: number;
  top_p: number;
  top_k: number;
  min_p: number;
  top_a: number;
  frequency_penalty: number;
  presence_penalty: number;
  repetition_penalty: number;
  request_thoughts: boolean;
  stream: boolean;
}

export interface SessionConfig {
  mode: InteractionMode;
  task: CoreTask;
  agent_role: AgentRole;
  layout: LayoutMode;
  output_protocol: OutputProtocol;
  lorebook_mode: LorebookMode;
  feature_profile: string | null;
  param_profile: string | null;
  selections: Record<string, string | string[] | null>;
  output_features: {
    output_draft: boolean;
    native_reasoning_mode: boolean;
    scene_status: boolean;
    action_options: boolean;
    format_compat: boolean;
  };
  memory: {
    volumes: boolean;
    notes: boolean;
    summary: boolean;
    keep_raw_turns: number;
    keep_scene_turns: number;
    auto_volume: boolean;
    volume_batch_size: number;
    volume_context: {
      char_info: boolean;
      persona: boolean;
      world_info: boolean;
      history_volumes: boolean;
      examples: boolean;
      author_note: boolean;
    };
  };
  model_params_override?: Partial<ModelParams>;
}

export interface FeatureProfile {
  id: string;
  label: string;
  description?: string;
  selections: Record<string, string | string[] | null>;
}

export interface ParamProfile {
  id: string;
  label: string;
  badge?: string;
  description?: string;
  model_params: ModelParams;
}

export interface ManifestHelpItem {
  k: string;
  v: string;
}

export interface ManifestGroup {
  id: string;
  label: string;
  section: "core" | "narrative" | "additional" | "execution" | "memory";
  selection: "single" | "multi";
  required: boolean;
  requires_mode: InteractionMode | null;
  default: string | string[] | null;
  default_by_mode?: Record<InteractionMode, string>;
  mode_variants?: boolean;
  section_header?: string;
  agent_roles: AgentRole[];
  help_key?: string;
  help: ManifestHelpItem[];
}

export interface ManifestModule {
  id: string;
  group: string;
  option_key: string;
  label: string;
  tooltip: string;
  upstream_id: string;
  path: string;
  requires_mode: InteractionMode | null;
  default_enabled: boolean;
  agent_roles: AgentRole[];
  role?: "system" | "user";
  logical_key?: string;
  protocol_managed?: boolean;
  tag_section?: string;
}

export interface StarlightManifest {
  schema_version: 2;
  upstream_version: string;
  upstream_source: string;
  conventions: {
    allowed_template_vars: string[];
    priority_2_by_mode: Record<InteractionMode, string>;
    protagonist_defaults: Record<InteractionMode, string>;
    story_control_fallback: string;
    outer_xml_wrappers_stripped: boolean;
  };
  ui: {
    categories: Array<{
      id: string;
      key: string;
      label: string;
      groups: string[];
      default_expanded: boolean;
    }>;
    color_swatches: Array<{ hex: string; name: string }>;
    default_accent: string;
    panel_size_presets: Array<{ id: string; label: string; width: number; height: number }>;
    panel_size_bounds: {
      width: { min: number; max: number };
      height: { min: number; max: number };
    };
    reasoning_effort_options: Array<{ value: string; label: string }>;
    param_tooltips: Record<string, Record<string, string>>;
    extra_help: Record<string, ManifestHelpItem[]>;
  };
  core_files: Record<string, string>;
  memory_files: Record<string, string>;
  groups: ManifestGroup[];
  modules: ManifestModule[];
}

export interface StoryContext {
  setting?: string;
  world_info_before?: string;
  world_info_after?: string;
  lorebook?: string;
  core_lorebook?: string;
  protagonist?: string | { name?: string; description?: string };
  characters?: string | Array<string | { name?: string; description?: string }>;
  scenario?: string;
  examples?: string;
}

export interface ChatMessage {
  role: "system" | "developer" | "user" | "assistant";
  content: string;
  cache_control?: "ephemeral" | null;
  name?: string | null;
}

export interface ComposerOutput {
  schema_version: 1;
  messages: ChatMessage[];
  model_params: ModelParams;
  metadata: {
    mode: InteractionMode;
    task: CoreTask;
    agent_role: AgentRole;
    layout: LayoutMode;
    output_protocol: OutputProtocol;
    active_module_ids: string[];
    sent_note_ids: number[];
    memory_window: {
      volume_count: number;
      summary_turn_ids: number[];
      raw_turn_ids: number[];
      scene_turn_ids: number[];
    };
  };
}

export const PROTECTED_FEATURE_GROUPS: readonly string[];
export const DEFAULT_MODEL_PARAMS: Readonly<ModelParams>;

export function createDefaultSessionConfig(manifest?: StarlightManifest | null): SessionConfig;

export function applyFeatureProfile(
  config: SessionConfig,
  profile: FeatureProfile,
  manifest?: StarlightManifest | null
): SessionConfig;

export function resolveSessionConfig(
  config?: Partial<SessionConfig> | null,
  options?: {
    manifest?: StarlightManifest | null;
    featureProfiles?: { profiles: FeatureProfile[] } | null;
    applyNamedProfile?: boolean;
  }
): SessionConfig;

export function resolveModelParams(
  config?: Partial<SessionConfig> | null,
  options?: {
    paramProfiles?: { profiles: ParamProfile[] } | null;
    overrides?: Partial<ModelParams> | null;
  }
): ModelParams;

export function composePrompt(input: {
  manifest: StarlightManifest;
  promptTexts: Record<string, string> | Map<string, string>;
  featureProfiles?: { profiles: FeatureProfile[] } | null;
  paramProfiles?: { profiles: ParamProfile[] } | null;
  config?: Partial<SessionConfig> | null;
  storyContext?: StoryContext | null;
  memoryStore?: MemoryStore | null;
  userInput?: string;
  scenePlan?: string | Record<string, unknown> | null;
}): ComposerOutput;
