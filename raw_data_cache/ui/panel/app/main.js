import { createPanelStore } from "./store.js";
import { createBackgroundQueues } from "./queues.js";
import { enhanceSceneCards as runEnhanceSceneCards, enhanceNotesCards as runEnhanceNotesCards, enhanceMemoryCards as runEnhanceMemoryCards, enhanceFoldableCards as runEnhanceFoldableCards, syncFoldableCardsState as runSyncFoldableCardsState, enhanceOptionsCards as runEnhanceOptionsCards, syncOptionsModeState as runSyncOptionsModeState } from "./scene_enhancers.js";
import { createNotesOps } from "./notes_ops.js";
import { createVolumeOps } from "./volume_ops.js";
import { CARD_STYLE_EL_ID, CARD_TOKEN_NAMES, DEFAULT_CARD_FOLD_CONFIG, DEFAULT_CORE_TASK_ID, DEFAULT_CORE_TASK_SPEC, DEFAULT_PANEL_ACCENT, FACTORY_BASELINE, GITHUB_CHANGELOG_URL, GLOBAL_PROFILES_VAR, PANEL_TABS, PRESET_VERSION, PROFILES_SCHEMA_VERSION, RENDER_MODULE_IDS, ROOT_EL_ID, STYLE_EL_ID } from "../core/constants.js";
import { isNotesModuleEnabled, renderNotesModuleBlock } from "../core/memory/index.js";
import { CoreEngine, applyFactoryResetToPreset, applyParamProfile, clampNumber, computeDrawerPosition, computePillPosition, getDefaultParamProfiles, normalizePanelSize, posToRatio, readPresetSettings } from "../core/params.js";
import { FEATURE_PROFILE_OPS, PARAM_PROFILE_OPS, findMissingDefaultProfiles, getDefaultFeatureProfiles, getDefaultGlobalProfilesState, mergeMissingDefaultProfiles, normalizeGlobalProfilesState } from "../core/profiles.js";
import { applyFeatureProfile, captureFeatureSnapshot, getPromptId, resolveActiveCoreTask, switchCoreTask, syncCoreTaskRenderModules } from "../core/prompts_tasks.js";
import { normalizeRegexEntry, restoreFactoryRegexesInTavernList } from "../core/regex.js";
import { normalizeHex, parseRgbaColor, resolveCardThemeTokens, resolveHostPanelPalette } from "../core/theme.js";
import { checkRemoteUpdateOnce, downloadRemotePresetOnce, formatVerTag, resolveRemotePresetImportName, resolveVersionLabel } from "../core/updater.js";
import { ensureCardStyles, ensureStyles, getHostDoc, getHostWin, isHostGenerating, loadAutoUpdatePref, loadCardFoldPrefs, loadCardTheme, loadLastSeenVersion, loadOptionsModePref, loadPanelAccent, loadPanelState, loadPillEdgeTuckPref, readChatNotesStoreSafe, resetAssistantPrefs, resolveActiveChatId, resolveGlobalVarsApi, resolveHostEventsApi, resolvePresetApi, resolvePresetImportApi, resolveRegexApi, resolveScriptButtonsApi, saveAutoUpdatePref, saveCardFoldPrefs, saveCardTheme, saveLastSeenVersion, saveOptionsModePref, savePanelAccent, savePanelState, savePillEdgeTuckPref } from "../host/adapters.js";
import { createAssistantTab } from "../tabs/assistant.js";
import { createMemoryTab } from "../tabs/memory/index.js";
import { createParamsTab } from "../tabs/params.js";
import { createPresetTab } from "../tabs/preset.js";
import { createRegexTab } from "../tabs/regex.js";
import { createSchemeDrawer } from "../ui/scheme_drawer.js";
import { createUiShared } from "../ui/shared.js";

const CARD_FOLD_ROOT_KEYS = ["think", "notes", "summary", "recap", "options"];

