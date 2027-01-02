/**
 * Browser-safe StorageAdapter implementations and default UI preference factory.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

import { deepClone } from "./memory/store.mjs";

export const STORAGE_KEYS = Object.freeze({
  config: "config",
  memoryStore: "memory_store",
  uiPrefs: "ui_prefs",
  customFeatureProfiles: "custom_feature_profiles",
  customParamProfiles: "custom_param_profiles",
  modelParamsOverride: "model_params_override",
});

/**
 * In-memory StorageAdapter (for tests, SSR, or ephemeral previews).
 */
export function createMemoryStorageAdapter(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get(key) {
      return map.has(key) ? deepClone(map.get(key)) : null;
    },
    set(key, value) {
      map.set(key, deepClone(value));
    },
    remove(key) {
      map.delete(key);
    },
  };
}

/**
 * Browser `localStorage`-backed StorageAdapter with namespace prefix.
 */
export function createLocalStorageAdapter(prefix = "starlight_preset_") {
  const ls = typeof globalThis !== "undefined" ? globalThis.localStorage : null;
  if (!ls) return createMemoryStorageAdapter();
  return {
    get(key) {
      try {
        const raw = ls.getItem(`${prefix}${key}`);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        ls.setItem(`${prefix}${key}`, JSON.stringify(value));
      } catch {
        // Ignore quota / privacy mode errors gracefully
      }
    },
    remove(key) {
      try {
        ls.removeItem(`${prefix}${key}`);
      } catch {
        // Ignore
      }
    },
  };
}

/**
 * Create default UI preference state for the floating panel.
 */
export function createDefaultUiPrefs(manifest = null) {
  return {
    accent: manifest?.ui?.default_accent || "#c69352",
    panelWidth: 420,
    panelHeight: 620,
    edgePeek: false,
    expandedCategories: {
      core_settings: true,
      narrative: false,
      additional: false,
      execution: false,
    },
    activeTab: "features",
    memorySubTab: "notes",
    fabPos: { side: "right", yRatio: 0.72 },
  };
}
