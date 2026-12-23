import { DEFAULT_PARAM_SETTINGS, MAX_PARAM_PROFILES, PARAM_BOUNDS, REASONING_EFFORT_OPTIONS } from "../core/constants.js";
import { clampNumber, computeSchemeHandlePosition, extractProfileSettings, normalizeParamValue, readPresetSettings, snapSchemeHandlePosition } from "../core/params.js";
import { resolvePresetApi, savePanelState } from "../host/adapters.js";
import { FEATURE_PROFILE_OPS, PARAM_PROFILE_OPS } from "../core/profiles.js";
import { buildFeatureEditorGroups, captureFeatureSnapshot, normalizeFeatureSnapshot } from "../core/prompts_tasks.js";

// Draggable floating scheme handle and decoupled modal editor supporting per-field 保持预设设置 / 不启用 overrides.

const KEEP_VALUE = "__yd_keep__";
const NONE_VALUE = "__yd_none__";

const PARAM_EDITOR_GROUPS = [
  {
    title: "推理参数",
    fields: [
      { key: "reasoning_effort", label: "思考深度", kind: "select", options: REASONING_EFFORT_OPTIONS },
      { key: "max_completion_tokens", label: "最大回复长度", kind: "number" },
      { key: "max_context", label: "最大上下文", kind: "number" },
      { key: "request_thoughts", label: "返回思考内容", kind: "bool" },
      { key: "should_stream", label: "流式输出", kind: "bool" },
    ],
  },
  {
    title: "核心采样",
    fields: [
      { key: "temperature", label: "温度", kind: "number" },
      { key: "top_p", label: "Top-P", kind: "number" },
    ],
  },
  {
    title: "高级采样与惩罚",
    fields: [
      { key: "top_k", label: "Top-K", kind: "number" },
      { key: "min_p", label: "Min-P", kind: "number" },
      { key: "top_a", label: "Top-A", kind: "number" },
      { key: "frequency_penalty", label: "频率惩罚", kind: "number" },
      { key: "presence_penalty", label: "存在惩罚", kind: "number" },
      { key: "repetition_penalty", label: "重复惩罚", kind: "number" },
    ],
  },
];

const ALL_PARAM_KEYS_COUNT = PARAM_EDITOR_GROUPS.reduce(function (sum, g) { return sum + g.fields.length; }, 0);

function getSchemeDomainNoun(domain) {
  return domain === "feature" ? "功能方案" : "参数方案";
}

function cloneDomainData(domain, raw) {
  if (domain === "feature") {
    return normalizeFeatureSnapshot(raw);
  }
  return extractProfileSettings(raw);
}

function isDomainDataEqual(domain, a, b) {
  const cleanA = cloneDomainData(domain, a);
  const cleanB = cloneDomainData(domain, b);
  const keysA = Object.keys(cleanA).sort();
  const keysB = Object.keys(cleanB).sort();
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (k !== keysB[i]) return false;
    if (domain === "feature") {
      const va = cleanA[k].slice().sort();
      const vb = cleanB[k].slice().sort();
      if (va.length !== vb.length) return false;
      for (let j = 0; j < va.length; j++) {
        if (va[j] !== vb[j]) return false;
      }
    } else if (typeof cleanA[k] === "number" && typeof cleanB[k] === "number") {
      if (Math.abs(cleanA[k] - cleanB[k]) > 1e-4) return false;
    } else if (cleanA[k] !== cleanB[k]) {
      return false;
    }
  }
  return true;
}

