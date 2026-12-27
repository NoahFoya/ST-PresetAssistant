import { CARD_STYLE_EL_ID, DEFAULT_AUTO_VOLUME_ENABLED, DEFAULT_CARD_THEME_CONFIG, DEFAULT_PANEL_ACCENT, NOTES_PROMPT_VAR, NOTES_STORE_VAR, PREFS_SCHEMA_VERSION, PREFS_STORAGE_KEY, PRESET_VERSION, STYLE_EL_ID } from "../core/constants.js";
import { createEmptyNotesStore, normalizeNotesStore, normalizeVolumeApiConfig, normalizeVolumeBatchSize, normalizeVolumeContextConfig, normalizeVolumeSummaryPrompt, renderNotesModuleBlock } from "../core/memory/index.js";
import { clampNumber } from "../core/params.js";
import { createDefaultCollapsedSections } from "../core/prompts_tasks.js";
import { normalizeCardThemeConfig, normalizeHex, resolveCardThemeTokens } from "../core/theme.js";

// Host window/document resolution, TavernHelper API adapters, localStorage persistence, and style injection.
const PANEL_CSS_TEXT = "__PANEL_CSS__";
const CARD_CSS_TEXT = "__CARD_CSS__";
const OPTIONS_MODE_STORAGE_KEY = "yd_assistant_options_mode_v1";

let cachedPrefsRaw = null;
let cachedPrefsObj = null;

function getHostWin() {
  try {
    if (window.parent && window.parent !== window && window.parent.document) {
      return window.parent;
    }
  } catch (e) {}
  return window;
}

function getHostDoc() {
  const hw = getHostWin();
  return hw && hw.document ? hw.document : document;
}

function resolveHostGlobal(name) {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  return window[name] || (th && th[name]) || (hw && hw[name]) || null;
}

function resolvePresetApi() {
  const getPreset = resolveHostGlobal("getPreset");
  const updatePresetWith = resolveHostGlobal("updatePresetWith");
  if (!getPreset || !updatePresetWith) return null;
  return {
    getPreset: getPreset,
    updatePresetWith: updatePresetWith,
    replacePreset: resolveHostGlobal("replacePreset"),
    getLoadedPresetName: resolveHostGlobal("getLoadedPresetName"),
  };
}

function resolveRegexApi() {
  const getTavernRegexes = resolveHostGlobal("getTavernRegexes");
  const updateTavernRegexesWith = resolveHostGlobal("updateTavernRegexesWith");
  if (!getTavernRegexes || !updateTavernRegexesWith) return null;
  return {
    getTavernRegexes: getTavernRegexes,
    updateTavernRegexesWith: updateTavernRegexesWith,
  };
}

function resolveGlobalVarsApi() {
  const getVariables = resolveHostGlobal("getVariables");
  const updateVariablesWith = resolveHostGlobal("updateVariablesWith");
  if (!getVariables || !updateVariablesWith) return null;
  const insertOrAssignVariables = resolveHostGlobal("insertOrAssignVariables");
  return {
    getVariables: getVariables,
    updateVariablesWith: updateVariablesWith,
    insertOrAssignVariables: typeof insertOrAssignVariables === "function" ? insertOrAssignVariables : null,
  };
}

function resolveChatVarsApi() {
  return resolveGlobalVarsApi();
}

async function patchChatVariables(chatVarsApi, patchFn) {
  await Promise.resolve(chatVarsApi.updateVariablesWith(function (vars) {
    const next = (vars && typeof vars === "object" && !Array.isArray(vars)) ? vars : {};
    patchFn(next);
    return next;
  }, { type: "chat" }));
}

async function patchChatVariablesObject(chatVarsApi, patchObj) {
  if (typeof chatVarsApi.insertOrAssignVariables === "function") {
    await Promise.resolve(chatVarsApi.insertOrAssignVariables(patchObj, { type: "chat" }));
    return;
  }
  await patchChatVariables(chatVarsApi, function (vars) {
    Object.assign(vars, patchObj);
  });
}

