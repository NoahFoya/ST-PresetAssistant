import type {
  FeatureProfile,
  ModelParams,
  ParamProfile,
  SessionConfig,
  StarlightManifest,
} from "./composer.d.ts";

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
