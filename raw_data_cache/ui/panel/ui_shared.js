// Shared panel UI primitives: SVG icons, toast notifications, help popovers, section chrome, and modal dialogs.
function createUiShared(ctx) {
  const { hw, hd, rootEl, drawer, head, body, toast, toastMsgEl, toastActionBtn, helpPopover } = ctx;

  const { isCleaned, syncRegexChange, renderFromPreset } = ctx;

  let toastTimer = null;
  let activeToastAction = null;
  let isTaskToastActive = false;
  let activeHelpTopic = null;
  let activeRegexModal = null;
  let activeMemoryModal = null;
  let activeParamProfileModal = null;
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

  function closeRegexModal() {
    if (activeRegexModal) activeRegexModal.close();
  }

  function closeMemoryModal() {
    if (activeMemoryModal) activeMemoryModal.close();
  }

  function closeParamProfileModal() {
    if (activeParamProfileModal) activeParamProfileModal.close();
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
      ? ("当前快照：" + formatFeatureProfileSummary({ snapshot: curSnapshot }, curPrompts) + "（仅包含人设、文风、描写与思考配置，跨预设版本共享）")
      : ("当前快照：" + formatParamProfileSummary({ settings: curSettings }) + "（保存至酒馆助手全局存储，跨预设版本共享）");
    card.appendChild(createEditorField(
      "方案名称",
      nameInput,
      isRename
        ? "仅修改方案显示名称，已绑定配置与生效状态保持不变。"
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

    const controller = { close: shell.close };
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

    const controller = { close: shell.close };
    activeConfirmModal = controller;
    shell.focusEl(cancelBtn);
    return controller;
  }

  async function executeDeleteRegex(target) {
    let deletedLive = false;
    let deletedPreset = false;
    await syncRegexChange({
      tavernUpdater: function (list) {
        if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
        deletedLive = findRegexTargetIndices(list, target).length > 0;
        return deleteRegexFromTavernList(list, target);
      },
      presetUpdater: function (preset) {
        deletedPreset = deleteRegexFromPreset(preset, target);
      },
    });
    if (!deletedLive && !deletedPreset) {
      throw new Error("未在酒馆或预设中找到目标正则「" + target.name + "」");
    }
    if (isCleaned()) return;
    if (activeRegexModal && activeRegexModal.matchesTarget(target)) {
      closeRegexModal();
    }
    await renderFromPreset({ preserveScroll: true, reposition: false });
    showToast("已删除正则：" + formatRegexLabel(target.name));
  }

  function openRegexDeleteConfirm(target) {
    const label = formatRegexLabel(target.name);
    openConfirmModal({
      title: "确认删除正则",
      message: "确认删除正则「" + label + "」？删除后将同步从酒馆列表与当前预设移除，需重新导入预设才能恢复。",
      confirmLabel: "确认删除",
      cancelLabel: "取消",
      danger: true,
      onConfirm: function () {
        return executeDeleteRegex(target);
      },
    });
  }

  function openRegexModal(rx) {
    closeHelpPopover();
    closeRegexModal();
    const isNew = !rx;
    const target = rx ? { id: rx.id, presetId: rx.presetId || rx.id, name: rx.name } : null;
    const d = rx ? {
      id: rx.id,
      presetId: rx.presetId || rx.id,
      name: rx.name || "",
      enabled: rx.enabled !== false,
      findRegex: rx.findRegex || "",
      replaceString: rx.replaceString || "",
      trimStringsText: (Array.isArray(rx.trimStrings) ? rx.trimStrings : []).join("\n"),
      placement: Array.isArray(rx.placement) ? rx.placement.slice() : [],
      markdownOnly: Boolean(rx.markdownOnly),
      promptOnly: Boolean(rx.promptOnly),
      runOnEdit: typeof rx.runOnEdit === "boolean" ? rx.runOnEdit : true,
      substituteRegex: normalizeSubstituteRegex(rx.substituteRegex),
      minDepth: (typeof rx.minDepth === "number" && isFinite(rx.minDepth)) ? String(rx.minDepth) : "",
      maxDepth: (typeof rx.maxDepth === "number" && isFinite(rx.maxDepth)) ? String(rx.maxDepth) : "",
    } : {
      id: "",
      presetId: "",
      name: "",
      enabled: true,
      findRegex: "",
      replaceString: "",
      trimStringsText: "",
      placement: [2],
      markdownOnly: true,
      promptOnly: false,
      runOnEdit: true,
      substituteRegex: 0,
      minDepth: "",
      maxDepth: "",
    };

    const shell = createModalShell({
      title: isNew ? "新建正则规则" : ("编辑正则：" + formatRegexLabel(target.name)),
      role: "dialog",
      modalKey: "regex-editor",
      onClose: function () {
        if (activeRegexModal === controller) activeRegexModal = null;
      },
    });
    const modalBody = shell.body;

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-regex-error", "true");
    errBanner.style.display = "none";
    modalBody.appendChild(errBanner);

    function setModalError(msg) {
      errBanner.textContent = msg || "";
      errBanner.style.display = msg ? "block" : "none";
      if (msg) {
        modalBody.scrollTop = 0;
        showToast(msg, true);
      }
    }

    // Card 1: 基础规则
    const baseCard = hd.createElement("div");
    baseCard.className = "yd-param-card";

    const nameInput = hd.createElement("input");
    nameInput.type = "text";
    nameInput.className = "yd-input";
    nameInput.value = d.name;
    nameInput.placeholder = "例如：[美化] 自定义卡片 或 [历史清洗] 清理规则";
    nameInput.setAttribute("data-yd-rx-field", "name");
    nameInput.addEventListener("input", function () { d.name = nameInput.value; });
    baseCard.appendChild(createEditorField("规则名称", nameInput));

    baseCard.appendChild(createCheckOption({
      label: "启用规则",
      checked: d.enabled,
      attrs: { "data-yd-rx-field": "enabled" },
      onChange: function (checked) { d.enabled = checked; },
    }));

    [
      {
        label: "正则表达式",
        key: "findRegex",
        rows: 3,
        placeholder: "/<example>([\\s\\S]*?)<\\/example>/gi",
        hint: "格式需为 /pattern/flags；保存时自动检查 RegExp 语法。",
      },
      {
        label: "替换为",
        key: "replaceString",
        rows: 2,
        placeholder: "留空则直接剔除命中文本",
        hint: "支持 {{match}} 与捕获组 $1；留空即删除命中内容。",
      },
      {
        label: "修剪排除词",
        key: "trimStringsText",
        attrField: "trimStrings",
        rows: 2,
        placeholder: "每行一条需要从匹配中剥离的片段",
        hint: "每行一条；执行替换前先从匹配结果中剥离这些片段。",
      },
    ].forEach(function (spec) {
      const ta = hd.createElement("textarea");
      ta.className = "yd-textarea";
      ta.rows = spec.rows;
      ta.value = d[spec.key];
      ta.placeholder = spec.placeholder;
      ta.setAttribute("data-yd-rx-field", spec.attrField || spec.key);
      ta.addEventListener("input", function () { d[spec.key] = ta.value; });
      baseCard.appendChild(createEditorField(spec.label, ta, spec.hint));
    });
    modalBody.appendChild(baseCard);

    // Card 2: 适用来源 & 替换方式
    const scopeCard = hd.createElement("div");
    scopeCard.className = "yd-param-card";

    const srcGrid = hd.createElement("div");
    srcGrid.className = "yd-check-grid";
    REGEX_PLACEMENT_OPTIONS.forEach(function (opt) {
      srcGrid.appendChild(createCheckOption({
        label: opt.label,
        checked: d.placement.indexOf(opt.value) !== -1,
        attrs: { "data-yd-rx-placement": opt.value },
        onChange: function (checked) {
          const next = d.placement.filter(function (v) { return v !== opt.value; });
          if (checked) next.push(opt.value);
          d.placement = next;
        },
      }));
    });
    scopeCard.appendChild(createEditorField("适用来源", srcGrid));

    const modeGrid = hd.createElement("div");
    modeGrid.className = "yd-check-grid";
    [
      { key: "markdownOnly", label: "仅影响显示" },
      { key: "promptOnly", label: "仅影响提示词" },
    ].forEach(function (opt) {
      modeGrid.appendChild(createCheckOption({
        label: opt.label,
        checked: d[opt.key],
        attrs: { "data-yd-rx-field": opt.key },
        onChange: function (checked) { d[opt.key] = checked; },
      }));
    });
    scopeCard.appendChild(createEditorField(
      "替换方式",
      modeGrid,
      "都不勾选则直接改写并写入存档；勾选任意项则仅在对应阶段生效、不改存档。"
    ));
    modalBody.appendChild(scopeCard);

    // Card 3: 触发与深度
    const triggerCard = hd.createElement("div");
    triggerCard.className = "yd-param-card";

    triggerCard.appendChild(createCheckOption({
      label: "编辑消息时运行",
      checked: d.runOnEdit,
      attrs: { "data-yd-rx-field": "runOnEdit" },
      onChange: function (checked) { d.runOnEdit = checked; },
    }));

    const subSelect = hd.createElement("select");
    subSelect.className = "yd-select";
    subSelect.setAttribute("data-yd-rx-field", "substituteRegex");
    REGEX_SUBSTITUTE_OPTIONS.forEach(function (opt) {
      const op = hd.createElement("option");
      op.value = String(opt.value);
      op.textContent = opt.label;
      if (normalizeSubstituteRegex(d.substituteRegex) === opt.value) op.selected = true;
      subSelect.appendChild(op);
    });
    subSelect.addEventListener("change", function () {
      d.substituteRegex = normalizeSubstituteRegex(subSelect.value);
    });
    triggerCard.appendChild(createEditorField("正则内宏展开", subSelect, "预设保存为 0 / 1 / 2；酒馆扩展实时列表不含该字段时仅同步至预设。"));

    const depthGrid = hd.createElement("div");
    depthGrid.className = "yd-param-grid2";
    [
      { label: "起始深度 (minDepth)", key: "minDepth" },
      { label: "截止深度 (maxDepth)", key: "maxDepth" },
    ].forEach(function (spec) {
      const cell = hd.createElement("div");
      cell.className = "yd-field";
      const lbl = hd.createElement("span");
      lbl.className = "yd-param-label";
      lbl.textContent = spec.label;
      const inp = hd.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.step = "1";
      inp.className = "yd-input";
      inp.placeholder = "不限";
      inp.value = d[spec.key];
      inp.setAttribute("data-yd-rx-field", spec.key);
      inp.setAttribute("aria-label", spec.label);
      inp.addEventListener("input", function () { d[spec.key] = inp.value; });
      cell.appendChild(lbl);
      cell.appendChild(inp);
      depthGrid.appendChild(cell);
    });
    triggerCard.appendChild(depthGrid);
    const depthHint = hd.createElement("div");
    depthHint.className = "yd-field-hint";
    depthHint.textContent = "0 = 最新消息；如起始深度填 8，即保留最近 8 条、从第 8 层起生效。";
    triggerCard.appendChild(depthHint);
    modalBody.appendChild(triggerCard);

    // Footer actions
    if (!isNew) {
      const delRxBtn = hd.createElement("button");
      delRxBtn.type = "button";
      delRxBtn.className = "yd-btn-danger";
      delRxBtn.setAttribute("data-yd-action", "delete-regex");
      delRxBtn.textContent = "删除";
      delRxBtn.addEventListener("click", function () {
        openRegexDeleteConfirm(target);
      });
      shell.foot.appendChild(delRxBtn);
    }

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";

    const cancelRxBtn = hd.createElement("button");
    cancelRxBtn.type = "button";
    cancelRxBtn.className = "yd-chip";
    cancelRxBtn.setAttribute("data-yd-action", "cancel-regex");
    cancelRxBtn.textContent = "取消";
    cancelRxBtn.addEventListener("click", shell.close);

    const saveRxBtn = hd.createElement("button");
    saveRxBtn.type = "button";
    saveRxBtn.className = "yd-btn-primary";
    saveRxBtn.setAttribute("data-yd-action", "save-regex");
    saveRxBtn.textContent = "保存";
    saveRxBtn.addEventListener("click", async function () {
      if (saveRxBtn.disabled) return;
      const validated = validateAndBuildRegexPayload(d, target);
      if (!validated.ok) {
        setModalError(validated.error);
        return;
      }
      saveRxBtn.disabled = true;
      let mutedCounterpartName = "";
      const counterTarget = validated.data.enabled
        ? findRegexMutexCounterpart(target || { id: validated.data.id, presetId: validated.data.presetId, name: validated.data.name })
        : null;
      try {
        await syncRegexChange({
          tavernUpdater: function (list) {
            if (counterTarget && Array.isArray(list)) {
              findRegexTargetIndices(list, counterTarget).forEach(function (i) {
                if (list[i] && list[i].enabled) {
                  mutedCounterpartName = String(list[i].script_name || counterTarget.name || "");
                }
              });
            }
            return upsertRegexInTavernList(list, validated.data, target);
          },
          presetUpdater: function (preset) {
            if (counterTarget && preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts)) {
              const scripts = preset.extensions.regex_scripts;
              findRegexTargetIndices(scripts, counterTarget).forEach(function (i) {
                if (scripts[i] && !scripts[i].disabled && !mutedCounterpartName) {
                  mutedCounterpartName = String(scripts[i].scriptName || counterTarget.name || "");
                }
              });
            }
            upsertRegexInPreset(preset, validated.data, target);
          },
        });
        shell.close();
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast(
          (isNew ? "已新建正则：" : "已保存正则：") + validated.data.name
          + (mutedCounterpartName ? "（已自动关闭互斥项「" + formatRegexLabel(mutedCounterpartName) + "」）" : "")
        );
      } catch (err) {
        saveRxBtn.disabled = false;
        setModalError("保存正则失败：" + (err && err.message ? err.message : String(err)));
      }
    });

    rightBtns.appendChild(cancelRxBtn);
    rightBtns.appendChild(saveRxBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      close: shell.close,
      matchesTarget: function (t) {
        return Boolean(target && t && ((target.id && t.id === target.id) || (target.presetId && t.presetId === target.presetId) || target.name === t.name));
      },
    };
    activeRegexModal = controller;
    shell.focusEl(nameInput);
    return controller;
  }

  function createFloorPickerControl(messages, initialFloorId, onSelectFloor, shell) {
    const floorEntries = buildFloorPickerEntries(messages);
    let currentFloorId = initialFloorId;
    let isFloorOpen = false;
    let searchQuery = "";
    let filteredEntries = floorEntries.slice();
    let activeIndex = -1;
    let optionRefs = [];
    let suppressEnterTriggerClick = false;
    let suppressEnterTimer = null;

    const picker = hd.createElement("div");
    picker.className = "yd-floor-picker";
    picker.setAttribute("data-yd-mem-field", "floor");

    const triggerBtn = hd.createElement("button");
    triggerBtn.type = "button";
    triggerBtn.className = "yd-floor-trigger";
    triggerBtn.setAttribute("role", "combobox");
    triggerBtn.setAttribute("aria-haspopup", "listbox");
    triggerBtn.setAttribute("aria-expanded", "false");
    triggerBtn.setAttribute("aria-controls", "yd-floor-picker-list");
    triggerBtn.setAttribute("aria-label", "写入目标楼层");

    const triggerText = hd.createElement("span");
    triggerText.className = "yd-floor-trigger-text";
    const triggerChevron = hd.createElement("span");
    triggerChevron.className = "yd-floor-chevron";
    triggerChevron.appendChild(createStrokeIcon(ICON_SPECS.chevronDown));
    triggerBtn.appendChild(triggerText);
    triggerBtn.appendChild(triggerChevron);

    const dropdown = hd.createElement("div");
    dropdown.className = "yd-floor-dropdown";

    const searchInput = hd.createElement("input");
    searchInput.type = "text";
    searchInput.className = "yd-input yd-floor-search";
    searchInput.placeholder = "搜楼层号、D深度或关键词…";
    searchInput.setAttribute("aria-label", "筛选目标楼层");

    const metaEl = hd.createElement("div");
    metaEl.className = "yd-floor-meta";

    const listEl = hd.createElement("div");
    listEl.id = "yd-floor-picker-list";
    listEl.className = "yd-floor-list";
    listEl.setAttribute("role", "listbox");
    listEl.setAttribute("aria-label", "目标楼层列表");

    dropdown.appendChild(searchInput);
    dropdown.appendChild(metaEl);
    dropdown.appendChild(listEl);
    picker.appendChild(triggerBtn);
    picker.appendChild(dropdown);

    function safeFocus(el) {
      if (el && typeof el.focus === "function") {
        try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (_) {} }
      }
    }

    function safeScrollIntoView(el) {
      if (el && typeof el.scrollIntoView === "function") {
        try { el.scrollIntoView({ block: "nearest" }); } catch (e) { try { el.scrollIntoView(); } catch (_) {} }
      }
    }

    function syncTriggerDisplay() {
      picker.setAttribute("data-yd-floor-value", String(currentFloorId));
      const chosen = floorEntries.find(function (e) { return e.messageId === currentFloorId; });
      if (chosen) {
        triggerText.textContent = chosen.label + (chosen.preview ? " — " + chosen.preview : "");
      } else if (floorEntries.length > 0 && currentFloorId >= 0) {
        triggerText.textContent = "#" + currentFloorId;
      } else {
        triggerText.textContent = "当前没有可选楼层";
      }
    }

    function syncActiveOption(shouldScroll) {
      let activeOptId = "";
      optionRefs.forEach(function (ref, idx) {
        const isActive = idx === activeIndex;
        ref.btn.classList.toggle("is-active", isActive);
        if (isActive) {
          activeOptId = ref.btn.id || "";
          if (shouldScroll) safeScrollIntoView(ref.btn);
        }
      });
      if (activeOptId) {
        triggerBtn.setAttribute("aria-activedescendant", activeOptId);
        searchInput.setAttribute("aria-activedescendant", activeOptId);
      } else {
        triggerBtn.removeAttribute("aria-activedescendant");
        searchInput.removeAttribute("aria-activedescendant");
      }
    }

    function closeDropdown(opts) {
      if (!isFloorOpen) return;
      isFloorOpen = false;
      picker.classList.remove("is-open");
      dropdown.classList.remove("is-open");
      triggerBtn.setAttribute("aria-expanded", "false");
      triggerBtn.removeAttribute("aria-activedescendant");
      searchInput.removeAttribute("aria-activedescendant");
      if (opts && opts.restoreFocus) safeFocus(triggerBtn);
    }

    function selectEntry(entry) {
      if (!entry) return;
      currentFloorId = entry.messageId;
      if (typeof onSelectFloor === "function") onSelectFloor(entry.messageId);
      syncTriggerDisplay();
      closeDropdown({ restoreFocus: true });
    }

    function handlePickerKeydown(ev) {
      if (!ev) return;
      if (ev.key === "Escape") {
        if (isFloorOpen) {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          if (typeof ev.stopPropagation === "function") ev.stopPropagation();
          closeDropdown({ restoreFocus: true });
        }
        return;
      }
      if (!isFloorOpen) {
        if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          openDropdown();
        }
        return;
      }
      if (ev.key === "ArrowDown") {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (optionRefs.length > 0) {
          activeIndex = activeIndex < 0 ? 0 : Math.min(optionRefs.length - 1, activeIndex + 1);
          syncActiveOption(true);
        }
        return;
      }
      if (ev.key === "ArrowUp") {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (optionRefs.length > 0) {
          activeIndex = activeIndex <= 0 ? 0 : (activeIndex - 1);
          syncActiveOption(true);
        }
        return;
      }
      if (ev.key === "Enter") {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (typeof ev.stopPropagation === "function") ev.stopPropagation();
        if (activeIndex >= 0 && optionRefs[activeIndex]) {
          suppressEnterTriggerClick = true;
          if (suppressEnterTimer) clearTimeout(suppressEnterTimer);
          suppressEnterTimer = setTimeout(function () {
            suppressEnterTriggerClick = false;
            suppressEnterTimer = null;
          }, 150);
          selectEntry(optionRefs[activeIndex].entry);
        }
      }
    }

    function renderOptions(scrollSelected) {
      filteredEntries = filterFloorPickerEntries(floorEntries, searchQuery);
      const hasQuery = Boolean(String(searchQuery || "").trim());
      metaEl.textContent = hasQuery
        ? ("匹配 " + filteredEntries.length + " / " + floorEntries.length + " 楼")
        : ("共 " + floorEntries.length + " 楼");
      listEl.innerHTML = "";
      optionRefs = [];
      if (!filteredEntries.length) {
        activeIndex = -1;
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-floor-empty";
        emptyEl.textContent = floorEntries.length ? "未找到匹配的楼层" : "当前没有可写入的聊天楼层";
        listEl.appendChild(emptyEl);
        syncActiveOption(false);
        return;
      }
      const selIdx = filteredEntries.findIndex(function (e) { return e.messageId === currentFloorId; });
      activeIndex = selIdx !== -1 ? selIdx : 0;
      filteredEntries.forEach(function (entry) {
        const isSelected = entry.messageId === currentFloorId;
        const optBtn = hd.createElement("button");
        optBtn.type = "button";
        optBtn.className = "yd-floor-option" + (isSelected ? " is-selected" : "");
        optBtn.id = "yd-floor-opt-" + entry.messageId;
        optBtn.setAttribute("role", "option");
        optBtn.setAttribute("aria-selected", String(isSelected));
        optBtn.setAttribute("data-yd-floor-opt", String(entry.messageId));

        const headSpan = hd.createElement("span");
        headSpan.className = "yd-floor-opt-head";
        headSpan.textContent = "#" + entry.messageId + " · " + (entry.isUser ? "用户" : "AI") + " · D" + entry.depth + (entry.depth === 0 ? " 最新" : "");
        optBtn.appendChild(headSpan);

        if (entry.preview) {
          const prevSpan = hd.createElement("span");
          prevSpan.className = "yd-floor-opt-preview";
          prevSpan.textContent = entry.preview;
          optBtn.appendChild(prevSpan);
        }

        optBtn.addEventListener("click", function () {
          selectEntry(entry);
        });
        optBtn.addEventListener("keydown", handlePickerKeydown);
        listEl.appendChild(optBtn);
        optionRefs.push({ entry: entry, btn: optBtn });
      });
      syncActiveOption(Boolean(scrollSelected));
    }

    function openDropdown() {
      if (isFloorOpen) return;
      isFloorOpen = true;
      searchQuery = "";
      searchInput.value = "";
      picker.classList.add("is-open");
      dropdown.classList.add("is-open");
      triggerBtn.setAttribute("aria-expanded", "true");
      renderOptions(true);
      safeScrollIntoView(dropdown);
      shell.focusEl(searchInput);
    }

    triggerBtn.addEventListener("click", function (ev) {
      if (suppressEnterTriggerClick && (!ev || ev.detail === 0)) {
        suppressEnterTriggerClick = false;
        if (suppressEnterTimer) {
          clearTimeout(suppressEnterTimer);
          suppressEnterTimer = null;
        }
        return;
      }
      if (isFloorOpen) closeDropdown({ restoreFocus: false });
      else openDropdown();
    });
    triggerBtn.addEventListener("keydown", handlePickerKeydown);
    triggerBtn.addEventListener("keyup", function (ev) {
      if (ev && ev.key === "Enter" && suppressEnterTriggerClick) {
        setTimeout(function () {
          suppressEnterTriggerClick = false;
          if (suppressEnterTimer) {
            clearTimeout(suppressEnterTimer);
            suppressEnterTimer = null;
          }
        }, 0);
      }
    });
    searchInput.addEventListener("input", function () {
      searchQuery = searchInput.value;
      renderOptions(false);
    });
    searchInput.addEventListener("keydown", handlePickerKeydown);

    shell.backdrop.addEventListener("click", function (ev) {
      if (!isFloorOpen) return;
      const target = ev && ev.target;
      if (target && picker.contains(target)) return;
      closeDropdown({ restoreFocus: false });
    });

    syncTriggerDisplay();
    return {
      el: picker,
      handleEsc: function () {
        if (!isFloorOpen) return false;
        closeDropdown({ restoreFocus: true });
        return true;
      },
      destroy: function () {
        if (suppressEnterTimer) {
          clearTimeout(suppressEnterTimer);
          suppressEnterTimer = null;
        }
        suppressEnterTriggerClick = false;
      },
    };
  }

  function openMemoryModal(opts) {
    closeHelpPopover();
    closeMemoryModal();
    const mode = (opts && opts.mode) || "create";
    const isCreate = mode === "create";
    const isItemEdit = mode === "edit-item";
    const messages = (opts && Array.isArray(opts.messages)) ? opts.messages : [];

    let currentKind = (opts && opts.kind) || "notes";
    let selectedFloorId = (opts && typeof opts.messageId === "number") ? opts.messageId : -1;
    if (selectedFloorId < 0 && messages.length > 0) {
      for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        const isUsr = Boolean(msg && (msg.is_user || String(msg.role || "").toLowerCase() === "user"));
        if (!isUsr) {
          selectedFloorId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
          break;
        }
      }
      if (selectedFloorId < 0) {
        const lastMsg = messages[messages.length - 1];
        selectedFloorId = (lastMsg && typeof lastMsg.message_id === "number" && isFinite(lastMsg.message_id)) ? lastMsg.message_id : (messages.length - 1);
      }
    }

    const initItem = (opts && opts.item) || {
      category: MEMORY_NOTE_CATEGORIES[0] || DEFAULT_MEMORY_NOTE_CATEGORY,
      archived: false,
      text: "",
    };
    let currentCat = String(initItem.category || "").trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
    let currentArchived = Boolean(initItem.archived);

    const titleMap = {
      create: "新增楼层记忆",
      "edit-item": "编辑剧情笔记条目",
      "edit-block": currentKind === "summary" ? "编辑摘要小结" : (currentKind === "recap" ? "编辑全文总结" : "编辑整块剧情笔记"),
    };

    const shell = createModalShell({
      title: titleMap[mode] || "编辑记忆",
      role: "dialog",
      modalKey: "memory-editor",
      onClose: function () {
        if (floorPickerCtrl && typeof floorPickerCtrl.destroy === "function") {
          floorPickerCtrl.destroy();
        }
        if (activeMemoryModal === controller) activeMemoryModal = null;
      },
    });
    const modalBody = shell.body;

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-memory-error", "true");
    errBanner.style.display = "none";
    modalBody.appendChild(errBanner);

    function setModalError(msg) {
      errBanner.textContent = msg || "";
      errBanner.style.display = msg ? "block" : "none";
      if (msg) {
        modalBody.scrollTop = 0;
        showToast(msg, true);
      }
    }

    let floorPickerCtrl = null;
    if (isCreate) {
      const metaCard = hd.createElement("div");
      metaCard.className = "yd-param-card";

      const kindChips = hd.createElement("div");
      kindChips.className = "yd-chips";
      const kindBtns = {};
      const kindDefs = [
        { key: "notes", label: "笔记 <notes>" },
        { key: "summary", label: "摘要 <summary>" },
        { key: "recap", label: "总结 <recap>" },
      ];
      kindDefs.forEach(function (kd) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-chip" + (currentKind === kd.key ? " is-active" : "");
        btn.setAttribute("data-yd-mem-kind-opt", kd.key);
        btn.textContent = kd.label;
        btn.addEventListener("click", function () {
          currentKind = kd.key;
          kindDefs.forEach(function (other) {
            kindBtns[other.key].classList.toggle("is-active", currentKind === other.key);
          });
          syncKindVisibility();
        });
        kindBtns[kd.key] = btn;
        kindChips.appendChild(btn);
      });
      metaCard.appendChild(createEditorField("记忆类型", kindChips));

      floorPickerCtrl = createFloorPickerControl(
        messages,
        selectedFloorId,
        function (nextFloorId) {
          selectedFloorId = nextFloorId;
        },
        shell
      );
      metaCard.appendChild(createEditorField("写入目标楼层", floorPickerCtrl.el));
      modalBody.appendChild(metaCard);
    }

    const contentCard = hd.createElement("div");
    contentCard.className = "yd-param-card";

    const noteControlsWrap = hd.createElement("div");
    noteControlsWrap.className = "yd-sec-stack";

    const catChipsWrap = hd.createElement("div");
    catChipsWrap.className = "yd-chips";
    const catInput = hd.createElement("input");
    catInput.type = "text";
    catInput.className = "yd-input";
    catInput.value = currentCat;
    catInput.placeholder = "自定义类别（可自由填写，留空记为 " + DEFAULT_MEMORY_NOTE_CATEGORY + "）";
    catInput.setAttribute("data-yd-mem-field", "category");

    const catBtns = {};
    function refreshCatButtons() {
      const trimmed = catInput.value.trim();
      MEMORY_NOTE_CATEGORIES.forEach(function (c) {
        if (catBtns[c]) catBtns[c].classList.toggle("is-active", trimmed === c);
      });
    }
    MEMORY_NOTE_CATEGORIES.forEach(function (c) {
      const cBtn = hd.createElement("button");
      cBtn.type = "button";
      cBtn.className = "yd-chip" + (currentCat === c ? " is-active" : "");
      cBtn.setAttribute("data-yd-mem-cat", c);
      cBtn.textContent = c;
      cBtn.addEventListener("click", function () {
        currentCat = c;
        catInput.value = c;
        refreshCatButtons();
      });
      catBtns[c] = cBtn;
      catChipsWrap.appendChild(cBtn);
    });
    catInput.addEventListener("input", function () {
      currentCat = catInput.value.trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
      refreshCatButtons();
    });

    const archLabel = hd.createElement("label");
    archLabel.className = "yd-check-item";
    const archChk = hd.createElement("input");
    archChk.type = "checkbox";
    archChk.checked = currentArchived;
    archChk.setAttribute("data-yd-mem-field", "archived");
    archChk.addEventListener("change", function () {
      currentArchived = Boolean(archChk.checked);
    });
    archLabel.appendChild(archChk);
    archLabel.appendChild(hd.createTextNode("标为已归档（不随后续对话发送给模型，仍保留在存档中）"));

    noteControlsWrap.appendChild(createEditorField("笔记类别", catChipsWrap));
    noteControlsWrap.appendChild(createEditorField("类别名称", catInput));
    noteControlsWrap.appendChild(archLabel);
    contentCard.appendChild(noteControlsWrap);

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = mode === "edit-block" ? 7 : 4;
    textArea.value = isItemEdit
      ? String(initItem.text || "")
      : (mode === "edit-block" ? String((opts && opts.rawInner) || "") : "");
    textArea.placeholder = mode === "edit-block"
      ? "编辑内容（留空保存将从该楼层移除整块标签）"
      : "请输入记忆内容...";
    textArea.setAttribute("data-yd-mem-field", "content");
    const contentField = createEditorField("记忆正文", textArea);
    contentCard.appendChild(contentField);
    modalBody.appendChild(contentCard);

    function syncKindVisibility() {
      const showNoteFields = isItemEdit || (isCreate && currentKind === "notes");
      noteControlsWrap.style.display = showNoteFields ? "" : "none";
    }
    syncKindVisibility();

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-chip";
    cancelBtn.setAttribute("data-yd-action", "memory-cancel");
    cancelBtn.textContent = "取消";
    cancelBtn.addEventListener("click", shell.close);

    const saveMemBtn = hd.createElement("button");
    saveMemBtn.type = "button";
    saveMemBtn.className = "yd-btn-primary";
    saveMemBtn.setAttribute("data-yd-action", "memory-save");
    saveMemBtn.textContent = isCreate ? "写入楼层" : "保存修改";
    let saving = false;

    saveMemBtn.addEventListener("click", async function () {
      if (saving) return;
      const bodyVal = textArea.value.trim();
      if ((isCreate || isItemEdit) && !bodyVal) {
        setModalError("请填写记忆内容");
        return;
      }
      if (isCreate && (typeof selectedFloorId !== "number" || selectedFloorId < 0)) {
        setModalError("当前没有可写入的聊天楼层");
        return;
      }
      saving = true;
      saveMemBtn.disabled = true;
      try {
        const resolvedCat = catInput.value.trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
        currentCat = resolvedCat;
        if (isCreate) {
          const payloadText = currentKind === "notes"
            ? serializeNoteItemLine({ archived: currentArchived, category: resolvedCat, text: bodyVal })
            : bodyVal;
          await ctx.applyChatMemoryUpdate(selectedFloorId, function (raw) {
            return upsertMemoryBlockInText(raw, currentKind, payloadText, -1);
          }, "已将新记忆写入第 #" + selectedFloorId + " 楼");
        } else if (isItemEdit) {
          const nextNote = { archived: currentArchived, category: resolvedCat, text: bodyVal };
          await ctx.applyChatMemoryUpdate(opts.messageId, function (raw) {
            return updateNoteItemInText(raw, opts.blockIndex, opts.itemIndex, nextNote);
          }, "已保存剧情笔记修改");
        } else {
          await ctx.applyChatMemoryUpdate(opts.messageId, function (raw) {
            return upsertMemoryBlockInText(raw, currentKind, bodyVal, opts.blockIndex);
          }, bodyVal ? "已更新楼层记忆" : "已移除空白记忆标签");
        }
        shell.close();
      } catch (err) {
        setModalError(err && err.message ? err.message : String(err));
      } finally {
        saving = false;
        saveMemBtn.disabled = false;
      }
    });

    rightBtns.appendChild(cancelBtn);
    rightBtns.appendChild(saveMemBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      close: shell.close,
      handleEsc: function () {
        return Boolean(floorPickerCtrl && floorPickerCtrl.handleEsc());
      },
    };
    activeMemoryModal = controller;
    shell.focusEl(textArea);
    return controller;
  }

  function closeAllModals() {
    closeConfirmModal();
    closeMemoryModal();
    closeParamProfileModal();
    closeRegexModal();
    if (typeof ctx.closeSchemeDrawer === "function") {
      ctx.closeSchemeDrawer();
    }
  }

  function closeTopModalOnEsc() {
    if (activeConfirmModal) { closeConfirmModal(); return true; }
    if (activeMemoryModal) {
      if (typeof activeMemoryModal.handleEsc === "function" && activeMemoryModal.handleEsc()) {
        return true;
      }
      closeMemoryModal();
      return true;
    }
    if (activeParamProfileModal) { closeParamProfileModal(); return true; }
    if (activeRegexModal) { closeRegexModal(); return true; }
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

  return {
    ICON_SPECS: ICON_SPECS,
    createSvgIcon: createSvgIcon,
    createStrokeIcon: createStrokeIcon,
    createCheckOption: createCheckOption,
    syncChildSequence: syncChildSequence,
    copyTextToClipboard: copyTextToClipboard,
    hideToast: hideToast,
    showToast: showToast,
    isTaskToastActive: function () { return isTaskToastActive; },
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
    closeRegexModal: closeRegexModal,
    closeMemoryModal: closeMemoryModal,
    closeParamProfileModal: closeParamProfileModal,
    closeAllModals: closeAllModals,
    closeTopModalOnEsc: closeTopModalOnEsc,
    openProfileNameModal: openProfileNameModal,
    openConfirmModal: openConfirmModal,
    openRegexDeleteConfirm: openRegexDeleteConfirm,
    openRegexModal: openRegexModal,
    openMemoryModal: openMemoryModal,
  };
}
