// In-panel left/right draggable floating scheme icon and matching side-slide drawer for Feature & Model Param Profiles.

function getSchemeDomainNoun(domain) {
  return domain === "feature" ? "功能方案" : "参数方案";
}

function buildSchemeItemSummary(domain, prof, prompts) {
  return domain === "feature"
    ? formatFeatureProfileSummary(prof, prompts)
    : formatParamProfileSummary(prof);
}

function confirmDeleteSchemeProfile(ctx, domain, prof, afterDelete) {
  const noun = getSchemeDomainNoun(domain);
  ctx.ui.openConfirmModal({
    title: "确认删除" + noun,
    message: "确认删除" + noun + "「" + prof.label + "」？该操作会将其从酒馆全局存储中移除，不影响当前已生效的配置。",
    confirmLabel: "确认删除",
    cancelLabel: "取消",
    danger: true,
    onConfirm: async function () {
      const ops = domain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
      const out = await ctx.profileStore.mutateDomain(domain, function (profiles, curActiveId) {
        const res = ops.remove(profiles, prof.id);
        if (!res.ok) throw new Error("未找到目标" + noun);
        return {
          profiles: res.profiles,
          activeId: curActiveId === prof.id ? "" : curActiveId,
        };
      });
      if (ctx.isCleaned()) return;
      if (typeof afterDelete === "function") afterDelete(out);
      await ctx.renderFromPreset({ preserveScroll: true, reposition: false });
      ctx.ui.showToast("已删除" + noun + "「" + prof.label + "」");
    },
  });
}

