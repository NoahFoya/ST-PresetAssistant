import { parseOptionLines } from "../app/scene_enhancers.js";
import { CARD_BG_SWATCHES, CARD_STYLE_EL_ID, CARD_TOKEN_NAMES, COLOR_SWATCHES, CONTACT_DISCORD, CONTACT_EMAIL, CORE_TASK_SPECS, DEFAULT_AUTO_VOLUME_ENABLED, DEFAULT_CARD_FOLD_CONFIG, DEFAULT_CARD_THEME_CONFIG, DEFAULT_CORE_TASK_ID, DEFAULT_EXPANDED_PRESET_CATEGORY, DEFAULT_FLOOR_DISPLAY_MODE, DEFAULT_MEMORY_DEPTH, DEFAULT_MEMORY_NOTE_CATEGORY, DEFAULT_PANEL_ACCENT, DEFAULT_PANEL_SIZE, DEFAULT_PARAM_SETTINGS, DEFAULT_VOLUME_BATCH_SIZE, DEFAULT_VOLUME_SUMMARY_PROMPT, FACTORY_BASELINE, FAR_PROSE_REGEX_ID, FAR_PROSE_REGEX_NAME, FEATURE_PROFILES, GITHUB_CHANGELOG_URL, GITHUB_PACKAGE_URLS, GITHUB_REPO, GITHUB_REPO_URL, GLOBAL_PROFILES_VAR, HELP_TOPICS, ITEM_TOOLTIPS, LICENSE_NAME, MAX_NOTES_HISTORY, MAX_PARAM_PROFILES, MAX_PARAM_PROFILE_NAME_LEN, MAX_VOLUME_BATCH_SIZE, MEMORY_MANAGED_GROUP_KEY, MEMORY_NOTE_CATEGORIES, MIN_VOLUME_BATCH_SIZE, NEAR_SUMMARY_REGEX_ID, NEAR_SUMMARY_REGEX_NAME, NOTES_MODULE_ID, NOTES_PROMPT_VAR, NOTES_STORE_SCHEMA_VERSION, NOTES_STORE_VAR, PANEL_SIZE_BOUNDS, PANEL_SIZE_PRESETS, PANEL_TABS, PARAM_BOUNDS, PARAM_PROFILES, PARAM_TOOLTIPS, PREFS_STORAGE_KEY, PRESET_CATEGORIES, PRESET_HELP_MAP, PRESET_VERSION, PROFILES_SCHEMA_VERSION, PROFILE_SETTING_KEYS, REASONING_EFFORT_OPTIONS, REGEX_BEAUTIFY_PREFIX, REGEX_CLEANER_PREFIX, REGEX_HIDE_PREFIX, REGEX_PLACEMENT_OPTIONS, REGEX_PLACEMENT_SHORT, REGEX_TOOLTIPS, RELEASE_NOTICE, RENDER_MODULE_IDS, REQUIRED_SINGLE_GROUPS, ROOT_EL_ID, SUMMARY_MODULE_ID, VALID_REASONING_EFFORTS, VOLUMES_MODULE_ID, VOLUME_COVER_EXTRA_KEY, VOLUME_EXTRA_KEY, VOLUME_MSG_NAME } from "./constants.js";
import { DEFAULT_VOLUME_API_CONFIG, DEFAULT_VOLUME_CONTEXT_CONFIG, VOLUME_API_SOURCES, addManualNoteFloor, applyUpdateNotesToStore, archiveManualNoteFloor, archiveManualNotesBatch, buildFloorPickerEntries, buildMemoryTimeline, buildMessageFingerprint, buildSummaryFloorTimeline, buildSwipeExtraUpdatePayload, buildVolumeCustomApiConfig, buildVolumeProfileRequest, buildVolumeRangeCandidates, buildVolumeSummaryPrompt, cloneNoteFloors, composeTextWithKeywords, computeAutoVolumeBatch, createEmptyNotesStore, deleteMemoryBlockInText, deleteNoteFloor, deleteNoteFloorsBatch, deleteNoteItemInText, extractFloorPreviewText, extractRecapInnerText, extractVolumeSourceMessages, filterFloorPickerEntries, formatFloorDisplayTag, formatKeywordsHeader, formatVolumeApiSummary, formatVolumePromptPreview, formatVolumeRecapMessage, generateVolumeId, getActiveNoteFloors, getArchivedNoteFloors, getMessageVolumeCoverId, isNotesModuleEnabled, isSummaryModuleToggleOn, isVolumeMessage, isVolumesModuleEnabled, isVolumesModuleToggleOn, maskProtectedRegions, normalizeKeywordsList, normalizeNoteText, normalizeNotesStore, normalizeVolumeApiConfig, normalizeVolumeBatchSize, normalizeVolumeContextConfig, normalizeVolumeSummaryPrompt, parseKeywordsHeader, parseMessageMemoryBlocks, parseNoteItemLine, parseNotesItems, parseUpdateNotesOps, renderNotesModuleBlock, resolveAnchoredMessageId, resolveAnchoredVolumeTargets, resolveEffectiveVolumeSummaryPrompt, restoreArchivedNoteFloor, restoreArchivedNotesBatch, restoreNotesToBeforeHistory, scanChatVolumes, serializeNoteItemLine, serializeNotesItems, setManualNotesLockedBatch, suggestNextVolumeRangeFromMessages, summarizeVolumeRangeSelection, toggleManualNoteLocked, toggleNoteItemArchivedInText, updateManualNoteFloor, updateNoteItemInText, upsertMemoryBlockInText } from "./memory/index.js";
import { FEATURE_PROFILE_OPS, PARAM_PROFILE_OPS, findMissingDefaultProfiles, getDefaultFeatureProfiles, getDefaultGlobalProfilesState, mergeMissingDefaultProfiles, normalizeGlobalProfilesState, resolveDomainSelectionState } from "./profiles.js";
import { applyDynamicToggle, applyFeatureProfile, buildFeatureProfileDetails, buildHelpPopoverModel, buildPresetSections, buildVisiblePresetSections, captureFeatureSnapshot, categorizePresetSections, createDefaultCollapsedSections, featureSnapshotMatches, formatFeatureProfileSummary, getPromptId, isPromptVisible, normalizeFeatureSnapshot, parsePromptEntry, resolveActiveCoreTask, resolveFeatureProfileTooltip, resolveItemTooltip, resolvePresetSectionRule, setRenderModulesEnabled, switchCoreTask, syncBoundVisibility, syncCoreTaskRenderModules, toggleCollapsedSection } from "./prompts_tasks.js";
import { applyMemoryDepthToTavernList, applyRegexToggleToTavernList, classifyRegexSections, deleteRegexFromTavernList, formatRegexDepthText, formatRegexEffectLabel, formatRegexLabel, formatRegexPlacementSummary, formatRegexScopeClause, formatRegexSummary, normalizeRegexEntry, normalizeRegexList, parseDepthInt, parseRegexLiteral, resolveRegexTooltip, resolveSummaryDepthConfig, restoreFactoryRegexesInPreset, restoreFactoryRegexesInTavernList, simulateRegexDraft, upsertRegexInTavernList, validateAndBuildRegexPayload } from "./regex.js";
import { buildThemeFromHex, computeContrastRatio, computeHexRelativeLuminance, ensureAccentLegible, normalizeCardThemeConfig, normalizeHex, resolveCardThemeTokens, resolvePanelTheme } from "./theme.js";
import { buildRemotePresetUrls, checkRemoteUpdateOnce, compareSemver, downloadRemotePresetOnce, normalizeRemotePresetFile, resolveRemotePresetImportName, resolveUpdateButtonState, resolveVersionLabel } from "./updater.js";

