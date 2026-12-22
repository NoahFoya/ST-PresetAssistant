import { CARD_STYLE_EL_ID, DEFAULT_AUTO_VOLUME_ENABLED, DEFAULT_CARD_THEME_CONFIG, DEFAULT_PANEL_ACCENT, NOTES_PROMPT_VAR, NOTES_STORE_VAR, PREFS_SCHEMA_VERSION, PREFS_STORAGE_KEY, PRESET_VERSION, STYLE_EL_ID } from "../core/constants.js";
import { createEmptyNotesStore, normalizeNotesStore, normalizeVolumeBatchSize, renderNotesModuleBlock } from "../core/memory/index.js";
import { clampNumber } from "../core/params.js";
import { createDefaultCollapsedSections } from "../core/prompts_tasks.js";
import { normalizeCardThemeConfig, normalizeHex, resolveCardThemeTokens } from "../core/theme.js";

// Host window/document resolution, TavernHelper API adapters, localStorage persistence, and style injection.
const PANEL_CSS_TEXT = "__PANEL_CSS__";
const CARD_CSS_TEXT = "__CARD_CSS__";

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

function resolvePresetApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getPreset = window.getPreset || (th && th.getPreset) || (hw && hw.getPreset) || null;
  const updatePresetWith = window.updatePresetWith || (th && th.updatePresetWith) || (hw && hw.updatePresetWith) || null;
  const replacePreset = window.replacePreset || (th && th.replacePreset) || (hw && hw.replacePreset) || null;
  const getLoadedPresetName = window.getLoadedPresetName || (th && th.getLoadedPresetName) || (hw && hw.getLoadedPresetName) || null;
  if (!getPreset || !updatePresetWith) return null;
  return {
    getPreset: getPreset,
    updatePresetWith: updatePresetWith,
    replacePreset: replacePreset,
    getLoadedPresetName: getLoadedPresetName,
  };
}

function resolveRegexApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getTavernRegexes = window.getTavernRegexes || (th && th.getTavernRegexes) || (hw && hw.getTavernRegexes) || null;
  const updateTavernRegexesWith = window.updateTavernRegexesWith || (th && th.updateTavernRegexesWith) || (hw && hw.updateTavernRegexesWith) || null;
  if (!getTavernRegexes || !updateTavernRegexesWith) return null;
  return {
    getTavernRegexes: getTavernRegexes,
    updateTavernRegexesWith: updateTavernRegexesWith,
  };
}

function resolveGlobalVarsApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getVariables = window.getVariables || (th && th.getVariables) || (hw && hw.getVariables) || null;
  const updateVariablesWith = window.updateVariablesWith || (th && th.updateVariablesWith) || (hw && hw.updateVariablesWith) || null;
  if (!getVariables || !updateVariablesWith) return null;
  return {
    getVariables: getVariables,
    updateVariablesWith: updateVariablesWith,
  };
}

function resolveChatVarsApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getVariables = window.getVariables || (th && th.getVariables) || (hw && hw.getVariables) || null;
  const updateVariablesWith = window.updateVariablesWith || (th && th.updateVariablesWith) || (hw && hw.updateVariablesWith) || null;
  const replaceVariables = window.replaceVariables || (th && th.replaceVariables) || (hw && hw.replaceVariables) || null;
  if (!getVariables || (!updateVariablesWith && !replaceVariables)) return null;
  return {
    getVariables: getVariables,
    updateVariablesWith: updateVariablesWith,
    replaceVariables: replaceVariables,
  };
}

async function patchChatVariables(chatVarsApi, patchFn) {
  if (typeof chatVarsApi.updateVariablesWith === "function") {
    await Promise.resolve(chatVarsApi.updateVariablesWith(function (vars) {
      const next = (vars && typeof vars === "object" && !Array.isArray(vars)) ? vars : {};
      patchFn(next);
      return next;
    }, { type: "chat" }));
    return;
  }
  const cur = chatVarsApi.getVariables({ type: "chat" });
  const copy = (cur && typeof cur === "object" && !Array.isArray(cur)) ? Object.assign({}, cur) : {};
  patchFn(copy);
  await Promise.resolve(chatVarsApi.replaceVariables(copy, { type: "chat" }));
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
      error: "读取创作便笺失败：" + (err && err.message ? err.message : String(err)),
      store: createEmptyNotesStore(),
    };
  }
}