function buildSchemeEditorDom(hd, ui) {
  const handleBtn = hd.createElement("button");
  handleBtn.type = "button";
  handleBtn.className = "yd-scheme-handle";
  handleBtn.setAttribute("data-yd-action", "toggle-scheme-drawer");
  handleBtn.setAttribute("data-yd-scheme-side", "right");
  handleBtn.setAttribute("aria-expanded", "false");
  handleBtn.setAttribute("aria-label", "展开方案管理");
  handleBtn.title = "方案管理（点击展开，按住可上下或左右拖动）";

  const handleIcon = ui.createStrokeIcon(ui.ICON_SPECS.layers);
  handleIcon.classList.add("yd-scheme-handle-icon");
  handleBtn.appendChild(handleIcon);

  const layerEl = hd.createElement("div");
  layerEl.className = "yd-modal-backdrop yd-scheme-layer";
  layerEl.setAttribute("data-yd-scheme-drawer", "true");
  layerEl.setAttribute("data-yd-modal", "scheme-editor");
  layerEl.setAttribute("data-yd-scheme-side", "right");
  layerEl.ariaHidden = "true";
  layerEl.setAttribute("aria-hidden", "true");

  const sheetEl = hd.createElement("div");
  sheetEl.className = "yd-modal yd-scheme-modal";
  sheetEl.setAttribute("role", "dialog");
  sheetEl.setAttribute("aria-modal", "true");
  sheetEl.setAttribute("aria-label", "方案管理");
  sheetEl.tabIndex = -1;

  // Header
  const headEl = hd.createElement("div");
  headEl.className = "yd-modal-head";
  const titleWrap = hd.createElement("div");
  titleWrap.className = "yd-scheme-title-wrap";
  const titleEl = hd.createElement("span");
  titleEl.className = "yd-modal-title";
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

  const closeBtn = hd.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "yd-icon-btn is-icon-only";
  closeBtn.setAttribute("data-yd-action", "close-scheme-drawer");
  closeBtn.title = "关闭";
  closeBtn.setAttribute("aria-label", "关闭方案管理");
  closeBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));
  headEl.appendChild(titleWrap);
  headEl.appendChild(closeBtn);

  // Top controls: Row 1 [select] [应用]; Row 2 [新增] [重命名] [删除] [从当前读取]
  const controlsEl = hd.createElement("div");
  controlsEl.className = "yd-scheme-controls";

  const selectRow = hd.createElement("div");
  selectRow.className = "yd-scheme-select-row";
  const selectEl = hd.createElement("select");
  selectEl.className = "yd-select yd-scheme-select";
  selectEl.setAttribute("data-yd-scheme-select", "true");
  selectEl.setAttribute("aria-label", "选择方案");
  const applyBtn = hd.createElement("button");
  applyBtn.type = "button";
  applyBtn.className = "yd-btn-primary";
  applyBtn.setAttribute("data-yd-action", "apply-scheme");
  applyBtn.textContent = "应用";
  selectRow.appendChild(selectEl);
  selectRow.appendChild(applyBtn);

  const toolbarEl = hd.createElement("div");
  toolbarEl.className = "yd-scheme-actions-row";
  const newBtn = hd.createElement("button");
  newBtn.type = "button";
  newBtn.className = "yd-btn-sm";
  newBtn.setAttribute("data-yd-action", "add-custom-profile");
  newBtn.textContent = "新增";

  const renameBtn = hd.createElement("button");
  renameBtn.type = "button";
  renameBtn.className = "yd-mini-link";
  renameBtn.setAttribute("data-yd-action", "rename-profile");
  renameBtn.textContent = "重命名";

  const deleteBtn = hd.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "yd-mini-link is-danger";
  deleteBtn.setAttribute("data-yd-action", "delete-profile");
  deleteBtn.textContent = "删除";

  const captureBtn = hd.createElement("button");
  captureBtn.type = "button";
  captureBtn.className = "yd-mini-link";
  captureBtn.setAttribute("data-yd-action", "capture-from-preset");
  captureBtn.textContent = "从当前读取";

  toolbarEl.appendChild(newBtn);
  toolbarEl.appendChild(renameBtn);
  toolbarEl.appendChild(deleteBtn);
  toolbarEl.appendChild(captureBtn);

  controlsEl.appendChild(selectRow);
  controlsEl.appendChild(toolbarEl);

  const statusBar = hd.createElement("div");
  statusBar.className = "yd-scheme-status-bar";
  const statusTextEl = hd.createElement("span");
  statusTextEl.className = "yd-muted";
  statusTextEl.setAttribute("data-yd-scheme-status", "true");
  const dirtyPill = hd.createElement("span");
  dirtyPill.className = "yd-pref-badge is-update";
  dirtyPill.setAttribute("data-yd-scheme-dirty-badge", "true");
  dirtyPill.textContent = "未保存修改";
  dirtyPill.style.display = "none";
  statusBar.appendChild(statusTextEl);
  statusBar.appendChild(dirtyPill);

  const storeErrEl = hd.createElement("div");
  storeErrEl.className = "yd-error-banner yd-scheme-err";
  storeErrEl.setAttribute("data-yd-global-store-error", "true");
  storeErrEl.style.display = "none";

  const emptyEl = hd.createElement("div");
  emptyEl.className = "yd-mem-empty yd-scheme-empty";
  emptyEl.setAttribute("data-yd-scheme-empty", "true");
  emptyEl.style.display = "none";

  const editorBody = hd.createElement("div");
  editorBody.className = "yd-modal-body yd-scheme-editor-body";
  editorBody.setAttribute("data-yd-scheme-editor-body", "true");

  // Footer
  const footEl = hd.createElement("div");
  footEl.className = "yd-modal-foot";
  const discardBtn = hd.createElement("button");
  discardBtn.type = "button";
  discardBtn.className = "yd-mini-link";
  discardBtn.setAttribute("data-yd-action", "discard-scheme-draft");
  discardBtn.textContent = "放弃改动";

  const footRight = hd.createElement("div");
  footRight.className = "yd-modal-foot-right";
  const footCloseBtn = hd.createElement("button");
  footCloseBtn.type = "button";
  footCloseBtn.className = "yd-chip";
  footCloseBtn.textContent = "关闭";
  const saveBtn = hd.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "yd-btn-primary";
  saveBtn.setAttribute("data-yd-action", "save-scheme");
  saveBtn.textContent = "保存方案";
  footRight.appendChild(footCloseBtn);
  footRight.appendChild(saveBtn);
  footEl.appendChild(discardBtn);
  footEl.appendChild(footRight);

  sheetEl.appendChild(headEl);
  sheetEl.appendChild(controlsEl);
  sheetEl.appendChild(statusBar);
  sheetEl.appendChild(storeErrEl);
  sheetEl.appendChild(emptyEl);
  sheetEl.appendChild(editorBody);
  sheetEl.appendChild(footEl);
  layerEl.appendChild(sheetEl);

  return {
    handleBtn,
    layerEl,
    sheetEl,
    titleEl,
    countEl,
    helpBtn,
    closeBtn,
    footCloseBtn,
    selectEl,
    applyBtn,
    newBtn,
    renameBtn,
    deleteBtn,
    captureBtn,
    statusBar,
    statusTextEl,
    dirtyPill,
    storeErrEl,
    emptyEl,
    editorBody,
    discardBtn,
    saveBtn,
  };
}