function readChatNotesStoreSafe() {
  const chatVarsApi = resolveChatVarsApi();
  if (!chatVarsApi) {
    return {
      ok: false,
      sessionOpen: false,
      chatId: null,
      error: "未检测到会话变量接口，请确认已启用酒馆助手",
      store: createEmptyNotesStore(),
    };
  }
  const chatState = resolveActiveChatId();
  if (chatState.known && !chatState.chatId) {
    return {
      ok: true,
      sessionOpen: false,
      chatId: null,
      error: "",
      store: createEmptyNotesStore(),
    };
  }
  try {
    const vars = chatVarsApi.getVariables({ type: "chat" });
    const raw = (vars && typeof vars === "object" && !Array.isArray(vars)) ? vars[NOTES_STORE_VAR] : null;
    return {
      ok: true,
      sessionOpen: true,
      chatId: chatState.chatId,
      error: "",
      store: normalizeNotesStore(raw),
    };
  } catch (err) {
    return {
      ok: false,
      sessionOpen: chatState.known,
      chatId: chatState.chatId,
      error: "读取笔记失败：" + (err && err.message ? err.message : String(err)),
      store: createEmptyNotesStore(),
    };
  }
}

async function writeChatNotesStoreAndPrompt(nextStore, notesEnabled) {
  const chatVarsApi = resolveChatVarsApi();
  if (!chatVarsApi) throw new Error("未检测到会话变量接口，请确认已启用酒馆助手");
  const cleanStore = normalizeNotesStore(nextStore);
  const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore).text : "";
  const patchObj = {};
  patchObj[NOTES_STORE_VAR] = cleanStore;
  patchObj[NOTES_PROMPT_VAR] = promptText;
  await patchChatVariablesObject(chatVarsApi, patchObj);
  return { store: cleanStore, promptText: promptText };
}

async function syncChatNotesPromptVar(store, notesEnabled) {
  const chatVarsApi = resolveChatVarsApi();
  if (!chatVarsApi) return "";
  const cleanStore = normalizeNotesStore(store);
  const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore).text : "";
  const patchObj = {};
  patchObj[NOTES_PROMPT_VAR] = promptText;
  await patchChatVariablesObject(chatVarsApi, patchObj);
  return promptText;
}

function resolveGenerateRawApi() {
  const generateRaw = resolveHostGlobal("generateRaw");
  return typeof generateRaw === "function" ? generateRaw : null;
}

function resolveScriptButtonsApi() {
  const getButtonEvent = resolveHostGlobal("getButtonEvent");
  const appendInexistentScriptButtons = resolveHostGlobal("appendInexistentScriptButtons");
  const eventOn = resolveHostGlobal("eventOn");
  return {
    getButtonEvent: typeof getButtonEvent === "function" ? getButtonEvent : null,
    appendInexistentScriptButtons: typeof appendInexistentScriptButtons === "function" ? appendInexistentScriptButtons : null,
    eventOn: typeof eventOn === "function" ? eventOn : null,
  };
}

function resolveActiveChatId() {
  const st = resolveHostGlobal("SillyTavern");
  if (st && typeof st.getContext === "function") {
    try {
      const stCtx = st.getContext();
      if (stCtx && typeof stCtx === "object" && ("chatId" in stCtx)) {
        const val = stCtx.chatId;
        const trimmed = typeof val === "string" ? val.trim() : (val === null || val === undefined ? "" : String(val).trim());
        return { known: true, chatId: trimmed || null };
      }
    } catch (e) {}
  }
  return { known: false, chatId: null };
}

function resolveBuiltinCopyText() {
  try {
    const b = resolveHostGlobal("builtin");
    return (b && typeof b.copyText === "function") ? b.copyText : null;
  } catch (e) {
    return null;
  }
}

function readHostVersions() {
  let stVersion = "";
  let thVersion = "";
  try {
    const fn = resolveHostGlobal("getTavernVersion");
    if (typeof fn === "function") {
      const v = fn();
      if (v !== null && v !== undefined) stVersion = String(v).trim();
    }
  } catch (e) {}
  try {
    const fn = resolveHostGlobal("getTavernHelperVersion");
    if (typeof fn === "function") {
      const v = fn();
      if (v !== null && v !== undefined) thVersion = String(v).trim();
    }
  } catch (e) {}
  return { stVersion: stVersion, thVersion: thVersion };
}