async function writeChatNotesStoreAndPrompt(nextStore, notesEnabled) {
  const chatVarsApi = resolveChatVarsApi();
  if (!chatVarsApi) throw new Error("未检测到会话变量接口，请确认已启用酒馆助手");
  const cleanStore = normalizeNotesStore(nextStore);
  const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore.active).text : "";
  await patchChatVariables(chatVarsApi, function (vars) {
    vars[NOTES_STORE_VAR] = cleanStore;
    vars[NOTES_PROMPT_VAR] = promptText;
  });
  return { store: cleanStore, promptText: promptText };
}

async function syncChatNotesPromptVar(store, notesEnabled) {
  const chatVarsApi = resolveChatVarsApi();
  if (!chatVarsApi) return "";
  const cleanStore = normalizeNotesStore(store);
  const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore.active).text : "";
  await patchChatVariables(chatVarsApi, function (vars) {
    vars[NOTES_PROMPT_VAR] = promptText;
  });
  return promptText;
}

function resolveGenerateRawApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const generateRaw = window.generateRaw || (th && th.generateRaw) || (hw && hw.generateRaw) || null;
  return typeof generateRaw === "function" ? generateRaw : null;
}

function resolveScriptButtonsApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getButtonEvent = window.getButtonEvent || (th && th.getButtonEvent) || (hw && hw.getButtonEvent) || null;
  const appendInexistentScriptButtons = window.appendInexistentScriptButtons || (th && th.appendInexistentScriptButtons) || (hw && hw.appendInexistentScriptButtons) || null;
  const eventOn = window.eventOn || (th && th.eventOn) || (hw && hw.eventOn) || null;
  return {
    getButtonEvent: typeof getButtonEvent === "function" ? getButtonEvent : null,
    appendInexistentScriptButtons: typeof appendInexistentScriptButtons === "function" ? appendInexistentScriptButtons : null,
    eventOn: typeof eventOn === "function" ? eventOn : null,
  };
}

function resolveActiveChatId() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getCurrentChatId = window.getCurrentChatId || (th && th.getCurrentChatId) || (hw && hw.getCurrentChatId) || null;
  if (typeof getCurrentChatId === "function") {
    try {
      const val = getCurrentChatId();
      const trimmed = typeof val === "string" ? val.trim() : (val === null || val === undefined ? "" : String(val).trim());
      return { known: true, chatId: trimmed || null };
    } catch (e) {}
  }
  const st = window.SillyTavern || (hw && hw.SillyTavern) || null;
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

function resolveChatMessagesApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getLastMessageId = window.getLastMessageId || (th && th.getLastMessageId) || (hw && hw.getLastMessageId) || null;
  const getChatMessages = window.getChatMessages || (th && th.getChatMessages) || (hw && hw.getChatMessages) || null;
  const setChatMessages = window.setChatMessages || (th && th.setChatMessages) || (hw && hw.setChatMessages) || null;
  const createChatMessages = window.createChatMessages || (th && th.createChatMessages) || (hw && hw.createChatMessages) || null;
  const deleteChatMessages = window.deleteChatMessages || (th && th.deleteChatMessages) || (hw && hw.deleteChatMessages) || null;
  if (!getChatMessages || !setChatMessages) return null;
  return {
    getLastMessageId: getLastMessageId,
    getChatMessages: getChatMessages,
    setChatMessages: setChatMessages,
    createChatMessages: typeof createChatMessages === "function" ? createChatMessages : null,
    deleteChatMessages: typeof deleteChatMessages === "function" ? deleteChatMessages : null,
  };
}

function resolveHostEventsApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const eventOn = window.eventOn || (th && th.eventOn) || (hw && hw.eventOn) || null;
  const tavernEvents = window.tavern_events || (th && th.tavern_events) || (hw && hw.tavern_events) || null;
  if (typeof eventOn !== "function" || !tavernEvents || typeof tavernEvents !== "object") {
    return null;
  }
  return {
    eventOn: eventOn,
    tavernEvents: tavernEvents,
  };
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
    const rawText = msg.message !== undefined ? msg.message : (msg.mes !== undefined ? msg.mes : "");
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

function loadAssistantPrefs() {
  try {
    const raw = getHostWin().localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.schemaVersion === PREFS_SCHEMA_VERSION) {
        return normalizePrefsObject(parsed);
      }
      return normalizePrefsObject({});
    }
  } catch (e) {}
  return normalizePrefsObject({});
}

function saveAssistantPrefs(prefs) {
  try {
    getHostWin().localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(normalizePrefsObject(prefs)));
  } catch (e) {}
}

function resetAssistantPrefs(keepOpenTab) {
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
    memory: normalizeMemoryPrefsSlice({}),
  };
  saveAssistantPrefs(nextPrefs);
  return nextPrefs;
}

function loadPanelState() {
  return loadAssistantPrefs().panel;
}

function savePanelState(state) {
  const prefs = loadAssistantPrefs();
  prefs.panel = normalizePanelStateSlice(state);
  saveAssistantPrefs(prefs);
}

function loadPanelAccent() {
  return loadAssistantPrefs().panelAccent || DEFAULT_PANEL_ACCENT;
}

function savePanelAccent(hex) {
  const prefs = loadAssistantPrefs();
  prefs.panelAccent = normalizeHex(hex) || DEFAULT_PANEL_ACCENT;
  saveAssistantPrefs(prefs);
  return prefs.panelAccent;
}

function loadCardTheme() {
  return normalizeCardThemeConfig(loadAssistantPrefs().cardTheme);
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
  return normalizeMemoryPrefsSlice(loadAssistantPrefs().memory);
}

function saveMemoryPrefs(patch) {
  const prefs = loadAssistantPrefs();
  const nextMem = Object.assign({}, normalizeMemoryPrefsSlice(prefs.memory), patch && typeof patch === "object" ? patch : {});
  prefs.memory = normalizeMemoryPrefsSlice(nextMem);
  saveAssistantPrefs(prefs);
  return prefs.memory;
}

function ensureStyles(hd) {
  const old = hd.getElementById(STYLE_EL_ID);
  if (old) old.remove();
  const style = hd.createElement("style");
  style.id = STYLE_EL_ID;
  style.textContent = PANEL_CSS_TEXT;
  (hd.head || hd.documentElement).appendChild(style);
}

function ensureCardStyles(hd) {
  const old = hd.getElementById(CARD_STYLE_EL_ID);
  if (old) old.remove();
  const style = hd.createElement("style");
  style.id = CARD_STYLE_EL_ID;
  style.textContent = CARD_CSS_TEXT;
  (hd.head || hd.documentElement).appendChild(style);
}

export { ensureCardStyles, ensureStyles, getHostDoc, getHostWin, loadAutoUpdatePref, loadCardTheme, loadLastSeenVersion, loadMemoryPrefs, loadPanelAccent, loadPanelState, loadPillEdgeTuckPref, readChatNotesStoreSafe, readLatestAssistantMessage, resetAssistantPrefs, resolveActiveChatId, resolveChatMessagesApi, resolveGenerateRawApi, resolveGlobalVarsApi, resolveHostEventsApi, resolvePresetApi, resolveRegexApi, resolveScriptButtonsApi, saveAutoUpdatePref, saveCardTheme, saveLastSeenVersion, saveMemoryPrefs, savePanelAccent, savePanelState, savePillEdgeTuckPref, syncChatNotesPromptVar, writeChatNotesStoreAndPrompt };
