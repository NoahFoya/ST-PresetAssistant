import { MAX_NOTES_HISTORY } from "../../core/constants.js";
import { renderNotesModuleBlock } from "../../core/memory/index.js";

function createNoteToolsModalOpeners(deps) {
  const {
    hd,
    closeHelpPopover,
    closeMemoryModal,
    showToast,
    createModalShell,
    copyTextToClipboard,
    trackModal,
    clearModal,
  } = deps;

  function openNotesPreviewModal(opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    closeHelpPopover();
    closeMemoryModal();
    let shell = null;
    shell = createModalShell({
      title: "笔记发送预览",
      modalKey: "notes-preview",
      onClose: function () {
        clearModal(shell);
      },
    });

    const previewText = renderNotesModuleBlock(o.store).text;
    const meta = hd.createElement("div");
    meta.className = "yd-field-hint";
    meta.textContent = "实际发送内容 · " + previewText.length + " 字";
    const pre = hd.createElement("pre");
    pre.className = "yd-mem-preview-pre";
    pre.setAttribute("data-yd-notes-preview", "true");
    pre.textContent = previewText;
    shell.body.appendChild(meta);
    shell.body.appendChild(pre);

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const copyBtn = hd.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "yd-btn-sm";
    copyBtn.setAttribute("data-yd-action", "notes-preview-copy");
    copyBtn.textContent = "复制";
    copyBtn.addEventListener("click", async function () {
      const ok = await copyTextToClipboard(previewText);
      showToast(ok ? "已复制实际发送内容" : "复制失败", !ok);
    });
    const closeBtn = hd.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "yd-btn-primary";
    closeBtn.setAttribute("data-yd-action", "notes-preview-close");
    closeBtn.textContent = "关闭";
    closeBtn.addEventListener("click", shell.close);
    rightBtns.appendChild(copyBtn);
    rightBtns.appendChild(closeBtn);
    shell.foot.appendChild(rightBtns);

    trackModal(shell);
    shell.focusEl(closeBtn);
    return shell;
  }

  function openNotesHistoryModal(opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    closeHelpPopover();
    closeMemoryModal();
    let closed = false;
    let busy = false;
    let shell = null;
    shell = createModalShell({
      title: "笔记变更记录",
      modalKey: "notes-history",
      onClose: function () {
        closed = true;
        clearModal(shell);
      },
    });

    const meta = hd.createElement("div");
    meta.className = "yd-field-hint";
    const listWrap = hd.createElement("div");
    listWrap.className = "yd-mem-feed";
    shell.body.appendChild(meta);
    shell.body.appendChild(listWrap);

    function renderHistoryBody() {
      if (closed) return;
      const store = typeof o.getStore === "function" ? o.getStore() : null;
      const history = (store && Array.isArray(store.history)) ? store.history : [];
      const list = history.slice().reverse();
      meta.textContent = "最近 " + list.length + " / " + MAX_NOTES_HISTORY + " 条";
      listWrap.innerHTML = "";

      if (!list.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = "暂无变更记录；每次 AI 更新、手动改动或恢复都会在此留存明细。";
        listWrap.appendChild(emptyEl);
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
        const ts = typeof o.formatHistoryTime === "function" ? o.formatHistoryTime(h.at) : "";
        metaSpan.textContent = "#" + h.seq + (ts ? " · " + ts : "");
        metaLeft.appendChild(badge);
        metaLeft.appendChild(metaSpan);

        const revertBtn = hd.createElement("button");
        revertBtn.type = "button";
        revertBtn.className = "yd-mini-link";
        revertBtn.textContent = "回到此步前";
        revertBtn.setAttribute("data-yd-notes-revert", String(h.seq));
        revertBtn.disabled = busy;
        revertBtn.addEventListener("click", async function () {
          if (busy || closed || typeof o.onRevert !== "function") return;
          busy = true;
          const allBtns = listWrap.querySelectorAll("[data-yd-notes-revert]");
          for (let i = 0; i < allBtns.length; i++) allBtns[i].disabled = true;
          try {
            await o.onRevert(h.seq);
          } finally {
            busy = false;
            if (!closed) renderHistoryBody();
          }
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
            const kwDiff = Array.isArray(op.afterKeywords)
              ? ("关键词：" + ((op.beforeKeywords && op.beforeKeywords.length) ? op.beforeKeywords.join("、") : "（无）")
                + " → " + (op.afterKeywords.length ? op.afterKeywords.join("、") : "（无）") + "\n")
              : "";
            opBody.textContent = kwDiff + op.before + " → " + op.after;
          } else if (op.op === "archive" || op.op === "delete") {
            opBody.textContent = op.before || "";
          } else if (op.op === "blocked") {
            opBody.textContent = "锁定保护：" + (op.text || "") + (op.attemptedOp === "delete" ? "（未执行删除）" : "（未执行修改）");
          } else {
            const addKw = (Array.isArray(op.afterKeywords) && op.afterKeywords.length)
              ? ("关键词：" + op.afterKeywords.join("、") + "\n")
              : "";
            opBody.textContent = addKw + (op.after || op.text || "");
          }
          opRow.appendChild(opTag);
          opRow.appendChild(opBody);
          opsWrap.appendChild(opRow);
        });
        card.appendChild(opsWrap);
        listWrap.appendChild(card);
      });
    }

    renderHistoryBody();

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const closeBtn = hd.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "yd-btn-primary";
    closeBtn.setAttribute("data-yd-action", "notes-history-close");
    closeBtn.textContent = "关闭";
    closeBtn.addEventListener("click", shell.close);
    rightBtns.appendChild(closeBtn);
    shell.foot.appendChild(rightBtns);

    trackModal(shell);
    shell.focusEl(closeBtn);
    return shell;
  }

  return {
    openNotesPreviewModal: openNotesPreviewModal,
    openNotesHistoryModal: openNotesHistoryModal,
  };
}

export { createNoteToolsModalOpeners };