// Pure param settings/profiles CRUD, factory reset, layout geometry calculators, and CoreEngine export.
function clampNumber(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function normalizePanelSize(rawWidth, rawHeight) {
  const wNum = Number(rawWidth);
  const hNum = Number(rawHeight);
  const width = (rawWidth !== null && rawWidth !== "" && isFinite(wNum))
    ? Math.round(clampNumber(wNum, PANEL_SIZE_BOUNDS.width.min, PANEL_SIZE_BOUNDS.width.max))
    : DEFAULT_PANEL_SIZE.width;
  const height = (rawHeight !== null && rawHeight !== "" && isFinite(hNum))
    ? Math.round(clampNumber(hNum, PANEL_SIZE_BOUNDS.height.min, PANEL_SIZE_BOUNDS.height.max))
    : DEFAULT_PANEL_SIZE.height;
  return { width: width, height: height };
}

function findPanelSizePreset(width, height) {
  const norm = normalizePanelSize(width, height);
  for (let i = 0; i < PANEL_SIZE_PRESETS.length; i++) {
    if (PANEL_SIZE_PRESETS[i].width === norm.width && PANEL_SIZE_PRESETS[i].height === norm.height) {
      return PANEL_SIZE_PRESETS[i];
    }
  }
  return null;
}

function normalizeParamValue(key, rawVal, fallbackVal) {
  if (key === "reasoning_effort") {
    const low = String(rawVal || "").trim().toLowerCase();
    return VALID_REASONING_EFFORTS[low] ? low : (fallbackVal || DEFAULT_PARAM_SETTINGS.reasoning_effort);
  }
  if (key === "request_thoughts" || key === "should_stream") {
    return typeof rawVal === "boolean" ? rawVal : Boolean(fallbackVal);
  }
  const spec = PARAM_BOUNDS[key];
  const num = Number(rawVal);
  if (!spec || rawVal === null || rawVal === "" || !isFinite(num)) {
    return fallbackVal;
  }
  const clamped = clampNumber(num, spec.min, spec.max);
  return spec.integer ? Math.round(clamped) : Math.round(clamped * 1000) / 1000;
}

function pickDefined(obj, keys) {
  if (!obj || typeof obj !== "object") return undefined;
  for (let i = 0; i < keys.length; i++) {
    if (obj[keys[i]] !== undefined && obj[keys[i]] !== null) {
      return obj[keys[i]];
    }
  }
  return undefined;
}

function resolveSettingsTarget(preset, createIfMissing) {
  if (!preset || typeof preset !== "object") return null;
  if (preset.settings && typeof preset.settings === "object") return preset.settings;
  if ("openai_max_tokens" in preset || "temperature" in preset) return preset;
  if (createIfMissing) {
    preset.settings = {};
    return preset.settings;
  }
  return {};
}

function readPresetSettings(preset) {
  const raw = resolveSettingsTarget(preset, false) || {};
  return {
    reasoning_effort: normalizeParamValue("reasoning_effort", pickDefined(raw, ["reasoning_effort"]), DEFAULT_PARAM_SETTINGS.reasoning_effort),
    max_completion_tokens: normalizeParamValue("max_completion_tokens", pickDefined(raw, ["max_completion_tokens", "openai_max_tokens"]), DEFAULT_PARAM_SETTINGS.max_completion_tokens),
    max_context: normalizeParamValue("max_context", pickDefined(raw, ["max_context", "openai_max_context"]), DEFAULT_PARAM_SETTINGS.max_context),
    temperature: normalizeParamValue("temperature", pickDefined(raw, ["temperature"]), DEFAULT_PARAM_SETTINGS.temperature),
    top_p: normalizeParamValue("top_p", pickDefined(raw, ["top_p"]), DEFAULT_PARAM_SETTINGS.top_p),
    top_k: normalizeParamValue("top_k", pickDefined(raw, ["top_k"]), DEFAULT_PARAM_SETTINGS.top_k),
    min_p: normalizeParamValue("min_p", pickDefined(raw, ["min_p"]), DEFAULT_PARAM_SETTINGS.min_p),
    top_a: normalizeParamValue("top_a", pickDefined(raw, ["top_a"]), DEFAULT_PARAM_SETTINGS.top_a),
    frequency_penalty: normalizeParamValue("frequency_penalty", pickDefined(raw, ["frequency_penalty"]), DEFAULT_PARAM_SETTINGS.frequency_penalty),
    presence_penalty: normalizeParamValue("presence_penalty", pickDefined(raw, ["presence_penalty"]), DEFAULT_PARAM_SETTINGS.presence_penalty),
    repetition_penalty: normalizeParamValue("repetition_penalty", pickDefined(raw, ["repetition_penalty"]), DEFAULT_PARAM_SETTINGS.repetition_penalty),
    request_thoughts: normalizeParamValue("request_thoughts", pickDefined(raw, ["request_thoughts", "show_thoughts"]), DEFAULT_PARAM_SETTINGS.request_thoughts),
    should_stream: normalizeParamValue("should_stream", pickDefined(raw, ["should_stream", "stream_openai"]), DEFAULT_PARAM_SETTINGS.should_stream),
  };
}

function writePairedSettingKey(target, primaryKey, legacyKey, val) {
  if (primaryKey in target || !(legacyKey in target)) {
    target[primaryKey] = val;
  }
  if (legacyKey in target) {
    target[legacyKey] = val;
  }
}

function writePresetSettings(preset, patch) {
  if (!preset || typeof preset !== "object" || !patch || typeof patch !== "object") return readPresetSettings(preset);
  const target = resolveSettingsTarget(preset, true);
  const current = readPresetSettings(preset);
  const aliasPairs = {
    max_completion_tokens: ["max_completion_tokens", "openai_max_tokens"],
    max_context: ["max_context", "openai_max_context"],
    request_thoughts: ["request_thoughts", "show_thoughts"],
    should_stream: ["should_stream", "stream_openai"],
  };

  Object.keys(patch).forEach(function (k) {
    if (!(k in DEFAULT_PARAM_SETTINGS)) return;
    const val = normalizeParamValue(k, patch[k], current[k]);
    if (aliasPairs[k]) {
      writePairedSettingKey(target, aliasPairs[k][0], aliasPairs[k][1], val);
    } else {
      target[k] = val;
    }
  });
  return readPresetSettings(preset);
}

function extractProfileSettings(rawSettings) {
  const s = rawSettings && typeof rawSettings === "object" && !Array.isArray(rawSettings) ? rawSettings : {};
  const out = {};
  PROFILE_SETTING_KEYS.forEach(function (k) {
    const raw = Object.prototype.hasOwnProperty.call(s, k) && s[k] !== undefined && s[k] !== null
      ? s[k]
      : DEFAULT_PARAM_SETTINGS[k];
    out[k] = normalizeParamValue(k, raw, DEFAULT_PARAM_SETTINGS[k]);
  });
  return out;
}

function getDefaultParamProfiles() {
  return PARAM_PROFILES.map(function (p) {
    return {
      id: p.id,
      label: p.label,
      badge: p.badge,
      settings: extractProfileSettings(p.settings),
    };
  });
}

function profileMatchesSettings(prof, settings) {
  if (!prof || !prof.settings) return false;
  const s = settings && typeof settings === "object" ? settings : DEFAULT_PARAM_SETTINGS;
  const spec = prof.settings;
  const keys = Object.keys(spec);
  for (let j = 0; j < keys.length; j++) {
    const k = keys[j];
    const a = s[k];
    const b = spec[k];
    if (typeof b === "number") {
      if (Math.abs(Number(a) - b) > 1e-4) return false;
    } else if (a !== b) {
      return false;
    }
  }
  return true;
}

function applyParamProfile(preset, profileId, profileList) {
  const list = profileList === undefined ? getDefaultParamProfiles() : PARAM_PROFILE_OPS.normalizeList(profileList);
  const prof = list.find(function (p) { return p.id === profileId; });
  if (!prof) return null;
  writePresetSettings(preset, prof.settings);
  return prof;
}

function resolveParamProfileTooltip(prof) {
  if (!prof) return "";
  return "参数方案「" + prof.label + "」：当前配置 " + formatParamProfileSummary(prof) + "。";
}

function formatParamDisplayValue(key, val) {
  if (key === "request_thoughts" || key === "should_stream") return val ? "开" : "关";
  if (key === "max_completion_tokens" || key === "max_context") {
    const n = Number(val) || 0;
    if (n >= 1048576 && n % 1048576 === 0) return (n / 1048576) + "M";
    if (n >= 1000000 && n % 1000000 === 0) return (n / 1000000) + "M";
    if (n >= 1024 && n % 1024 === 0) return (n / 1024) + "K";
    if (n >= 1000 && n % 1000 === 0) return (n / 1000) + "K";
    return String(n);
  }
  return String(val);
}

const PARAM_DETAIL_LABELS = {
  reasoning_effort: "思考深度",
  max_completion_tokens: "最大回复长度",
  max_context: "最大上下文",
  temperature: "温度",
  top_p: "Top-P",
  top_k: "Top-K",
  min_p: "Min-P",
  top_a: "Top-A",
  frequency_penalty: "频率惩罚",
  presence_penalty: "存在惩罚",
  repetition_penalty: "重复惩罚",
  request_thoughts: "返回思考内容",
  should_stream: "流式输出",
};

function buildParamProfileDetails(prof, curSettings) {
  const hasProfile = Boolean(prof && prof.settings && typeof prof.settings === "object");
  const spec = hasProfile ? prof.settings : {};
  const cur = curSettings && typeof curSettings === "object" ? curSettings : DEFAULT_PARAM_SETTINGS;
  return PROFILE_SETTING_KEYS.map(function (k) {
    const controlled = hasProfile && Object.prototype.hasOwnProperty.call(spec, k) && spec[k] !== undefined && spec[k] !== null;
    const curVal = cur[k];
    const targetVal = controlled ? spec[k] : curVal;
    const isDiff = controlled
      ? (typeof targetVal === "number" ? Math.abs(Number(curVal) - targetVal) > 1e-4 : curVal !== targetVal)
      : false;
    return {
      key: k,
      label: PARAM_DETAIL_LABELS[k] || k,
      controlled: controlled,
      currentValue: formatParamDisplayValue(k, curVal),
      schemeValue: controlled ? formatParamDisplayValue(k, targetVal) : "保持预设设置",
      diff: isDiff,
    };
  });
}

function formatParamProfileSummary(prof) {
  const s = (prof && prof.settings) || {};
  const parts = [];
  if (Object.prototype.hasOwnProperty.call(s, "reasoning_effort")) parts.push(s.reasoning_effort);
  if (Object.prototype.hasOwnProperty.call(s, "max_completion_tokens")) {
    const tokNum = Number(s.max_completion_tokens) || 0;
    parts.push(tokNum >= 1024 && tokNum % 1024 === 0 ? (tokNum / 1024) + "K" : String(tokNum));
  }
  if (Object.prototype.hasOwnProperty.call(s, "temperature")) parts.push("T" + s.temperature);
  if (Object.prototype.hasOwnProperty.call(s, "top_p")) parts.push("P" + s.top_p);
  if (parts.length) return parts.join(" · ");
  const cnt = Object.keys(s).length;
  return cnt > 0 ? ("已控制 " + cnt + " 项") : "全部保持预设设置";
}

function zeroSamplingPenalties(preset) {
  return writePresetSettings(preset, {
    top_k: 0,
    min_p: 0,
    top_a: 0,
    frequency_penalty: 0,
    presence_penalty: 0,
    repetition_penalty: 1.0,
  });
}

function applyFactoryPromptsReset(prompts, baseline) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
  const rows = (b && Array.isArray(b.prompts)) ? b.prompts : [];
  const factoryEnabledById = {};
  rows.forEach(function (pair) {
    if (!Array.isArray(pair) || !pair[0]) return;
    factoryEnabledById[String(pair[0])] = Boolean(pair[1]);
  });
  safePrompts.forEach(function (p) {
    if (!p) return;
    const pid = getPromptId(p);
    if (pid && Object.prototype.hasOwnProperty.call(factoryEnabledById, pid)) {
      p.enabled = factoryEnabledById[pid];
      return;
    }
    const meta = parsePromptEntry(p);
    if (meta && meta.selectType === "single") {
      p.enabled = false;
    }
  });
  syncBoundVisibility(safePrompts);
  syncCoreTaskRenderModules(safePrompts);
  return safePrompts;
}

