import { DEFAULT_PARAM_SETTINGS, MAX_PARAM_PROFILES } from "../core/constants.js";
import { buildParamProfileDetails, clampNumber, computeSchemeHandlePosition, profileMatchesSettings, readPresetSettings, snapSchemeHandlePosition } from "../core/params.js";
import { FEATURE_PROFILE_OPS, PARAM_PROFILE_OPS, resolveDomainSelectionState } from "../core/profiles.js";
import { buildFeatureProfileDetails, captureFeatureSnapshot, featureSnapshotMatches } from "../core/prompts_tasks.js";
import { resolvePresetApi, savePanelState } from "../host/adapters.js";

// In-panel draggable floating scheme trigger and compact centered dropdown toolbox.

function getSchemeDomainNoun(domain) {
  return domain === "feature" ? "功能方案" : "参数方案";
}

function confirmDeleteSchemeProfile(ctx, domain, prof) {
  const noun = getSchemeDomainNoun(domain);
  ctx.ui.openConfirmModal({
    title: "确认删除" + noun,
    message: "确认删除" + noun + "「" + prof.label + "」？当前已开启的设置会保留。",
    confirmLabel: "确认删除",
    cancelLabel: "取消",
    danger: true,
    onConfirm: async function () {
      const ops = domain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
      await ctx.profileStore.mutateDomain(domain, function (profiles, curActiveId) {
        const res = ops.remove(profiles, prof.id);
        if (!res.ok) throw new Error("未找到目标" + noun);
        return {
          profiles: res.profiles,
          activeId: curActiveId === prof.id ? "" : curActiveId,
        };
      });
      if (ctx.isCleaned()) return;
      await ctx.renderFromPreset({ preserveScroll: true, reposition: false });
      ctx.ui.showToast("已删除" + noun + "「" + prof.label + "」");
    },
  });
}

function confirmRestoreSchemeProfile(ctx, domain, prof) {
  const noun = getSchemeDomainNoun(domain);
  ctx.ui.openConfirmModal({
    title: "确认还原方案",
    message: "确认将当前配置还原为" + noun + "「" + prof.label + "」？",
    confirmLabel: "确认还原",
    cancelLabel: "取消",
    onConfirm: async function () {
      await ctx.applySchemeProfile(domain, prof);
    },
  });
}

