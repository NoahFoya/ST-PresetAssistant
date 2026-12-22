// Regex tab controller: live/preset regex rules list and beautify depth sync.
function createRegexTab(ctx) {
  const { hd, body } = ctx;

  const { ICON_SPECS, createSvgIcon, syncChildSequence, showToast, buildHelpHead, openRegexDeleteConfirm, openRegexModal } = ctx.ui;

  const { isCleaned, syncRegexChange, renderFromPreset } = ctx;

  let regexView = null;

  async function toggleRegexItem(rxItem) {
    if (isCleaned()) return;
    const nextEnabled = !rxItem.enabled;
    let liveMatched = false;
    let presetMatched = false;
    try {
      await syncRegexChange({
        tavernUpdater: function (list) {
          if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
          if (findRegexTargetIndices(list, rxItem).length > 0) liveMatched = true;
          return applyRegexToggleToTavernList(list, rxItem, nextEnabled);
        },
        presetUpdater: function (preset) {
          presetMatched = applyRegexToggleToPreset(preset, rxItem, nextEnabled);
        },
      });
      if (!liveMatched && !presetMatched) {
        throw new Error("未在酒馆或预设中找到正则「" + rxItem.name + "」");
      }
      if (isCleaned()) return;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      showToast("已" + (nextEnabled ? "启用" : "禁用") + "「" + formatRegexLabel(rxItem.name) + "」");
    } catch (err) {
      showToast("正则切换失败：" + (err && err.message ? err.message : String(err)), true);
    }
  }

  function createRegexView() {
    const toolbar = hd.createElement("div");
    toolbar.className = "yd-rx-toolbar";
    const totalMuted = hd.createElement("span");
    totalMuted.className = "yd-muted";
    const newBtn = hd.createElement("button");
    newBtn.type = "button";
    newBtn.className = "yd-btn-sm";
    newBtn.setAttribute("data-yd-action", "new-regex");
    newBtn.textContent = "+ 新建正则";
    newBtn.addEventListener("click", function () {
      openRegexModal(null);
    });
    toolbar.appendChild(totalMuted);
    toolbar.appendChild(newBtn);

    // 美化渲染楼层参数行（保留原始正文楼层已移至「记忆 → 对话摘要」内聚管理）
    const paramsBar = hd.createElement("div");
    paramsBar.className = "yd-rx-params-bar";
    paramsBar.setAttribute("data-yd-rx-params-bar", "true");

    function createDepthParamField(labelText, attrName, titleText) {
      const item = hd.createElement("label");
      item.className = "yd-rx-param-item";
      item.setAttribute("data-yd-rx-param-row", attrName);
      item.title = titleText;
      const lbl = hd.createElement("span");
      lbl.className = "yd-rx-param-label";
      lbl.textContent = labelText;
      const ctrl = hd.createElement("span");
      ctrl.className = "yd-rx-param-ctrl";
      const inp = hd.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.max = "999";
      inp.step = "1";
      inp.className = "yd-rx-param-input";
      inp.setAttribute("data-yd-rx-param", attrName);
      inp.setAttribute("aria-label", labelText + "（层数）");
      const unit = hd.createElement("span");
      unit.className = "yd-rx-param-unit";
      unit.textContent = "层";
      ctrl.appendChild(inp);
      ctrl.appendChild(unit);
      item.appendChild(lbl);
      item.appendChild(ctrl);
      return { item: item, inp: inp };
    }

    const beautifyField = createDepthParamField(
      "美化渲染楼层",
      "beautify-depth",
      "最近 N 层使用卡片显示（填 0 表示全部楼层）；剧情选项固定只显示最近 2 层"
    );
    paramsBar.appendChild(beautifyField.item);

    const loadErrEl = hd.createElement("div");
    loadErrEl.className = "yd-error-banner";
    loadErrEl.setAttribute("data-yd-regex-load-error", "true");
    loadErrEl.style.display = "none";

    body.appendChild(toolbar);
    body.appendChild(paramsBar);
    body.appendChild(loadErrEl);

    const viewObj = {
      toolbar: toolbar,
      totalMuted: totalMuted,
      paramsBar: paramsBar,
      beautifyDepthInput: beautifyField.inp,
      prevDepthCfg: null,
      loadErrEl: loadErrEl,
      lastLoadError: "",
      groupSecs: {},
    };

    async function commitBeautifyDepthChange(rawStr) {
      if (isCleaned()) return;
      const fallbackDepth = (viewObj.prevDepthCfg && typeof viewObj.prevDepthCfg.beautifyDepth === "number")
        ? viewObj.prevDepthCfg.beautifyDepth
        : DEFAULT_BEAUTIFY_DEPTH;
      let nextDepth;
      try {
        nextDepth = parseDepthInt(rawStr, "美化渲染楼层");
      } catch (err) {
        viewObj.beautifyDepthInput.value = String(fallbackDepth);
        showToast(err && err.message ? err.message : String(err), true);
        return;
      }
      if (nextDepth === fallbackDepth) return;
      try {
        await syncRegexChange({
          tavernUpdater: function (list) {
            return applyBeautifyDepthToTavernList(list, nextDepth);
          },
          presetUpdater: function (p) {
            applyBeautifyDepthToPreset(p, nextDepth);
          },
        });
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast(nextDepth === 0
          ? "已设为全部楼层启用卡片美化"
          : ("已设美化渲染为最近 " + nextDepth + " 层"));
      } catch (err) {
        viewObj.beautifyDepthInput.value = String(fallbackDepth);
        showToast("更新楼层参数失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }

    beautifyField.inp.addEventListener("change", function () {
      commitBeautifyDepthChange(beautifyField.inp.value);
    });
    beautifyField.inp.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        beautifyField.inp.blur();
      }
    });

    return viewObj;
  }

  function createRegexRowRec(rx, rxKey) {
    const row = hd.createElement("div");
    row.className = "yd-rx-row";
    row.setAttribute("data-yd-regex-id", rxKey);

    const toggleBtn = hd.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "yd-switch";
    toggleBtn.setAttribute("role", "switch");
    toggleBtn.setAttribute("data-yd-regex-toggle", rxKey);
    const thumb = hd.createElement("span");
    thumb.className = "yd-switch-thumb";
    toggleBtn.appendChild(thumb);

    const info = hd.createElement("div");
    info.className = "yd-rx-info";
    info.setAttribute("role", "button");
    info.tabIndex = 0;
    const nameEl = hd.createElement("span");
    nameEl.className = "yd-rx-name";
    const metaEl = hd.createElement("span");
    metaEl.className = "yd-rx-meta";
    info.appendChild(nameEl);
    info.appendChild(metaEl);

    const rowActions = hd.createElement("div");
    rowActions.className = "yd-rx-row-actions";

    const editBtn = hd.createElement("button");
    editBtn.type = "button";
    editBtn.className = "yd-icon-action";
    editBtn.title = "编辑正则";
    editBtn.setAttribute("data-yd-regex-edit", rxKey);
    editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
      fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
    }));

    const delBtn = hd.createElement("button");
    delBtn.type = "button";
    delBtn.className = "yd-icon-action is-danger";
    delBtn.title = "删除正则";
    delBtn.setAttribute("data-yd-regex-del", rxKey);
    delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
      fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
    }));

    rowActions.appendChild(editBtn);
    rowActions.appendChild(delBtn);
    row.appendChild(toggleBtn);
    row.appendChild(info);
    row.appendChild(rowActions);

    const rec = {
      row: row,
      toggleBtn: toggleBtn,
      info: info,
      nameEl: nameEl,
      metaEl: metaEl,
      editBtn: editBtn,
      delBtn: delBtn,
      rx: rx,
    };

    toggleBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      toggleRegexItem(rec.rx);
    });
    info.addEventListener("click", function () {
      toggleRegexItem(rec.rx);
    });
    info.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggleRegexItem(rec.rx);
      }
    });
    editBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      openRegexModal(rec.rx);
    });
    delBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      const curRx = rec.rx;
      openRegexDeleteConfirm({ id: curRx.id, presetId: curRx.presetId || curRx.id, name: curRx.name });
    });

    return rec;
  }

  function syncRegexRowRec(rec, rx) {
    rec.rx = rx;
    const label = formatRegexLabel(rx.name);
    const summary = formatRegexSummary(rx);
    const enabled = Boolean(rx.enabled);

    rec.row.classList.toggle("is-enabled", enabled);
    if (rec.row.title) {
      rec.row.removeAttribute("title");
    }
    rec.toggleBtn.classList.toggle("is-checked", enabled);
    rec.toggleBtn.setAttribute("aria-checked", String(enabled));
    rec.toggleBtn.setAttribute("aria-label", "启用 " + label);
    rec.info.setAttribute("aria-label", "切换启用 " + label);
    if (rec.nameEl.textContent !== label) rec.nameEl.textContent = label;
    if (rec.metaEl.textContent !== summary) rec.metaEl.textContent = summary;
    rec.editBtn.setAttribute("aria-label", "编辑 " + label);
    rec.delBtn.setAttribute("aria-label", "删除 " + label);
  }

  function renderRegexTab(preset) {
    if (!regexView) {
      regexView = createRegexView();
    }
    const view = regexView;
    const regexApi = resolveRegexApi();
    let liveList = [];
    let regexLoadError = "";
    if (regexApi && regexApi.getTavernRegexes) {
      try {
        const rawRes = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
        if (!Array.isArray(rawRes)) {
          throw new Error("getTavernRegexes 返回非数组结果");
        }
        liveList = rawRes;
      } catch (err) {
        regexLoadError = "读取酒馆实时正则失败：" + (err && err.message ? err.message : String(err));
        if (regexLoadError !== view.lastLoadError) showToast(regexLoadError, true);
      }
    }
    view.lastLoadError = regexLoadError;
    const presetScripts = (preset && preset.extensions && preset.extensions.regex_scripts) || [];
    const merged = mergePresetRegexes(liveList, presetScripts);
    const groups = classifyRegexSections(merged);

    view.totalMuted.textContent = "共 " + merged.length + " 条预设正则";
    const depthCfg = resolveSummaryDepthConfig(merged);
    view.prevDepthCfg = depthCfg;
    if (view.beautifyDepthInput) {
      view.beautifyDepthInput.disabled = !depthCfg.beautifyPresent;
      if (hd.activeElement !== view.beautifyDepthInput && view.beautifyDepthInput.value !== String(depthCfg.beautifyDepth)) {
        view.beautifyDepthInput.value = String(depthCfg.beautifyDepth);
      }
    }
    if (regexLoadError) {
      view.loadErrEl.textContent = regexLoadError;
      view.loadErrEl.style.display = "";
    } else {
      view.loadErrEl.style.display = "none";
    }

    const nextGroupSecs = {};
    const desiredGroupEls = [];
    if (!groups.length) {
      let emptySec = view.groupSecs.__empty__;
      if (!emptySec) {
        const sec = hd.createElement("div");
        sec.className = "yd-sec";
        buildHelpHead(sec, "正则状态", null, "", null);
        const wrap = hd.createElement("div");
        wrap.className = "yd-chips yd-sec-body";
        const empty = hd.createElement("div");
        empty.className = "yd-muted";
        empty.textContent = "当前预设未检测到可管理的预设正则条目。";
        wrap.appendChild(empty);
        sec.appendChild(wrap);
        emptySec = { el: sec, wrap: wrap, rows: {} };
      }
      nextGroupSecs.__empty__ = emptySec;
      desiredGroupEls.push(emptySec.el);
    } else {
      groups.forEach(function (grp) {
        const gKey = "grp:" + grp.title;
        let secRec = view.groupSecs[gKey];
        if (!secRec) {
          const sec = hd.createElement("div");
          sec.className = "yd-sec";
          secRec = { el: sec, wrap: null, rows: {}, liveGroup: grp };
          buildHelpHead(sec, grp.title, grp.helpKey || null, "", null, {
            getContext: function () {
              return { kind: "regex", title: grp.title, group: secRec.liveGroup };
            },
          });
          const wrap = hd.createElement("div");
          wrap.className = "yd-rx-list yd-sec-body";
          sec.appendChild(wrap);
          secRec.wrap = wrap;
        } else {
          secRec.liveGroup = grp;
        }
        const nextRows = {};
        const desiredRowEls = [];
        grp.items.forEach(function (rx) {
          const rxKey = rx.id || rx.name;
          const rowRec = secRec.rows[rxKey] || createRegexRowRec(rx, rxKey);
          syncRegexRowRec(rowRec, rx);
          nextRows[rxKey] = rowRec;
          desiredRowEls.push(rowRec.row);
        });
        secRec.rows = nextRows;
        syncChildSequence(secRec.wrap, desiredRowEls, null, null);
        nextGroupSecs[gKey] = secRec;
        desiredGroupEls.push(secRec.el);
      });
    }
    view.groupSecs = nextGroupSecs;
    syncChildSequence(body, desiredGroupEls, view.loadErrEl, null);
  }

  return {
    renderRegexTab: renderRegexTab,
    resetView: function () { regexView = null; },
  };
}
