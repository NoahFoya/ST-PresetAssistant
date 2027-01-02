/**
 * Session configuration resolver, feature profile partial-override merger,
 * and 13-parameter model settings resolver.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

import {
  DEFAULT_KEEP_RAW_TURNS,
  DEFAULT_KEEP_SCENE_TURNS,
  DEFAULT_VOLUME_BATCH_SIZE,
  deepClone,
} from "./memory/store.mjs";

export const PROTECTED_FEATURE_GROUPS = Object.freeze([
  "memory",
  "persona",
  "core_rules",
  "core_task",
  "input_handling",
  "player_control",
  "story_control",
  "difficulty",
  "story_resistance",
  "monologue",
  "output_features",
]);

export const DEFAULT_MODEL_PARAMS = Object.freeze({
  reasoning_effort: "high",
  max_completion_tokens: 32768,
  max_context_tokens: 2000000,
  temperature: 1.0,
  top_p: 1.0,
  top_k: 0,
  min_p: 0,
  top_a: 0,
  frequency_penalty: 0,
  presence_penalty: 0,
  repetition_penalty: 1.0,
  request_thoughts: true,
  stream: true,
});

/**
 * Create the factory-default SessionConfig for v2.0.1 (Story mode).
 */
export function createDefaultSessionConfig(manifest = null) {
  const defaults = {};
  if (manifest?.groups) {
    for (const g of manifest.groups) {
      if (g.id === "core_rules" || g.id === "core_task" || g.id === "output_features" || g.id === "memory") {
        continue;
      }
      defaults[g.id] = deepClone(g.default);
    }
  }
  return {
    mode: "story",
    task: "continue",
    agent_role: "full",
    layout: "cache_first",
    output_protocol: "tools",
    lorebook_mode: "static",
    feature_profile: "default",
    param_profile: "default",
    selections: {
      persona: null,
      pov: "3rd_limited",
      style: "natural",
      pace: "auto",
      length: "adaptive",
      writing_spec: "novel",
      focus: "balance",
      desc_enhance: [],
      monologue: "balanced",
      nsfw_bias: "neutral",
      nsfw_enhance: [],
      plot_tendency: [],
      personality_tendency: [],
      nsfw_setting: [],
      input_handling: "continue",
      player_control: "extend",
      story_control: "steady",
      difficulty: "normal",
      story_resistance: "normal",
      cot_pre: [],
      cot_main: "heavy",
      ...defaults,
    },
    output_features: {
      output_draft: true,
      native_reasoning_mode: false,
      scene_status: false,
      action_options: true,
      format_compat: true,
    },
    memory: {
      volumes: true,
      notes: true,
      summary: true,
      keep_raw_turns: DEFAULT_KEEP_RAW_TURNS,
      keep_scene_turns: DEFAULT_KEEP_SCENE_TURNS,
      auto_volume: false,
      volume_batch_size: DEFAULT_VOLUME_BATCH_SIZE,
      volume_context: {
        char_info: true,
        persona: true,
        world_info: true,
        history_volumes: true,
        examples: false,
        author_note: false,
      },
    },
  };
}

/**
 * Apply a partial feature profile to a SessionConfig (never mutates protected groups).
 */
export function applyFeatureProfile(config, profile, manifest = null) {
  const next = deepClone(config || createDefaultSessionConfig(manifest));
  next.selections = next.selections || {};
  if (!profile || typeof profile !== "object") return next;

  const patch = profile.selections || {};
  const protectedSet = new Set(PROTECTED_FEATURE_GROUPS);
  for (const [groupId, value] of Object.entries(patch)) {
    if (protectedSet.has(groupId)) continue;
    if (Array.isArray(value)) {
      next.selections[groupId] = [...value];
    } else if (value === null || typeof value === "string") {
      next.selections[groupId] = value;
    }
  }
  if (profile.id) next.feature_profile = profile.id;
  return next;
}

/**
 * Normalize and validate SessionConfig, applying mode fallbacks and optional profile lookup.
 */
export function resolveSessionConfig(config, options = {}) {
  const { manifest = null, featureProfiles = null, applyNamedProfile = false } = options;
  const base = createDefaultSessionConfig(manifest);
  let resolved = deepClone(base);

  if (config && typeof config === "object") {
    for (const key of [
      "mode",
      "task",
      "agent_role",
      "layout",
      "output_protocol",
      "lorebook_mode",
      "feature_profile",
      "param_profile",
    ]) {
      if (config[key] !== undefined && config[key] !== null) {
        resolved[key] = config[key];
      }
    }
    if (config.selections && typeof config.selections === "object") {
      resolved.selections = { ...resolved.selections, ...deepClone(config.selections) };
    }
    if (config.output_features && typeof config.output_features === "object") {
      resolved.output_features = { ...resolved.output_features, ...deepClone(config.output_features) };
    }
    if (config.memory && typeof config.memory === "object") {
      resolved.memory = {
        ...resolved.memory,
        ...deepClone(config.memory),
        volume_context: {
          ...resolved.memory.volume_context,
          ...(config.memory.volume_context || {}),
        },
      };
    }
    if (config.model_params_override && typeof config.model_params_override === "object") {
      resolved.model_params_override = deepClone(config.model_params_override);
    }
  }

  if (applyNamedProfile && featureProfiles?.profiles && resolved.feature_profile) {
    const found = featureProfiles.profiles.find((p) => p.id === resolved.feature_profile);
    if (found) {
      resolved = applyFeatureProfile(resolved, found, manifest);
    }
  }

  if (!["story", "roleplay"].includes(resolved.mode)) resolved.mode = "story";
  if (!["continue", "discuss", "idle"].includes(resolved.task)) resolved.task = "continue";
  if (!["full", "planner", "writer", "archivist"].includes(resolved.agent_role)) resolved.agent_role = "full";
  if (!["cache_first", "recency_anchored"].includes(resolved.layout)) resolved.layout = "cache_first";
  if (!["tools", "structured_tags", "plain_narrative"].includes(resolved.output_protocol)) {
    resolved.output_protocol = "tools";
  }
  if (!["static", "hybrid", "on_demand"].includes(resolved.lorebook_mode)) {
    resolved.lorebook_mode = "static";
  }

  if (typeof resolved.selections.cot_main === "string") {
    resolved.selections.cot_main = resolved.selections.cot_main.replace(/_(story|roleplay)$/, "");
  }

  if (resolved.mode === "roleplay") {
    if (!resolved.selections.player_control) resolved.selections.player_control = "extend";
    if (!resolved.selections.difficulty) resolved.selections.difficulty = "normal";
  } else {
    if (!resolved.selections.story_control) resolved.selections.story_control = "steady";
    if (!resolved.selections.story_resistance) resolved.selections.story_resistance = "normal";
    if (!resolved.selections.monologue) resolved.selections.monologue = "balanced";
  }

  return resolved;
}

/**
 * Resolve the 13 standard model parameters from `paramProfiles` + optional overrides.
 */
export function resolveModelParams(config, options = {}) {
  const { paramProfiles = null, overrides = null } = options;
  let params = { ...DEFAULT_MODEL_PARAMS };
  const profileId = config?.param_profile || "default";
  if (paramProfiles?.profiles) {
    const found = paramProfiles.profiles.find((p) => p.id === profileId);
    if (found?.model_params) {
      params = { ...params, ...deepClone(found.model_params) };
    }
  }
  if (config?.model_params_override && typeof config.model_params_override === "object") {
    params = { ...params, ...deepClone(config.model_params_override) };
  }
  if (overrides && typeof overrides === "object") {
    params = { ...params, ...deepClone(overrides) };
  }
  return params;
}
