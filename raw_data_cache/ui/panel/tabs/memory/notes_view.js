import { MAX_NOTES_HISTORY, NOTES_MODULE_ID } from "../../core/constants.js";
import { archiveManualNote, clearArchivedNotes, createEmptyNotesStore, deleteArchivedNote, renderNotesModuleBlock, restoreArchivedNote, restoreNotesToBeforeHistory, toggleManualNoteLocked } from "../../core/memory/index.js";
import { readChatNotesStoreSafe } from "../../host/adapters.js";
import { resolveActiveCoreTask } from "../../core/prompts_tasks.js";

function createNotesViewRenderer(deps) {
  const { hd, ICON_SPECS, createSvgIcon, showToast, openConfirmModal, openNoteItemModal, mutateSessionNotes, formatHistoryTime, isPresetPromptEnabled, syncSectionVisibility, getSubView, setSubView, observeChatId, renderMemoryTab, resolveCurrentPresetSafe } = deps;
  function renderNotesSection(view, preset) {
    const prompts = preset && preset.prompts;
    const toggleOn = isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false);
    const activeTask = resolveActiveCoreTask(prompts);
    const taskAllows = Boolean(!activeTask || !activeTask.spec || activeTask.spec.enableRenders);
    const enabled = toggleOn && taskAllows;
    syncSectionVisibility(view, "notes");
    view.catDescEl.textContent = "独立保存在当前会话变量中，开启后仅在「续写故事」时附带发送。";
    view.notesDisabledBanner.textContent = !toggleOn
      ? "当前已关闭「启用笔记」，发送时不会附带创作便笺，也不接收 <update_notes> 更新。"
      : "当前处于非「续写故事」模式，发送时不会附带创作便笺，也不接收 <update_notes> 更新。";
    view.notesDisabledBanner.style.display = enabled ? "none" : "";

    Object.keys(view.notesSubBtns).forEach(function (k) {
      view.notesSubBtns[k].classList.toggle("is-active", getSubView() === k);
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
      if (view.headCountEl) view.headCountEl.textContent = "";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.notesStatsEl.textContent = "未打开聊天会话";
      if (view.headCountEl) view.headCountEl.textContent = "0 条";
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

    if (getSubView() === "active") {
      view.notesStatsEl.textContent = "待承接 " + store.active.pending.length + " · 方向 " + store.active.direction.length;
      if (view.headCountEl) view.headCountEl.textContent = totalActive + " 条";
      if (totalActive === 0) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "当前暂无笔记条目；点击右上角「+ 新增」，或在对话中由模型按规则输出 <update_notes> 自动记录。";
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
        const cntSpan = hd.createElement("span");
        cntSpan.textContent = sec.items.length + " 条";
        secHead.appendChild(cntSpan);
        view.feed.appendChild(secHead);

        sec.items.forEach(function (it) {
          const displayIdx = idxCursor++;
          const row = hd.createElement("div");
          row.className = "yd-mem-note-row";
          row.setAttribute("data-yd-note-id", it.id);
          row.setAttribute("data-yd-note-list", sec.key);

          const noteBody = hd.createElement("div");
          noteBody.className = "yd-mem-note-body";
          const tagsRow = hd.createElement("div");
          tagsRow.className = "yd-mem-note-tags";
          const idxPill = hd.createElement("span");
          idxPill.className = "yd-mem-idx-pill";
          idxPill.textContent = "[" + displayIdx + "]";
          tagsRow.appendChild(idxPill);
          if (it.locked) {
            const lkPill = hd.createElement("span");
            lkPill.className = "yd-mem-cat-pill";
            lkPill.textContent = "已锁定";
            tagsRow.appendChild(lkPill);
          }
          const txtEl = hd.createElement("div");
          txtEl.className = "yd-mem-note-text";
          txtEl.textContent = it.text;
          noteBody.appendChild(tagsRow);
          noteBody.appendChild(txtEl);

          const acts = hd.createElement("div");
          acts.className = "yd-mem-note-actions";

          const lockBtn = hd.createElement("button");
          lockBtn.type = "button";
          lockBtn.className = "yd-icon-action" + (it.locked ? " is-locked" : "");
          lockBtn.title = it.locked ? "取消锁定（模型不可见）" : "锁定（模型不可见，防止自动修改或归档）";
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
          editBtn.title = "编辑该条目";
          editBtn.setAttribute("data-yd-note-edit", it.id);
          editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
            fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          editBtn.addEventListener("click", function () {
            openNoteItemModal({ mode: "edit", listKey: sec.key, item: it, chatId: view.latestChatId });
          });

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

          acts.appendChild(lockBtn);
          acts.appendChild(editBtn);
          acts.appendChild(archBtn);
          row.appendChild(noteBody);
          row.appendChild(acts);
          view.feed.appendChild(row);
        });
      });
      return;
    }

    if (getSubView() === "history") {
      const list = store.history.slice().reverse();
      view.notesStatsEl.textContent = "最近 " + list.length + " / " + MAX_NOTES_HISTORY + " 条变更";
      if (view.headCountEl) view.headCountEl.textContent = list.length + " 条记录";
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

    if (getSubView() === "archived") {
      const list = store.archived;
      view.notesStatsEl.textContent = "共 " + list.length + " 条已归档（不发给模型）";
      if (view.headCountEl) view.headCountEl.textContent = list.length + " 条归档";
      if (list.length > 0) {
        view.notesExtraBtn.textContent = "清空归档";
        view.notesExtraBtn.style.display = "";
      }
      if (!list.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "暂无已归档条目。归档后的内容不会再发给模型，但可在此恢复。";
        view.feed.appendChild(emptyEl);
        return;
      }
      list.forEach(function (it) {
        const row = hd.createElement("div");
        row.className = "yd-mem-note-row is-archived";
        row.setAttribute("data-yd-archived-id", it.id);

        const noteBody = hd.createElement("div");
        noteBody.className = "yd-mem-note-body";
        const tagsRow = hd.createElement("div");
        tagsRow.className = "yd-mem-note-tags";
        const listPill = hd.createElement("span");
        listPill.className = "yd-mem-arch-pill";
        listPill.textContent = it.list === "direction" ? "创作方向" : "待承接事项";
        tagsRow.appendChild(listPill);
        const txtEl = hd.createElement("div");
        txtEl.className = "yd-mem-note-text";
        txtEl.textContent = it.text;
        noteBody.appendChild(tagsRow);
        noteBody.appendChild(txtEl);
        if (it.reason) {
          const rEl = hd.createElement("div");
          rEl.className = "yd-mem-floor";
          rEl.textContent = "依据：" + it.reason;
          noteBody.appendChild(rEl);
        }

        const acts = hd.createElement("div");
        acts.className = "yd-mem-note-actions";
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
        acts.appendChild(restoreBtn);
        acts.appendChild(delBtn);
        row.appendChild(noteBody);
        row.appendChild(acts);
        view.feed.appendChild(row);
      });
      return;
    }

    const previewText = renderNotesModuleBlock(store.active).text;
    view.notesStatsEl.textContent = "实际发送预览 · " + previewText.length + " 字符";
    if (view.headCountEl) view.headCountEl.textContent = previewText.length + " 字";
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