function readPresetRegexPermissionState(loadedPresetName) {
  const presetName = String(loadedPresetName || "").trim();
  let charRegexEnabled = null;
  try {
    const charFn = resolveHostGlobal("isCharacterTavernRegexesEnabled");
    if (typeof charFn === "function") charRegexEnabled = Boolean(charFn());
  } catch (e) {}
  if (!presetName) {
    return { known: false, presetName: "", allowed: true, charRegexEnabled: charRegexEnabled };
  }
  try {
    const st = resolveHostGlobal("SillyTavern");
    const stCtx = (st && typeof st.getContext === "function") ? st.getContext() : null;
    const allowedMap = stCtx && stCtx.extensionSettings && stCtx.extensionSettings.preset_allowed_regex;
    const openaiAllowed = allowedMap && allowedMap.openai;
    if (Array.isArray(openaiAllowed)) {
      return {
        known: true,
        presetName: presetName,
        allowed: openaiAllowed.indexOf(presetName) !== -1,
        charRegexEnabled: charRegexEnabled,
      };
    }
  } catch (e) {}
  return { known: false, presetName: presetName, allowed: true, charRegexEnabled: charRegexEnabled };
}

function resolveFormatRegexStringApi() {
  const fn = resolveHostGlobal("formatAsTavernRegexedString");
  return typeof fn === "function" ? fn : null;
}

function resolvePresetImportApi() {
  const importRawPreset = resolveHostGlobal("importRawPreset");
  const loadPreset = resolveHostGlobal("loadPreset");
  return {
    importRawPreset: typeof importRawPreset === "function" ? importRawPreset : null,
    loadPreset: typeof loadPreset === "function" ? loadPreset : null,
  };
}

function resolveVolumeGenHelpers() {
  const getProxyPresetNames = resolveHostGlobal("getProxyPresetNames");
  const getModelList = resolveHostGlobal("getModelList");
  const stopGenerationById = resolveHostGlobal("stopGenerationById");
  return {
    getProxyPresetNames: typeof getProxyPresetNames === "function" ? getProxyPresetNames : null,
    getModelList: typeof getModelList === "function" ? getModelList : null,
    stopGenerationById: typeof stopGenerationById === "function" ? stopGenerationById : null,
  };
}

function resolveChatMessagesApi() {
  const getChatMessages = resolveHostGlobal("getChatMessages");
  const setChatMessages = resolveHostGlobal("setChatMessages");
  if (!getChatMessages || !setChatMessages) return null;
  const createChatMessages = resolveHostGlobal("createChatMessages");
  const deleteChatMessages = resolveHostGlobal("deleteChatMessages");
  return {
    getLastMessageId: resolveHostGlobal("getLastMessageId"),
    getChatMessages: getChatMessages,
    setChatMessages: setChatMessages,
    createChatMessages: typeof createChatMessages === "function" ? createChatMessages : null,
    deleteChatMessages: typeof deleteChatMessages === "function" ? deleteChatMessages : null,
  };
}

function resolveHostEventsApi() {
  const eventOn = resolveHostGlobal("eventOn");
  const tavernEvents = resolveHostGlobal("tavern_events");
  if (typeof eventOn !== "function" || !tavernEvents || typeof tavernEvents !== "object") {
    return null;
  }
  const eventEmit = resolveHostGlobal("eventEmit");
  const eventRemoveListener = resolveHostGlobal("eventRemoveListener");
  const eventClearAll = resolveHostGlobal("eventClearAll");
  const iframeEvents = resolveHostGlobal("iframe_events");
  return {
    eventOn: eventOn,
    eventEmit: typeof eventEmit === "function" ? eventEmit : null,
    eventRemoveListener: typeof eventRemoveListener === "function" ? eventRemoveListener : null,
    eventClearAll: typeof eventClearAll === "function" ? eventClearAll : null,
    tavernEvents: tavernEvents,
    iframeEvents: (iframeEvents && typeof iframeEvents === "object") ? iframeEvents : null,
  };
}

function isHostGenerating() {
  try {
    const b = resolveHostGlobal("builtin");
    return Boolean(b && typeof b.duringGenerating === "function" && b.duringGenerating());
  } catch (e) {
    return false;
  }
}