function applyFactorySettingsReset(preset, baseline) {
  const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
  const baseSettings = (b && b.settings && typeof b.settings === "object") ? b.settings : DEFAULT_PARAM_SETTINGS;
  return writePresetSettings(preset, baseSettings);
}

function applyFactoryResetToPreset(preset, baseline) {
  if (!preset || typeof preset !== "object") throw new Error("预设对象无效");
  const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
  applyFactoryPromptsReset(preset.prompts || [], b);
  applyFactorySettingsReset(preset, b);
  restoreFactoryRegexesInPreset(preset, b);
  if (!preset.extensions) preset.extensions = {};
  if (!preset.extensions.tavern_helper || typeof preset.extensions.tavern_helper !== "object") {
    preset.extensions.tavern_helper = {};
  }
  if (!preset.extensions.tavern_helper.variables || typeof preset.extensions.tavern_helper.variables !== "object") {
    preset.extensions.tavern_helper.variables = {};
  }
  if (typeof PRESET_VERSION === "string" && PRESET_VERSION && !/^__/.test(PRESET_VERSION)) {
    preset.extensions.tavern_helper.variables.st_preset_version = PRESET_VERSION;
  }
  return preset;
}

function computePillPosition(xRatio, yRatio, vw, vh, pillW, pillH) {
  const margin = 8;
  const w = Math.max(vw || 1280, pillW + margin * 2);
  const h = Math.max(vh || 720, pillH + margin * 2);
  const availW = Math.max(1, w - pillW - margin * 2);
  const availH = Math.max(1, h - pillH - margin * 2);
  const rx = typeof xRatio === "number" && isFinite(xRatio) ? clampNumber(xRatio, 0, 1) : 0.92;
  const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.24;
  return {
    left: Math.round(margin + rx * availW),
    top: Math.round(margin + ry * availH),
    xRatio: rx,
    yRatio: ry,
  };
}

