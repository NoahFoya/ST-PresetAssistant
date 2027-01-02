import type { StarlightManifest } from "./composer.d.ts";
import type { StorageAdapter, UiPrefs } from "./host-adapter.d.ts";

export const STORAGE_KEYS: Readonly<{
  config: string;
  memoryStore: string;
  uiPrefs: string;
  customFeatureProfiles: string;
  customParamProfiles: string;
  modelParamsOverride: string;
}>;

export function createMemoryStorageAdapter(initial?: Record<string, unknown>): StorageAdapter;
export function createLocalStorageAdapter(prefix?: string): StorageAdapter;
export function createDefaultUiPrefs(manifest?: StarlightManifest | null): UiPrefs;
