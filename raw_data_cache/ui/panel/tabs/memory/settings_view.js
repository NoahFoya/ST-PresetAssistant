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
    "随预设保存；独立存会话变量，仅「续写故事」时发送",
    "notes",
    function () {
      togglePresetMemoryModule(NOTES_MODULE_ID, "启用笔记");
    }
  );
  const summaryRow = createPrefSwitchRow(
    "启用摘要",
    "随预设保存；随回复写入楼层，与总结彼此独立",
    "summary",
    function () {
      togglePresetMemoryModule(SUMMARY_MODULE_ID, "启用摘要");
    }
  );
  const volumesRow = createPrefSwitchRow(
    "启用总结",
    "随预设保存；独立楼层插在区间后并隐藏原楼层",
    "volumes",
    function () {
      togglePresetMemoryModule(VOLUMES_MODULE_ID, "启用总结");
    }
  );
  const autoVolRow = createPrefSwitchRow(
    "启用自动总结",
    "仅存本机；待归卷达间隔时自动总结并隐藏原楼",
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

  // Section 2: 分层与阈值
  const paramSec = hd.createElement("div");
  paramSec.className = "yd-sec";
  buildHelpHead(paramSec, "分层与阈值", null, "", null);
  const paramList = hd.createElement("div");
  paramList.className = "yd-pref-list yd-sec-body";

  const layerRow = createPrefNumberRow(
    "记忆分层楼层",
    "随预设保存；保留最近 N 层原文（0 表示全部有摘要楼层仅发摘要）",
    "memory-depth",
    "记忆分层楼层（层数）",
    "层",
    0,
    999
  );
  const batchRow = createPrefNumberRow(
    "自动总结间隔",
    "仅存本机；超出分层达此值时触发自动总结",
    "volume-batch-size",
    "自动总结间隔（楼数）",
    "楼",
    MIN_VOLUME_BATCH_SIZE,
    MAX_VOLUME_BATCH_SIZE
  );

  paramList.appendChild(layerRow.row);
  paramList.appendChild(batchRow.row);
  paramSec.appendChild(paramList);

  // Section 3: 总结接口配置（仅存浏览器本地）
  const apiSec = hd.createElement("div");
  apiSec.className = "yd-sec";
  buildHelpHead(apiSec, "总结接口配置", null, "", null, {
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
  modeTitle.textContent = "接口来源";
  const modeSelect = hd.createElement("select");
  modeSelect.className = "yd-select";
  modeSelect.setAttribute("data-yd-mem-api", "mode");
  modeSelect.setAttribute("aria-label", "总结接口来源");
  [
    { value: "current", label: "当前酒馆连接" },
    { value: "proxy", label: "酒馆代理预设" },
    { value: "custom", label: "独立自定义接口" },
  ].forEach(function (opt) {
    const o = hd.createElement("option");
    o.value = opt.value;
    o.textContent = opt.label;
    modeSelect.appendChild(o);
  });
  modeHead.appendChild(modeTitle);
  modeRow.appendChild(modeHead);
  modeRow.appendChild(modeSelect);

  const proxyRow = hd.createElement("div");
  proxyRow.className = "yd-pref-row";
  proxyRow.style.display = "none";
  const proxyTitle = hd.createElement("span");
  proxyTitle.className = "yd-pref-title";
  proxyTitle.textContent = "代理预设";
  const proxyCtrl = hd.createElement("div");
  proxyCtrl.className = "yd-mem-api-row";
  const proxySelect = hd.createElement("select");
  proxySelect.className = "yd-select";
  proxySelect.setAttribute("data-yd-mem-api", "proxyPreset");
  proxySelect.setAttribute("aria-label", "酒馆代理预设");
  const proxyRefreshBtn = hd.createElement("button");
  proxyRefreshBtn.type = "button";
  proxyRefreshBtn.className = "yd-mini-link";
  proxyRefreshBtn.setAttribute("data-yd-action", "mem-refresh-proxies");
  proxyRefreshBtn.textContent = "刷新";
  proxyCtrl.appendChild(proxySelect);
  proxyCtrl.appendChild(proxyRefreshBtn);
  proxyRow.appendChild(proxyTitle);
  proxyRow.appendChild(proxyCtrl);

  const customUrlRow = hd.createElement("div");
  customUrlRow.className = "yd-pref-row";
  customUrlRow.style.display = "none";
  const customUrlTitle = hd.createElement("span");
  customUrlTitle.className = "yd-pref-title";
  customUrlTitle.textContent = "接口地址 (API URL)";
  const apiUrlInput = hd.createElement("input");
  apiUrlInput.type = "url";
  apiUrlInput.className = "yd-input";
  apiUrlInput.placeholder = "https://api.example.com/v1";
  apiUrlInput.setAttribute("data-yd-mem-api", "apiurl");
  apiUrlInput.setAttribute("aria-label", "自定义接口地址");
  customUrlRow.appendChild(customUrlTitle);
  customUrlRow.appendChild(apiUrlInput);

  const customKeyRow = hd.createElement("div");
  customKeyRow.className = "yd-pref-row";
  customKeyRow.style.display = "none";
  const customKeyTitle = hd.createElement("span");
  customKeyTitle.className = "yd-pref-title";
  customKeyTitle.textContent = "接口密钥 (API Key)";
  const apiKeyInput = hd.createElement("input");
  apiKeyInput.type = "password";
  apiKeyInput.autocomplete = "off";
  apiKeyInput.className = "yd-input";
  apiKeyInput.placeholder = "留空表示无需密钥";
  apiKeyInput.setAttribute("data-yd-mem-api", "key");
  apiKeyInput.setAttribute("aria-label", "自定义接口密钥");
  customKeyRow.appendChild(customKeyTitle);
  customKeyRow.appendChild(apiKeyInput);

  const customSourceRow = hd.createElement("div");
  customSourceRow.className = "yd-pref-row";
  customSourceRow.style.display = "none";
  const customSourceTitle = hd.createElement("span");
  customSourceTitle.className = "yd-pref-title";
  customSourceTitle.textContent = "协议类型";
  const sourceSelect = hd.createElement("select");
  sourceSelect.className = "yd-select";
  sourceSelect.setAttribute("data-yd-mem-api", "source");
  sourceSelect.setAttribute("aria-label", "自定义接口协议类型");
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
  apiHint.textContent = "仅保存在当前浏览器本地，恢复出厂默认时会保留接口配置，不随预设或对话导出。";
  sampleRow.appendChild(sampleGrid);

  const apiAdvBox = hd.createElement("details");
  apiAdvBox.className = "yd-mem-adv-box";
  apiAdvBox.setAttribute("data-yd-mem-api-adv", "true");
  const apiAdvSummary = hd.createElement("summary");
  apiAdvSummary.className = "yd-mem-adv-summary";
  apiAdvSummary.textContent = "覆盖模型与参数（可选）";
  const apiAdvBody = hd.createElement("div");
  apiAdvBody.className = "yd-mem-adv-body";
  apiAdvBox.appendChild(apiAdvSummary);
  apiAdvBox.appendChild(apiAdvBody);

  const apiHintRow = hd.createElement("div");
  apiHintRow.className = "yd-pref-row";
  apiHintRow.appendChild(apiHint);

  apiList.appendChild(modeRow);
  apiList.appendChild(proxyRow);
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
  ctxHint.textContent = "基于本卷目标楼层原生只读采集，不干扰实时对话状态与世界书计时。";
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
  summaryPromptArea.placeholder = "留空则沿用内置默认总结提示词…";
  summaryPromptArea.setAttribute("data-yd-mem-summary-prompt", "true");
  summaryPromptArea.setAttribute("aria-label", "自定义总结提示词");
  const promptDesc = hd.createElement("div");
  promptDesc.className = "yd-pref-desc";
  promptDesc.textContent = "留空时自动沿用内置默认指令；自定义内容仅保存在当前浏览器本地。";

  promptRow.appendChild(promptHead);
  promptRow.appendChild(summaryPromptArea);
  promptRow.appendChild(promptDesc);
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
      nextDepth = parseDepthInt(rawStr, "记忆分层楼层");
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
        ? "已设为保留最近 0 层原文（有摘要楼层均仅发摘要）"
        : ("已设记忆分层楼层为最近 " + nextDepth + " 层"));
    } catch (err) {
      layerRow.input.value = String(fallbackDepth);
      showToast("更新记忆分层楼层失败：" + (err && err.message ? err.message : String(err)), true);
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
    showToast("已设自动总结间隔为 " + n + " 楼");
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

  function updateSummaryApiVisibility(mode, apiCfg) {
    proxyRow.style.display = mode === "proxy" ? "" : "none";
    const isCustom = mode === "custom";
    customUrlRow.style.display = isCustom ? "" : "none";
    customKeyRow.style.display = isCustom ? "" : "none";
    customSourceRow.style.display = isCustom ? "" : "none";
    fetchModelsBtn.style.display = isCustom ? "" : "none";
    modelTitle.textContent = isCustom ? "模型名称" : "模型名称（可选）";
    modelInput.placeholder = isCustom ? "填写目标模型名，或点击右侧拉取" : "留空沿用默认模型";

    if (mode === "current") {
      apiAdvSummary.textContent = "覆盖模型与参数（可选）";
      if (modelRow.parentNode !== apiAdvBody) {
        apiAdvBody.insertBefore(modelRow, sampleRow);
      }
      if (apiCfg && (apiCfg.model || apiCfg.temperature !== "" || apiCfg.maxTokens !== "")) {
        apiAdvBox.open = true;
      }
    } else {
      apiAdvSummary.textContent = "采样参数覆盖（可选）";
      if (modelRow.parentNode !== apiList) {
        apiList.insertBefore(modelRow, apiAdvBox);
      }
      if (apiCfg && (apiCfg.temperature !== "" || apiCfg.maxTokens !== "")) {
        apiAdvBox.open = true;
      }
    }
  }

  function populateProxyOptions(selectedName) {
    const helpers = resolveVolumeGenHelpers();
    let names = [];
    if (helpers.getProxyPresetNames) {
      try {
        const raw = helpers.getProxyPresetNames();
        if (Array.isArray(raw)) {
          names = raw
            .map(function (n) { return String(n || "").trim(); })
            .filter(function (n) { return n && n.toLowerCase() !== "none"; });
        }
      } catch (e) {}
    }
    proxySelect.innerHTML = "";
    const emptyOpt = hd.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = names.length ? "请选择代理预设" : "未检测到代理预设";
    proxySelect.appendChild(emptyOpt);
    names.forEach(function (nm) {
      const o = hd.createElement("option");
      o.value = nm;
      o.textContent = nm;
      proxySelect.appendChild(o);
    });
    if (selectedName && names.indexOf(selectedName) === -1) {
      const extra = hd.createElement("option");
      extra.value = selectedName;
      extra.textContent = selectedName + "（当前列表未找到）";
      proxySelect.appendChild(extra);
    }
    proxySelect.value = selectedName || "";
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
    if (next.mode === "proxy") populateProxyOptions(next.proxyPreset);
  });
  proxySelect.addEventListener("change", function () {
    patchSummaryApi({ proxyPreset: proxySelect.value });
  });
  proxyRefreshBtn.addEventListener("click", function () {
    const cur = normalizeVolumeApiConfig(loadMemoryPrefs().summaryApi);
    populateProxyOptions(cur.proxyPreset);
    showToast("已刷新代理预设列表");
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
      showToast("请先填写接口地址 (API URL)", true);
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
      showToast(list.length ? ("已拉取 " + list.length + " 个模型，可在输入框选择") : "接口未返回可用模型");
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
    showToast("已填入默认总结提示词模板，可直接修改");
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

    const apiCfg = normalizeVolumeApiConfig(memPrefs.summaryApi);
    if (hd.activeElement !== modeSelect) modeSelect.value = apiCfg.mode;
    updateSummaryApiVisibility(apiCfg.mode, apiCfg);
    if (hd.activeElement !== proxySelect) populateProxyOptions(apiCfg.proxyPreset);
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