function posToRatio(left, top, vw, vh, pillW, pillH) {
  const margin = 8;
  const availW = Math.max(1, (vw || 1280) - pillW - margin * 2);
  const availH = Math.max(1, (vh || 720) - pillH - margin * 2);
  return {
    xRatio: clampNumber((left - margin) / availW, 0, 1),
    yRatio: clampNumber((top - margin) / availH, 0, 1),
  };
}

function computeDrawerPosition(pillLeft, pillTop, pillW, pillH, vw, vh, drawerW, drawerH) {
  const margin = 8;
  const safeVW = vw || 1280;
  const safeVH = vh || 720;
  const effW = Math.min(drawerW || 360, safeVW - margin * 2);
  const effH = Math.min(drawerH || 490, safeVH - margin * 2);

  // Align right edge with pill when on right half, left edge when on left half, then clamp
  const alignRight = pillLeft + (pillW || 42) / 2 > safeVW / 2;
  const rawLeft = alignRight ? (pillLeft + (pillW || 42) - effW) : pillLeft;
  const left = Math.round(clampNumber(rawLeft, margin, Math.max(margin, safeVW - effW - margin)));

  // Open near pill top without exceeding bottom edge
  const maxTop = Math.max(margin, safeVH - effH - margin);
  const top = Math.round(clampNumber(pillTop, margin, maxTop));
  return { left: left, top: top };
}

