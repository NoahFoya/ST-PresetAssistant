import { SUMMARY_MODULE_ID } from "../../core/constants.js";
import { buildMemoryTimeline, deleteMemoryBlockInText, getMsgFloorId, isVolumeMessage } from "../../core/memory/index.js";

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
    isPresetPromptEnabled,
    setBannerWithLink,
    getFilterValue,
    getSearchQuery,
    collectExistingChatKeywords,
    createKeywordPillRow,
    syncSectionVisibility,
    observeChatId,
    renderBatchBar,
    selection,
    createSelectCheckbox,
    setFloatingAddButton,
    onCreateSummary,
  } = deps;

  const SEND_MODE_LABEL = {
    summary_only: "仅发摘要",
    prose_only: "近层暂不发",
    both: "原文+摘要",
    hidden: "已隐藏",
  };

  function matchesSummaryQuery(entry, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    const kws = Array.isArray(entry.blk.keywords) ? entry.blk.keywords.join(" ") : "";
    const hay = [
      "#" + entry.floor.floorNumber,
      String(entry.floor.floorNumber),
      entry.floor.depth >= 0 ? ("d" + entry.floor.depth) : "已隐藏",
      kws,
      String(entry.blk.body || entry.blk.inner || ""),
    ].join(" ").toLowerCase();
    return q.split(/\s+/).filter(Boolean).every(function (tok) { return hay.indexOf(tok) !== -1; });
  }

  function matchesSummaryFilter(floor, filterVal) {
    if (filterVal === "all") return true;
    if (filterVal === "hidden") return floor.sendMode === "hidden";
    if (filterVal === "sending") return floor.sendMode === "summary_only" || floor.sendMode === "both";
    return floor.sendMode !== "hidden";
  }

  function renderSummarySection(view, preset, depthCfg) {
    syncSectionVisibility(view, "summary");
    const prompts = preset && preset.prompts;
    const toggleOn = typeof isPresetPromptEnabled === "function"
      ? isPresetPromptEnabled(prompts, SUMMARY_MODULE_ID, false)
      : true;
    if (!toggleOn && view.summaryDisabledBanner && typeof setBannerWithLink === "function") {
      setBannerWithLink(
        view.summaryDisabledBanner,
        "当前已关闭「启用摘要」，新回复不会生成摘要；已有摘要仍按当前正则规则生效。",
        true
      );
      view.summaryDisabledBanner.style.display = "";
    } else if (view.summaryDisabledBanner) {
      view.summaryDisabledBanner.style.display = "none";
    }

    const loaded = loadAllChatMessagesSafe(false);
    observeChatId(loaded.chatId);
    view.latestMessages = loaded.messages || [];
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen && view.latestMessages.length > 0);
    function syncSummaryFab(hiddenBySelect) {
      if (typeof setFloatingAddButton !== "function") return;
      if (hiddenBySelect) {
        setFloatingAddButton(null);
      } else {
        setFloatingAddButton({
          action: "new-memory",
          label: "新增摘要",
          disabled: !canAdd,
          onClick: function () { if (typeof onCreateSummary === "function") onCreateSummary(view); },
        });
      }
    }

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.summaryStatsEl.textContent = "无法读取聊天楼层";
      view.summarySelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.feed.innerHTML = "";
      syncSummaryFab(false);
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
      syncSummaryFab(false);
      return;
    }

    const summaryDepth = (depthCfg && typeof depthCfg.memoryDepth === "number") ? depthCfg.memoryDepth : 0;
    const filterVal = typeof getFilterValue === "function" ? getFilterValue() : "visible";
    const searchQuery = typeof getSearchQuery === "function" ? String(getSearchQuery() || "") : "";

    // 用完整消息列表计算真实深度（与酒馆正则生效深度一致），仅在组装摘要卡片时跳过独立总结楼层。
    const volMsgIdSet = {};
    view.latestMessages.forEach(function (m, idx) {
      if (m && typeof m === "object" && isVolumeMessage(m)) {
        volMsgIdSet[getMsgFloorId(m, idx)] = true;
      }
    });
    const timeline = buildMemoryTimeline(view.latestMessages, summaryDepth, depthCfg);
    const allCards = [];
    timeline.forEach(function (floor) {
      if (volMsgIdSet[floor.messageId]) return;
      floor.blocks.forEach(function (blk) {
        if (blk.kind !== "summary") return;
        allCards.push({
          key: blk.kind + ":" + floor.messageId + ":" + blk.blockIndex,
          floor: floor,
          blk: blk,
        });
      });
    });

    const visibleCards = allCards.filter(function (entry) {
      return matchesSummaryFilter(entry.floor, filterVal) && matchesSummaryQuery(entry, searchQuery);
    });

    const depthLabel = (depthCfg && depthCfg.farEnabled)
      ? ("留原文 " + summaryDepth + " 层")
      : (depthCfg && depthCfg.nearEnabled ? "近层去摘要" : "按正则现状");
    view.summaryStatsEl.textContent = (searchQuery.trim() || filterVal !== "visible")
      ? ("匹配 " + visibleCards.length + " / " + allCards.length + " 条 · " + depthLabel)
      : ("共 " + visibleCards.length + " 条 · " + depthLabel);

    const selectableKeys = visibleCards.map(function (c) { return c.key; });
    selection.pruneToKeys(selectableKeys);
    const selectMode = selectableKeys.length > 0 && selection.isActive();
    if (selectableKeys.length === 0) selection.exit();

    view.summarySelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
    view.summarySelectBtn.textContent = selectMode ? "完成" : "多选";
    view.summarySelectBtn.classList.toggle("is-active", selectMode);
    syncSummaryFab(selectMode);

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
        : ((searchQuery.trim() || filterVal !== "visible")
          ? "未找到匹配的摘要条目。"
          : "当前暂无摘要；开启「启用摘要」后会在回复末尾生成，也可点击右下角 + 新增。");
      view.feed.appendChild(emptyEl);
      return;
    }

    let dividerInserted = false;
    const showDivider = Boolean(
      summaryDepth > 0
      && depthCfg && depthCfg.farEnabled
      && !searchQuery.trim()
      && (filterVal === "visible" || filterVal === "all")
    );
    visibleCards.forEach(function (entry) {
      const floor = entry.floor;
      const blk = entry.blk;
      if (showDivider && !dividerInserted && !floor.isHidden && floor.depth >= summaryDepth) {
        dividerInserted = true;
        const divEl = hd.createElement("div");
        divEl.className = "yd-mem-divider";
        divEl.setAttribute("data-yd-mem-divider", "true");
        divEl.textContent = "以下超出最近 " + summaryDepth + " 层原文范围";
        view.feed.appendChild(divEl);
      }

      const isSelected = selectMode && selection.has(entry.key);
      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (floor.isFarLayer || floor.isHidden ? " is-far" : "") + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
      card.setAttribute("data-yd-mem-kind", blk.kind);
      card.setAttribute("data-yd-mem-floor", String(floor.floorNumber));
      card.setAttribute("data-yd-mem-send-mode", floor.sendMode || "");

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
      const depthTag = floor.isHidden ? "已隐藏" : (floor.depth === 0 ? "最新" : ("D" + floor.depth));
      floorSpan.textContent = "#" + floor.floorNumber + " · " + depthTag;
      const layerPill = hd.createElement("span");
      layerPill.className = (floor.sendMode === "summary_only" || floor.sendMode === "both") ? "yd-mem-cat-pill" : "yd-mem-arch-pill";
      layerPill.textContent = SEND_MODE_LABEL[floor.sendMode] || "原文+摘要";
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
            messageId: floor.messageId,
            blockIndex: blk.blockIndex,
            rawInner: blk.inner,
            chatId: view.latestChatId,
            existingKeywords: typeof collectExistingChatKeywords === "function" ? collectExistingChatKeywords() : [],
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

      const kwRow = typeof createKeywordPillRow === "function" ? createKeywordPillRow(blk.keywords, searchQuery) : null;
      if (kwRow) card.appendChild(kwRow);

      const textDiv = hd.createElement("div");
      textDiv.className = "yd-mem-text";
      const displayBody = blk.body !== undefined ? blk.body : blk.inner;
      textDiv.textContent = displayBody || "（空内容）";
      card.appendChild(textDiv);
      view.feed.appendChild(card);
    });
  }

  return renderSummarySection;
}
export { createSummaryViewRenderer };
