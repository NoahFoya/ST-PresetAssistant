// Parameters tab controller: global model profiles, reasoning effort, budgets, sampling sliders, and switches.
function createParamsTab(ctx) {
  const { hd, state, head, body } = ctx;

  const { ICON_SPECS, createSvgIcon, syncChildSequence, showToast, buildHelpHead, renderSection, openParamProfileModal, openConfirmModal } = ctx.ui;

  const { isCleaned, beginSelfUpdate, endSelfUpdate, getProfileOpMode, setProfileOpMode, readGlobalProfileStore, mutateGlobalProfileStore, mutatePreset, renderFromPreset } = ctx;

  let paramsView = null;

  function createParamsView() {
    const view = {
      state: { cur: null, store: null, activeProfile: null },
      prevCur: null,
      profileRecs: {},
      effortBtns: {},
      numBindings: [],
      sliderBindings: [],
      quickBindings: [],
      switchBindings: [],
    };

    async function applyPresetAndProfileSync(mutator, targetActiveId, shouldSyncActiveProfile, toastMsg) {
      if (isCleaned()) return;
      const api = resolvePresetApi();
      if (!api) {
        showToast("未检测到预设接口");
        return;
      }
      beginSelfUpdate();
      try {
        let syncedSettings = null;
        await api.updatePresetWith("in_use", function (p) {
          mutator(p);
          syncedSettings = readPresetSettings(p);
          return p;
        }, { render: "debounced" });
        if (isCleaned()) return;
        if (shouldSyncActiveProfile && targetActiveId && syncedSettings) {
          try {
            await mutateGlobalProfileStore(function (profiles) {
              const res = updateParamProfile(profiles, targetActiveId, { settings: syncedSettings });
              return { profiles: res.ok ? res.profiles : profiles, activeId: targetActiveId };
            });
          } catch (syncErr) {
            showToast("方案同步至酒馆存储失败：" + (syncErr && syncErr.message ? syncErr.message : String(syncErr)), true);
          }
        }
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        if (toastMsg) showToast(toastMsg);
      } catch (err) {
        showToast("更新失败：" + (err && err.message ? err.message : String(err)));
      } finally {
        endSelfUpdate();
      }
    }

    function commitPatch(patch, toastMsg) {
      const st = view.state;
      const patchKeys = patch && typeof patch === "object" ? Object.keys(patch) : [];
      const touchesProfile = patchKeys.some(function (k) {
        return PROFILE_SETTING_KEYS.indexOf(k) !== -1;
      });
      const targetSyncId = (st.store && st.store.ok && st.activeProfile && touchesProfile) ? st.activeProfile.id : "";
      return applyPresetAndProfileSync(function (p) {
        writePresetSettings(p, patch);
      }, targetSyncId, Boolean(targetSyncId), toastMsg);
    }

    function syncSliderPct(sliderEl, rawVal, bounds) {
      const span = Math.max(1e-6, bounds.max - bounds.min);
      const pct = clampNumber(((Number(rawVal) - bounds.min) / span) * 100, 0, 100);
      sliderEl.style.setProperty("--yd-pct", pct.toFixed(1) + "%");
    }

    function createNumericInput(key, ariaLabel, onCommit) {
      const inp = hd.createElement("input");
      inp.type = "number";
      inp.className = "yd-num-input";
      inp.min = String(PARAM_BOUNDS[key].min);
      inp.max = String(PARAM_BOUNDS[key].max);
      inp.step = String(PARAM_BOUNDS[key].step);
      inp.setAttribute("data-yd-param", key);
      inp.setAttribute("aria-label", ariaLabel);
      inp.addEventListener("change", onCommit);
      inp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          onCommit();
        }
      });
      view.numBindings.push({ key: key, inp: inp });
      return inp;
    }

    // 1. 模型方案
    const profSec = hd.createElement("div");
    profSec.className = "yd-sec";
    profSec.setAttribute("data-yd-section", "param-profiles");

    const editModeBtn = hd.createElement("button");
    editModeBtn.type = "button";
    editModeBtn.className = "yd-mini-link";
    editModeBtn.setAttribute("data-yd-action", "toggle-profile-edit");
    editModeBtn.textContent = "重命名";
    editModeBtn.title = "进入/退出模型方案重命名模式";
    editModeBtn.addEventListener("click", async function () {
      const store = view.state.store;
      const nextMode = getProfileOpMode() === "edit" ? "none" : "edit";
      if (nextMode !== "none") {
        if (!store || !store.ok) {
          showToast((store && store.error) || "方案存储未就绪", true);
          return;
        }
        if (!store.profiles || !store.profiles.length) {
          showToast("暂无可操作的模型方案");
          return;
        }
      }
      setProfileOpMode(nextMode);
      await renderFromPreset({ preserveScroll: true, reposition: false });
      if (!isCleaned() && nextMode === "edit" && getProfileOpMode() === "edit") {
        showToast("已进入重命名模式，点击下方方案重命名");
      }
    });

    const manageModeBtn = hd.createElement("button");
    manageModeBtn.type = "button";
    manageModeBtn.className = "yd-mini-link";
    manageModeBtn.setAttribute("data-yd-action", "toggle-profile-manage");
    manageModeBtn.textContent = "删除";
    manageModeBtn.title = "进入/退出模型方案删除模式";
    manageModeBtn.addEventListener("click", async function () {
      const store = view.state.store;
      const nextMode = getProfileOpMode() === "delete" ? "none" : "delete";
      if (nextMode !== "none") {
        if (!store || !store.ok) {
          showToast((store && store.error) || "方案存储未就绪", true);
          return;
        }
        if (!store.profiles || !store.profiles.length) {
          showToast("暂无可操作的模型方案");
          return;
        }
      }
      setProfileOpMode(nextMode);
      await renderFromPreset({ preserveScroll: true, reposition: false });
      if (!isCleaned() && nextMode === "delete" && getProfileOpMode() === "delete") {
        showToast("已进入删除模式，点击下方方案删除");
      }
    });

    const profHeadRow = buildHelpHead(
      profSec,
      "模型方案",
      "profiles",
      "",
      [editModeBtn, manageModeBtn],
      {
        getContext: function () {
          return {
            kind: "profiles",
            title: "模型方案",
            store: view.state.store,
            activeProfile: view.state.activeProfile,
          };
        },
      }
    );
    if (profHeadRow) profHeadRow.setAttribute("data-yd-param-head", "true");

    const storeErrEl = hd.createElement("div");
    storeErrEl.className = "yd-error-banner";
    storeErrEl.setAttribute("data-yd-global-store-error", "true");
    storeErrEl.style.display = "none";
    profSec.appendChild(storeErrEl);

    const chipsWrap = hd.createElement("div");
    chipsWrap.className = "yd-chips yd-sec-body";

    const addBtn = hd.createElement("button");
    addBtn.type = "button";
    addBtn.className = "yd-chip is-add";
    addBtn.setAttribute("data-yd-action", "add-custom-profile");
    addBtn.textContent = "自定义 +";
    addBtn.title = "将当前生成参数另存为模型方案（写入酒馆存储，跨版本共享）";
    addBtn.addEventListener("click", function () {
      const store = view.state.store;
      if (!store || !store.ok) {
        showToast((store && store.error) || "方案存储未就绪", true);
        return;
      }
      setProfileOpMode("none");
      openParamProfileModal({ mode: "create", settings: view.state.cur });
    });
    chipsWrap.appendChild(addBtn);
    profSec.appendChild(chipsWrap);
    body.appendChild(profSec);

    // 2. 推理参数
    const effortChips = hd.createElement("div");
    effortChips.className = "yd-effort-grid";
    [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS).forEach(function (opt) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-chip";
      btn.setAttribute("data-yd-effort", opt.value);
      btn.textContent = opt.label;
      btn.addEventListener("click", function () {
        if (view.state.cur && view.state.cur.reasoning_effort === opt.value) return;
        commitPatch({ reasoning_effort: opt.value }, "思考深度已设为 " + opt.value);
      });
      view.effortBtns[opt.value] = btn;
    });

    renderSection("推理参数", function (card) {
      const effortRow = hd.createElement("div");
      effortRow.className = "yd-param-row";
      const effortTop = hd.createElement("div");
      effortTop.className = "yd-param-top";
      const effortLabel = hd.createElement("span");
      effortLabel.className = "yd-param-label";
      effortLabel.textContent = "思考深度";
      effortTop.appendChild(effortLabel);
      effortRow.appendChild(effortTop);
      effortRow.appendChild(effortChips);
      card.appendChild(effortRow);

      function buildBudgetRow(labelText, key, quickList) {
        const row = hd.createElement("div");
        row.className = "yd-param-row";
        const top = hd.createElement("div");
        top.className = "yd-param-inline-num";
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = labelText;
        const numInput = createNumericInput(key, labelText, function () {
          const cur = view.state.cur;
          const nextVal = normalizeParamValue(key, numInput.value, cur[key]);
          numInput.value = String(nextVal);
          if (nextVal !== cur[key]) {
            const patch = {};
            patch[key] = nextVal;
            commitPatch(patch);
          }
        });
        top.appendChild(lbl);
        top.appendChild(numInput);
        row.appendChild(top);

        const quickChips = hd.createElement("div");
        quickChips.className = "yd-quick-grid";
        quickList.forEach(function (q) {
          const btn = hd.createElement("button");
          btn.type = "button";
          btn.className = "yd-chip";
          btn.setAttribute("data-yd-param-quick", key + ":" + q.value);
          btn.textContent = q.label;
          btn.addEventListener("click", function () {
            if (view.state.cur && view.state.cur[key] === q.value) return;
            const patch = {};
            patch[key] = q.value;
            commitPatch(patch);
          });
          quickChips.appendChild(btn);
          view.quickBindings.push({ key: key, value: q.value, btn: btn });
        });
        row.appendChild(quickChips);
        card.appendChild(row);
      }

      buildBudgetRow("最大回复长度（tokens）", "max_completion_tokens", [
        { value: 8192, label: "8192" },
        { value: 16384, label: "16384" },
        { value: 32768, label: "32768" },
        { value: 65536, label: "65536" },
      ]);
      buildBudgetRow("最大上下文长度（tokens）", "max_context", [
        { value: 200000, label: "200K" },
        { value: 500000, label: "500K" },
        { value: 1000000, label: "1M" },
        { value: 2000000, label: "2M" },
      ]);

      [
        { key: "request_thoughts", label: "返回思考内容" },
        { key: "should_stream", label: "流式输出" },
      ].forEach(function (sw) {
        const row = hd.createElement("div");
        row.className = "yd-param-switch-row";
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = sw.label;
        const swBtn = hd.createElement("button");
        swBtn.type = "button";
        swBtn.className = "yd-switch";
        swBtn.setAttribute("role", "switch");
        swBtn.setAttribute("aria-label", sw.label);
        swBtn.setAttribute("data-yd-param", sw.key);
        const thumb = hd.createElement("span");
        thumb.className = "yd-switch-thumb";
        swBtn.appendChild(thumb);
        swBtn.addEventListener("click", function () {
          const patch = {};
          patch[sw.key] = !(view.state.cur && view.state.cur[sw.key]);
          commitPatch(patch);
        });
        row.appendChild(lbl);
        row.appendChild(swBtn);
        card.appendChild(row);
        view.switchBindings.push({ key: sw.key, btn: swBtn });
      });
    }, "yd-param-card", "budget", {
      headOpts: {
        getContext: function () {
          return { kind: "budget", title: "推理参数", cur: view.state.cur };
        },
      },
    });

    // 3. 核心采样
    renderSection("核心采样", function (card) {
      function buildSliderRow(labelText, key, sliderStep) {
        const bounds = PARAM_BOUNDS[key];
        const row = hd.createElement("div");
        row.className = "yd-param-row";

        const top = hd.createElement("div");
        top.className = "yd-param-top";
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = labelText;
        top.appendChild(lbl);
        row.appendChild(top);

        const wrap = hd.createElement("div");
        wrap.className = "yd-param-slider-wrap";

        const slider = hd.createElement("input");
        slider.type = "range";
        slider.className = "yd-range";
        slider.min = String(bounds.min);
        slider.max = String(bounds.max);
        slider.step = String(sliderStep);
        slider.setAttribute("data-yd-slider", key);
        slider.setAttribute("aria-label", labelText);

        const numInput = createNumericInput(key, labelText + " 数值", function () {
          const cur = view.state.cur;
          const nextVal = normalizeParamValue(key, numInput.value, cur[key]);
          numInput.value = String(nextVal);
          slider.value = String(nextVal);
          syncSliderPct(slider, nextVal, bounds);
          if (Math.abs(nextVal - cur[key]) > 1e-4) {
            const patch = {};
            patch[key] = nextVal;
            commitPatch(patch);
          }
        });

        slider.addEventListener("input", function () {
          numInput.value = slider.value;
          syncSliderPct(slider, slider.value, bounds);
        });
        slider.addEventListener("change", function () {
          const cur = view.state.cur;
          const nextVal = normalizeParamValue(key, slider.value, cur[key]);
          slider.value = String(nextVal);
          numInput.value = String(nextVal);
          syncSliderPct(slider, nextVal, bounds);
          if (Math.abs(nextVal - cur[key]) > 1e-4) {
            const patch = {};
            patch[key] = nextVal;
            commitPatch(patch);
          }
        });

        view.sliderBindings.push({ key: key, slider: slider, bounds: bounds });
        wrap.appendChild(slider);
        wrap.appendChild(numInput);
        row.appendChild(wrap);
        card.appendChild(row);
      }

      buildSliderRow("温度 (Temperature)", "temperature", 0.05);
      buildSliderRow("Top-P", "top_p", 0.01);
    }, "yd-param-card", "sampling", {
      headOpts: {
        getContext: function () {
          return { kind: "sampling", title: "核心采样", cur: view.state.cur };
        },
      },
    });

    // 4. 高级采样与惩罚
    const advSec = hd.createElement("div");
    advSec.className = "yd-sec";
    advSec.setAttribute("data-yd-section", "param-advanced");

    const zeroBtn = hd.createElement("button");
    zeroBtn.type = "button";
    zeroBtn.className = "yd-mini-link";
    zeroBtn.setAttribute("data-yd-action", "zero-penalties");
    zeroBtn.textContent = "清零惩罚项";
    zeroBtn.title = "清空惩罚与次级采样参数（保留温度/Top-P）";
    zeroBtn.addEventListener("click", function () {
      const st = view.state;
      const targetSyncId = (st.store && st.store.ok && st.activeProfile) ? st.activeProfile.id : "";
      applyPresetAndProfileSync(function (p) {
        zeroSamplingPenalties(p);
      }, targetSyncId, Boolean(targetSyncId), "已清零惩罚与次级采样参数");
    });

    buildHelpHead(advSec, "高级采样与惩罚", "advanced", "", [zeroBtn], {
      getContext: function () {
        return { kind: "advanced", title: "高级采样与惩罚", cur: view.state.cur };
      },
    });

    const advCard = hd.createElement("div");
    advCard.className = "yd-param-card";
    const advGrid = hd.createElement("div");
    advGrid.className = "yd-param-grid2";
    [
      { key: "top_k", label: "Top-K" },
      { key: "min_p", label: "Min-P" },
      { key: "top_a", label: "Top-A" },
      { key: "frequency_penalty", label: "频率惩罚" },
      { key: "presence_penalty", label: "存在惩罚" },
      { key: "repetition_penalty", label: "重复惩罚" },
    ].forEach(function (field) {
      const cell = hd.createElement("div");
      cell.className = "yd-param-field";
      const lbl = hd.createElement("span");
      lbl.className = "yd-param-label";
      lbl.textContent = field.label;
      const inp = createNumericInput(field.key, field.label, function () {
        const cur = view.state.cur;
        const nextVal = normalizeParamValue(field.key, inp.value, cur[field.key]);
        inp.value = String(nextVal);
        if (Math.abs(nextVal - cur[field.key]) > 1e-4) {
          const patch = {};
          patch[field.key] = nextVal;
          commitPatch(patch);
        }
      });
      cell.appendChild(lbl);
      cell.appendChild(inp);
      advGrid.appendChild(cell);
    });
    advCard.appendChild(advGrid);
    advSec.appendChild(advCard);
    body.appendChild(advSec);

    view.editModeBtn = editModeBtn;
    view.manageModeBtn = manageModeBtn;
    view.storeErrEl = storeErrEl;
    view.chipsWrap = chipsWrap;
    view.addBtn = addBtn;
    view.effortChips = effortChips;
    view.syncSliderPct = syncSliderPct;
    return view;
  }

  function createProfileChipRec(prof, view) {
    const btn = hd.createElement("button");
    btn.type = "button";
    btn.className = "yd-chip";
    btn.setAttribute("data-yd-profile", prof.id);
    const labelNode = hd.createTextNode(prof.label);
    btn.appendChild(labelNode);
    const rec = { btn: btn, labelNode: labelNode, prof: prof, badgeKey: "" };

    btn.addEventListener("click", async function () {
      const liveProf = rec.prof;
      const store = view.state.store;
      if (!store || !store.ok) {
        showToast((store && store.error) || "方案存储未就绪", true);
        return;
      }
      if (getProfileOpMode() === "edit") {
        openParamProfileModal({ mode: "rename", profile: liveProf, settings: view.state.cur });
        return;
      }
      if (getProfileOpMode() === "delete") {
        openConfirmModal({
          title: "确认删除模型方案",
          message: "确认删除模型方案「" + liveProf.label + "」？该操作会将其从酒馆全局存储中移除（可在「助手设置」随时恢复默认方案），不影响当前已写入预设的参数值。",
          confirmLabel: "确认删除",
          cancelLabel: "取消",
          danger: true,
          onConfirm: async function () {
            const out = await mutateGlobalProfileStore(function (profiles, curActiveId) {
              const res = deleteParamProfile(profiles, liveProf.id);
              if (!res.ok) throw new Error("未找到目标模型方案");
              return {
                profiles: res.profiles,
                activeId: curActiveId === liveProf.id ? "" : curActiveId,
              };
            });
            if (out && out.profiles && out.profiles.length === 0) {
              setProfileOpMode("none");
            }
            if (isCleaned()) return;
            await renderFromPreset({ preserveScroll: true, reposition: false });
            showToast("已删除模型方案「" + liveProf.label + "」");
          },
        });
        return;
      }
      setProfileOpMode("none");
      try {
        const out = await mutateGlobalProfileStore(function (profiles) {
          return { profiles: profiles, activeId: liveProf.id };
        });
        const latestProfiles = out && Array.isArray(out.profiles) ? out.profiles : store.profiles;
        await mutatePreset(function (p) {
          applyParamProfile(p, liveProf.id, latestProfiles);
        }, "已应用「" + liveProf.label + "」参数方案");
      } catch (err) {
        showToast(err && err.message ? err.message : String(err), true);
      }
    });

    return rec;
  }

  function syncProfileChipBtn(rec, prof, isActive, opMode) {
    rec.prof = prof;
    if (rec.labelNode.nodeValue !== prof.label) {
      rec.labelNode.nodeValue = prof.label;
    }
    rec.btn.classList.toggle("is-active", Boolean(isActive));
    rec.btn.classList.toggle("is-edit-mode", opMode === "edit");
    rec.btn.classList.toggle("is-delete-mode", opMode === "delete");

    if (rec.badgeKey !== opMode) {
      while (rec.labelNode.nextSibling) {
        rec.btn.removeChild(rec.labelNode.nextSibling);
      }
      if (opMode === "delete") {
        const xEl = hd.createElement("span");
        xEl.className = "yd-chip-badge-x";
        xEl.setAttribute("aria-hidden", "true");
        xEl.textContent = "×";
        rec.btn.appendChild(xEl);
      } else if (opMode === "edit") {
        const editBadge = hd.createElement("span");
        editBadge.className = "yd-chip-badge-edit";
        editBadge.setAttribute("aria-hidden", "true");
        editBadge.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
          fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        rec.btn.appendChild(editBadge);
      }
      rec.badgeKey = opMode;
    }

    if (opMode === "delete") {
      rec.btn.setAttribute("aria-label", "删除模型方案 " + prof.label);
      rec.btn.title = "点击删除「" + prof.label + "」";
    } else if (opMode === "edit") {
      rec.btn.setAttribute("aria-label", "重命名模型方案 " + prof.label);
      rec.btn.title = "点击重命名「" + prof.label + "」";
    } else {
      rec.btn.removeAttribute("aria-label");
      if (rec.btn.title) rec.btn.removeAttribute("title");
    }
  }

  function renderParamsTab(preset) {
    if (!paramsView) {
      paramsView = createParamsView();
    }
    const view = paramsView;
    const cur = readPresetSettings(preset);
    const store = readGlobalProfileStore();
    const activeProfile = store.ok ? resolveActiveParamProfile(cur, store.profiles, store.activeId) : null;
    if (!store.ok || !store.profiles.length) {
      setProfileOpMode("none");
    }
    const prevCur = view.prevCur;
    view.state = { cur: cur, store: store, activeProfile: activeProfile };

    const opMode = getProfileOpMode();
    view.editModeBtn.classList.toggle("is-active", opMode === "edit");
    view.editModeBtn.setAttribute("aria-pressed", String(opMode === "edit"));
    view.manageModeBtn.classList.toggle("is-danger-active", opMode === "delete");
    view.manageModeBtn.setAttribute("aria-pressed", String(opMode === "delete"));

    if (!store.ok) {
      view.storeErrEl.textContent = store.error + "（模型方案仅保存在酒馆助手全局存储，请先安装或启用酒馆助手）";
      view.storeErrEl.style.display = "";
    } else {
      view.storeErrEl.style.display = "none";
    }

    const nextProfileRecs = {};
    const desiredProfileBtns = [];
    store.profiles.forEach(function (prof) {
      const rec = view.profileRecs[prof.id] || createProfileChipRec(prof, view);
      const isActive = Boolean(store.ok && activeProfile && activeProfile.id === prof.id);
      syncProfileChipBtn(rec, prof, isActive, getProfileOpMode());
      nextProfileRecs[prof.id] = rec;
      desiredProfileBtns.push(rec.btn);
    });
    view.profileRecs = nextProfileRecs;
    syncChildSequence(view.chipsWrap, desiredProfileBtns, null, view.addBtn);

    const hasMin = cur.reasoning_effort === "min";
    const effortOpts = hasMin
      ? [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS)
      : REASONING_EFFORT_OPTIONS;
    view.effortChips.classList.toggle("has-min", hasMin);
    const desiredEffortBtns = effortOpts.map(function (opt) {
      const btn = view.effortBtns[opt.value];
      btn.classList.toggle("is-active", cur.reasoning_effort === opt.value);
      return btn;
    });
    syncChildSequence(view.effortChips, desiredEffortBtns, null, null);
    if (!hasMin && view.effortBtns.min) {
      view.effortBtns.min.classList.remove("is-active");
    }

    view.numBindings.forEach(function (b) {
      const nextStr = String(cur[b.key]);
      const valueChanged = !prevCur || prevCur[b.key] !== cur[b.key];
      if ((valueChanged || hd.activeElement !== b.inp) && b.inp.value !== nextStr) {
        b.inp.value = nextStr;
      }
    });

    view.sliderBindings.forEach(function (b) {
      const nextStr = String(cur[b.key]);
      const valueChanged = !prevCur || prevCur[b.key] !== cur[b.key];
      if (valueChanged || hd.activeElement !== b.slider) {
        if (b.slider.value !== nextStr) b.slider.value = nextStr;
        view.syncSliderPct(b.slider, cur[b.key], b.bounds);
      }
    });

    view.quickBindings.forEach(function (b) {
      b.btn.classList.toggle("is-active", cur[b.key] === b.value);
    });

    view.switchBindings.forEach(function (b) {
      const on = Boolean(cur[b.key]);
      b.btn.classList.toggle("is-checked", on);
      b.btn.setAttribute("aria-checked", String(on));
    });

    view.prevCur = cur;
  }

  return {
    renderParamsTab: renderParamsTab,
    resetView: function () { paramsView = null; },
  };
}