function readLatestAssistantMessage(chatApi, targetIdHint) {
  if (!chatApi || typeof chatApi.getChatMessages !== "function") return null;
  try {
    let targetId = (typeof targetIdHint === "number" && isFinite(targetIdHint) && targetIdHint >= 0)
      ? Math.floor(targetIdHint)
      : null;
    if (targetId === null && typeof chatApi.getLastMessageId === "function") {
      const lastId = chatApi.getLastMessageId();
      if (typeof lastId === "number" && isFinite(lastId) && lastId >= 0) {
        targetId = Math.floor(lastId);
      }
    }
    if (targetId === null) return null;
    const list = chatApi.getChatMessages(targetId + "-" + targetId);
    const msg = Array.isArray(list) ? list[0] : null;
    if (!msg || typeof msg !== "object") return null;
    const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
    if (isUser) return null;
    const msgId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : targetId;
    const rawText = msg.message !== undefined ? msg.message : "";
    return {
      messageId: msgId,
      text: typeof rawText === "string" ? rawText : String(rawText || ""),
    };
  } catch (e) {
    return null;
  }
}

function createDefaultPanelState() {
  return {
    open: false,
    activeTab: "preset",
    xRatio: 0.92,
    yRatio: 0.24,
    schemeSide: "right",
    schemeYRatio: 0.88,
    collapsedSections: createDefaultCollapsedSections(),
  };
}

function normalizePanelStateSlice(raw) {
  const parsed = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const tab = parsed.activeTab;
  const collapsed = (parsed.collapsedSections && typeof parsed.collapsedSections === "object" && !Array.isArray(parsed.collapsedSections))
    ? Object.assign({}, parsed.collapsedSections)
    : createDefaultCollapsedSections();
  return {
    open: Boolean(parsed.open),
    activeTab: (tab === "params" || tab === "regex" || tab === "memory" || tab === "assistant") ? tab : "preset",
    xRatio: typeof parsed.xRatio === "number" ? clampNumber(parsed.xRatio, 0, 1) : 0.92,
    yRatio: typeof parsed.yRatio === "number" ? clampNumber(parsed.yRatio, 0, 1) : 0.24,
    schemeSide: parsed.schemeSide === "left" ? "left" : "right",
    schemeYRatio: typeof parsed.schemeYRatio === "number" ? clampNumber(parsed.schemeYRatio, 0, 1) : 0.88,
    collapsedSections: collapsed,
  };
}

function normalizeMemoryPrefsSlice(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    autoVolumeEnabled: typeof src.autoVolumeEnabled === "boolean" ? src.autoVolumeEnabled : DEFAULT_AUTO_VOLUME_ENABLED,
    volumeBatchSize: normalizeVolumeBatchSize(src.volumeBatchSize),
    summaryApi: normalizeVolumeApiConfig(src.summaryApi),
    summaryContext: normalizeVolumeContextConfig(src.summaryContext),
    summaryPrompt: normalizeVolumeSummaryPrompt(src.summaryPrompt),
  };
}

function normalizePrefsObject(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const panelAccent = normalizeHex(src.panelAccent) || DEFAULT_PANEL_ACCENT;
  const cardCfg = normalizeCardThemeConfig(src.cardTheme);
  const resolvedTokens = (src.cardTheme && src.cardTheme.resolvedTokens && typeof src.cardTheme.resolvedTokens === "object")
    ? Object.assign({}, src.cardTheme.resolvedTokens)
    : null;
  const cardTheme = resolvedTokens ? Object.assign({}, cardCfg, { resolvedTokens: resolvedTokens }) : cardCfg;
  return {
    schemaVersion: PREFS_SCHEMA_VERSION,
    panel: normalizePanelStateSlice(src.panel),
    panelAccent: panelAccent,
    cardTheme: cardTheme,
    autoUpdate: typeof src.autoUpdate === "boolean" ? src.autoUpdate : true,
    pillEdgeTuck: typeof src.pillEdgeTuck === "boolean" ? src.pillEdgeTuck : false,
    lastSeenVersion: typeof src.lastSeenVersion === "string" ? src.lastSeenVersion.trim() : "",
    memory: normalizeMemoryPrefsSlice(src.memory),
  };
}

