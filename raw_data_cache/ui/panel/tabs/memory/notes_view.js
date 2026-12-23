import { MAX_NOTES_HISTORY, NOTES_MODULE_ID } from "../../core/constants.js";
import { archiveManualNote, archiveManualNotesBatch, deleteArchivedNote, deleteArchivedNotesBatch, renderNotesModuleBlock, restoreArchivedNote, restoreArchivedNotesBatch, restoreNotesToBeforeHistory, setManualNotesLockedBatch, toggleManualNoteLocked } from "../../core/memory/index.js";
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
    const totalActive = store.active.pending.length + store.active.direction.length;
    view.feed.innerHTML = "";

    if (subView === "active") {
      view.notesStatsEl.textContent = "待承接 " + store.active.pending.length + " · 方向 " + store.active.direction.length;
      const selectableIds = store.active.pending.concat(store.active.direction).map(function (it) { return it.id; });
      selection.pruneToKeys(selectableIds);
      const selectMode = selectableIds.length > 0 && selection.isActive();
      if (selectableIds.length === 0) selection.exit();

      view.notesSelectBtn.style.display = selectableIds.length > 0 ? "" : "none";
      view.notesSelectBtn.textContent = selectMode ? "完成" : "多选";
      view.notesSelectBtn.classList.toggle("is-active", selectMode);
      view.addNoteBtn.style.display = selectMode ? "none" : "";

      if (selectMode) {
        renderBatchBar(view.batchBar, selectableIds, [
          {
            label: "锁定",
            key: "lock",
            onClick: function (ids) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return setManualNotesLockedBatch(curStore, ids, true);
              }, { expectedChatId: view.latestChatId, okToast: "已锁定所选条目" });
            },
          },
          {
            label: "解锁",
            key: "unlock",
            onClick: function (ids) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return setManualNotesLockedBatch(curStore, ids, false);
              }, { expectedChatId: view.latestChatId, okToast: "已解锁所选条目" });
            },
          },
          {
            label: "归档",
            key: "archive",
            onClick: function (ids) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return archiveManualNotesBatch(curStore, ids, "批量归档");
              }, { expectedChatId: view.latestChatId, okToast: "已归档 " + ids.length + " 条笔记" });
            },
          },
        ]);
      } else {
        view.batchBar.style.display = "none";
      }

      if (totalActive === 0) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "当前暂无笔记条目；点击上方「新增」，或开启「启用笔记」后在对话中自动记录。";
        view.feed.appendChild(emptyEl);
        return;
      }

      let idxCursor = 0;
      [
        { key: "pending", title: "待承接事项", items: store.active.pending },
        { key: "direction", title: "创作方向", items: store.active.direction },
      ].forEach(function (sec) {
        if (!sec.items.length) return;
        const secHead = hd.createElement("div");
        secHead.className = "yd-mem-group-head";
        secHead.textContent = sec.title;
        if (store.active.pending.length > 0 && store.active.direction.length > 0) {
          const cntSpan = hd.createElement("span");
          cntSpan.textContent = sec.items.length + " 条";
          secHead.appendChild(cntSpan);
        }
        view.feed.appendChild(secHead);

        sec.items.forEach(function (it) {
          const displayIdx = idxCursor++;
          const isSelected = selectMode && selection.has(it.id);
          const card = hd.createElement("div");
          card.className = "yd-mem-card" + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
          card.setAttribute("data-yd-note-id", it.id);
          card.setAttribute("data-yd-note-list", sec.key);

          const cardHead = hd.createElement("div");
          cardHead.className = "yd-mem-card-head";
          const metaLeft = hd.createElement("div");
          metaLeft.className = "yd-mem-card-meta";

          if (selectMode) {
            metaLeft.appendChild(createSelectCheckbox(it.id, isSelected));
            card.addEventListener("click", function (ev) {
              if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
              selection.toggle(it.id);
            });
          }

          const idxPill = hd.createElement("span");
          idxPill.className = "yd-mem-idx-pill";
          idxPill.textContent = "[" + displayIdx + "]";
          metaLeft.appendChild(idxPill);
          if (it.locked) {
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
            lockBtn.className = "yd-icon-action" + (it.locked ? " is-locked" : "");
            lockBtn.title = it.locked ? "取消锁定（模型不可见）" : "锁定（防止自动修改或归档）";
            lockBtn.setAttribute("data-yd-note-lock", it.id);
            lockBtn.appendChild(createSvgIcon("0 0 24 24", it.locked ? ICON_SPECS.lock : ICON_SPECS.unlock, {
              fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
            }));
            lockBtn.addEventListener("click", function () {
              mutateSessionNotes(function (curStore) {
                return toggleManualNoteLocked(curStore, it.id);
              }, { expectedChatId: view.latestChatId, okToast: it.locked ? "已取消锁定" : "已锁定该条目" });
            });

            const editBtn = hd.createElement("button");
            editBtn.type = "button";
            editBtn.className = "yd-icon-action";
            editBtn.title = "编辑";
            editBtn.setAttribute("data-yd-note-edit", it.id);
            editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
              fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
            }));
            editBtn.addEventListener("click", function () {
              openNoteItemModal({ mode: "edit", listKey: sec.key, item: it, chatId: view.latestChatId });
            });

            acts.appendChild(lockBtn);
            acts.appendChild(editBtn);
            cardHead.appendChild(acts);
          }

          card.appendChild(cardHead);

          const txtEl = hd.createElement("div");
          txtEl.className = "yd-mem-text";
          txtEl.textContent = it.text;
          card.appendChild(txtEl);

          if (!selectMode) {
            const foot = hd.createElement("div");
            foot.className = "yd-mem-card-foot";
            const archBtn = hd.createElement("button");
            archBtn.type = "button";
            archBtn.className = "yd-mini-link";
            archBtn.textContent = "归档";
            archBtn.title = "移入已归档（后续不再发给模型）";
            archBtn.setAttribute("data-yd-note-archive", it.id);
            archBtn.addEventListener("click", function () {
              mutateSessionNotes(function (curStore) {
                return archiveManualNote(curStore, it.id, "手动归档");
              }, { expectedChatId: view.latestChatId, okToast: "已归档，后续不再发给模型" });
            });
            foot.appendChild(archBtn);
            card.appendChild(foot);
          }

          view.feed.appendChild(card);
        });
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
          opTag.className = "yd-mem-op-tag" + (op.op === "archive" ? " is-archive" : (op.op === "blocked" ? " is-blocked" : ""));
          const labelMap = { add: "新增", modify: "修改", archive: "归档", blocked: "已拦截", restore: "恢复" };
          const listLabel = op.list === "direction" ? "创作方向" : (op.list === "pending" ? "待承接事项" : "");
          opTag.textContent = (labelMap[op.op] || op.op) + (listLabel ? "·" + listLabel : "");
          const opBody = hd.createElement("div");
          opBody.className = "yd-mem-op-body";
          if (op.op === "modify") {
            opBody.textContent = op.before + " → " + op.after;
          } else if (op.op === "archive") {
            opBody.textContent = op.before + (op.reason ? "（依据：" + op.reason + "）" : "");
          } else if (op.op === "blocked") {
            opBody.textContent = "锁定保护：" + (op.text || "") + (op.attemptedOp === "archive" ? "（未执行归档）" : "（未执行修改）");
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
      const list = store.archived;
      view.notesStatsEl.textContent = "共 " + list.length + " 条";
      const selectableIds = list.map(function (it) { return it.id; });
      selection.pruneToKeys(selectableIds);
      const selectMode = selectableIds.length > 0 && selection.isActive();
      if (selectableIds.length === 0) selection.exit();

      view.notesSelectBtn.style.display = selectableIds.length > 0 ? "" : "none";
      view.notesSelectBtn.textContent = selectMode ? "完成" : "多选";
      view.notesSelectBtn.classList.toggle("is-active", selectMode);
      view.addNoteBtn.style.display = selectMode ? "none" : "";

      if (selectMode) {
        renderBatchBar(view.batchBar, selectableIds, [
          {
            label: "恢复",
            key: "restore",
            onClick: function (ids) {
              selection.exit();
              mutateSessionNotes(function (curStore) {
                return restoreArchivedNotesBatch(curStore, ids);
              }, { expectedChatId: view.latestChatId, okToast: "已恢复 " + ids.length + " 条笔记" });
            },
          },
          {
            label: "删除",
            key: "delete",
            danger: true,
            onClick: function (ids) {
              const snapChatId = view.latestChatId;
              openConfirmModal({
                title: "批量删除归档笔记",
                message: "确认永久删除选中的 " + ids.length + " 条已归档笔记？此操作不可撤销。",
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                isMemoryConfirm: true,
                onConfirm: function () {
                  selection.exit();
                  return mutateSessionNotes(function (curStore) {
                    const out = deleteArchivedNotesBatch(curStore, ids);
                    return { store: out.store, ok: out.count > 0 };
                  }, { expectedChatId: snapChatId, okToast: "已删除 " + ids.length + " 条归档笔记" });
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
        emptyEl.textContent = "暂无已归档条目。归档后的内容不会再发给模型，但可在此恢复或删除。";
        view.feed.appendChild(emptyEl);
        return;
      }

      list.forEach(function (it) {
        const isSelected = selectMode && selection.has(it.id);
        const card = hd.createElement("div");
        card.className = "yd-mem-card is-archived" + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
        card.setAttribute("data-yd-archived-id", it.id);

        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        if (selectMode) {
          metaLeft.appendChild(createSelectCheckbox(it.id, isSelected));
          card.addEventListener("click", function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
            selection.toggle(it.id);
          });
        }
        const listPill = hd.createElement("span");
        listPill.className = "yd-mem-arch-pill";
        listPill.textContent = it.list === "direction" ? "创作方向" : "待承接事项";
        metaLeft.appendChild(listPill);
        cardHead.appendChild(metaLeft);

        if (!selectMode) {
          const acts = hd.createElement("div");
          acts.className = "yd-mem-card-actions";
          const delBtn = hd.createElement("button");
          delBtn.type = "button";
          delBtn.className = "yd-icon-action is-danger";
          delBtn.title = "永久删除";
          delBtn.setAttribute("data-yd-archived-del", it.id);
          delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          delBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return { store: deleteArchivedNote(curStore, it.id), ok: true };
            }, { expectedChatId: view.latestChatId, okToast: "已删除归档条目" });
          });
          acts.appendChild(delBtn);
          cardHead.appendChild(acts);
        }
        card.appendChild(cardHead);

        const txtEl = hd.createElement("div");
        txtEl.className = "yd-mem-text";
        txtEl.textContent = it.text;
        card.appendChild(txtEl);
        if (it.reason) {
          const rEl = hd.createElement("div");
          rEl.className = "yd-mem-floor";
          rEl.textContent = "依据：" + it.reason;
          card.appendChild(rEl);
        }

        if (!selectMode) {
          const foot = hd.createElement("div");
          foot.className = "yd-mem-card-foot";
          const restoreBtn = hd.createElement("button");
          restoreBtn.type = "button";
          restoreBtn.className = "yd-mini-link";
          restoreBtn.textContent = "恢复";
          restoreBtn.setAttribute("data-yd-archived-restore", it.id);
          restoreBtn.addEventListener("click", function () {
            mutateSessionNotes(function (curStore) {
              return restoreArchivedNote(curStore, it.id);
            }, { expectedChatId: view.latestChatId, okToast: "已恢复到当前笔记" });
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

    const previewText = renderNotesModuleBlock(store.active).text;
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
