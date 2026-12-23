import { DEFAULT_MEMORY_DEPTH, DEFAULT_VOLUME_BATCH_SIZE, MAX_VOLUME_BATCH_SIZE, MIN_VOLUME_BATCH_SIZE, NOTES_MODULE_ID, SUMMARY_MODULE_ID, VOLUMES_MODULE_ID } from "../../core/constants.js";
import { loadMemoryPrefs, saveMemoryPrefs } from "../../host/adapters.js";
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
    applyMemoryDepthToPreset,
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
    "独立存会话变量，仅「续写故事」时发送",
    "notes",
    function () {
      togglePresetMemoryModule(NOTES_MODULE_ID, "启用笔记");
    }
  );
  const summaryRow = createPrefSwitchRow(
    "启用摘要",
    "随回复写入楼层，超出分层后替代原文",
    "summary",
    function () {
      togglePresetMemoryModule(SUMMARY_MODULE_ID, "启用摘要");
    }
  );
  const volumesRow = createPrefSwitchRow(
    "启用总结",
    "独立楼层插在区间后，参考已有总结",
    "volumes",
    function () {
      togglePresetMemoryModule(VOLUMES_MODULE_ID, "启用总结");
    }
  );
  const autoVolRow = createPrefSwitchRow(
    "启用自动总结",
    "待归卷达间隔时自动总结并隐藏原楼",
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
    "最近 N 楼发送原文并保留不总结",
    "memory-depth",
    "记忆分层楼层（层数）",
    "层",
    0,
    999
  );
  const batchRow = createPrefNumberRow(
    "自动总结间隔",
    "超出分层达此值时触发自动总结",
    "volume-batch-size",
    "自动总结间隔（楼数）",
    "楼",
    MIN_VOLUME_BATCH_SIZE,
    MAX_VOLUME_BATCH_SIZE
  );

  paramList.appendChild(layerRow.row);
  paramList.appendChild(batchRow.row);
  paramSec.appendChild(paramList);

  pane.appendChild(switchSec);
  pane.appendChild(paramSec);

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
        tavernUpdater: function (list) {
          return applyMemoryDepthToTavernList(list, nextDepth);
        },
        presetUpdater: function (p) {
          applyMemoryDepthToPreset(p, nextDepth);
        },
      });
      if (isCleaned()) return;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      showToast(nextDepth === 0
        ? "已关闭记忆分层楼层"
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
    return depthCfg.memoryDepth;
  }

  return {
    pane: pane,
    syncSettings: syncSettings,
  };
}

export { createMemorySettingsPane };