function clonePrefs(p) {
  return {
    schemaVersion: p.schemaVersion,
    panel: Object.assign({}, p.panel, { collapsedSections: Object.assign({}, p.panel.collapsedSections) }),
    panelAccent: p.panelAccent,
    cardTheme: p.cardTheme.resolvedTokens
      ? Object.assign({}, p.cardTheme, { resolvedTokens: Object.assign({}, p.cardTheme.resolvedTokens) })
      : Object.assign({}, p.cardTheme),
    autoUpdate: p.autoUpdate,
    pillEdgeTuck: p.pillEdgeTuck,
    lastSeenVersion: p.lastSeenVersion,
    memory: Object.assign({}, p.memory, {
      summaryApi: Object.assign({}, p.memory.summaryApi),
      summaryContext: Object.assign({}, p.memory.summaryContext),
      summaryPrompt: p.memory.summaryPrompt || "",
    }),
  };
}

function loadAssistantPrefs() {
  try {
    const raw = getHostWin().localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      if (raw === cachedPrefsRaw && cachedPrefsObj) {
        return clonePrefs(cachedPrefsObj);
      }
      const parsed = JSON.parse(raw);
      const norm = (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.schemaVersion === PREFS_SCHEMA_VERSION)
        ? normalizePrefsObject(parsed)
        : normalizePrefsObject({});
      cachedPrefsRaw = raw;
      cachedPrefsObj = norm;
      return clonePrefs(norm);
    }
  } catch (e) {}
  cachedPrefsRaw = null;
  cachedPrefsObj = null;
  return normalizePrefsObject({});
}

function saveAssistantPrefs(prefs) {
  const norm = normalizePrefsObject(prefs);
  const serialized = JSON.stringify(norm);
  try {
    getHostWin().localStorage.setItem(PREFS_STORAGE_KEY, serialized);
    cachedPrefsRaw = serialized;
    cachedPrefsObj = norm;
  } catch (e) {}
}

function resetAssistantPrefs(keepOpenTab) {
  const prevPrefs = loadAssistantPrefs();
  const preservedSummaryApi = prevPrefs && prevPrefs.memory && prevPrefs.memory.summaryApi
    ? Object.assign({}, prevPrefs.memory.summaryApi)
    : undefined;
  const keep = keepOpenTab && typeof keepOpenTab === "object" ? keepOpenTab : {};
  const basePanel = createDefaultPanelState();
  if ("open" in keep) basePanel.open = Boolean(keep.open);
  if (keep.activeTab) basePanel.activeTab = normalizePanelStateSlice({ activeTab: keep.activeTab }).activeTab;
  const resolved = resolveCardThemeTokens(DEFAULT_CARD_THEME_CONFIG, DEFAULT_PANEL_ACCENT);
  const nextPrefs = {
    panel: basePanel,
    panelAccent: DEFAULT_PANEL_ACCENT,
    cardTheme: Object.assign({}, resolved.config, { resolvedTokens: resolved.tokens }),
    autoUpdate: true,
    pillEdgeTuck: false,
    lastSeenVersion: (typeof PRESET_VERSION === "string" && !/^__/.test(PRESET_VERSION)) ? PRESET_VERSION : "",
    memory: normalizeMemoryPrefsSlice(preservedSummaryApi ? { summaryApi: preservedSummaryApi } : {}),
  };
  saveAssistantPrefs(nextPrefs);
  try {
    getHostWin().localStorage.removeItem(OPTIONS_MODE_STORAGE_KEY);
  } catch (e) {}
  return nextPrefs;
}

function loadPanelState() {
  return loadAssistantPrefs().panel;
}

function savePanelState(state) {
  const prefs = loadAssistantPrefs();
  prefs.panel = state;
  saveAssistantPrefs(prefs);
}

function loadPanelAccent() {
  return loadAssistantPrefs().panelAccent || DEFAULT_PANEL_ACCENT;
}

function savePanelAccent(hex) {
  const prefs = loadAssistantPrefs();
  const clean = normalizeHex(hex) || DEFAULT_PANEL_ACCENT;
  prefs.panelAccent = clean;
  saveAssistantPrefs(prefs);
  return clean;
}

