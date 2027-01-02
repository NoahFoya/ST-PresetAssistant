/**
 * Standard host adapter & stateful plugin controller for embedding Starlight
 * into any Web / Electron / React / Vue / Svelte Agent frontend.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

import { composePrompt } from "./composer.mjs";
import {
  applyFeatureProfile,
  createDefaultSessionConfig,
  DEFAULT_MODEL_PARAMS,
  resolveModelParams,
  resolveSessionConfig,
} from "./config-resolver.mjs";
import { applyNoteOperations, rollbackNotes } from "./memory/notes.mjs";
import { createEmptyMemoryStore, deepClone, ensureMemoryStore } from "./memory/store.mjs";
import { parseStructuredTags } from "./memory/tag-parser.mjs";
import {
  buildVolumeFingerprint,
  commitVolumeRecap,
  shouldTriggerAutoVolume,
} from "./memory/window-volume.mjs";
import {
  createDefaultUiPrefs,
  createLocalStorageAdapter,
  createMemoryStorageAdapter,
  STORAGE_KEYS,
} from "./storage-adapters.mjs";

export { createMemoryStorageAdapter, createLocalStorageAdapter, createDefaultUiPrefs };

/**
 * Create a stateful StarlightPluginController that manages config, profiles,
 * model params, v3 memory store, UI prefs, prompt composition, and reply parsing.
 */
