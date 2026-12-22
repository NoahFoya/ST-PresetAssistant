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

  const presetSearchSlot = hd.createElement("div");
  presetSearchSlot.className = "yd-preset-search-slot";
  presetSearchSlot.setAttribute("data-yd-preset-search-slot", "true");
  presetSearchSlot.style.display = (ENABLE_PRESET_SEARCH && state.activeTab === "preset") ? "" : "none";

  const contentStage = hd.createElement("div");
  contentStage.className = "yd-content-stage";

  const body = hd.createElement("div");
  body.className = "yd-body";
  contentStage.appendChild(body);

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
  drawer.appendChild(presetSearchSlot);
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

  function applyRelativePosition() {
    const vp = getViewportSize();
    const vw = vp.vw;
    const vh = vp.vh;
    const pm = getPillMetrics();
    const pos = computePillPosition(state.xRatio, state.yRatio, vw, vh, pm.w, pm.h);
    rootEl.style.left = pos.left + "px";
    rootEl.style.top = pos.top + "px";
    if (state.open) {
      const dw = Math.min(360, vw - 16);
      const dh = Math.min(490, vh - 24);
      const dpos = computeDrawerPosition(pos.left, pos.top, pm.w, pm.h, vw, vh, dw, dh);
      drawer.style.left = dpos.left + "px";
      drawer.style.top = dpos.top + "px";
      if (schemeDrawer && typeof schemeDrawer.applyHandlePosition === "function") {
        schemeDrawer.applyHandlePosition();
      }
    }
  }

  let selfUpdateCount = 0;
  let isAligningTaskRenders = false;
  let globalProfileQueue = Promise.resolve();
  let draftSanitizeQueue = Promise.resolve();
  let isSanitizingDraft = false;
  let activeSanitizeId = null;
  const queuedDraftSanitizeIds = new Set();
  let updateCheckResult = null;
  let hasCheckedUpdateOnLoad = false;
  let isCheckingUpdate = false;
  let isDownloadingUpdate = false;
  let activeRenderedTab = "";
  let lastTaskSpec = DEFAULT_CORE_TASK_SPEC;
  let lastPanelAccent = DEFAULT_PANEL_ACCENT;
  let lastHostBgHex = "";
  let lastCardThemeJson = "";
  let lastSavedPresetKey = "";
  let lastLoadedPresetName = "";
  let pillTuckTimer = null;
  let isPillTucked = false;
  let chatEventSubs = [];
  let cleaned = false;
  let presetChangedSub = null;
  let recapAutoOffSub = null;
  let notesGenStartSub = null;
  let pendingNotesGen = null;
  let lastSettledNoteMsgKey = "";
  let lastSyncedNotesEnabled = null;
  let notesQueue = Promise.resolve();
  let volumeQueue = Promise.resolve();
  let autoVolumeRunning = false;
  let volumeButtonSub = null;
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
        activeId: slice.activeId,
      };
    }
    function mutateAll(transformFn) {
      const next = globalProfileQueue.then(async function () {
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
      globalProfileQueue = next.catch(function () {});
      return next;
    }
    function mutateDomain(domain, transformFn) {
      const key = domain === "feature" ? "features" : "params";
      const ops = domain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
      let sliceOutcome = null;
      return mutateAll(function (curAll, safeVars) {
        const slice = curAll[key];
        const res = transformFn(slice.list, slice.activeId, safeVars) || {};
        const nextProfiles = Array.isArray(res.profiles) ? ops.normalizeList(res.profiles) : slice.list;
        const candidateActive = typeof res.activeId === "string" ? res.activeId : slice.activeId;
        const nextActive = nextProfiles.some(function (p) { return p.id === candidateActive; }) ? candidateActive : "";
        const nextAll = Object.assign({}, curAll, { schemaVersion: PROFILES_SCHEMA_VERSION });
        nextAll[key] = { list: nextProfiles, activeId: nextActive };
        sliceOutcome = Object.assign({}, res, { profiles: nextProfiles, activeId: nextActive });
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
    selfUpdateCount += 1;
  }

  function endSelfUpdate() {
    setTimeout(function () {
      selfUpdateCount = Math.max(0, selfUpdateCount - 1);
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
    if (pill.style && typeof pill.style.removeProperty === "function") {
      pill.style.removeProperty("--yd-tuck-x");
    }
  }

  function tuckPillNow() {
    if (cleaned || state.open || isDragging || !isPillEdgeTuckEnabled()) return;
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
    if (pill.style && typeof pill.style.setProperty === "function") {
      pill.style.setProperty("--yd-tuck-x", tuckOffsetPx + "px");
    }
  }

  function schedulePillTuck() {
    clearPillTuckTimer();
    if (cleaned || state.open || isDragging || !isPillEdgeTuckEnabled() || !getPillEdgeState().isNearEdge) {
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
      return [
        String((r && (r.id || r.scriptName)) || ""),
        Boolean(r && r.disabled),
        r && r.minDepth !== undefined ? r.minDepth : null,
        r && r.maxDepth !== undefined ? r.maxDepth : null,
        String((r && r.findRegex) || ""),
        String((r && r.replaceString) || ""),
        Array.isArray(r && r.trimStrings) ? r.trimStrings : [],
        Array.isArray(r && r.placement) ? r.placement : [],
        Boolean(r && r.markdownOnly),
        Boolean(r && r.promptOnly),
        Boolean(r && r.runOnEdit),
        normalizeSubstituteRegex(r && r.substituteRegex),
      ];
    });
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

  function enhanceSceneCards() {
    if (!hd || typeof hd.querySelectorAll !== "function") return;
    const nodes = hd.querySelectorAll("#chat .yd-scene-card .yd-scene-text, #chat .custom-yd-scene-card .custom-yd-scene-text");
    if (!nodes || !nodes.length) return;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (!el || (el.getAttribute && el.getAttribute("data-yd-scene-enhanced") === "1")) continue;
      if (el.setAttribute) el.setAttribute("data-yd-scene-enhanced", "1");
      const raw = String(el.textContent || "").trim();
      const parts = raw.split("｜").map(function (s) { return s.trim(); });
      if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) continue;
      el.classList.add("is-segmented");
      el.innerHTML = "";
      for (let j = 0; j < parts.length; j++) {
        if (j > 0) {
          const sep = hd.createElement("span");
          sep.className = "yd-scene-sep";
          sep.setAttribute("aria-hidden", "true");
          el.appendChild(sep);
        }
        const seg = hd.createElement("span");
        seg.className = "yd-scene-seg";
        seg.textContent = parts[j];
        el.appendChild(seg);
      }
    }
  }

  function enhanceNotesCards() {
    if (!hd || typeof hd.querySelectorAll !== "function") return;
    const nodes = hd.querySelectorAll("#chat .yd-notes-box .yd-notes-body li, #chat .custom-yd-notes-box .custom-yd-notes-body li");
    if (!nodes || !nodes.length) return;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (!el || (el.getAttribute && el.getAttribute("data-yd-note-op-enhanced") === "1")) continue;
      const raw = String(el.textContent || "").trim();
      const m = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (!m) continue;
      const parts = String(m[1] || "").split(/[|｜]/).map(function (s) { return s.trim(); });
      const action = parts[0] || "";
      if (action !== "新增" && action !== "修改" && action !== "归档") continue;
      if (el.setAttribute) el.setAttribute("data-yd-note-op-enhanced", "1");
      el.innerHTML = "";
      const tag = hd.createElement("span");
      tag.className = "yd-note-op-tag" + (action === "归档" ? " is-archive" : "");
      tag.textContent = parts.join(" · ");
      const txt = hd.createElement("span");
      txt.className = "yd-note-op-text";
      txt.textContent = String(m[2] || "").trim();
      el.appendChild(tag);
      el.appendChild(txt);
    }
  }

  function isLiveNotesEnabled() {
    const api = resolvePresetApi();
    if (!api || !api.getPreset) return false;
    try {
      const cur = api.getPreset("in_use");
      return isNotesModuleEnabled(cur && cur.prompts);
    } catch (e) {
      return false;
    }
  }

  function syncNotesPromptForActiveChat(presetHint) {
    notesQueue = notesQueue.then(async function () {
      if (cleaned) return;
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok || !loaded.sessionOpen) return;
      const enabled = presetHint
        ? isNotesModuleEnabled(presetHint.prompts)
        : isLiveNotesEnabled();
      lastSyncedNotesEnabled = enabled;
      try {
        await syncChatNotesPromptVar(loaded.store, enabled);
      } catch (e) {}
    });
    return notesQueue;
  }

  function mutateSessionNotes(updaterFn, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    let outcome = { ok: false, error: "" };
    notesQueue = notesQueue.then(async function () {
      if (cleaned) return;
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok) {
        outcome = { ok: false, error: loaded.error || "读取创作便笺失败" };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
        return;
      }
      if (!loaded.sessionOpen) {
        outcome = { ok: false, error: "当前未打开聊天会话，操作已取消" };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
        return;
      }
      if (options.expectedChatId !== undefined && options.expectedChatId !== null && loaded.chatId !== options.expectedChatId) {
        outcome = { ok: false, error: "聊天会话已切换，操作已取消" };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
        return;
      }
      const res = updaterFn(loaded.store);
      if (!res || res.ok === false) {
        outcome = res || { ok: false, error: "操作未执行" };
        return;
      }
      const nextStore = res.store || res;
      if (res.unchanged) {
        outcome = res;
        return;
      }
      try {
        const enabled = isLiveNotesEnabled();
        lastSyncedNotesEnabled = enabled;
        await writeChatNotesStoreAndPrompt(nextStore, enabled);
        outcome = res;
        if (!cleaned && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
          memoryTab.refreshMemoryTab();
        }
        if (options.okToast && ui && ui.showToast) ui.showToast(options.okToast);
      } catch (err) {
        outcome = { ok: false, error: "保存创作便笺失败：" + (err && err.message ? err.message : String(err)) };
        if (ui && ui.showToast) ui.showToast(outcome.error, true);
      }
    });
    return notesQueue.then(function () { return outcome; });
  }

  function readPresetMemoryDepth(preset) {
    const regexApi = resolveRegexApi();
    let liveList = [];
    if (regexApi && regexApi.getTavernRegexes) {
      try {
        const res = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
        if (Array.isArray(res)) liveList = res;
      } catch (e) {}
    }
    const presetScripts = (preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts))
      ? preset.extensions.regex_scripts
      : [];
    const merged = mergePresetRegexes(liveList, presetScripts);
    return resolveSummaryDepthConfig(merged).memoryDepth;
  }

  function loadAllChatMessagesWithSwipesSafe(chatApi) {
    if (!chatApi || !chatApi.getChatMessages) return null;
    try {
      let rangeStr = "0-{{lastMessageId}}";
      if (typeof chatApi.getLastMessageId === "function") {
        const lastId = chatApi.getLastMessageId();
        if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) return [];
        rangeStr = "0-" + Math.floor(lastId);
      }
      const res = chatApi.getChatMessages(rangeStr, { include_swipes: true });
      return Array.isArray(res) ? res : [];
    } catch (e) {
      return null;
    }
  }

  function loadAllChatMessagesPlainSafe(chatApi) {
    if (!chatApi || !chatApi.getChatMessages) return null;
    try {
      let rangeStr = "0-{{lastMessageId}}";
      if (typeof chatApi.getLastMessageId === "function") {
        const lastId = chatApi.getLastMessageId();
        if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) return [];
        rangeStr = "0-" + Math.floor(lastId);
      }
      const res = chatApi.getChatMessages(rangeStr);
      return Array.isArray(res) ? res : [];
    } catch (e) {
      return null;
    }
  }

  function commitVolumeOperation(taskFn) {
    let outcome = { ok: false, error: "" };
    volumeQueue = volumeQueue.then(async function () {
      if (cleaned) return;
      try {
        outcome = (await taskFn()) || { ok: true };
      } catch (err) {
        outcome = { ok: false, error: err && err.message ? err.message : String(err) };
        if (!cleaned && ui && ui.showToast) ui.showToast(outcome.error, true);
      }
    });
    return volumeQueue.then(function () { return outcome; });
  }

  async function commitNewVolumeFloor(params) {
    const p = params && typeof params === "object" ? params : {};
    return commitVolumeOperation(async function () {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.createChatMessages) {
        return { ok: false, error: "未检测到酒馆助手 createChatMessages 接口，请确认版本" };
      }
      const chatState = resolveActiveChatId();
      if (chatState.known && !chatState.chatId) {
        return { ok: false, error: "当前未打开聊天会话，操作已取消" };
      }
      if (p.expectedChatId !== undefined && p.expectedChatId !== null && chatState.known && chatState.chatId !== p.expectedChatId) {
        return { ok: false, error: "聊天会话已切换，操作已取消" };
      }
      const plainMsgs = loadAllChatMessagesPlainSafe(chatApi);
      if (!Array.isArray(plainMsgs) || !plainMsgs.length) {
        return { ok: false, error: "读取聊天记录失败或当前无消息" };
      }
      const scan = scanChatVolumes(plainMsgs);
      const volId = generateVolumeId(scan.volumes);
      const cleanTitle = String(p.title || "").replace(/[\r\n]+/g, " ").trim() || ("第 " + scan.nextVolumeSeq + " 卷");
      const formattedMsg = formatVolumeRecapMessage(cleanTitle, p.text);

      const targetIds = Array.isArray(p.targetMessageIds) && p.targetMessageIds.length > 0
        ? p.targetMessageIds.slice().sort(function (a, b) { return a - b; })
        : plainMsgs.filter(function (m, idx) {
          if (!m || isVolumeMessage(m) || isMessageHiddenFlag(m)) return false;
          const mid = (typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
          return mid >= p.startFloor && mid <= p.endFloor;
        }).map(function (m, idx) {
          return (typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
        });

      const insertBefore = targetIds.length > 0 ? (targetIds[targetIds.length - 1] + 1) : (Math.floor(Number(p.endFloor) || 0) + 1);
      const shouldHide = p.hideFloors !== false;
      const hiddenRollback = [];
      const markUpdates = [];

      if (targetIds.length > 0) {
        const swipeMsgs = loadAllChatMessagesWithSwipesSafe(chatApi) || [];
        const swipeById = {};
        swipeMsgs.forEach(function (sm, idx) {
          const mid = (sm && typeof sm.message_id === "number" && isFinite(sm.message_id)) ? Math.floor(sm.message_id) : idx;
          swipeById[mid] = sm;
        });
        const plainById = {};
        plainMsgs.forEach(function (pm, idx) {
          const mid = (pm && typeof pm.message_id === "number" && isFinite(pm.message_id)) ? Math.floor(pm.message_id) : idx;
          plainById[mid] = pm;
        });
        targetIds.forEach(function (tid) {
          const srcMsg = swipeById[tid] || plainById[tid];
          if (!srcMsg || isVolumeMessage(srcMsg)) return;
          const prevHidden = Boolean(plainById[tid] && (plainById[tid].is_hidden || plainById[tid].is_system));
          if (prevHidden) return;
          const prevCoverId = getMessageVolumeCoverId(srcMsg);
          const upd = buildSwipeExtraUpdatePayload(srcMsg, function (info) {
            info[VOLUME_COVER_EXTRA_KEY] = volId;
          }, shouldHide ? true : prevHidden);
          if (upd) {
            markUpdates.push(upd);
            const revert = buildSwipeExtraUpdatePayload(srcMsg, function (info) {
              if (prevCoverId) {
                info[VOLUME_COVER_EXTRA_KEY] = prevCoverId;
              } else {
                delete info[VOLUME_COVER_EXTRA_KEY];
              }
            }, prevHidden);
            if (revert) hiddenRollback.push(revert);
          }
        });
      }

      beginSelfUpdate();
      try {
        if (markUpdates.length > 0) {
          await Promise.resolve(chatApi.setChatMessages(markUpdates, { refresh: "none" }));
        }
        const extraObj = {};
        extraObj[VOLUME_EXTRA_KEY] = { id: volId, title: cleanTitle, isVolume: true };
        try {
          await Promise.resolve(chatApi.createChatMessages([{
            role: "assistant",
            name: VOLUME_MSG_NAME,
            message: formattedMsg,
            is_hidden: false,
            extra: extraObj,
          }], { insert_before: insertBefore, refresh: "all" }));
        } catch (insertErr) {
          if (hiddenRollback.length > 0) {
            try { await Promise.resolve(chatApi.setChatMessages(hiddenRollback, { refresh: "none" })); } catch (e) {}
          }
          throw insertErr;
        }
      } finally {
        endSelfUpdate();
      }
      if (!cleaned && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
        memoryTab.refreshMemoryTab();
      }
      if (!cleaned && ui && ui.showToast) {
        ui.showToast(p.okToast || ("已插入「" + cleanTitle + "」总结楼层" + (shouldHide && markUpdates.length > 0 ? ("，并隐藏 " + markUpdates.length + " 条原楼层") : "")));
      }
      return { ok: true, id: volId, title: cleanTitle, hiddenCount: shouldHide ? markUpdates.length : 0 };
    });
  }

  async function queueAutoVolumeCheck() {
    if (cleaned || autoVolumeRunning) return;
    const api = resolvePresetApi();
    let curPreset = null;
    try { curPreset = api && api.getPreset ? api.getPreset("in_use") : null; } catch (e) {}
    if (!isVolumesModuleEnabled(curPreset && curPreset.prompts)) return;
    const memPrefs = loadMemoryPrefs();
    if (!memPrefs.autoVolumeEnabled) return;
    const chatApi = resolveChatMessagesApi();
    const genApi = resolveGenerateRawApi();
    if (!chatApi || !chatApi.createChatMessages || !genApi) return;
    const chatState = resolveActiveChatId();
    if (chatState.known && !chatState.chatId) return;
    const plainMsgs = loadAllChatMessagesPlainSafe(chatApi);
    if (!Array.isArray(plainMsgs) || !plainMsgs.length) return;
    const keepRawFloors = readPresetMemoryDepth(curPreset);
    const plan = computeAutoVolumeBatch(plainMsgs, keepRawFloors, memPrefs.volumeBatchSize);
    if (!plan.shouldTrigger) return;

    const targetIds = plan.targetFloors.map(function (f) { return f.messageId; });
    const targetSet = {};
    targetIds.forEach(function (id) { targetSet[id] = true; });
    const pickedMsgs = plainMsgs.filter(function (m, idx) {
      const mid = (m && typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
      return Boolean(targetSet[mid]);
    });
    let srcMsgs = [];
    try {
      srcMsgs = extractVolumeSourceMessages(pickedMsgs, plan.startFloor, plan.endFloor);
    } catch (e) {
      return;
    }
    if (!srcMsgs.length) return;

    const snapChatId = chatState.chatId;
    autoVolumeRunning = true;
    if (ui && ui.showToast) ui.showToast("正在后台自动总结「" + plan.title + "」（" + targetIds.length + " 楼）…");
    try {
      const reqPayload = buildVolumeSummaryPrompt(srcMsgs, { historyVolumes: plan.historyVolumes });
      const rawRes = await Promise.resolve(genApi(reqPayload));
      if (cleaned) return;
      const curChat = resolveActiveChatId();
      if (snapChatId !== null && curChat.known && curChat.chatId !== snapChatId) {
        if (ui && ui.showToast) ui.showToast("聊天已切换，自动总结结果已丢弃");
        return;
      }
      const outText = typeof rawRes === "string" ? rawRes.trim() : String(rawRes || "").trim();
      if (!outText) {
        if (ui && ui.showToast) ui.showToast("自动总结返回为空，未隐藏原楼层", true);
        return;
      }
      const latestApi = resolvePresetApi();
      const latestPreset = latestApi && latestApi.getPreset ? latestApi.getPreset("in_use") : curPreset;
      if (!isVolumesModuleEnabled(latestPreset && latestPreset.prompts) || !loadMemoryPrefs().autoVolumeEnabled) {
        return;
      }
      const verifyMsgs = loadAllChatMessagesPlainSafe(chatApi) || [];
      const verifyScan = scanChatVolumes(verifyMsgs);
      const stillEligible = {};
      verifyScan.unrolledFloors.forEach(function (f) { stillEligible[f.messageId] = true; });
      const safeTargetIds = targetIds.filter(function (id) { return Boolean(stillEligible[id]); });
      if (!safeTargetIds.length) return;

      await commitNewVolumeFloor({
        title: plan.title,
        startFloor: safeTargetIds[0],
        endFloor: safeTargetIds[safeTargetIds.length - 1],
        targetMessageIds: safeTargetIds,
        text: extractRecapInnerText(outText),
        hideFloors: true,
        expectedChatId: snapChatId,
        okToast: "已自动总结「" + plan.title + "」，隐藏 " + safeTargetIds.length + " 条原楼层",
      });
    } catch (err) {
      if (!cleaned && ui && ui.showToast) {
        ui.showToast("自动总结失败：" + (err && err.message ? err.message : String(err)), true);
      }
    } finally {
      autoVolumeRunning = false;
    }
  }

  function queueNotesSettlement(hintId) {
    notesQueue = notesQueue.then(async function () {
      if (cleaned) return;
      const enabled = isLiveNotesEnabled();
      if (!enabled) {
        pendingNotesGen = null;
        return;
      }
      const chatApi = resolveChatMessagesApi();
      const target = readLatestAssistantMessage(chatApi, hintId);
      if (!target || !target.text) return;
      const parsed = parseUpdateNotesOps(target.text);
      if (!parsed.hasBlock) return;
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok || !loaded.sessionOpen) return;
      const settleKey = (loaded.chatId || "") + "::" + target.messageId + "::" + parsed.rawBlock;
      if (settleKey === lastSettledNoteMsgKey) return;
      const snap = (pendingNotesGen && pendingNotesGen.chatId === loaded.chatId && Array.isArray(pendingNotesGen.sentSnapshot))
        ? pendingNotesGen.sentSnapshot
        : renderNotesModuleBlock(loaded.store.active).sentSnapshot;
      pendingNotesGen = null;
      lastSettledNoteMsgKey = settleKey;
      const res = applyUpdateNotesToStore(loaded.store, snap, parsed.ops, { source: "ai" });
      if (!res.changed && res.blockedCount === 0) return;
      try {
        await writeChatNotesStoreAndPrompt(res.store, enabled);
        if (!cleaned && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
          memoryTab.refreshMemoryTab();
        }
        if (res.blockedCount > 0 && ui && ui.showToast) {
          ui.showToast("已拦截 " + res.blockedCount + " 条对锁定便笺的改动");
        }
      } catch (e) {}
    });
    return notesQueue;
  }

  async function runDraftTagSanitize(targetIdHint) {
    if (cleaned) return false;
    const chatApi = resolveChatMessagesApi();
    if (!chatApi) return false;
    const target = readLatestAssistantMessage(chatApi, targetIdHint);
    if (!target || !target.text) return false;
    const nextText = sanitizeDraftInnerTags(target.text);
    if (nextText === target.text) return false;
    isSanitizingDraft = true;
    activeSanitizeId = target.messageId;
    beginSelfUpdate();
    try {
      await Promise.resolve(
        chatApi.setChatMessages([{ message_id: target.messageId, message: nextText }], { refresh: "affected" })
      );
      return true;
    } catch (e) {
      return false;
    } finally {
      isSanitizingDraft = false;
      activeSanitizeId = null;
      endSelfUpdate();
    }
  }

  function queueDraftTagSanitize(targetIdHint) {
    if (cleaned) return;
    const hasNumericId = typeof targetIdHint === "number" && isFinite(targetIdHint) && targetIdHint >= 0;
    const key = hasNumericId ? Math.floor(targetIdHint) : "__latest__";
    if (isSanitizingDraft && key === activeSanitizeId) return;
    if (queuedDraftSanitizeIds.has(key)) return;
    queuedDraftSanitizeIds.add(key);
    draftSanitizeQueue = draftSanitizeQueue.then(function () {
      queuedDraftSanitizeIds.delete(key);
      return runDraftTagSanitize(key === "__latest__" ? null : key);
    }).catch(function () {
      queuedDraftSanitizeIds.delete(key);
    });
  }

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
    if (cleaned || isCheckingUpdate || isDownloadingUpdate) return;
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
    if (cleaned) return;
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
    if (cleaned || isCheckingUpdate || isDownloadingUpdate) return;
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
      if (cleaned) return;
      if (res && res.ok) {
        triggerJsonDownload(res.filename, res.text);
        ui.showToast({
          msg: "已开始下载 " + res.filename + "，请在酒馆预设栏导入",
          durationMs: 3600,
        });
      } else {
        const reason = (res && res.error) ? res.error : "网络请求失败";
        ui.showToast({
          msg: "下载失败：" + reason + "，可在「助手设置 → 更新说明」查看日志",
          tone: "error",
          durationMs: 4200,
        });
      }
    } catch (err) {
      if (!cleaned) {
        const errMsg = (err && err.message) ? String(err.message) : "文件保存失败";
        ui.showToast({
          msg: "下载失败：" + errMsg + "，可在「助手设置 → 更新说明」查看日志",
          tone: "error",
          durationMs: 4200,
        });
      }
    } finally {
      isDownloadingUpdate = false;
      if (!cleaned) {
        syncUpdateIndicators(baseVerLabel);
      }
    }
  }

  function toMinAlphaBg(colorStr, minAlpha) {
    const raw = String(colorStr || "").trim();
    const m = raw.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,\/]\s*([\d.]+%?))?\s*\)$/i);
    if (m) {
      const r = Math.round(clampNumber(Number(m[1]), 0, 255));
      const g = Math.round(clampNumber(Number(m[2]), 0, 255));
      const b = Math.round(clampNumber(Number(m[3]), 0, 255));
      let a = 1;
      if (m[4] !== undefined) {
        a = m[4].endsWith("%") ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
      }
      if (!isFinite(a)) a = 1;
      return "rgba(" + r + ", " + g + ", " + b + ", " + Math.max(clampNumber(a, 0, 1), minAlpha).toFixed(2) + ")";
    }
    const hex = normalizeHex(raw);
    if (hex) return hexToRgba(hex, minAlpha);
    return "";
  }

  function syncHostColors() {
    const prevHostBgHex = lastHostBgHex;
    try {
      const rootStyle = hw.getComputedStyle(hd.documentElement);
      const bodyStyle = hw.getComputedStyle(hd.body);
      const fg = bodyStyle.getPropertyValue("--SmartThemeBodyColor").trim() ||
        rootStyle.getPropertyValue("--SmartThemeBodyColor").trim() ||
        bodyStyle.color || "#ece4ea";
      const bg = bodyStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() ||
        rootStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() ||
        bodyStyle.backgroundColor;
      if (fg) rootEl.style.setProperty("--yd-fg", fg);
      if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") {
        rootEl.style.setProperty("--yd-bg", bg);
        const canvasBg = toMinAlphaBg(bg, 0.94);
        const glassBg = toMinAlphaBg(bg, 0.92);
        const modalBg = toMinAlphaBg(bg, 0.96);
        if (canvasBg) rootEl.style.setProperty("--yd-canvas-bg", canvasBg);
        else rootEl.style.removeProperty("--yd-canvas-bg");
        if (glassBg) rootEl.style.setProperty("--yd-glass-bg", glassBg);
        else rootEl.style.removeProperty("--yd-glass-bg");
        if (modalBg) rootEl.style.setProperty("--yd-modal-bg", modalBg);
        else rootEl.style.removeProperty("--yd-modal-bg");
        lastHostBgHex = parseCssColorToHex(bg) || "";
      }
    } catch (e) {}
    if (lastHostBgHex !== prevHostBgHex) {
      applyThemeColors(resolvePanelTheme(lastPanelAccent));
    }
  }

  function applyThemeColors(theme) {
    lastPanelAccent = (theme && theme.accent) || DEFAULT_PANEL_ACCENT;
    const pal = resolveHostPanelPalette(lastPanelAccent, lastHostBgHex);
    rootEl.style.setProperty("--yd-accent", pal.accent);
    rootEl.style.setProperty("--yd-accent-fg", pal.accentFg || "#ffffff");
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
    rootEl.setAttribute("data-yd-accent", lastPanelAccent);
  }

  function applyCardThemeTokens(accentHex) {
    const cfg = loadCardTheme();
    const resolved = resolveCardThemeTokens(cfg, accentHex || lastPanelAccent);
    const serialized = JSON.stringify({ cfg: resolved.config, tokens: resolved.tokens });
    if (serialized !== lastCardThemeJson) {
      lastCardThemeJson = serialized;
      const rootDocStyle = hd.documentElement && hd.documentElement.style;
      if (rootDocStyle && typeof rootDocStyle.setProperty === "function") {
        CARD_TOKEN_NAMES.forEach(function (name) {
          rootDocStyle.setProperty(name, resolved.tokens[name]);
        });
      }
      saveCardTheme(resolved.config, resolved.tokens);
      const chatHost = (hd && typeof hd.getElementById === "function" && hd.getElementById("chat")) || null;
      if (chatHost && typeof chatHost.querySelectorAll === "function") {
        try {
          const frames = chatHost.querySelectorAll("iframe");
          frames.forEach(function (fr) {
            try {
              if (fr && fr.contentWindow && typeof fr.contentWindow.postMessage === "function") {
                fr.contentWindow.postMessage({ type: "yd-card-theme", tokens: resolved.tokens }, "*");
              }
            } catch (e) {}
          });
        } catch (e) {}
      }
    }
    return resolved;
  }

  async function mutatePreset(updaterFn, toastMsg) {
    if (cleaned) return false;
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
      if (cleaned) return false;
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
    if (cleaned || !prof) return false;
    const api = resolvePresetApi();
    if (!api) {
      ui.showToast("未检测到预设接口");
      return false;
    }
    const noun = domain === "feature" ? "功能方案" : "参数方案";
    beginSelfUpdate();
    let presetUpdated = false;
    try {
      const latestStore = profileStore.readDomain(domain);
      const liveList = latestStore.ok && latestStore.profiles.length ? latestStore.profiles : [prof];
      const liveTarget = liveList.find(function (p) { return p.id === prof.id; }) || prof;
      await api.updatePresetWith("in_use", function (p) {
        if (domain === "feature") {
          applyFeatureProfile(p.prompts || [], liveTarget);
        } else {
          applyParamProfile(p, liveTarget.id, liveList);
        }
        return p;
      }, { render: "debounced" });
      presetUpdated = true;
      if (cleaned) return false;
      try {
        await profileStore.mutateDomain(domain, function (profiles) {
          return { profiles: profiles, activeId: liveTarget.id };
        });
      } catch (storeErr) {
        ui.showToast("方案激活状态写入失败：" + (storeErr && storeErr.message ? storeErr.message : String(storeErr)), true);
      }
      if (cleaned) return false;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      ui.showToast("已应用「" + liveTarget.label + "」" + noun);
      return true;
    } catch (err) {
      if (!presetUpdated) {
        ui.showToast("更新失败：" + (err && err.message ? err.message : String(err)));
      }
      return false;
    } finally {
      endSelfUpdate();
    }
  }

  async function updateSchemeProfile(domain, prof) {
    if (cleaned || !prof) return false;
    const api = resolvePresetApi();
    if (!api) {
      ui.showToast("未检测到预设接口");
      return false;
    }
    const noun = domain === "feature" ? "功能方案" : "参数方案";
    let preset;
    try {
      preset = api.getPreset("in_use");
    } catch (err) {
      ui.showToast("读取当前预设失败：" + (err && err.message ? err.message : String(err)), true);
      return false;
    }
    const nextData = domain === "feature"
      ? captureFeatureSnapshot((preset && preset.prompts) || [])
      : readPresetSettings(preset);
    try {
      const out = await profileStore.mutateDomain(domain, function (profiles) {
        const res = domain === "feature"
          ? FEATURE_PROFILE_OPS.update(profiles, prof.id, { snapshot: nextData })
          : PARAM_PROFILE_OPS.update(profiles, prof.id, { settings: nextData });
        return {
          ok: res.ok,
          error: res.error,
          profiles: res.ok ? res.profiles : profiles,
          activeId: res.ok ? prof.id : "",
        };
      });
      if (!out || !out.ok) {
        ui.showToast((out && out.error) || ("更新" + noun + "失败"), true);
        return false;
      }
      if (cleaned) return false;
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
        params: { list: paramRes.profiles, activeId: curAll.params.activeId },
        features: { list: featRes.profiles, activeId: curAll.features.activeId },
      };
    });
    if (cleaned) return { addedFeatures: 0, addedParams: 0 };
    await renderFromPreset({ preserveScroll: true, reposition: false });
    const parts = [];
    if (addedFeatures > 0) parts.push(addedFeatures + " 套功能方案");
    if (addedParams > 0) parts.push(addedParams + " 套参数方案");
    ui.showToast(parts.length ? ("已导入 " + parts.join("、")) : "当前已包含全部默认方案");
    return { addedFeatures: addedFeatures, addedParams: addedParams };
  }

  let releaseNoticeShownInMount = false;
  function openReleaseNotice(opts) {
    if (cleaned || !ui || typeof ui.openReleaseNoticeModal !== "function") return;
    const markSeen = Boolean(opts && opts.markSeenOnClose);
    ui.openReleaseNoticeModal({
      markSeenOnClose: markSeen,
      getMissingCounts: getMissingDefaultCounts,
      onImportDefaults: importMissingDefaultProfiles,
      onDismiss: function () {
        if (!cleaned && typeof PRESET_VERSION === "string" && !/^__/.test(PRESET_VERSION)) {
          saveLastSeenVersion(PRESET_VERSION);
        }
      },
    });
  }

  function maybeShowReleaseNotice() {
    if (cleaned || releaseNoticeShownInMount) return;
    if (typeof PRESET_VERSION !== "string" || /^__/.test(PRESET_VERSION)) return;
    if (loadLastSeenVersion() === PRESET_VERSION) return;
    releaseNoticeShownInMount = true;
    openReleaseNotice({ markSeenOnClose: true });
  }

  async function applyFactoryReset() {
    if (cleaned) return false;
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
      await syncRegexChange({
        tavernUpdater: function (list) {
          return restoreFactoryRegexesInTavernList(list, FACTORY_BASELINE, fallbackPresetScripts);
        },
        presetUpdater: function (preset) {
          applyFactoryResetToPreset(preset, FACTORY_BASELINE);
        },
      });
      if (cleaned) return false;
      if (resolveGlobalVarsApi()) {
        await profileStore.resetToFactory();
        if (cleaned) return false;
      }
      const nextPrefs = resetAssistantPrefs({ open: state.open, activeTab: state.activeTab });
      state.xRatio = nextPrefs.panel.xRatio;
      state.yRatio = nextPrefs.panel.yRatio;
      state.schemeSide = nextPrefs.panel.schemeSide;
      state.schemeYRatio = nextPrefs.panel.schemeYRatio;
      state.collapsedSections = Object.assign({}, nextPrefs.panel.collapsedSections);
      lastCardThemeJson = "";
      if (schemeDrawer) schemeDrawer.close({ restoreFocus: false });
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
    presetSearchSlot.style.display = (ENABLE_PRESET_SEARCH && state.activeTab === "preset") ? "" : "none";
    PANEL_TABS.forEach(function (tab) {
      const btn = tabButtons[tab.key];
      if (!btn) return;
      const active = state.activeTab === tab.key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  async function syncRegexChange(opts) {
    if (cleaned) return;
    const api = resolvePresetApi();
    const regexApi = resolveRegexApi();
    if (!api || !api.updatePresetWith) {
      throw new Error("未检测到预设接口");
    }
    beginSelfUpdate();
    try {
      if (regexApi && regexApi.updateTavernRegexesWith && opts.tavernUpdater) {
        await regexApi.updateTavernRegexesWith(opts.tavernUpdater, { type: "preset", name: "in_use" });
      }
      await api.updatePresetWith("in_use", function (preset) {
        opts.presetUpdater(preset);
        return preset;
      }, { render: "debounced" });
    } finally {
      endSelfUpdate();
    }
  }

  async function renderFromPreset(opts) {
    if (cleaned) return;
    const options = opts || {};
    const preserveScroll = options.preserveScroll !== false;
    const shouldReposition = Boolean(options.reposition);
    syncHostColors();
    const theme = resolvePanelTheme(loadPanelAccent());
    applyThemeColors(theme);
    const api = resolvePresetApi();
    if (!api) {
      if (!lastCardThemeJson) applyCardThemeTokens(theme.accent);
      return;
    }
    let preset;
    try {
      preset = api.getPreset("in_use");
    } catch (e) {
      if (!lastCardThemeJson) applyCardThemeTokens(theme.accent);
      return;
    }
    const prompts = (preset && preset.prompts) || [];
    const loadedName = api.getLoadedPresetName ? api.getLoadedPresetName() : "";
    const baseVerLabel = resolveVersionLabel(preset);
    syncUpdateIndicators(baseVerLabel);
    syncSaveButtonDirty(preset, loadedName, api, false);
    headTitle.title = loadedName ? ("当前酒馆预设：" + loadedName) : "ST-PresetAssistant";

    const cardResolved = applyCardThemeTokens(theme.accent);
    const activeTask = resolveActiveCoreTask(prompts);
    applyPillMeta(activeTask.spec);
    const curNotesEnabled = isNotesModuleEnabled(prompts);
    if (lastSyncedNotesEnabled !== curNotesEnabled) {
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
    if (needsRenderSync && selfUpdateCount === 0 && !isAligningTaskRenders) {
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

    if (tabKey === "params") {
      paramsTab.renderParamsTab(preset);
    } else if (tabKey === "regex") {
      regexTab.renderRegexTab(preset);
    } else if (tabKey === "memory") {
      memoryTab.renderMemoryTab(preset);
    } else if (tabKey === "assistant") {
      assistantTab.renderAssistantTab(theme, baseVerLabel, cardResolved);
    } else {
      presetTab.renderPresetTab(prompts);
    }

    if (schemeDrawer) {
      const curSettings = readPresetSettings(preset);
      const pStore = profileStore.readDomain("param");
      const fStore = profileStore.readDomain("feature");
      const pSel = pStore.ok
        ? resolveDomainSelectionState(pStore.profiles, pStore.activeId, function (prof) {
            return profileMatchesSettings(prof, curSettings);
          })
        : { activeProfile: null, isDirty: false };
      const fSel = fStore.ok
        ? resolveDomainSelectionState(fStore.profiles, fStore.activeId, function (prof) {
            return featureSnapshotMatches(prof.snapshot, prompts);
          })
        : { activeProfile: null, isDirty: false };
      schemeDrawer.sync({
        prompts: prompts,
        settings: curSettings,
        param: {
          store: pStore,
          activeProfile: pSel.activeProfile,
          isDirty: pSel.isDirty,
        },
        feature: {
          store: fStore,
          activeProfile: fSel.activeProfile,
          isDirty: fSel.isDirty,
        },
      });
    }

    if (!preserveScroll) {
      body.scrollTop = 0;
    }
    if (shouldReposition) {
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
    presetSearchSlot: presetSearchSlot,
    contentStage: contentStage,
    head: head,
    headTitle: headTitle,
    verBadge: verBadge,
    body: body,
    toast: toast,
    toastMsgEl: toastMsgEl,
    toastActionBtn: toastActionBtn,
    helpPopover: helpPopover,
    isCleaned: function () { return cleaned; },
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
      return Boolean(schemeDrawer && schemeDrawer.close({ restoreFocus: true }));
    },
    syncRegexChange: syncRegexChange,
    switchBackToContinue: switchBackToContinue,
    applyRelativePosition: applyRelativePosition,
    isAutoUpdateEnabled: isAutoUpdateEnabled,
    setAutoUpdateEnabled: setAutoUpdateEnabled,
    isPillEdgeTuckEnabled: isPillEdgeTuckEnabled,
    setPillEdgeTuckEnabled: setPillEdgeTuckEnabled,
    refreshCardTheme: function () {
      const resolved = applyCardThemeTokens(lastPanelAccent);
      if (assistantTab && typeof assistantTab.syncCardAppearance === "function") {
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

  hd.body.appendChild(rootEl);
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
    if (cleaned) return;
    const focusDrawer = Boolean(opts && opts.focusDrawer);
    clearPillTuckTimer();
    untuckPill();
    state.open = true;
    rootEl.classList.add("is-open");
    savePanelState(state);
    renderFromPreset({ preserveScroll: false, reposition: true }).then(function () {
      if (!cleaned && state.open) maybeShowReleaseNotice();
    });
    if (focusDrawer && typeof closeBtn.focus === "function") {
      setTimeout(function () {
        if (!cleaned && state.open) {
          try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (_) {} }
        }
      }, 0);
    }
  }

  function closeDrawer(opts) {
    if (cleaned) return;
    const restoreFocus = Boolean(opts && opts.restoreFocus);
    suppressClickUntil = 0;
    ui.closeAllModals({ silentNotice: true });
    ui.closeHelpPopover();
    state.open = false;
    rootEl.classList.remove("is-open");
    savePanelState(state);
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

  const PANEL_SCROLL_CLASSES = ["yd-body", "yd-scheme-config-list", "yd-modal-body", "yd-floor-list", "yd-help-popover"];
  const scrollResetTargets = new Set();

  function markElementScrolling(el) {
    if (!el || !el.classList || cleaned) return;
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
    if (isSaving || cleaned) return;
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
      if (!cleaned) {
        syncSaveButtonDirty(cur, name, api, true);
        ui.showToast("已保存至酒馆预设：" + name);
      }
    } catch (err) {
      if (!cleaned) ui.showToast("保存预设失败：" + (err && err.message ? err.message : String(err)));
    } finally {
      endSelfUpdate();
      isSaving = false;
      saveBtn.disabled = false;
      saveBtn.textContent = "保存预设";
    }
  });

  function handleResize() {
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
    ? new MutationObserver(syncHostColors)
    : null;
  if (themeObs) {
    themeObs.observe(hd.body, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    themeObs.observe(hd.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  }

  function cleanupPanel() {
    if (cleaned) return;
    cleaned = true;
    clearPillTuckTimer();
    untuckPill();
    queuedDraftSanitizeIds.clear();
    ui.closeAllModals();
    ui.closeHelpPopover();
    ui.resetToastOnCleanup();
    if (schemeDrawer) schemeDrawer.resetView();
    resetTabViews();
    if (presetChangedSub && typeof presetChangedSub.stop === "function") {
      try { presetChangedSub.stop(); } catch (e) {}
    }
    if (recapAutoOffSub && typeof recapAutoOffSub.stop === "function") {
      try { recapAutoOffSub.stop(); } catch (e) {}
    }
    if (notesGenStartSub && typeof notesGenStartSub.stop === "function") {
      try { notesGenStartSub.stop(); } catch (e) {}
    }
    if (volumeButtonSub && typeof volumeButtonSub.stop === "function") {
      try { volumeButtonSub.stop(); } catch (e) {}
    }
    chatEventSubs.forEach(function (sub) {
      if (sub && typeof sub.stop === "function") {
        try { sub.stop(); } catch (e) {}
      }
    });
    chatEventSubs = [];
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
    if (typeof window.$ === "function") {
      try { window.$(window).off("pagehide", cleanupPanel); } catch (e) {}
    }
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
        if (typeof rootDocStyle.removeProperty === "function") {
          rootDocStyle.removeProperty(name);
        } else if (typeof rootDocStyle.setProperty === "function") {
          rootDocStyle.setProperty(name, "");
        }
      });
    }
    if (hw && hw.__ydPanelCleanup === cleanupPanel) {
      try { delete hw.__ydPanelCleanup; } catch (e) { hw.__ydPanelCleanup = undefined; }
    }
  }

  if (hw) hw.__ydPanelCleanup = cleanupPanel;

  const eventsApi = resolveHostEventsApi();
  const hwEvents = eventsApi ? eventsApi.eventOn : null;
  const tev = eventsApi ? eventsApi.tavernEvents : null;
  if (hwEvents && tev && tev.PRESET_CHANGED) {
    presetChangedSub = hwEvents(tev.PRESET_CHANGED, function () {
      if (!cleaned && selfUpdateCount === 0) renderFromPreset({ preserveScroll: true, reposition: false });
    });
  }
  if (hwEvents && tev) {
    [
      "CHAT_CHANGED",
      "MESSAGE_RECEIVED",
      "MESSAGE_UPDATED",
      "MESSAGE_EDITED",
      "MESSAGE_DELETED",
      "MESSAGE_SWIPED",
      "MESSAGE_RENDERED",
    ].forEach(function (evName) {
      if (!tev[evName]) return;
      const sub = hwEvents(tev[evName], function (evArg, evSourceType) {
        const isExtMsgReceived = evName === "MESSAGE_RECEIVED" && evSourceType === "extension";
        if (!cleaned && !isExtMsgReceived && (evName === "MESSAGE_RECEIVED" || evName === "MESSAGE_EDITED" || evName === "MESSAGE_SWIPED")) {
          const hintId = typeof evArg === "number" && isFinite(evArg) && evArg >= 0 ? evArg : null;
          queueDraftTagSanitize(hintId);
        }
        if (!cleaned && !isExtMsgReceived && evName === "MESSAGE_RECEIVED") {
          const noteHintId = typeof evArg === "number" && isFinite(evArg) && evArg >= 0 ? evArg : null;
          queueNotesSettlement(noteHintId);
          queueAutoVolumeCheck();
        }
        if (evName === "CHAT_CHANGED" && !cleaned) {
          pendingNotesGen = null;
          lastSettledNoteMsgKey = "";
          syncNotesPromptForActiveChat();
          if (memoryTab && typeof memoryTab.handleChatChanged === "function") {
            memoryTab.handleChatChanged();
          }
        }
        if (!cleaned && (evName === "CHAT_CHANGED" || evName === "MESSAGE_RECEIVED" || evName === "MESSAGE_UPDATED" || evName === "MESSAGE_EDITED" || evName === "MESSAGE_RENDERED" || evName === "MESSAGE_SWIPED")) {
          enhanceSceneCards();
          enhanceNotesCards();
        }
        if (!cleaned && evName !== "MESSAGE_RENDERED" && (evName === "CHAT_CHANGED" || selfUpdateCount === 0) && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
          memoryTab.refreshMemoryTab();
        }
      });
      if (sub) chatEventSubs.push(sub);
    });
  }
  if (hwEvents && tev && tev.GENERATION_STARTED) {
    notesGenStartSub = hwEvents(tev.GENERATION_STARTED, function () {
      if (cleaned) return;
      const enabled = isLiveNotesEnabled();
      const loaded = readChatNotesStoreSafe();
      if (!loaded.ok || !loaded.sessionOpen) {
        pendingNotesGen = null;
        return;
      }
      if (enabled) {
        const rendered = renderNotesModuleBlock(loaded.store.active);
        pendingNotesGen = { chatId: loaded.chatId, sentSnapshot: rendered.sentSnapshot };
      } else {
        pendingNotesGen = null;
      }
      syncNotesPromptForActiveChat();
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
      volumeButtonSub = scriptBtnApi.eventOn(scriptBtnApi.getButtonEvent("生成总结"), function () {
        if (cleaned || !memoryTab || typeof memoryTab.openGenerateVolumeDialog !== "function") return;
        memoryTab.openGenerateVolumeDialog(null);
      });
    } catch (e) {}
  }
  if (hwEvents && tev && tev.GENERATION_ENDED) {
    recapAutoOffSub = hwEvents(tev.GENERATION_ENDED, function () {
      if (cleaned) return;
      const api = resolvePresetApi();
      if (!api) return;
      try {
        const cur = api.getPreset("in_use");
        const activeTask = resolveActiveCoreTask(cur && cur.prompts);
        if (activeTask && activeTask.spec && activeTask.spec.oneShot) {
          switchBackToContinue("已自动切回「续写故事」，恢复正常续写");
        }
      } catch (e) {}
    });
  }

  window.addEventListener("pagehide", cleanupPanel);
  if (typeof window.$ === "function") {
    try { window.$(window).on("pagehide", cleanupPanel); } catch (e) {}
  }

  enhanceSceneCards();
  enhanceNotesCards();
  schedulePillTuck();
  renderFromPreset({ preserveScroll: false, reposition: true }).then(function () {
    if (!cleaned && state.open) maybeShowReleaseNotice();
  });
  runInitialUpdateCheck();
  return { refresh: renderFromPreset, cleanup: cleanupPanel };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = CoreEngine;
}
root.__YD_CORE_ENGINE__ = CoreEngine;

if (typeof window === "undefined" || typeof document === "undefined") {
  return;
}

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