function computeSchemeHandlePosition(side, yRatio, stageW, stageH, btnW, btnH, margin) {
  const m = typeof margin === "number" ? margin : 4;
  const bw = Math.max(btnW || 30, 16);
  const bh = Math.max(btnH || 30, 16);
  const sw = Math.max(stageW || 360, bw + m * 2);
  const sh = Math.max(stageH || 400, bh + m * 2);
  const normSide = side === "left" ? "left" : "right";
  const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.2;
  const availH = Math.max(1, sh - bh - m * 2);
  return {
    side: normSide,
    yRatio: ry,
    left: normSide === "right" ? Math.round(Math.max(m, sw - bw - m)) : m,
    top: Math.round(m + ry * availH),
  };
}

function snapSchemeHandlePosition(nextLeft, nextTop, stageW, stageH, btnW, btnH, margin) {
  const m = typeof margin === "number" ? margin : 4;
  const bw = Math.max(btnW || 30, 16);
  const bh = Math.max(btnH || 30, 16);
  const sw = Math.max(stageW || 360, bw + m * 2);
  const sh = Math.max(stageH || 400, bh + m * 2);
  const availH = Math.max(1, sh - bh - m * 2);
  const side = (Number(nextLeft || 0) + bw / 2) > (sw / 2) ? "right" : "left";
  const clampedTop = clampNumber(Number(nextTop || 0), m, Math.max(m, sh - bh - m));
  const yRatio = clampNumber((clampedTop - m) / availH, 0, 1);
  return computeSchemeHandlePosition(side, yRatio, sw, sh, bw, bh, m);
}

function computePopoverPosition(anchorRect, containerRect, popW, popH, margin) {
  const m = typeof margin === "number" ? margin : 10;
  const cw = Math.max((containerRect && containerRect.width) || 360, m * 2 + 120);
  const ch = Math.max((containerRect && containerRect.height) || 490, m * 2 + 80);
  const maxW = Math.max(120, cw - m * 2);
  const effW = Math.min(popW || maxW, maxW);
  const fullMaxH = Math.max(120, ch - m * 2);

  const cLeft = (containerRect && containerRect.left) || 0;
  const cTop = (containerRect && containerRect.top) || 0;
  const aLeft = ((anchorRect && anchorRect.left) || cLeft) - cLeft;
  const aTop = ((anchorRect && anchorRect.top) || cTop) - cTop;
  const aBottom = ((anchorRect && anchorRect.bottom) || (cTop + aTop + 18)) - cTop;

  const spaceBelow = Math.max(0, ch - aBottom - m - 6);
  const spaceAbove = Math.max(0, aTop - m - 6);
  const rawH = Math.max(popH || 140, 80);
  const fitsBelow = rawH <= spaceBelow;
  const fitsAbove = rawH <= spaceAbove;
  const placeAbove = !fitsBelow && (fitsAbove || spaceAbove > spaceBelow);
  const availSide = placeAbove ? spaceAbove : spaceBelow;

  let effH;
  let maxHeight;
  let top;
  if (availSide >= 160 || availSide >= rawH) {
    maxHeight = Math.min(fullMaxH, Math.max(120, Math.floor(availSide)));
    effH = Math.min(rawH, maxHeight);
    top = placeAbove ? (aTop - effH - 6) : (aBottom + 6);
  } else {
    maxHeight = fullMaxH;
    effH = Math.min(rawH, fullMaxH);
    const rawTop = placeAbove ? (aTop - effH - 6) : (aBottom + 6);
    top = clampNumber(rawTop, m, Math.max(m, ch - effH - m));
  }
  top = Math.round(clampNumber(top, m, Math.max(m, ch - effH - m)));
  const left = Math.round(clampNumber(aLeft - 8, m, Math.max(m, cw - effW - m)));

  return {
    left: left,
    top: top,
    width: Math.round(effW),
    maxHeight: Math.round(maxHeight),
    placement: placeAbove ? "top" : "bottom",
  };
}

