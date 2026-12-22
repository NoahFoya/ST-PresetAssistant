import { addManualNote, normalizeNoteSingleLineText, updateManualNote } from "../../core/memory/index.js";

function createNoteItemModalOpener(deps) {
  const { hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, trackModal, clearModal } = deps;
  function openNoteItemModal(opts) {
    closeHelpPopover();
    closeMemoryModal();
    const mode = (opts && opts.mode) || "create";
    const isCreate = mode === "create";
    const initItem = (opts && opts.item) || {};
    let currentList = (opts && opts.listKey === "direction") ? "direction" : "pending";
    let currentLocked = Boolean(initItem.locked);
    const expectedChatId = opts && ("chatId" in opts) ? opts.chatId : undefined;

    const shell = createModalShell({
      title: isCreate ? "新增便笺条目" : "编辑便笺条目",
      role: "dialog",
      modalKey: "note-item-editor",
      onClose: function () {
        clearModal(controller);
      },
    });
    const modalBody = shell.body;

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-note-error", "true");
    errBanner.style.display = "none";
    modalBody.appendChild(errBanner);

    function setErr(msg) {
      errBanner.textContent = msg || "";
      errBanner.style.display = msg ? "block" : "none";
      if (msg) showToast(msg, true);
    }

    const card = hd.createElement("div");
    card.className = "yd-param-card";

    const listChips = hd.createElement("div");
    listChips.className = "yd-chips";
    const listBtns = {};
    [
      { key: "pending", label: "待承接事项" },
      { key: "direction", label: "创作方向" },
    ].forEach(function (ld) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-chip" + (currentList === ld.key ? " is-active" : "");
      btn.setAttribute("data-yd-note-list-opt", ld.key);
      btn.textContent = ld.label;
      btn.addEventListener("click", function () {
        currentList = ld.key;
        Object.keys(listBtns).forEach(function (k) {
          listBtns[k].classList.toggle("is-active", k === currentList);
        });
      });
      listBtns[ld.key] = btn;
      listChips.appendChild(btn);
    });
    card.appendChild(createEditorField("所属栏目", listChips));

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = 4;
    textArea.value = isCreate ? "" : String(initItem.text || "");
    textArea.placeholder = "请输入单行条目内容（避免方括号与竖线）…";
    textArea.setAttribute("data-yd-note-field", "content");
    card.appendChild(createEditorField("条目内容", textArea));

    const lockLabel = hd.createElement("label");
    lockLabel.className = "yd-check-item";
    const lockChk = hd.createElement("input");
    lockChk.type = "checkbox";
    lockChk.checked = currentLocked;
    lockChk.setAttribute("data-yd-note-field", "locked");
    lockChk.addEventListener("change", function () {
      currentLocked = Boolean(lockChk.checked);
    });
    lockLabel.appendChild(lockChk);
    lockLabel.appendChild(hd.createTextNode("锁定（仅后台生效，防止模型自动修改或归档）"));
    card.appendChild(lockLabel);
    modalBody.appendChild(card);

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-chip";
    cancelBtn.textContent = "取消";
    cancelBtn.addEventListener("click", shell.close);

    const saveBtn = hd.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "yd-btn-primary";
    saveBtn.setAttribute("data-yd-action", "note-save");
    saveBtn.textContent = isCreate ? "添加条目" : "保存修改";
    let saving = false;

    saveBtn.addEventListener("click", async function () {
      if (saving) return;
      const bodyVal = normalizeNoteSingleLineText(textArea.value);
      if (!bodyVal) {
        setErr("请填写条目内容");
        return;
      }
      saving = true;
      saveBtn.disabled = true;
      try {
        const res = await ctx.mutateSessionNotes(function (store) {
          return isCreate
            ? addManualNote(store, currentList, bodyVal, currentLocked)
            : updateManualNote(store, initItem.id, currentList, bodyVal, currentLocked);
        }, { expectedChatId: expectedChatId, okToast: isCreate ? "已添加便笺条目" : "已保存便笺修改" });
        if (res && res.ok === false) {
          setErr(res.error || "保存失败");
          return;
        }
        shell.close();
      } catch (err) {
        setErr(err && err.message ? err.message : String(err));
      } finally {
        saving = false;
        saveBtn.disabled = false;
      }
    });

    rightBtns.appendChild(cancelBtn);
    rightBtns.appendChild(saveBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      close: shell.close,
      handleEsc: function () { return false; },
    };
    trackModal(controller);
    shell.focusEl(textArea);
    return controller;
  }

  return openNoteItemModal;
}
export { createNoteItemModalOpener };
