import { applyRegexToggleToTavernList, classifyRegexSections, formatRegexLabel, formatRegexSummary, normalizeRegexList } from "../core/regex.js";
import { readPresetRegexPermissionState, resolvePresetApi, resolveRegexApi } from "../host/adapters.js";

// Regex tab controller: live/preset regex rules list.
function createRegexTab(ctx) {
  const { hd, body } = ctx;

  const { ICON_SPECS, createStrokeIcon, syncChildSequence, showToast, buildHelpHead, openRegexDeleteConfirm, openRegexModal } = ctx.ui;

  const { isCleaned, syncRegexChange, renderFromPreset, setFloatingAddButton } = ctx;

  let regexView = null;

  async function toggleRegexItem(rxItem) {
    if (isCleaned()) return;
    const nextEnabled = !rxItem.enabled;
    const liveMatch = { matched: false };
    try {
      await syncRegexChange({
        updateLive: function (list) {
          return applyRegexToggleToTavernList(list, rxItem, nextEnabled, liveMatch);
        },
      });
      if (!liveMatch.matched) {
        throw new Error("未在酒馆正则中找到「" + rxItem.name + "」");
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
    toolbar.appendChild(totalMuted);

    const permWarnEl = hd.createElement("div");
    permWarnEl.className = "yd-warn-banner";
    permWarnEl.setAttribute("data-yd-regex-perm-warn", "true");
    permWarnEl.style.display = "none";

    const loadErrEl = hd.createElement("div");
    loadErrEl.className = "yd-error-banner";
    loadErrEl.setAttribute("data-yd-regex-load-error", "true");
    loadErrEl.style.display = "none";

    body.appendChild(toolbar);
    body.appendChild(permWarnEl);
    body.appendChild(loadErrEl);

    const viewObj = {
      toolbar: toolbar,
      permWarnEl: permWarnEl,
      totalMuted: totalMuted,
      loadErrEl: loadErrEl,
      lastLoadError: "",
      groupSecs: {},
    };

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
    editBtn.appendChild(createStrokeIcon(ICON_SPECS.pencil));

    const delBtn = hd.createElement("button");
    delBtn.type = "button";
    delBtn.className = "yd-icon-action is-danger";
    delBtn.title = "删除正则";
    delBtn.setAttribute("data-yd-regex-del", rxKey);
    delBtn.appendChild(createStrokeIcon(ICON_SPECS.trash));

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
      lastLabel: "",
      lastEnabled: null,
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
      openRegexDeleteConfirm({ id: curRx.id, name: curRx.name });
    });

    return rec;
  }

  function syncRegexRowRec(rec, rx) {
    rec.rx = rx;
    const label = formatRegexLabel(rx.name);
    const summary = formatRegexSummary(rx);
    const enabled = Boolean(rx.enabled);

    if (rec.lastEnabled !== enabled) {
      rec.lastEnabled = enabled;
      rec.row.classList.toggle("is-enabled", enabled);
      rec.toggleBtn.classList.toggle("is-checked", enabled);
      rec.toggleBtn.setAttribute("aria-checked", String(enabled));
    }
    if (rec.lastLabel !== label) {
      rec.lastLabel = label;
      rec.nameEl.textContent = label;
      rec.toggleBtn.setAttribute("aria-label", "启用 " + label);
      rec.info.setAttribute("aria-label", "切换启用 " + label);
      rec.editBtn.setAttribute("aria-label", "编辑 " + label);
      rec.delBtn.setAttribute("aria-label", "删除 " + label);
    }
    if (rec.metaEl.textContent !== summary) rec.metaEl.textContent = summary;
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
    const normalized = normalizeRegexList(liveList.length ? liveList : presetScripts);
    const groups = classifyRegexSections(normalized);

    view.totalMuted.textContent = "共 " + normalized.length + " 条";
    if (typeof setFloatingAddButton === "function") {
      setFloatingAddButton({
        action: "new-regex",
        label: "新增正则",
        disabled: false,
        onClick: function () { openRegexModal(null); },
      });
    }
    const presetApi = resolvePresetApi();
    let loadedName = "";
    try {
      loadedName = (presetApi && typeof presetApi.getLoadedPresetName === "function")
        ? String(presetApi.getLoadedPresetName() || "").trim()
        : "";
    } catch (e) {}
    const perm = readPresetRegexPermissionState(loadedName);
    if (perm.known && !perm.allowed) {
      view.permWarnEl.textContent = "当前预设「" + perm.presetName + "」尚未在酒馆中允许运行预设正则，请在「扩展 → 正则」面板中启用预设正则权限，否则卡片美化与历史清洗不会生效。";
      view.permWarnEl.style.display = "";
    } else {
      view.permWarnEl.style.display = "none";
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

export { createRegexTab };
