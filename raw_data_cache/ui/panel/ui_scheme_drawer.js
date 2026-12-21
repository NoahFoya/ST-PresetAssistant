// In-panel left/right draggable floating scheme icon and tab-decoupled single-domain drawer.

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
    message: "确认删除" + noun + "「" + prof.label + "」？当前已开启的设置会保留。",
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

function buildSchemeDrawerDom(hd, ui) {
  const handleBtn = hd.createElement("button");
  handleBtn.type = "button";
  handleBtn.className = "yd-scheme-handle";
  handleBtn.setAttribute("data-yd-action", "toggle-scheme-drawer");
  handleBtn.setAttribute("data-yd-scheme-side", "right");
  handleBtn.setAttribute("aria-expanded", "false");
  handleBtn.setAttribute("aria-label", "展开方案管理器");
  handleBtn.title = "方案管理器（点击展开，按住可上下或左右拖动）";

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
  sheetEl.setAttribute("aria-label", "方案管理器");
  sheetEl.tabIndex = -1;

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

  function makeToolBtn(label, action, extraCls, titleText) {
    const btn = hd.createElement("button");
    btn.type = "button";
    btn.className = "yd-scheme-tool-btn" + (extraCls ? (" " + extraCls) : "");
    btn.setAttribute("data-yd-action", action);
    btn.textContent = label;
    btn.title = titleText;
    return btn;
  }

  const headActions = hd.createElement("div");
  headActions.className = "yd-scheme-head-actions";
  const saveAsBtn = makeToolBtn("+ 另存为", "add-custom-profile", "is-head-create", "将当前配置另存为新方案");

  const sheetCloseBtn = hd.createElement("button");
  sheetCloseBtn.type = "button";
  sheetCloseBtn.className = "yd-icon-btn is-icon-only";
  sheetCloseBtn.setAttribute("data-yd-action", "close-scheme-drawer");
  sheetCloseBtn.title = "收起方案管理器";
  sheetCloseBtn.setAttribute("aria-label", "收起方案管理器");
  sheetCloseBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));

  headActions.appendChild(saveAsBtn);
  headActions.appendChild(sheetCloseBtn);
  sheetHead.appendChild(titleWrap);
  sheetHead.appendChild(headActions);

  // Contextual dirty bar: only visible when active scheme differs from current live config.
  const statusCard = hd.createElement("div");
  statusCard.className = "yd-scheme-status-card is-clean";
  statusCard.setAttribute("data-yd-scheme-status-card", "true");

  const statusInfo = hd.createElement("div");
  statusInfo.className = "yd-scheme-status-info";
  const statusNameEl = hd.createElement("span");
  statusNameEl.className = "yd-scheme-status-name";
  statusNameEl.setAttribute("data-yd-scheme-active-name", "true");
  const statusBadgeEl = hd.createElement("span");
  statusBadgeEl.className = "yd-scheme-active-pill";
  statusBadgeEl.setAttribute("data-yd-scheme-status-badge", "true");
  statusBadgeEl.style.display = "none";
  statusInfo.appendChild(statusNameEl);
  statusInfo.appendChild(statusBadgeEl);

  const dirtyActions = hd.createElement("div");
  dirtyActions.className = "yd-scheme-dirty-actions";
  const restoreBtn = makeToolBtn("还原", "restore-scheme", "", "还原为所选方案保存的配置");
  const saveBtn = makeToolBtn("保存方案", "save-scheme", "is-primary", "用当前配置覆盖所选方案");
  dirtyActions.appendChild(restoreBtn);
  dirtyActions.appendChild(saveBtn);

  statusCard.appendChild(statusInfo);
  statusCard.appendChild(dirtyActions);

  const overviewCard = hd.createElement("div");
  overviewCard.className = "yd-scheme-overview is-collapsed";
  overviewCard.setAttribute("data-yd-scheme-overview", "true");
  const overviewToggle = hd.createElement("button");
  overviewToggle.type = "button";
  overviewToggle.className = "yd-scheme-overview-toggle";
  overviewToggle.setAttribute("data-yd-action", "toggle-scheme-overview");
  overviewToggle.setAttribute("aria-expanded", "false");
  const overviewTitle = hd.createElement("span");
  overviewTitle.textContent = "当前已启用";
  const overviewChev = hd.createElement("span");
  overviewChev.className = "yd-scheme-overview-chev";
  overviewChev.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.chevronDown));
  overviewToggle.appendChild(overviewTitle);
  overviewToggle.appendChild(overviewChev);
  const overviewBody = hd.createElement("div");
  overviewBody.className = "yd-scheme-overview-body";
  overviewBody.setAttribute("data-yd-scheme-overview-body", "true");
  overviewCard.appendChild(overviewToggle);
  overviewCard.appendChild(overviewBody);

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
  const footNoteEl = hd.createElement("span");
  footNoteEl.className = "yd-scheme-foot-note";
  footNoteEl.textContent = "跨预设通用";
  footNoteEl.title = "方案跨预设通用；改动预设请点顶栏「保存预设」";
  const footActions = hd.createElement("div");
  footActions.className = "yd-scheme-foot-actions";
  const renameBtn = makeToolBtn("改名", "rename-profile", "is-ghost", "重命名当前选中方案");
  const deleteBtn = makeToolBtn("删除", "delete-profile", "is-ghost is-danger", "删除当前选中方案");
  footActions.appendChild(renameBtn);
  footActions.appendChild(deleteBtn);
  footEl.appendChild(footNoteEl);
  footEl.appendChild(footActions);

  sheetEl.appendChild(sheetHead);
  sheetEl.appendChild(statusCard);
  sheetEl.appendChild(overviewCard);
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
    titleEl: titleEl,
    countEl: countEl,
    helpBtn: helpBtn,
    sheetCloseBtn: sheetCloseBtn,
    statusCard: statusCard,
    statusNameEl: statusNameEl,
    statusBadgeEl: statusBadgeEl,
    saveBtn: saveBtn,
    saveAsBtn: saveAsBtn,
    restoreBtn: restoreBtn,
    renameBtn: renameBtn,
    deleteBtn: deleteBtn,
    overviewCard: overviewCard,
    overviewToggle: overviewToggle,
    overviewTitle: overviewTitle,
    overviewBody: overviewBody,
    storeErrEl: storeErrEl,
    listWrap: listWrap,
    emptyEl: emptyEl,
  };
}

