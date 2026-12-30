import { CARD_BG_SWATCHES, COLOR_SWATCHES, CONTACT_DISCORD, CONTACT_EMAIL, GITHUB_REPO, GITHUB_REPO_URL, LICENSE_NAME, PANEL_SIZE_BOUNDS, PANEL_SIZE_PRESETS, PRESET_VERSION } from "../core/constants.js";
import { findPanelSizePreset, normalizePanelSize } from "../core/params.js";
import { normalizeCardThemeConfig, normalizeHex, resolveCardThemeTokens } from "../core/theme.js";
import { formatVerTag, resolveUpdateButtonState } from "../core/updater.js";
import { loadCardTheme, readHostVersions, resolvePresetImportApi } from "../host/adapters.js";

// Assistant tab controller: modern grouped settings list for Appearance, Updates, About, Factory Reset, and Copyright Footer.
function createAssistantTab(ctx) {
  const { hd, body } = ctx;

  const { ICON_SPECS, createStrokeIcon, showToast, renderSection, openConfirmModal, copyTextToClipboard } = ctx.ui;

  const { applyFactoryReset, applyPanelAccent, getPanelSize, applyPanelSize, isAutoUpdateEnabled, setAutoUpdateEnabled, isPillEdgeTuckEnabled, setPillEdgeTuckEnabled, refreshCardTheme, getCurrentBaseVerTag, getUpdateState, runInitialUpdateCheck, runDownloadPresetUpdate, openReleaseNotice } = ctx;

  let assistantView = null;

  function findSwatchName(items, hex) {
    const clean = normalizeHex(hex);
    if (!clean) return "";
    const match = (items || []).find(function (sw) { return sw.hex === clean; });
    return match ? match.name : "";
  }

  function formatColorValue(items, hex) {
    const clean = normalizeHex(hex) || "";
    const name = findSwatchName(items, clean);
    return name ? (name + " · " + clean) : ("自定义 · " + clean);
  }

  function resolveCompactUpdateDesc(btnState, baseVerLabel) {
    const baseTag = formatVerTag(baseVerLabel || PRESET_VERSION);
    if (!btnState) return "";
    if (btnState.phase === "latest") return "已是最新版本";
    if (btnState.phase === "checking") return "正在连接更新源...";
    if (btnState.phase === "downloading") return "正在获取新版预设...";
    if (btnState.phase === "update") {
      const txt = String(btnState.statusText || "");
      const prefix = "当前版本：" + baseTag + " · ";
      return txt.indexOf(prefix) === 0 ? txt.slice(prefix.length) : txt;
    }
    if (btnState.phase === "error") return "暂未连接更新源，可点击右侧重新检查";
    return "可点击右侧检查是否有新版本";
  }

  function syncPanelAccentControls(view, accentHex) {
    if (!view) return;
    const accent = normalizeHex(accentHex) || "";
    const isPresetColor = COLOR_SWATCHES.some(function (sw) { return sw.hex === accent; });
    COLOR_SWATCHES.forEach(function (sw) {
      view.swatches[sw.hex].classList.toggle("is-active", accent === sw.hex);
    });
    view.customWrap.classList.toggle("is-active", !isPresetColor);
    if (view.colorInput.value !== accent) {
      view.colorInput.value = accent;
    }
    view.panelHexEl.textContent = formatColorValue(COLOR_SWATCHES, accent);
  }

  function syncPillTuckSwitch(view) {
    if (!view) return;
    const tuckOn = isPillEdgeTuckEnabled();
    view.pillTuckSwitch.classList.toggle("is-checked", tuckOn);
    view.pillTuckSwitch.setAttribute("aria-checked", String(tuckOn));
  }

  function syncPanelSizeControls(view, size) {
    if (!view || !view.sizeValEl) return;
    const norm = size ? normalizePanelSize(size.width, size.height) : getPanelSize();
    const hit = findPanelSizePreset(norm.width, norm.height);
    view.sizeValEl.textContent = (hit ? hit.label : "自定义") + " · " + norm.width + " × " + norm.height;
    PANEL_SIZE_PRESETS.forEach(function (preset) {
      const btn = view.sizePresetBtns[preset.id];
      if (!btn) return;
      const active = Boolean(hit && hit.id === preset.id);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    const wStr = String(norm.width);
    const hStr = String(norm.height);
    if (view.sizeWidthInput && hd.activeElement !== view.sizeWidthInput && view.sizeWidthInput.value !== wStr) {
      view.sizeWidthInput.value = wStr;
    }
    if (view.sizeHeightInput && hd.activeElement !== view.sizeHeightInput && view.sizeHeightInput.value !== hStr) {
      view.sizeHeightInput.value = hStr;
    }
  }

  function syncCardAppearanceControls(view, resolved) {
    if (!view || !resolved) return;
    const cfg = resolved.config || loadCardTheme();
    const isPresetBg = CARD_BG_SWATCHES.some(function (sw) { return sw.hex === cfg.bgHex; });
    Object.keys(view.cardBgSwatches).forEach(function (hex) {
      view.cardBgSwatches[hex].classList.toggle("is-active", cfg.bgHex === hex);
    });
    view.cardBgCustomWrap.classList.toggle("is-active", !isPresetBg);
    if (view.cardBgInput.value !== cfg.bgHex) {
      view.cardBgInput.value = cfg.bgHex;
    }
    view.cardBgValueEl.textContent = formatColorValue(CARD_BG_SWATCHES, cfg.bgHex);

    const syncOn = Boolean(cfg.syncAccent);
    view.cardSyncSwitch.classList.toggle("is-checked", syncOn);
    view.cardSyncSwitch.setAttribute("aria-checked", String(syncOn));
    view.cardAccentRow.style.display = syncOn ? "none" : "";
    if (!syncOn) {
      const isPresetAccent = COLOR_SWATCHES.some(function (sw) { return sw.hex === cfg.customAccentHex; });
      Object.keys(view.cardAccentSwatches).forEach(function (hex) {
        view.cardAccentSwatches[hex].classList.toggle("is-active", cfg.customAccentHex === hex);
      });
      view.cardAccentCustomWrap.classList.toggle("is-active", !isPresetAccent);
      if (view.cardAccentInput.value !== cfg.customAccentHex) {
        view.cardAccentInput.value = cfg.customAccentHex;
      }
    }
  }

  function syncAssistantUpdateControls(view, baseVerLabel) {
    if (!view) return;
    const upd = getUpdateState();
    const btnState = resolveUpdateButtonState(upd.updateCheckResult, {
      isCheckingUpdate: upd.isCheckingUpdate,
      isDownloadingUpdate: upd.isDownloadingUpdate,
      baseVerLabel: baseVerLabel,
      canImportPreset: Boolean(resolvePresetImportApi().importRawPreset),
    });
    const baseTag = formatVerTag(baseVerLabel || PRESET_VERSION);
    view.verTitleEl.textContent = "当前版本 " + baseTag;
    const hasNew = btnState.phase === "update";
    view.verBadgeEl.style.display = hasNew ? "" : "none";
    if (hasNew) {
      view.verBadgeEl.textContent = formatVerTag(upd.updateCheckResult && upd.updateCheckResult.remoteVersion) + " 可用";
    }
    view.statusEl.textContent = resolveCompactUpdateDesc(btnState, baseVerLabel);
    const autoOn = isAutoUpdateEnabled();
    view.autoSwitch.classList.toggle("is-checked", autoOn);
    view.autoSwitch.setAttribute("aria-checked", String(autoOn));
    view.updateActionBtn.textContent = btnState.label;
    view.updateActionBtn.disabled = btnState.disabled;
    view.updateActionBtn.classList.toggle("is-active", btnState.highlighted);
    view.updateActionBtn.title = btnState.title;
    view.updateActionBtn.setAttribute("data-yd-update-phase", btnState.phase);
  }

  function createSwatchRow(items, onPickHex, pickerTitle) {
    const swatchesWrap = hd.createElement("div");
    swatchesWrap.className = "yd-swatches";
    const swatches = {};
    items.forEach(function (sw) {
      const dotBtn = hd.createElement("button");
      dotBtn.type = "button";
      dotBtn.className = "yd-swatch";
      dotBtn.style.background = sw.hex;
      dotBtn.title = sw.name + " (" + sw.hex + ")";
      dotBtn.setAttribute("aria-label", sw.name);
      dotBtn.addEventListener("click", function () {
        onPickHex(sw.hex);
      });
      swatchesWrap.appendChild(dotBtn);
      swatches[sw.hex] = dotBtn;
    });

    const customWrap = hd.createElement("label");
    customWrap.className = "yd-color-wrap";
    customWrap.title = pickerTitle || "自定义颜色";
    const colorInput = hd.createElement("input");
    colorInput.type = "color";
    colorInput.className = "yd-color-input";
    colorInput.addEventListener("change", function () {
      const chosen = normalizeHex(colorInput.value);
      if (chosen) onPickHex(chosen);
    });
    customWrap.appendChild(colorInput);
    swatchesWrap.appendChild(customWrap);

    return { wrap: swatchesWrap, swatches: swatches, customWrap: customWrap, colorInput: colorInput };
  }

  function createKeyValueRow(opts) {
    const isLink = Boolean(opts.href);
    const rowEl = hd.createElement(isLink ? "a" : "button");
    rowEl.className = "yd-pref-item";
    if (isLink) {
      rowEl.href = opts.href;
      rowEl.target = "_blank";
      rowEl.rel = "noopener noreferrer";
    } else {
      rowEl.type = "button";
    }
    if (opts.action) {
      rowEl.setAttribute("data-yd-action", opts.action);
    }
    if (opts.title) {
      rowEl.title = opts.title;
    }

    const leftLbl = hd.createElement("span");
    leftLbl.className = "yd-pref-item-label";
    leftLbl.textContent = opts.label;

    const rightBox = hd.createElement("span");
    rightBox.className = "yd-pref-item-right";
    if (opts.value) {
      const valEl = hd.createElement("span");
      valEl.className = "yd-pref-item-val";
      valEl.textContent = opts.value;
      rightBox.appendChild(valEl);
    }

    const iconWrap = hd.createElement("span");
    iconWrap.className = "yd-pref-item-icon";
    const baseSpec = opts.iconSpec || ICON_SPECS.externalLink;
    iconWrap.appendChild(createStrokeIcon(baseSpec));
    rightBox.appendChild(iconWrap);

    rowEl.appendChild(leftLbl);
    rowEl.appendChild(rightBox);
    return { el: rowEl, iconWrap: iconWrap, baseSpec: baseSpec };
  }

  function createAssistantView() {
    const view = {
      swatches: {},
      cardBgSwatches: {},
      cardAccentSwatches: {},
      copyTimers: [],
      extraNodes: [],
    };

    function clearCopyTimers() {
      view.copyTimers.forEach(function (t) { clearTimeout(t); });
      view.copyTimers = [];
    }

    function updateCardTheme(patch) {
      const nextCfg = normalizeCardThemeConfig(Object.assign({}, loadCardTheme(), patch || {}));
      refreshCardTheme(nextCfg);
    }

    function saveAndApplyPanelColor(chosenHex) {
      applyPanelAccent(chosenHex);
    }

    function setRowIcon(rowObj, spec) {
      if (!rowObj || !rowObj.iconWrap) return;
      rowObj.iconWrap.innerHTML = "";
      rowObj.iconWrap.appendChild(createStrokeIcon(spec));
    }

    async function handleCopyRow(rowObj, text, label) {
      const copied = await copyTextToClipboard(text);
      showToast(copied ? ("已复制" + label + "：" + text) : (label + "：" + text));
      if (copied && rowObj && rowObj.el) {
        rowObj.el.classList.add("is-copied");
        setRowIcon(rowObj, ICON_SPECS.check);
        const timer = setTimeout(function () {
          rowObj.el.classList.remove("is-copied");
          setRowIcon(rowObj, rowObj.baseSpec);
        }, 1400);
        view.copyTimers.push(timer);
      }
    }

    // 1. 外观（精简层级：面板主题色 / 卡片底色 / 卡片强调色跟随）
    renderSection("外观", function (list) {
      const panelRow = hd.createElement("div");
      panelRow.className = "yd-pref-row";
      panelRow.setAttribute("data-yd-theme-scope", "panel");
      const panelHead = hd.createElement("div");
      panelHead.className = "yd-pref-row-head";
      const panelTitle = hd.createElement("span");
      panelTitle.className = "yd-pref-title";
      panelTitle.textContent = "面板主题色";
      const panelHexEl = hd.createElement("span");
      panelHexEl.className = "yd-pref-value";
      panelHexEl.setAttribute("data-yd-panel-hex", "true");
      panelHead.appendChild(panelTitle);
      panelHead.appendChild(panelHexEl);
      const panelPalette = createSwatchRow(COLOR_SWATCHES, saveAndApplyPanelColor, "自定义悬浮面板配色");
      Object.keys(panelPalette.swatches).forEach(function (hex) {
        panelPalette.swatches[hex].setAttribute("data-yd-swatch", hex);
      });
      panelPalette.colorInput.setAttribute("data-yd-panel-accent-picker", "true");
      panelPalette.colorInput.setAttribute("aria-label", "自定义悬浮面板配色");
      panelRow.appendChild(panelHead);
      panelRow.appendChild(panelPalette.wrap);
      list.appendChild(panelRow);

      const sizeRow = hd.createElement("div");
      sizeRow.className = "yd-pref-row";
      sizeRow.setAttribute("data-yd-pref-row", "panel-size");
      const sizeHead = hd.createElement("div");
      sizeHead.className = "yd-pref-row-head";
      const sizeTitle = hd.createElement("span");
      sizeTitle.className = "yd-pref-title";
      sizeTitle.textContent = "面板尺寸";
      const sizeValEl = hd.createElement("span");
      sizeValEl.className = "yd-pref-value";
      sizeValEl.setAttribute("data-yd-panel-size-label", "true");
      sizeHead.appendChild(sizeTitle);
      sizeHead.appendChild(sizeValEl);
      const sizeDesc = hd.createElement("span");
      sizeDesc.className = "yd-pref-desc";
      sizeDesc.textContent = "桌面端生效，超视口时自动贴边缩放";

      const sizePresetGrid = hd.createElement("div");
      sizePresetGrid.className = "yd-size-presets";
      const sizePresetBtns = {};
      PANEL_SIZE_PRESETS.forEach(function (preset) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-chip";
        btn.textContent = preset.label;
        btn.title = preset.label + " · " + preset.width + " × " + preset.height;
        btn.setAttribute("data-yd-size-preset", preset.id);
        btn.setAttribute("aria-pressed", "false");
        btn.addEventListener("click", function () {
          applyPanelSize({ width: preset.width, height: preset.height });
        });
        sizePresetGrid.appendChild(btn);
        sizePresetBtns[preset.id] = btn;
      });

      const sizeCustomRow = hd.createElement("div");
      sizeCustomRow.className = "yd-size-custom-row";
      function buildSizeNumField(axis, labelText, ariaLabel) {
        const bounds = PANEL_SIZE_BOUNDS[axis];
        const field = hd.createElement("label");
        field.className = "yd-size-field";
        const lbl = hd.createElement("span");
        lbl.className = "yd-size-field-lbl";
        lbl.textContent = labelText;
        const inp = hd.createElement("input");
        inp.type = "number";
        inp.className = "yd-num-input";
        inp.min = String(bounds.min);
        inp.max = String(bounds.max);
        inp.step = "10";
        inp.setAttribute("data-yd-panel-size", axis);
        inp.setAttribute("aria-label", ariaLabel);
        field.appendChild(lbl);
        field.appendChild(inp);
        return { field: field, inp: inp };
      }
      const wField = buildSizeNumField("width", "宽", "面板宽度");
      const sepEl = hd.createElement("span");
      sepEl.className = "yd-size-sep";
      sepEl.textContent = "×";
      const hField = buildSizeNumField("height", "高", "面板高度");
      const unitEl = hd.createElement("span");
      unitEl.className = "yd-size-unit";
      unitEl.textContent = "px";
      function commitCustomSize() {
        const applied = applyPanelSize({
          width: wField.inp.value,
          height: hField.inp.value,
        });
        wField.inp.value = String(applied.width);
        hField.inp.value = String(applied.height);
      }
      wField.inp.addEventListener("change", commitCustomSize);
      hField.inp.addEventListener("change", commitCustomSize);
      sizeCustomRow.appendChild(wField.field);
      sizeCustomRow.appendChild(sepEl);
      sizeCustomRow.appendChild(hField.field);
      sizeCustomRow.appendChild(unitEl);

      sizeRow.appendChild(sizeHead);
      sizeRow.appendChild(sizeDesc);
      sizeRow.appendChild(sizePresetGrid);
      sizeRow.appendChild(sizeCustomRow);
      list.appendChild(sizeRow);

      const bgRow = hd.createElement("div");
      bgRow.className = "yd-pref-row";
      bgRow.setAttribute("data-yd-theme-scope", "regex-card");
      const bgHead = hd.createElement("div");
      bgHead.className = "yd-pref-row-head";
      const bgTitle = hd.createElement("span");
      bgTitle.className = "yd-pref-title";
      bgTitle.textContent = "消息卡片底色";
      const bgValEl = hd.createElement("span");
      bgValEl.className = "yd-pref-value";
      bgValEl.setAttribute("data-yd-card-bg-label", "true");
      bgHead.appendChild(bgTitle);
      bgHead.appendChild(bgValEl);

      const bgPalette = createSwatchRow(CARD_BG_SWATCHES, function (hex) {
        updateCardTheme({ bgHex: hex });
      }, "自定义消息卡片底色");
      Object.keys(bgPalette.swatches).forEach(function (hex) {
        bgPalette.swatches[hex].setAttribute("data-yd-card-bg", hex);
      });
      bgPalette.colorInput.setAttribute("data-yd-card-bg-picker", "true");
      bgPalette.colorInput.setAttribute("aria-label", "自定义消息卡片底色");

      bgRow.appendChild(bgHead);
      bgRow.appendChild(bgPalette.wrap);
      list.appendChild(bgRow);

      const syncRow = hd.createElement("div");
      syncRow.className = "yd-pref-row";
      const syncInline = hd.createElement("div");
      syncInline.className = "yd-pref-row-inline";
      const syncMeta = hd.createElement("div");
      syncMeta.className = "yd-pref-meta";
      const syncTitle = hd.createElement("span");
      syncTitle.className = "yd-pref-title";
      syncTitle.textContent = "卡片强调色";
      const syncDesc = hd.createElement("span");
      syncDesc.className = "yd-pref-desc";
      syncDesc.textContent = "跟随悬浮面板主题色";
      syncMeta.appendChild(syncTitle);
      syncMeta.appendChild(syncDesc);

      const syncSwitch = hd.createElement("button");
      syncSwitch.type = "button";
      syncSwitch.className = "yd-switch";
      syncSwitch.setAttribute("role", "switch");
      syncSwitch.setAttribute("aria-label", "强调色同步悬浮面板");
      syncSwitch.setAttribute("data-yd-action", "toggle-card-sync-accent");
      const syncThumb = hd.createElement("span");
      syncThumb.className = "yd-switch-thumb";
      syncSwitch.appendChild(syncThumb);
      syncSwitch.addEventListener("click", function () {
        const cur = loadCardTheme();
        updateCardTheme({ syncAccent: !cur.syncAccent });
      });
      syncInline.appendChild(syncMeta);
      syncInline.appendChild(syncSwitch);
      syncRow.appendChild(syncInline);

      const accentPalette = createSwatchRow(COLOR_SWATCHES, function (hex) {
        updateCardTheme({ syncAccent: false, customAccentHex: hex });
      }, "自定义卡片强调色");
      accentPalette.wrap.classList.add("yd-pref-subrow");
      accentPalette.wrap.setAttribute("data-yd-card-accent-row", "true");
      accentPalette.wrap.style.display = "none";
      Object.keys(accentPalette.swatches).forEach(function (hex) {
        accentPalette.swatches[hex].setAttribute("data-yd-card-swatch", hex);
      });
      accentPalette.colorInput.setAttribute("data-yd-card-accent-picker", "true");
      accentPalette.colorInput.setAttribute("aria-label", "自定义卡片强调色");
      syncRow.appendChild(accentPalette.wrap);
      list.appendChild(syncRow);

      const tuckRow = hd.createElement("div");
      tuckRow.className = "yd-pref-row";
      const tuckInline = hd.createElement("div");
      tuckInline.className = "yd-pref-row-inline";
      const tuckMeta = hd.createElement("div");
      tuckMeta.className = "yd-pref-meta";
      const tuckTitle = hd.createElement("span");
      tuckTitle.className = "yd-pref-title";
      tuckTitle.textContent = "悬浮球贴边半隐藏";
      const tuckDesc = hd.createElement("span");
      tuckDesc.className = "yd-pref-desc";
      tuckDesc.textContent = "靠边停放片刻后自动半隐藏，轻点恢复";
      tuckMeta.appendChild(tuckTitle);
      tuckMeta.appendChild(tuckDesc);

      const tuckSwitch = hd.createElement("button");
      tuckSwitch.type = "button";
      tuckSwitch.className = "yd-switch";
      tuckSwitch.setAttribute("role", "switch");
      tuckSwitch.setAttribute("aria-label", "悬浮球贴边半隐藏");
      tuckSwitch.setAttribute("data-yd-action", "toggle-pill-edge-tuck");
      const tuckThumb = hd.createElement("span");
      tuckThumb.className = "yd-switch-thumb";
      tuckSwitch.appendChild(tuckThumb);
      tuckSwitch.addEventListener("click", function () {
        const next = !isPillEdgeTuckEnabled();
        setPillEdgeTuckEnabled(next);
        syncPillTuckSwitch(view);
        showToast(next ? "已开启悬浮球贴边半隐藏" : "已关闭悬浮球贴边半隐藏");
      });
      tuckInline.appendChild(tuckMeta);
      tuckInline.appendChild(tuckSwitch);
      tuckRow.appendChild(tuckInline);
      list.appendChild(tuckRow);

      view.swatches = panelPalette.swatches;
      view.customWrap = panelPalette.customWrap;
      view.colorInput = panelPalette.colorInput;
      view.panelHexEl = panelHexEl;
      view.sizeValEl = sizeValEl;
      view.sizePresetBtns = sizePresetBtns;
      view.sizeWidthInput = wField.inp;
      view.sizeHeightInput = hField.inp;
      view.cardBgSwatches = bgPalette.swatches;
      view.cardBgCustomWrap = bgPalette.customWrap;
      view.cardBgInput = bgPalette.colorInput;
      view.cardBgValueEl = bgValEl;
      view.cardSyncSwitch = syncSwitch;
      view.cardAccentRow = accentPalette.wrap;
      view.cardAccentSwatches = accentPalette.swatches;
      view.cardAccentCustomWrap = accentPalette.customWrap;
      view.cardAccentInput = accentPalette.colorInput;
      view.pillTuckSwitch = tuckSwitch;
    }, "yd-pref-list");

    // 2. 更新（版本状态与检查 / 自动检查开关 / 更新说明）
    renderSection("更新", function (list) {
      const verRow = hd.createElement("div");
      verRow.className = "yd-pref-row";
      const verInline = hd.createElement("div");
      verInline.className = "yd-pref-row-inline";
      const verMeta = hd.createElement("div");
      verMeta.className = "yd-pref-meta";
      const verTop = hd.createElement("div");
      verTop.className = "yd-pref-row-head";
      const verTitleEl = hd.createElement("span");
      verTitleEl.className = "yd-pref-title";
      verTitleEl.textContent = "当前版本 v" + PRESET_VERSION;
      const verBadgeEl = hd.createElement("span");
      verBadgeEl.className = "yd-pref-badge is-update";
      verBadgeEl.style.display = "none";
      verTop.appendChild(verTitleEl);
      verTop.appendChild(verBadgeEl);

      const statusEl = hd.createElement("span");
      statusEl.className = "yd-pref-desc";
      statusEl.setAttribute("data-yd-update-status", "true");
      verMeta.appendChild(verTop);
      verMeta.appendChild(statusEl);

      const updateActionBtn = hd.createElement("button");
      updateActionBtn.type = "button";
      updateActionBtn.className = "yd-btn-secondary";
      updateActionBtn.setAttribute("data-yd-action", "update-action");
      updateActionBtn.textContent = "检查更新";
      updateActionBtn.title = "立即检查新版本";
      updateActionBtn.addEventListener("click", function () {
        const upd = getUpdateState();
        if (updateActionBtn.disabled || upd.isCheckingUpdate || upd.isDownloadingUpdate) return;
        const btnState = resolveUpdateButtonState(upd.updateCheckResult, {
          isCheckingUpdate: upd.isCheckingUpdate,
          isDownloadingUpdate: upd.isDownloadingUpdate,
          baseVerLabel: getCurrentBaseVerTag(),
          canImportPreset: Boolean(resolvePresetImportApi().importRawPreset),
        });
        if (btnState.action === "download") {
          runDownloadPresetUpdate();
        } else if (btnState.action === "check") {
          runInitialUpdateCheck(true);
        }
      });

      verInline.appendChild(verMeta);
      verInline.appendChild(updateActionBtn);
      verRow.appendChild(verInline);
      list.appendChild(verRow);

      const autoRow = hd.createElement("div");
      autoRow.className = "yd-pref-row";
      const autoInline = hd.createElement("div");
      autoInline.className = "yd-pref-row-inline";
      const autoMeta = hd.createElement("div");
      autoMeta.className = "yd-pref-meta";
      const autoTitle = hd.createElement("span");
      autoTitle.className = "yd-pref-title";
      autoTitle.textContent = "启动时自动检查";
      const autoDesc = hd.createElement("span");
      autoDesc.className = "yd-pref-desc";
      autoDesc.textContent = "打开页面时自动检查新版本";
      autoMeta.appendChild(autoTitle);
      autoMeta.appendChild(autoDesc);

      const autoSwitch = hd.createElement("button");
      autoSwitch.type = "button";
      autoSwitch.className = "yd-switch";
      autoSwitch.setAttribute("role", "switch");
      autoSwitch.setAttribute("aria-label", "启动时自动检查更新");
      autoSwitch.setAttribute("data-yd-action", "toggle-auto-update");
      autoSwitch.title = "关闭后只在手动点击时检查更新";
      const autoThumb = hd.createElement("span");
      autoThumb.className = "yd-switch-thumb";
      autoSwitch.appendChild(autoThumb);
      autoSwitch.addEventListener("click", function () {
        const next = !isAutoUpdateEnabled();
        setAutoUpdateEnabled(next);
        autoSwitch.classList.toggle("is-checked", next);
        autoSwitch.setAttribute("aria-checked", String(next));
        showToast(next ? "已开启启动时自动检查更新" : "已关闭自动检查更新");
      });
      autoInline.appendChild(autoMeta);
      autoInline.appendChild(autoSwitch);
      autoRow.appendChild(autoInline);
      list.appendChild(autoRow);

      const releaseNoticeRow = createKeyValueRow({
        label: "更新说明",
        value: "查看要点与日志",
        action: "open-release-notice",
        title: "查看更新要点、导入默认方案或打开日志",
        iconSpec: ICON_SPECS.chevronDown,
      });
      releaseNoticeRow.iconWrap.classList.add("is-right-chevron");
      releaseNoticeRow.el.addEventListener("click", function () {
        if (typeof openReleaseNotice === "function") {
          openReleaseNotice({ markSeenOnClose: false });
        }
      });
      list.appendChild(releaseNoticeRow.el);

      view.verTitleEl = verTitleEl;
      view.verBadgeEl = verBadgeEl;
      view.statusEl = statusEl;
      view.autoSwitch = autoSwitch;
      view.updateActionBtn = updateActionBtn;
    }, "yd-pref-list");

    // 3. 关于（开源仓库 / 邮箱 / Discord 全宽键值列表行）
    renderSection("关于", function (list) {
      const repoRow = createKeyValueRow({
        label: "开源仓库",
        value: GITHUB_REPO,
        href: GITHUB_REPO_URL,
        action: "open-git-repo",
        title: "打开 GitHub 项目仓库主页",
        iconSpec: ICON_SPECS.externalLink,
      });

      const emailRow = createKeyValueRow({
        label: "联系邮箱",
        value: CONTACT_EMAIL,
        action: "copy-email",
        title: "点击复制联系邮箱 " + CONTACT_EMAIL,
        iconSpec: ICON_SPECS.copy,
      });
      emailRow.el.addEventListener("click", function () {
        handleCopyRow(emailRow, CONTACT_EMAIL, "联系邮箱");
      });

      const discordRow = createKeyValueRow({
        label: "Discord",
        value: CONTACT_DISCORD,
        action: "copy-discord",
        title: "点击复制 Discord 账号 " + CONTACT_DISCORD,
        iconSpec: ICON_SPECS.copy,
      });
      discordRow.el.addEventListener("click", function () {
        handleCopyRow(discordRow, CONTACT_DISCORD, "Discord");
      });

      const envRow = createKeyValueRow({
        label: "运行环境",
        value: "",
        action: "copy-host-versions",
        title: "点击复制诊断版本信息",
        iconSpec: ICON_SPECS.copy,
      });
      envRow.el.setAttribute("data-yd-host-versions", "true");
      envRow.el.style.display = "none";
      const envVal = hd.createElement("span");
      envVal.className = "yd-pref-item-val";
      envRow.iconWrap.parentNode.insertBefore(envVal, envRow.iconWrap);
      envRow.el.addEventListener("click", function () {
        const baseTag = formatVerTag(getCurrentBaseVerTag() || PRESET_VERSION);
        const envText = String(view.envVal.textContent || "").trim();
        if (!envText) return;
        handleCopyRow(envRow, "ST-PresetAssistant " + baseTag + " | " + envText, "运行环境信息");
      });

      list.appendChild(repoRow.el);
      list.appendChild(emailRow.el);
      list.appendChild(discordRow.el);
      list.appendChild(envRow.el);
      view.envRow = envRow.el;
      view.envVal = envVal;
    }, "yd-pref-list");

    // 4. 独立轻量化恢复出厂行 + 无框居中版权落款
    const dangerCard = hd.createElement("div");
    dangerCard.className = "yd-pref-danger-card";
    const dangerMeta = hd.createElement("div");
    dangerMeta.className = "yd-pref-meta";
    const dangerTitle = hd.createElement("span");
    dangerTitle.className = "yd-pref-title";
    dangerTitle.textContent = "恢复出厂默认";
    const dangerDesc = hd.createElement("span");
    dangerDesc.className = "yd-pref-desc";
    dangerDesc.textContent = "重置预设、方案与外观，保留自建提示词、第三方正则与总结 API";
    dangerMeta.appendChild(dangerTitle);
    dangerMeta.appendChild(dangerDesc);

    const factoryResetBtn = hd.createElement("button");
    factoryResetBtn.type = "button";
    factoryResetBtn.className = "yd-btn-danger";
    factoryResetBtn.setAttribute("data-yd-action", "factory-reset");
    factoryResetBtn.textContent = "重置";
    factoryResetBtn.title = "将预设、内置正则、方案、外观与常规偏好恢复出厂状态";
    factoryResetBtn.addEventListener("click", function () {
      openConfirmModal({
        title: "恢复出厂默认",
        message: "将会重置：功能开关、模型参数、全部 20 条内置正则、功能/参数方案（含自建方案）、外观与常规记忆偏好。\n将会保留：自建提示词、第三方正则，以及本机总结 API 配置（API 预设 / URL / Key）。\n确认继续？",
        confirmLabel: "确认重置",
        cancelLabel: "取消",
        danger: true,
        onConfirm: async function () {
          await applyFactoryReset();
        },
      });
    });
    dangerCard.appendChild(dangerMeta);
    dangerCard.appendChild(factoryResetBtn);
    body.appendChild(dangerCard);

    const legalFooter = hd.createElement("div");
    legalFooter.className = "yd-pref-footer";
    legalFooter.setAttribute("data-yd-legal-notice", "true");
    const legalHead = hd.createElement("strong");
    legalHead.textContent = LICENSE_NAME + " · Copyright © NoahFoya";
    const legalDesc = hd.createElement("span");
    legalDesc.textContent = "源码公开仅供个人免费使用与学习，严禁商业用途及未授权二次创作、修改或倒卖。";
    legalFooter.appendChild(legalHead);
    legalFooter.appendChild(legalDesc);
    body.appendChild(legalFooter);

    view.clearCopyTimers = clearCopyTimers;
    view.extraNodes.push(dangerCard, legalFooter);
    return view;
  }

  function renderAssistantTab(themeOrAccent, baseVerLabel, cardResolved) {
    if (!assistantView) {
      assistantView = createAssistantView();
    }
    const view = assistantView;
    const accent = typeof themeOrAccent === "string"
      ? themeOrAccent
      : ((themeOrAccent && themeOrAccent.accent) || "");

    syncPanelAccentControls(view, accent);
    syncPanelSizeControls(view, getPanelSize());
    syncPillTuckSwitch(view);
    syncAssistantUpdateControls(view, baseVerLabel);
    syncCardAppearanceControls(view, cardResolved || resolveCardThemeTokens(loadCardTheme(), accent));
    if (view.envRow && view.envVal) {
      const vers = readHostVersions();
      const parts = [];
      if (vers.stVersion) parts.push("ST " + vers.stVersion);
      if (vers.thVersion) parts.push("助手 " + vers.thVersion);
      if (parts.length > 0) {
        view.envVal.textContent = parts.join(" · ");
        view.envRow.style.display = "";
      } else {
        view.envRow.style.display = "none";
      }
    }
  }

  return {
    renderAssistantTab: renderAssistantTab,
    syncPanelAccent: function (accentHex) {
      syncPanelAccentControls(assistantView, accentHex);
    },
    syncPanelSize: function (size) {
      syncPanelSizeControls(assistantView, size);
    },
    syncCardAppearance: function (resolved) {
      syncCardAppearanceControls(assistantView, resolved);
    },
    syncUpdateControls: function (baseVerLabel) {
      syncAssistantUpdateControls(assistantView, baseVerLabel);
    },
    resetView: function () {
      if (assistantView && typeof assistantView.clearCopyTimers === "function") {
        assistantView.clearCopyTimers();
      }
      assistantView = null;
    },
  };
}

export { createAssistantTab };
