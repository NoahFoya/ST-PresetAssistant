// Host window/document resolution, TavernHelper API adapters, localStorage persistence, and style injection.
const PANEL_CSS_TEXT = /*__PANEL_CSS__*/ "";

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

function resolveChatMessagesApi() {
  const hw = getHostWin();
  const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
  const getLastMessageId = window.getLastMessageId || (th && th.getLastMessageId) || (hw && hw.getLastMessageId) || null;
  const getChatMessages = window.getChatMessages || (th && th.getChatMessages) || (hw && hw.getChatMessages) || null;
  const setChatMessages = window.setChatMessages || (th && th.setChatMessages) || (hw && hw.setChatMessages) || null;
  if (!getChatMessages || !setChatMessages) return null;
  return {
    getLastMessageId: getLastMessageId,
    getChatMessages: getChatMessages,
    setChatMessages: setChatMessages,
  };
}

function loadPanelState() {
  try {
    const raw = getHostWin().localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const tab = parsed.activeTab;
      const collapsed = parsed.collapsedSections && typeof parsed.collapsedSections === "object" && !Array.isArray(parsed.collapsedSections)
        ? parsed.collapsedSections
        : {};
      return {
        open: Boolean(parsed.open),
        activeTab: (tab === "params" || tab === "regex" || tab === "memory" || tab === "assistant") ? tab : "preset",
        xRatio: typeof parsed.xRatio === "number" ? clampNumber(parsed.xRatio, 0, 1) : 0.92,
        yRatio: typeof parsed.yRatio === "number" ? clampNumber(parsed.yRatio, 0, 1) : 0.24,
        collapsedSections: collapsed,
      };
    }
  } catch (e) {}
  return { open: false, activeTab: "preset", xRatio: 0.92, yRatio: 0.24, collapsedSections: {} };
}

function savePanelState(state) {
  try {
    getHostWin().localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

function loadLocalThemes() {
  try {
    const raw = getHostWin().localStorage.getItem(THEME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (e) {}
  return {};
}

function saveLocalThemes(themes) {
  try {
    getHostWin().localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(themes || {}));
  } catch (e) {}
}

function ensureStyles(hd) {
  const old = hd.getElementById(STYLE_EL_ID);
  if (old) old.remove();
  const style = hd.createElement("style");
  style.id = STYLE_EL_ID;
  style.textContent = PANEL_CSS_TEXT;
  (hd.head || hd.documentElement).appendChild(style);
}