function loadCardTheme() {
  const ct = loadAssistantPrefs().cardTheme;
  return {
    bgHex: ct.bgHex,
    syncAccent: ct.syncAccent,
    customAccentHex: ct.customAccentHex,
  };
}

function saveCardTheme(cfg, resolvedTokens) {
  const prefs = loadAssistantPrefs();
  const norm = normalizeCardThemeConfig(cfg);
  prefs.cardTheme = resolvedTokens && typeof resolvedTokens === "object"
    ? Object.assign({}, norm, { resolvedTokens: resolvedTokens })
    : norm;
  saveAssistantPrefs(prefs);
}

function loadAutoUpdatePref() {
  return Boolean(loadAssistantPrefs().autoUpdate);
}

function saveAutoUpdatePref(enabled) {
  const prefs = loadAssistantPrefs();
  prefs.autoUpdate = Boolean(enabled);
  saveAssistantPrefs(prefs);
}

function loadPillEdgeTuckPref() {
  return Boolean(loadAssistantPrefs().pillEdgeTuck);
}

function savePillEdgeTuckPref(enabled) {
  const prefs = loadAssistantPrefs();
  prefs.pillEdgeTuck = Boolean(enabled);
  saveAssistantPrefs(prefs);
}

function loadLastSeenVersion() {
  return String(loadAssistantPrefs().lastSeenVersion || "").trim();
}

function saveLastSeenVersion(ver) {
  const prefs = loadAssistantPrefs();
  prefs.lastSeenVersion = String(ver || "").trim();
  saveAssistantPrefs(prefs);
}

function loadMemoryPrefs() {
  return loadAssistantPrefs().memory;
}

function flattenWiEntryList(raw) {
  if (typeof raw === "string") {
    const s = raw.trim();
    return s ? [s] : [];
  }
  if (!Array.isArray(raw)) return [];
  const out = [];
  raw.forEach(function (entry) {
    if (typeof entry === "string") {
      const s = entry.trim();
      if (s) out.push(s);
    } else if (entry && typeof entry === "object") {
      if (Array.isArray(entry.entries)) {
        const joined = entry.entries.map(function (x) { return String(x || "").trim(); }).filter(Boolean).join("\n");
        if (joined) out.push(joined);
      } else if (typeof entry.content === "string" && entry.content.trim()) {
        out.push(entry.content.trim());
      }
    }
  });
  return out;
}