function buildSchemeToolboxDom(hd, ui) {
  const handleBtn = hd.createElement("button");
  handleBtn.type = "button";
  handleBtn.className = "yd-scheme-handle";
  handleBtn.setAttribute("data-yd-action", "toggle-scheme-drawer");
  handleBtn.setAttribute("data-yd-scheme-side", "right");
  handleBtn.setAttribute("aria-expanded", "false");
  handleBtn.setAttribute("aria-label", "展开方案工具箱");
  handleBtn.title = "方案工具箱（点击展开，按住可上下或左右拖动）";

  const handleIcon = ui.createStrokeIcon(ui.ICON_SPECS.layers);
  handleIcon.classList.add("yd-scheme-handle-icon");
  handleBtn.appendChild(handleIcon);

  const layerEl = hd.createElement("div");
  layerEl.className = "yd-scheme-layer";
  layerEl.setAttribute("data-yd-scheme-drawer", "true");
  layerEl.setAttribute("data-yd-scheme-side", "right");
  layerEl.ariaHidden = "true";
  layerEl.setAttribute("aria-hidden", "true");

  const maskEl = hd.createElement("div");
  maskEl.className = "yd-scheme-mask";
  maskEl.setAttribute("data-yd-scheme-mask", "true");

  const sheetEl = hd.createElement("div");
  sheetEl.className = "yd-scheme-sheet";
  sheetEl.setAttribute("role", "dialog");
  sheetEl.setAttribute("aria-modal", "true");
  sheetEl.setAttribute("aria-label", "方案工具箱");
  sheetEl.tabIndex = -1;

  // Header
  const sheetHead = hd.createElement("div");
  sheetHead.className = "yd-scheme-head";
  const titleWrap = hd.createElement("div");
  titleWrap.className = "yd-scheme-title-wrap";
  const titleEl = hd.createElement("span");
  titleEl.className = "yd-scheme-title";
  titleEl.setAttribute("data-yd-scheme-title", "true");
  const countEl = hd.createElement("span");
  countEl.className = "yd-sec-count";
  countEl.setAttribute("data-yd-scheme-count", "true");
  const helpBtn = hd.createElement("button");
  helpBtn.type = "button";
  helpBtn.className = "yd-help-btn";
  helpBtn.textContent = "?";
  helpBtn.title = "查看方案说明";
  helpBtn.setAttribute("aria-label", "方案说明");
  helpBtn.setAttribute("data-yd-help-toggle", "feature_profiles");
  titleWrap.appendChild(titleEl);
  titleWrap.appendChild(countEl);
  titleWrap.appendChild(helpBtn);

  const sheetCloseBtn = hd.createElement("button");
  sheetCloseBtn.type = "button";
  sheetCloseBtn.className = "yd-icon-btn is-icon-only";
  sheetCloseBtn.setAttribute("data-yd-action", "close-scheme-drawer");
  sheetCloseBtn.title = "收起方案工具箱";
  sheetCloseBtn.setAttribute("aria-label", "收起方案工具箱");
  sheetCloseBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));

  sheetHead.appendChild(titleWrap);
  sheetHead.appendChild(sheetCloseBtn);

  // Controls: Row 1 native <select> dropdown (no status badge), Row 2 five icon buttons
  const controlsEl = hd.createElement("div");
  controlsEl.className = "yd-scheme-controls";

  const selectEl = hd.createElement("select");
  selectEl.className = "yd-select yd-scheme-select";
  selectEl.setAttribute("data-yd-scheme-select", "true");
  selectEl.setAttribute("aria-label", "选择方案");

  const toolbarEl = hd.createElement("div");
  toolbarEl.className = "yd-scheme-toolbar";

  function makeIconBtn(action, iconSpec, label, extraCls) {
    const btn = hd.createElement("button");
    btn.type = "button";
    btn.className = "yd-scheme-icon-btn" + (extraCls ? (" " + extraCls) : "");
    btn.setAttribute("data-yd-action", action);
    btn.setAttribute("aria-label", label);
    btn.title = label;
    btn.appendChild(ui.createStrokeIcon(iconSpec));
    return btn;
  }

  const saveBtn = makeIconBtn("save-scheme", ui.ICON_SPECS.save, "保存当前配置到所选方案", "is-primary");
  const saveAsBtn = makeIconBtn("add-custom-profile", ui.ICON_SPECS.plus, "另存为新方案", "");
  const renameBtn = makeIconBtn("rename-profile", ui.ICON_SPECS.pencil, "重命名所选方案", "");
  const restoreBtn = makeIconBtn("restore-scheme", ui.ICON_SPECS.rotateCcw, "还原为所选方案", "");
  const deleteBtn = makeIconBtn("delete-profile", ui.ICON_SPECS.trash, "删除所选方案", "is-danger");

  toolbarEl.appendChild(saveBtn);
  toolbarEl.appendChild(saveAsBtn);
  toolbarEl.appendChild(renameBtn);
  toolbarEl.appendChild(restoreBtn);
  toolbarEl.appendChild(deleteBtn);

  controlsEl.appendChild(selectEl);
  controlsEl.appendChild(toolbarEl);

  const storeErrEl = hd.createElement("div");
  storeErrEl.className = "yd-error-banner yd-scheme-err";
  storeErrEl.setAttribute("data-yd-global-store-error", "true");
  storeErrEl.style.display = "none";

  const emptyEl = hd.createElement("div");
  emptyEl.className = "yd-scheme-empty";
  emptyEl.setAttribute("data-yd-scheme-empty", "true");
  emptyEl.style.display = "none";

  // Always-visible live config with highlighted diffs against selected scheme
  const configBox = hd.createElement("div");
  configBox.className = "yd-scheme-config-box";
  const configHead = hd.createElement("div");
  configHead.className = "yd-scheme-config-head";
  const configTitle = hd.createElement("span");
  configTitle.textContent = "当前配置";
  const diffCountEl = hd.createElement("span");
  diffCountEl.className = "yd-scheme-diff-count";
  diffCountEl.setAttribute("data-yd-scheme-diff-count", "true");
  configHead.appendChild(configTitle);
  configHead.appendChild(diffCountEl);

  const configList = hd.createElement("div");
  configList.className = "yd-scheme-config-list";
  configList.setAttribute("data-yd-scheme-config-list", "true");

  configBox.appendChild(configHead);
  configBox.appendChild(configList);

  sheetEl.appendChild(sheetHead);
  sheetEl.appendChild(controlsEl);
  sheetEl.appendChild(storeErrEl);
  sheetEl.appendChild(emptyEl);
  sheetEl.appendChild(configBox);

  layerEl.appendChild(maskEl);
  layerEl.appendChild(sheetEl);

  return {
    handleBtn: handleBtn,
    layerEl: layerEl,
    maskEl: maskEl,
    sheetEl: sheetEl,
    titleEl: titleEl,
    countEl: countEl,
    helpBtn: helpBtn,
    sheetCloseBtn: sheetCloseBtn,
    selectEl: selectEl,
    saveBtn: saveBtn,
    saveAsBtn: saveAsBtn,
    renameBtn: renameBtn,
    restoreBtn: restoreBtn,
    deleteBtn: deleteBtn,
    storeErrEl: storeErrEl,
    emptyEl: emptyEl,
    configTitle: configTitle,
    diffCountEl: diffCountEl,
    configList: configList,
  };
}