function createSchemeDrawer(ctx) {
  const { hd, state, drawer, contentStage } = ctx;
  const { closeHelpPopover, openHelpPopover, showToast, openProfileNameModal, openConfirmModal } = ctx.ui;
  const { isCleaned, profileStore, applySchemeProfile, updateSchemeProfile } = ctx;

  const dom = buildSchemeEditorDom(hd, ctx.ui);
  let isOpen = false;
  let activeDomain = "feature";
  let lastPrompts = [];
  let lastSettings = DEFAULT_PARAM_SETTINGS;
  let lastStoreByDomain = {
    feature: { ok: false, error: "", profiles: [] },
    param: { ok: false, error: "", profiles: [] },
  };
  let selectedIdByDomain = { feature: "", param: "" };
  let draftData = null;
  let draftDirty = false;
  let isBusy = false;
  let lastStageMetrics = { w: 360, h: 400 };
  let lastHandleMetrics = { w: 30, h: 30 };
  const HANDLE_MARGIN = 4;

  function resolveTabDomain() {
    return state.activeTab === "params" ? "param" : "feature";
  }

  function getSelectedProfile(domain) {
    const store = lastStoreByDomain[domain];
    if (!store || !store.ok || !Array.isArray(store.profiles) || !store.profiles.length) return null;
    const sid = selectedIdByDomain[domain];
    const found = store.profiles.find(function (p) { return p.id === sid; });
    if (found) return found;
    selectedIdByDomain[domain] = store.profiles[0].id;
    return store.profiles[0];
  }

  function getProfileData(domain, prof) {
    if (!prof) return {};
    return cloneDomainData(domain, domain === "feature" ? prof.snapshot : prof.settings);
  }

  function loadDraftFromSelected() {
    const prof = getSelectedProfile(activeDomain);
    draftData = prof ? getProfileData(activeDomain, prof) : null;
    draftDirty = false;
  }

  function updateDraftDirtyState() {
    const prof = getSelectedProfile(activeDomain);
    if (!prof || !draftData) {
      draftDirty = false;
    } else {
      draftDirty = !isDomainDataEqual(activeDomain, draftData, getProfileData(activeDomain, prof));
    }
    dom.dirtyPill.style.display = draftDirty ? "" : "none";
    dom.saveBtn.disabled = !prof || !draftDirty || isBusy;
    dom.discardBtn.disabled = !prof || !draftDirty || isBusy;

    const totalCount = activeDomain === "feature"
      ? buildFeatureEditorGroups(lastPrompts).length
      : ALL_PARAM_KEYS_COUNT;
    const controlledCount = draftData ? Object.keys(draftData).length : 0;
    dom.statusTextEl.textContent = prof
      ? ("已控制 " + controlledCount + " / " + totalCount + " 项（其余保持预设设置）")
      : "";
  }

  function readLivePresetSnapshot() {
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
    return { prompts: livePrompts, settings: liveSettings };
  }

  function renderFeatureEditor(prof) {
    dom.editorBody.innerHTML = "";
    if (!prof || !draftData) return;
    const groups = buildFeatureEditorGroups(lastPrompts);
    groups.forEach(function (grp) {
      const controlled = Object.prototype.hasOwnProperty.call(draftData, grp.key);
      const selectedIds = controlled ? draftData[grp.key] : [];

      if (grp.isSingle) {
        const row = hd.createElement("div");
        row.className = "yd-scheme-single-row" + (controlled ? "" : " is-keep");
        row.setAttribute("data-yd-scheme-group", grp.key);

        const meta = hd.createElement("div");
        meta.className = "yd-scheme-field-meta";
        const lbl = hd.createElement("span");
        lbl.className = "yd-scheme-field-label";
        lbl.textContent = grp.title;
        meta.appendChild(lbl);
        if (grp.note) {
          const noteEl = hd.createElement("span");
          noteEl.className = "yd-scheme-field-note";
          noteEl.textContent = grp.note;
          meta.appendChild(noteEl);
        }

        const sel = hd.createElement("select");
        sel.className = "yd-select yd-scheme-field-select";
        sel.setAttribute("data-yd-scheme-group-select", grp.key);
        sel.setAttribute("aria-label", grp.title);

        const keepOpt = hd.createElement("option");
        keepOpt.value = KEEP_VALUE;
        keepOpt.textContent = "保持预设设置";
        sel.appendChild(keepOpt);

        if (!grp.required) {
          const noneOpt = hd.createElement("option");
          noneOpt.value = NONE_VALUE;
          noneOpt.textContent = "不启用";
          sel.appendChild(noneOpt);
        }

        grp.options.forEach(function (opt) {
          const o = hd.createElement("option");
          o.value = opt.id;
          o.textContent = opt.label;
          sel.appendChild(o);
        });

        sel.value = !controlled
          ? KEEP_VALUE
          : (selectedIds.length ? selectedIds[0] : (grp.required ? KEEP_VALUE : NONE_VALUE));

        sel.addEventListener("change", function () {
          const v = sel.value;
          if (v === KEEP_VALUE) {
            delete draftData[grp.key];
          } else if (v === NONE_VALUE) {
            draftData[grp.key] = [];
          } else {
            draftData[grp.key] = [v];
          }
          row.classList.toggle("is-keep", v === KEEP_VALUE);
          updateDraftDirtyState();
        });

        row.appendChild(meta);
        row.appendChild(sel);
        dom.editorBody.appendChild(row);
        return;
      }

      // Multi-choice group
      const box = hd.createElement("div");
      box.className = "yd-scheme-multi-box" + (controlled ? "" : " is-keep");
      box.setAttribute("data-yd-scheme-group", grp.key);

      const head = hd.createElement("div");
      head.className = "yd-scheme-multi-head";
      const meta = hd.createElement("div");
      meta.className = "yd-scheme-field-meta";
      const lbl = hd.createElement("span");
      lbl.className = "yd-scheme-field-label";
      lbl.textContent = grp.title;
      const hintEl = hd.createElement("span");
      hintEl.className = "yd-scheme-field-note";
      meta.appendChild(lbl);
      meta.appendChild(hintEl);

      const sw = hd.createElement("button");
      sw.type = "button";
      sw.className = "yd-switch" + (controlled ? " is-checked" : "");
      sw.setAttribute("role", "switch");
      sw.setAttribute("aria-checked", String(controlled));
      sw.setAttribute("aria-label", "控制" + grp.title);
      sw.setAttribute("data-yd-scheme-group-toggle", grp.key);
      sw.title = controlled ? "设为「保持预设设置」" : "开启控制并勾选具体项";
      const thumb = hd.createElement("span");
      thumb.className = "yd-switch-thumb";
      sw.appendChild(thumb);

      const grid = hd.createElement("div");
      grid.className = "yd-check-grid yd-scheme-multi-grid";

      function syncMultiState() {
        const isCtrl = Object.prototype.hasOwnProperty.call(draftData, grp.key);
        const curList = isCtrl ? draftData[grp.key] : [];
        box.classList.toggle("is-keep", !isCtrl);
        sw.classList.toggle("is-checked", isCtrl);
        sw.setAttribute("aria-checked", String(isCtrl));
        hintEl.textContent = isCtrl
          ? (curList.length ? ("已选 " + curList.length + " 项") : "全部不启用")
          : "保持预设设置";
        grid.style.display = isCtrl ? "" : "none";
      }

      grp.options.forEach(function (opt) {
        const lblWrap = hd.createElement("label");
        lblWrap.className = "yd-check-item";
        const chk = hd.createElement("input");
        chk.type = "checkbox";
        chk.checked = selectedIds.indexOf(opt.id) !== -1;
        chk.setAttribute("data-yd-scheme-group-opt", grp.key + ":" + opt.id);
        chk.addEventListener("change", function () {
          if (!Object.prototype.hasOwnProperty.call(draftData, grp.key)) draftData[grp.key] = [];
          const nextSet = draftData[grp.key].filter(function (id) { return id !== opt.id; });
          if (chk.checked) nextSet.push(opt.id);
          draftData[grp.key] = nextSet;
          syncMultiState();
          updateDraftDirtyState();
        });
        lblWrap.appendChild(chk);
        lblWrap.appendChild(hd.createTextNode(opt.label));
        grid.appendChild(lblWrap);
      });

      sw.addEventListener("click", function () {
        if (Object.prototype.hasOwnProperty.call(draftData, grp.key)) {
          delete draftData[grp.key];
        } else {
          const live = captureFeatureSnapshot(readLivePresetSnapshot().prompts);
          draftData[grp.key] = Array.isArray(live[grp.key]) ? live[grp.key].slice() : [];
          grid.querySelectorAll("input[type='checkbox']").forEach(function (c) {
            const attr = c.getAttribute("data-yd-scheme-group-opt") || "";
            const optId = attr.slice(grp.key.length + 1);
            c.checked = draftData[grp.key].indexOf(optId) !== -1;
          });
        }
        syncMultiState();
        updateDraftDirtyState();
      });

      head.appendChild(meta);
      head.appendChild(sw);
      box.appendChild(head);
      box.appendChild(grid);
      syncMultiState();
      dom.editorBody.appendChild(box);
    });
  }

  function renderParamEditor(prof) {
    dom.editorBody.innerHTML = "";
    if (!prof || !draftData) return;
    const liveSettings = readLivePresetSnapshot().settings;

    PARAM_EDITOR_GROUPS.forEach(function (grp) {
      const sec = hd.createElement("div");
      sec.className = "yd-scheme-param-sec";
      const secTitle = hd.createElement("div");
      secTitle.className = "yd-sec-title";
      secTitle.textContent = grp.title;
      sec.appendChild(secTitle);

      const list = hd.createElement("div");
      list.className = "yd-pref-list";

      grp.fields.forEach(function (field) {
        const key = field.key;
        const row = hd.createElement("div");
        row.className = "yd-pref-row yd-scheme-param-row";
        row.setAttribute("data-yd-scheme-param-row", key);

        const left = hd.createElement("label");
        left.className = "yd-scheme-param-left";
        const ctrlChk = hd.createElement("input");
        ctrlChk.type = "checkbox";
        ctrlChk.className = "yd-mem-check";
        ctrlChk.checked = Object.prototype.hasOwnProperty.call(draftData, key);
        ctrlChk.setAttribute("data-yd-scheme-param-ctrl", key);
        ctrlChk.setAttribute("aria-label", "控制 " + field.label);
        const lbl = hd.createElement("span");
        lbl.className = "yd-scheme-field-label";
        lbl.textContent = field.label;
        left.appendChild(ctrlChk);
        left.appendChild(lbl);

        const right = hd.createElement("div");
        right.className = "yd-scheme-param-right";
        const keepTag = hd.createElement("span");
        keepTag.className = "yd-scheme-keep-tag";
        keepTag.textContent = "保持预设设置";

        let ctrlEl = null;
        if (field.kind === "select") {
          ctrlEl = hd.createElement("select");
          ctrlEl.className = "yd-select yd-scheme-param-select";
          ctrlEl.setAttribute("data-yd-scheme-param-val", key);
          field.options.forEach(function (opt) {
            const o = hd.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            ctrlEl.appendChild(o);
          });
          ctrlEl.addEventListener("change", function () {
            if (!Object.prototype.hasOwnProperty.call(draftData, key)) return;
            draftData[key] = normalizeParamValue(key, ctrlEl.value, DEFAULT_PARAM_SETTINGS[key]);
            updateDraftDirtyState();
          });
        } else if (field.kind === "bool") {
          ctrlEl = hd.createElement("button");
          ctrlEl.type = "button";
          ctrlEl.className = "yd-switch";
          ctrlEl.setAttribute("role", "switch");
          ctrlEl.setAttribute("data-yd-scheme-param-val", key);
          const thumb = hd.createElement("span");
          thumb.className = "yd-switch-thumb";
          ctrlEl.appendChild(thumb);
          ctrlEl.addEventListener("click", function () {
            if (!Object.prototype.hasOwnProperty.call(draftData, key)) return;
            draftData[key] = !draftData[key];
            syncParamRow();
            updateDraftDirtyState();
          });
        } else {
          const b = PARAM_BOUNDS[key];
          ctrlEl = hd.createElement("input");
          ctrlEl.type = "number";
          ctrlEl.className = "yd-num-input yd-scheme-param-num";
          ctrlEl.min = String(b.min);
          ctrlEl.max = String(b.max);
          ctrlEl.step = String(b.step);
          ctrlEl.setAttribute("data-yd-scheme-param-val", key);
          ctrlEl.addEventListener("change", function () {
            if (!Object.prototype.hasOwnProperty.call(draftData, key)) return;
            const nextVal = normalizeParamValue(key, ctrlEl.value, draftData[key]);
            draftData[key] = nextVal;
            ctrlEl.value = String(nextVal);
            updateDraftDirtyState();
          });
        }

        function syncParamRow() {
          const isCtrl = Object.prototype.hasOwnProperty.call(draftData, key);
          row.classList.toggle("is-keep", !isCtrl);
          ctrlChk.checked = isCtrl;
          keepTag.style.display = isCtrl ? "none" : "";
          ctrlEl.style.display = isCtrl ? "" : "none";
          if (isCtrl) {
            if (field.kind === "bool") {
              const on = Boolean(draftData[key]);
              ctrlEl.classList.toggle("is-checked", on);
              ctrlEl.setAttribute("aria-checked", String(on));
            } else {
              ctrlEl.value = String(draftData[key]);
            }
          }
        }

        ctrlChk.addEventListener("change", function () {
          if (ctrlChk.checked) {
            draftData[key] = normalizeParamValue(key, liveSettings[key], DEFAULT_PARAM_SETTINGS[key]);
          } else {
            delete draftData[key];
          }
          syncParamRow();
          updateDraftDirtyState();
        });

        right.appendChild(keepTag);
        right.appendChild(ctrlEl);
        row.appendChild(left);
        row.appendChild(right);
        syncParamRow();
        list.appendChild(row);
      });

      sec.appendChild(list);
      dom.editorBody.appendChild(sec);
    });
  }

  function syncSelectOptions(profiles, selectedId, storeOk, noun) {
    const desiredSig = JSON.stringify({
      ok: storeOk,
      ids: profiles.map(function (p) { return [p.id, p.label]; }),
    });
    if (dom.selectEl.__ydSig !== desiredSig) {
      dom.selectEl.__ydSig = desiredSig;
      dom.selectEl.innerHTML = "";
      if (!storeOk || !profiles.length) {
        const placeholder = hd.createElement("option");
        placeholder.value = "";
        placeholder.textContent = storeOk ? ("暂无" + noun) : "方案存储未就绪";
        dom.selectEl.appendChild(placeholder);
      } else {
        profiles.forEach(function (prof) {
          const op = hd.createElement("option");
          op.value = prof.id;
          op.textContent = prof.label;
          dom.selectEl.appendChild(op);
        });
      }
    }
    const targetVal = storeOk && selectedId ? selectedId : "";
    if (dom.selectEl.value !== targetVal) {
      dom.selectEl.value = targetVal;
    }
  }

  function renderModal() {
    activeDomain = resolveTabDomain();
    const store = lastStoreByDomain[activeDomain] || { ok: false, error: "", profiles: [] };
    const storeReady = Boolean(store.ok);
    const noun = getSchemeDomainNoun(activeDomain);
    const selectedProf = storeReady ? getSelectedProfile(activeDomain) : null;

    if (selectedProf && draftData === null) {
      draftData = getProfileData(activeDomain, selectedProf);
      draftDirty = false;
    }

    dom.titleEl.textContent = noun;
    dom.sheetEl.setAttribute("aria-label", noun);
    dom.helpBtn.setAttribute("data-yd-help-toggle", activeDomain === "feature" ? "feature_profiles" : "profiles");
    dom.helpBtn.title = "查看" + noun + "说明";
    dom.countEl.textContent = storeReady ? (store.profiles.length + " / " + MAX_PARAM_PROFILES) : "未就绪";

    syncSelectOptions(store.profiles, selectedProf ? selectedProf.id : "", storeReady, noun);
    dom.selectEl.disabled = !storeReady || !store.profiles.length || isBusy;
    dom.applyBtn.disabled = !storeReady || !selectedProf || isBusy;
    dom.newBtn.disabled = !storeReady || store.profiles.length >= MAX_PARAM_PROFILES || isBusy;
    dom.renameBtn.disabled = !storeReady || !selectedProf || isBusy;
    dom.deleteBtn.disabled = !storeReady || !selectedProf || isBusy;
    dom.captureBtn.disabled = !storeReady || !selectedProf || isBusy;

    if (!storeReady) {
      dom.storeErrEl.textContent = store.error;
      dom.storeErrEl.style.display = "";
    } else {
      dom.storeErrEl.style.display = "none";
    }

    if (storeReady && !store.profiles.length) {
      dom.emptyEl.style.display = "";
      dom.emptyEl.textContent = "暂无" + noun + "，可点击上方「新增」将当前预设保存为新方案。";
      dom.statusBar.style.display = "none";
      dom.editorBody.style.display = "none";
    } else if (!storeReady) {
      dom.emptyEl.style.display = "none";
      dom.statusBar.style.display = "none";
      dom.editorBody.style.display = "none";
    } else {
      dom.emptyEl.style.display = "none";
      dom.statusBar.style.display = "";
      dom.editorBody.style.display = "";
      if (activeDomain === "feature") {
        renderFeatureEditor(selectedProf);
      } else {
        renderParamEditor(selectedProf);
      }
    }

    updateDraftDirtyState();
  }

  function refreshDomainStore(domain) {
    lastStoreByDomain[domain] = profileStore.readDomain(domain);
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

  function sync(data) {
    if (data) {
      if (Array.isArray(data.prompts)) lastPrompts = data.prompts;
      if (data.settings) lastSettings = data.settings;
      if (data.feature && data.feature.store) lastStoreByDomain.feature = data.feature.store;
      if (data.param && data.param.store) lastStoreByDomain.param = data.param.store;
    }
    const tabKey = state.activeTab;
    if (isOpen && tabKey !== "preset" && tabKey !== "params") {
      closeNow({ restoreFocus: false });
    }
    activeDomain = resolveTabDomain();
    renderHandle();
    if (isOpen && !draftDirty) {
      loadDraftFromSelected();
      renderModal();
    }
  }

  function open() {
    if (isCleaned()) return;
    closeHelpPopover();
    activeDomain = resolveTabDomain();
    refreshDomainStore(activeDomain);
    loadDraftFromSelected();
    isOpen = true;
    dom.layerEl.classList.add("is-open");
    dom.layerEl.setAttribute("aria-hidden", "false");
    renderHandle();
    renderModal();
  }

  function closeNow(opts) {
    if (!isOpen) return false;
    closeHelpPopover();
    isOpen = false;
    draftDirty = false;
    draftData = null;
    dom.layerEl.classList.remove("is-open");
    dom.layerEl.setAttribute("aria-hidden", "true");
    renderHandle();
    if (opts && opts.restoreFocus && dom.handleBtn.style.display !== "none" && typeof dom.handleBtn.focus === "function") {
      try { dom.handleBtn.focus({ preventScroll: true }); } catch (e) { try { dom.handleBtn.focus(); } catch (_) {} }
    }
    return true;
  }

  function requestClose(opts) {
    if (!isOpen) return false;
    if (draftDirty && !(opts && opts.force)) {
      openConfirmModal({
        title: "放弃未保存修改",
        message: "当前方案有尚未保存的修改，确定放弃并关闭？",
        confirmLabel: "放弃并关闭",
        cancelLabel: "继续编辑",
        danger: true,
        onConfirm: function () {
          closeNow(opts);
        },
      });
      return true;
    }
    return closeNow(opts);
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
    if (isOpen) requestClose({ restoreFocus: true });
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

  dom.layerEl.addEventListener("click", function (ev) {
    if (ev.target === dom.layerEl) requestClose({ restoreFocus: false });
  });
  dom.closeBtn.addEventListener("click", function () { requestClose({ restoreFocus: true }); });
  dom.footCloseBtn.addEventListener("click", function () { requestClose({ restoreFocus: true }); });

  dom.selectEl.addEventListener("change", function () {
    const nextId = dom.selectEl.value;
    const prevId = selectedIdByDomain[activeDomain];
    if (!nextId || nextId === prevId) return;
    if (draftDirty) {
      dom.selectEl.value = prevId;
      openConfirmModal({
        title: "切换方案",
        message: "当前方案有未保存修改，确定放弃并切换？",
        confirmLabel: "放弃并切换",
        cancelLabel: "继续编辑",
        danger: true,
        onConfirm: function () {
          selectedIdByDomain[activeDomain] = nextId;
          loadDraftFromSelected();
          renderModal();
        },
      });
      return;
    }
    selectedIdByDomain[activeDomain] = nextId;
    loadDraftFromSelected();
    renderModal();
  });

  dom.applyBtn.addEventListener("click", async function () {
    if (isCleaned() || isBusy) return;
    const prof = getSelectedProfile(activeDomain);
    if (!prof || !draftData) return;
    isBusy = true;
    dom.applyBtn.disabled = true;
    try {
      const payload = { id: prof.id, label: prof.label };
      if (activeDomain === "feature") payload.snapshot = cloneDomainData("feature", draftData);
      else payload.settings = cloneDomainData("param", draftData);
      await applySchemeProfile(activeDomain, payload);
    } finally {
      isBusy = false;
      if (!isCleaned() && isOpen) updateDraftDirtyState();
      if (!isCleaned() && isOpen) dom.applyBtn.disabled = false;
    }
  });

  dom.saveBtn.addEventListener("click", async function () {
    if (isCleaned() || isBusy || !draftDirty) return;
    const prof = getSelectedProfile(activeDomain);
    if (!prof || !draftData) return;
    isBusy = true;
    updateDraftDirtyState();
    try {
      const ok = await updateSchemeProfile(activeDomain, prof, cloneDomainData(activeDomain, draftData));
      if (ok) {
        refreshDomainStore(activeDomain);
        loadDraftFromSelected();
        if (!isCleaned() && isOpen) renderModal();
      }
    } finally {
      isBusy = false;
      if (!isCleaned() && isOpen) updateDraftDirtyState();
    }
  });

  dom.discardBtn.addEventListener("click", function () {
    if (!draftDirty) return;
    loadDraftFromSelected();
    renderModal();
  });

  dom.captureBtn.addEventListener("click", function () {
    const prof = getSelectedProfile(activeDomain);
    if (!prof) return;
    const live = readLivePresetSnapshot();
    draftData = activeDomain === "feature"
      ? cloneDomainData("feature", captureFeatureSnapshot(live.prompts))
      : cloneDomainData("param", live.settings);
    renderModal();
    showToast("已读取当前预设到编辑草稿，可按需修改后保存");
  });

  dom.newBtn.addEventListener("click", function () {
    const store = lastStoreByDomain[activeDomain];
    if (!store || !store.ok) {
      showToast((store && store.error) || "方案存储未就绪", true);
      return;
    }
    if (store.profiles.length >= MAX_PARAM_PROFILES) {
      showToast(getSchemeDomainNoun(activeDomain) + "最多支持 " + MAX_PARAM_PROFILES + " 个", true);
      return;
    }
    const live = readLivePresetSnapshot();
    openProfileNameModal({
      domain: activeDomain,
      mode: "create",
      snapshot: activeDomain === "feature" ? captureFeatureSnapshot(live.prompts) : undefined,
      settings: activeDomain === "param" ? live.settings : undefined,
      prompts: live.prompts,
      onSaved: function (createdProf) {
        if (createdProf && createdProf.id) {
          selectedIdByDomain[activeDomain] = createdProf.id;
          refreshDomainStore(activeDomain);
          loadDraftFromSelected();
          if (isOpen) renderModal();
        }
      },
    });
  });

  dom.renameBtn.addEventListener("click", function () {
    const prof = getSelectedProfile(activeDomain);
    if (!prof) return;
    openProfileNameModal({
      domain: activeDomain,
      mode: "rename",
      profile: prof,
      onSaved: function () {
        refreshDomainStore(activeDomain);
        if (isOpen) renderModal();
      },
    });
  });

  dom.deleteBtn.addEventListener("click", function () {
    const prof = getSelectedProfile(activeDomain);
    if (!prof) return;
    const noun = getSchemeDomainNoun(activeDomain);
    openConfirmModal({
      title: "确认删除" + noun,
      message: "确认删除" + noun + "「" + prof.label + "」？当前预设设置不会改变。",
      confirmLabel: "确认删除",
      cancelLabel: "取消",
      danger: true,
      onConfirm: async function () {
        const ops = activeDomain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
        await profileStore.mutateDomain(activeDomain, function (profiles) {
          const res = ops.remove(profiles, prof.id);
          if (!res.ok) throw new Error("未找到目标" + noun);
          return { profiles: res.profiles };
        });
        if (isCleaned()) return;
        selectedIdByDomain[activeDomain] = "";
        refreshDomainStore(activeDomain);
        loadDraftFromSelected();
        if (isOpen) renderModal();
        showToast("已删除" + noun + "「" + prof.label + "」");
      },
    });
  });

  dom.helpBtn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    const topicKey = activeDomain === "feature" ? "feature_profiles" : "profiles";
    const noun = getSchemeDomainNoun(activeDomain);
    openHelpPopover(topicKey, dom.helpBtn, function () {
      return {
        kind: topicKey,
        title: noun,
        store: lastStoreByDomain[activeDomain],
        prompts: lastPrompts,
      };
    }, noun);
  });

  return {
    handleBtn: dom.handleBtn,
    layerEl: dom.layerEl,
    isOpen: function () { return isOpen; },
    getActiveDomain: function () { return activeDomain; },
    applyHandlePosition: applyHandlePosition,
    open: open,
    close: closeNow,
    requestClose: requestClose,
    sync: sync,
    resetView: function () {
      isOpen = false;
      draftDirty = false;
      draftData = null;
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
