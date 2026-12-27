import { REGEX_PLACEMENT_OPTIONS } from "../core/constants.js";
import { deleteRegexFromTavernList, formatRegexLabel, simulateRegexDraft, upsertRegexInTavernList, validateAndBuildRegexPayload } from "../core/regex.js";
import { resolveFormatRegexStringApi } from "../host/adapters.js";

// Regex rule editor modal and delete confirmation dialog.
function createRegexModals(ctx, helpers) {
  const { hd, isCleaned, syncRegexChange, renderFromPreset } = ctx;
  const { createCheckOption, closeHelpPopover, showToast, createEditorField, createModalShell, openConfirmModal } = helpers;
  let activeRegexModal = null;

  function closeRegexModal() {
    if (activeRegexModal) activeRegexModal.close();
  }

  async function executeDeleteRegex(target) {
    const liveMatch = { matched: false };
    await syncRegexChange({
      updateLive: function (list) {
        return deleteRegexFromTavernList(list, target, liveMatch);
      },
    });
    if (!liveMatch.matched) {
      throw new Error("未在酒馆正则中找到目标正则「" + target.name + "」");
    }
    if (isCleaned()) return;
    if (activeRegexModal && activeRegexModal.matchesTarget(target)) {
      closeRegexModal();
    }
    await renderFromPreset({ preserveScroll: true, reposition: false });
    showToast("已删除正则：" + formatRegexLabel(target.name));
  }

  function openRegexDeleteConfirm(target) {
    const label = formatRegexLabel(target.name);
    openConfirmModal({
      title: "确认删除正则",
      message: "确认删除正则「" + label + "」？删除后将从当前预设正则移除，需恢复出厂或重新导入预设才能找回。",
      confirmLabel: "确认删除",
      cancelLabel: "取消",
      danger: true,
      onConfirm: function () {
        return executeDeleteRegex(target);
      },
    });
  }

  function openRegexModal(rx) {
    closeHelpPopover();
    closeRegexModal();
    const isNew = !rx;
    const target = rx ? { id: rx.id, name: rx.name } : null;
    const d = rx ? {
      id: rx.id,
      name: rx.name || "",
      enabled: rx.enabled !== false,
      findRegex: rx.findRegex || "",
      replaceString: rx.replaceString || "",
      trimStringsText: (rx.trimStrings || []).join("\n"),
      placement: (rx.placement || []).slice(),
      markdownOnly: Boolean(rx.markdownOnly),
      promptOnly: Boolean(rx.promptOnly),
      runOnEdit: rx.runOnEdit !== false,
      minDepth: typeof rx.minDepth === "number" ? String(rx.minDepth) : "",
      maxDepth: typeof rx.maxDepth === "number" ? String(rx.maxDepth) : "",
    } : {
      id: "",
      name: "",
      enabled: true,
      findRegex: "",
      replaceString: "",
      trimStringsText: "",
      placement: [2],
      markdownOnly: true,
      promptOnly: false,
      runOnEdit: true,
      minDepth: "",
      maxDepth: "",
    };

    const shell = createModalShell({
      title: isNew ? "新建正则规则" : ("编辑正则：" + formatRegexLabel(target.name)),
      role: "dialog",
      modalKey: "regex-editor",
      onClose: function () {
        if (activeRegexModal === controller) activeRegexModal = null;
      },
    });
    const modalBody = shell.body;

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-regex-error", "true");
    errBanner.style.display = "none";
    modalBody.appendChild(errBanner);

    function setModalError(msg) {
      errBanner.textContent = msg || "";
      errBanner.style.display = msg ? "block" : "none";
      if (msg) {
        modalBody.scrollTop = 0;
        showToast(msg, true);
      }
    }

    // Card 1: 基础规则
    const baseCard = hd.createElement("div");
    baseCard.className = "yd-param-card";

    const nameInput = hd.createElement("input");
    nameInput.type = "text";
    nameInput.className = "yd-input";
    nameInput.value = d.name;
    nameInput.placeholder = "例如：[美化] 自定义卡片 或 [历史清洗] 清理规则";
    nameInput.setAttribute("data-yd-rx-field", "name");
    nameInput.addEventListener("input", function () { d.name = nameInput.value; });
    baseCard.appendChild(createEditorField("规则名称", nameInput));

    baseCard.appendChild(createCheckOption({
      label: "启用规则",
      checked: d.enabled,
      attrs: { "data-yd-rx-field": "enabled" },
      onChange: function (checked) { d.enabled = checked; },
    }));

    let refreshTestPreview = null;
    [
      {
        label: "正则表达式",
        key: "findRegex",
        rows: 3,
        placeholder: "/<example>([\\s\\S]*?)<\\/example>/gi",
        hint: "格式需为 /pattern/flags；保存时自动检查 RegExp 语法。",
      },
      {
        label: "替换为",
        key: "replaceString",
        rows: 2,
        placeholder: "留空则直接剔除命中文本",
        hint: "支持 {{match}} 与捕获组 $1；留空即删除命中内容。",
      },
      {
        label: "修剪排除词",
        key: "trimStringsText",
        attrField: "trimStrings",
        rows: 2,
        placeholder: "每行一条需要从匹配中剥离的片段",
        hint: "每行一条；执行替换前先从匹配结果中剥离这些片段。",
      },
    ].forEach(function (spec) {
      const ta = hd.createElement("textarea");
      ta.className = "yd-textarea";
      ta.rows = spec.rows;
      ta.value = d[spec.key];
      ta.placeholder = spec.placeholder;
      ta.setAttribute("data-yd-rx-field", spec.attrField || spec.key);
      ta.addEventListener("input", function () {
        d[spec.key] = ta.value;
        if (refreshTestPreview) refreshTestPreview();
      });
      baseCard.appendChild(createEditorField(spec.label, ta, spec.hint));
    });
    modalBody.appendChild(baseCard);

    // Card 2: 适用来源 & 替换方式
    const scopeCard = hd.createElement("div");
    scopeCard.className = "yd-param-card";

    const srcGrid = hd.createElement("div");
    srcGrid.className = "yd-check-grid";
    REGEX_PLACEMENT_OPTIONS.forEach(function (opt) {
      srcGrid.appendChild(createCheckOption({
        label: opt.label,
        checked: d.placement.indexOf(opt.value) !== -1,
        attrs: { "data-yd-rx-placement": opt.value },
        onChange: function (checked) {
          const next = d.placement.filter(function (v) { return v !== opt.value; });
          if (checked) next.push(opt.value);
          d.placement = next;
        },
      }));
    });
    scopeCard.appendChild(createEditorField("适用来源", srcGrid));

    const modeGrid = hd.createElement("div");
    modeGrid.className = "yd-check-grid";
    [
      { key: "markdownOnly", label: "仅影响显示" },
      { key: "promptOnly", label: "仅影响提示词" },
    ].forEach(function (opt) {
      modeGrid.appendChild(createCheckOption({
        label: opt.label,
        checked: d[opt.key],
        attrs: { "data-yd-rx-field": opt.key },
        onChange: function (checked) { d[opt.key] = checked; },
      }));
    });
    scopeCard.appendChild(createEditorField(
      "替换方式",
      modeGrid,
      "都不选会直接改写聊天记录；勾选后只影响显示或提示词。"
    ));
    modalBody.appendChild(scopeCard);

    // Card 3: 触发与深度
    const triggerCard = hd.createElement("div");
    triggerCard.className = "yd-param-card";

    triggerCard.appendChild(createCheckOption({
      label: "编辑消息时运行",
      checked: d.runOnEdit,
      attrs: { "data-yd-rx-field": "runOnEdit" },
      onChange: function (checked) { d.runOnEdit = checked; },
    }));

    const depthGrid = hd.createElement("div");
    depthGrid.className = "yd-param-grid2";
    [
      { label: "起始深度", key: "minDepth", min: "-1", placeholder: "不限（-1 含续写）" },
      { label: "截止深度", key: "maxDepth", min: "0", placeholder: "不限" },
    ].forEach(function (spec) {
      const cell = hd.createElement("div");
      cell.className = "yd-field";
      const lbl = hd.createElement("span");
      lbl.className = "yd-param-label";
      lbl.textContent = spec.label;
      const inp = hd.createElement("input");
      inp.type = "number";
      inp.min = spec.min;
      inp.step = "1";
      inp.className = "yd-input";
      inp.placeholder = spec.placeholder;
      inp.value = d[spec.key];
      inp.setAttribute("data-yd-rx-field", spec.key);
      inp.setAttribute("aria-label", spec.label);
      inp.addEventListener("input", function () { d[spec.key] = inp.value; });
      cell.appendChild(lbl);
      cell.appendChild(inp);
      depthGrid.appendChild(cell);
    });
    triggerCard.appendChild(depthGrid);
    const depthHint = hd.createElement("div");
    depthHint.className = "yd-field-hint";
    depthHint.textContent = "0 为最新消息，数值越大越早；起始填 -1 可匹配续写中的回复。";
    triggerCard.appendChild(depthHint);
    modalBody.appendChild(triggerCard);

    // Card 4: 默认折叠的实时测试预览
    const formatApi = resolveFormatRegexStringApi();
    const testBox = hd.createElement("details");
    testBox.className = "yd-rx-test-box";
    testBox.setAttribute("data-yd-rx-test", "true");
    const testSummary = hd.createElement("summary");
    testSummary.className = "yd-rx-test-summary";
    testSummary.textContent = "实时测试预览";
    testBox.appendChild(testSummary);

    const testBody = hd.createElement("div");
    testBody.className = "yd-rx-test-body";

    let modeSelect = null;
    let savedSubRow = null;
    let destSelect = null;
    let depthTestInput = null;
    if (formatApi) {
      const ctrlWrap = hd.createElement("div");
      ctrlWrap.className = "yd-rx-test-controls";
      modeSelect = hd.createElement("select");
      modeSelect.className = "yd-select";
      modeSelect.setAttribute("data-yd-rx-test-mode", "true");
      modeSelect.setAttribute("aria-label", "测试模式");
      [
        { value: "draft", label: "测试当前草稿（单条规则）" },
        { value: "saved", label: "测试酒馆已保存规则（全部）" },
      ].forEach(function (opt) {
        const o = hd.createElement("option");
        o.value = opt.value;
        o.textContent = opt.label;
        modeSelect.appendChild(o);
      });
      modeSelect.value = "draft";
      ctrlWrap.appendChild(modeSelect);

      savedSubRow = hd.createElement("div");
      savedSubRow.className = "yd-rx-test-sub";
      savedSubRow.style.display = "none";
      destSelect = hd.createElement("select");
      destSelect.className = "yd-select";
      destSelect.setAttribute("data-yd-rx-test-dest", "true");
      destSelect.setAttribute("aria-label", "目标场景");
      [
        { value: "display", label: "显示模式" },
        { value: "prompt", label: "提示词模式" },
      ].forEach(function (opt) {
        const o = hd.createElement("option");
        o.value = opt.value;
        o.textContent = opt.label;
        destSelect.appendChild(o);
      });
      destSelect.value = "display";
      const depthLbl = hd.createElement("span");
      depthLbl.className = "yd-field-hint";
      depthLbl.textContent = "深度";
      depthTestInput = hd.createElement("input");
      depthTestInput.type = "number";
      depthTestInput.min = "0";
      depthTestInput.step = "1";
      depthTestInput.value = "0";
      depthTestInput.className = "yd-num-input";
      depthTestInput.setAttribute("data-yd-rx-test-depth", "true");
      depthTestInput.setAttribute("aria-label", "测试深度");
      savedSubRow.appendChild(destSelect);
      savedSubRow.appendChild(depthLbl);
      savedSubRow.appendChild(depthTestInput);
      ctrlWrap.appendChild(savedSubRow);
      testBody.appendChild(ctrlWrap);
    }

    const testInput = hd.createElement("textarea");
    testInput.className = "yd-textarea";
    testInput.rows = 3;
    testInput.placeholder = "输入测试文本查看匹配与替换结果…";
    testInput.setAttribute("data-yd-rx-test-input", "true");
    testBody.appendChild(testInput);

    const testMeta = hd.createElement("div");
    testMeta.className = "yd-field-hint";
    testMeta.setAttribute("data-yd-rx-test-meta", "true");
    testMeta.textContent = "输入样例后实时显示结果";
    testBody.appendChild(testMeta);

    const testOutput = hd.createElement("pre");
    testOutput.className = "yd-rx-test-output";
    testOutput.setAttribute("data-yd-rx-test-output", "true");
    testBody.appendChild(testOutput);

    testBox.appendChild(testBody);
    modalBody.appendChild(testBox);

    function pickPlacementSourceKey() {
      const p = Array.isArray(d.placement) ? d.placement : [];
      if (p.indexOf(2) !== -1) return "ai_output";
      if (p.indexOf(1) !== -1) return "user_input";
      if (p.indexOf(3) !== -1) return "slash_command";
      if (p.indexOf(5) !== -1) return "world_info";
      if (p.indexOf(6) !== -1) return "reasoning";
      return "ai_output";
    }

    refreshTestPreview = function () {
      if (!testBox.open) return;
      const mode = modeSelect ? modeSelect.value : "draft";
      if (savedSubRow) {
        savedSubRow.style.display = mode === "saved" ? "" : "none";
      }
      const sampleVal = String(testInput.value || "");
      testOutput.classList.remove("is-error");
      if (mode === "saved" && formatApi) {
        const destVal = destSelect ? destSelect.value : "display";
        const rawDepth = depthTestInput ? Number(depthTestInput.value) : 0;
        const depthVal = (isFinite(rawDepth) && rawDepth >= 0) ? Math.floor(rawDepth) : 0;
        const srcKey = pickPlacementSourceKey();
        try {
          const out = formatApi(sampleVal, srcKey, destVal, { depth: depthVal });
          const srcLabels = { ai_output: "AI输出", user_input: "用户输入", slash_command: "斜杠命令", world_info: "世界书", reasoning: "思考内容" };
          const srcLabel = srcLabels[srcKey] || srcKey;
          testMeta.textContent = "已保存规则预览（不含上方草稿）· " + srcLabel + " · " + (destVal === "display" ? "显示" : "提示词") + " · D" + depthVal;
          testOutput.textContent = typeof out === "string" ? out : String(out === null || out === undefined ? "" : out);
        } catch (err) {
          testMeta.textContent = "调用酒馆正则失败";
          testOutput.classList.add("is-error");
          testOutput.textContent = err && err.message ? err.message : String(err);
        }
        return;
      }
      const sim = simulateRegexDraft(d, sampleVal);
      if (!sim.ok) {
        testMeta.textContent = sim.error || "正则语法无效";
        testOutput.classList.add("is-error");
        testOutput.textContent = "";
        return;
      }
      testMeta.textContent = "草稿单条预览 · 命中 " + sim.matchCount + " 处" + (sim.truncated ? "（已达上限 1000）" : "");
      testOutput.textContent = sim.output;
    };

    testBox.addEventListener("toggle", refreshTestPreview);
    testInput.addEventListener("input", refreshTestPreview);
    if (modeSelect) modeSelect.addEventListener("change", refreshTestPreview);
    if (destSelect) destSelect.addEventListener("change", refreshTestPreview);
    if (depthTestInput) depthTestInput.addEventListener("input", refreshTestPreview);

    // Footer actions
    if (!isNew) {
      const delRxBtn = hd.createElement("button");
      delRxBtn.type = "button";
      delRxBtn.className = "yd-btn-danger";
      delRxBtn.setAttribute("data-yd-action", "delete-regex");
      delRxBtn.textContent = "删除";
      delRxBtn.addEventListener("click", function () {
        openRegexDeleteConfirm(target);
      });
      shell.foot.appendChild(delRxBtn);
    }

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";

    const cancelRxBtn = hd.createElement("button");
    cancelRxBtn.type = "button";
    cancelRxBtn.className = "yd-btn-secondary";
    cancelRxBtn.setAttribute("data-yd-action", "cancel-regex");
    cancelRxBtn.textContent = "取消";
    cancelRxBtn.addEventListener("click", shell.close);

    const saveRxBtn = hd.createElement("button");
    saveRxBtn.type = "button";
    saveRxBtn.className = "yd-btn-primary";
    saveRxBtn.setAttribute("data-yd-action", "save-regex");
    saveRxBtn.textContent = "保存";
    saveRxBtn.addEventListener("click", async function () {
      if (saveRxBtn.disabled) return;
      const validated = validateAndBuildRegexPayload(d, target);
      if (!validated.ok) {
        setModalError(validated.error);
        return;
      }
      saveRxBtn.disabled = true;
      try {
        await syncRegexChange({
          updateLive: function (list) {
            return upsertRegexInTavernList(list, validated.data, target);
          },
        });
        shell.close();
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast((isNew ? "已新建正则：" : "已保存正则：") + validated.data.name);
      } catch (err) {
        saveRxBtn.disabled = false;
        setModalError("保存正则失败：" + (err && err.message ? err.message : String(err)));
      }
    });

    rightBtns.appendChild(cancelRxBtn);
    rightBtns.appendChild(saveRxBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      close: shell.close,
      matchesTarget: function (t) {
        return Boolean(target && t && ((target.id && t.id === target.id) || target.name === t.name));
      },
    };
    activeRegexModal = controller;
    shell.focusEl(nameInput);
    return controller;
  }

  return {
    getActiveModal: function () { return activeRegexModal; },
    closeRegexModal: closeRegexModal,
    openRegexDeleteConfirm: openRegexDeleteConfirm,
    openRegexModal: openRegexModal,
  };
}

export { createRegexModals };