function renderSchemeConfigList(hd, container, diffCountEl, domain, activeProfile, prompts, settings) {
  container.innerHTML = "";
  let diffTotal = 0;

  function appendRow(label, curText, schemeText, isDiff) {
    if (isDiff) diffTotal += 1;
    const row = hd.createElement("div");
    row.className = "yd-scheme-kv-row" + (isDiff ? " is-diff" : "");
    row.setAttribute("data-yd-scheme-cfg-row", label);

    const lbl = hd.createElement("span");
    lbl.className = "yd-scheme-kv-label";
    lbl.textContent = label;

    const valWrap = hd.createElement("div");
    valWrap.className = "yd-scheme-kv-val-wrap";
    const curEl = hd.createElement("span");
    curEl.className = "yd-scheme-kv-val";
    curEl.textContent = curText;
    valWrap.appendChild(curEl);

    if (isDiff) {
      const wantEl = hd.createElement("span");
      wantEl.className = "yd-scheme-kv-orig";
      wantEl.textContent = "方案：" + schemeText;
      valWrap.appendChild(wantEl);
    }

    row.appendChild(lbl);
    row.appendChild(valWrap);
    container.appendChild(row);
  }

  if (domain === "feature") {
    const rows = buildFeatureProfileDetails(activeProfile, prompts);
    rows.forEach(function (r) {
      appendRow(r.group, r.currentText, r.schemeText, r.hasDiff);
    });
  } else {
    const rows = buildParamProfileDetails(activeProfile, settings);
    rows.forEach(function (r) {
      appendRow(r.label, r.currentValue, r.schemeValue, r.diff);
    });
  }

  if (diffTotal > 0) {
    diffCountEl.textContent = diffTotal + " 项不同";
    diffCountEl.style.display = "";
  } else {
    diffCountEl.textContent = "";
    diffCountEl.style.display = "none";
  }
}