async function collectVolumeHostContext(sourceMessages, contextConfig) {
  const st = resolveHostGlobal("SillyTavern");
  const stCtx = (st && typeof st.getContext === "function") ? st.getContext() : null;
  if (!stCtx || typeof stCtx !== "object") {
    throw new Error("未检测到 SillyTavern.getContext() 接口，无法采集总结上下文");
  }
  const ctxCfg = normalizeVolumeContextConfig(contextConfig);
  const out = {
    charDescription: "",
    charPersonality: "",
    scenario: "",
    persona: "",
    examples: "",
    worldInfoBefore: "",
    worldInfoAfter: "",
    worldInfoDepth: [],
    worldInfoAnBefore: [],
    worldInfoAnAfter: [],
    authorNote: "",
  };

  let rawFields = null;
  if ((ctxCfg.charInfo || ctxCfg.persona || ctxCfg.examples || ctxCfg.worldInfo) && typeof stCtx.getCharacterCardFields === "function") {
    try {
      rawFields = stCtx.getCharacterCardFields() || {};
    } catch (e) {
      rawFields = {};
    }
  }
  const safeFields = rawFields || {};
  if (ctxCfg.charInfo) {
    out.charDescription = String(safeFields.description || "").trim();
    out.charPersonality = String(safeFields.personality || "").trim();
    out.scenario = String(safeFields.scenario || "").trim();
  }
  if (ctxCfg.persona) {
    out.persona = String(safeFields.persona || "").trim();
  }
  if (ctxCfg.examples) {
    out.examples = String(safeFields.mesExamples || "").trim();
  }
  if (ctxCfg.authorNote) {
    const rawAn = (stCtx.chatMetadata && typeof stCtx.chatMetadata.note_prompt === "string")
      ? stCtx.chatMetadata.note_prompt
      : "";
    const expandedAn = (rawAn && typeof stCtx.substituteParams === "function")
      ? stCtx.substituteParams(rawAn)
      : rawAn;
    out.authorNote = String(expandedAn || "").trim();
  }
  if (ctxCfg.worldInfo && typeof stCtx.getWorldInfoPrompt === "function") {
    const fullTranscript = (Array.isArray(sourceMessages) ? sourceMessages : [])
      .filter(function (m) { return m && String(m.text || "").trim(); })
      .map(function (m) {
        return "[" + (m.roleLabel || (m.isUser ? "用户" : "故事叙述")) + "]: " + String(m.text || "").trim();
      })
      .join("\n\n");
    const chatForWI = fullTranscript ? [fullTranscript] : [];
    const rawMaxCtx = Number(stCtx.maxContext || (stCtx.chatCompletionSettings && stCtx.chatCompletionSettings.openai_max_context) || 0);
    const maxContext = (isFinite(rawMaxCtx) && rawMaxCtx > 0) ? Math.floor(rawMaxCtx) : 32768;
    const globalScanData = {
      personaDescription: ctxCfg.persona ? out.persona : "",
      characterDescription: ctxCfg.charInfo ? out.charDescription : "",
      characterPersonality: ctxCfg.charInfo ? out.charPersonality : "",
      characterDepthPrompt: "",
      scenario: ctxCfg.charInfo ? out.scenario : "",
      creatorNotes: "",
    };
    const wiRes = await Promise.resolve(stCtx.getWorldInfoPrompt(chatForWI, maxContext, true, globalScanData));
    if (wiRes && typeof wiRes === "object") {
      out.worldInfoBefore = String(wiRes.worldInfoBefore || "").trim();
      out.worldInfoAfter = String(wiRes.worldInfoAfter || "").trim();
      out.worldInfoDepth = flattenWiEntryList(wiRes.worldInfoDepth);
      out.worldInfoAnBefore = flattenWiEntryList(wiRes.anBefore);
      out.worldInfoAnAfter = flattenWiEntryList(wiRes.anAfter);
    }
  }
  return out;
}

function saveMemoryPrefs(patch) {
  const prefs = loadAssistantPrefs();
  prefs.memory = normalizeMemoryPrefsSlice(Object.assign({}, prefs.memory, patch && typeof patch === "object" ? patch : {}));
  saveAssistantPrefs(prefs);
  return prefs.memory;
}

function injectStyleElement(hd, elId, cssText) {
  const old = hd.getElementById(elId);
  if (old) old.remove();
  const style = hd.createElement("style");
  style.id = elId;
  style.textContent = cssText;
  (hd.head || hd.documentElement).appendChild(style);
}

function ensureStyles(hd) {
  injectStyleElement(hd, STYLE_EL_ID, PANEL_CSS_TEXT);
}

function ensureCardStyles(hd) {
  injectStyleElement(hd, CARD_STYLE_EL_ID, CARD_CSS_TEXT);
}

export { collectVolumeHostContext, ensureCardStyles, ensureStyles, getHostDoc, getHostWin, isHostGenerating, loadAutoUpdatePref, loadCardTheme, loadLastSeenVersion, loadMemoryPrefs, loadPanelAccent, loadPanelState, loadPillEdgeTuckPref, readChatNotesStoreSafe, readHostVersions, readLatestAssistantMessage, readPresetRegexPermissionState, resetAssistantPrefs, resolveActiveChatId, resolveBuiltinCopyText, resolveChatMessagesApi, resolveFormatRegexStringApi, resolveGenerateRawApi, resolveGlobalVarsApi, resolveHostEventsApi, resolvePresetApi, resolvePresetImportApi, resolveRegexApi, resolveScriptButtonsApi, resolveVolumeGenHelpers, saveAutoUpdatePref, saveCardTheme, saveLastSeenVersion, saveMemoryPrefs, savePanelAccent, savePanelState, savePillEdgeTuckPref, syncChatNotesPromptVar, writeChatNotesStoreAndPrompt };
