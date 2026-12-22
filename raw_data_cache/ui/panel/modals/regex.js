import { REGEX_PLACEMENT_OPTIONS, REGEX_SUBSTITUTE_OPTIONS } from "../core/constants.js";
import { deleteRegexFromPreset, deleteRegexFromTavernList, findRegexTargetIndices, formatRegexLabel, normalizeSubstituteRegex, upsertRegexInPreset, upsertRegexInTavernList, validateAndBuildRegexPayload } from "../core/regex.js";

// Regex rule editor modal and delete confirmation dialog.
function createRegexModals(ctx, helpers) {
  const { hd, isCleaned, syncRegexChange, renderFromPreset } = ctx;
  const { createCheckOption, closeHelpPopover, showToast, createEditorField, createModalShell, openConfirmModal } = helpers;
  let activeRegexModal = null;

  function closeRegexModal() {
    if (activeRegexModal) activeRegexModal.close();
  }

  async function executeDeleteRegex(target) {
    let deletedLive = false;
    let deletedPreset = false;
    await syncRegexChange({
      tavernUpdater: function (list) {
        if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
        deletedLive = findRegexTargetIndices(list, target).length > 0;
        return deleteRegexFromTavernList(list, target);
      },
      presetUpdater: function (preset) {
        deletedPreset = deleteRegexFromPreset(preset, target);
      },
    });
    if (!deletedLive && !deletedPreset) {
      throw new Error("未在酒馆或预设中找到目标正则「" + target.name + "」");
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
      message: "确认删除正则「" + label + "」？删除后将同步从酒馆列表与当前预设移除，需重新导入预设才能恢复。",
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
    const target = rx ? { id: rx.id, presetId: rx.presetId || rx.id, name: rx.name } : null;
    const d = rx ? {
      id: rx.id,
      presetId: rx.presetId || rx.id,
      name: rx.name || "",
      enabled: rx.enabled !== false,
      findRegex: rx.findRegex || "",
      replaceString: rx.replaceString || "",
      trimStringsText: (Array.isArray(rx.trimStrings) ? rx.trimStrings : []).join("\n"),
      placement: Array.isArray(rx.placement) ? rx.placement.slice() : [],
      markdownOnly: Boolean(rx.markdownOnly),
      promptOnly: Boolean(rx.promptOnly),
      runOnEdit: typeof rx.runOnEdit === "boolean" ? rx.runOnEdit : true,
      substituteRegex: normalizeSubstituteRegex(rx.substituteRegex),
      minDepth: (typeof rx.minDepth === "number" && isFinite(rx.minDepth)) ? String(rx.minDepth) : "",
      maxDepth: (typeof rx.maxDepth === "number" && isFinite(rx.maxDepth)) ? String(rx.maxDepth) : "",
    } : {
      id: "",
      presetId: "",
      name: "",
      enabled: true,
      findRegex: "",
      replaceString: "",
      trimStringsText: "",
      placement: [2],
      markdownOnly: true,
      promptOnly: false,
      runOnEdit: true,
      substituteRegex: 0,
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
      ta.addEventListener("input", function () { d[spec.key] = ta.value; });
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

    const subSelect = hd.createElement("select");
    subSelect.className = "yd-select";
    subSelect.setAttribute("data-yd-rx-field", "substituteRegex");
    REGEX_SUBSTITUTE_OPTIONS.forEach(function (opt) {
      const op = hd.createElement("option");
      op.value = String(opt.value);
      op.textContent = opt.label;
      if (normalizeSubstituteRegex(d.substituteRegex) === opt.value) op.selected = true;
      subSelect.appendChild(op);
    });
    subSelect.addEventListener("change", function () {
      d.substituteRegex = normalizeSubstituteRegex(subSelect.value);
    });
    triggerCard.appendChild(createEditorField("正则内宏展开", subSelect, "部分环境仅保存到预设。"));

    const depthGrid = hd.createElement("div");
    depthGrid.className = "yd-param-grid2";
    [
      { label: "起始深度", key: "minDepth" },
      { label: "截止深度", key: "maxDepth" },
    ].forEach(function (spec) {
      const cell = hd.createElement("div");
      cell.className = "yd-field";
      const lbl = hd.createElement("span");
      lbl.className = "yd-param-label";
      lbl.textContent = spec.label;
      const inp = hd.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.step = "1";
      inp.className = "yd-input";
      inp.placeholder = "不限";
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
    depthHint.textContent = "0 为最新消息；填 8 表示从第 8 层开始生效。";
    triggerCard.appendChild(depthHint);
    modalBody.appendChild(triggerCard);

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
    cancelRxBtn.className = "yd-chip";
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
          tavernUpdater: function (list) {
            return upsertRegexInTavernList(list, validated.data, target);
          },
          presetUpdater: function (preset) {
            upsertRegexInPreset(preset, validated.data, target);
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
        return Boolean(target && t && ((target.id && t.id === target.id) || (target.presetId && t.presetId === target.presetId) || target.name === t.name));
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