function renderOverviewContent(hd, container, domain, prompts, settings) {
  container.innerHTML = "";
  function appendGroupTitle(text) {
    const t = hd.createElement("div");
    t.className = "yd-scheme-kv-section-title";
    t.textContent = text;
    container.appendChild(t);
  }
  function appendKvRow(label, valueText) {
    const row = hd.createElement("div");
    row.className = "yd-scheme-kv-row";
    const lbl = hd.createElement("span");
    lbl.className = "yd-scheme-kv-label";
    lbl.textContent = label;
    const val = hd.createElement("span");
    val.className = "yd-scheme-kv-val";
    val.textContent = valueText;
    row.appendChild(lbl);
    row.appendChild(val);
    container.appendChild(row);
  }

  if (domain === "feature") {
    const ov = buildEnabledFeaturesOverview(prompts);
    appendGroupTitle("随方案切换");
    if (!ov.managed.length) {
      appendKvRow("状态", "当前未开启任何选项");
    } else {
      const list = hd.createElement("div");
      list.className = "yd-scheme-kv-list";
      ov.managed.forEach(function (g) {
        const row = hd.createElement("div");
        row.className = "yd-scheme-kv-row";
        const lbl = hd.createElement("span");
        lbl.className = "yd-scheme-kv-label";
        lbl.textContent = g.group;
        const val = hd.createElement("span");
        val.className = "yd-scheme-kv-val";
        val.textContent = g.labels.join("、");
        row.appendChild(lbl);
        row.appendChild(val);
        list.appendChild(row);
      });
      container.appendChild(list);
    }
    appendGroupTitle("不随方案切换");
    if (!ov.core.length) {
      appendKvRow("状态", "当前未开启任何选项");
    } else {
      const list = hd.createElement("div");
      list.className = "yd-scheme-kv-list";
      ov.core.forEach(function (g) {
        const row = hd.createElement("div");
        row.className = "yd-scheme-kv-row";
        const lbl = hd.createElement("span");
        lbl.className = "yd-scheme-kv-label";
        lbl.textContent = g.group;
        const val = hd.createElement("span");
        val.className = "yd-scheme-kv-val";
        val.textContent = g.labels.join("、");
        row.appendChild(lbl);
        row.appendChild(val);
        list.appendChild(row);
      });
      container.appendChild(list);
    }
  } else {
    const ov = buildParamSettingsOverview(settings);
    appendGroupTitle("随方案切换（11 项）");
    const mList = hd.createElement("div");
    mList.className = "yd-scheme-kv-list";
    ov.managed.forEach(function (it) {
      const row = hd.createElement("div");
      row.className = "yd-scheme-kv-row";
      const lbl = hd.createElement("span");
      lbl.className = "yd-scheme-kv-label";
      lbl.textContent = it.label;
      const val = hd.createElement("span");
      val.className = "yd-scheme-kv-val";
      val.textContent = it.value;
      row.appendChild(lbl);
      row.appendChild(val);
      mList.appendChild(row);
    });
    container.appendChild(mList);

    appendGroupTitle("不随方案切换");
    const iList = hd.createElement("div");
    iList.className = "yd-scheme-kv-list";
    ov.independent.forEach(function (it) {
      const row = hd.createElement("div");
      row.className = "yd-scheme-kv-row";
      const lbl = hd.createElement("span");
      lbl.className = "yd-scheme-kv-label";
      lbl.textContent = it.label;
      const val = hd.createElement("span");
      val.className = "yd-scheme-kv-val";
      val.textContent = it.value;
      row.appendChild(lbl);
      row.appendChild(val);
      iList.appendChild(row);
    });
    container.appendChild(iList);
  }
}