// Panel main shell, mount lifecycle, shared context wiring, event listeners, and module/browser bootstrap.
function mountPanel() {
  const hw = getHostWin();
  const hd = getHostDoc();
  if (!hd || !hd.body) return null;

  if (hw && typeof hw.__ydPanelCleanup === "function") {
    try { hw.__ydPanelCleanup(); } catch (e) {}
  }
  const existing = hd.getElementById(ROOT_EL_ID);
  if (existing) existing.remove();
  ensureStyles(hd);
  ensureCardStyles(hd);
  syncCardFoldRootAttrs(hd, loadCardFoldPrefs());

  const state = loadPanelState();
  const rootEl = hd.createElement("div");
  rootEl.id = ROOT_EL_ID;
  if (state.open) rootEl.classList.add("is-open");

  const pill = hd.createElement("button");
  pill.type = "button";
  pill.className = "yd-pill";
  pill.title = "ST-PresetAssistant（点击展开，按住拖动）";
  pill.setAttribute("aria-label", "打开 ST-PresetAssistant 面板");

  const updateDot = hd.createElement("span");
  updateDot.className = "yd-pill-update-dot";

  const drawer = hd.createElement("div");
  drawer.className = "yd-drawer";

  const head = hd.createElement("div");
  head.className = "yd-head";
  const headTitle = hd.createElement("div");
  headTitle.className = "yd-head-title";
  const titleMain = hd.createElement("span");
  titleMain.textContent = "ST-PresetAssistant";
  const verBadge = hd.createElement("a");
  verBadge.className = "yd-ver-badge";
  verBadge.href = GITHUB_CHANGELOG_URL;
  verBadge.target = "_blank";
  verBadge.rel = "noopener noreferrer";
  verBadge.textContent = "v" + PRESET_VERSION;
  verBadge.title = "点击前往 GitHub 查看更新日志";
  headTitle.appendChild(titleMain);
  headTitle.appendChild(verBadge);

  const headBtns = hd.createElement("div");
  headBtns.className = "yd-head-btns";
  const SAVE_PRESET_TITLE = "保存当前设置到酒馆预设";
  const SAVE_PRESET_DIRTY_TITLE = "有未保存改动，点击保存到酒馆预设";
  const saveBtn = hd.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "yd-icon-btn";
  saveBtn.textContent = "保存预设";
  saveBtn.title = SAVE_PRESET_TITLE;
  const closeBtn = hd.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "yd-icon-btn is-icon-only";
  closeBtn.title = "收起";
  closeBtn.setAttribute("aria-label", "收起面板");
  headBtns.appendChild(saveBtn);
  headBtns.appendChild(closeBtn);
  head.appendChild(headTitle);
  head.appendChild(headBtns);

  const tabsBar = hd.createElement("div");
  tabsBar.className = "yd-tabs";
  tabsBar.setAttribute("role", "tablist");
  const tabButtons = {};
  PANEL_TABS.forEach(function (tab) {
    const tbtn = hd.createElement("button");
    tbtn.type = "button";
    tbtn.className = "yd-tab" + (state.activeTab === tab.key ? " is-active" : "");
    tbtn.setAttribute("role", "tab");
    tbtn.setAttribute("data-yd-tab", tab.key);
    tbtn.setAttribute("aria-selected", String(state.activeTab === tab.key));
    tbtn.textContent = tab.label;
    tbtn.addEventListener("click", function () {
      if (state.activeTab === tab.key) return;
      if (tab.key !== "preset" && tab.key !== "params" && schemeDrawer) {
        schemeDrawer.close({ restoreFocus: false });
      }
      state.activeTab = tab.key;
      savePanelState(state);
      renderFromPreset({ preserveScroll: false, reposition: false });
    });
    tabButtons[tab.key] = tbtn;
    tabsBar.appendChild(tbtn);
  });

  const contentStage = hd.createElement("div");
  contentStage.className = "yd-content-stage";

  const body = hd.createElement("div");
  body.className = "yd-body";
  contentStage.appendChild(body);

  let fabClickHandler = null;
  const fabBtn = hd.createElement("button");
  fabBtn.type = "button";
  fabBtn.className = "yd-fab";
  fabBtn.style.display = "none";
  fabBtn.addEventListener("click", function () {
    if (typeof fabClickHandler === "function") fabClickHandler();
  });
  contentStage.appendChild(fabBtn);

  function setFloatingAddButton(cfg) {
    if (!cfg || typeof cfg !== "object") {
      fabClickHandler = null;
      fabBtn.style.display = "none";
      fabBtn.removeAttribute("data-yd-action");
      fabBtn.removeAttribute("aria-label");
      fabBtn.removeAttribute("aria-disabled");
      fabBtn.classList.remove("is-disabled");
      fabBtn.title = "";
      contentStage.classList.remove("has-fab");
      return;
    }
    fabClickHandler = typeof cfg.onClick === "function" ? cfg.onClick : null;
    if (cfg.action) fabBtn.setAttribute("data-yd-action", cfg.action);
    else fabBtn.removeAttribute("data-yd-action");
    const lbl = String(cfg.label || "新增");
    fabBtn.setAttribute("aria-label", lbl);
    fabBtn.title = lbl;
    const isDisabled = Boolean(cfg.disabled);
    fabBtn.disabled = false;
    fabBtn.classList.toggle("is-disabled", isDisabled);
    fabBtn.setAttribute("aria-disabled", String(isDisabled));
    fabBtn.style.display = "";
    contentStage.classList.add("has-fab");
  }

  const toast = hd.createElement("div");
  toast.className = "yd-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  const toastMsgEl = hd.createElement("span");
  toastMsgEl.className = "yd-toast-msg";
  const toastActionBtn = hd.createElement("button");
  toastActionBtn.type = "button";
  toastActionBtn.className = "yd-toast-action";
  toastActionBtn.setAttribute("data-yd-toast-action", "true");
  toastActionBtn.style.display = "none";
  toast.appendChild(toastMsgEl);
  toast.appendChild(toastActionBtn);

  const helpPopover = hd.createElement("div");
  helpPopover.className = "yd-help-popover";
  helpPopover.setAttribute("role", "tooltip");
  helpPopover.setAttribute("data-yd-help-popover", "true");

  drawer.appendChild(head);
  drawer.appendChild(tabsBar);
  drawer.appendChild(contentStage);
  drawer.appendChild(helpPopover);

  rootEl.appendChild(pill);
  rootEl.appendChild(drawer);
  rootEl.appendChild(toast);

  let lastPillMetrics = { w: 42, h: 42 };
  function getPillMetrics() {
    const rect = pill.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      lastPillMetrics = { w: rect.width, h: rect.height };
    }
    return lastPillMetrics;
  }

  function getViewportSize() {
    const vv = hw.visualViewport;
    const vw = (vv && vv.width) || hw.innerWidth || 1280;
    const vh = (vv && vv.height) || hw.innerHeight || 720;
    return { vw: vw, vh: vh };
  }

  function applyPanelSizeVars() {
    const norm = normalizePanelSize(state.width, state.height);
    state.width = norm.width;
    state.height = norm.height;
    rootEl.style.setProperty("--yd-drawer-w", norm.width + "px");
    rootEl.style.setProperty("--yd-drawer-h", norm.height + "px");
    return norm;
  }

  function applyRelativePosition() {
    const vp = getViewportSize();
    const vw = vp.vw;
    const vh = vp.vh;
    const pm = getPillMetrics();
    const pos = computePillPosition(state.xRatio, state.yRatio, vw, vh, pm.w, pm.h);
    rootEl.style.left = pos.left + "px";
    rootEl.style.top = pos.top + "px";
    if (state.open) {
      const isDesktop = vw >= 768;
      const prefSize = normalizePanelSize(state.width, state.height);
      const dw = Math.min(isDesktop ? prefSize.width : 360, vw - (isDesktop ? 24 : 16));
      const dh = Math.min(isDesktop ? prefSize.height : 490, vh - (isDesktop ? 32 : 24));
      const dpos = computeDrawerPosition(pos.left, pos.top, pm.w, pm.h, vw, vh, dw, dh);
      drawer.style.left = dpos.left + "px";
      drawer.style.top = dpos.top + "px";
      if (schemeDrawer && typeof schemeDrawer.applyHandlePosition === "function") {
        schemeDrawer.applyHandlePosition();
      }
    }
  }

  const store = createPanelStore(state);
  const queues = createBackgroundQueues(store);
  const rafFn = (hw && typeof hw.requestAnimationFrame === "function")
    ? hw.requestAnimationFrame.bind(hw)
    : (typeof requestAnimationFrame === "function" ? requestAnimationFrame : null);
  const cancelRafFn = (hw && typeof hw.cancelAnimationFrame === "function")
    ? hw.cancelAnimationFrame.bind(hw)
    : (typeof cancelAnimationFrame === "function" ? cancelAnimationFrame : null);
  let isAligningTaskRenders = false;
  let updateCheckResult = null;
  let hasCheckedUpdateOnLoad = false;
  let isCheckingUpdate = false;
  let isDownloadingUpdate = false;
  let activeRenderedTab = "";
  let lastTaskSpec = DEFAULT_CORE_TASK_SPEC;
  let lastPanelAccent = DEFAULT_PANEL_ACCENT;
  let lastHostFg = "";
  let lastHostBg = "";
  let lastHostBgHex = "";
  let lastAppliedThemeKey = "";
  let lastCardThemeInputKey = "";
  let lastCardResolved = null;
  let lastCardThemeJson = "";
  let lastSavedPresetKey = "";
  let lastLoadedPresetName = "";
  let pillTuckTimer = null;
  let isPillTucked = false;
  let themeSyncRaf = 0;
  let enhanceRaf = 0;
  let pendingEnhanceFull = false;
  const pendingEnhanceIds = new Set();
  const eventSubscriptions = [];
  let lastKnownChatId = null;
  let ui = null;
  let schemeDrawer = null;
  let presetTab = null;
  let paramsTab = null;
  let regexTab = null;
  let memoryTab = null;
  let assistantTab = null;

  function resetTabViews() {
    if (presetTab) presetTab.resetView();
    if (paramsTab) paramsTab.resetView();
    if (regexTab) regexTab.resetView();
    if (memoryTab) memoryTab.resetView();
    if (assistantTab) assistantTab.resetView();
    activeRenderedTab = "";
  }

  function createUnifiedProfileStore() {
    let seedStarted = false;
    function ensureSeed() {
      if (seedStarted) return;
      seedStarted = true;
      mutateAll(function (cur) { return cur; }).catch(function () {
        seedStarted = false;
      });
    }
    function readAll() {
      const gApi = resolveGlobalVarsApi();
      if (!gApi) {
        return Object.assign({
          ok: false,
          error: "未检测到方案存储接口，请确认已启用酒馆助手",
        }, getDefaultGlobalProfilesState());
      }
      try {
        const gVars = gApi.getVariables({ type: "global" });
        if (!gVars || typeof gVars !== "object") {
          return Object.assign({
            ok: false,
            error: "酒馆全局变量返回格式异常",
          }, getDefaultGlobalProfilesState());
        }
        const hasVar = Object.prototype.hasOwnProperty.call(gVars, GLOBAL_PROFILES_VAR) && gVars[GLOBAL_PROFILES_VAR] !== undefined;
        const rawVar = hasVar ? gVars[GLOBAL_PROFILES_VAR] : null;
        const isCurrentSchema = Boolean(rawVar && typeof rawVar === "object" && !Array.isArray(rawVar) && rawVar.schemaVersion === PROFILES_SCHEMA_VERSION);
        const norm = normalizeGlobalProfilesState(rawVar);
        if (!isCurrentSchema) ensureSeed();
        return {
          ok: true,
          error: "",
          params: norm.params,
          features: norm.features,
        };
      } catch (err) {
        return Object.assign({
          ok: false,
          error: "读取酒馆全局变量失败：" + (err && err.message ? err.message : String(err)),
        }, getDefaultGlobalProfilesState());
      }
    }
    function readDomain(domain) {
      const all = readAll();
      const slice = domain === "feature" ? all.features : all.params;
      return {
        ok: all.ok,
        error: all.error,
        profiles: slice.list,
      };
    }
    function mutateAll(transformFn) {
      return queues.enqueueProfile(async function () {
        const gApi = resolveGlobalVarsApi();
        if (!gApi) {
          throw new Error("未检测到方案存储接口，请确认已启用酒馆助手");
        }
        let outcome = null;
        await gApi.updateVariablesWith(function (vars) {
          const safeVars = vars && typeof vars === "object" ? Object.assign({}, vars) : {};
          const hasVar = Object.prototype.hasOwnProperty.call(safeVars, GLOBAL_PROFILES_VAR) && safeVars[GLOBAL_PROFILES_VAR] !== undefined;
          const curAll = normalizeGlobalProfilesState(hasVar ? safeVars[GLOBAL_PROFILES_VAR] : null);
          const res = transformFn(curAll, safeVars) || curAll;
          const nextAll = normalizeGlobalProfilesState(res);
          safeVars[GLOBAL_PROFILES_VAR] = nextAll;
          outcome = nextAll;
          return safeVars;
        }, { type: "global" });
        return outcome;
      });
    }
    function mutateDomain(domain, transformFn) {
      const key = domain === "feature" ? "features" : "params";
      const ops = domain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
      let sliceOutcome = null;
      return mutateAll(function (curAll, safeVars) {
        const slice = curAll[key];
        const res = transformFn(slice.list, safeVars) || {};
        const nextProfiles = Array.isArray(res.profiles) ? ops.normalizeList(res.profiles) : slice.list;
        const nextAll = Object.assign({}, curAll, { schemaVersion: PROFILES_SCHEMA_VERSION });
        nextAll[key] = { list: nextProfiles };
        sliceOutcome = Object.assign({}, res, { profiles: nextProfiles });
        return nextAll;
      }).then(function () {
        return sliceOutcome;
      });
    }
    function resetToFactory() {
      return mutateAll(function () {
        return getDefaultGlobalProfilesState();
      });
    }
    return {
      readAll: readAll,
      readDomain: readDomain,
      mutateAll: mutateAll,
      mutateDomain: mutateDomain,
      resetToFactory: resetToFactory,
    };
  }

  const profileStore = createUnifiedProfileStore();

  function beginSelfUpdate() {
    store.beginSelfUpdate();
  }

  function endSelfUpdate() {
    setTimeout(function () {
      store.endSelfUpdate();
    }, 320);
  }

  function isAutoUpdateEnabled() {
    return loadAutoUpdatePref();
  }

  function setAutoUpdateEnabled(val) {
    saveAutoUpdatePref(Boolean(val));
  }

  function isPillEdgeTuckEnabled() {
    return loadPillEdgeTuckPref();
  }

  function clearPillTuckTimer() {
    if (pillTuckTimer) {
      clearTimeout(pillTuckTimer);
      pillTuckTimer = null;
    }
  }

  const EDGE_TUCK_THRESHOLD = 24;

  function getPillEdgeState() {
    const vp = getViewportSize();
    const pm = getPillMetrics();
    const pos = computePillPosition(state.xRatio, state.yRatio, vp.vw, vp.vh, pm.w, pm.h);
    const leftDist = pos.left;
    const rightDist = vp.vw - (pos.left + pm.w);
    const nearLeft = leftDist <= EDGE_TUCK_THRESHOLD;
    const nearRight = rightDist <= EDGE_TUCK_THRESHOLD;
    return {
      vw: vp.vw,
      pm: pm,
      left: pos.left,
      nearLeft: nearLeft,
      nearRight: nearRight,
      isNearEdge: nearLeft || nearRight,
      onRight: nearRight && (!nearLeft || rightDist <= leftDist),
    };
  }

  function untuckPill() {
    isPillTucked = false;
    pill.classList.remove("is-tucked", "is-tucked-left", "is-tucked-right");
    pill.style.removeProperty("--yd-tuck-x");
  }

  function tuckPillNow() {
    if (store.isCleaned() || state.open || isDragging || !isPillEdgeTuckEnabled()) return;
    const edge = getPillEdgeState();
    if (!edge.isNearEdge) {
      untuckPill();
      return;
    }
    const tuckOffsetPx = edge.onRight
      ? Math.round(edge.vw - edge.left - edge.pm.w * 0.5)
      : -Math.round(edge.left + edge.pm.w * 0.5);
    isPillTucked = true;
    pill.classList.add("is-tucked");
    pill.classList.toggle("is-tucked-right", edge.onRight);
    pill.classList.toggle("is-tucked-left", !edge.onRight);
    pill.style.setProperty("--yd-tuck-x", tuckOffsetPx + "px");
  }

  function schedulePillTuck() {
    clearPillTuckTimer();
    if (store.isCleaned() || state.open || isDragging || !isPillEdgeTuckEnabled() || !getPillEdgeState().isNearEdge) {
      untuckPill();
      return;
    }
    pillTuckTimer = setTimeout(function () {
      pillTuckTimer = null;
      tuckPillNow();
    }, 1800);
  }

  function setPillEdgeTuckEnabled(val) {
    const enabled = Boolean(val);
    savePillEdgeTuckPref(enabled);
    if (!enabled) {
      clearPillTuckTimer();
      untuckPill();
    } else {
      schedulePillTuck();
    }
  }

  function buildPresetCompareKey(presetObj) {
    if (!presetObj || typeof presetObj !== "object") return "";
    const prompts = Array.isArray(presetObj.prompts)
      ? presetObj.prompts.map(function (p) { return [getPromptId(p), p && p.enabled ? 1 : 0]; })
      : [];
    const settings = readPresetSettings(presetObj);
    const rxRaw = (presetObj.extensions && Array.isArray(presetObj.extensions.regex_scripts))
      ? presetObj.extensions.regex_scripts
      : [];
    const rxMeta = rxRaw.map(function (r) {
      const norm = normalizeRegexEntry(r);
      if (!norm) return null;
      return [
        norm.id || norm.name,
        norm.name,
        norm.enabled,
        norm.minDepth,
        norm.maxDepth,
        norm.findRegex,
        norm.replaceString,
        norm.trimStrings,
        norm.placement,
        norm.markdownOnly,
        norm.promptOnly,
        norm.runOnEdit,
      ];
    }).filter(Boolean);
    return JSON.stringify({ prompts: prompts, settings: settings, rxMeta: rxMeta });
  }

  function syncSaveButtonDirty(curPreset, loadedName, api, markSavedNow) {
    const safeName = String(loadedName || "");
    if (!curPreset || !safeName) {
      saveBtn.classList.remove("is-unsaved");
      saveBtn.title = SAVE_PRESET_TITLE;
      return;
    }
    const curKey = buildPresetCompareKey(curPreset);
    let savedKey = "";
    if (markSavedNow) {
      lastLoadedPresetName = safeName;
      lastSavedPresetKey = curKey;
      savedKey = curKey;
    } else if (api && typeof api.getPreset === "function") {
      try {
        const diskPreset = api.getPreset(safeName);
        if (diskPreset && typeof diskPreset === "object") {
          savedKey = buildPresetCompareKey(diskPreset);
          lastLoadedPresetName = safeName;
          lastSavedPresetKey = savedKey;
        }
      } catch (e) {}
    }
    if (!savedKey) {
      if (lastLoadedPresetName !== safeName || !lastSavedPresetKey) {
        lastLoadedPresetName = safeName;
        lastSavedPresetKey = curKey;
      }
      savedKey = lastSavedPresetKey;
    }
    const isDirty = Boolean(savedKey && curKey !== savedKey);
    saveBtn.classList.toggle("is-unsaved", isDirty);
    saveBtn.title = isDirty ? SAVE_PRESET_DIRTY_TITLE : SAVE_PRESET_TITLE;
  }

  function refreshMemoryTabIfOpen() {
    if (!store.isCleaned() && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
      memoryTab.refreshMemoryTab();
    }
  }
  function syncCardFoldRootAttrs(docObj, foldPrefs) {
    const docEl = docObj && docObj.documentElement;
    if (!docEl || typeof docEl.setAttribute !== "function") return;
    const prefs = foldPrefs && typeof foldPrefs === "object" ? foldPrefs : {};
    CARD_FOLD_ROOT_KEYS.forEach(function (key) {
      const openFlag = typeof prefs[key] === "boolean" ? prefs[key] : (key !== "think");
      docEl.setAttribute("data-yd-fold-" + key, openFlag ? "1" : "0");
    });
  }

  function handleToggleCardFoldDefault(cardType, nextOpen, label) {
    if (store.isCleaned()) return;
    const patch = {};
    patch[cardType] = Boolean(nextOpen);
    const savedFold = saveCardFoldPrefs(patch);
    syncCardFoldRootAttrs(hd, savedFold);
    runSyncFoldableCardsState(hd, cardType, Boolean(nextOpen), null);
    ui.showToast("「" + label + "」已设为" + (nextOpen ? "默认展开" : "默认折叠"));
  }

  function handleOptionsModeChange(nextMode) {
    if (store.isCleaned()) return;
    const savedMode = saveOptionsModePref(nextMode);
    runSyncOptionsModeState(hd, savedMode, null);
  }

  function getFoldEnhanceOpts() {
    return {
      getFoldPrefs: loadCardFoldPrefs,
      onToggleFoldDefault: handleToggleCardFoldDefault,
    };
  }

  function getOptionsEnhanceOpts() {
    return {
      getMode: loadOptionsModePref,
      onModeChange: handleOptionsModeChange,
    };
  }

  function flushCardEnhancements() {
    enhanceRaf = 0;
    if (store.isCleaned()) {
      pendingEnhanceFull = false;
      pendingEnhanceIds.clear();
      return;
    }
    const full = pendingEnhanceFull;
    const ids = full ? null : Array.from(pendingEnhanceIds);
    pendingEnhanceFull = false;
    pendingEnhanceIds.clear();
    const chatEl = hd.getElementById("chat");
    if (!chatEl) return;
    const foldOpts = getFoldEnhanceOpts();
    const optOpts = getOptionsEnhanceOpts();
    if (full || !ids || !ids.length) {
      runEnhanceSceneCards(hd, chatEl);
      runEnhanceNotesCards(hd, chatEl);
      runEnhanceMemoryCards(hd, chatEl);
      runEnhanceFoldableCards(hd, chatEl, foldOpts);
      runEnhanceOptionsCards(hd, chatEl, optOpts);
      return;
    }
    for (let i = 0; i < ids.length; i++) {
      const floorEl = chatEl.querySelector('.mes[mesid="' + ids[i] + '"]');
      if (floorEl) {
        runEnhanceSceneCards(hd, floorEl);
        runEnhanceNotesCards(hd, floorEl);
        runEnhanceMemoryCards(hd, floorEl);
        runEnhanceFoldableCards(hd, floorEl, foldOpts);
        runEnhanceOptionsCards(hd, floorEl, optOpts);
      }
    }
  }

  function scheduleCardEnhance(mesId) {
    if (store.isCleaned()) return;
    if (mesId === null || mesId === undefined) {
      pendingEnhanceFull = true;
      pendingEnhanceIds.clear();
    } else if (!pendingEnhanceFull) {
      pendingEnhanceIds.add(mesId);
    }
    if (!rafFn) {
      flushCardEnhancements();
      return;
    }
    if (!enhanceRaf) {
      enhanceRaf = rafFn(flushCardEnhancements);
    }
  }

  function enhanceSceneCards(rootNode) { runEnhanceSceneCards(hd, rootNode); }
  function enhanceNotesCards(rootNode) { runEnhanceNotesCards(hd, rootNode); }
  function enhanceMemoryCards(rootNode) { runEnhanceMemoryCards(hd, rootNode); }
  function enhanceFoldableCards(rootNode) { runEnhanceFoldableCards(hd, rootNode, getFoldEnhanceOpts()); }
  function enhanceOptionsCards(rootNode) { runEnhanceOptionsCards(hd, rootNode, getOptionsEnhanceOpts()); }
  const notesOps = createNotesOps({
    store: store,
    queues: queues,
    getUi: function () { return ui; },
    onMemoryRefresh: refreshMemoryTabIfOpen,
  });
  const volumeOps = createVolumeOps({
    store: store,
    queues: queues,
    getUi: function () { return ui; },
    onMemoryRefresh: refreshMemoryTabIfOpen,
  });
  const isLiveNotesEnabled = notesOps.isLiveNotesEnabled;
  const syncNotesPromptForActiveChat = notesOps.syncNotesPromptForActiveChat;
  const mutateSessionNotes = notesOps.mutateSessionNotes;
  const queueNotesSettlement = notesOps.queueNotesSettlement;
  const commitVolumeOperation = volumeOps.commitVolumeOperation;
  const commitNewVolumeFloor = volumeOps.commitNewVolumeFloor;
  const queueAutoVolumeCheck = volumeOps.queueAutoVolumeCheck;

  function getCurrentBaseVerTag() {
    let curVer = PRESET_VERSION;
    try {
      const api = resolvePresetApi();
      const preset = api && api.getPreset("in_use");
      curVer = resolveVersionLabel(preset).replace(/^v/i, "");
    } catch (e) {}
    return formatVerTag(curVer);
  }

  function applyPillMeta(taskSpec) {
    const nextSpec = (taskSpec && typeof taskSpec === "object") ? taskSpec : DEFAULT_CORE_TASK_SPEC;
    lastTaskSpec = {
      pillHint: nextSpec.pillHint || "",
      warn: Boolean(nextSpec.warn) || nextSpec.pillTone === "warn",
    };
    pill.classList.toggle("is-task-warn", lastTaskSpec.warn);
    pill.title = "ST-PresetAssistant"
      + (lastTaskSpec.pillHint ? (" · " + lastTaskSpec.pillHint) : "")
      + (updateCheckResult && updateCheckResult.hasUpdate ? " · 发现新版本" : "")
      + "（点击展开，按住拖动）";
    pill.setAttribute("aria-label", "打开 ST-PresetAssistant 面板");
  }

  function syncUpdateIndicators(baseVerLabelOpt) {
    const baseVerLabel = baseVerLabelOpt || getCurrentBaseVerTag();
    if (updateCheckResult && updateCheckResult.hasUpdate && updateCheckResult.remoteVersion) {
      const nextVer = formatVerTag(updateCheckResult.remoteVersion);
      verBadge.textContent = baseVerLabel + " · 有新版 " + nextVer;
      verBadge.classList.add("is-update");
      verBadge.title = "发现新版本 " + nextVer + "，点击前往 GitHub 查看更新日志";
      pill.classList.add("has-update");
    } else {
      verBadge.classList.remove("is-update");
      pill.classList.remove("has-update");
      verBadge.textContent = baseVerLabel;
      verBadge.title = (updateCheckResult && updateCheckResult.checked)
        ? ("当前已是最新版本 (" + baseVerLabel + ") · 点击前往 GitHub 查看更新日志")
        : "点击前往 GitHub 查看更新日志";
    }
    applyPillMeta(lastTaskSpec);
    if (assistantTab && activeRenderedTab === "assistant") {
      assistantTab.syncUpdateControls(baseVerLabel);
    }
  }

  function triggerJsonDownload(filename, text) {
    const BlobCtor = (hw && hw.Blob) || (typeof Blob !== "undefined" ? Blob : null);
    const UrlApi = (hw && hw.URL) || (typeof URL !== "undefined" ? URL : null);
    if (!BlobCtor || !UrlApi || typeof UrlApi.createObjectURL !== "function") {
      throw new Error("当前浏览器不支持本地文件下载");
    }
    const blob = new BlobCtor([String(text || "")], { type: "application/json;charset=utf-8" });
    const href = UrlApi.createObjectURL(blob);
    const anchor = hd.createElement("a");
    anchor.href = href;
    anchor.download = String(filename || "ST-PresetAssistant.json");
    anchor.style.display = "none";
    const hostContainer = hd.body || body;
    hostContainer.appendChild(anchor);
    try {
      anchor.click();
    } finally {
      anchor.remove();
      setTimeout(function () {
        try { UrlApi.revokeObjectURL(href); } catch (e) {}
      }, 1000);
    }
  }

  async function runInitialUpdateCheck(forceManual) {
    if (store.isCleaned() || isCheckingUpdate || isDownloadingUpdate) return;
    if (!forceManual) {
      if (hasCheckedUpdateOnLoad || !isAutoUpdateEnabled()) return;
      hasCheckedUpdateOnLoad = true;
    }
    const baseVerLabel = getCurrentBaseVerTag();
    const curVer = baseVerLabel.replace(/^v/i, "");
    const testFetcher = window.__YD_TEST_FETCH__ || (hw && hw.__YD_TEST_FETCH__) || null;
    isCheckingUpdate = true;
    syncUpdateIndicators(baseVerLabel);
    let res = null;
    try {
      res = await checkRemoteUpdateOnce(curVer, testFetcher);
    } finally {
      isCheckingUpdate = false;
    }
    if (store.isCleaned()) return;
    updateCheckResult = res;
    syncUpdateIndicators(baseVerLabel);
    if (res && res.hasUpdate && res.remoteVersion) {
      if (forceManual) ui.showToast("发现新版本 " + formatVerTag(res.remoteVersion));
    } else if (res && res.checked) {
      if (forceManual) ui.showToast("当前已是最新版本 (" + baseVerLabel + ")");
    } else if (forceManual) {
      const errDetail = res && typeof res.error === "string" ? res.error : "";
      if (errDetail && errDetail.indexOf("presetFile") !== -1) {
        ui.showToast("检查更新失败：" + errDetail, true);
      } else {
        ui.showToast("暂未连接到更新源，请稍后重试");
      }
    }
  }

  async function runDownloadPresetUpdate() {
    if (store.isCleaned() || isCheckingUpdate || isDownloadingUpdate) return;
    if (!updateCheckResult || !updateCheckResult.hasUpdate || !updateCheckResult.remoteVersion) return;
    const baseVerLabel = getCurrentBaseVerTag();
    const testFetcher = window.__YD_TEST_FETCH__ || (hw && hw.__YD_TEST_FETCH__) || null;
    isDownloadingUpdate = true;
    syncUpdateIndicators(baseVerLabel);
    try {
      const res = await downloadRemotePresetOnce(
        updateCheckResult.remoteVersion,
        updateCheckResult.remotePresetFile,
        updateCheckResult.preferredSource,
        testFetcher
      );
      if (store.isCleaned()) return;
      if (res && res.ok) {
        const importApi = resolvePresetImportApi();
        if (importApi && typeof importApi.importRawPreset === "function") {
          const importName = resolveRemotePresetImportName(
            updateCheckResult.remoteVersion,
            updateCheckResult.remotePresetFile
          );
          ui.openConfirmModal({
            title: "获取新版本预设",
            message: "已获取新版本预设，将按版本号导入为「" + importName + "」（不会覆盖你改名的自用预设）。请选择直接导入或仅下载 JSON 文件。",
            secondaryLabel: "仅下载文件",
            onSecondary: function () {
              triggerJsonDownload(res.filename, res.text);
              ui.showToast({
                msg: "已开始下载 " + res.filename + "，请在酒馆预设栏导入",
                durationMs: 3600,
              });
            },
            confirmLabel: "直接导入",
            cancelLabel: "取消",
            onConfirm: async function () {
              try {
                const imported = await Promise.resolve(importApi.importRawPreset(importName, res.text));
                if (imported === false) {
                  throw new Error("importRawPreset 返回 false");
                }
                if (store.isCleaned()) return;
                if (typeof importApi.loadPreset === "function") {
                  ui.showToast({
                    msg: "已导入新预设「" + importName + "」",
                    durationMs: 6500,
                    actionLabel: "立即切换",
                    onAction: function () {
                      try {
                        const loaded = importApi.loadPreset(importName);
                        if (loaded === false) {
                          ui.showToast("切换预设失败，请在酒馆预设栏手动切换", true);
                        } else {
                          ui.showToast("已切换至「" + importName + "」");
                        }
                      } catch (switchErr) {
                        ui.showToast("切换预设失败：" + (switchErr && switchErr.message ? switchErr.message : String(switchErr)), true);
                      }
                    },
                  });
                } else {
                  ui.showToast({
                    msg: "已导入新预设「" + importName + "」，可在酒馆预设栏切换",
                    durationMs: 4200,
                  });
                }
              } catch (importErr) {
                triggerJsonDownload(res.filename, res.text);
                if (!store.isCleaned()) {
                  ui.showToast({
                    msg: "自动导入失败，已改为浏览器下载 " + res.filename + "，请在酒馆预设栏手动导入",
                    tone: "warn",
                    durationMs: 4500,
                  });
                }
              }
            },
          });
        } else {
          triggerJsonDownload(res.filename, res.text);
          ui.showToast({
            msg: "已开始下载 " + res.filename + "，请在酒馆预设栏导入",
            durationMs: 3600,
          });
        }
      } else {
        const reason = (res && res.error) ? res.error : "网络请求失败";
        ui.showToast({
          msg: "下载失败：" + reason + "，可在「助手设置 → 更新说明」查看日志",
          tone: "error",
          durationMs: 4200,
        });
      }
    } catch (err) {
      if (!store.isCleaned()) {
        const errMsg = (err && err.message) ? String(err.message) : "文件保存失败";
        ui.showToast({
          msg: "下载失败：" + errMsg + "，可在「助手设置 → 更新说明」查看日志",
          tone: "error",
          durationMs: 4200,
        });
      }
    } finally {
      isDownloadingUpdate = false;
      if (!store.isCleaned()) {
        syncUpdateIndicators(baseVerLabel);
      }
    }
  }

  function formatMinAlphaRgba(parsed, minAlpha) {
    return "rgba(" + parsed.r + ", " + parsed.g + ", " + parsed.b + ", " + Math.max(parsed.a, minAlpha).toFixed(2) + ")";
  }

  function syncHostColors() {
    if (store.isCleaned()) return;
    let fg = "";
    let bg = "";
    try {
      const rootStyle = hw.getComputedStyle(hd.documentElement);
      const bodyStyle = hw.getComputedStyle(hd.body);
      fg = bodyStyle.getPropertyValue("--SmartThemeBodyColor").trim() ||
        rootStyle.getPropertyValue("--SmartThemeBodyColor").trim() ||
        bodyStyle.color || "#ece4ea";
      bg = bodyStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() ||
        rootStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() ||
        bodyStyle.backgroundColor || "";
    } catch (e) {
      return;
    }
    if (fg === lastHostFg && bg === lastHostBg) return;
    const prevHostBgHex = lastHostBgHex;
    if (fg && fg !== lastHostFg) {
      lastHostFg = fg;
      rootEl.style.setProperty("--yd-fg", fg);
    }
    if (bg !== lastHostBg) {
      lastHostBg = bg;
      if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") {
        rootEl.style.setProperty("--yd-bg", bg);
        const parsed = parseRgbaColor(bg);
        if (parsed) {
          rootEl.style.setProperty("--yd-canvas-bg", formatMinAlphaRgba(parsed, 0.94));
          rootEl.style.setProperty("--yd-glass-bg", formatMinAlphaRgba(parsed, 0.92));
          rootEl.style.setProperty("--yd-modal-bg", formatMinAlphaRgba(parsed, 0.96));
          lastHostBgHex = "#" + ((1 << 24) + (parsed.r << 16) + (parsed.g << 8) + parsed.b).toString(16).slice(1);
          rootEl.style.setProperty("--yd-bg-solid", lastHostBgHex);
        } else {
          rootEl.style.removeProperty("--yd-canvas-bg");
          rootEl.style.removeProperty("--yd-glass-bg");
          rootEl.style.removeProperty("--yd-modal-bg");
          rootEl.style.removeProperty("--yd-bg-solid");
          lastHostBgHex = "";
        }
      }
    }
    if (lastHostBgHex !== prevHostBgHex) {
      applyThemeColors(lastPanelAccent);
    }
  }

  function scheduleHostColorSync() {
    if (store.isCleaned()) return;
    if (!rafFn) {
      syncHostColors();
      return;
    }
    if (!themeSyncRaf) {
      themeSyncRaf = rafFn(function () {
        themeSyncRaf = 0;
        syncHostColors();
      });
    }
  }

  function applyThemeColors(accentOrTheme) {
    const rawAccent = typeof accentOrTheme === "string"
      ? accentOrTheme
      : (accentOrTheme && accentOrTheme.accent);
    const cleanAccent = normalizeHex(rawAccent) || DEFAULT_PANEL_ACCENT;
    lastPanelAccent = cleanAccent;
    const themeKey = cleanAccent + "|" + lastHostBgHex;
    if (themeKey === lastAppliedThemeKey) return;
    lastAppliedThemeKey = themeKey;
    const pal = resolveHostPanelPalette(cleanAccent, lastHostBgHex);
    rootEl.style.colorScheme = pal.isLightHost ? "light" : "dark";
    rootEl.style.setProperty("--yd-accent", pal.accent);
    rootEl.style.setProperty("--yd-accent-fg", pal.accentFg);
    rootEl.style.setProperty("--yd-accent-soft", pal.accentSoft);
    rootEl.style.setProperty("--yd-accent-border", pal.accentBorder);
    rootEl.style.setProperty("--yd-glow", pal.glow);
    rootEl.style.setProperty("--yd-warn", pal.warn);
    rootEl.style.setProperty("--yd-warn-fg", pal.warnFg);
    rootEl.style.setProperty("--yd-warn-soft", pal.warnSoft);
    rootEl.style.setProperty("--yd-warn-border", pal.warnBorder);
    rootEl.style.setProperty("--yd-danger", pal.danger);
    rootEl.style.setProperty("--yd-danger-soft", pal.dangerSoft);
    rootEl.style.setProperty("--yd-danger-border", pal.dangerBorder);
    rootEl.setAttribute("data-yd-accent", cleanAccent);
  }

  function applyCardThemeTokens(accentHex, cfgOverride) {
    const effAccent = normalizeHex(accentHex || lastPanelAccent) || DEFAULT_PANEL_ACCENT;
    const cfg = cfgOverride || loadCardTheme();
    const inputKey = cfg.bgHex + "|" + (cfg.syncAccent ? "1" : "0") + "|" + cfg.customAccentHex + "|" + (cfg.syncAccent ? effAccent : "");
    if (inputKey === lastCardThemeInputKey && lastCardResolved) {
      return lastCardResolved;
    }
    const resolved = resolveCardThemeTokens(cfg, effAccent);
    lastCardThemeInputKey = inputKey;
    lastCardResolved = resolved;
    const serialized = JSON.stringify({ cfg: resolved.config, tokens: resolved.tokens });
    if (serialized !== lastCardThemeJson) {
      lastCardThemeJson = serialized;
      const rootDocStyle = hd.documentElement && hd.documentElement.style;
      if (rootDocStyle) {
        CARD_TOKEN_NAMES.forEach(function (name) {
          rootDocStyle.setProperty(name, resolved.tokens[name]);
        });
        if (themeObs && typeof themeObs.takeRecords === "function") {
          themeObs.takeRecords();
        }
      }
      saveCardTheme(resolved.config, resolved.tokens);
      const busApi = resolveHostEventsApi();
      if (busApi && typeof busApi.eventEmit === "function") {
        try { busApi.eventEmit("yd:card-theme", resolved.tokens); } catch (e) {}
      }
    }
    return resolved;
  }

  async function mutatePreset(updaterFn, toastMsg) {
    if (store.isCleaned()) return false;
    const api = resolvePresetApi();
    if (!api) {
      ui.showToast("未检测到预设接口");
      return false;
    }
    beginSelfUpdate();
    try {
      await api.updatePresetWith("in_use", function (preset) {
        updaterFn(preset);
        return preset;
      }, { render: "debounced" });
      if (store.isCleaned()) return false;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      if (toastMsg) ui.showToast(toastMsg);
      return true;
    } catch (err) {
      ui.showToast("更新失败：" + (err && err.message ? err.message : String(err)));
      return false;
    } finally {
      endSelfUpdate();
    }
  }

  async function applySchemeProfile(domain, prof) {
    if (store.isCleaned() || !prof) return false;
    const api = resolvePresetApi();
    if (!api) {
      ui.showToast("未检测到预设接口");
      return false;
    }
    const noun = domain === "feature" ? "功能方案" : "参数方案";
    const controlledCount = domain === "feature"
      ? Object.keys((prof.snapshot && typeof prof.snapshot === "object") ? prof.snapshot : {}).length
      : Object.keys((prof.settings && typeof prof.settings === "object") ? prof.settings : {}).length;
    beginSelfUpdate();
    let presetUpdated = false;
    try {
      await api.updatePresetWith("in_use", function (p) {
        if (domain === "feature") {
          applyFeatureProfile(p.prompts || [], prof);
        } else {
          applyParamProfile(p, prof.id, [prof]);
        }
        return p;
      }, { render: "debounced" });
      presetUpdated = true;
      if (store.isCleaned()) return false;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      ui.showToast(controlledCount > 0
        ? ("已应用「" + prof.label + "」（控制 " + controlledCount + " 项，其余保持预设设置）")
        : ("「" + prof.label + "」未设置任何控制项，当前预设保持不变"));
      return true;
    } catch (err) {
      if (!presetUpdated) {
        ui.showToast("应用" + noun + "失败：" + (err && err.message ? err.message : String(err)), true);
      }
      return false;
    } finally {
      endSelfUpdate();
    }
  }

  async function updateSchemeProfile(domain, prof, nextDataOverride) {
    if (store.isCleaned() || !prof) return false;
    const noun = domain === "feature" ? "功能方案" : "参数方案";
    let nextData = nextDataOverride;
    if (nextData === undefined) {
      const api = resolvePresetApi();
      if (!api) {
        ui.showToast("未检测到预设接口");
        return false;
      }
      let preset;
      try {
        preset = api.getPreset("in_use");
      } catch (err) {
        ui.showToast("读取当前预设失败：" + (err && err.message ? err.message : String(err)), true);
        return false;
      }
      nextData = domain === "feature"
        ? captureFeatureSnapshot((preset && preset.prompts) || [])
        : readPresetSettings(preset);
    }
    try {
      const out = await profileStore.mutateDomain(domain, function (profiles) {
        const res = domain === "feature"
          ? FEATURE_PROFILE_OPS.update(profiles, prof.id, { snapshot: nextData })
          : PARAM_PROFILE_OPS.update(profiles, prof.id, { settings: nextData });
        return {
          ok: res.ok,
          error: res.error,
          profile: res.profile,
          profiles: res.ok ? res.profiles : profiles,
        };
      });
      if (!out || !out.ok) {
        ui.showToast((out && out.error) || ("更新" + noun + "失败"), true);
        return false;
      }
      if (store.isCleaned()) return false;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      ui.showToast("已保存" + noun + "「" + prof.label + "」");
      return true;
    } catch (err) {
      ui.showToast("保存" + noun + "失败：" + (err && err.message ? err.message : String(err)), true);
      return false;
    }
  }

  function getMissingDefaultCounts() {
    const all = profileStore.readAll();
    if (!all.ok) {
      return { ok: false, features: 0, params: 0, error: all.error };
    }
    const missingFeat = findMissingDefaultProfiles(all.features.list, getDefaultFeatureProfiles()).length;
    const missingParam = findMissingDefaultProfiles(all.params.list, getDefaultParamProfiles()).length;
    return { ok: true, features: missingFeat, params: missingParam, error: "" };
  }

  async function importMissingDefaultProfiles() {
    let addedFeatures = 0;
    let addedParams = 0;
    await profileStore.mutateAll(function (curAll) {
      const featRes = mergeMissingDefaultProfiles(curAll.features.list, getDefaultFeatureProfiles(), FEATURE_PROFILE_OPS);
      const paramRes = mergeMissingDefaultProfiles(curAll.params.list, getDefaultParamProfiles(), PARAM_PROFILE_OPS);
      addedFeatures = featRes.added;
      addedParams = paramRes.added;
      return {
        schemaVersion: PROFILES_SCHEMA_VERSION,
        params: { list: paramRes.profiles },
        features: { list: featRes.profiles },
      };
    });
    if (store.isCleaned()) return { addedFeatures: 0, addedParams: 0 };
    await renderFromPreset({ preserveScroll: true, reposition: false });
    const parts = [];
    if (addedFeatures > 0) parts.push(addedFeatures + " 套功能方案");
    if (addedParams > 0) parts.push(addedParams + " 套参数方案");
    ui.showToast(parts.length ? ("已导入 " + parts.join("、")) : "当前已包含全部默认方案");
    return { addedFeatures: addedFeatures, addedParams: addedParams };
  }

  let releaseNoticeShownInMount = false;
  function openReleaseNotice(opts) {
    if (store.isCleaned() || !ui || typeof ui.openReleaseNoticeModal !== "function") return;
    const markSeen = Boolean(opts && opts.markSeenOnClose);
    ui.openReleaseNoticeModal({
      markSeenOnClose: markSeen,
      getMissingCounts: getMissingDefaultCounts,
      onImportDefaults: importMissingDefaultProfiles,
      onDismiss: function () {
        if (!store.isCleaned() && typeof PRESET_VERSION === "string" && !/^__/.test(PRESET_VERSION)) {
          saveLastSeenVersion(PRESET_VERSION);
        }
      },
    });
  }

  function maybeShowReleaseNotice() {
    if (store.isCleaned() || releaseNoticeShownInMount) return;
    if (typeof PRESET_VERSION !== "string" || /^__/.test(PRESET_VERSION)) return;
    if (loadLastSeenVersion() === PRESET_VERSION) return;
    releaseNoticeShownInMount = true;
    openReleaseNotice({ markSeenOnClose: true });
  }

  async function applyFactoryReset() {
    if (store.isCleaned()) return false;
    const api = resolvePresetApi();
    if (!api) {
      ui.showToast("未检测到预设接口", true);
      return false;
    }
    try {
      const presetBefore = api.getPreset("in_use");
      const fallbackPresetScripts = (presetBefore && presetBefore.extensions && Array.isArray(presetBefore.extensions.regex_scripts))
        ? presetBefore.extensions.regex_scripts.slice()
        : null;
      beginSelfUpdate();
      try {
        await api.updatePresetWith("in_use", function (preset) {
          applyFactoryResetToPreset(preset, FACTORY_BASELINE);
          return preset;
        }, { render: "debounced" });
        const regexApi = resolveRegexApi();
        if (regexApi && typeof regexApi.updateTavernRegexesWith === "function") {
          await regexApi.updateTavernRegexesWith(function (list) {
            return restoreFactoryRegexesInTavernList(list, FACTORY_BASELINE, fallbackPresetScripts);
          }, { type: "preset", name: "in_use" });
        }
      } finally {
        endSelfUpdate();
      }
      if (store.isCleaned()) return false;
      if (resolveGlobalVarsApi()) {
        await profileStore.resetToFactory();
        if (store.isCleaned()) return false;
      }
      const nextPrefs = resetAssistantPrefs({ open: state.open, activeTab: state.activeTab });
      state.xRatio = nextPrefs.panel.xRatio;
      state.yRatio = nextPrefs.panel.yRatio;
      state.schemeSide = nextPrefs.panel.schemeSide;
      state.schemeYRatio = nextPrefs.panel.schemeYRatio;
      state.width = nextPrefs.panel.width;
      state.height = nextPrefs.panel.height;
      state.collapsedSections = Object.assign({}, nextPrefs.panel.collapsedSections);
      applyPanelSizeVars();
      lastAppliedThemeKey = "";
      lastCardThemeInputKey = "";
      lastCardResolved = null;
      lastCardThemeJson = "";
      if (schemeDrawer) schemeDrawer.close({ restoreFocus: false });
      syncCardFoldRootAttrs(hd, DEFAULT_CARD_FOLD_CONFIG);
      runSyncFoldableCardsState(hd, null, DEFAULT_CARD_FOLD_CONFIG, null);
      runSyncOptionsModeState(hd, "fill", null);
      applyPanelSizeVars();
  applyRelativePosition();
      await renderFromPreset({ preserveScroll: false, reposition: true });
      syncUpdateIndicators(getCurrentBaseVerTag());
      ui.showToast("已恢复全部出厂默认设置");
      return true;
    } catch (err) {
      ui.showToast("恢复出厂默认失败：" + (err && err.message ? err.message : String(err)), true);
      return false;
    }
  }

  function switchBackToContinue(toastMsg) {
    return mutatePreset(function (p) {
      switchCoreTask(p.prompts || [], DEFAULT_CORE_TASK_ID);
    }, toastMsg || "已切回「续写故事」，恢复正常续写");
  }

  function syncTabButtons() {
    PANEL_TABS.forEach(function (tab) {
      const btn = tabButtons[tab.key];
      if (!btn) return;
      const active = state.activeTab === tab.key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  async function syncRegexChange(opts) {
    if (store.isCleaned()) return;
    const options = opts && typeof opts === "object" ? opts : {};
    const updateLive = typeof options.updateLive === "function"
      ? options.updateLive
      : (typeof options.tavernUpdater === "function" ? options.tavernUpdater : null);
    const updatePreset = typeof options.updatePreset === "function"
      ? options.updatePreset
      : (typeof options.presetUpdater === "function" ? options.presetUpdater : null);
    const regexApi = resolveRegexApi();
    const api = resolvePresetApi();
    if (regexApi && typeof regexApi.updateTavernRegexesWith === "function" && updateLive) {
      beginSelfUpdate();
      try {
        await regexApi.updateTavernRegexesWith(updateLive, { type: "preset", name: "in_use" });
      } finally {
        endSelfUpdate();
      }
      return;
    }
    if (!api || typeof api.updatePresetWith !== "function" || !updatePreset) {
      throw new Error("未检测到预设正则接口");
    }
    beginSelfUpdate();
    try {
      await api.updatePresetWith("in_use", function (preset) {
        updatePreset(preset);
        return preset;
      }, { render: "debounced" });
    } finally {
      endSelfUpdate();
    }
  }

  async function renderFromPreset(opts) {
    if (store.isCleaned()) return;
    const options = opts || {};
    const preserveScroll = options.preserveScroll !== false;
    const shouldReposition = Boolean(options.reposition);
    const panelAccent = loadPanelAccent();
    applyThemeColors(panelAccent);
    const api = resolvePresetApi();
    if (!api) {
      if (!lastCardThemeJson) applyCardThemeTokens(panelAccent);
      return;
    }
    let preset;
    try {
      preset = api.getPreset("in_use");
    } catch (e) {
      if (!lastCardThemeJson) applyCardThemeTokens(panelAccent);
      return;
    }
    const prompts = (preset && preset.prompts) || [];
    const loadedName = api.getLoadedPresetName ? api.getLoadedPresetName() : "";
    const baseVerLabel = resolveVersionLabel(preset);
    syncUpdateIndicators(baseVerLabel);
    syncSaveButtonDirty(preset, loadedName, api, false);
    headTitle.title = loadedName ? ("当前酒馆预设：" + loadedName) : "ST-PresetAssistant";

    const cardResolved = applyCardThemeTokens(panelAccent);
    const activeTask = resolveActiveCoreTask(prompts);
    applyPillMeta(activeTask.spec);
    const curNotesEnabled = isNotesModuleEnabled(prompts);
    if (notesOps.getLastSyncedEnabled() !== curNotesEnabled) {
      syncNotesPromptForActiveChat(preset);
    }

    syncTabButtons();
    ui.closeHelpPopover();
    if (!activeTask.spec.toastMsg && ui.isTaskToastActive()) {
      ui.hideToast();
    }
    const expectedRenderEnabled = Boolean(activeTask.spec.enableRenders);
    const needsRenderSync = prompts.some(function (p) {
      const pid = getPromptId(p);
      return RENDER_MODULE_IDS.indexOf(pid) !== -1 && Boolean(p.enabled) !== expectedRenderEnabled;
    });
    if (needsRenderSync && !store.isSelfUpdating() && !isAligningTaskRenders) {
      isAligningTaskRenders = true;
      mutatePreset(function (p) {
        syncCoreTaskRenderModules(p.prompts || []);
      }).finally(function () {
        isAligningTaskRenders = false;
      });
    }

    const tabKey = (state.activeTab === "params" || state.activeTab === "regex" || state.activeTab === "memory" || state.activeTab === "assistant")
      ? state.activeTab
      : "preset";
    const isTabSwitch = activeRenderedTab !== tabKey;
    if (isTabSwitch) {
      resetTabViews();
      body.innerHTML = "";
      activeRenderedTab = tabKey;
    }
    body.classList.toggle("is-entering", isTabSwitch || !preserveScroll);
    setFloatingAddButton(null);

    if (tabKey === "params") {
      paramsTab.renderParamsTab(preset);
    } else if (tabKey === "regex") {
      regexTab.renderRegexTab(preset);
    } else if (tabKey === "memory") {
      memoryTab.renderMemoryTab(preset);
    } else if (tabKey === "assistant") {
      assistantTab.renderAssistantTab(panelAccent, baseVerLabel, cardResolved);
    } else {
      presetTab.renderPresetTab(prompts);
    }

    if (schemeDrawer) {
      const curSettings = readPresetSettings(preset);
      const pStore = profileStore.readDomain("param");
      const fStore = profileStore.readDomain("feature");
      schemeDrawer.sync({
        prompts: prompts,
        settings: curSettings,
        param: { store: pStore },
        feature: { store: fStore },
      });
    }

    if (!preserveScroll) {
      body.scrollTop = 0;
    }
    if (shouldReposition) {
      applyPanelSizeVars();
  applyRelativePosition();
    }
  }

  const ctx = {
    hw: hw,
    hd: hd,
    state: state,
    rootEl: rootEl,
    pill: pill,
    drawer: drawer,
    contentStage: contentStage,
    head: head,
    headTitle: headTitle,
    verBadge: verBadge,
    body: body,
    toast: toast,
    toastMsgEl: toastMsgEl,
    toastActionBtn: toastActionBtn,
    helpPopover: helpPopover,
    isCleaned: function () { return store.isCleaned(); },
    beginSelfUpdate: beginSelfUpdate,
    endSelfUpdate: endSelfUpdate,
    profileStore: profileStore,
    mutatePreset: mutatePreset,
    applySchemeProfile: applySchemeProfile,
    updateSchemeProfile: updateSchemeProfile,
    applyFactoryReset: applyFactoryReset,
    closeSchemeDrawer: function () {
      if (schemeDrawer) schemeDrawer.close({ restoreFocus: false });
    },
    closeSchemeDrawerOnEsc: function () {
      return Boolean(schemeDrawer && schemeDrawer.requestClose({ restoreFocus: true }));
    },
    syncRegexChange: syncRegexChange,
    switchBackToContinue: switchBackToContinue,
    applyRelativePosition: applyRelativePosition,
    getPanelSize: function () {
      return normalizePanelSize(state.width, state.height);
    },
    applyPanelSize: function (nextSize) {
      const src = nextSize && typeof nextSize === "object" ? nextSize : {};
      const norm = normalizePanelSize(
        "width" in src ? src.width : state.width,
        "height" in src ? src.height : state.height
      );
      state.width = norm.width;
      state.height = norm.height;
      savePanelState(state);
      applyPanelSizeVars();
      applyRelativePosition();
      if (assistantTab && typeof assistantTab.syncPanelSize === "function") {
        assistantTab.syncPanelSize(norm);
      }
      return norm;
    },
    isAutoUpdateEnabled: isAutoUpdateEnabled,
    setAutoUpdateEnabled: setAutoUpdateEnabled,
    isPillEdgeTuckEnabled: isPillEdgeTuckEnabled,
    setPillEdgeTuckEnabled: setPillEdgeTuckEnabled,
    applyPanelAccent: function (chosenHex) {
      const savedHex = savePanelAccent(chosenHex);
      applyThemeColors(savedHex);
      const cardResolved = applyCardThemeTokens(savedHex);
      if (assistantTab) {
        assistantTab.syncPanelAccent(savedHex);
        assistantTab.syncCardAppearance(cardResolved);
      }
      return savedHex;
    },
    refreshCardTheme: function (cfgOverride) {
      const resolved = applyCardThemeTokens(lastPanelAccent, cfgOverride);
      if (assistantTab) {
        assistantTab.syncCardAppearance(resolved);
      }
      return resolved;
    },
    getCurrentBaseVerTag: getCurrentBaseVerTag,
    getUpdateState: function () {
      return {
        updateCheckResult: updateCheckResult,
        isCheckingUpdate: isCheckingUpdate,
        isDownloadingUpdate: isDownloadingUpdate,
      };
    },
    runInitialUpdateCheck: runInitialUpdateCheck,
    runDownloadPresetUpdate: runDownloadPresetUpdate,
    openReleaseNotice: openReleaseNotice,
    setFloatingAddButton: setFloatingAddButton,
    renderFromPreset: renderFromPreset,
    ui: null,
    applyChatMemoryUpdate: null,
  };

  ui = createUiShared(ctx);
  ctx.ui = ui;

  schemeDrawer = createSchemeDrawer(ctx);
  contentStage.appendChild(schemeDrawer.layerEl);
  contentStage.appendChild(schemeDrawer.handleBtn);
  schemeDrawer.applyHandlePosition();

  const orbitSvg = ui.createSvgIcon("0 0 56 56", [
    { tag: "circle", cx: 28, cy: 28, r: 24, fill: "none", stroke: "currentColor", "stroke-width": 0.9, "stroke-dasharray": "16 14 7 18", "stroke-linecap": "round", opacity: 0.45 },
    { d: "M45 7.5L45.7 9.8L48 10.5L45.7 11.2L45 13.5L44.3 11.2L42 10.5L44.3 9.8Z", fill: "currentColor", opacity: 0.88 },
    { d: "M7.5 16L8 17.6L9.6 18.1L8 18.6L7.5 20.2L7 18.6L5.4 18.1L7 17.6Z", fill: "currentColor", opacity: 0.88 },
    { tag: "circle", cx: 25, cy: 51.8, r: 1.35, fill: "currentColor", opacity: 0.78 },
  ], { class: "yd-pill-orbit" });

  const sparkleSvg = ui.createSvgIcon("0 0 24 24", [
    { d: "M10 2.5L11.75 8.25L17.5 10L11.75 11.75L10 17.5L8.25 11.75L2.5 10L8.25 8.25Z" },
    { d: "M18.5 3L19.35 5.45L21.8 6.3L19.35 7.15L18.5 9.6L17.65 7.15L15.2 6.3L17.65 5.45Z" },
    { d: "M18 15.2L18.7 17.3L20.8 18L18.7 18.7L18 20.8L17.3 18.7L15.2 18L17.3 17.3Z" },
  ], { class: "yd-pill-sparkle", fill: "currentColor" });

  pill.appendChild(orbitSvg);
  pill.appendChild(sparkleSvg);
  pill.appendChild(updateDot);
  closeBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));
  fabBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.plus));

  hd.body.appendChild(rootEl);
  applyPanelSizeVars();
  applyRelativePosition();

  presetTab = createPresetTab(ctx);
  paramsTab = createParamsTab(ctx);
  regexTab = createRegexTab(ctx);
  ctx.mutateSessionNotes = mutateSessionNotes;
  ctx.commitNewVolumeFloor = commitNewVolumeFloor;
  ctx.commitVolumeOperation = commitVolumeOperation;
  memoryTab = createMemoryTab(ctx);
  ctx.applyChatMemoryUpdate = memoryTab.applyChatMemoryUpdate;
  assistantTab = createAssistantTab(ctx);

  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let startLeft = 0;
  let startTop = 0;
  let moved = false;
  let suppressClickUntil = 0;

  pill.addEventListener("pointerdown", function (ev) {
    if (ev && typeof ev.button === "number" && ev.button !== 0) return;
    isDragging = true;
    clearPillTuckTimer();
    dragStartX = ev.clientX;
    dragStartY = ev.clientY;
    const rect = rootEl.getBoundingClientRect();
    startLeft = parseFloat(rootEl.style.left) || rect.left || 0;
    startTop = parseFloat(rootEl.style.top) || rect.top || 0;
    moved = false;
    try { pill.setPointerCapture(ev.pointerId); } catch (e) {}
  });

  pill.addEventListener("pointermove", function (ev) {
    if (!isDragging) return;
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    const dragThreshold = ev.pointerType === "touch" ? 8 : 5;
    if (Math.abs(dx) > dragThreshold || Math.abs(dy) > dragThreshold) {
      moved = true;
      untuckPill();
      pill.classList.add("is-dragging");
    }
    if (moved) {
      const vp = getViewportSize();
      const vw = vp.vw;
      const vh = vp.vh;
      const pm = getPillMetrics();
      const margin = 8;
      const nextLeft = Math.round(clampNumber(startLeft + dx, margin, Math.max(margin, vw - pm.w - margin)));
      const nextTop = Math.round(clampNumber(startTop + dy, margin, Math.max(margin, vh - pm.h - margin)));
      rootEl.style.left = nextLeft + "px";
      rootEl.style.top = nextTop + "px";
      const ratios = posToRatio(nextLeft, nextTop, vw, vh, pm.w, pm.h);
      state.xRatio = ratios.xRatio;
      state.yRatio = ratios.yRatio;
    }
  });

  function openDrawer(opts) {
    if (store.isCleaned()) return;
    const focusDrawer = Boolean(opts && opts.focusDrawer);
    clearPillTuckTimer();
    untuckPill();
    state.open = true;
    rootEl.classList.add("is-open");
    savePanelState(state);
    renderFromPreset({ preserveScroll: false, reposition: true }).then(function () {
      if (!store.isCleaned() && state.open) maybeShowReleaseNotice();
    });
    if (focusDrawer && typeof closeBtn.focus === "function") {
      setTimeout(function () {
        if (!store.isCleaned() && state.open) {
          try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (_) {} }
        }
      }, 0);
    }
  }

  function closeDrawer(opts) {
    if (store.isCleaned()) return;
    const restoreFocus = Boolean(opts && opts.restoreFocus);
    suppressClickUntil = 0;
    ui.closeAllModals({ silentNotice: true });
    ui.closeHelpPopover();
    state.open = false;
    rootEl.classList.remove("is-open");
    savePanelState(state);
    applyPanelSizeVars();
  applyRelativePosition();
    schedulePillTuck();
    if (restoreFocus && typeof pill.focus === "function") {
      try { pill.focus({ preventScroll: true }); } catch (e) { try { pill.focus(); } catch (_) {} }
    }
  }

  function endDrag(ev) {
    if (!isDragging) return;
    isDragging = false;
    pill.classList.remove("is-dragging");
    suppressClickUntil = Date.now() + 350;
    if (moved) {
      savePanelState(state);
      schedulePillTuck();
    } else if (isPillTucked) {
      untuckPill();
      schedulePillTuck();
    } else {
      openDrawer();
    }
    try { pill.releasePointerCapture(ev.pointerId); } catch (e) {}
  }

  pill.addEventListener("pointerup", endDrag);
  pill.addEventListener("pointercancel", function () {
    isDragging = false;
    pill.classList.remove("is-dragging");
    schedulePillTuck();
  });
  pill.addEventListener("click", function () {
    if (Date.now() < suppressClickUntil) return;
    if (isPillTucked) {
      untuckPill();
      schedulePillTuck();
      return;
    }
    if (!state.open) openDrawer({ focusDrawer: true });
  });
  pill.addEventListener("keydown", function (ev) {
    if (!ev || ev.repeat) return;
    const isActivate = ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar" || ev.code === "Enter" || ev.code === "NumpadEnter";
    if (!isActivate) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (isPillTucked) {
      untuckPill();
      schedulePillTuck();
      return;
    }
    if (!state.open) openDrawer({ focusDrawer: true });
  });

  closeBtn.addEventListener("click", function () {
    closeDrawer();
  });

  function handleOutsideHelpClick(ev) {
    if (!ui.hasActiveHelpTopic()) return;
    const target = ev && ev.target;
    if (target && (helpPopover.contains(target) || (target.closest && target.closest(".yd-help-btn")))) {
      return;
    }
    ui.closeHelpPopover();
  }

  function handlePanelEsc(ev) {
    if (!ev || ev.key !== "Escape") return;
    if (ui.closeTopModalOnEsc()) {
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if (state.open && rootEl.contains(hd.activeElement)) {
      closeDrawer({ restoreFocus: true });
      ev.preventDefault();
      ev.stopPropagation();
    }
  }

  const PANEL_SCROLL_CLASSES = ["yd-body", "yd-scheme-editor-body", "yd-modal-body", "yd-floor-list", "yd-help-popover", "yd-mem-preview-pre", "yd-rx-test-output"];
  const scrollResetTargets = new Set();

  function markElementScrolling(el) {
    if (!el || !el.classList || store.isCleaned()) return;
    if (el.__ydScrollTimer) clearTimeout(el.__ydScrollTimer);
    el.classList.add("is-scrolling");
    scrollResetTargets.add(el);
    el.__ydScrollTimer = setTimeout(function () {
      el.__ydScrollTimer = null;
      scrollResetTargets.delete(el);
      if (el.classList) el.classList.remove("is-scrolling");
    }, 900);
  }

  function clearAllScrollTimers() {
    scrollResetTargets.forEach(function (el) {
      if (el && el.__ydScrollTimer) {
        clearTimeout(el.__ydScrollTimer);
        el.__ydScrollTimer = null;
      }
      if (el && el.classList) el.classList.remove("is-scrolling");
    });
    scrollResetTargets.clear();
  }

  function handleBodyScroll() {
    if (ui.hasActiveHelpTopic()) ui.closeHelpPopover();
  }

  function handlePanelScrollCapture(ev) {
    const target = ev && ev.target;
    if (!target || !target.classList) return;
    if (target === body) handleBodyScroll();
    if (PANEL_SCROLL_CLASSES.some(function (cls) { return target.classList.contains(cls); })) {
      markElementScrolling(target);
    }
  }

  function handleCardScrollCapture(ev) {
    const target = ev && ev.target;
    if (!target || !target.classList) return;
    if (
      target.classList.contains("yd-think-body")
      || target.classList.contains("custom-yd-think-body")
      || target.classList.contains("yd-recap-body")
      || target.classList.contains("custom-yd-recap-body")
    ) {
      markElementScrolling(target);
    }
  }

  hd.addEventListener("click", handleOutsideHelpClick);
  hd.addEventListener("scroll", handleCardScrollCapture, { passive: true, capture: true });
  hw.addEventListener("keydown", handlePanelEsc);
  rootEl.addEventListener("scroll", handlePanelScrollCapture, { passive: true, capture: true });

  let isSaving = false;
  saveBtn.addEventListener("click", async function () {
    if (isSaving || store.isCleaned()) return;
    const api = resolvePresetApi();
    if (!api || !api.replacePreset || !api.getLoadedPresetName) {
      ui.showToast("当前环境不支持保存预设");
      return;
    }
    const name = api.getLoadedPresetName();
    if (!name) {
      ui.showToast("未获取到当前预设名");
      return;
    }
    isSaving = true;
    saveBtn.disabled = true;
    saveBtn.textContent = "保存中…";
    beginSelfUpdate();
    try {
      const cur = api.getPreset("in_use");
      await api.replacePreset(name, cur);
      if (!store.isCleaned()) {
        syncSaveButtonDirty(cur, name, api, true);
        ui.showToast("已保存至酒馆预设：" + name);
      }
    } catch (err) {
      if (!store.isCleaned()) ui.showToast("保存预设失败：" + (err && err.message ? err.message : String(err)));
    } finally {
      endSelfUpdate();
      isSaving = false;
      saveBtn.disabled = false;
      saveBtn.textContent = "保存预设";
    }
  });

  function handleResize() {
    applyPanelSizeVars();
  applyRelativePosition();
    if (isPillTucked) {
      tuckPillNow();
    } else {
      schedulePillTuck();
    }
  }
  hw.addEventListener("resize", handleResize);
  if (hw.visualViewport) {
    hw.visualViewport.addEventListener("resize", handleResize);
  }

  const themeObs = typeof MutationObserver !== "undefined"
    ? new MutationObserver(scheduleHostColorSync)
    : null;
  if (themeObs) {
    themeObs.observe(hd.body, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    themeObs.observe(hd.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  }

  function cleanupPanel() {
    if (store.isCleaned()) return;
    store.markCleaned();
    clearPillTuckTimer();
    if (themeSyncRaf && cancelRafFn) {
      cancelRafFn(themeSyncRaf);
      themeSyncRaf = 0;
    }
    if (enhanceRaf && cancelRafFn) {
      cancelRafFn(enhanceRaf);
      enhanceRaf = 0;
    }
    pendingEnhanceFull = false;
    pendingEnhanceIds.clear();
    untuckPill();
    ui.closeAllModals();
    ui.closeHelpPopover();
    ui.resetToastOnCleanup();
    if (schemeDrawer) schemeDrawer.resetView();
    resetTabViews();
    const cleanupEventsApi = resolveHostEventsApi();
    if (cleanupEventsApi && typeof cleanupEventsApi.eventClearAll === "function") {
      try { cleanupEventsApi.eventClearAll(); } catch (e) {}
    }
    eventSubscriptions.forEach(function (entry) {
      if (!entry) return;
      if (cleanupEventsApi && typeof cleanupEventsApi.eventRemoveListener === "function" && entry.eventName && entry.handler) {
        try { cleanupEventsApi.eventRemoveListener(entry.eventName, entry.handler); } catch (e) {}
      }
      if (entry.sub && typeof entry.sub.stop === "function") {
        try { entry.sub.stop(); } catch (e) {}
      }
    });
    eventSubscriptions.length = 0;
    hw.removeEventListener("resize", handleResize);
    if (hw.visualViewport) {
      hw.visualViewport.removeEventListener("resize", handleResize);
    }
    hd.removeEventListener("click", handleOutsideHelpClick);
    hd.removeEventListener("scroll", handleCardScrollCapture, true);
    hw.removeEventListener("keydown", handlePanelEsc);
    rootEl.removeEventListener("scroll", handlePanelScrollCapture, true);
    clearAllScrollTimers();
    window.removeEventListener("pagehide", cleanupPanel);
    if (themeObs) themeObs.disconnect();
    const el = hd.getElementById(ROOT_EL_ID);
    if (el) el.remove();
    const st = hd.getElementById(STYLE_EL_ID);
    if (st) st.remove();
    const cst = hd.getElementById(CARD_STYLE_EL_ID);
    if (cst) cst.remove();
    const rootDocStyle = hd.documentElement && hd.documentElement.style;
    if (rootDocStyle) {
      CARD_TOKEN_NAMES.forEach(function (name) {
        rootDocStyle.removeProperty(name);
      });
    }
    if (hd.documentElement && typeof hd.documentElement.removeAttribute === "function") {
      CARD_FOLD_ROOT_KEYS.forEach(function (key) {
        hd.documentElement.removeAttribute("data-yd-fold-" + key);
      });
    }
    if (hw && hw.__ydPanelCleanup === cleanupPanel) {
      try { delete hw.__ydPanelCleanup; } catch (e) { hw.__ydPanelCleanup = undefined; }
    }
  }

  if (hw) hw.__ydPanelCleanup = cleanupPanel;

  const initialChatState = resolveActiveChatId();
  lastKnownChatId = initialChatState.known ? initialChatState.chatId : null;

  const eventsApi = resolveHostEventsApi();
  const hwEvents = eventsApi ? eventsApi.eventOn : null;
  const tev = eventsApi ? eventsApi.tavernEvents : null;

  function registerHostEvent(eventName, handler, eventOnFn) {
    const fn = eventOnFn || hwEvents;
    if (typeof fn !== "function" || !eventName || typeof handler !== "function") return null;
    const sub = fn(eventName, handler);
    eventSubscriptions.push({ eventName: eventName, handler: handler, sub: sub || null });
    return sub || null;
  }

  if (hwEvents && tev && tev.PRESET_CHANGED) {
    registerHostEvent(tev.PRESET_CHANGED, function (evData) {
      if (evData && typeof evData === "object" && evData.apiId && evData.apiId !== "openai") return;
      if (!store.isCleaned() && !store.isSelfUpdating()) renderFromPreset({ preserveScroll: true, reposition: false });
    });
  }
  if (hwEvents && tev) {
    ["PRESET_RENAMED", "PRESET_DELETED"].forEach(function (evName) {
      if (!tev[evName]) return;
      registerHostEvent(tev[evName], function () {
        if (store.isCleaned() || store.isSelfUpdating()) return;
        lastLoadedPresetName = "";
        lastSavedPresetKey = "";
        renderFromPreset({ preserveScroll: true, reposition: false });
      });
    });
    if (tev.MORE_MESSAGES_LOADED) {
      registerHostEvent(tev.MORE_MESSAGES_LOADED, function () {
        if (!store.isCleaned()) scheduleCardEnhance(null);
      });
    }
    registerHostEvent("TH_REQUEST_RENDER_MESSAGE", function (evArg) {
      if (store.isCleaned()) return;
      const numericId = (typeof evArg === "number" && isFinite(evArg) && evArg >= 0) ? Math.floor(evArg) : null;
      scheduleCardEnhance(numericId);
    });
    [
      "CHAT_CHANGED",
      "MESSAGE_RECEIVED",
      "MESSAGE_UPDATED",
      "MESSAGE_EDITED",
      "MESSAGE_DELETED",
      "MESSAGE_SWIPED",
      "USER_MESSAGE_RENDERED",
      "CHARACTER_MESSAGE_RENDERED",
    ].forEach(function (evName) {
      if (!tev[evName]) return;
      registerHostEvent(tev[evName], function (evArg, evSourceType) {
        const isIgnoredMsgReceived = evName === "MESSAGE_RECEIVED"
          && (evSourceType === "extension" || evSourceType === "first_message");
        const numericId = (typeof evArg === "number" && isFinite(evArg) && evArg >= 0) ? Math.floor(evArg) : null;
        if (!store.isCleaned() && !isIgnoredMsgReceived && evName === "MESSAGE_RECEIVED") {
          queueNotesSettlement(numericId);
          if (isHostGenerating()) {
            store.runtime.pendingAutoVolumeAfterGen = true;
          } else {
            store.runtime.pendingAutoVolumeAfterGen = false;
            queueAutoVolumeCheck();
          }
        }
        if (evName === "CHAT_CHANGED" && !store.isCleaned()) {
          const curChat = resolveActiveChatId();
          const argChatId = (typeof evArg === "string" && evArg.trim()) ? evArg.trim() : null;
          const nextChatId = argChatId !== null ? argChatId : (curChat.known ? curChat.chatId : null);
          const isSameChat = Boolean(nextChatId && lastKnownChatId && nextChatId === lastKnownChatId);
          if (nextChatId !== null || curChat.known) {
            lastKnownChatId = nextChatId;
          }
          if (!isSameChat) {
            store.runtime.pendingNotesGen = null;
            store.runtime.pendingAutoVolumeAfterGen = false;
            store.runtime.lastSettledNoteMsgKey = "";
            syncNotesPromptForActiveChat();
            if (memoryTab && typeof memoryTab.handleChatChanged === "function") {
              memoryTab.handleChatChanged();
            }
          }
          scheduleCardEnhance(null);
        } else if (!store.isCleaned() && (evName === "USER_MESSAGE_RENDERED" || evName === "CHARACTER_MESSAGE_RENDERED" || evName === "MESSAGE_UPDATED" || evName === "MESSAGE_EDITED" || evName === "MESSAGE_SWIPED")) {
          scheduleCardEnhance(numericId);
        }
        const isRenderEv = evName === "USER_MESSAGE_RENDERED" || evName === "CHARACTER_MESSAGE_RENDERED";
        if (!store.isCleaned() && !isRenderEv && (evName === "CHAT_CHANGED" || !store.isSelfUpdating()) && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
          memoryTab.refreshMemoryTab();
        }
      });
    });
  }
  if (hwEvents && tev && tev.GENERATION_ENDED) {
    registerHostEvent(tev.GENERATION_ENDED, function () {
      if (store.isCleaned() || !store.runtime.pendingAutoVolumeAfterGen) return;
      store.runtime.pendingAutoVolumeAfterGen = false;
      queueAutoVolumeCheck();
    });
  }
  if (hwEvents && tev && tev.GENERATION_STARTED) {
    registerHostEvent(tev.GENERATION_STARTED, function (type, _options, dryRun) {
      if (store.isCleaned() || dryRun === true || type === "quiet") return;
      const enabled = isLiveNotesEnabled();
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok || !loaded.sessionOpen) {
        store.runtime.pendingNotesGen = null;
        return;
      }
      if (enabled) {
        const rendered = renderNotesModuleBlock(loaded.store);
        store.runtime.pendingNotesGen = { chatId: loaded.chatId, sentFloorIds: rendered.sentFloorIds };
      } else {
        store.runtime.pendingNotesGen = null;
      }
      return syncNotesPromptForActiveChat();
    });
  }
  const scriptBtnApi = resolveScriptButtonsApi();
  if (scriptBtnApi.appendInexistentScriptButtons) {
    try {
      scriptBtnApi.appendInexistentScriptButtons([{ name: "生成总结", visible: true }]);
    } catch (e) {}
  }
  if (scriptBtnApi.eventOn && scriptBtnApi.getButtonEvent) {
    try {
      const btnEventName = scriptBtnApi.getButtonEvent("生成总结");
      registerHostEvent(btnEventName, function () {
        if (store.isCleaned() || !memoryTab || typeof memoryTab.openGenerateVolumeDialog !== "function") return;
        memoryTab.openGenerateVolumeDialog(null);
      }, scriptBtnApi.eventOn);
    } catch (e) {}
  }
  window.addEventListener("pagehide", cleanupPanel);

  syncHostColors();
  enhanceSceneCards();
  enhanceNotesCards();
  enhanceMemoryCards();
  enhanceFoldableCards();
  enhanceOptionsCards();
  schedulePillTuck();
  renderFromPreset({ preserveScroll: false, reposition: true }).then(function () {
    if (!store.isCleaned() && state.open) maybeShowReleaseNotice();
  });
  runInitialUpdateCheck();
  return { refresh: renderFromPreset, cleanup: cleanupPanel };
}

const __ydGlobal = typeof globalThis !== "undefined" ? globalThis : null;
if (__ydGlobal) {
  __ydGlobal.__YD_CORE_ENGINE__ = CoreEngine;
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  const start = function () {
    mountPanel();
  };
  if (typeof window.$ === "function") {
    window.$(start);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
}

export { CoreEngine };
