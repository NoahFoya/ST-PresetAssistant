import { createFloorMemoryModalHelpers } from "./floor_picker.js";
import { createNoteItemModalOpener } from "./note_item.js";
import { createVolumeModalOpener } from "./volume.js";

function createMemoryModals(ctx, helpers) {
  const { hd } = ctx;
  const { ICON_SPECS, createStrokeIcon, closeHelpPopover, showToast, createEditorField, createModalShell } = helpers;
  let activeMemoryModal = null;
  function trackModal(shell) { activeMemoryModal = shell; }
  function clearModal(shell) { if (activeMemoryModal === shell) activeMemoryModal = null; }
  function closeMemoryModal() { if (activeMemoryModal) activeMemoryModal.close(); }

  const floorHelpers = createFloorMemoryModalHelpers({
    hd, ctx, ICON_SPECS, createStrokeIcon, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell,
    setActiveModal: function (shell) { activeMemoryModal = shell; },
  });
  const openNoteItemModal = createNoteItemModalOpener({
    hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, trackModal, clearModal,
  });
  const openVolumeModal = createVolumeModalOpener({
    hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, trackModal, clearModal,
  });
  return {
    getActiveModal: function () { return activeMemoryModal; },
    closeMemoryModal: closeMemoryModal,
    openMemoryModal: floorHelpers.openMemoryModal,
    openNoteItemModal: openNoteItemModal,
    openVolumeModal: openVolumeModal,
  };
}

export { createMemoryModals };