function renderProfileDetailBody(hd, container, domain, prof, prompts, settings) {
  container.innerHTML = "";
  if (domain === "feature") {
    const rows = buildFeatureProfileDetails(prof, prompts);
    if (!rows.length) {
      const note = hd.createElement("div");
      note.className = "yd-scheme-detail-note";
      note.textContent = "该方案未开启任何可切换选项，且与当前一致。";
      container.appendChild(note);
      return;
    }
    rows.forEach(function (r) {
      const rowEl = hd.createElement("div");
      rowEl.className = "yd-scheme-kv-row";
      const lbl = hd.createElement("span");
      lbl.className = "yd-scheme-kv-label";
      lbl.textContent = r.group;
      const tags = hd.createElement("div");
      tags.className = "yd-scheme-detail-tags";
      r.items.forEach(function (it) {
        const tag = hd.createElement("span");
        tag.className = "yd-scheme-detail-tag" + (it.status === "diff" ? " is-diff" : "");
        tag.textContent = it.note ? (it.label + "（" + it.note + "）") : it.label;
        tags.appendChild(tag);
      });
      rowEl.appendChild(lbl);
      rowEl.appendChild(tags);
      container.appendChild(rowEl);
    });
  } else {
    const rows = buildParamProfileDetails(prof, settings);
    rows.forEach(function (r) {
      const rowEl = hd.createElement("div");
      rowEl.className = "yd-scheme-kv-row";
      const lbl = hd.createElement("span");
      lbl.className = "yd-scheme-kv-label";
      lbl.textContent = r.label;
      const val = hd.createElement("span");
      val.className = "yd-scheme-kv-val" + (r.diff ? " is-diff" : "");
      val.textContent = r.diff ? (r.value + "（当前 " + r.currentValue + "）") : r.value;
      rowEl.appendChild(lbl);
      rowEl.appendChild(val);
      container.appendChild(rowEl);
    });
  }
}