function createSchemeDrawer(ctx) {
  const { hd, state, drawer, contentStage } = ctx;
  const { closeHelpPopover, openHelpPopover, showToast, openProfileNameModal } = ctx.ui;
  const { isCleaned, profileStore, applySchemeProfile, updateSchemeProfile } = ctx;

  const dom = buildSchemeToolboxDom(hd, ctx.ui);
  let isOpen = false;
  let activeDomain = "feature";
  let lastPrompts = [];
  let lastSettings = DEFAULT_PARAM_SETTINGS;
  let lastSnapshotState = {
    feature: { store: null, activeProfile: null, isDirty: false },
    param: { store: null, activeProfile: null, isDirty: false },
  };
  let isApplying = false;
  let lastStageMetrics = { w: 360, h: 400 };
  let lastHandleMetrics = { w: 30, h: 30 };
  const HANDLE_MARGIN = 4;

  function resolveTabDomain() {
    return state.activeTab === "params" ? "param" : "feature";
  }

  function getStageMetrics() {
    const cw = contentStage && contentStage.clientWidth;
    const ch = contentStage && contentStage.clientHeight;
    if (cw >= 160 && ch >= 120) {
      lastStageMetrics = { w: cw, h: ch };
      return lastStageMetrics;
    }
    const dw = drawer && drawer.clientWidth;
    const dh = drawer && drawer.clientHeight;
    if (dw >= 160 && dh >= 180) {
      lastStageMetrics = { w: dw, h: Math.max(120, dh - 84) };
      return lastStageMetrics;
    }
    const rect = contentStage && typeof contentStage.getBoundingClientRect === "function"
      ? contentStage.getBoundingClientRect()
      : null;
    if (rect && rect.width >= 160 && rect.height >= 120) {
      lastStageMetrics = { w: rect.width, h: rect.height };
    }
    return lastStageMetrics;
  }

  function getHandleMetrics() {
    const ow = dom.handleBtn && dom.handleBtn.offsetWidth;
    const oh = dom.handleBtn && dom.handleBtn.offsetHeight;
    if (ow >= 20 && oh >= 20 && ow <= 80 && oh <= 80) {
      lastHandleMetrics = { w: ow, h: oh };
      return lastHandleMetrics;
    }
    return lastHandleMetrics;
  }

  function syncSideAttrs(side) {
    const normSide = side === "right" ? "right" : "left";
    dom.handleBtn.setAttribute("data-yd-scheme-side", normSide);
    dom.layerEl.setAttribute("data-yd-scheme-side", normSide);
  }

  function applyHandlePosition() {
    const side = state.schemeSide === "left" ? "left" : "right";
    const yRatio = typeof state.schemeYRatio === "number" ? state.schemeYRatio : 0.88;
    const sm = getStageMetrics();
    const hm = getHandleMetrics();
    const pos = computeSchemeHandlePosition(side, yRatio, sm.w, sm.h, hm.w, hm.h, HANDLE_MARGIN);
    state.schemeSide = pos.side;
    state.schemeYRatio = pos.yRatio;
    dom.handleBtn.style.left = pos.left + "px";
    dom.handleBtn.style.top = pos.top + "px";
    syncSideAttrs(pos.side);
  }

  function renderHandle() {
    const tabKey = state.activeTab;
    const visible = tabKey === "preset" || tabKey === "params";
    drawer.classList.toggle("has-scheme-handle", visible);
    drawer.classList.toggle("is-scheme-open", Boolean(visible && isOpen));
    dom.handleBtn.style.display = visible ? "" : "none";
    if (!visible) return;
    const barDomain = resolveTabDomain();
    const noun = getSchemeDomainNoun(barDomain);
    dom.handleBtn.setAttribute("data-yd-scheme-handle-domain", barDomain);
    dom.handleBtn.setAttribute("aria-expanded", String(isOpen));
    dom.handleBtn.setAttribute("aria-label", (isOpen ? "收起" : "展开") + noun);
    dom.handleBtn.title = (isOpen ? "收起" : "展开") + noun + "（按住可上下或左右拖动）";
    applyHandlePosition();
  }

  function syncSelectOptions(profiles, activeId, storeOk, noun) {
    const desiredSig = JSON.stringify({
      ok: storeOk,
      ids: profiles.map(function (p) { return [p.id, p.label]; }),
    });
    if (dom.selectEl.__ydSig !== desiredSig) {
      dom.selectEl.__ydSig = desiredSig;
      dom.selectEl.innerHTML = "";
      const placeholder = hd.createElement("option");
      placeholder.value = "";
      placeholder.textContent = storeOk
        ? (profiles.length ? "未选定方案" : ("暂无" + noun))
        : "方案存储未就绪";
      dom.selectEl.appendChild(placeholder);
      profiles.forEach(function (prof) {
        const op = hd.createElement("option");
        op.value = prof.id;
        op.textContent = prof.label;
        dom.selectEl.appendChild(op);
      });
    }
    const targetVal = storeOk && activeId ? activeId : "";
    if (dom.selectEl.value !== targetVal) {
      dom.selectEl.value = targetVal;
    }
  }

  function renderSheet() {
    activeDomain = resolveTabDomain();
    const snap = lastSnapshotState[activeDomain] || {};
    const store = snap.store || { ok: false, error: "", profiles: [], activeId: "" };
    const activeProfile = snap.activeProfile || null;
    const activeDirty = Boolean(activeProfile && snap.isDirty);
    const noun = getSchemeDomainNoun(activeDomain);
    const storeReady = Boolean(store.ok);

    dom.titleEl.textContent = noun;
    dom.sheetEl.setAttribute("aria-label", noun);
    dom.helpBtn.setAttribute("data-yd-help-toggle", activeDomain === "feature" ? "feature_profiles" : "profiles");
    dom.helpBtn.title = "查看" + noun + "说明";
    dom.countEl.textContent = storeReady ? (store.profiles.length + " / " + MAX_PARAM_PROFILES) : "未就绪";

    syncSelectOptions(store.profiles, activeProfile ? activeProfile.id : "", storeReady, noun);
    dom.selectEl.disabled = !storeReady || store.profiles.length === 0;
    dom.selectEl.classList.toggle("is-dirty", activeDirty);
    dom.selectEl.title = activeDirty ? "当前配置与所选方案不同" : ("选择" + noun + "后立即切换");

    dom.saveBtn.disabled = !storeReady || !activeProfile || !activeDirty;
    dom.saveAsBtn.disabled = !storeReady || store.profiles.length >= MAX_PARAM_PROFILES;
    dom.renameBtn.disabled = !storeReady || !activeProfile;
    dom.restoreBtn.disabled = !storeReady || !activeProfile || !activeDirty;
    dom.deleteBtn.disabled = !storeReady || !activeProfile;

    dom.saveBtn.title = activeProfile ? (activeDirty ? ("用当前配置覆盖「" + activeProfile.label + "」") : "与当前配置一致") : "请先选中方案";
    dom.restoreBtn.title = activeProfile ? (activeDirty ? ("还原为「" + activeProfile.label + "」") : "与当前配置一致") : "请先选中方案";
    dom.renameBtn.title = activeProfile ? ("重命名「" + activeProfile.label + "」") : "请先选中方案";
    dom.deleteBtn.title = activeProfile ? ("删除「" + activeProfile.label + "」") : "请先选中方案";

    if (!storeReady) {
      dom.storeErrEl.textContent = store.error;
      dom.storeErrEl.style.display = "";
    } else {
      dom.storeErrEl.style.display = "none";
    }

    if (storeReady && store.profiles.length === 0) {
      dom.emptyEl.style.display = "";
      dom.emptyEl.textContent = "暂无" + noun + "，可点击「+」另存当前配置。";
    } else {
      dom.emptyEl.style.display = "none";
    }

    dom.configTitle.textContent = activeDomain === "feature" ? "当前配置" : "当前参数";
    renderSchemeConfigList(hd, dom.configList, dom.diffCountEl, activeDomain, activeProfile, lastPrompts, lastSettings);
  }

  function refreshDomainSnapshot(domain) {
    const store = profileStore.readDomain(domain);
    const sel = !store.ok
      ? { activeProfile: null, isDirty: false }
      : resolveDomainSelectionState(store.profiles, store.activeId, function (prof) {
          return domain === "feature"
            ? featureSnapshotMatches(prof.snapshot, lastPrompts)
            : profileMatchesSettings(prof, lastSettings);
        });
    lastSnapshotState[domain] = { store: store, activeProfile: sel.activeProfile, isDirty: sel.isDirty };
  }

  function sync(data) {
    if (data) {
      if (Array.isArray(data.prompts)) lastPrompts = data.prompts;
      if (data.settings) lastSettings = data.settings;
      if (data.feature) lastSnapshotState.feature = data.feature;
      if (data.param) lastSnapshotState.param = data.param;
    }
    const tabKey = state.activeTab;
    if (isOpen && tabKey !== "preset" && tabKey !== "params") {
      isOpen = false;
      dom.layerEl.classList.remove("is-open");
      dom.layerEl.setAttribute("aria-hidden", "true");
    }
    activeDomain = resolveTabDomain();
    renderHandle();
    if (isOpen) renderSheet();
  }

  function open() {
    if (isCleaned()) return;
    closeHelpPopover();
    activeDomain = resolveTabDomain();
    refreshDomainSnapshot(activeDomain);
    isOpen = true;
    dom.layerEl.classList.add("is-open");
    dom.layerEl.setAttribute("aria-hidden", "false");
    renderHandle();
    renderSheet();
    setTimeout(function () {
      if (!isCleaned() && isOpen && typeof dom.selectEl.focus === "function" && !dom.selectEl.disabled) {
        try { dom.selectEl.focus({ preventScroll: true }); } catch (e) { try { dom.selectEl.focus(); } catch (_) {} }
      }
    }, 0);
  }

  function close(opts) {
    if (!isOpen) return false;
    closeHelpPopover();
    isOpen = false;
    dom.layerEl.classList.remove("is-open");
    dom.layerEl.setAttribute("aria-hidden", "true");
    renderHandle();
    if (opts && opts.restoreFocus && dom.handleBtn.style.display !== "none" && typeof dom.handleBtn.focus === "function") {
      try { dom.handleBtn.focus({ preventScroll: true }); } catch (e) { try { dom.handleBtn.focus(); } catch (_) {} }
    }
    return true;
  }

  // Handle drag/snap
  let isHandleDragging = false;
  let handleDragStartX = 0;
  let handleDragStartY = 0;
  let handleStartLeft = HANDLE_MARGIN;
  let handleStartTop = 0;
  let handleMoved = false;
  let suppressHandleClickUntil = 0;

  function toggleFromHandle() {
    if (isOpen) close({ restoreFocus: true });
    else open();
  }

  dom.handleBtn.addEventListener("pointerdown", function (ev) {
    if (isCleaned() || (ev && typeof ev.button === "number" && ev.button !== 0)) return;
    applyHandlePosition();
    isHandleDragging = true;
    handleDragStartX = Number(ev && ev.clientX) || 0;
    handleDragStartY = Number(ev && ev.clientY) || 0;
    const sm = getStageMetrics();
    const hm = getHandleMetrics();
    const fallback = computeSchemeHandlePosition(state.schemeSide, state.schemeYRatio, sm.w, sm.h, hm.w, hm.h, HANDLE_MARGIN);
    const parsedLeft = parseFloat(dom.handleBtn.style.left);
    const parsedTop = parseFloat(dom.handleBtn.style.top);
    handleStartLeft = isFinite(parsedLeft) ? parsedLeft : fallback.left;
    handleStartTop = isFinite(parsedTop) ? parsedTop : fallback.top;
    handleMoved = false;
    if (ev && ev.pointerId !== undefined) {
      try { dom.handleBtn.setPointerCapture(ev.pointerId); } catch (e) {}
    }
  });

  dom.handleBtn.addEventListener("pointermove", function (ev) {
    if (!isHandleDragging) return;
    const dx = (Number(ev && ev.clientX) || 0) - handleDragStartX;
    const dy = (Number(ev && ev.clientY) || 0) - handleDragStartY;
    const thresh = ev && ev.pointerType === "touch" ? 8 : 5;
    if (Math.abs(dx) > thresh || Math.abs(dy) > thresh) {
      handleMoved = true;
      dom.handleBtn.classList.add("is-dragging");
    }
    if (handleMoved) {
      const sm = getStageMetrics();
      const hm = getHandleMetrics();
      const nextLeft = Math.round(clampNumber(handleStartLeft + dx, HANDLE_MARGIN, Math.max(HANDLE_MARGIN, sm.w - hm.w - HANDLE_MARGIN)));
      const nextTop = Math.round(clampNumber(handleStartTop + dy, HANDLE_MARGIN, Math.max(HANDLE_MARGIN, sm.h - hm.h - HANDLE_MARGIN)));
      dom.handleBtn.style.left = nextLeft + "px";
      dom.handleBtn.style.top = nextTop + "px";
      syncSideAttrs((nextLeft + hm.w / 2) > (sm.w / 2) ? "right" : "left");
    }
  });

  function endHandleDrag(ev) {
    if (!isHandleDragging) return;
    isHandleDragging = false;
    dom.handleBtn.classList.remove("is-dragging");
    suppressHandleClickUntil = Date.now() + 350;
    if (ev && ev.pointerId !== undefined) {
      try { dom.handleBtn.releasePointerCapture(ev.pointerId); } catch (e) {}
    }
    if (handleMoved) {
      const sm = getStageMetrics();
      const hm = getHandleMetrics();
      const curLeft = parseFloat(dom.handleBtn.style.left);
      const curTop = parseFloat(dom.handleBtn.style.top);
      const snapped = snapSchemeHandlePosition(
        isFinite(curLeft) ? curLeft : handleStartLeft,
        isFinite(curTop) ? curTop : handleStartTop,
        sm.w, sm.h, hm.w, hm.h, HANDLE_MARGIN
      );
      state.schemeSide = snapped.side;
      state.schemeYRatio = snapped.yRatio;
      savePanelState(state);
      dom.handleBtn.style.left = snapped.left + "px";
      dom.handleBtn.style.top = snapped.top + "px";
      syncSideAttrs(snapped.side);
    } else {
      toggleFromHandle();
    }
  }

  dom.handleBtn.addEventListener("pointerup", endHandleDrag);
  dom.handleBtn.addEventListener("pointercancel", function () {
    isHandleDragging = false;
    handleMoved = false;
    dom.handleBtn.classList.remove("is-dragging");
    applyHandlePosition();
  });
  dom.handleBtn.addEventListener("click", function () {
    if (Date.now() < suppressHandleClickUntil) return;
    toggleFromHandle();
  });
  dom.maskEl.addEventListener("click", function () { close({ restoreFocus: false }); });
  dom.sheetCloseBtn.addEventListener("click", function () { close({ restoreFocus: true }); });

  // Selecting an option immediately switches & applies (stays open to show updated config)
  dom.selectEl.addEventListener("change", async function () {
    if (isCleaned() || isApplying) return;
    const snap = lastSnapshotState[activeDomain] || {};
    const store = snap.store;
    if (!store || !store.ok) {
      showToast((store && store.error) || "方案存储未就绪", true);
      return;
    }
    const chosenId = dom.selectEl.value;
    if (!chosenId) {
      dom.selectEl.value = snap.activeProfile ? snap.activeProfile.id : "";
      return;
    }
    const targetProf = store.profiles.find(function (p) { return p.id === chosenId; });
    if (!targetProf) return;
    isApplying = true;
    dom.selectEl.disabled = true;
    try {
      await applySchemeProfile(activeDomain, targetProf);
    } finally {
      isApplying = false;
      if (!isCleaned() && isOpen) renderSheet();
    }
  });

  dom.helpBtn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    const snap = lastSnapshotState[activeDomain] || {};
    const topicKey = activeDomain === "feature" ? "feature_profiles" : "profiles";
    const noun = getSchemeDomainNoun(activeDomain);
    openHelpPopover(topicKey, dom.helpBtn, function () {
      return {
        kind: topicKey,
        title: noun,
        store: snap.store,
        activeProfile: snap.activeProfile,
        prompts: lastPrompts,
      };
    }, noun);
  });

  dom.saveBtn.addEventListener("click", async function () {
    if (isCleaned() || isApplying || dom.saveBtn.disabled) return;
    const snap = lastSnapshotState[activeDomain] || {};
    if (!snap.activeProfile || !snap.isDirty) return;
    isApplying = true;
    dom.saveBtn.disabled = true;
    try {
      await updateSchemeProfile(activeDomain, snap.activeProfile);
    } finally {
      isApplying = false;
      if (!isCleaned() && isOpen) renderSheet();
    }
  });

  dom.restoreBtn.addEventListener("click", function () {
    if (isCleaned() || isApplying || dom.restoreBtn.disabled) return;
    const snap = lastSnapshotState[activeDomain] || {};
    if (!snap.activeProfile || !snap.isDirty) return;
    confirmRestoreSchemeProfile(ctx, activeDomain, snap.activeProfile);
  });

  dom.renameBtn.addEventListener("click", function () {
    if (isCleaned() || isApplying || dom.renameBtn.disabled) return;
    const snap = lastSnapshotState[activeDomain] || {};
    if (!snap.store || !snap.store.ok) {
      showToast((snap.store && snap.store.error) || "方案存储未就绪", true);
      return;
    }
    if (!snap.activeProfile) return;
    openProfileNameModal({ domain: activeDomain, mode: "rename", profile: snap.activeProfile });
  });

  dom.deleteBtn.addEventListener("click", function () {
    if (isCleaned() || isApplying || dom.deleteBtn.disabled) return;
    const snap = lastSnapshotState[activeDomain] || {};
    if (!snap.store || !snap.store.ok) {
      showToast((snap.store && snap.store.error) || "方案存储未就绪", true);
      return;
    }
    if (!snap.activeProfile) return;
    confirmDeleteSchemeProfile(ctx, activeDomain, snap.activeProfile);
  });

  dom.saveAsBtn.addEventListener("click", function () {
    const snap = lastSnapshotState[activeDomain] || {};
    if (!snap.store || !snap.store.ok) {
      showToast((snap.store && snap.store.error) || "方案存储未就绪", true);
      return;
    }
    if (snap.store.profiles.length >= MAX_PARAM_PROFILES) {
      showToast(getSchemeDomainNoun(activeDomain) + "最多支持 " + MAX_PARAM_PROFILES + " 个", true);
      return;
    }
    let livePrompts = lastPrompts;
    let liveSettings = lastSettings;
    try {
      const api = resolvePresetApi();
      const livePreset = api && api.getPreset("in_use");
      if (livePreset) {
        if (Array.isArray(livePreset.prompts)) livePrompts = livePreset.prompts;
        liveSettings = readPresetSettings(livePreset);
      }
    } catch (e) {}

    if (activeDomain === "feature") {
      openProfileNameModal({
        domain: "feature",
        mode: "create",
        snapshot: captureFeatureSnapshot(livePrompts),
        prompts: livePrompts,
      });
    } else {
      openProfileNameModal({
        domain: "param",
        mode: "create",
        settings: liveSettings,
      });
    }
  });

  return {
    handleBtn: dom.handleBtn,
    layerEl: dom.layerEl,
    isOpen: function () { return isOpen; },
    getActiveDomain: function () { return activeDomain; },
    applyHandlePosition: applyHandlePosition,
    open: open,
    close: close,
    sync: sync,
    resetView: function () {
      isOpen = false;
      isHandleDragging = false;
      handleMoved = false;
      dom.handleBtn.classList.remove("is-dragging");
      drawer.classList.remove("has-scheme-handle", "is-scheme-open");
      dom.layerEl.classList.remove("is-open");
      dom.layerEl.setAttribute("aria-hidden", "true");
    },
  };
}

export { createSchemeDrawer };
