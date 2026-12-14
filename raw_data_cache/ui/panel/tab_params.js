// Parameters tab controller: reasoning effort, budgets, sampling sliders, switches, and penalty reset control.
function createParamsTab(ctx) {
  const { hd, body } = ctx;

  const { showToast, buildHelpHead, renderSection, syncChildSequence } = ctx.ui;

  const { mutatePreset } = ctx;

  let paramsView = null;

  function createParamsView() {
    const view = {
      state: { cur: null },
      prevCur: null,
      effortBtns: {},
      numBindings: [],
      sliderBindings: [],
      quickBindings: [],
      switchBindings: [],
    };

    function commitPatch(patch, toastMsg) {
      return mutatePreset(function (p) {
        writePresetSettings(p, patch);
      }, toastMsg);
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

    // 1. 推理参数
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

    // 2. 核心采样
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

    // 3. 高级采样与惩罚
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
      mutatePreset(function (p) {
        zeroSamplingPenalties(p);
      }, "已清零惩罚与次级采样参数");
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

    view.effortChips = effortChips;
    view.syncSliderPct = syncSliderPct;
    return view;
  }

  function renderParamsTab(preset) {
    if (!paramsView) {
      paramsView = createParamsView();
    }
    const view = paramsView;
    const cur = readPresetSettings(preset);
    const prevCur = view.prevCur;
    view.state = { cur: cur };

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
