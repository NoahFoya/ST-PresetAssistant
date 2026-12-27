import { DEFAULT_PARAM_SETTINGS, MAX_PARAM_PROFILES, PARAM_BOUNDS, REASONING_EFFORT_OPTIONS } from "../core/constants.js";
import { clampNumber, computeSchemeHandlePosition, extractProfileSettings, normalizeParamValue, readPresetSettings, snapSchemeHandlePosition } from "../core/params.js";
import { resolvePresetApi, savePanelState } from "../host/adapters.js";
import { FEATURE_PROFILE_OPS, PARAM_PROFILE_OPS } from "../core/profiles.js";
import { buildFeatureEditorGroups, captureFeatureSnapshot, normalizeFeatureSnapshot } from "../core/prompts_tasks.js";

// In-panel draggable floating scheme handle and centered compact form-row editor supporting 保持预设设置 / 不启用 overrides.

const KEEP_VALUE = "__yd_keep__";
const NONE_VALUE = "__yd_none__";
const CUSTOM_VALUE = "__yd_custom__";

const PARAM_EDITOR_GROUPS = [
  {
    title: "推理参数",
    fields: [
      { key: "reasoning_effort", label: "思考深度", kind: "select", options: REASONING_EFFORT_OPTIONS },
      { key: "max_completion_tokens", label: "最大回复长度（Token）", kind: "number" },
      { key: "max_context", label: "最大上下文长度（Token）", kind: "number" },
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
  sheetEl.setAttribute("aria-label", "方案管理");
  sheetEl.tabIndex = -1;

  // Header
  const headEl = hd.createElement("div");
  headEl.className = "yd-scheme-head";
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

  const closeBtn = hd.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "yd-icon-btn is-icon-only";
  closeBtn.setAttribute("data-yd-action", "close-scheme-drawer");
  closeBtn.title = "关闭";
  closeBtn.setAttribute("aria-label", "关闭方案管理");
  closeBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));
  headEl.appendChild(titleWrap);
  headEl.appendChild(closeBtn);

  // Top controls: Row 1 [select] [应用]; Row 2 six equal-width icon buttons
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
  applyBtn.className = "yd-btn-primary yd-scheme-apply-btn";
  applyBtn.setAttribute("data-yd-action", "apply-scheme");
  applyBtn.title = "将当前编辑内容应用到预设";
  applyBtn.textContent = "应用";
  selectRow.appendChild(selectEl);
  selectRow.appendChild(applyBtn);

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

  const saveBtn = makeIconBtn("save-scheme", ui.ICON_SPECS.save, "保存修改到所选方案", "is-primary");
  const newBtn = makeIconBtn("add-custom-profile", ui.ICON_SPECS.plus, "新增方案（从当前预设创建）", "");
  const renameBtn = makeIconBtn("rename-profile", ui.ICON_SPECS.pencil, "重命名所选方案", "");
  const captureBtn = makeIconBtn("capture-from-preset", ui.ICON_SPECS.download, "从当前预设读取到草稿", "");
  const discardBtn = makeIconBtn("discard-scheme-draft", ui.ICON_SPECS.rotateCcw, "放弃未保存改动", "");
  const deleteBtn = makeIconBtn("delete-profile", ui.ICON_SPECS.trash, "删除所选方案", "is-danger");

  toolbarEl.appendChild(saveBtn);
  toolbarEl.appendChild(newBtn);
  toolbarEl.appendChild(renameBtn);
  toolbarEl.appendChild(captureBtn);
  toolbarEl.appendChild(discardBtn);
  toolbarEl.appendChild(deleteBtn);

  controlsEl.appendChild(selectRow);
  controlsEl.appendChild(toolbarEl);

  const storeErrEl = hd.createElement("div");
  storeErrEl.className = "yd-error-banner yd-scheme-err";
  storeErrEl.setAttribute("data-yd-global-store-error", "true");
  storeErrEl.style.display = "none";

  const emptyEl = hd.createElement("div");
  emptyEl.className = "yd-scheme-empty";
  emptyEl.setAttribute("data-yd-scheme-empty", "true");
  emptyEl.style.display = "none";

  // Compact borderless form-row container with inline status count
  const configBox = hd.createElement("div");
  configBox.className = "yd-scheme-config-box";

  const configHead = hd.createElement("div");
  configHead.className = "yd-scheme-config-head";
  const configTitle = hd.createElement("span");
  configTitle.textContent = "方案配置";
  const statusTextEl = hd.createElement("span");
  statusTextEl.className = "yd-scheme-status-text";
  statusTextEl.setAttribute("data-yd-scheme-status", "true");
  configHead.appendChild(configTitle);
  configHead.appendChild(statusTextEl);

  const editorBody = hd.createElement("div");
  editorBody.className = "yd-scheme-editor-body";
  editorBody.setAttribute("data-yd-scheme-editor-body", "true");

  configBox.appendChild(configHead);
  configBox.appendChild(editorBody);

  sheetEl.appendChild(headEl);
  sheetEl.appendChild(controlsEl);
  sheetEl.appendChild(storeErrEl);
  sheetEl.appendChild(emptyEl);
  sheetEl.appendChild(configBox);

  layerEl.appendChild(maskEl);
  layerEl.appendChild(sheetEl);

  return {
    handleBtn,
    layerEl,
    maskEl,
    sheetEl,
    titleEl,
    countEl,
    helpBtn,
    closeBtn,
    selectEl,
    applyBtn,
    saveBtn,
    newBtn,
    renameBtn,
    captureBtn,
    discardBtn,
    deleteBtn,
    storeErrEl,
    emptyEl,
    configBox,
    statusTextEl,
    editorBody,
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
  let collapsedCatKeys = new Set();
  let multiModeByKey = new Map();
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

  function deriveMultiModesFromDraft() {
    multiModeByKey.clear();
    if (activeDomain !== "feature" || !draftData) return;
    buildFeatureEditorGroups(lastPrompts).forEach(function (grp) {
      if (grp.isSingle) return;
      if (!Object.prototype.hasOwnProperty.call(draftData, grp.key)) {
        multiModeByKey.set(grp.key, "keep");
      } else if (Array.isArray(draftData[grp.key]) && draftData[grp.key].length > 0) {
        multiModeByKey.set(grp.key, "custom");
      } else {
        multiModeByKey.set(grp.key, "none");
      }
    });
  }

  function loadDraftFromSelected() {
    const prof = getSelectedProfile(activeDomain);
    draftData = prof ? getProfileData(activeDomain, prof) : null;
    draftDirty = false;
    deriveMultiModesFromDraft();
  }

  function syncControlsDisabled() {
    const store = lastStoreByDomain[activeDomain] || { ok: false, profiles: [] };
    const storeReady = Boolean(store.ok);
    const prof = storeReady ? getSelectedProfile(activeDomain) : null;
    dom.selectEl.disabled = !storeReady || !store.profiles.length || isBusy;
    dom.applyBtn.disabled = !storeReady || !prof || isBusy;
    dom.newBtn.disabled = !storeReady || store.profiles.length >= MAX_PARAM_PROFILES || isBusy;
    dom.renameBtn.disabled = !storeReady || !prof || isBusy;
    dom.deleteBtn.disabled = !storeReady || !prof || isBusy;
    dom.captureBtn.disabled = !storeReady || !prof || isBusy;
    dom.saveBtn.disabled = !prof || !draftDirty || isBusy;
    dom.discardBtn.disabled = !prof || !draftDirty || isBusy;
  }

  function updateDraftDirtyState() {
    const prof = getSelectedProfile(activeDomain);
    if (!prof || !draftData) {
      draftDirty = false;
    } else {
      draftDirty = !isDomainDataEqual(activeDomain, draftData, getProfileData(activeDomain, prof));
    }
    dom.selectEl.classList.toggle("is-dirty", Boolean(prof && draftDirty));
    dom.statusTextEl.classList.toggle("is-dirty", Boolean(prof && draftDirty));
    dom.statusTextEl.textContent = prof && draftDirty ? "未保存" : "";
    syncControlsDisabled();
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

  function createCollapsibleCategory(catKey, catTitle) {
    const isCollapsed = collapsedCatKeys.has(catKey);
    const sec = hd.createElement("div");
    sec.className = "yd-scheme-cat" + (isCollapsed ? " is-collapsed" : "");
    sec.setAttribute("data-yd-scheme-cat", catKey);

    const headBtn = hd.createElement("button");
    headBtn.type = "button";
    headBtn.className = "yd-scheme-cat-head";
    headBtn.setAttribute("aria-expanded", String(!isCollapsed));
    headBtn.setAttribute("data-yd-scheme-cat-toggle", catKey);

    const titleEl = hd.createElement("span");
    titleEl.className = "yd-scheme-cat-title";
    titleEl.textContent = catTitle;

    const chev = hd.createElement("span");
    chev.className = "yd-scheme-chev";
    chev.appendChild(ctx.ui.createStrokeIcon(ctx.ui.ICON_SPECS.chevronDown));

    headBtn.appendChild(titleEl);
    headBtn.appendChild(chev);

    const bodyEl = hd.createElement("div");
    bodyEl.className = "yd-scheme-cat-body";
    bodyEl.style.display = isCollapsed ? "none" : "";

    headBtn.addEventListener("click", function () {
      const nextCollapsed = !collapsedCatKeys.has(catKey);
      if (nextCollapsed) collapsedCatKeys.add(catKey);
      else collapsedCatKeys.delete(catKey);
      sec.classList.toggle("is-collapsed", nextCollapsed);
      headBtn.setAttribute("aria-expanded", String(!nextCollapsed));
      bodyEl.style.display = nextCollapsed ? "none" : "";
    });

    sec.appendChild(headBtn);
    sec.appendChild(bodyEl);
    return { sec: sec, bodyEl: bodyEl };
  }

  function renderFeatureEditor(prof) {
    dom.editorBody.innerHTML = "";
    if (!prof || !draftData) return;
    const groups = buildFeatureEditorGroups(lastPrompts);

    const catOrder = [];
    const catByKey = {};
    groups.forEach(function (grp) {
      const cKey = grp.categoryKey || "other_groups";
      const cTitle = grp.categoryTitle || "其他分组";
      if (!catByKey[cKey]) {
        catByKey[cKey] = { key: cKey, title: cTitle, groups: [] };
        catOrder.push(catByKey[cKey]);
      }
      catByKey[cKey].groups.push(grp);
    });

    catOrder.forEach(function (cat) {
      const catRec = createCollapsibleCategory("feature:" + cat.key, cat.title);

      cat.groups.forEach(function (grp) {
        if (grp.isSingle) {
          const controlled = Object.prototype.hasOwnProperty.call(draftData, grp.key);
          const selectedIds = controlled ? draftData[grp.key] : [];
          const row = hd.createElement("div");
          row.className = "yd-scheme-kv-row yd-scheme-single-row" + (controlled ? "" : " is-keep");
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
          catRec.bodyEl.appendChild(row);
        } else {
          const curMode = multiModeByKey.get(grp.key)
            || (Object.prototype.hasOwnProperty.call(draftData, grp.key)
              ? (draftData[grp.key].length > 0 ? "custom" : "none")
              : "keep");
          const selectedIds = Object.prototype.hasOwnProperty.call(draftData, grp.key)
            ? draftData[grp.key]
            : [];

          const item = hd.createElement("div");
          item.className = "yd-scheme-multi-item" + (curMode === "keep" ? " is-keep" : "");
          item.setAttribute("data-yd-scheme-group", grp.key);

          const row = hd.createElement("div");
          row.className = "yd-scheme-kv-row yd-scheme-single-row" + (curMode === "keep" ? " is-keep" : "");

          const meta = hd.createElement("div");
          meta.className = "yd-scheme-field-meta";
          const lbl = hd.createElement("span");
          lbl.className = "yd-scheme-field-label";
          lbl.textContent = grp.title;
          meta.appendChild(lbl);

          const sel = hd.createElement("select");
          sel.className = "yd-select yd-scheme-field-select";
          sel.setAttribute("data-yd-scheme-group-select", grp.key);
          sel.setAttribute("aria-label", grp.title);

          const keepOpt = hd.createElement("option");
          keepOpt.value = KEEP_VALUE;
          keepOpt.textContent = "保持预设设置";
          const noneOpt = hd.createElement("option");
          noneOpt.value = NONE_VALUE;
          noneOpt.textContent = "不启用";
          const customOpt = hd.createElement("option");
          customOpt.value = CUSTOM_VALUE;
          customOpt.textContent = "使用勾选项";
          sel.appendChild(keepOpt);
          sel.appendChild(noneOpt);
          sel.appendChild(customOpt);
          sel.value = curMode === "custom" ? CUSTOM_VALUE : (curMode === "none" ? NONE_VALUE : KEEP_VALUE);

          const grid = hd.createElement("div");
          grid.className = "yd-check-grid yd-scheme-multi-grid";
          grid.style.display = curMode === "custom" ? "" : "none";

          function syncMultiModeUI(mode) {
            multiModeByKey.set(grp.key, mode);
            item.classList.toggle("is-keep", mode === "keep");
            row.classList.toggle("is-keep", mode === "keep");
            grid.style.display = mode === "custom" ? "" : "none";
          }

          const checkboxEls = [];
          grp.options.forEach(function (opt) {
            const lblWrap = hd.createElement("label");
            lblWrap.className = "yd-check-item";
            const chk = hd.createElement("input");
            chk.type = "checkbox";
            chk.checked = selectedIds.indexOf(opt.id) !== -1;
            chk.setAttribute("data-yd-scheme-group-opt", grp.key + ":" + opt.id);
            chk.addEventListener("change", function () {
              const prevList = Array.isArray(draftData[grp.key]) ? draftData[grp.key] : [];
              const nextSet = prevList.filter(function (id) { return id !== opt.id; });
              if (chk.checked) nextSet.push(opt.id);
              draftData[grp.key] = nextSet;
              syncMultiModeUI("custom");
              updateDraftDirtyState();
            });
            checkboxEls.push(chk);
            lblWrap.appendChild(chk);
            lblWrap.appendChild(hd.createTextNode(opt.label));
            grid.appendChild(lblWrap);
          });

          sel.addEventListener("change", function () {
            const v = sel.value;
            if (v === KEEP_VALUE) {
              delete draftData[grp.key];
              checkboxEls.forEach(function (c) { c.checked = false; });
              syncMultiModeUI("keep");
            } else if (v === NONE_VALUE) {
              draftData[grp.key] = [];
              checkboxEls.forEach(function (c) { c.checked = false; });
              syncMultiModeUI("none");
            } else {
              // Start blank when switching to 使用勾选项, and stay in 使用勾选项 even when 0 boxes checked.
              draftData[grp.key] = [];
              checkboxEls.forEach(function (c) { c.checked = false; });
              syncMultiModeUI("custom");
            }
            updateDraftDirtyState();
          });

          row.appendChild(meta);
          row.appendChild(sel);
          item.appendChild(row);
          item.appendChild(grid);
          catRec.bodyEl.appendChild(item);
        }
      });

      dom.editorBody.appendChild(catRec.sec);
    });
  }

  function renderParamEditor(prof) {
    dom.editorBody.innerHTML = "";
    if (!prof || !draftData) return;

    PARAM_EDITOR_GROUPS.forEach(function (grp) {
      const catRec = createCollapsibleCategory("param:" + grp.title, grp.title);

      grp.fields.forEach(function (field) {
        const key = field.key;
        const row = hd.createElement("div");
        row.className = "yd-scheme-kv-row yd-scheme-param-row";
        row.setAttribute("data-yd-scheme-param-row", key);

        const lbl = hd.createElement("span");
        lbl.className = "yd-scheme-field-label";
        lbl.textContent = field.label;

        let ctrlEl = null;
        if (field.kind === "select") {
          ctrlEl = hd.createElement("select");
          ctrlEl.className = "yd-select yd-scheme-param-select";
          ctrlEl.setAttribute("data-yd-scheme-param-val", key);
          ctrlEl.setAttribute("aria-label", field.label);
          field.options.forEach(function (opt) {
            const o = hd.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            ctrlEl.appendChild(o);
          });
          ctrlEl.value = String(draftData[key]);
          ctrlEl.addEventListener("change", function () {
            draftData[key] = normalizeParamValue(key, ctrlEl.value, DEFAULT_PARAM_SETTINGS[key]);
            updateDraftDirtyState();
          });
        } else if (field.kind === "bool") {
          const on = Boolean(draftData[key]);
          ctrlEl = hd.createElement("button");
          ctrlEl.type = "button";
          ctrlEl.className = "yd-switch" + (on ? " is-checked" : "");
          ctrlEl.setAttribute("role", "switch");
          ctrlEl.setAttribute("aria-checked", String(on));
          ctrlEl.setAttribute("aria-label", field.label);
          ctrlEl.setAttribute("data-yd-scheme-param-val", key);
          const thumb = hd.createElement("span");
          thumb.className = "yd-switch-thumb";
          ctrlEl.appendChild(thumb);
          ctrlEl.addEventListener("click", function () {
            const nextOn = !draftData[key];
            draftData[key] = nextOn;
            ctrlEl.classList.toggle("is-checked", nextOn);
            ctrlEl.setAttribute("aria-checked", String(nextOn));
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
          ctrlEl.setAttribute("aria-label", field.label);
          ctrlEl.setAttribute("data-yd-scheme-param-val", key);
          ctrlEl.value = String(draftData[key]);
          ctrlEl.addEventListener("change", function () {
            const nextVal = normalizeParamValue(key, ctrlEl.value, draftData[key]);
            draftData[key] = nextVal;
            ctrlEl.value = String(nextVal);
            updateDraftDirtyState();
          });
        }

        row.appendChild(lbl);
        row.appendChild(ctrlEl);
        catRec.bodyEl.appendChild(row);
      });
      dom.editorBody.appendChild(catRec.sec);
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
      deriveMultiModesFromDraft();
    }

    dom.titleEl.textContent = noun;
    dom.sheetEl.setAttribute("aria-label", noun);
    dom.helpBtn.setAttribute("data-yd-help-toggle", activeDomain === "feature" ? "feature_profiles" : "profiles");
    dom.helpBtn.title = "查看" + noun + "说明";
    dom.countEl.textContent = storeReady ? (store.profiles.length + " / " + MAX_PARAM_PROFILES) : "未就绪";

    syncSelectOptions(store.profiles, selectedProf ? selectedProf.id : "", storeReady, noun);
    syncControlsDisabled();

    if (!storeReady) {
      dom.storeErrEl.textContent = store.error;
      dom.storeErrEl.style.display = "";
    } else {
      dom.storeErrEl.style.display = "none";
    }

    if (storeReady && !store.profiles.length) {
      dom.emptyEl.style.display = "";
      dom.emptyEl.textContent = "暂无" + noun + "，点击上方「+」将当前预设存为新方案。";
      dom.configBox.style.display = "none";
    } else if (!storeReady) {
      dom.emptyEl.style.display = "none";
      dom.configBox.style.display = "none";
    } else {
      dom.emptyEl.style.display = "none";
      dom.configBox.style.display = "";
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
    collapsedCatKeys.clear();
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
    multiModeByKey.clear();
    collapsedCatKeys.clear();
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

  dom.maskEl.addEventListener("click", function () { requestClose({ restoreFocus: true }); });
  dom.closeBtn.addEventListener("click", function () { requestClose({ restoreFocus: true }); });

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
    syncControlsDisabled();
    try {
      const payload = { id: prof.id, label: prof.label };
      if (activeDomain === "feature") payload.snapshot = cloneDomainData("feature", draftData);
      else payload.settings = cloneDomainData("param", draftData);
      await applySchemeProfile(activeDomain, payload);
    } finally {
      isBusy = false;
      if (!isCleaned() && isOpen) updateDraftDirtyState();
    }
  });

  dom.saveBtn.addEventListener("click", async function () {
    if (isCleaned() || isBusy || !draftDirty) return;
    const prof = getSelectedProfile(activeDomain);
    if (!prof || !draftData) return;
    isBusy = true;
    syncControlsDisabled();
    let savedOk = false;
    try {
      savedOk = await updateSchemeProfile(activeDomain, prof, cloneDomainData(activeDomain, draftData));
    } finally {
      isBusy = false;
      if (!isCleaned() && isOpen) {
        if (savedOk) {
          refreshDomainStore(activeDomain);
          loadDraftFromSelected();
          renderModal();
        } else {
          updateDraftDirtyState();
        }
      }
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
    deriveMultiModesFromDraft();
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
      multiModeByKey.clear();
      collapsedCatKeys.clear();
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
