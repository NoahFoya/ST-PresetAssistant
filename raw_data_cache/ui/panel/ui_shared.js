// Shared panel UI primitives: SVG icons, toast notifications, help popovers, section chrome, and modal shells.
function createUiShared(ctx) {
  const { hw, hd, rootEl, drawer, head, body, toast, toastMsgEl, toastActionBtn, helpPopover } = ctx;

  const { isCleaned, renderFromPreset } = ctx;
  let toastTimer = null;
  let activeToastAction = null;
  let isTaskToastActive = false;
  let isMemoryUndoToastActive = false;
  let activeHelpTopic = null;
  let activeParamProfileModal = null;
  let activeReleaseNoticeModal = null;
  let activeConfirmModal = null;

  function createSvgIcon(viewBox, specs, attrs) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = hd.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("aria-hidden", "true");
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        svg.setAttribute(k, String(attrs[k]));
      });
    }
    specs.forEach(function (spec) {
      const node = hd.createElementNS(svgNS, spec.tag || "path");
      Object.keys(spec).forEach(function (k) {
        if (k !== "tag") node.setAttribute(k, String(spec[k]));
      });
      svg.appendChild(node);
    });
    return svg;
  }

  function createCheckOption(opts) {
    const lbl = hd.createElement("label");
    lbl.className = "yd-check-item";
    const chk = hd.createElement("input");
    chk.type = "checkbox";
    chk.checked = Boolean(opts.checked);
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (k) {
        chk.setAttribute(k, String(opts.attrs[k]));
      });
    }
    chk.addEventListener("change", function () {
      opts.onChange(chk.checked);
    });
    const span = hd.createElement("span");
    span.textContent = opts.label;
    lbl.appendChild(chk);
    lbl.appendChild(span);
    return lbl;
  }

  const ICON_SPECS = {
    pencil: [
      { d: "M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" },
      { d: "m15 5 4 4" },
    ],
    trash: [
      { d: "M3 6h18" },
      { d: "M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" },
      { d: "M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6" },
      { tag: "line", x1: 10, y1: 11, x2: 10, y2: 17 },
      { tag: "line", x1: 14, y1: 11, x2: 14, y2: 17 },
    ],
    close: [
      { d: "M18 6 6 18" },
      { d: "m6 6 12 12" },
    ],
    chevronDown: [
      { d: "m6 9 6 6 6-6" },
    ],
    lock: [
      { tag: "rect", x: 4, y: 11, width: 16, height: 10, rx: 2 },
      { d: "M8 11V7a4 4 0 0 1 8 0v4" },
    ],
    unlock: [
      { tag: "rect", x: 4, y: 11, width: 16, height: 10, rx: 2 },
      { d: "M8 11V7a4 4 0 0 1 7.6-1.7" },
    ],
    layers: [
      { d: "m12 2 9 4.5-9 4.5-9-4.5L12 2Z" },
      { d: "m3 12 9 4.5 9-4.5" },
      { d: "m3 17.5 9 4.5 9-4.5" },
    ],
    externalLink: [
      { d: "M15 3h6v6" },
      { d: "M10 14 21 3" },
      { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" },
    ],
    copy: [
      { tag: "rect", width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 },
      { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" },
    ],
    check: [
      { d: "M20 6 9 17l-5-5" },
    ],
    save: [
      { d: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" },
      { d: "M17 21v-8H7v8" },
      { d: "M7 3v5h8" },
    ],
    plus: [
      { tag: "line", x1: 12, y1: 5, x2: 12, y2: 19 },
      { tag: "line", x1: 5, y1: 12, x2: 19, y2: 12 },
    ],
    rotateCcw: [
      { d: "M3 12a9 9 0 1 0 3-6.7L3 8" },
      { d: "M3 3v5h5" },
    ],
  };

  function createStrokeIcon(specs) {
    return createSvgIcon("0 0 24 24", specs, {
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
  }

  function syncChildSequence(parentEl, desiredNodes, startAfterNode, endBeforeNode) {
    const keep = typeof Set === "function" ? new Set(desiredNodes) : null;
    let cursor = startAfterNode ? startAfterNode.nextSibling : parentEl.firstChild;
    while (cursor && cursor !== endBeforeNode) {
      const next = cursor.nextSibling;
      const match = keep ? keep.has(cursor) : desiredNodes.indexOf(cursor) !== -1;
      if (!match) parentEl.removeChild(cursor);
      cursor = next;
    }
    let slot = startAfterNode ? startAfterNode.nextSibling : parentEl.firstChild;
    for (let i = 0; i < desiredNodes.length; i++) {
      const node = desiredNodes[i];
      if (slot === node) {
        slot = slot.nextSibling;
      } else {
        parentEl.insertBefore(node, slot || endBeforeNode || null);
      }
    }
  }

  function syncHelpButtons() {
    const btns = drawer.querySelectorAll(".yd-help-btn[data-yd-help-toggle]");
    btns.forEach(function (b) {
      const key = b.getAttribute("data-yd-help-toggle");
      const active = activeHelpTopic === key;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-expanded", String(active));
    });
  }

  function closeHelpPopover() {
    if (!activeHelpTopic && !helpPopover.classList.contains("is-open")) return;
    activeHelpTopic = null;
    helpPopover.classList.remove("is-open");
    helpPopover.removeAttribute("data-yd-help-topic");
    syncHelpButtons();
  }

  function openHelpPopover(topicKey, anchorBtn, contextGetter, fallbackTitle) {
    if (activeHelpTopic === topicKey) {
      closeHelpPopover();
      return;
    }
    const ctx = typeof contextGetter === "function" ? contextGetter() : (contextGetter || {});
    const model = buildHelpPopoverModel(topicKey, Object.assign({ title: fallbackTitle || "" }, ctx));
    if (!model || !model.overview || !model.overview.length) return;
    activeHelpTopic = topicKey;
    helpPopover.innerHTML = "";
    helpPopover.scrollTop = 0;
    helpPopover.style.maxHeight = "";
    helpPopover.setAttribute("data-yd-help-topic", topicKey);

    const popHead = hd.createElement("div");
    popHead.className = "yd-help-head";
    const popTitle = hd.createElement("span");
    popTitle.className = "yd-help-title";
    popTitle.textContent = (model.title || "功能") + "说明";
    const popClose = hd.createElement("button");
    popClose.type = "button";
    popClose.className = "yd-help-close";
    popClose.textContent = "×";
    popClose.setAttribute("aria-label", "关闭说明");
    popClose.addEventListener("click", function (ev) {
      ev.stopPropagation();
      closeHelpPopover();
    });
    popHead.appendChild(popTitle);
    popHead.appendChild(popClose);
    helpPopover.appendChild(popHead);

    const overviewEl = hd.createElement("div");
    overviewEl.className = "yd-help-overview";
    model.overview.forEach(function (item) {
      const line = hd.createElement("div");
      const strong = hd.createElement("strong");
      strong.textContent = item.k + "：";
      line.appendChild(strong);
      line.appendChild(hd.createTextNode(item.v));
      overviewEl.appendChild(line);
    });
    helpPopover.appendChild(overviewEl);

    if (model.entries && model.entries.length > 0) {
      const divLine = hd.createElement("div");
      divLine.className = "yd-help-divider";
      helpPopover.appendChild(divLine);

      const subHead = hd.createElement("div");
      subHead.className = "yd-help-subhead";
      const subTitle = hd.createElement("span");
      subTitle.textContent = "选项说明";
      const subCount = hd.createElement("span");
      subCount.textContent = "共 " + model.entries.length + " 项";
      subHead.appendChild(subTitle);
      subHead.appendChild(subCount);
      helpPopover.appendChild(subHead);

      const listEl = hd.createElement("div");
      listEl.className = "yd-help-opts";
      model.entries.forEach(function (ent) {
        const row = hd.createElement("div");
        row.className = "yd-help-opt" + (ent.active ? " is-active" : "");
        const rowHead = hd.createElement("div");
        rowHead.className = "yd-help-opt-head";
        const nameEl = hd.createElement("span");
        nameEl.className = "yd-help-opt-name";
        nameEl.textContent = ent.name;
        rowHead.appendChild(nameEl);
        if (ent.active) {
          const badgeEl = hd.createElement("span");
          badgeEl.className = "yd-help-opt-badge";
          badgeEl.textContent = "启用中";
          rowHead.appendChild(badgeEl);
        }
        row.appendChild(rowHead);
        if (ent.desc) {
          const descEl = hd.createElement("div");
          descEl.className = "yd-help-opt-desc";
          descEl.textContent = ent.desc;
          row.appendChild(descEl);
        }
        listEl.appendChild(row);
      });
      helpPopover.appendChild(listEl);
    }

    helpPopover.style.visibility = "hidden";
    helpPopover.classList.add("is-open");
    const dRect = drawer.getBoundingClientRect();
    const bRect = anchorBtn.getBoundingClientRect();
    const maxPopW = Math.min(316, Math.max(180, (dRect.width || 360) - 20));
    helpPopover.style.width = maxPopW + "px";
    const popH = helpPopover.scrollHeight || helpPopover.offsetHeight || 120;
    const pos = computePopoverPosition(bRect, dRect, maxPopW, popH, 10);
    helpPopover.style.left = pos.left + "px";
    helpPopover.style.top = pos.top + "px";
    helpPopover.style.width = pos.width + "px";
    if (pos.maxHeight) helpPopover.style.maxHeight = pos.maxHeight + "px";
    helpPopover.setAttribute("data-yd-placement", pos.placement);
    helpPopover.style.visibility = "visible";
    syncHelpButtons();
  }

  function hideToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    activeToastAction = null;
    isTaskToastActive = false;
    isMemoryUndoToastActive = false;
    toast.classList.remove("show", "is-error", "is-warn", "has-action");
    toastActionBtn.style.display = "none";
  }

  toastActionBtn.addEventListener("click", function () {
    const fn = activeToastAction;
    hideToast();
    if (typeof fn === "function") fn();
  });

  function showToast(msgOrOpts, isError) {
    if (isCleaned()) return;
    const opts = (msgOrOpts && typeof msgOrOpts === "object")
      ? msgOrOpts
      : { msg: msgOrOpts, tone: isError ? "error" : "info" };
    const tone = opts.tone || "info";
    const hasAction = Boolean(opts.actionLabel && typeof opts.onAction === "function");
    toastMsgEl.textContent = String(opts.msg || "");
    toast.classList.toggle("is-error", tone === "error");
    toast.classList.toggle("is-warn", tone === "warn");
    toast.classList.toggle("has-action", hasAction);
    if (hasAction) {
      toastActionBtn.textContent = opts.actionLabel;
      toastActionBtn.style.display = "";
      activeToastAction = opts.onAction;
    } else {
      toastActionBtn.style.display = "none";
      activeToastAction = null;
    }
    isTaskToastActive = Boolean(opts.isTaskToast);
    isMemoryUndoToastActive = Boolean(opts.isMemoryUndoToast);
    toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    const duration = typeof opts.durationMs === "number"
      ? opts.durationMs
      : (tone === "error" ? 3400 : 2200);
    toastTimer = setTimeout(hideToast, duration);
  }

  function resetToastOnCleanup() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    activeToastAction = null;
    isTaskToastActive = false;
    isMemoryUndoToastActive = false;
  }

  function buildHelpHead(secEl, titleText, topicKey, badgeText, extraRightNodes, headOpts) {
    const opts = headOpts || {};
    const items = topicKey && HELP_TOPICS[topicKey];
    const hasRightBtns = Boolean(extraRightNodes && extraRightNodes.length);
    const hasRuleBadge = Boolean(opts.ruleBadge);
    const hasRight = hasRightBtns || hasRuleBadge;
    if (!items && !badgeText && !hasRight) {
      const t = hd.createElement("div");
      t.className = "yd-sec-title";
      t.textContent = titleText;
      secEl.appendChild(t);
      return null;
    }

    const headRow = hd.createElement("div");
    headRow.className = "yd-sec-head";

    const headLeft = hd.createElement("div");
    headLeft.className = "yd-sec-head-left";

    const tEl = hd.createElement("span");
    tEl.className = "yd-sec-title";
    tEl.textContent = titleText;
    headLeft.appendChild(tEl);

    if (items) {
      const isOpen = activeHelpTopic === topicKey;
      const helpBtn = hd.createElement("button");
      helpBtn.type = "button";
      helpBtn.className = "yd-help-btn" + (isOpen ? " is-active" : "");
      helpBtn.textContent = "?";
      helpBtn.title = "查看" + titleText + "说明与选项详解";
      helpBtn.setAttribute("aria-label", titleText + "说明");
      helpBtn.setAttribute("aria-expanded", String(isOpen));
      helpBtn.setAttribute("data-yd-help-toggle", topicKey);
      headLeft.appendChild(helpBtn);

      helpBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openHelpPopover(topicKey, helpBtn, opts.getContext, titleText);
      });
    }

    if (badgeText) {
      const countEl = hd.createElement("span");
      countEl.className = "yd-sec-count";
      countEl.textContent = badgeText;
      headLeft.appendChild(countEl);
    }

    headRow.appendChild(headLeft);
    if (hasRight) {
      const headRight = hd.createElement("div");
      headRight.className = "yd-sec-head-right";
      if (hasRuleBadge) {
        const ruleEl = hd.createElement("span");
        ruleEl.className = "yd-sec-rule" + (opts.ruleTone === "required" ? " is-required" : "");
        ruleEl.setAttribute("data-yd-rule-badge", opts.ruleTone || "multi");
        ruleEl.textContent = opts.ruleBadge;
        headRight.appendChild(ruleEl);
      }
      if (hasRightBtns) {
        extraRightNodes.forEach(function (node) {
          headRight.appendChild(node);
        });
      }
      headRow.appendChild(headRight);
    }

    secEl.appendChild(headRow);
    return headRow;
  }

  function renderSection(titleText, buildFn, containerClass, helpTopicKey, sectionOpts) {
    const opts = sectionOpts || {};
    const sec = hd.createElement("div");
    sec.className = "yd-sec";
    buildHelpHead(sec, titleText, helpTopicKey || null, "", null, opts.headOpts || null);
    const wrap = hd.createElement("div");
    wrap.className = (containerClass || "yd-chips") + " yd-sec-body";
    sec.appendChild(wrap);
    buildFn(wrap, sec);
    const hostEl = opts.parentEl || body;
    hostEl.appendChild(sec);
    return sec;
  }

  function createEditorField(labelText, controlEl, hintText) {
    const f = hd.createElement("div");
    f.className = "yd-field";
    const lbl = hd.createElement("label");
    lbl.className = "yd-field-label";
    lbl.textContent = labelText;
    f.appendChild(lbl);
    f.appendChild(controlEl);
    if (hintText) {
      const hint = hd.createElement("div");
      hint.className = "yd-field-hint";
      hint.textContent = hintText;
      f.appendChild(hint);
    }
    return f;
  }

  function createModalShell(opts) {
    const prevFocus = hd.activeElement;
    const backdrop = hd.createElement("div");
    backdrop.className = "yd-modal-backdrop" + (opts.isConfirm ? " is-confirm" : "");
    backdrop.setAttribute("data-yd-modal", opts.modalKey || "modal");

    const modal = hd.createElement("div");
    modal.className = "yd-modal" + (opts.isConfirm ? " is-confirm" : "");
    modal.setAttribute("role", opts.role || "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.tabIndex = -1;

    const head = hd.createElement("div");
    head.className = "yd-modal-head";
    const titleEl = hd.createElement("div");
    titleEl.className = "yd-modal-title";
    titleEl.textContent = opts.title || "";
    const closeX = hd.createElement("button");
    closeX.type = "button";
    closeX.className = "yd-icon-btn is-icon-only";
    closeX.appendChild(createStrokeIcon(ICON_SPECS.close));
    closeX.title = "关闭";
    closeX.setAttribute("aria-label", "关闭弹窗");
    head.appendChild(titleEl);
    head.appendChild(closeX);

    const modalBody = hd.createElement("div");
    modalBody.className = "yd-modal-body";
    const foot = hd.createElement("div");
    foot.className = "yd-modal-foot";

    modal.appendChild(head);
    modal.appendChild(modalBody);
    modal.appendChild(foot);
    backdrop.appendChild(modal);

    let closed = false;
    function close() {
      if (closed) return;
      closed = true;
      backdrop.remove();
      if (typeof opts.onClose === "function") opts.onClose();
      if (prevFocus && typeof prevFocus.focus === "function" && hd.contains(prevFocus)) {
        try { prevFocus.focus({ preventScroll: true }); } catch (e) { try { prevFocus.focus(); } catch (_) {} }
      }
    }

    closeX.addEventListener("click", close);
    backdrop.addEventListener("click", function (ev) {
      if (ev.target === backdrop) close();
    });

    rootEl.appendChild(backdrop);
    return {
      backdrop: backdrop,
      modal: modal,
      body: modalBody,
      foot: foot,
      close: close,
      focusEl: function (el) {
        setTimeout(function () {
          if (!closed && el && typeof el.focus === "function") {
            try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (_) {} }
          }
        }, 0);
      },
    };
  }

  function closeConfirmModal() {
    if (activeConfirmModal) activeConfirmModal.close();
  }

  function closeMemoryConfirmModal() {
    if (activeConfirmModal && activeConfirmModal.isMemoryConfirm) activeConfirmModal.close();
  }


  function closeParamProfileModal() {
    if (activeParamProfileModal) activeParamProfileModal.close();
  }

  function closeReleaseNoticeModal(silentDismiss) {
    if (activeReleaseNoticeModal) activeReleaseNoticeModal.close(silentDismiss);
  }

  function openReleaseNoticeModal(opts) {
    closeHelpPopover();
    closeReleaseNoticeModal(true);
    const options = opts || {};
    const notice = (typeof RELEASE_NOTICE === "object" && RELEASE_NOTICE) ? RELEASE_NOTICE : {
      version: PRESET_VERSION,
      title: "更新说明 · v" + PRESET_VERSION,
      highlights: [],
    };
    let dismissed = false;
    function fireDismissOnce() {
      if (dismissed || !options.markSeenOnClose) return;
      dismissed = true;
      if (typeof options.onDismiss === "function") options.onDismiss();
    }

    const shell = createModalShell({
      title: notice.title || ("更新说明 · v" + PRESET_VERSION),
      role: "dialog",
      modalKey: "release-notice",
      isConfirm: true,
      onClose: function () {
        if (activeReleaseNoticeModal === controller) activeReleaseNoticeModal = null;
        if (!controller.silentDismiss) fireDismissOnce();
      },
    });

    const listEl = hd.createElement("ul");
    listEl.className = "yd-notice-list";
    (Array.isArray(notice.highlights) ? notice.highlights : []).forEach(function (txt) {
      const li = hd.createElement("li");
      li.textContent = String(txt || "");
      listEl.appendChild(li);
    });
    shell.body.appendChild(listEl);

    const importBox = hd.createElement("div");
    importBox.className = "yd-notice-import-box";
    importBox.setAttribute("data-yd-notice-import-box", "true");
    const importText = hd.createElement("span");
    importText.className = "yd-notice-import-text";
    const importBtn = hd.createElement("button");
    importBtn.type = "button";
    importBtn.className = "yd-btn-sm";
    importBtn.setAttribute("data-yd-action", "import-default-profiles");
    importBtn.textContent = "导入缺失默认方案";
    importBox.appendChild(importText);
    importBox.appendChild(importBtn);
    shell.body.appendChild(importBox);

    function syncMissingState() {
      const counts = typeof options.getMissingCounts === "function"
        ? options.getMissingCounts()
        : { ok: false, features: 0, params: 0, error: "" };
      if (!counts || !counts.ok) {
        importBox.style.display = "";
        importText.textContent = (counts && counts.error) ? counts.error : "未检测到酒馆助手，暂无法导入默认方案。";
        importBtn.style.display = "none";
        return;
      }
      const totalMissing = (counts.features || 0) + (counts.params || 0);
      if (totalMissing === 0) {
        importBox.style.display = "none";
        importBtn.style.display = "none";
        return;
      }
      importBox.style.display = "";
      importText.textContent = "发现未导入的默认方案，不影响已有方案。";
      importBtn.textContent = "导入默认方案";
      importBtn.style.display = "";
    }
    syncMissingState();

    importBtn.addEventListener("click", async function () {
      if (importBtn.disabled || typeof options.onImportDefaults !== "function") return;
      importBtn.disabled = true;
      try {
        await options.onImportDefaults();
        if (!isCleaned()) syncMissingState();
      } catch (err) {
        showToast("导入默认方案失败：" + (err && err.message ? err.message : String(err)), true);
      } finally {
        importBtn.disabled = false;
      }
    });

    const changelogLink = hd.createElement("a");
    changelogLink.className = "yd-notice-changelog-link";
    changelogLink.href = GITHUB_CHANGELOG_URL;
    changelogLink.target = "_blank";
    changelogLink.rel = "noopener noreferrer";
    changelogLink.setAttribute("data-yd-action", "open-changelog");
    changelogLink.textContent = "详细更新日志";
    changelogLink.appendChild(createStrokeIcon(ICON_SPECS.externalLink));
    shell.foot.appendChild(changelogLink);

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const okBtn = hd.createElement("button");
    okBtn.type = "button";
    okBtn.className = "yd-btn-primary";
    okBtn.setAttribute("data-yd-action", "release-notice-ok");
    okBtn.textContent = "知道了";
    okBtn.addEventListener("click", function () {
      shell.close();
    });
    rightBtns.appendChild(okBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      silentDismiss: false,
      close: function (silent) {
        if (silent) controller.silentDismiss = true;
        shell.close();
      },
    };
    activeReleaseNoticeModal = controller;
    shell.focusEl(okBtn);
    return controller;
  }

  function openProfileNameModal(opts) {
    closeHelpPopover();
    closeParamProfileModal();
    const options = opts || {};
    const domain = options.domain === "feature" ? "feature" : "param";
    const noun = domain === "feature" ? "功能方案" : "参数方案";
    const isRename = options.mode === "rename" && options.profile;
    const targetProf = options.profile || null;
    const curSettings = options.settings || DEFAULT_PARAM_SETTINGS;
    const curSnapshot = options.snapshot || {};
    const curPrompts = options.prompts || [];

    const shell = createModalShell({
      title: isRename ? ("重命名" + noun + "：" + targetProf.label) : ("新增自定义" + noun),
      role: "dialog",
      modalKey: "param-profile",
      isConfirm: true,
      onClose: function () {
        if (activeParamProfileModal === controller) activeParamProfileModal = null;
      },
    });

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-profile-error", "true");
    errBanner.style.display = "none";
    shell.body.appendChild(errBanner);

    const card = hd.createElement("div");
    card.className = "yd-param-card";

    const nameInput = hd.createElement("input");
    nameInput.type = "text";
    nameInput.className = "yd-input";
    nameInput.maxLength = MAX_PARAM_PROFILE_NAME_LEN;
    nameInput.value = isRename ? targetProf.label : "";
    nameInput.placeholder = domain === "feature" ? "例如：古风长文重度思考" : "例如：我的长文慢节奏";
    nameInput.setAttribute("data-yd-profile-name-input", "true");
    const createHint = domain === "feature"
      ? ("将保存当前配置：" + formatFeatureProfileSummary({ snapshot: curSnapshot }, curPrompts))
      : ("将保存当前配置：" + formatParamProfileSummary({ settings: curSettings }));
    card.appendChild(createEditorField(
      "方案名称",
      nameInput,
      isRename
        ? "只修改名称，不改动方案内容。"
        : createHint
    ));
    shell.body.appendChild(card);

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-chip";
    cancelBtn.setAttribute("data-yd-action", "profile-modal-cancel");
    cancelBtn.textContent = "取消";
    cancelBtn.addEventListener("click", shell.close);

    const okBtn = hd.createElement("button");
    okBtn.type = "button";
    okBtn.className = "yd-btn-primary";
    okBtn.setAttribute("data-yd-action", "profile-modal-save");
    okBtn.textContent = isRename ? "保存名称" : "保存方案";

    let submitting = false;
    async function submit() {
      if (submitting) return;
      submitting = true;
      okBtn.disabled = true;
      errBanner.style.display = "none";
      errBanner.textContent = "";
      try {
        const profileStore = ctx.profileStore;
        if (!profileStore || typeof profileStore.mutateDomain !== "function") {
          throw new Error("方案存储接口未就绪");
        }
        const ops = domain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
        const rawData = domain === "feature" ? curSnapshot : curSettings;
        const out = await profileStore.mutateDomain(domain, function (profiles, curActive) {
          const res = isRename
            ? ops.update(profiles, targetProf.id, { label: nameInput.value })
            : ops.create(profiles, nameInput.value, rawData);
          if (!res.ok) {
            throw new Error(res.error || "保存失败");
          }
          return {
            profile: res.profile,
            profiles: res.profiles,
            activeId: isRename ? curActive : res.profile.id,
          };
        });
        shell.close();
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        const savedLabel = out && out.profile ? out.profile.label : nameInput.value.trim();
        showToast(isRename ? ("已重命名为「" + savedLabel + "」") : ("已保存" + noun + "「" + savedLabel + "」"));
      } catch (err) {
        const msg = err && err.message ? err.message : String(err);
        errBanner.textContent = msg;
        errBanner.style.display = "block";
        showToast(msg, true);
      } finally {
        submitting = false;
        okBtn.disabled = false;
      }
    }

    okBtn.addEventListener("click", submit);
    nameInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        submit();
      }
    });

    rightBtns.appendChild(cancelBtn);
    rightBtns.appendChild(okBtn);
    shell.foot.appendChild(rightBtns);

    const controller = { close: shell.close, isMemoryConfirm: Boolean(opts && opts.isMemoryConfirm) };
    activeParamProfileModal = controller;
    shell.focusEl(nameInput);
    return controller;
  }

  function openConfirmModal(opts) {
    closeHelpPopover();
    closeConfirmModal();
    const shell = createModalShell({
      title: opts.title || "请确认操作",
      role: "alertdialog",
      modalKey: "confirm",
      isConfirm: true,
      onClose: function () {
        if (activeConfirmModal === controller) activeConfirmModal = null;
      },
    });

    const msgEl = hd.createElement("div");
    msgEl.className = "yd-confirm-msg";
    msgEl.textContent = opts.message || "";
    shell.body.appendChild(msgEl);

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-confirm-error", "true");
    errBanner.style.display = "none";
    shell.body.appendChild(errBanner);

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-chip";
    cancelBtn.setAttribute("data-yd-action", "confirm-cancel");
    cancelBtn.textContent = opts.cancelLabel || "取消";
    cancelBtn.addEventListener("click", shell.close);

    const okBtn = hd.createElement("button");
    okBtn.type = "button";
    okBtn.className = opts.danger ? "yd-btn-danger" : "yd-btn-primary";
    okBtn.setAttribute("data-yd-action", "confirm-ok");
    okBtn.textContent = opts.confirmLabel || "确认";
    okBtn.addEventListener("click", async function () {
      if (okBtn.disabled) return;
      okBtn.disabled = true;
      cancelBtn.disabled = true;
      errBanner.style.display = "none";
      errBanner.textContent = "";
      try {
        if (typeof opts.onConfirm === "function") await opts.onConfirm();
        shell.close();
      } catch (err) {
        const msg = err && err.message ? err.message : String(err);
        errBanner.textContent = msg;
        errBanner.style.display = "block";
        showToast(msg, true);
        okBtn.disabled = false;
        cancelBtn.disabled = false;
      }
    });

    rightBtns.appendChild(cancelBtn);
    rightBtns.appendChild(okBtn);
    shell.foot.appendChild(rightBtns);

    const controller = { close: shell.close, isMemoryConfirm: Boolean(opts && opts.isMemoryConfirm) };
    activeConfirmModal = controller;
    shell.focusEl(cancelBtn);
    return controller;
  }

  const sharedModalHelpers = {
    ICON_SPECS: ICON_SPECS,
    createStrokeIcon: createStrokeIcon,
    createCheckOption: createCheckOption,
    closeHelpPopover: closeHelpPopover,
    showToast: showToast,
    createEditorField: createEditorField,
    createModalShell: createModalShell,
    openConfirmModal: openConfirmModal,
  };
  const regexModals = createRegexModals(ctx, sharedModalHelpers);
  const memoryModals = createMemoryModals(ctx, sharedModalHelpers);
  const closeRegexModal = regexModals.closeRegexModal;
  const openRegexDeleteConfirm = regexModals.openRegexDeleteConfirm;
  const openRegexModal = regexModals.openRegexModal;
  const closeMemoryModal = memoryModals.closeMemoryModal;
  const openMemoryModal = memoryModals.openMemoryModal;
  const openNoteItemModal = memoryModals.openNoteItemModal;
  const openVolumeModal = memoryModals.openVolumeModal;

  function closeAllModals(opts) {
    const silentNotice = Boolean(opts && opts.silentNotice);
    closeConfirmModal();
    closeMemoryModal();
    closeParamProfileModal();
    closeReleaseNoticeModal(silentNotice);
    closeRegexModal();
    if (typeof ctx.closeSchemeDrawer === "function") {
      ctx.closeSchemeDrawer();
    }
  }

  function closeTopModalOnEsc() {
    if (activeConfirmModal) { closeConfirmModal(); return true; }
    const activeMemoryModal = memoryModals.getActiveModal();
    if (activeMemoryModal) {
      if (typeof activeMemoryModal.handleEsc === "function" && activeMemoryModal.handleEsc()) {
        return true;
      }
      closeMemoryModal();
      return true;
    }
    if (activeReleaseNoticeModal) { closeReleaseNoticeModal(false); return true; }
    if (activeParamProfileModal) { closeParamProfileModal(); return true; }
    if (regexModals.getActiveModal()) { closeRegexModal(); return true; }
    if (activeHelpTopic) { closeHelpPopover(); return true; }
    if (typeof ctx.closeSchemeDrawerOnEsc === "function" && ctx.closeSchemeDrawerOnEsc()) {
      return true;
    }
    return false;
  }

  async function copyTextToClipboard(text) {
    const value = String(text || "");
    if (!value) return false;
    const nav = (hw && hw.navigator) || (typeof navigator !== "undefined" ? navigator : null);
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === "function") {
      try {
        await nav.clipboard.writeText(value);
        return true;
      } catch (e) {}
    }
    try {
      const ta = hd.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.opacity = "0";
      (hd.body || hd.documentElement).appendChild(ta);
      if (typeof ta.select === "function") ta.select();
      const ok = typeof hd.execCommand === "function" && hd.execCommand("copy");
      ta.remove();
      if (ok) return true;
    } catch (e) {}
    return false;
  }

  function createSearchFilterBar(opts) {
    const cfg = opts || {};
    const wrap = hd.createElement("div");
    wrap.className = "yd-search-bar";
    if (cfg.scope) wrap.setAttribute("data-yd-search-bar", cfg.scope);
    const input = hd.createElement("input");
    input.type = "text";
    input.className = "yd-search-input";
    input.placeholder = cfg.placeholder || "搜索…";
    input.setAttribute("aria-label", cfg.ariaLabel || cfg.placeholder || "搜索筛选");
    if (cfg.scope) input.setAttribute("data-yd-search-input", cfg.scope);
    input.value = String(cfg.initialValue || "");

    const clearBtn = hd.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "yd-search-clear";
    clearBtn.textContent = "×";
    clearBtn.title = "清空筛选";
    clearBtn.setAttribute("aria-label", "清空筛选");
    if (cfg.scope) clearBtn.setAttribute("data-yd-search-clear", cfg.scope);
    clearBtn.style.display = input.value ? "" : "none";

    function notify(val) {
      clearBtn.style.display = val ? "" : "none";
      if (typeof cfg.onChange === "function") cfg.onChange(val);
    }
    input.addEventListener("input", function () {
      notify(input.value);
    });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && input.value) {
        ev.preventDefault();
        ev.stopPropagation();
        input.value = "";
        notify("");
      }
    });
    clearBtn.addEventListener("click", function () {
      input.value = "";
      notify("");
      if (typeof input.focus === "function") input.focus();
    });

    wrap.appendChild(input);
    wrap.appendChild(clearBtn);
    return {
      el: wrap,
      input: input,
      clearBtn: clearBtn,
      setValue: function (val) {
        const next = String(val || "");
        if (input.value !== next) input.value = next;
        clearBtn.style.display = next ? "" : "none";
      },
      clear: function () {
        input.value = "";
        notify("");
      },
    };
  }

  function createSearchEmptyState(msg, onClear) {
    const box = hd.createElement("div");
    box.className = "yd-search-empty";
    box.setAttribute("data-yd-search-empty", "true");
    const txt = hd.createElement("span");
    txt.textContent = msg || "未找到匹配内容。";
    const btn = hd.createElement("button");
    btn.type = "button";
    btn.className = "yd-btn-sm";
    btn.textContent = "清空筛选";
    btn.addEventListener("click", function () {
      if (typeof onClear === "function") onClear();
    });
    box.appendChild(txt);
    box.appendChild(btn);
    return box;
  }

  return {
    ICON_SPECS: ICON_SPECS,
    createSvgIcon: createSvgIcon,
    createStrokeIcon: createStrokeIcon,
    createCheckOption: createCheckOption,
    syncChildSequence: syncChildSequence,
    createSearchFilterBar: createSearchFilterBar,
    createSearchEmptyState: createSearchEmptyState,
    copyTextToClipboard: copyTextToClipboard,
    hideToast: hideToast,
    showToast: showToast,
    isTaskToastActive: function () { return isTaskToastActive; },
    isMemoryUndoToastActive: function () { return isMemoryUndoToastActive; },
    resetToastOnCleanup: resetToastOnCleanup,
    hasActiveHelpTopic: function () { return Boolean(activeHelpTopic); },
    syncHelpButtons: syncHelpButtons,
    closeHelpPopover: closeHelpPopover,
    openHelpPopover: openHelpPopover,
    buildHelpHead: buildHelpHead,
    renderSection: renderSection,
    createEditorField: createEditorField,
    createModalShell: createModalShell,
    closeConfirmModal: closeConfirmModal,
    closeMemoryConfirmModal: closeMemoryConfirmModal,
    closeRegexModal: closeRegexModal,
    closeMemoryModal: closeMemoryModal,
    closeParamProfileModal: closeParamProfileModal,
    closeReleaseNoticeModal: closeReleaseNoticeModal,
    closeAllModals: closeAllModals,
    closeTopModalOnEsc: closeTopModalOnEsc,
    openProfileNameModal: openProfileNameModal,
    openReleaseNoticeModal: openReleaseNoticeModal,
    openConfirmModal: openConfirmModal,
    openRegexDeleteConfirm: openRegexDeleteConfirm,
    openRegexModal: openRegexModal,
    openMemoryModal: openMemoryModal,
    openNoteItemModal: openNoteItemModal,
    openVolumeModal: openVolumeModal,
  };
}