function createSchemeRowController(ctx, domain, prof, handlers) {
  const { hd, ui } = ctx;
  const cardEl = hd.createElement("div");
  cardEl.className = "yd-scheme-row-card";
  cardEl.setAttribute("data-yd-profile-row", prof.id);

  const rowEl = hd.createElement("div");
  rowEl.className = "yd-scheme-row";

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

  const detailBtn = hd.createElement("button");
  detailBtn.type = "button";
  detailBtn.className = "yd-scheme-detail-btn";
  detailBtn.setAttribute("data-yd-profile-detail", prof.id);
  detailBtn.setAttribute("aria-expanded", "false");
  detailBtn.setAttribute("aria-label", "查看方案详情 " + prof.label);
  detailBtn.title = "展开/收起方案详情（不应用方案）";
  detailBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.chevronDown));

  const detailBody = hd.createElement("div");
  detailBody.className = "yd-scheme-detail-body";
  detailBody.setAttribute("data-yd-profile-detail-body", prof.id);
  detailBody.style.display = "none";

  rowEl.appendChild(btn);
  rowEl.appendChild(detailBtn);
  cardEl.appendChild(rowEl);
  cardEl.appendChild(detailBody);

  const rec = {
    card: cardEl,
    btn: btn,
    detailBtn: detailBtn,
    detailBody: detailBody,
    nameEl: nameEl,
    badgeSlot: badgeSlot,
    metaEl: metaEl,
    prof: prof,
    badgeKey: null,
  };

  btn.addEventListener("click", function () {
    handlers.onSelect(domain, rec.prof);
  });
  detailBtn.addEventListener("click", function (ev) {
    if (ev) ev.stopPropagation();
    handlers.onToggleDetail(domain, rec.prof.id);
  });

  return rec;
}

function syncSchemeRowState(hd, domain, rec, prof, isActive, isDirty, isExpanded, prompts, settings) {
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
  rec.card.classList.toggle("is-active", activeNow);
  rec.card.classList.toggle("is-dirty", dirtyNow);
  rec.card.classList.toggle("is-expanded", Boolean(isExpanded));
  rec.btn.classList.toggle("is-active", activeNow);
  rec.btn.classList.toggle("is-dirty", dirtyNow);

  const badgeState = activeNow ? (dirtyNow ? "dirty" : "active") : "none";
  if (rec.badgeKey !== badgeState) {
    rec.badgeSlot.innerHTML = "";
    if (badgeState !== "none") {
      const curBadge = hd.createElement("span");
      curBadge.className = "yd-scheme-active-pill" + (badgeState === "dirty" ? " is-dirty" : "");
      curBadge.textContent = badgeState === "dirty" ? "与当前不同" : "使用中";
      rec.badgeSlot.appendChild(curBadge);
    }
    rec.badgeKey = badgeState;
  }

  const noun = getSchemeDomainNoun(domain);
  rec.btn.setAttribute("aria-label", "应用" + noun + " " + prof.label);
  rec.btn.title = dirtyNow
    ? ("点击重新应用「" + prof.label + "」，或点「保存方案」覆盖")
    : ("点击应用「" + prof.label + "」");
  rec.detailBtn.setAttribute("aria-expanded", String(Boolean(isExpanded)));
  rec.detailBody.style.display = isExpanded ? "" : "none";
  if (isExpanded) {
    renderProfileDetailBody(hd, rec.detailBody, domain, prof, prompts, settings);
  }
}