function buildSchemeDrawerDom(hd, ui) {
  const handleBtn = hd.createElement("button");
  handleBtn.type = "button";
  handleBtn.className = "yd-scheme-handle";
  handleBtn.setAttribute("data-yd-action", "toggle-scheme-drawer");
  handleBtn.setAttribute("data-yd-scheme-side", "right");
  handleBtn.setAttribute("aria-expanded", "false");
  handleBtn.setAttribute("aria-label", "展开方案抽屉");
  handleBtn.title = "方案管理（点击展开，按住可上下或左右拖动）";

  const handleIcon = ui.createStrokeIcon(ui.ICON_SPECS.layers);
  handleIcon.classList.add("yd-scheme-handle-icon");
  const handleDot = hd.createElement("span");
  handleDot.className = "yd-scheme-handle-dot";
  handleDot.setAttribute("aria-hidden", "true");
  handleBtn.appendChild(handleIcon);
  handleBtn.appendChild(handleDot);

  const layerEl = hd.createElement("div");
  layerEl.className = "yd-scheme-layer";
  layerEl.setAttribute("data-yd-scheme-drawer", "true");
  layerEl.setAttribute("data-yd-scheme-side", "right");
  layerEl.setAttribute("aria-hidden", "true");

  const maskEl = hd.createElement("div");
  maskEl.className = "yd-scheme-mask";
  maskEl.setAttribute("data-yd-scheme-mask", "true");

  const sheetEl = hd.createElement("div");
  sheetEl.className = "yd-scheme-sheet";
  sheetEl.setAttribute("role", "dialog");
  sheetEl.setAttribute("aria-modal", "true");
  sheetEl.setAttribute("aria-label", "方案管理抽屉");
  sheetEl.tabIndex = -1;

  const sheetHead = hd.createElement("div");
  sheetHead.className = "yd-scheme-head";

  const segWrap = hd.createElement("div");
  segWrap.className = "yd-scheme-seg";
  segWrap.setAttribute("role", "tablist");
  segWrap.setAttribute("aria-label", "方案类型");

  const featureSegBtn = hd.createElement("button");
  featureSegBtn.type = "button";
  featureSegBtn.className = "yd-scheme-seg-btn";
  featureSegBtn.setAttribute("role", "tab");
  featureSegBtn.setAttribute("data-yd-scheme-domain", "feature");
  featureSegBtn.textContent = "功能方案";

  const paramSegBtn = hd.createElement("button");
  paramSegBtn.type = "button";
  paramSegBtn.className = "yd-scheme-seg-btn";
  paramSegBtn.setAttribute("role", "tab");
  paramSegBtn.setAttribute("data-yd-scheme-domain", "param");
  paramSegBtn.textContent = "参数方案";

  segWrap.appendChild(featureSegBtn);
  segWrap.appendChild(paramSegBtn);

  const sheetCloseBtn = hd.createElement("button");
  sheetCloseBtn.type = "button";
  sheetCloseBtn.className = "yd-icon-btn is-icon-only";
  sheetCloseBtn.setAttribute("data-yd-action", "close-scheme-drawer");
  sheetCloseBtn.title = "收起方案抽屉";
  sheetCloseBtn.setAttribute("aria-label", "收起方案抽屉");
  sheetCloseBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));

  sheetHead.appendChild(segWrap);
  sheetHead.appendChild(sheetCloseBtn);

  const subBar = hd.createElement("div");
  subBar.className = "yd-scheme-subbar";

  const subLeft = hd.createElement("div");
  subLeft.className = "yd-scheme-subbar-left";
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
  subLeft.appendChild(countEl);
  subLeft.appendChild(helpBtn);

  const manageBtn = hd.createElement("button");
  manageBtn.type = "button";
  manageBtn.className = "yd-mini-link";
  manageBtn.setAttribute("data-yd-action", "toggle-profile-manage");
  manageBtn.textContent = "管理";

  subBar.appendChild(subLeft);
  subBar.appendChild(manageBtn);

  const storeErrEl = hd.createElement("div");
  storeErrEl.className = "yd-error-banner yd-scheme-err";
  storeErrEl.setAttribute("data-yd-global-store-error", "true");
  storeErrEl.style.display = "none";

  const listWrap = hd.createElement("div");
  listWrap.className = "yd-scheme-list";
  listWrap.setAttribute("data-yd-scheme-list", "true");

  const emptyEl = hd.createElement("div");
  emptyEl.className = "yd-scheme-empty";
  emptyEl.setAttribute("data-yd-scheme-empty", "true");

  const footEl = hd.createElement("div");
  footEl.className = "yd-scheme-foot";
  const addBtn = hd.createElement("button");
  addBtn.type = "button";
  addBtn.className = "yd-btn-primary yd-scheme-add";
  addBtn.setAttribute("data-yd-action", "add-custom-profile");
  addBtn.textContent = "+ 新建当前方案";
  addBtn.title = "将当前受管配置另存为方案（写入酒馆全局存储，跨预设版本共享）";
  footEl.appendChild(addBtn);

  sheetEl.appendChild(sheetHead);
  sheetEl.appendChild(subBar);
  sheetEl.appendChild(storeErrEl);
  sheetEl.appendChild(listWrap);
  sheetEl.appendChild(emptyEl);
  sheetEl.appendChild(footEl);

  layerEl.appendChild(maskEl);
  layerEl.appendChild(sheetEl);

  return {
    handleBtn: handleBtn,
    layerEl: layerEl,
    maskEl: maskEl,
    sheetEl: sheetEl,
    featureSegBtn: featureSegBtn,
    paramSegBtn: paramSegBtn,
    sheetCloseBtn: sheetCloseBtn,
    countEl: countEl,
    helpBtn: helpBtn,
    manageBtn: manageBtn,
    storeErrEl: storeErrEl,
    listWrap: listWrap,
    emptyEl: emptyEl,
    addBtn: addBtn,
  };
}

