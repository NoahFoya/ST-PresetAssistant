import { MAX_NOTES_HISTORY, NOTES_MODULE_ID } from "../../core/constants.js";
import { archiveManualNoteFloor, archiveManualNotesBatch, deleteNoteFloor, deleteNoteFloorsBatch, getActiveNoteFloors, getArchivedNoteFloors, renderNotesModuleBlock, restoreArchivedNoteFloor, restoreArchivedNotesBatch, restoreNotesToBeforeHistory, setManualNotesLockedBatch, toggleManualNoteLocked } from "../../core/memory/index.js";
import { readChatNotesStoreSafe } from "../../host/adapters.js";
import { resolveActiveCoreTask } from "../../core/prompts_tasks.js";

function createNotesViewRenderer(deps) {
  const {
    hd,
    ICON_SPECS,
    createSvgIcon,
    openConfirmModal,
    openNoteItemModal,
    mutateSessionNotes,
    formatHistoryTime,
    isPresetPromptEnabled,
    syncSectionVisibility,
    getSubView,
    observeChatId,
    setBannerWithLink,
    renderBatchBar,
    selection,
    createSelectCheckbox,
  } = deps;

  function renderNotesSection(view, preset) {
    const prompts = preset && preset.prompts;
    const toggleOn = isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false);
    const activeTask = resolveActiveCoreTask(prompts);
    const taskAllows = Boolean(!activeTask || !activeTask.spec || activeTask.spec.enableRenders);
    const enabled = toggleOn && taskAllows;
    const subView = getSubView();

    syncSectionVisibility(view, "notes", subView);
    if (!enabled) {
      setBannerWithLink(
        view.notesDisabledBanner,
        !toggleOn
          ? "当前已关闭「启用笔记」，发送时不会附带笔记，也不会自动记录更新。"
          : "当前处于非「续写故事」模式，发送时不会附带笔记，也不会自动记录更新。",
        !toggleOn
      );
      view.notesDisabledBanner.style.display = "";
    } else {
      view.notesDisabledBanner.style.display = "none";
    }

    Object.keys(view.notesSubBtns).forEach(function (k) {
      view.notesSubBtns[k].classList.toggle("is-active", subView === k);
    });

    const loaded = readChatNotesStoreSafe();
    observeChatId(loaded.chatId);
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);
    view.latestNotesStore = loaded.store;

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen);
    view.addNoteBtn.disabled = false;
    view.addNoteBtn.classList.toggle("is-disabled", !canAdd);
    view.addNoteBtn.setAttribute("aria-disabled", String(!canAdd));
    view.notesExtraBtn.style.display = "none";

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.notesStatsEl.textContent = "无法读取笔记";
      view.notesSelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.notesStatsEl.textContent = "未打开聊天会话";
      view.notesSelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.feed.innerHTML = "";
      const noChatEl = hd.createElement("div");
      noChatEl.className = "yd-mem-empty";
      noChatEl.setAttribute("data-yd-mem-no-chat", "true");
      noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理笔记。";
      view.feed.appendChild(noChatEl);
      return;
    }

    const store = loaded.store;
    view.feed.innerHTML = "";

    if (subView === "active") {
      const floors = getActiveNoteFloors(store);
      const lockedCount = floors.filter(function (f) { return f.locked; }).length;
      view.notesStatsEl.textContent = "共 " + floors.length + " 层" + (lockedCount > 0 ? (" · 已锁 " + lockedCount) : "");

      const selectableKeys = floors.map(function (f) { return String(f.id); });
      selection.pruneToKeys(selectableKeys);
      const selectMode = selectableKeys.length > 0 && selection.isActive();
      if (selectableKeys.length === 0) selection.exit();

      view.notesSelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
      view.notesSelectBtn.textContent = selectMode ? "完成" : "多选";
      view.notesSelectBtn.classList.toggle("is-active", selectMode);
      view.addNoteBtn.style.display = selectMode ? "none" : "";

      if (selectMode) {
        renderBatchBar(view.batchBar, selectableKeys, [
          {
            label: "锁定",
            key: "lock",
            onClick: function (keys) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return setManualNotesLockedBatch(curStore, keys, true);
              }, { expectedChatId: view.latestChatId, okToast: "已锁定所选楼层" });
            },
          },
          {
            label: "解锁",
            key: "unlock",
            onClick: function (keys) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return setManualNotesLockedBatch(curStore, keys, false);
              }, { expectedChatId: view.latestChatId, okToast: "已解锁所选楼层" });
            },
          },
          {
            label: "归档",
            key: "archive",
            onClick: function (keys) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return archiveManualNotesBatch(curStore, keys);
              }, { expectedChatId: view.latestChatId, okToast: "已归档 " + keys.length + " 层笔记" });
            },
          },
          {
            label: "删除",
            key: "delete",
            danger: true,
            onClick: function (keys) {
              const snapChatId = view.latestChatId;
              openConfirmModal({
                title: "批量删除笔记楼层",
                message: "确认永久删除选中的 " + keys.length + " 层笔记？删除后仍可在「记录」中恢复。",
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                isMemoryConfirm: true,
                onConfirm: function () {
                  selection.exit();
                  return mutateSessionNotes(function (curStore) {
                    return deleteNoteFloorsBatch(curStore, keys);
                  }, { expectedChatId: snapChatId, okToast: "已删除 " + keys.length + " 层笔记" });
                },
              });
            },
          },
        ]);
      } else {
        view.batchBar.style.display = "none";
      }

      if (!floors.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "当前暂无笔记楼层；点击上方「新增」，或开启「启用笔记」后由 AI 自动新建。";
        view.feed.appendChild(emptyEl);
        return;
      }

      floors.forEach(function (floor) {
        const keyStr = String(floor.id);
        const isSelected = selectMode && selection.has(keyStr);
        const card = hd.createElement("div");
        card.className = "yd-mem-card" + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
        card.setAttribute("data-yd-note-id", keyStr);

        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";

        if (selectMode) {
          metaLeft.appendChild(createSelectCheckbox(keyStr, isSelected));
          card.addEventListener("click", function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
            selection.toggle(keyStr);
          });
        }

        const idEl = hd.createElement("span");
        idEl.className = "yd-mem-floor-title";
        idEl.textContent = "#" + floor.id;
        metaLeft.appendChild(idEl);

        if (floor.locked) {
          const lkPill = hd.createElement("span");
          lkPill.className = "yd-mem-cat-pill";
          lkPill.textContent = "已锁定";
          metaLeft.appendChild(lkPill);
        }
        cardHead.appendChild(metaLeft);

        if (!selectMode) {
          const acts = hd.createElement("div");
          acts.className = "yd-mem-card-actions";

          const lockBtn = hd.createElement("button");
          lockBtn.type = "button";
          lockBtn.className = "yd-icon-action" + (floor.locked ? " is-locked" : "");
          lockBtn.title = floor.locked ? "取消锁定" : "锁定（防止 AI 修改或删除）";
          lockBtn.setAttribute("data-yd-note-lock", keyStr);
          lockBtn.appendChild(createSvgIcon("0 0 24 24", floor.locked ? ICON_SPECS.lock : ICON_SPECS.unlock, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          lockBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return toggleManualNoteLocked(curStore, floor.id);
            }, { expectedChatId: view.latestChatId, okToast: floor.locked ? "已取消锁定" : ("已锁定 #" + floor.id) });
          });

          const editBtn = hd.createElement("button");
          editBtn.type = "button";
          editBtn.className = "yd-icon-action";
          editBtn.title = "编辑";
          editBtn.setAttribute("data-yd-note-edit", keyStr);
          editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          editBtn.addEventListener("click", function () {
            openNoteItemModal({ mode: "edit", item: floor, chatId: view.latestChatId });
          });

          const delBtn = hd.createElement("button");
          delBtn.type = "button";
          delBtn.className = "yd-icon-action is-danger";
          delBtn.title = "删除";
          delBtn.setAttribute("data-yd-note-del", keyStr);
          delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          delBtn.addEventListener("click", function () {
            const snapChatId = view.latestChatId;
            openConfirmModal({
              title: "删除笔记楼层",
              message: "确认删除笔记 #" + floor.id + "？删除后仍可在「记录」中恢复。",
              confirmLabel: "确认删除",
              cancelLabel: "取消",
              danger: true,
              isMemoryConfirm: true,
              onConfirm: function () {
                return mutateSessionNotes(function (curStore) {
                  return deleteNoteFloor(curStore, floor.id);
                }, { expectedChatId: snapChatId, okToast: "已删除笔记 #" + floor.id });
              },
            });
          });

          acts.appendChild(lockBtn);
          acts.appendChild(editBtn);
          acts.appendChild(delBtn);
          cardHead.appendChild(acts);
        }

        card.appendChild(cardHead);

        const txtEl = hd.createElement("div");
        txtEl.className = "yd-mem-text";
        txtEl.textContent = floor.text;
        card.appendChild(txtEl);

        if (!selectMode) {
          const foot = hd.createElement("div");
          foot.className = "yd-mem-card-foot";
          const archBtn = hd.createElement("button");
          archBtn.type = "button";
          archBtn.className = "yd-mini-link";
          archBtn.textContent = "归档";
          archBtn.title = "移入已归档（对 AI 不可见，可随时恢复）";
          archBtn.setAttribute("data-yd-note-archive", keyStr);
          archBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return archiveManualNoteFloor(curStore, floor.id);
            }, { expectedChatId: view.latestChatId, okToast: "已归档 #" + floor.id + "（对 AI 不可见）" });
          });
          foot.appendChild(archBtn);
          card.appendChild(foot);
        }

        view.feed.appendChild(card);
      });
      return;
    }

    if (subView === "history") {
      selection.exit();
      view.notesSelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.addNoteBtn.style.display = "";

      const list = store.history.slice().reverse();
      view.notesStatsEl.textContent = "最近 " + list.length + " / " + MAX_NOTES_HISTORY + " 条";
      if (!list.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "暂无变更记录；每次 AI 更新、手动改动或恢复都会在此留存明细。";
        view.feed.appendChild(emptyEl);
        return;
      }
      list.forEach(function (h) {
        const card = hd.createElement("div");
        card.className = "yd-mem-card";
        card.setAttribute("data-yd-notes-history-seq", String(h.seq));

        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        const badge = hd.createElement("span");
        badge.className = "yd-mem-badge" + (h.source === "manual" ? " is-summary" : (h.source === "restore" ? " is-recap" : ""));
        badge.textContent = h.source === "manual" ? "手动" : (h.source === "restore" ? "恢复" : "AI 更新");
        const metaSpan = hd.createElement("span");
        metaSpan.className = "yd-mem-floor";
        const ts = formatHistoryTime(h.at);
        metaSpan.textContent = "#" + h.seq + (ts ? " · " + ts : "");
        metaLeft.appendChild(badge);
        metaLeft.appendChild(metaSpan);

        const revertBtn = hd.createElement("button");
        revertBtn.type = "button";
        revertBtn.className = "yd-mini-link";
        revertBtn.textContent = "恢复到此前状态";
        revertBtn.setAttribute("data-yd-notes-revert", String(h.seq));
        revertBtn.addEventListener("click", function () {
          mutateSessionNotes(function (curStore) {
            return restoreNotesToBeforeHistory(curStore, h.seq);
          }, { expectedChatId: view.latestChatId, okToast: "已恢复到变更 #" + h.seq + " 之前的状态" });
        });
        cardHead.appendChild(metaLeft);
        cardHead.appendChild(revertBtn);
        card.appendChild(cardHead);

        const opsWrap = hd.createElement("div");
        opsWrap.className = "yd-mem-note-list";
        (h.ops || []).forEach(function (op) {
          const opRow = hd.createElement("div");
          opRow.className = "yd-mem-op-row";
          const opTag = hd.createElement("span");
          opTag.className = "yd-mem-op-tag" + ((op.op === "archive" || op.op === "delete") ? " is-archive" : (op.op === "blocked" ? " is-blocked" : ""));
          const labelMap = { add: "新增", modify: "修改", delete: "删除", archive: "归档", blocked: "已拦截", restore: "恢复" };
          opTag.textContent = (labelMap[op.op] || op.op) + (op.floorId ? ("·#" + op.floorId) : "");
          const opBody = hd.createElement("div");
          opBody.className = "yd-mem-op-body";
          if (op.op === "modify") {
            opBody.textContent = op.before + " → " + op.after;
          } else if (op.op === "archive" || op.op === "delete") {
            opBody.textContent = op.before || "";
          } else if (op.op === "blocked") {
            opBody.textContent = "锁定保护：" + (op.text || "") + (op.attemptedOp === "delete" ? "（未执行删除）" : "（未执行修改）");
          } else {
            opBody.textContent = op.after || op.text || "";
          }
          opRow.appendChild(opTag);
          opRow.appendChild(opBody);
          opsWrap.appendChild(opRow);
        });
        card.appendChild(opsWrap);
        view.feed.appendChild(card);
      });
      return;
    }

    if (subView === "archived") {
      const list = getArchivedNoteFloors(store);
      view.notesStatsEl.textContent = "共 " + list.length + " 层";
      const selectableKeys = list.map(function (f) { return String(f.id); });
      selection.pruneToKeys(selectableKeys);
      const selectMode = selectableKeys.length > 0 && selection.isActive();
      if (selectableKeys.length === 0) selection.exit();

      view.notesSelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
      view.notesSelectBtn.textContent = selectMode ? "完成" : "多选";
      view.notesSelectBtn.classList.toggle("is-active", selectMode);
      view.addNoteBtn.style.display = selectMode ? "none" : "";

      if (selectMode) {
        renderBatchBar(view.batchBar, selectableKeys, [
          {
            label: "恢复",
            key: "restore",
            onClick: function (keys) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return restoreArchivedNotesBatch(curStore, keys);
              }, { expectedChatId: view.latestChatId, okToast: "已恢复 " + keys.length + " 层笔记" });
            },
          },
          {
            label: "删除",
            key: "delete",
            danger: true,
            onClick: function (keys) {
              const snapChatId = view.latestChatId;
              openConfirmModal({
                title: "批量删除归档笔记",
                message: "确认永久删除选中的 " + keys.length + " 层已归档笔记？此操作不可撤销。",
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                isMemoryConfirm: true,
                onConfirm: function () {
                  selection.exit();
                  return mutateSessionNotes(function (curStore) {
                    return deleteNoteFloorsBatch(curStore, keys);
                  }, { expectedChatId: snapChatId, okToast: "已删除 " + keys.length + " 层归档笔记" });
                },
              });
            },
          },
        ]);
      } else {
        view.batchBar.style.display = "none";
      }

      if (!list.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "暂无已归档楼层。手动归档或被 AI 删除的楼层都会暂存在这里（对 AI 不可见）。";
        view.feed.appendChild(emptyEl);
        return;
      }

      list.forEach(function (floor) {
        const keyStr = String(floor.id);
        const isSelected = selectMode && selection.has(keyStr);
        const card = hd.createElement("div");
        card.className = "yd-mem-card is-archived" + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
        card.setAttribute("data-yd-archived-id", keyStr);

        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        if (selectMode) {
          metaLeft.appendChild(createSelectCheckbox(keyStr, isSelected));
          card.addEventListener("click", function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
            selection.toggle(keyStr);
          });
        }
        const idEl = hd.createElement("span");
        idEl.className = "yd-mem-floor-title";
        idEl.textContent = "#" + floor.id;
        const srcPill = hd.createElement("span");
        srcPill.className = "yd-mem-arch-pill";
        srcPill.textContent = floor.archivedBy === "ai" ? "AI 已删" : "手动归档";
        metaLeft.appendChild(idEl);
        metaLeft.appendChild(srcPill);
        cardHead.appendChild(metaLeft);

        if (!selectMode) {
          const acts = hd.createElement("div");
          acts.className = "yd-mem-card-actions";
          const delBtn = hd.createElement("button");
          delBtn.type = "button";
          delBtn.className = "yd-icon-action is-danger";
          delBtn.title = "永久删除";
          delBtn.setAttribute("data-yd-archived-del", keyStr);
          delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          delBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return deleteNoteFloor(curStore, floor.id);
            }, { expectedChatId: view.latestChatId, okToast: "已删除归档楼层 #" + floor.id });
          });
          acts.appendChild(delBtn);
          cardHead.appendChild(acts);
        }
        card.appendChild(cardHead);

        const txtEl = hd.createElement("div");
        txtEl.className = "yd-mem-text";
        txtEl.textContent = floor.text;
        card.appendChild(txtEl);

        if (!selectMode) {
          const foot = hd.createElement("div");
          foot.className = "yd-mem-card-foot";
          const restoreBtn = hd.createElement("button");
          restoreBtn.type = "button";
          restoreBtn.className = "yd-mini-link";
          restoreBtn.textContent = "恢复";
          restoreBtn.setAttribute("data-yd-archived-restore", keyStr);
          restoreBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return restoreArchivedNoteFloor(curStore, floor.id);
            }, { expectedChatId: view.latestChatId, okToast: "已恢复 #" + floor.id + " 到当前笔记" });
          });
          foot.appendChild(restoreBtn);
          card.appendChild(foot);
        }
        view.feed.appendChild(card);
      });
      return;
    }

    // preview
    selection.exit();
    view.notesSelectBtn.style.display = "none";
    view.batchBar.style.display = "none";
    view.addNoteBtn.style.display = "";

    const previewText = renderNotesModuleBlock(store).text;
    view.notesStatsEl.textContent = "发送预览 · " + previewText.length + " 字";
    view.notesExtraBtn.textContent = "复制";
    view.notesExtraBtn.style.display = "";
    const pre = hd.createElement("pre");
    pre.className = "yd-mem-preview-pre";
    pre.setAttribute("data-yd-notes-preview", "true");
    pre.textContent = previewText;
    view.feed.appendChild(pre);
  }

  return renderNotesSection;
}
export { createNotesViewRenderer };