function createSchemeDrawer(ctx) {
  const { hd, state, drawer, contentStage } = ctx;
  const { closeHelpPopover, openHelpPopover, showToast, openProfileNameModal, syncChildSequence } = ctx.ui;
  const { isCleaned, profileStore, applySchemeProfile, updateSchemeProfile } = ctx;

  const dom = buildSchemeDrawerDom(hd, ctx.ui);
  let isOpen = false;
  let overviewExpanded = false;
  let expandedIds = { feature: {}, param: {} };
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

  const rowHandlers = {
    onSelect: async function (domain, prof) {
      if (isCleaned() || isApplying) return;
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
    onToggleDetail: function (domain, profId) {
      const map = expandedIds[domain] || (expandedIds[domain] = {});
      map[profId] = !map[profId];
      if (isOpen && activeDomain === domain) renderSheet();
    },
  };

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

  function renderSheet() {
    activeDomain = resolveTabDomain();
    const snap = lastSnapshotState[activeDomain] || {};
    const store = snap.store || { ok: false, error: "", profiles: [], activeId: "" };
    const activeProfile = snap.activeProfile || null;
    const activeDirty = Boolean(activeProfile && snap.isDirty);
    const noun = getSchemeDomainNoun(activeDomain);

    dom.titleEl.textContent = noun;
    dom.sheetEl.setAttribute("aria-label", noun);
    dom.helpBtn.setAttribute("data-yd-help-toggle", activeDomain === "feature" ? "feature_profiles" : "profiles");
    dom.helpBtn.title = "查看" + noun + "说明";
    dom.countEl.textContent = store.ok ? (store.profiles.length + " / " + MAX_PARAM_PROFILES) : "未就绪";

    dom.statusCard.classList.toggle("is-clean", !activeDirty);
    dom.statusNameEl.textContent = activeProfile ? ("当前方案：" + activeProfile.label) : "未选定方案";
    if (activeProfile) {
      dom.statusBadgeEl.style.display = "";
      dom.statusBadgeEl.textContent = activeDirty ? "与当前不同" : "使用中";
      dom.statusBadgeEl.classList.toggle("is-dirty", activeDirty);
    } else {
      dom.statusBadgeEl.style.display = "none";
    }

    const storeReady = Boolean(store.ok);
    dom.saveBtn.disabled = !storeReady || !activeProfile || !activeDirty;
    dom.saveAsBtn.disabled = !storeReady || store.profiles.length >= MAX_PARAM_PROFILES;
    dom.restoreBtn.disabled = !storeReady || !activeProfile || !activeDirty;
    dom.renameBtn.disabled = !storeReady || !activeProfile;
    dom.deleteBtn.disabled = !storeReady || !activeProfile;
    dom.renameBtn.title = activeProfile ? ("重命名「" + activeProfile.label + "」") : "请先选中方案";
    dom.deleteBtn.title = activeProfile ? ("删除「" + activeProfile.label + "」") : "请先选中方案";

    dom.overviewTitle.textContent = activeDomain === "feature" ? "当前已启用" : "当前参数总览";
    dom.overviewCard.classList.toggle("is-collapsed", !overviewExpanded);
    dom.overviewToggle.setAttribute("aria-expanded", String(overviewExpanded));
    if (overviewExpanded) {
      renderOverviewContent(hd, dom.overviewBody, activeDomain, lastPrompts, lastSettings);
    }

    if (!store.ok) {
      dom.storeErrEl.textContent = store.error;
      dom.storeErrEl.style.display = "";
    } else {
      dom.storeErrEl.style.display = "none";
    }

    const domainRecs = itemRecs[activeDomain] || {};
    const domainExpanded = expandedIds[activeDomain] || {};
    const nextRecs = {};
    const desiredEls = [];
    store.profiles.forEach(function (prof) {
      const rec = domainRecs[prof.id] || createSchemeRowController(ctx, activeDomain, prof, rowHandlers);
      const isActive = Boolean(store.ok && activeProfile && activeProfile.id === prof.id);
      syncSchemeRowState(
        hd,
        activeDomain,
        rec,
        prof,
        isActive,
        isActive && activeDirty,
        Boolean(domainExpanded[prof.id]),
        lastPrompts,
        lastSettings
      );
      nextRecs[prof.id] = rec;
      desiredEls.push(rec.card);
    });
    itemRecs[activeDomain] = nextRecs;
    syncChildSequence(dom.listWrap, desiredEls, null, null);

    if (store.profiles.length === 0) {
      dom.listWrap.style.display = "none";
      dom.emptyEl.style.display = "";
      dom.emptyEl.textContent = activeDomain === "feature"
        ? "暂无功能方案，可点「另存为」新建，或在「更新说明」导入默认方案。"
        : "暂无参数方案，可点「另存为」新建，或在「更新说明」导入默认方案。";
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
      if (!isCleaned() && isOpen && typeof dom.sheetCloseBtn.focus === "function") {
        try { dom.sheetCloseBtn.focus({ preventScroll: true }); } catch (e) { try { dom.sheetCloseBtn.focus(); } catch (_) {} }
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
    open();
  }

  dom.handleBtn.addEventListener("pointerdown", function (ev) {
    if (isCleaned()) return;
    if (ev && typeof ev.button === "number" && ev.button !== 0) return;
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

  dom.overviewToggle.addEventListener("click", function () {
    overviewExpanded = !overviewExpanded;
    renderSheet();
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
      overviewExpanded = false;
      expandedIds = { feature: {}, param: {} };
      isHandleDragging = false;
      handleMoved = false;
      dom.handleBtn.classList.remove("is-dragging");
      drawer.classList.remove("has-scheme-handle", "is-scheme-open");
      dom.layerEl.classList.remove("is-open");
      dom.layerEl.setAttribute("aria-hidden", "true");
    },
  };
}
