import { addManualNoteFloor, normalizeNoteText, updateManualNoteFloor } from "../../core/memory/index.js";

function createNoteItemModalOpener(deps) {
  const { hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField, trackModal, clearModal } = deps;

  function openNoteItemModal(opts) {
    closeHelpPopover();
    closeMemoryModal();
    const mode = (opts && opts.mode) || "create";
    const isCreate = mode === "create";
    const initItem = (opts && opts.item) || {};
    let currentLocked = Boolean(initItem.locked);
    const expectedChatId = opts && ("chatId" in opts) ? opts.chatId : undefined;

    const shell = createModalShell({
      title: isCreate ? "新增笔记" : ("编辑笔记 #" + initItem.id),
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

    const kwCtrl = createKeywordsField(hd, {
      initialKeywords: isCreate ? [] : (initItem.keywords || []),
      existingKeywords: (opts && opts.existingKeywords) || [],
      attrName: "data-yd-note-field",
      attrValue: "keywords",
    });
    card.appendChild(kwCtrl.el);

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = 6;
    textArea.value = isCreate ? "" : String(initItem.text || "");
    textArea.placeholder = "输入笔记内容（支持多行自由格式）…";
    textArea.setAttribute("data-yd-note-field", "content");
    card.appendChild(createEditorField("笔记内容", textArea));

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
    lockLabel.appendChild(hd.createTextNode("锁定（防止 AI 自动修改或删除该笔记）"));
    card.appendChild(lockLabel);
    modalBody.appendChild(card);

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-btn-secondary";
    cancelBtn.textContent = "取消";
    cancelBtn.addEventListener("click", shell.close);

    const saveBtn = hd.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "yd-btn-primary";
    saveBtn.setAttribute("data-yd-action", "note-save");
    saveBtn.textContent = isCreate ? "新增" : "保存";
    let saving = false;

    saveBtn.addEventListener("click", async function () {
      if (saving) return;
      const bodyVal = normalizeNoteText(textArea.value);
      if (!bodyVal) {
        setErr("请填写笔记内容");
        return;
      }
      saving = true;
      saveBtn.disabled = true;
      try {
        const keywords = kwCtrl.getKeywords();
        const res = await ctx.mutateSessionNotes(function (store) {
          return isCreate
            ? addManualNoteFloor(store, bodyVal, currentLocked, undefined, keywords)
            : updateManualNoteFloor(store, initItem.id, bodyVal, currentLocked, undefined, keywords);
        }, { expectedChatId: expectedChatId, okToast: isCreate ? "已新增笔记" : ("已保存笔记 #" + initItem.id) });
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
