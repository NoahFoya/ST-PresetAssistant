import { DEFAULT_MEMORY_DEPTH, DEFAULT_VOLUME_BATCH_SIZE, MAX_VOLUME_BATCH_SIZE, MIN_VOLUME_BATCH_SIZE, NOTES_MODULE_ID, SUMMARY_MODULE_ID, VOLUMES_MODULE_ID } from "../../core/constants.js";
import { DEFAULT_VOLUME_SUMMARY_PROMPT, VOLUME_API_SOURCES, normalizeVolumeApiConfig, normalizeVolumeContextConfig, normalizeVolumeSummaryPrompt } from "../../core/memory/index.js";
import { loadMemoryPrefs, resolveVolumeGenHelpers, saveMemoryPrefs } from "../../host/adapters.js";
import { parseDepthInt } from "../../core/regex.js";

// Memory settings sub-tab: mirrors the Assistant tab's .yd-pref-list visual grammar.
function createMemorySettingsPane(deps) {
  const {
    hd,
    buildHelpHead,
    showToast,
    isCleaned,
    syncRegexChange,
    applyMemoryDepthToTavernList,
    renderFromPreset,
    togglePresetMemoryModule,
    resolveCurrentPresetSafe,
    renderMemoryTab,
    setSwitchVisual,
    isPresetPromptEnabled,
    readLiveMemoryDepth,
  } = deps;

  const pane = hd.createElement("div");
  pane.className = "yd-mem-settings-pane";
  pane.setAttribute("data-yd-mem-settings-pane", "true");
  pane.style.display = "none";

  function createPrefSwitchRow(titleText, descText, attrKey, onToggle) {
    const row = hd.createElement("div");
    row.className = "yd-pref-row";
    row.setAttribute("data-yd-mem-setting-row", attrKey);

    const inline = hd.createElement("div");
    inline.className = "yd-pref-row-inline";

    const meta = hd.createElement("div");
    meta.className = "yd-pref-meta";
    const titleEl = hd.createElement("span");
    titleEl.className = "yd-pref-title";
    titleEl.textContent = titleText;
    const descEl = hd.createElement("span");
    descEl.className = "yd-pref-desc";
    descEl.textContent = descText;
    meta.appendChild(titleEl);
    meta.appendChild(descEl);

    const sw = hd.createElement("button");
    sw.type = "button";
    sw.className = "yd-switch";
    sw.setAttribute("role", "switch");
    sw.setAttribute("data-yd-mem-toggle", attrKey);
    const thumb = hd.createElement("span");
    thumb.className = "yd-switch-thumb";
    sw.appendChild(thumb);
    sw.addEventListener("click", onToggle);

    inline.appendChild(meta);
    inline.appendChild(sw);
    row.appendChild(inline);
    return { row: row, sw: sw };
  }

  function createPrefNumberRow(titleText, descText, attrKey, ariaLabel, unitText, minVal, maxVal) {
    const row = hd.createElement("label");
    row.className = "yd-pref-row";
    row.setAttribute("data-yd-mem-param-row", attrKey);

    const inline = hd.createElement("div");
    inline.className = "yd-pref-row-inline";

    const meta = hd.createElement("div");
    meta.className = "yd-pref-meta";
    const titleEl = hd.createElement("span");
    titleEl.className = "yd-pref-title";
    titleEl.textContent = titleText;
    const descEl = hd.createElement("span");
    descEl.className = "yd-pref-desc";
    descEl.textContent = descText;
    meta.appendChild(titleEl);
    meta.appendChild(descEl);

    const ctrl = hd.createElement("span");
    ctrl.className = "yd-rx-param-ctrl";
    const input = hd.createElement("input");
    input.type = "number";
    input.min = String(minVal);
    input.max = String(maxVal);
    input.step = "1";
    input.className = "yd-rx-param-input";
    input.setAttribute("data-yd-mem-param", attrKey);
    input.setAttribute("aria-label", ariaLabel);
    const unit = hd.createElement("span");
    unit.className = "yd-rx-param-unit";
    unit.textContent = unitText;
    ctrl.appendChild(input);
    ctrl.appendChild(unit);

    inline.appendChild(meta);
    inline.appendChild(ctrl);
    row.appendChild(inline);
    return { row: row, input: input };
  }

  // Section 1: 功能开关
  const switchSec = hd.createElement("div");
  switchSec.className = "yd-sec";
  buildHelpHead(switchSec, "功能开关", "memory_panel", "", null, {
    getContext: function () {
      return { kind: "memory", title: "记忆管理" };
    },
  });
  const switchList = hd.createElement("div");
  switchList.className = "yd-pref-list yd-sec-body";

  const notesRow = createPrefSwitchRow(
    "启用笔记",
    "记录待续事项与创作方向，仅在「续写故事」时发给 AI",
    "notes",
    function () {
      togglePresetMemoryModule(NOTES_MODULE_ID, "启用笔记");
    }
  );
  const summaryRow = createPrefSwitchRow(
    "启用摘要",
    "随 AI 回复记录当轮事件，超出保留层数后替代正文发送",
    "summary",
    function () {
      togglePresetMemoryModule(SUMMARY_MODULE_ID, "启用摘要");
    }
  );
  const volumesRow = createPrefSwitchRow(
    "启用总结",
    "将多轮剧情整理为独立总结，并隐藏对应原楼层",
    "volumes",
    function () {
      togglePresetMemoryModule(VOLUMES_MODULE_ID, "启用总结");
    }
  );
  const autoVolRow = createPrefSwitchRow(
    "启用自动总结",
    "待总结楼层达到间隔时自动生成总结，并隐藏原楼层",
    "auto-volume",
    function () {
      const cur = loadMemoryPrefs();
      const nextFlag = !cur.autoVolumeEnabled;
      saveMemoryPrefs({ autoVolumeEnabled: nextFlag });
      renderMemoryTab(resolveCurrentPresetSafe());
      showToast(nextFlag ? "已开启「启用自动总结」" : "已关闭「启用自动总结」");
    }
  );

  switchList.appendChild(notesRow.row);
  switchList.appendChild(summaryRow.row);
  switchList.appendChild(volumesRow.row);
  switchList.appendChild(autoVolRow.row);
  switchSec.appendChild(switchList);

  // Section 2: 层数设置
  const paramSec = hd.createElement("div");
  paramSec.className = "yd-sec";
  buildHelpHead(paramSec, "层数设置", null, "", null);
  const paramList = hd.createElement("div");
  paramList.className = "yd-pref-list yd-sec-body";

  const layerRow = createPrefNumberRow(
    "保留正文层数",
    "最近 N 层仅发正文，更早的有摘要楼层改为仅发摘要",
    "memory-depth",
    "保留正文层数（层）",
    "层",
    0,
    999
  );
  const batchRow = createPrefNumberRow(
    "自动总结间隔",
    "待总结楼层达到此数量时自动触发",
    "volume-batch-size",
    "自动总结间隔（层）",
    "层",
    MIN_VOLUME_BATCH_SIZE,
    MAX_VOLUME_BATCH_SIZE
  );

  const floorModeRow = hd.createElement("div");
  floorModeRow.className = "yd-pref-row";
  floorModeRow.setAttribute("data-yd-mem-display-row", "floor-mode");
  const floorModeInline = hd.createElement("div");
  floorModeInline.className = "yd-pref-row-inline yd-pref-select-row";
  const floorModeMeta = hd.createElement("div");
  floorModeMeta.className = "yd-pref-meta";
  const floorModeTitle = hd.createElement("span");
  floorModeTitle.className = "yd-pref-title";
  floorModeTitle.textContent = "楼层编号显示";
  const floorModeDesc = hd.createElement("span");
  floorModeDesc.className = "yd-pref-desc";
  floorModeDesc.textContent = "切换记忆页与选择器中的楼层编号显示；搜索同时支持 #x 与 Dx";
  floorModeMeta.appendChild(floorModeTitle);
  floorModeMeta.appendChild(floorModeDesc);
  const floorModeSelect = hd.createElement("select");
  floorModeSelect.className = "yd-select yd-pref-inline-select";
  floorModeSelect.setAttribute("data-yd-mem-display", "floor-mode");
  floorModeSelect.setAttribute("aria-label", "楼层编号显示");
  [
    { value: "floor", label: "楼层号 (#x)" },
    { value: "depth", label: "倒数深度 (Dx)" },
  ].forEach(function (opt) {
    const o = hd.createElement("option");
    o.value = opt.value;
    o.textContent = opt.label;
    floorModeSelect.appendChild(o);
  });
  floorModeInline.appendChild(floorModeMeta);
  floorModeInline.appendChild(floorModeSelect);
  floorModeRow.appendChild(floorModeInline);

  paramList.appendChild(layerRow.row);
  paramList.appendChild(batchRow.row);
  paramList.appendChild(floorModeRow);
  paramSec.appendChild(paramList);

  // Section 3: 总结 API 配置（仅存浏览器本地）
  const apiSec = hd.createElement("div");
  apiSec.className = "yd-sec";
  buildHelpHead(apiSec, "总结 API 配置", null, "", null, {
    ruleBadge: "仅存本机",
    ruleTone: "multi",
  });
  const apiList = hd.createElement("div");
  apiList.className = "yd-pref-list yd-sec-body";

  const modeRow = hd.createElement("div");
  modeRow.className = "yd-pref-row";
  const modeHead = hd.createElement("div");
  modeHead.className = "yd-pref-row-head";
  const modeTitle = hd.createElement("span");
  modeTitle.className = "yd-pref-title";
  modeTitle.textContent = "API 来源";
  const modeSelect = hd.createElement("select");
  modeSelect.className = "yd-select";
  modeSelect.setAttribute("data-yd-mem-api", "mode");
  modeSelect.setAttribute("aria-label", "总结 API 来源");
  [
    { value: "current", label: "跟随酒馆主API" },
    { value: "profile", label: "酒馆API预设" },
    { value: "custom", label: "自定义" },
  ].forEach(function (opt) {
    const o = hd.createElement("option");
    o.value = opt.value;
    o.textContent = opt.label;
    modeSelect.appendChild(o);
  });
  modeHead.appendChild(modeTitle);
  modeRow.appendChild(modeHead);
  modeRow.appendChild(modeSelect);

  const profileRow = hd.createElement("div");
  profileRow.className = "yd-pref-row";
  profileRow.style.display = "none";
  const profileTitle = hd.createElement("span");
  profileTitle.className = "yd-pref-title";
  profileTitle.textContent = "API 预设";
  const profileCtrl = hd.createElement("div");
  profileCtrl.className = "yd-mem-api-row";
  const profileSelect = hd.createElement("select");
  profileSelect.className = "yd-select";
  profileSelect.setAttribute("data-yd-mem-api", "profileId");
  profileSelect.setAttribute("aria-label", "酒馆 API 预设");
  const profileRefreshBtn = hd.createElement("button");
  profileRefreshBtn.type = "button";
  profileRefreshBtn.className = "yd-mini-link";
  profileRefreshBtn.setAttribute("data-yd-action", "mem-refresh-profiles");
  profileRefreshBtn.textContent = "刷新";
  const legacyProxyHint = hd.createElement("div");
  legacyProxyHint.className = "yd-pref-desc";
  legacyProxyHint.style.display = "none";
  profileCtrl.appendChild(profileSelect);
  profileCtrl.appendChild(profileRefreshBtn);
  profileRow.appendChild(profileTitle);
  profileRow.appendChild(profileCtrl);
  profileRow.appendChild(legacyProxyHint);
  let profileNameById = {};

  const customUrlRow = hd.createElement("div");
  customUrlRow.className = "yd-pref-row";
  customUrlRow.style.display = "none";
  const customUrlTitle = hd.createElement("span");
  customUrlTitle.className = "yd-pref-title";
  customUrlTitle.textContent = "API URL";
  const apiUrlInput = hd.createElement("input");
  apiUrlInput.type = "url";
  apiUrlInput.className = "yd-input";
  apiUrlInput.placeholder = "https://api.example.com/v1";
  apiUrlInput.setAttribute("data-yd-mem-api", "apiurl");
  apiUrlInput.setAttribute("aria-label", "自定义 API URL");
  customUrlRow.appendChild(customUrlTitle);
  customUrlRow.appendChild(apiUrlInput);

  const customKeyRow = hd.createElement("div");
  customKeyRow.className = "yd-pref-row";
  customKeyRow.style.display = "none";
  const customKeyTitle = hd.createElement("span");
  customKeyTitle.className = "yd-pref-title";
  customKeyTitle.textContent = "API Key";
  const apiKeyInput = hd.createElement("input");
  apiKeyInput.type = "password";
  apiKeyInput.autocomplete = "off";
  apiKeyInput.className = "yd-input";
  apiKeyInput.placeholder = "留空表示无需 Key";
  apiKeyInput.setAttribute("data-yd-mem-api", "key");
  apiKeyInput.setAttribute("aria-label", "自定义 API Key");
  customKeyRow.appendChild(customKeyTitle);
  customKeyRow.appendChild(apiKeyInput);

  const customSourceRow = hd.createElement("div");
  customSourceRow.className = "yd-pref-row";
  customSourceRow.style.display = "none";
  const customSourceTitle = hd.createElement("span");
  customSourceTitle.className = "yd-pref-title";
  customSourceTitle.textContent = "API 类型";
  const sourceSelect = hd.createElement("select");
  sourceSelect.className = "yd-select";
  sourceSelect.setAttribute("data-yd-mem-api", "source");
  sourceSelect.setAttribute("aria-label", "自定义 API 类型");
  VOLUME_API_SOURCES.forEach(function (src) {
    const o = hd.createElement("option");
    o.value = src;
    o.textContent = src;
    sourceSelect.appendChild(o);
  });
  customSourceRow.appendChild(customSourceTitle);
  customSourceRow.appendChild(sourceSelect);

  const modelRow = hd.createElement("div");
  modelRow.className = "yd-pref-row";
  const modelTitle = hd.createElement("span");
  modelTitle.className = "yd-pref-title";
  modelTitle.textContent = "模型名称（可选）";
  const modelCtrl = hd.createElement("div");
  modelCtrl.className = "yd-mem-api-row";
  const modelInput = hd.createElement("input");
  modelInput.type = "text";
  modelInput.className = "yd-input";
  modelInput.placeholder = "留空沿用默认模型";
  modelInput.setAttribute("list", "yd-mem-model-list");
  modelInput.setAttribute("data-yd-mem-api", "model");
  modelInput.setAttribute("aria-label", "总结模型名称");
  const modelDatalist = hd.createElement("datalist");
  modelDatalist.id = "yd-mem-model-list";
  const fetchModelsBtn = hd.createElement("button");
  fetchModelsBtn.type = "button";
  fetchModelsBtn.className = "yd-mini-link";
  fetchModelsBtn.setAttribute("data-yd-action", "mem-fetch-models");
  fetchModelsBtn.textContent = "拉取模型";
  fetchModelsBtn.style.display = "none";
  modelCtrl.appendChild(modelInput);
  modelCtrl.appendChild(fetchModelsBtn);
  modelRow.appendChild(modelTitle);
  modelRow.appendChild(modelCtrl);
  modelRow.appendChild(modelDatalist);

  const sampleRow = hd.createElement("div");
  sampleRow.className = "yd-pref-row";
  const sampleGrid = hd.createElement("div");
  sampleGrid.className = "yd-mem-range-grid";
  const tempWrap = hd.createElement("div");
  tempWrap.className = "yd-field";
  const tempLbl = hd.createElement("label");
  tempLbl.className = "yd-field-label";
  tempLbl.textContent = "温度（可选）";
  const tempInput = hd.createElement("input");
  tempInput.type = "number";
  tempInput.min = "0";
  tempInput.max = "2";
  tempInput.step = "0.05";
  tempInput.className = "yd-input";
  tempInput.placeholder = "沿用默认";
  tempInput.setAttribute("data-yd-mem-api", "temperature");
  tempInput.setAttribute("aria-label", "总结温度");
  tempWrap.appendChild(tempLbl);
  tempWrap.appendChild(tempInput);

  const maxTokWrap = hd.createElement("div");
  maxTokWrap.className = "yd-field";
  const maxTokLbl = hd.createElement("label");
  maxTokLbl.className = "yd-field-label";
  maxTokLbl.textContent = "最大回复长度（Token）";
  const maxTokInput = hd.createElement("input");
  maxTokInput.type = "number";
  maxTokInput.min = "1";
  maxTokInput.max = "1000000";
  maxTokInput.step = "1";
  maxTokInput.className = "yd-input";
  maxTokInput.placeholder = "沿用默认";
  maxTokInput.setAttribute("data-yd-mem-api", "maxTokens");
  maxTokInput.setAttribute("aria-label", "最大回复长度（Token）");
  maxTokWrap.appendChild(maxTokLbl);
  maxTokWrap.appendChild(maxTokInput);

  sampleGrid.appendChild(tempWrap);
  sampleGrid.appendChild(maxTokWrap);
  const apiHint = hd.createElement("div");
  apiHint.className = "yd-pref-desc";
  apiHint.textContent = "API 与 Key 仅存本机浏览器，恢复出厂默认时保留。";
  sampleRow.appendChild(sampleGrid);

  const apiAdvBox = hd.createElement("details");
  apiAdvBox.className = "yd-mem-adv-box";
  apiAdvBox.setAttribute("data-yd-mem-api-adv", "true");
  const apiAdvSummary = hd.createElement("summary");
  apiAdvSummary.className = "yd-mem-adv-summary";
  apiAdvSummary.textContent = "自定义模型与参数（可选）";
  const apiAdvBody = hd.createElement("div");
  apiAdvBody.className = "yd-mem-adv-body";
  apiAdvBox.appendChild(apiAdvSummary);
  apiAdvBox.appendChild(apiAdvBody);

  const apiHintRow = hd.createElement("div");
  apiHintRow.className = "yd-pref-row";
  apiHintRow.appendChild(apiHint);

  apiList.appendChild(modeRow);
  apiList.appendChild(profileRow);
  apiList.appendChild(customUrlRow);
  apiList.appendChild(customKeyRow);
  apiList.appendChild(customSourceRow);
  apiList.appendChild(apiAdvBox);
  apiAdvBody.appendChild(modelRow);
  apiAdvBody.appendChild(sampleRow);
  apiList.appendChild(apiHintRow);
  apiSec.appendChild(apiList);

  // Section 4: 总结上下文内容
  const ctxSec = hd.createElement("div");
  ctxSec.className = "yd-sec";
  buildHelpHead(ctxSec, "总结上下文内容", null, "", null, {
    ruleBadge: "仅存本机",
    ruleTone: "multi",
  });
  const ctxList = hd.createElement("div");
  ctxList.className = "yd-pref-list yd-sec-body";
  const ctxRow = hd.createElement("div");
  ctxRow.className = "yd-pref-row";
  const ctxGrid = hd.createElement("div");
  ctxGrid.className = "yd-mem-ctx-grid";
  const ctxCheckboxes = {};
  [
    { key: "charInfo", label: "角色设定" },
    { key: "persona", label: "用户设定" },
    { key: "worldInfo", label: "世界书" },
    { key: "examples", label: "对话示例" },
    { key: "authorNote", label: "作者注释" },
    { key: "historyVolumes", label: "已有历史总结" },
  ].forEach(function (spec) {
    const lbl = hd.createElement("label");
    lbl.className = "yd-check-item";
    const chk = hd.createElement("input");
    chk.type = "checkbox";
    chk.setAttribute("data-yd-mem-ctx", spec.key);
    chk.addEventListener("change", function () {
      const curCtx = normalizeVolumeContextConfig(loadMemoryPrefs().summaryContext);
      curCtx[spec.key] = Boolean(chk.checked);
      saveMemoryPrefs({ summaryContext: curCtx });
    });
    const span = hd.createElement("span");
    span.textContent = spec.label;
    lbl.appendChild(chk);
    lbl.appendChild(span);
    ctxGrid.appendChild(lbl);
    ctxCheckboxes[spec.key] = chk;
  });
  const ctxHint = hd.createElement("div");
  ctxHint.className = "yd-pref-desc";
  ctxHint.textContent = "生成总结时附带已勾选项，不改动当前对话。";
  ctxRow.appendChild(ctxGrid);
  ctxRow.appendChild(ctxHint);
  ctxList.appendChild(ctxRow);

  const promptRow = hd.createElement("div");
  promptRow.className = "yd-pref-row";
  const promptHead = hd.createElement("div");
  promptHead.className = "yd-pref-row-inline";
  const promptTitle = hd.createElement("span");
  promptTitle.className = "yd-pref-title";
  promptTitle.textContent = "自定义总结提示词";
  const promptBtns = hd.createElement("div");
  promptBtns.className = "yd-mem-vol-actions";
  const fillDefaultPromptBtn = hd.createElement("button");
  fillDefaultPromptBtn.type = "button";
  fillDefaultPromptBtn.className = "yd-mini-link";
  fillDefaultPromptBtn.setAttribute("data-yd-action", "mem-fill-default-summary-prompt");
  fillDefaultPromptBtn.textContent = "填入默认模板";
  const resetPromptBtn = hd.createElement("button");
  resetPromptBtn.type = "button";
  resetPromptBtn.className = "yd-mini-link";
  resetPromptBtn.setAttribute("data-yd-action", "mem-reset-summary-prompt");
  resetPromptBtn.textContent = "恢复默认";
  promptBtns.appendChild(fillDefaultPromptBtn);
  promptBtns.appendChild(resetPromptBtn);
  promptHead.appendChild(promptTitle);
  promptHead.appendChild(promptBtns);

  const summaryPromptArea = hd.createElement("textarea");
  summaryPromptArea.className = "yd-textarea";
  summaryPromptArea.rows = 5;
  summaryPromptArea.placeholder = "留空使用内置默认提示词";
  summaryPromptArea.setAttribute("data-yd-mem-summary-prompt", "true");
  summaryPromptArea.setAttribute("aria-label", "自定义总结提示词");

  promptRow.appendChild(promptHead);
  promptRow.appendChild(summaryPromptArea);
  ctxList.appendChild(promptRow);
  ctxSec.appendChild(ctxList);

  pane.appendChild(switchSec);
  pane.appendChild(paramSec);
  pane.appendChild(apiSec);
  pane.appendChild(ctxSec);

  const state = {
    prevMemoryDepth: DEFAULT_MEMORY_DEPTH,
    prevBatchSize: DEFAULT_VOLUME_BATCH_SIZE,
  };

  async function commitMemoryDepthChange(rawStr) {
    if (isCleaned()) return;
    const fallbackDepth = typeof state.prevMemoryDepth === "number" ? state.prevMemoryDepth : DEFAULT_MEMORY_DEPTH;
    let nextDepth;
    try {
      nextDepth = parseDepthInt(rawStr, "保留正文层数");
    } catch (err) {
      layerRow.input.value = String(fallbackDepth);
      showToast(err && err.message ? err.message : String(err), true);
      return;
    }
    if (nextDepth === fallbackDepth) return;
    try {
      await syncRegexChange({
        updateLive: function (list) {
          return applyMemoryDepthToTavernList(list, nextDepth);
        },
      });
      if (isCleaned()) return;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      showToast(nextDepth === 0
        ? "已设为 0 层（有摘要楼层均仅发摘要）"
        : ("已设保留正文层数为最近 " + nextDepth + " 层"));
    } catch (err) {
      layerRow.input.value = String(fallbackDepth);
      showToast("更新保留正文层数失败：" + (err && err.message ? err.message : String(err)), true);
    }
  }

  function commitBatchSizeChange(rawStr) {
    if (isCleaned()) return;
    const fallback = state.prevBatchSize || DEFAULT_VOLUME_BATCH_SIZE;
    const n = Number(String(rawStr || "").trim());
    if (!isFinite(n) || Math.floor(n) !== n || n < MIN_VOLUME_BATCH_SIZE || n > MAX_VOLUME_BATCH_SIZE) {
      batchRow.input.value = String(fallback);
      showToast("自动总结间隔需为 " + MIN_VOLUME_BATCH_SIZE + "–" + MAX_VOLUME_BATCH_SIZE + " 的整数", true);
      return;
    }
    if (n === fallback) return;
    saveMemoryPrefs({ volumeBatchSize: n });
    state.prevBatchSize = n;
    showToast("已设自动总结间隔为 " + n + " 层");
    renderMemoryTab(resolveCurrentPresetSafe());
  }

  layerRow.input.addEventListener("change", function () {
    commitMemoryDepthChange(layerRow.input.value);
  });
  layerRow.input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") {
      ev.preventDefault();
      layerRow.input.blur();
    }
  });

  batchRow.input.addEventListener("change", function () {
    commitBatchSizeChange(batchRow.input.value);
  });
  batchRow.input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") {
      ev.preventDefault();
      batchRow.input.blur();
    }
  });
  floorModeSelect.addEventListener("change", function () {
    const nextMode = floorModeSelect.value === "depth" ? "depth" : "floor";
    saveMemoryPrefs({ floorDisplayMode: nextMode });
    renderMemoryTab(resolveCurrentPresetSafe());
    showToast(nextMode === "depth" ? "已切换为倒数深度 (Dx)" : "已切换为楼层号 (#x)");
  });

  function updateSummaryApiVisibility(mode, apiCfg) {
    profileRow.style.display = mode === "profile" ? "" : "none";
    const isCustom = mode === "custom";
    customUrlRow.style.display = isCustom ? "" : "none";
    customKeyRow.style.display = isCustom ? "" : "none";
    customSourceRow.style.display = isCustom ? "" : "none";
    fetchModelsBtn.style.display = isCustom ? "" : "none";
    modelTitle.textContent = isCustom ? "模型名称" : "模型名称（可选）";
    modelInput.placeholder = isCustom ? "填写目标模型名，或点击右侧拉取" : "留空沿用默认模型";

    if (mode === "current" || mode === "profile") {
      apiAdvSummary.textContent = "自定义模型与参数（可选）";
      if (modelRow.parentNode !== apiAdvBody) {
        apiAdvBody.insertBefore(modelRow, sampleRow);
      }
      if (apiCfg && (apiCfg.model || apiCfg.temperature !== "" || apiCfg.maxTokens !== "")) {
        apiAdvBox.open = true;
      }
    } else {
      apiAdvSummary.textContent = "自定义采样参数（可选）";
      if (modelRow.parentNode !== apiList) {
        apiList.insertBefore(modelRow, apiAdvBox);
      }
      if (apiCfg && (apiCfg.temperature !== "" || apiCfg.maxTokens !== "")) {
        apiAdvBox.open = true;
      }
    }
    if (mode === "profile" && apiCfg && apiCfg.legacyProxyName && !apiCfg.profileId) {
      legacyProxyHint.textContent = "原代理预设「" + apiCfg.legacyProxyName + "」已升级为酒馆 API 预设，请重新选择。";
      legacyProxyHint.style.display = "";
    } else {
      legacyProxyHint.textContent = "";
      legacyProxyHint.style.display = "none";
    }
  }

  function populateProfileOptions(apiCfg) {
    const cfg = normalizeVolumeApiConfig(apiCfg);
    const selectedId = cfg.profileId;
    const helpers = resolveVolumeGenHelpers();
    const res = helpers.getConnectionProfiles
      ? helpers.getConnectionProfiles()
      : { available: false, reason: "未检测到连接管理器", profiles: [] };
    const list = Array.isArray(res.profiles) ? res.profiles : [];
    profileNameById = {};
    profileSelect.innerHTML = "";
    const emptyOpt = hd.createElement("option");
    emptyOpt.value = "";
    if (!res.available && !list.length) {
      emptyOpt.textContent = (res.reason && res.reason.indexOf("禁用") !== -1) ? "连接管理器未启用" : "未检测到酒馆 API 预设";
    } else {
      emptyOpt.textContent = list.length ? "请选择酒馆 API 预设" : "未检测到酒馆 API 预设";
    }
    profileSelect.appendChild(emptyOpt);
    let found = false;
    list.forEach(function (p) {
      if (!p || !p.id) return;
      profileNameById[p.id] = p.name;
      if (p.id === selectedId) found = true;
      const o = hd.createElement("option");
      o.value = p.id;
      o.textContent = p.model ? (p.name + " · " + p.model) : p.name;
      o.setAttribute("data-profile-name", p.name);
      profileSelect.appendChild(o);
    });
    if (selectedId && !found) {
      const missingLabel = cfg.profileName || selectedId;
      profileNameById[selectedId] = missingLabel;
      const extra = hd.createElement("option");
      extra.value = selectedId;
      extra.textContent = missingLabel + "（当前列表未找到）";
      extra.setAttribute("data-profile-name", missingLabel);
      profileSelect.appendChild(extra);
    }
    profileSelect.value = selectedId || "";
  }

  function patchSummaryApi(patch) {
    const cur = normalizeVolumeApiConfig(loadMemoryPrefs().summaryApi);
    const next = normalizeVolumeApiConfig(Object.assign({}, cur, patch));
    saveMemoryPrefs({ summaryApi: next });
    return next;
  }

  modeSelect.addEventListener("change", function () {
    const next = patchSummaryApi({ mode: modeSelect.value });
    updateSummaryApiVisibility(next.mode, next);
    if (next.mode === "profile") populateProfileOptions(next);
  });
  profileSelect.addEventListener("change", function () {
    const id = profileSelect.value;
    const name = id ? (profileNameById[id] || "") : "";
    const next = patchSummaryApi({
      profileId: id,
      profileName: name,
      legacyProxyName: id ? "" : normalizeVolumeApiConfig(loadMemoryPrefs().summaryApi).legacyProxyName,
    });
    updateSummaryApiVisibility(next.mode, next);
  });
  profileRefreshBtn.addEventListener("click", function () {
    const cur = normalizeVolumeApiConfig(loadMemoryPrefs().summaryApi);
    populateProfileOptions(cur);
    showToast("已刷新酒馆 API 预设列表");
  });
  apiUrlInput.addEventListener("change", function () {
    const next = patchSummaryApi({ apiurl: apiUrlInput.value });
    apiUrlInput.value = next.apiurl;
  });
  apiKeyInput.addEventListener("change", function () {
    patchSummaryApi({ key: apiKeyInput.value });
  });
  sourceSelect.addEventListener("change", function () {
    patchSummaryApi({ source: sourceSelect.value });
  });
  modelInput.addEventListener("change", function () {
    const next = patchSummaryApi({ model: modelInput.value });
    modelInput.value = next.model;
  });
  tempInput.addEventListener("change", function () {
    const next = patchSummaryApi({ temperature: tempInput.value });
    tempInput.value = next.temperature;
  });
  maxTokInput.addEventListener("change", function () {
    const next = patchSummaryApi({ maxTokens: maxTokInput.value });
    maxTokInput.value = next.maxTokens;
  });
  fetchModelsBtn.addEventListener("click", async function () {
    if (fetchModelsBtn.disabled) return;
    const helpers = resolveVolumeGenHelpers();
    if (!helpers.getModelList) {
      showToast("当前环境不支持拉取模型列表", true);
      return;
    }
    const curUrl = String(apiUrlInput.value || "").trim();
    if (!curUrl) {
      showToast("请先填写 API URL", true);
      return;
    }
    fetchModelsBtn.disabled = true;
    fetchModelsBtn.textContent = "拉取中…";
    try {
      const models = await Promise.resolve(helpers.getModelList({ apiurl: curUrl, key: String(apiKeyInput.value || "").trim() }));
      modelDatalist.innerHTML = "";
      const list = Array.isArray(models) ? models.filter(Boolean) : [];
      list.forEach(function (m) {
        const opt = hd.createElement("option");
        opt.value = String(m);
        modelDatalist.appendChild(opt);
      });
      showToast(list.length ? ("已拉取 " + list.length + " 个模型，可在输入框选择") : "该 API 未返回可用模型");
    } catch (err) {
      showToast("拉取模型失败：" + (err && err.message ? err.message : String(err)), true);
    } finally {
      fetchModelsBtn.disabled = false;
      fetchModelsBtn.textContent = "拉取模型";
    }
  });

  summaryPromptArea.addEventListener("change", function () {
    const next = normalizeVolumeSummaryPrompt(summaryPromptArea.value);
    saveMemoryPrefs({ summaryPrompt: next });
    summaryPromptArea.value = next;
  });
  fillDefaultPromptBtn.addEventListener("click", function () {
    summaryPromptArea.value = DEFAULT_VOLUME_SUMMARY_PROMPT;
    saveMemoryPrefs({ summaryPrompt: DEFAULT_VOLUME_SUMMARY_PROMPT });
    showToast("已填入默认总结提示词");
  });
  resetPromptBtn.addEventListener("click", function () {
    summaryPromptArea.value = "";
    saveMemoryPrefs({ summaryPrompt: "" });
    showToast("已恢复默认总结提示词");
  });

  function syncSettings(preset) {
    const prompts = preset && preset.prompts;
    setSwitchVisual(notesRow.sw, isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false), "启用笔记");
    setSwitchVisual(summaryRow.sw, isPresetPromptEnabled(prompts, SUMMARY_MODULE_ID, false), "启用摘要");
    setSwitchVisual(volumesRow.sw, isPresetPromptEnabled(prompts, VOLUMES_MODULE_ID, true), "启用总结");
    const memPrefs = loadMemoryPrefs();
    setSwitchVisual(autoVolRow.sw, memPrefs.autoVolumeEnabled, "启用自动总结");

    const depthCfg = readLiveMemoryDepth(preset);
    state.prevMemoryDepth = depthCfg.memoryDepth;
    layerRow.input.disabled = !(depthCfg.nearPresent || depthCfg.farPresent);
    if (hd.activeElement !== layerRow.input && layerRow.input.value !== String(depthCfg.memoryDepth)) {
      layerRow.input.value = String(depthCfg.memoryDepth);
    }

    state.prevBatchSize = memPrefs.volumeBatchSize;
    if (hd.activeElement !== batchRow.input && batchRow.input.value !== String(memPrefs.volumeBatchSize)) {
      batchRow.input.value = String(memPrefs.volumeBatchSize);
    }
    const nextFloorMode = memPrefs.floorDisplayMode === "depth" ? "depth" : "floor";
    if (hd.activeElement !== floorModeSelect && floorModeSelect.value !== nextFloorMode) {
      floorModeSelect.value = nextFloorMode;
    }

    const apiCfg = normalizeVolumeApiConfig(memPrefs.summaryApi);
    if (hd.activeElement !== modeSelect) modeSelect.value = apiCfg.mode;
    updateSummaryApiVisibility(apiCfg.mode, apiCfg);
    if (hd.activeElement !== profileSelect) populateProfileOptions(apiCfg);
    if (hd.activeElement !== apiUrlInput) apiUrlInput.value = apiCfg.apiurl;
    if (hd.activeElement !== apiKeyInput) apiKeyInput.value = apiCfg.key;
    if (hd.activeElement !== sourceSelect) sourceSelect.value = apiCfg.source;
    if (hd.activeElement !== modelInput) modelInput.value = apiCfg.model;
    if (hd.activeElement !== tempInput) tempInput.value = apiCfg.temperature;
    if (hd.activeElement !== maxTokInput) maxTokInput.value = apiCfg.maxTokens;

    const ctxCfg = normalizeVolumeContextConfig(memPrefs.summaryContext);
    Object.keys(ctxCheckboxes).forEach(function (k) {
      ctxCheckboxes[k].checked = Boolean(ctxCfg[k]);
    });
    if (hd.activeElement !== summaryPromptArea) {
      summaryPromptArea.value = normalizeVolumeSummaryPrompt(memPrefs.summaryPrompt);
    }
    return depthCfg.memoryDepth;
  }

  return {
    pane: pane,
    syncSettings: syncSettings,
  };
}

export { createMemorySettingsPane };
