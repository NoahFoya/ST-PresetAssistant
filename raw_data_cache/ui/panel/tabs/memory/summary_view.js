import { buildMemoryTimeline, deleteMemoryBlockInText, getMessageVolumeCoverId, getMsgFloorId, isMessageHiddenFlag, isVolumeMessage } from "../../core/memory/index.js";

function createSummaryViewRenderer(deps) {
  const {
    hd,
    ICON_SPECS,
    createSvgIcon,
    openConfirmModal,
    openMemoryModal,
    loadAllChatMessagesSafe,
    applyChatMemoryUpdate,
    batchDeleteSummaryBlocks,
    syncSectionVisibility,
    observeChatId,
    renderBatchBar,
    selection,
    createSelectCheckbox,
  } = deps;

  function renderSummarySection(view, summaryDepth) {
    syncSectionVisibility(view, "summary");

    const loaded = loadAllChatMessagesSafe(false);
    observeChatId(loaded.chatId);
    view.latestMessages = loaded.messages || [];
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen && view.latestMessages.length > 0);
    view.addMemBtn.disabled = false;
    view.addMemBtn.classList.toggle("is-disabled", !canAdd);
    view.addMemBtn.setAttribute("aria-disabled", String(!canAdd));

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.summaryStatsEl.textContent = "无法读取聊天楼层";
      view.summarySelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.summaryStatsEl.textContent = "未打开聊天会话";
      view.summarySelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.feed.innerHTML = "";
      const noChatEl = hd.createElement("div");
      noChatEl.className = "yd-mem-empty";
      noChatEl.setAttribute("data-yd-mem-no-chat", "true");
      noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理摘要。";
      view.feed.appendChild(noChatEl);
      return;
    }

    // 与 SillyTavern 原生 depth 一致：仅未隐藏消息参与 depth 计数；展示时进一步排除已归卷楼层与独立总结楼层。
    const usableMessages = view.latestMessages.filter(function (m) {
      return m && typeof m === "object" && !isMessageHiddenFlag(m);
    });
    const timeline = buildMemoryTimeline(usableMessages, summaryDepth);
    const visibleCards = [];
    timeline.forEach(function (floor) {
      const origMsg = usableMessages.find(function (m, idx) { return getMsgFloorId(m, idx) === floor.messageId; });
      if (origMsg && (isVolumeMessage(origMsg) || getMessageVolumeCoverId(origMsg))) return;
      floor.blocks.forEach(function (blk) {
        if (blk.kind !== "summary") return;
        visibleCards.push({
          key: blk.kind + ":" + floor.messageId + ":" + blk.blockIndex,
          floor: floor,
          blk: blk,
        });
      });
    });

    view.summaryStatsEl.textContent = "未归卷 " + visibleCards.length + " 条 · 分层 " + (summaryDepth > 0 ? (summaryDepth + " 层") : "关闭");

    const selectableKeys = visibleCards.map(function (c) { return c.key; });
    selection.pruneToKeys(selectableKeys);
    const selectMode = selectableKeys.length > 0 && selection.isActive();
    if (selectableKeys.length === 0) selection.exit();

    view.summarySelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
    view.summarySelectBtn.textContent = selectMode ? "完成" : "多选";
    view.summarySelectBtn.classList.toggle("is-active", selectMode);
    view.addMemBtn.style.display = selectMode ? "none" : "";

    if (selectMode) {
      const byKey = {};
      visibleCards.forEach(function (c) { byKey[c.key] = c; });
      renderBatchBar(view.batchBar, selectableKeys, [
        {
          label: "删除",
          key: "delete",
          danger: true,
          onClick: function (keys) {
            const targets = keys.map(function (k) { return byKey[k]; }).filter(Boolean).map(function (c) {
              return { messageId: c.floor.messageId, kind: c.blk.kind, blockIndex: c.blk.blockIndex };
            });
            if (!targets.length) return;
            const snapChatId = view.latestChatId;
            openConfirmModal({
              title: "批量删除摘要",
              message: "确认删除选中的 " + targets.length + " 条摘要？对应楼层的正文叙述将保留。",
              confirmLabel: "确认删除",
              cancelLabel: "取消",
              danger: true,
              isMemoryConfirm: true,
              onConfirm: function () {
                selection.exit();
                return batchDeleteSummaryBlocks(targets, snapChatId);
              },
            });
          },
        },
      ]);
    } else {
      view.batchBar.style.display = "none";
    }

    view.feed.innerHTML = "";
    if (!visibleCards.length) {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-mem-empty";
      emptyEl.textContent = view.latestMessages.length === 0
        ? "当前会话暂无消息，发送或生成对话后可在此查看和编辑摘要。"
        : "当前没有未归卷的摘要；开启「启用摘要」后会在回复末尾生成，也可点击上方「新增」手动添加。";
      view.feed.appendChild(emptyEl);
      return;
    }

    let dividerInserted = false;
    visibleCards.forEach(function (entry) {
      const floor = entry.floor;
      const blk = entry.blk;
      if (summaryDepth > 0 && !dividerInserted && floor.depth >= summaryDepth) {
        dividerInserted = true;
        const divEl = hd.createElement("div");
        divEl.className = "yd-mem-divider";
        divEl.setAttribute("data-yd-mem-divider", "true");
        divEl.textContent = "以下超出最近 " + summaryDepth + " 层原文范围";
        view.feed.appendChild(divEl);
      }

      const isSelected = selectMode && selection.has(entry.key);
      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (floor.isFarLayer ? " is-far" : "") + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
      card.setAttribute("data-yd-mem-kind", blk.kind);
      card.setAttribute("data-yd-mem-floor", String(floor.floorNumber));

      const cardHead = hd.createElement("div");
      cardHead.className = "yd-mem-card-head";
      const metaLeft = hd.createElement("div");
      metaLeft.className = "yd-mem-card-meta";

      if (selectMode) {
        metaLeft.appendChild(createSelectCheckbox(entry.key, isSelected));
        card.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
          selection.toggle(entry.key);
        });
      }

      const floorSpan = hd.createElement("span");
      floorSpan.className = "yd-mem-floor-title";
      const depthTag = floor.depth === 0 ? "最新" : ("D" + floor.depth);
      floorSpan.textContent = "#" + floor.floorNumber + " · " + depthTag;
      const layerPill = hd.createElement("span");
      layerPill.className = floor.isFarLayer ? "yd-mem-cat-pill" : "yd-mem-arch-pill";
      layerPill.textContent = floor.isFarLayer ? "发送摘要" : "发送原文";
      metaLeft.appendChild(floorSpan);
      metaLeft.appendChild(layerPill);
      cardHead.appendChild(metaLeft);

      if (!selectMode) {
        const acts = hd.createElement("div");
        acts.className = "yd-mem-card-actions";
        const editBlkBtn = hd.createElement("button");
        editBlkBtn.type = "button";
        editBlkBtn.className = "yd-icon-action";
        editBlkBtn.title = "编辑";
        editBlkBtn.setAttribute("data-yd-mem-edit-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
        editBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        editBlkBtn.addEventListener("click", function () {
          openMemoryModal({
            mode: "edit-block",
            kind: blk.kind,
            messageId: floor.messageId,
            blockIndex: blk.blockIndex,
            rawInner: blk.inner,
            chatId: view.latestChatId,
          });
        });

        const delBlkBtn = hd.createElement("button");
        delBlkBtn.type = "button";
        delBlkBtn.className = "yd-icon-action is-danger";
        delBlkBtn.title = "删除";
        delBlkBtn.setAttribute("data-yd-mem-del-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
        delBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        delBlkBtn.addEventListener("click", function () {
          const snapChatId = view.latestChatId;
          openConfirmModal({
            title: "确认删除摘要",
            message: "确认从第 #" + floor.floorNumber + " 楼删除该摘要？正文叙述将保留，该操作会同步改写聊天消息。",
            confirmLabel: "确认删除",
            cancelLabel: "取消",
            danger: true,
            isMemoryConfirm: true,
            onConfirm: function () {
              return applyChatMemoryUpdate(floor.messageId, function (raw) {
                return deleteMemoryBlockInText(raw, blk.kind, blk.blockIndex);
              }, "已从第 #" + floor.floorNumber + " 楼移除摘要", snapChatId);
            },
          });
        });

        acts.appendChild(editBlkBtn);
        acts.appendChild(delBlkBtn);
        cardHead.appendChild(acts);
      }

      card.appendChild(cardHead);

      const textDiv = hd.createElement("div");
      textDiv.className = "yd-mem-text";
      textDiv.textContent = blk.inner || "（空内容）";
      card.appendChild(textDiv);
      view.feed.appendChild(card);
    });
  }

  return renderSummarySection;
}
export { createSummaryViewRenderer };