function createSchemeRowController(ctx, domain, prof, handlers) {
  const { hd, ui } = ctx;
  const rowEl = hd.createElement("div");
  rowEl.className = "yd-scheme-row";
  rowEl.setAttribute("data-yd-profile-row", prof.id);

  const btn = hd.createElement("button");
  btn.type = "button";
  btn.className = "yd-scheme-item";
  btn.setAttribute("data-yd-profile", prof.id);
  btn.setAttribute("data-yd-scheme-item-domain", domain);

  const topRow = hd.createElement("div");
  topRow.className = "yd-scheme-item-top";
  const nameEl = hd.createElement("span");
  nameEl.className = "yd-scheme-item-name";
  nameEl.textContent = prof.label;
  const badgeSlot = hd.createElement("span");
  badgeSlot.className = "yd-scheme-item-badge";
  topRow.appendChild(nameEl);
  topRow.appendChild(badgeSlot);

  const metaEl = hd.createElement("div");
  metaEl.className = "yd-scheme-item-meta";
  btn.appendChild(topRow);
  btn.appendChild(metaEl);

  const updateBtn = hd.createElement("button");
  updateBtn.type = "button";
  updateBtn.className = "yd-mini-link yd-scheme-update-btn";
  updateBtn.setAttribute("data-yd-action", "update-profile");
  updateBtn.setAttribute("data-yd-profile-update", prof.id);
  updateBtn.textContent = "更新";
  updateBtn.title = "使用当前主面板配置覆盖「" + prof.label + "」";
  updateBtn.style.display = "none";

  const actionsWrap = hd.createElement("div");
  actionsWrap.className = "yd-scheme-actions";
  actionsWrap.style.display = "none";

  const renameBtn = hd.createElement("button");
  renameBtn.type = "button";
  renameBtn.className = "yd-icon-action";
  renameBtn.setAttribute("data-yd-action", "rename-profile");
  renameBtn.setAttribute("data-yd-profile-rename", prof.id);
  renameBtn.title = "重命名";
  renameBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.pencil));

  const deleteBtn = hd.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "yd-icon-action is-danger";
  deleteBtn.setAttribute("data-yd-action", "delete-profile");
  deleteBtn.setAttribute("data-yd-profile-delete", prof.id);
  deleteBtn.title = "删除";
  deleteBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.trash));

  actionsWrap.appendChild(renameBtn);
  actionsWrap.appendChild(deleteBtn);

  rowEl.appendChild(btn);
  rowEl.appendChild(updateBtn);
  rowEl.appendChild(actionsWrap);

  const rec = {
    row: rowEl,
    btn: btn,
    updateBtn: updateBtn,
    actionsWrap: actionsWrap,
    renameBtn: renameBtn,
    deleteBtn: deleteBtn,
    nameEl: nameEl,
    badgeSlot: badgeSlot,
    metaEl: metaEl,
    prof: prof,
    badgeKey: null,
  };

  updateBtn.addEventListener("click", function (ev) {
    if (ev) ev.stopPropagation();
    handlers.onUpdate(rec.prof, updateBtn);
  });
  renameBtn.addEventListener("click", function (ev) {
    if (ev) ev.stopPropagation();
    handlers.onRename(domain, rec.prof);
  });
  deleteBtn.addEventListener("click", function (ev) {
    if (ev) ev.stopPropagation();
    handlers.onDelete(domain, rec.prof);
  });
  btn.addEventListener("click", function () {
    handlers.onSelect(domain, rec.prof);
  });

  return rec;
}

function syncSchemeRowState(hd, domain, rec, prof, isActive, isDirty, isManaging, prompts) {
  rec.prof = prof;
  if (rec.nameEl.textContent !== prof.label) {
    rec.nameEl.textContent = prof.label;
  }
  const metaText = buildSchemeItemSummary(domain, prof, prompts);
  if (rec.metaEl.textContent !== metaText) {
    rec.metaEl.textContent = metaText;
  }

  const activeNow = Boolean(isActive);
  const dirtyNow = Boolean(activeNow && isDirty);
  rec.row.classList.toggle("is-active", activeNow);
  rec.row.classList.toggle("is-dirty", dirtyNow);
  rec.btn.classList.toggle("is-active", activeNow);
  rec.btn.classList.toggle("is-dirty", dirtyNow);

  rec.updateBtn.style.display = (dirtyNow && !isManaging) ? "" : "none";
  rec.actionsWrap.style.display = isManaging ? "" : "none";

  const badgeState = activeNow ? (dirtyNow ? "dirty" : "active") : "none";
  if (rec.badgeKey !== badgeState) {
    rec.badgeSlot.innerHTML = "";
    if (badgeState !== "none") {
      const curBadge = hd.createElement("span");
      curBadge.className = "yd-scheme-active-pill" + (badgeState === "dirty" ? " is-dirty" : "");
      curBadge.textContent = badgeState === "dirty" ? "已改" : "使用中";
      rec.badgeSlot.appendChild(curBadge);
    }
    rec.badgeKey = badgeState;
  }

  const noun = getSchemeDomainNoun(domain);
  rec.renameBtn.setAttribute("aria-label", "重命名" + noun + " " + prof.label);
  rec.deleteBtn.setAttribute("aria-label", "删除" + noun + " " + prof.label);
  if (isManaging) {
    rec.btn.setAttribute("aria-label", noun + " " + prof.label);
    rec.btn.title = "点击右侧按钮可重命名或删除，点「完成」返回应用模式";
  } else {
    rec.btn.setAttribute("aria-label", "应用" + noun + " " + prof.label);
    rec.btn.title = dirtyNow
      ? ("「" + prof.label + "」配置已改动，点击重新应用或点右侧「更新」覆写方案")
      : ("点击应用「" + prof.label + "」");
  }
}