const CoreEngine = {
  COLOR_SWATCHES: COLOR_SWATCHES,
  DEFAULT_PANEL_ACCENT: DEFAULT_PANEL_ACCENT,
  PRESET_VERSION: PRESET_VERSION,
  GITHUB_REPO: GITHUB_REPO,
  GITHUB_REPO_URL: GITHUB_REPO_URL,
  GITHUB_CHANGELOG_URL: GITHUB_CHANGELOG_URL,
  GITHUB_PACKAGE_URLS: GITHUB_PACKAGE_URLS,
  CONTACT_EMAIL: CONTACT_EMAIL,
  CONTACT_DISCORD: CONTACT_DISCORD,
  LICENSE_NAME: LICENSE_NAME,
  PANEL_TABS: PANEL_TABS,
  REASONING_EFFORT_OPTIONS: REASONING_EFFORT_OPTIONS,
  PRESET_HELP_MAP: PRESET_HELP_MAP,
  HELP_TOPICS: HELP_TOPICS,
  ITEM_TOOLTIPS: ITEM_TOOLTIPS,
  PARAM_TOOLTIPS: PARAM_TOOLTIPS,
  REGEX_TOOLTIPS: REGEX_TOOLTIPS,
  REGEX_PLACEMENT_OPTIONS: REGEX_PLACEMENT_OPTIONS,
  REGEX_PLACEMENT_SHORT: REGEX_PLACEMENT_SHORT,
  resolveItemTooltip: resolveItemTooltip,
  resolvePresetSectionRule: resolvePresetSectionRule,
  buildHelpPopoverModel: buildHelpPopoverModel,
  formatRegexDepthText: formatRegexDepthText,
  formatRegexEffectLabel: formatRegexEffectLabel,
  formatRegexPlacementSummary: formatRegexPlacementSummary,
  formatRegexSummary: formatRegexSummary,
  resolveRegexTooltip: resolveRegexTooltip,
  restoreFactoryRegexesInTavernList: restoreFactoryRegexesInTavernList,
  restoreFactoryRegexesInPreset: restoreFactoryRegexesInPreset,
  applyFactoryResetToPreset: applyFactoryResetToPreset,
  DEFAULT_PARAM_SETTINGS: DEFAULT_PARAM_SETTINGS,
  PARAM_PROFILES: PARAM_PROFILES,
  FEATURE_PROFILES: FEATURE_PROFILES,
  PARAM_BOUNDS: PARAM_BOUNDS,
  PRESET_CATEGORIES: PRESET_CATEGORIES,
  DEFAULT_EXPANDED_PRESET_CATEGORY: DEFAULT_EXPANDED_PRESET_CATEGORY,
  RENDER_MODULE_IDS: RENDER_MODULE_IDS,
  DEFAULT_CORE_TASK_ID: DEFAULT_CORE_TASK_ID,
  CORE_TASK_SPECS: CORE_TASK_SPECS,
  PROFILE_SETTING_KEYS: PROFILE_SETTING_KEYS,
  PREFS_STORAGE_KEY: PREFS_STORAGE_KEY,
  GLOBAL_PROFILES_VAR: GLOBAL_PROFILES_VAR,
  RELEASE_NOTICE: RELEASE_NOTICE,
  FACTORY_BASELINE: FACTORY_BASELINE,
  PROFILES_SCHEMA_VERSION: PROFILES_SCHEMA_VERSION,
  MAX_PARAM_PROFILES: MAX_PARAM_PROFILES,
  MAX_PARAM_PROFILE_NAME_LEN: MAX_PARAM_PROFILE_NAME_LEN,
  REGEX_HIDE_PREFIX: REGEX_HIDE_PREFIX,
  REGEX_BEAUTIFY_PREFIX: REGEX_BEAUTIFY_PREFIX,
  REGEX_CLEANER_PREFIX: REGEX_CLEANER_PREFIX,
  REQUIRED_SINGLE_GROUPS: REQUIRED_SINGLE_GROUPS,
  NEAR_SUMMARY_REGEX_ID: NEAR_SUMMARY_REGEX_ID,
  NEAR_SUMMARY_REGEX_NAME: NEAR_SUMMARY_REGEX_NAME,
  FAR_PROSE_REGEX_ID: FAR_PROSE_REGEX_ID,
  FAR_PROSE_REGEX_NAME: FAR_PROSE_REGEX_NAME,
  DEFAULT_MEMORY_DEPTH: DEFAULT_MEMORY_DEPTH,
  NOTES_MODULE_ID: NOTES_MODULE_ID,
  VOLUMES_MODULE_ID: VOLUMES_MODULE_ID,
  SUMMARY_MODULE_ID: SUMMARY_MODULE_ID,
  MEMORY_MANAGED_GROUP_KEY: MEMORY_MANAGED_GROUP_KEY,
  NOTES_STORE_VAR: NOTES_STORE_VAR,
  NOTES_PROMPT_VAR: NOTES_PROMPT_VAR,
  NOTES_STORE_SCHEMA_VERSION: NOTES_STORE_SCHEMA_VERSION,
  MAX_NOTES_HISTORY: MAX_NOTES_HISTORY,
  DEFAULT_AUTO_VOLUME_ENABLED: DEFAULT_AUTO_VOLUME_ENABLED,
  DEFAULT_VOLUME_BATCH_SIZE: DEFAULT_VOLUME_BATCH_SIZE,
  MIN_VOLUME_BATCH_SIZE: MIN_VOLUME_BATCH_SIZE,
  MAX_VOLUME_BATCH_SIZE: MAX_VOLUME_BATCH_SIZE,
  VOLUME_MSG_NAME: VOLUME_MSG_NAME,
  VOLUME_EXTRA_KEY: VOLUME_EXTRA_KEY,
  VOLUME_COVER_EXTRA_KEY: VOLUME_COVER_EXTRA_KEY,
  MEMORY_NOTE_CATEGORIES: MEMORY_NOTE_CATEGORIES,
  DEFAULT_MEMORY_NOTE_CATEGORY: DEFAULT_MEMORY_NOTE_CATEGORY,
  ROOT_EL_ID: ROOT_EL_ID,
  CARD_STYLE_EL_ID: CARD_STYLE_EL_ID,
  CARD_TOKEN_NAMES: CARD_TOKEN_NAMES,
  CARD_BG_SWATCHES: CARD_BG_SWATCHES,
  DEFAULT_CARD_THEME_CONFIG: DEFAULT_CARD_THEME_CONFIG,
  normalizeHex: normalizeHex,
  buildThemeFromHex: buildThemeFromHex,
  computeHexRelativeLuminance: computeHexRelativeLuminance,
  computeContrastRatio: computeContrastRatio,
  ensureAccentLegible: ensureAccentLegible,
  normalizeCardThemeConfig: normalizeCardThemeConfig,
  resolveCardThemeTokens: resolveCardThemeTokens,
  getPromptId: getPromptId,
  parsePromptEntry: parsePromptEntry,
  isPromptVisible: isPromptVisible,
  syncBoundVisibility: syncBoundVisibility,
  buildPresetSections: buildPresetSections,
  buildVisiblePresetSections: buildVisiblePresetSections,
  categorizePresetSections: categorizePresetSections,
  resolveActiveCoreTask: resolveActiveCoreTask,
  setRenderModulesEnabled: setRenderModulesEnabled,
  syncCoreTaskRenderModules: syncCoreTaskRenderModules,
  switchCoreTask: switchCoreTask,
  formatRegexLabel: formatRegexLabel,
  formatRegexScopeClause: formatRegexScopeClause,
  normalizeRegexEntry: normalizeRegexEntry,
  normalizeRegexList: normalizeRegexList,
  classifyRegexSections: classifyRegexSections,
  applyRegexToggleToTavernList: applyRegexToggleToTavernList,
  parseRegexLiteral: parseRegexLiteral,
  simulateRegexDraft: simulateRegexDraft,
  validateAndBuildRegexPayload: validateAndBuildRegexPayload,
  upsertRegexInTavernList: upsertRegexInTavernList,
  deleteRegexFromTavernList: deleteRegexFromTavernList,
  createDefaultCollapsedSections: createDefaultCollapsedSections,
  toggleCollapsedSection: toggleCollapsedSection,
  resolveSummaryDepthConfig: resolveSummaryDepthConfig,
  parseDepthInt: parseDepthInt,
  applyMemoryDepthToTavernList: applyMemoryDepthToTavernList,
  cloneNoteFloors: cloneNoteFloors,
  createEmptyNotesStore: createEmptyNotesStore,
  normalizeNoteText: normalizeNoteText,
  normalizeNotesStore: normalizeNotesStore,
  getActiveNoteFloors: getActiveNoteFloors,
  getArchivedNoteFloors: getArchivedNoteFloors,
  isNotesModuleEnabled: isNotesModuleEnabled,
  renderNotesModuleBlock: renderNotesModuleBlock,
  parseUpdateNotesOps: parseUpdateNotesOps,
  applyUpdateNotesToStore: applyUpdateNotesToStore,
  addManualNoteFloor: addManualNoteFloor,
  updateManualNoteFloor: updateManualNoteFloor,
  toggleManualNoteLocked: toggleManualNoteLocked,
  setManualNotesLockedBatch: setManualNotesLockedBatch,
  archiveManualNoteFloor: archiveManualNoteFloor,
  archiveManualNotesBatch: archiveManualNotesBatch,
  restoreArchivedNoteFloor: restoreArchivedNoteFloor,
  restoreArchivedNotesBatch: restoreArchivedNotesBatch,
  deleteNoteFloor: deleteNoteFloor,
  deleteNoteFloorsBatch: deleteNoteFloorsBatch,
  restoreNotesToBeforeHistory: restoreNotesToBeforeHistory,
  isVolumesModuleToggleOn: isVolumesModuleToggleOn,
  isVolumesModuleEnabled: isVolumesModuleEnabled,
  isSummaryModuleToggleOn: isSummaryModuleToggleOn,
  normalizeVolumeBatchSize: normalizeVolumeBatchSize,
  isVolumeMessage: isVolumeMessage,
  getMessageVolumeCoverId: getMessageVolumeCoverId,
  extractRecapInnerText: extractRecapInnerText,
  formatVolumeRecapMessage: formatVolumeRecapMessage,
  generateVolumeId: generateVolumeId,
  scanChatVolumes: scanChatVolumes,
  computeAutoVolumeBatch: computeAutoVolumeBatch,
  suggestNextVolumeRangeFromMessages: suggestNextVolumeRangeFromMessages,
  buildSwipeExtraUpdatePayload: buildSwipeExtraUpdatePayload,
  extractVolumeSourceMessages: extractVolumeSourceMessages,
  buildVolumeSummaryPrompt: buildVolumeSummaryPrompt,
  buildVolumeRangeCandidates: buildVolumeRangeCandidates,
  summarizeVolumeRangeSelection: summarizeVolumeRangeSelection,
  resolveAnchoredVolumeTargets: resolveAnchoredVolumeTargets,
  VOLUME_API_SOURCES: VOLUME_API_SOURCES,
  DEFAULT_VOLUME_API_CONFIG: DEFAULT_VOLUME_API_CONFIG,
  DEFAULT_VOLUME_CONTEXT_CONFIG: DEFAULT_VOLUME_CONTEXT_CONFIG,
  DEFAULT_VOLUME_SUMMARY_PROMPT: DEFAULT_VOLUME_SUMMARY_PROMPT,
  DEFAULT_CARD_FOLD_CONFIG: DEFAULT_CARD_FOLD_CONFIG,
  DEFAULT_FLOOR_DISPLAY_MODE: DEFAULT_FLOOR_DISPLAY_MODE,
  formatFloorDisplayTag: formatFloorDisplayTag,
  normalizeVolumeSummaryPrompt: normalizeVolumeSummaryPrompt,
  resolveEffectiveVolumeSummaryPrompt: resolveEffectiveVolumeSummaryPrompt,
  formatVolumePromptPreview: formatVolumePromptPreview,
  normalizeVolumeApiConfig: normalizeVolumeApiConfig,
  normalizeVolumeContextConfig: normalizeVolumeContextConfig,
  buildVolumeCustomApiConfig: buildVolumeCustomApiConfig,
  buildVolumeProfileRequest: buildVolumeProfileRequest,
  formatVolumeApiSummary: formatVolumeApiSummary,
  maskProtectedRegions: maskProtectedRegions,
  normalizeKeywordsList: normalizeKeywordsList,
  parseKeywordsHeader: parseKeywordsHeader,
  parseOptionLines: parseOptionLines,
  formatKeywordsHeader: formatKeywordsHeader,
  composeTextWithKeywords: composeTextWithKeywords,
  parseNoteItemLine: parseNoteItemLine,
  serializeNoteItemLine: serializeNoteItemLine,
  parseNotesItems: parseNotesItems,
  serializeNotesItems: serializeNotesItems,
  parseMessageMemoryBlocks: parseMessageMemoryBlocks,
  extractFloorPreviewText: extractFloorPreviewText,
  buildMessageFingerprint: buildMessageFingerprint,
  resolveAnchoredMessageId: resolveAnchoredMessageId,
  buildFloorPickerEntries: buildFloorPickerEntries,
  filterFloorPickerEntries: filterFloorPickerEntries,
  buildMemoryTimeline: buildMemoryTimeline,
  buildSummaryFloorTimeline: buildSummaryFloorTimeline,
  toggleNoteItemArchivedInText: toggleNoteItemArchivedInText,
  updateNoteItemInText: updateNoteItemInText,
  deleteNoteItemInText: deleteNoteItemInText,
  upsertMemoryBlockInText: upsertMemoryBlockInText,
  deleteMemoryBlockInText: deleteMemoryBlockInText,
  resolveVersionLabel: resolveVersionLabel,
  compareSemver: compareSemver,
  normalizeRemotePresetFile: normalizeRemotePresetFile,
  resolveRemotePresetImportName: resolveRemotePresetImportName,
  buildRemotePresetUrls: buildRemotePresetUrls,
  checkRemoteUpdateOnce: checkRemoteUpdateOnce,
  downloadRemotePresetOnce: downloadRemotePresetOnce,
  resolveUpdateButtonState: resolveUpdateButtonState,
  resolvePanelTheme: resolvePanelTheme,
  applyDynamicToggle: applyDynamicToggle,
  clampNumber: clampNumber,
  DEFAULT_PANEL_SIZE: DEFAULT_PANEL_SIZE,
  PANEL_SIZE_BOUNDS: PANEL_SIZE_BOUNDS,
  PANEL_SIZE_PRESETS: PANEL_SIZE_PRESETS,
  normalizePanelSize: normalizePanelSize,
  findPanelSizePreset: findPanelSizePreset,
  normalizeParamValue: normalizeParamValue,
  readPresetSettings: readPresetSettings,
  writePresetSettings: writePresetSettings,
  extractProfileSettings: extractProfileSettings,
  PARAM_PROFILE_OPS: PARAM_PROFILE_OPS,
  FEATURE_PROFILE_OPS: FEATURE_PROFILE_OPS,
  getDefaultParamProfiles: getDefaultParamProfiles,
  getDefaultFeatureProfiles: getDefaultFeatureProfiles,
  findMissingDefaultProfiles: findMissingDefaultProfiles,
  mergeMissingDefaultProfiles: mergeMissingDefaultProfiles,
  profileMatchesSettings: profileMatchesSettings,
  applyParamProfile: applyParamProfile,
  formatParamProfileSummary: formatParamProfileSummary,
  buildParamProfileDetails: buildParamProfileDetails,
  resolveParamProfileTooltip: resolveParamProfileTooltip,
  normalizeFeatureSnapshot: normalizeFeatureSnapshot,
  captureFeatureSnapshot: captureFeatureSnapshot,
  featureSnapshotMatches: featureSnapshotMatches,
  applyFeatureProfile: applyFeatureProfile,
  formatFeatureProfileSummary: formatFeatureProfileSummary,
  buildFeatureProfileDetails: buildFeatureProfileDetails,
  resolveFeatureProfileTooltip: resolveFeatureProfileTooltip,
  getDefaultGlobalProfilesState: getDefaultGlobalProfilesState,
  normalizeGlobalProfilesState: normalizeGlobalProfilesState,
  resolveDomainSelectionState: resolveDomainSelectionState,
  zeroSamplingPenalties: zeroSamplingPenalties,
  computePillPosition: computePillPosition,
  posToRatio: posToRatio,
  computeDrawerPosition: computeDrawerPosition,
  computePopoverPosition: computePopoverPosition,
  computeSchemeHandlePosition: computeSchemeHandlePosition,
  snapSchemeHandlePosition: snapSchemeHandlePosition,
};

export { CoreEngine, applyFactoryResetToPreset, applyParamProfile, buildParamProfileDetails, clampNumber, computeDrawerPosition, computePillPosition, computePopoverPosition, computeSchemeHandlePosition, extractProfileSettings, findPanelSizePreset, formatParamProfileSummary, getDefaultParamProfiles, normalizePanelSize, normalizeParamValue, posToRatio, profileMatchesSettings, readPresetSettings, resolveParamProfileTooltip, snapSchemeHandlePosition, writePresetSettings, zeroSamplingPenalties };
