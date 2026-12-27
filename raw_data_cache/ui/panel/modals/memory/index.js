import { normalizeKeywordsList } from "../../core/memory/index.js";
import { createFloorMemoryModalHelpers } from "./floor_picker.js";
import { createNoteItemModalOpener } from "./note_item.js";
import { createNoteToolsModalOpeners } from "./note_tools.js";
import { createVolumeModalOpener } from "./volume.js";

function createKeywordsField(hd, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const initList = normalizeKeywordsList(o.initialKeywords);
  const existingList = normalizeKeywordsList(o.existingKeywords).slice(0, 18);

  const wrap = hd.createElement("div");
  wrap.className = "yd-field";
  const lbl = hd.createElement("label");
  lbl.className = "yd-field-label";
  lbl.textContent = "关键词（可选）";
  const input = hd.createElement("input");
  input.type = "text";
  input.className = "yd-input";
  input.value = initList.join("、");
  input.placeholder = "用顿号或逗号分隔，如：陈掌柜、伏笔、约定";
  if (o.attrName && o.attrValue) {
    input.setAttribute(o.attrName, o.attrValue);
  }
  wrap.appendChild(lbl);
  wrap.appendChild(input);

  const suggestBtns = [];
  function syncActive() {
    const curSet = {};
    normalizeKeywordsList(input.value).forEach(function (k) { curSet[k] = true; });
    suggestBtns.forEach(function (entry) {
      entry.btn.classList.toggle("is-active", Boolean(curSet[entry.kw]));
    });
  }

  if (existingList.length > 0) {
    const sugRow = hd.createElement("div");
    sugRow.className = "yd-mem-kw-suggest";
    sugRow.setAttribute("data-yd-kw-suggest", "true");
    const sugLbl = hd.createElement("span");
    sugLbl.className = "yd-field-hint";
    sugLbl.textContent = "已有：";
    sugRow.appendChild(sugLbl);

    existingList.forEach(function (kw) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-mem-kw-pill";
      btn.textContent = kw;
      btn.addEventListener("click", function () {
        const cur = normalizeKeywordsList(input.value);
        const idx = cur.indexOf(kw);
        if (idx !== -1) cur.splice(idx, 1);
        else cur.push(kw);
        input.value = cur.join("、");
        syncActive();
      });
      suggestBtns.push({ kw: kw, btn: btn });
      sugRow.appendChild(btn);
    });
    input.addEventListener("input", syncActive);
    syncActive();
    wrap.appendChild(sugRow);
  }

  return {
    el: wrap,
    input: input,
    getKeywords: function () { return normalizeKeywordsList(input.value); },
    setKeywords: function (kws) {
      input.value = normalizeKeywordsList(kws).join("、");
      syncActive();
    },
  };
}

function createMemoryModals(ctx, helpers) {
  const { hd } = ctx;
  const { ICON_SPECS, createStrokeIcon, closeHelpPopover, showToast, createEditorField, createModalShell, copyTextToClipboard } = helpers;
  let activeMemoryModal = null;
  function trackModal(shell) { activeMemoryModal = shell; }
  function clearModal(shell) { if (activeMemoryModal === shell) activeMemoryModal = null; }
  function closeMemoryModal() { if (activeMemoryModal) activeMemoryModal.close(); }

  const floorHelpers = createFloorMemoryModalHelpers({
    hd, ctx, ICON_SPECS, createStrokeIcon, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField,
    setActiveModal: function (shell) { activeMemoryModal = shell; },
  });
  const openNoteItemModal = createNoteItemModalOpener({
    hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField, trackModal, clearModal,
  });
  const noteTools = createNoteToolsModalOpeners({
    hd, closeHelpPopover, closeMemoryModal, showToast, createModalShell, copyTextToClipboard, trackModal, clearModal,
  });
  const openVolumeModal = createVolumeModalOpener({
    hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField, copyTextToClipboard, trackModal, clearModal,
    createFloorPickerControl: floorHelpers.createFloorPickerControl,
  });
  return {
    getActiveModal: function () { return activeMemoryModal; },
    closeMemoryModal: closeMemoryModal,
    openMemoryModal: floorHelpers.openMemoryModal,
    openNoteItemModal: openNoteItemModal,
    openNotesPreviewModal: noteTools.openNotesPreviewModal,
    openNotesHistoryModal: noteTools.openNotesHistoryModal,
    openVolumeModal: openVolumeModal,
  };
}

export { createMemoryModals };
