// Assistant tab controller: persona theme palette, pill position reset, remote update check, and defaults reset.
function createAssistantTab(ctx) {
  const { hd, state, pill } = ctx;

  const { showToast, renderSection, openConfirmModal } = ctx.ui;

  const { isCleaned, applyRelativePosition, setProfileOpMode, readGlobalProfileStore, mutateGlobalProfileStore, mutatePreset, renderFromPreset, isAutoUpdateEnabled, setAutoUpdateEnabled, getCurrentBaseVerTag, getUpdateState, runInitialUpdateCheck, runDownloadPresetUpdate } = ctx;

  let assistantView = null;

  function syncAssistantUpdateControls(view, baseVerLabel) {
    if (!view) return;
    const upd = getUpdateState();
    const btnState = resolveUpdateButtonState(upd.updateCheckResult, {
      isCheckingUpdate: upd.isCheckingUpdate,
      isDownloadingUpdate: upd.isDownloadingUpdate,
      baseVerLabel: baseVerLabel,
    });
    view.statusEl.textContent = btnState.statusText;
    view.autoBtn.classList.toggle("is-active", isAutoUpdateEnabled());
    if (view.updateActionBtn) {
      view.updateActionBtn.textContent = btnState.label;
      view.updateActionBtn.disabled = btnState.disabled;
      view.updateActionBtn.classList.toggle("is-active", btnState.highlighted);
      view.updateActionBtn.title = btnState.title;
      view.updateActionBtn.setAttribute("data-yd-update-phase", btnState.phase);
    }
  }

  function createAssistantView() {
    const view = {
      state: { activePersona: null, theme: null, mergedThemes: null, baseVerLabel: "", store: null },
      swatches: {},
    };

    function saveAndApplyColor(chosenHex) {
      const st = view.state;
      if (!st.activePersona) return;
      const nextThemes = Object.assign({}, st.mergedThemes);
      nextThemes[st.activePersona.key] = chosenHex;
      saveLocalThemes(nextThemes);
      mutatePreset(function (p) {
        writePresetThemeBinding(p, st.activePersona.key, chosenHex);
      });
    }

    renderSection("主题配色", function (wrap) {
      COLOR_SWATCHES.forEach(function (sw) {
        const dotBtn = hd.createElement("button");
        dotBtn.type = "button";
        dotBtn.className = "yd-swatch";
        dotBtn.style.background = sw.hex;
        dotBtn.title = sw.name;
        dotBtn.setAttribute("data-yd-swatch", sw.hex);
        dotBtn.addEventListener("click", function () {
          saveAndApplyColor(sw.hex);
        });
        wrap.appendChild(dotBtn);
        view.swatches[sw.hex] = dotBtn;
      });

      const customWrap = hd.createElement("label");
      customWrap.className = "yd-color-wrap";
      customWrap.title = "自定义颜色";
      const colorInput = hd.createElement("input");
      colorInput.type = "color";
      colorInput.className = "yd-color-input";
      colorInput.addEventListener("change", function () {
        const chosen = normalizeHex(colorInput.value);
        if (chosen) saveAndApplyColor(chosen);
      });
      customWrap.appendChild(colorInput);
      wrap.appendChild(customWrap);
      view.customWrap = customWrap;
      view.colorInput = colorInput;
    }, "yd-swatches");

    renderSection("悬浮球位置", function (wrap) {
      const row = hd.createElement("div");
      row.className = "yd-card-row";
      const coord = hd.createElement("span");
      coord.className = "yd-muted";
      const resetBtn = hd.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "yd-chip";
      resetBtn.setAttribute("data-yd-action", "reset-pill-pos");
      resetBtn.textContent = "重置默认位置";
      resetBtn.addEventListener("click", function () {
        state.xRatio = 0.92;
        state.yRatio = 0.24;
        savePanelState(state);
        applyRelativePosition();
        renderFromPreset({ preserveScroll: true, reposition: false });
        showToast("已恢复默认悬浮球位置");
      });
      row.appendChild(coord);
      row.appendChild(resetBtn);
      wrap.appendChild(row);
      view.coordEl = coord;
    }, "yd-sec-stack");

    renderSection("版本与更新", function (wrap) {
      const row = hd.createElement("div");
      row.className = "yd-card-row";
      const statusEl = hd.createElement("div");
      statusEl.className = "yd-muted";

      const link = hd.createElement("a");
      link.className = "yd-link-btn";
      link.href = GITHUB_CHANGELOG_URL;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "更新日志";
      link.title = "前往 GitHub 查看更新日志与手动下载";

      row.appendChild(statusEl);
      row.appendChild(link);
      wrap.appendChild(row);

      const ctrlRow = hd.createElement("div");
      ctrlRow.className = "yd-chips";
      const autoBtn = hd.createElement("button");
      autoBtn.type = "button";
      autoBtn.className = "yd-chip";
      autoBtn.setAttribute("data-yd-action", "toggle-auto-update");
      autoBtn.textContent = "启动时自动检查更新";
      autoBtn.title = "关闭后不再主动请求 GitHub/CDN，仅通过右侧按钮手动检查";
      autoBtn.addEventListener("click", function () {
        const next = !isAutoUpdateEnabled();
        setAutoUpdateEnabled(next);
        renderFromPreset({ preserveScroll: true, reposition: false });
        showToast(next ? "已开启启动时自动检查更新" : "已关闭自动检查更新");
      });

      const updateActionBtn = hd.createElement("button");
      updateActionBtn.type = "button";
      updateActionBtn.className = "yd-chip";
      updateActionBtn.setAttribute("data-yd-action", "update-action");
      updateActionBtn.textContent = "检查更新";
      updateActionBtn.title = "立即连接更新源检查是否有新版本";
      updateActionBtn.addEventListener("click", function () {
        const upd = getUpdateState();
        if (updateActionBtn.disabled || upd.isCheckingUpdate || upd.isDownloadingUpdate) return;
        const btnState = resolveUpdateButtonState(upd.updateCheckResult, {
          isCheckingUpdate: upd.isCheckingUpdate,
          isDownloadingUpdate: upd.isDownloadingUpdate,
          baseVerLabel: getCurrentBaseVerTag(),
        });
        if (btnState.action === "download") {
          runDownloadPresetUpdate();
        } else if (btnState.action === "check") {
          runInitialUpdateCheck(true);
        }
      });

      ctrlRow.appendChild(autoBtn);
      ctrlRow.appendChild(updateActionBtn);
      wrap.appendChild(ctrlRow);
      view.statusEl = statusEl;
      view.autoBtn = autoBtn;
      view.updateActionBtn = updateActionBtn;
    }, "yd-sec-stack");

    renderSection("默认设置", function (wrap) {
      const row = hd.createElement("div");
      row.className = "yd-card-row";
      const desc = hd.createElement("span");
      desc.className = "yd-muted";

      const resetProfilesBtn = hd.createElement("button");
      resetProfilesBtn.type = "button";
      resetProfilesBtn.className = "yd-chip";
      resetProfilesBtn.setAttribute("data-yd-action", "reset-default-profiles");
      resetProfilesBtn.textContent = "恢复默认方案";
      resetProfilesBtn.title = "将酒馆全局存储中的模型方案列表重置为出厂默认 " + PARAM_PROFILES.length + " 套";
      resetProfilesBtn.addEventListener("click", function () {
        const store = view.state.store;
        if (!store || !store.ok) {
          showToast((store && store.error) || "方案存储未就绪", true);
          return;
        }
        openConfirmModal({
          title: "恢复默认模型方案",
          message: "确认将酒馆存储中的模型方案重置为出厂默认 " + PARAM_PROFILES.length + " 套？该操作会清除个人新增、重命名或修改过的方案（不影响当前已选的参数数值）。",
          confirmLabel: "确认恢复",
          cancelLabel: "取消",
          danger: true,
          onConfirm: async function () {
            await mutateGlobalProfileStore(function () {
              return { profiles: getDefaultParamProfiles(), activeId: "" };
            });
            setProfileOpMode("none");
            if (isCleaned()) return;
            await renderFromPreset({ preserveScroll: true, reposition: false });
            showToast("已恢复默认 " + PARAM_PROFILES.length + " 套模型方案");
          },
        });
      });

      row.appendChild(desc);
      row.appendChild(resetProfilesBtn);
      wrap.appendChild(row);
      view.defaultDescEl = desc;
    }, "yd-sec-stack");

    return view;
  }

  function renderAssistantTab(activePersona, theme, mergedThemes, baseVerLabel) {
    if (!assistantView) {
      assistantView = createAssistantView();
    }
    const view = assistantView;
    const store = readGlobalProfileStore();
    view.state = {
      activePersona: activePersona,
      theme: theme,
      mergedThemes: mergedThemes,
      baseVerLabel: baseVerLabel,
      store: store,
    };

    const isPresetColor = COLOR_SWATCHES.some(function (sw) { return sw.hex === theme.accent; });
    COLOR_SWATCHES.forEach(function (sw) {
      const btn = view.swatches[sw.hex];
      if (btn) btn.classList.toggle("is-active", theme.accent === sw.hex);
    });
    view.customWrap.classList.toggle("is-active", !isPresetColor);
    if (view.colorInput.value !== theme.accent) {
      view.colorInput.value = theme.accent;
    }

    view.coordEl.textContent = formatPillPosition(state.xRatio, state.yRatio);
    syncAssistantUpdateControls(view, baseVerLabel);

    view.defaultDescEl.textContent = store.ok
      ? ("酒馆存储中共有 " + store.profiles.length + " 套模型方案")
      : store.error;
  }

  return {
    renderAssistantTab: renderAssistantTab,
    syncUpdateControls: function (baseVerLabel) {
      syncAssistantUpdateControls(assistantView, baseVerLabel);
    },
    resetView: function () { assistantView = null; },
  };
}
