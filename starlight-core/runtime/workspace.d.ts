import type {
  AgentRole,
  ComposerOutput,
  FeatureProfile,
  InteractionMode,
  LayoutMode,
  OutputProtocol,
  ParamProfile,
  StarlightManifest,
  StoryContext,
} from "./composer.d.ts";
import type { MemoryStore } from "./memory-engine.d.ts";

export const DEFAULT_CORE_DIR: string;

export interface CoreAssets {
  coreDir: string;
  manifest: StarlightManifest;
  promptTexts: Record<string, string>;
  featureProfiles: { profiles: FeatureProfile[] };
  paramProfiles: { profiles: ParamProfile[] };
}

export function loadCoreAssets(coreDir?: string): CoreAssets;
export function renderReadableNotesMarkdown(store: MemoryStore): string;
export function renderReadableSummariesMarkdown(store: MemoryStore): string;

export function initWorkspace(
  workspaceDir: string,
  options?: {
    mode?: InteractionMode;
    profile?: string;
    force?: boolean;
    coreDir?: string;
  }
): { workspace: string; initialized?: boolean; already_initialized?: boolean; mode?: InteractionMode; profile?: string | null };

export function loadWorkspaceStoryContext(workspaceDir: string): StoryContext;

export function composeWorkspacePrompt(
  workspaceDir: string,
  options?: {
    userInput?: string;
    role?: AgentRole | null;
    layout?: LayoutMode | null;
    protocol?: OutputProtocol | null;
    coreDir?: string;
  }
): ComposerOutput;

export function runCli(argv?: string[]): number;