export function createPluginController(options) {
  const {
    manifest,
    promptTexts = {},
    featureProfiles = { profiles: [] },
    paramProfiles = { profiles: [] },
    storage = createMemoryStorageAdapter(),
    hostBridge = null,
    initialConfig = null,
    initialMemoryStore = null,
  } = options || {};

  if (!manifest || !Array.isArray(manifest.modules)) {
    throw new Error("createPluginController requires a valid Starlight manifest.");
  }

  const builtinFeatureProfiles = deepClone(featureProfiles?.profiles || []);
  const builtinParamProfiles = deepClone(paramProfiles?.profiles || []);

  const loadCustomFeatureProfiles = () => {
    const saved = storage.get(STORAGE_KEYS.customFeatureProfiles);
    return Array.isArray(saved) ? saved : [];
  };
  const loadCustomParamProfiles = () => {
    const saved = storage.get(STORAGE_KEYS.customParamProfiles);
    return Array.isArray(saved) ? saved : [];
  };

  let customFeatureProfiles = loadCustomFeatureProfiles();
  let customParamProfiles = loadCustomParamProfiles();

  const savedConfig = storage.get(STORAGE_KEYS.config);
  let config = resolveSessionConfig(savedConfig || initialConfig || createDefaultSessionConfig(manifest), {
    manifest,
    featureProfiles: { profiles: [...builtinFeatureProfiles, ...customFeatureProfiles] },
  });

  const savedParamsOverride = storage.get(STORAGE_KEYS.modelParamsOverride);
  let modelParamsOverride =
    savedParamsOverride && typeof savedParamsOverride === "object" ? savedParamsOverride : {};

  let memoryStore = ensureMemoryStore(
    storage.get(STORAGE_KEYS.memoryStore) || initialMemoryStore || createEmptyMemoryStore()
  );

  const defaultPrefs = createDefaultUiPrefs(manifest);
  const savedPrefs = storage.get(STORAGE_KEYS.uiPrefs);
  let uiPrefs = {
    ...defaultPrefs,
    ...(savedPrefs && typeof savedPrefs === "object" ? savedPrefs : {}),
    expandedCategories: {
      ...defaultPrefs.expandedCategories,
      ...(savedPrefs?.expandedCategories || {}),
    },
    fabPos: {
      ...defaultPrefs.fabPos,
      ...(savedPrefs?.fabPos || {}),
    },
  };

  const listeners = new Set();

  const allFeatureProfiles = () => [...builtinFeatureProfiles, ...customFeatureProfiles];
  const allParamProfiles = () => [...builtinParamProfiles, ...customParamProfiles];

  const getModelParams = () =>
    resolveModelParams(
      { ...config, model_params_override: modelParamsOverride },
      { paramProfiles: { profiles: allParamProfiles() } }
    );

  const getSnapshot = () => ({
    config: deepClone(config),
    modelParams: getModelParams(),
    memoryStore: deepClone(memoryStore),
    uiPrefs: deepClone(uiPrefs),
    featureProfiles: deepClone(allFeatureProfiles()),
    paramProfiles: deepClone(allParamProfiles()),
    builtinFeatureProfileIds: builtinFeatureProfiles.map((p) => p.id),
    builtinParamProfileIds: builtinParamProfiles.map((p) => p.id),
  });

  const persist = () => {
    storage.set(STORAGE_KEYS.config, config);
    storage.set(STORAGE_KEYS.memoryStore, memoryStore);
    storage.set(STORAGE_KEYS.uiPrefs, uiPrefs);
    storage.set(STORAGE_KEYS.customFeatureProfiles, customFeatureProfiles);
    storage.set(STORAGE_KEYS.customParamProfiles, customParamProfiles);
    storage.set(STORAGE_KEYS.modelParamsOverride, modelParamsOverride);
  };

  const notify = (eventType = "change") => {
    const snap = getSnapshot();
    for (const fn of listeners) {
      try {
        fn(snap, eventType);
      } catch {
        // Keep other listeners running
      }
    }
    if (hostBridge?.onConfigChange && (eventType === "config" || eventType === "reset" || eventType === "profile")) {
      hostBridge.onConfigChange(snap.config, snap.modelParams);
    }
  };

  const commit = (eventType = "change") => {
    persist();
    notify(eventType);
  };

  const controller = {
    manifest,
    getSnapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    // --- Mode & Task ---
    setMode(mode) {
      if (mode !== "story" && mode !== "roleplay") return;
      config = resolveSessionConfig({ ...config, mode }, { manifest });
      commit("config");
    },

    setTask(task) {
      if (!["continue", "discuss", "idle"].includes(task)) return;
      config = resolveSessionConfig({ ...config, task }, { manifest });
      commit("config");
    },

    setOption(groupId, value) {
      const group = manifest.groups.find((g) => g.id === groupId);
      if (!group) return;
      if (groupId === "core_rules") {
        if (value === "story" || value === "roleplay") controller.setMode(value);
        return;
      }
      if (groupId === "core_task") {
        controller.setTask(value);
        return;
      }
      if (groupId === "memory") {
        const enabledList = Array.isArray(value) ? value : [];
        config.memory.volumes = enabledList.includes("volumes");
        config.memory.notes = enabledList.includes("notes");
        config.memory.summary = enabledList.includes("summary");
        commit("config");
        return;
      }
      if (groupId === "output_features") {
        const enabledList = Array.isArray(value) ? value : [];
        config.output_features.output_draft = enabledList.includes("output_draft");
        config.output_features.scene_status = enabledList.includes("scene_status");
        config.output_features.action_options = enabledList.includes("action_options");
        config.output_features.format_compat = enabledList.includes("format_compat");
        commit("config");
        return;
      }
      config.selections[groupId] = Array.isArray(value) ? [...value] : value;
      config.feature_profile = null;
      config = resolveSessionConfig(config, { manifest });
      commit("config");
    },

    toggleMultiOption(groupId, optionKey) {
      if (groupId === "memory") {
        if (["volumes", "notes", "summary"].includes(optionKey)) {
          config.memory[optionKey] = !config.memory[optionKey];
          commit("config");
        }
        return;
      }
      if (groupId === "output_features") {
        if (["output_draft", "scene_status", "action_options", "format_compat"].includes(optionKey)) {
          config.output_features[optionKey] = !config.output_features[optionKey];
          commit("config");
        }
        return;
      }
      const cur = Array.isArray(config.selections[groupId]) ? [...config.selections[groupId]] : [];
      const idx = cur.indexOf(optionKey);
      if (idx >= 0) cur.splice(idx, 1);
      else cur.push(optionKey);
      controller.setOption(groupId, cur);
    },

    updateConfig(patch) {
      config = resolveSessionConfig(
        {
          ...config,
          ...patch,
          selections: { ...config.selections, ...(patch?.selections || {}) },
          output_features: { ...config.output_features, ...(patch?.output_features || {}) },
          memory: {
            ...config.memory,
            ...(patch?.memory || {}),
            volume_context: {
              ...config.memory.volume_context,
              ...(patch?.memory?.volume_context || {}),
            },
          },
        },
        { manifest }
      );
      commit("config");
    },

    // --- Feature Profiles ---
    applyFeatureProfileById(profileId) {
      const target = allFeatureProfiles().find((p) => p.id === profileId);
      if (!target) return false;
      config = applyFeatureProfile(config, target, manifest);
      commit("profile");
      return true;
    },

    saveCustomFeatureProfile({ id, label, description = "", selections = null }) {
      const cleanId = String(id || `custom_${Date.now()}`).trim();
      const cleanLabel = String(label || cleanId).trim().slice(0, 24);
      const snapshot = selections
        ? deepClone(selections)
        : Object.fromEntries(
            Object.entries(config.selections).filter(
              ([k]) =>
                ![
                  "persona",
                  "input_handling",
                  "player_control",
                  "story_control",
                  "difficulty",
                  "story_resistance",
                  "monologue",
                ].includes(k)
            )
          );
      const existingIdx = customFeatureProfiles.findIndex((p) => p.id === cleanId);
      const profile = { id: cleanId, label: cleanLabel, description, selections: snapshot };
      if (existingIdx >= 0) {
        customFeatureProfiles[existingIdx] = profile;
      } else {
        const builtinIdx = builtinFeatureProfiles.findIndex((p) => p.id === cleanId);
        if (builtinIdx >= 0) {
          builtinFeatureProfiles[builtinIdx] = profile;
        } else {
          customFeatureProfiles.push(profile);
        }
      }
      config.feature_profile = cleanId;
      commit("profile");
      return profile;
    },

    renameFeatureProfile(profileId, newLabel) {
      const target = customFeatureProfiles.find((p) => p.id === profileId);
      if (!target) return false;
      target.label = String(newLabel || target.label).trim().slice(0, 24);
      commit("profile");
      return true;
    },

    deleteFeatureProfile(profileId) {
      const idx = customFeatureProfiles.findIndex((p) => p.id === profileId);
      if (idx === -1) return false;
      customFeatureProfiles.splice(idx, 1);
      if (config.feature_profile === profileId) config.feature_profile = null;
      commit("profile");
      return true;
    },

    // --- Model Params & Param Profiles ---
    applyParamProfileById(profileId) {
      const target = allParamProfiles().find((p) => p.id === profileId);
      if (!target) return false;
      config.param_profile = target.id;
      modelParamsOverride = {};
      commit("profile");
      return true;
    },

    setModelParam(key, value) {
      if (!(key in DEFAULT_MODEL_PARAMS)) return;
      modelParamsOverride = { ...modelParamsOverride, [key]: value };
      commit("config");
    },

    resetPenalties() {
      modelParamsOverride = {
        ...modelParamsOverride,
        top_k: 0,
        min_p: 0,
        top_a: 0,
        frequency_penalty: 0,
        presence_penalty: 0,
        repetition_penalty: 1.0,
      };
      commit("config");
    },

    saveCustomParamProfile({ id, label, badge = "", description = "" }) {
      const cleanId = String(id || `params_${Date.now()}`).trim();
      const cleanLabel = String(label || cleanId).trim().slice(0, 24);
      const current = getModelParams();
      const profile = {
        id: cleanId,
        label: cleanLabel,
        badge: badge || current.reasoning_effort,
        description,
        model_params: current,
      };
      const idx = customParamProfiles.findIndex((p) => p.id === cleanId);
      if (idx >= 0) customParamProfiles[idx] = profile;
      else customParamProfiles.push(profile);
      config.param_profile = cleanId;
      modelParamsOverride = {};
      commit("profile");
      return profile;
    },

    deleteParamProfile(profileId) {
      const idx = customParamProfiles.findIndex((p) => p.id === profileId);
      if (idx === -1) return false;
      customParamProfiles.splice(idx, 1);
      if (config.param_profile === profileId) config.param_profile = "default";
      commit("profile");
      return true;
    },

    // --- Memory Operations ---
    applyNotes(ops, options = { source: "manual" }) {
      const res = applyNoteOperations(memoryStore, ops, options);
      memoryStore = res.store;
      commit("memory");
      return res;
    },

    rollbackNotesTo(seq) {
      const res = rollbackNotes(memoryStore, seq);
      memoryStore = res.store;
      commit("memory");
      return res;
    },

    prepareVolumeRecap(fromTurnId = null, toTurnId = null) {
      const unarchived = memoryStore.turns.filter((t) => !t.volume_id);
      if (unarchived.length === 0) return null;
      const keepRaw = config.memory.keep_raw_turns;
      const defaultCandidates =
        fromTurnId !== null && toTurnId !== null
          ? unarchived.filter((t) => t.turn_id >= fromTurnId && t.turn_id <= toTurnId)
          : unarchived.slice(0, Math.max(0, unarchived.length - keepRaw));
      if (defaultCandidates.length === 0) return null;
      return {
        from_turn_id: defaultCandidates[0].turn_id,
        to_turn_id: defaultCandidates[defaultCandidates.length - 1].turn_id,
        source_fingerprint: buildVolumeFingerprint(defaultCandidates),
        turns: deepClone(defaultCandidates),
        system_prompt: String(promptTexts[manifest.memory_files?.volume_recap_system] || ""),
      };
    },

    commitVolume(payload) {
      const res = commitVolumeRecap(memoryStore, payload);
      memoryStore = res.store;
      commit("memory");
      return res;
    },

    requestVolumeRecap() {
      const batch = controller.prepareVolumeRecap();
      if (hostBridge?.onRequestVolumeRecap) {
        return hostBridge.onRequestVolumeRecap(batch, getSnapshot());
      }
      return batch;
    },

    // --- UI Preferences ---
    updateUiPrefs(patch) {
      uiPrefs = {
        ...uiPrefs,
        ...(patch || {}),
        expandedCategories: {
          ...uiPrefs.expandedCategories,
          ...(patch?.expandedCategories || {}),
        },
        fabPos: {
          ...uiPrefs.fabPos,
          ...(patch?.fabPos || {}),
        },
      };
      commit("ui");
    },

    // --- Reset ---
    resetFactoryDefaults({ keepMemory = true } = {}) {
      config = createDefaultSessionConfig(manifest);
      modelParamsOverride = {};
      customFeatureProfiles = [];
      customParamProfiles = [];
      uiPrefs = createDefaultUiPrefs(manifest);
      if (!keepMemory) {
        memoryStore = createEmptyMemoryStore();
      }
      commit("reset");
    },

    // --- Turn Execution Helpers ---
    composeTurn({ storyContext = null, userInput = "", scenePlan = null, role = null, layout = null, protocol = null } = {}) {
      const effectiveConfig = {
        ...config,
        agent_role: role || config.agent_role,
        layout: layout || config.layout,
        output_protocol: protocol || config.output_protocol,
        model_params_override: modelParamsOverride,
      };
      const result = composePrompt({
        manifest,
        promptTexts,
        featureProfiles: { profiles: allFeatureProfiles() },
        paramProfiles: { profiles: allParamProfiles() },
        config: effectiveConfig,
        storyContext: storyContext || (hostBridge?.getStoryContext ? hostBridge.getStoryContext() : null),
        memoryStore,
        userInput,
        scenePlan,
      });
      // Record sent_note_ids whitelist so subsequent AI updates are guarded
      if (config.task === "continue" && config.memory.notes) {
        memoryStore.notes.sent_note_ids = [...result.metadata.sent_note_ids];
        persist();
      }
      return result;
    },

    processAssistantReply({ rawText, userInput = "", turnId = null } = {}) {
      const parsed = parseStructuredTags(rawText, {
        store: memoryStore,
        turnId,
        userInput,
        applyToStore: true,
      });
      if (parsed.store) {
        memoryStore = parsed.store;
      }
      const needsVolume = shouldTriggerAutoVolume(memoryStore, config);
      commit("memory");
      return {
        ...parsed,
        should_trigger_auto_volume: needsVolume,
      };
    },
  };

  return controller;
}