function createSchemeDrawer(ctx) {
  const { hd, state, drawer, contentStage } = ctx;
  const { closeHelpPopover, openHelpPopover, showToast, openProfileNameModal, syncChildSequence } = ctx.ui;
  const { isCleaned, profileStore, applySchemeProfile, updateSchemeProfile } = ctx;

  const dom = buildSchemeDrawerDom(hd, ctx.ui);
  let isOpen = false;
  let isManaging = false;
  let activeDomain = "feature";
  let lastPrompts = [];
  let lastSettings = DEFAULT_PARAM_SETTINGS;
  let lastSnapshotState = {
    feature: { store: null, activeProfile: null, isDirty: false },
    param: { store: null, activeProfile: null, isDirty: false },
  };
  let itemRecs = { feature: {}, param: {} };
  let isApplying = false;
  let lastStageMetrics = { w: 360, h: 400 };
  let lastHandleMetrics = { w: 30, h: 30 };
  const HANDLE_MARGIN = 4;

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
    } else if (drawer && typeof drawer.getBoundingClientRect === "function") {
      const dRect = drawer.getBoundingClientRect();
      if (dRect && dRect.width >= 160 && dRect.height >= 180) {
        lastStageMetrics = { w: dRect.width, h: Math.max(120, dRect.height - 84) };
      }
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
    const rect = dom.handleBtn && typeof dom.handleBtn.getBoundingClientRect === "function"
      ? dom.handleBtn.getBoundingClientRect()
      : null;
    if (rect && rect.width >= 20 && rect.height >= 20 && rect.width <= 80 && rect.height <= 80) {
      lastHandleMetrics = { w: rect.width, h: rect.height };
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
    const yRatio = typeof state.schemeYRatio === "number" ? state.schemeYRatio : 0.2;
    const sm = getStageMetrics();
    const hm = getHandleMetrics();
    const pos = computeSchemeHandlePosition(side, yRatio, sm.w, sm.h, hm.w, hm.h, HANDLE_MARGIN);
    state.schemeSide = pos.side;
    state.schemeYRatio = pos.yRatio;
    dom.handleBtn.style.left = pos.left + "px";
    dom.handleBtn.style.top = pos.top + "px";
    syncSideAttrs(pos.side);
  }

  const rowHandlers = {
    onUpdate: async function (prof, updateBtn) {
      if (isCleaned() || isApplying) return;
      isApplying = true;
      updateBtn.disabled = true;
      try {
        await updateSchemeProfile(activeDomain, prof);
      } finally {
        updateBtn.disabled = false;
        isApplying = false;
      }
    },
    onRename: function (domain, prof) {
      if (isCleaned() || isApplying) return;
      const store = (lastSnapshotState[domain] || {}).store;
      if (!store || !store.ok) {
        showToast((store && store.error) || "方案存储未就绪", true);
        return;
      }
      openProfileNameModal({ domain: domain, mode: "rename", profile: prof });
    },
    onDelete: function (domain, prof) {
      if (isCleaned() || isApplying) return;
      const store = (lastSnapshotState[domain] || {}).store;
      if (!store || !store.ok) {
        showToast((store && store.error) || "方案存储未就绪", true);
        return;
      }
      confirmDeleteSchemeProfile(ctx, domain, prof, function (out) {
        if (!out || !out.profiles || !out.profiles.length) {
          isManaging = false;
        }
      });
    },
    onSelect: async function (domain, prof) {
      if (isCleaned() || isApplying || isManaging) return;
      const store = (lastSnapshotState[domain] || {}).store;
      if (!store || !store.ok) {
        showToast((store && store.error) || "方案存储未就绪", true);
        return;
      }
      isApplying = true;
      try {
        const ok = await applySchemeProfile(domain, prof);
        if (ok && !isCleaned()) {
          close({ restoreFocus: false });
        }
      } finally {
        isApplying = false;
      }
    },
  };

  function renderHandle() {
    const tabKey = state.activeTab;
    const visible = tabKey === "preset" || tabKey === "params";
    drawer.classList.toggle("has-scheme-handle", visible);
    drawer.classList.toggle("is-scheme-open", Boolean(visible && isOpen));
    dom.handleBtn.style.display = visible ? "" : "none";
    if (!visible) return;
    const barDomain = tabKey === "params" ? "param" : "feature";
    const snap = lastSnapshotState[barDomain] || {};
    const activeProf = snap.activeProfile || null;
    const isDirty = Boolean(activeProf && snap.isDirty);
    const noun = getSchemeDomainNoun(barDomain);
    dom.handleBtn.classList.toggle("has-active-profile", Boolean(activeProf));
    dom.handleBtn.classList.toggle("is-dirty", isDirty);
    dom.handleBtn.setAttribute("data-yd-scheme-handle-domain", barDomain);
    dom.handleBtn.setAttribute("aria-expanded", String(isOpen));
    dom.handleBtn.setAttribute("aria-label", (isOpen ? "收起" : "展开") + noun + "抽屉");
    dom.handleBtn.title = activeProf
      ? ("当前" + noun + "：" + activeProf.label + (isDirty ? "（已改）" : "") + (isOpen ? "（点击收起）" : "（点击展开，按住可上下或左右拖动）"))
      : ((isOpen ? "收起" : "展开") + noun + "抽屉（按住可上下或左右拖动）");
    applyHandlePosition();
  }

  function renderSheet() {
    const snap = lastSnapshotState[activeDomain] || {};
    const store = snap.store || { ok: false, error: "", profiles: [], activeId: "" };
    const activeProfile = snap.activeProfile || null;
    const activeDirty = Boolean(activeProfile && snap.isDirty);
    if (!store.ok || !store.profiles.length) {
      isManaging = false;
    }
    const noun = getSchemeDomainNoun(activeDomain);

    dom.featureSegBtn.classList.toggle("is-active", activeDomain === "feature");
    dom.featureSegBtn.setAttribute("aria-selected", String(activeDomain === "feature"));
    dom.paramSegBtn.classList.toggle("is-active", activeDomain === "param");
    dom.paramSegBtn.setAttribute("aria-selected", String(activeDomain === "param"));
    dom.sheetEl.classList.toggle("is-managing", isManaging);

    dom.helpBtn.setAttribute("data-yd-help-toggle", activeDomain === "feature" ? "feature_profiles" : "profiles");
    dom.helpBtn.title = "查看" + noun + "说明";
    dom.countEl.textContent = store.ok ? (store.profiles.length + " / " + MAX_PARAM_PROFILES) : "未就绪";

    dom.manageBtn.textContent = isManaging ? "完成" : "管理";
    dom.manageBtn.title = "进入/退出" + noun + "管理模式";
    dom.manageBtn.classList.toggle("is-active", isManaging);
    dom.manageBtn.setAttribute("aria-pressed", String(isManaging));

    if (!store.ok) {
      dom.storeErrEl.textContent = store.error + "（方案仅保存在酒馆助手全局存储，请先安装或启用酒馆助手）";
      dom.storeErrEl.style.display = "";
    } else {
      dom.storeErrEl.style.display = "none";
    }

    const domainRecs = itemRecs[activeDomain] || {};
    const nextRecs = {};
    const desiredEls = [];
    store.profiles.forEach(function (prof) {
      const rec = domainRecs[prof.id] || createSchemeRowController(ctx, activeDomain, prof, rowHandlers);
      const isActive = Boolean(store.ok && activeProfile && activeProfile.id === prof.id);
      syncSchemeRowState(hd, activeDomain, rec, prof, isActive, isActive && activeDirty, isManaging, lastPrompts);
      nextRecs[prof.id] = rec;
      desiredEls.push(rec.row);
    });
    itemRecs[activeDomain] = nextRecs;
    syncChildSequence(dom.listWrap, desiredEls, null, null);

    if (store.profiles.length === 0) {
      dom.listWrap.style.display = "none";
      dom.emptyEl.style.display = "";
      dom.emptyEl.textContent = activeDomain === "feature"
        ? "暂无自定义功能方案，点击下方「+ 新建当前方案」保存当前叙事与人设开关。"
        : "暂无参数方案，点击下方「+ 新建当前方案」或前往「助手设置」恢复出厂默认。";
    } else {
      dom.listWrap.style.display = "";
      dom.emptyEl.style.display = "none";
    }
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
      isManaging = false;
      dom.layerEl.classList.remove("is-open");
      dom.layerEl.setAttribute("aria-hidden", "true");
    }
    renderHandle();
    if (isOpen) renderSheet();
  }

  function open(domainOpt) {
    if (isCleaned()) return;
    closeHelpPopover();
    activeDomain = domainOpt === "param" || domainOpt === "feature"
      ? domainOpt
      : (state.activeTab === "params" ? "param" : "feature");
    refreshDomainSnapshot("feature");
    refreshDomainSnapshot("param");
    isManaging = false;
    isOpen = true;
    dom.layerEl.classList.add("is-open");
    dom.layerEl.setAttribute("aria-hidden", "false");
    renderHandle();
    renderSheet();
    setTimeout(function () {
      if (!isCleaned() && isOpen && typeof dom.sheetCloseBtn.focus === "function") {
        try { dom.sheetCloseBtn.focus({ preventScroll: true }); } catch (e) { try { dom.sheetCloseBtn.focus(); } catch (_) {} }
      }
    }, 0);
  }

  function close(opts) {
    if (!isOpen) return false;
    closeHelpPopover();
    isManaging = false;
    isOpen = false;
    dom.layerEl.classList.remove("is-open");
    dom.layerEl.setAttribute("aria-hidden", "true");
    renderHandle();
    if (opts && opts.restoreFocus && dom.handleBtn.style.display !== "none" && typeof dom.handleBtn.focus === "function") {
      try { dom.handleBtn.focus({ preventScroll: true }); } catch (e) { try { dom.handleBtn.focus(); } catch (_) {} }
    }
    return true;
  }

  function switchDomain(nextDomain) {
    if (activeDomain === nextDomain) return;
    closeHelpPopover();
    isManaging = false;
    activeDomain = nextDomain;
    refreshDomainSnapshot(nextDomain);
    renderSheet();
  }

  function toggleManageMode() {
    const store = (lastSnapshotState[activeDomain] || {}).store;
    const noun = getSchemeDomainNoun(activeDomain);
    if (!isManaging) {
      if (!store || !store.ok) {
        showToast((store && store.error) || "方案存储未就绪", true);
        return;
      }
      if (!store.profiles || !store.profiles.length) {
        showToast("暂无可管理的" + noun);
        return;
      }
    }
    isManaging = !isManaging;
    renderSheet();
    if (!isCleaned() && isManaging) {
      showToast("已开启管理模式，点击右侧按钮可重命名或删除");
    }
  }

  let isHandleDragging = false;
  let handleDragStartX = 0;
  let handleDragStartY = 0;
  let handleStartLeft = HANDLE_MARGIN;
  let handleStartTop = 0;
  let handleMoved = false;
  let suppressHandleClickUntil = 0;

  function toggleFromHandle() {
    if (isOpen) {
      close({ restoreFocus: true });
      return;
    }
    open(state.activeTab === "params" ? "param" : "feature");
  }

  dom.handleBtn.addEventListener("pointerdown", function (ev) {
    if (isCleaned()) return;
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
      const maxLeft = Math.max(HANDLE_MARGIN, sm.w - hm.w - HANDLE_MARGIN);
      const maxTop = Math.max(HANDLE_MARGIN, sm.h - hm.h - HANDLE_MARGIN);
      const nextLeft = Math.round(clampNumber(handleStartLeft + dx, HANDLE_MARGIN, maxLeft));
      const nextTop = Math.round(clampNumber(handleStartTop + dy, HANDLE_MARGIN, maxTop));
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
      const parsedLeft = parseFloat(dom.handleBtn.style.left);
      const parsedTop = parseFloat(dom.handleBtn.style.top);
      const curLeft = isFinite(parsedLeft) ? parsedLeft : handleStartLeft;
      const curTop = isFinite(parsedTop) ? parsedTop : handleStartTop;
      const snapped = snapSchemeHandlePosition(curLeft, curTop, sm.w, sm.h, hm.w, hm.h, HANDLE_MARGIN);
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
  dom.featureSegBtn.addEventListener("click", function () { switchDomain("feature"); });
  dom.paramSegBtn.addEventListener("click", function () { switchDomain("param"); });
  dom.manageBtn.addEventListener("click", toggleManageMode);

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

  dom.addBtn.addEventListener("click", function () {
    const store = (lastSnapshotState[activeDomain] || {}).store;
    if (!store || !store.ok) {
      showToast((store && store.error) || "方案存储未就绪", true);
      return;
    }
    if (store.profiles.length >= MAX_PARAM_PROFILES) {
      showToast(getSchemeDomainNoun(activeDomain) + "最多支持 " + MAX_PARAM_PROFILES + " 个", true);
      return;
    }
    isManaging = false;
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
    switchDomain: switchDomain,
    open: open,
    close: close,
    sync: sync,
    resetView: function () {
      isOpen = false;
      isManaging = false;
      isHandleDragging = false;
      handleMoved = false;
      dom.handleBtn.classList.remove("is-dragging");
      drawer.classList.remove("has-scheme-handle", "is-scheme-open");
      dom.layerEl.classList.remove("is-open");
      dom.layerEl.setAttribute("aria-hidden", "true");
    },
  };
}
