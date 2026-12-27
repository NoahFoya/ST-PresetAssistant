import { SUMMARY_MODULE_ID } from "../../core/constants.js";
import { buildSummaryFloorTimeline, deleteMemoryBlockInText, formatFloorDisplayTag } from "../../core/memory/index.js";
import { loadMemoryPrefs } from "../../host/adapters.js";

const SUMMARY_FEED_PAGE_SIZE = 60;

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
    prose_only: "仅发正文",
    both: "正文+摘要",
    hidden: "已隐藏",
  };
  let lastPageKey = "";
  let visibleRowLimit = SUMMARY_FEED_PAGE_SIZE;

  function formatDepthTag(row, displayMode) {
    return formatFloorDisplayTag(row.floorNumber, row.depth, row.isHidden, displayMode, {
      showLatest: true,
      hiddenLabel: "未计深度",
    });
  }

  function countUniqueFloors(rows) {
    const seen = {};
    let total = 0;
    rows.forEach(function (r) {
      if (!seen[r.messageId]) {
        seen[r.messageId] = true;
        total += 1;
      }
    });
    return total;
  }

  function matchesSummaryQuery(row, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    const parts = [
      "#" + row.floorNumber,
      String(row.floorNumber),
      row.isHidden ? "已隐藏" : ("d" + row.depth),
      row.depth === 0 && !row.isHidden ? "最新" : "",
      String(row.senderName || ""),
      row.isUser ? "用户" : "ai",
    ];
    if (row.rowKind === "summary") {
      const blk = row.block;
      parts.push(Array.isArray(blk.keywords) ? blk.keywords.join(" ") : "");
      parts.push(String(blk.body !== undefined ? blk.body : blk.inner || ""));
    } else if (row.rowKind === "volume") {
      parts.push("总结");
      parts.push(String(row.volumeTitle || ""));
      parts.push(Array.isArray(row.keywords) ? row.keywords.join(" ") : "");
      parts.push(String(row.preview || ""));
    } else {
      parts.push("无摘要");
      parts.push(String(row.preview || ""));
    }
    const hay = parts.join(" ").toLowerCase();
    return q.split(/\s+/).filter(Boolean).every(function (tok) { return hay.indexOf(tok) !== -1; });
  }

  function matchesSummaryFilter(row, filterVal) {
    if (filterVal === "all") return true;
    if (filterVal === "hidden") return row.isHidden;
    if (filterVal === "has_summary") return !row.isHidden && row.rowKind === "summary";
    if (filterVal === "no_summary") return !row.isHidden && row.rowKind === "empty";
    if (filterVal === "sending") return row.rowKind === "summary" && (row.sendMode === "summary_only" || row.sendMode === "both");
    return !row.isHidden;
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
        "摘要已关闭，新回复不再生成；已有摘要仍照常生效。",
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
    const floorDisplayMode = loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor";
    const filterVal = typeof getFilterValue === "function" ? getFilterValue() : "visible";
    const searchQuery = typeof getSearchQuery === "function" ? String(getSearchQuery() || "") : "";
    const pageKey = String(view.latestChatId || "") + "|" + filterVal + "|" + searchQuery.trim();
    if (pageKey !== lastPageKey) {
      lastPageKey = pageKey;
      visibleRowLimit = SUMMARY_FEED_PAGE_SIZE;
    }

    const allRows = buildSummaryFloorTimeline(view.latestMessages, summaryDepth, depthCfg);
    const filteredRows = allRows.filter(function (row) {
      return matchesSummaryFilter(row, filterVal) && matchesSummaryQuery(row, searchQuery);
    });

    const totalFloorCount = countUniqueFloors(allRows);
    const visFloorCount = countUniqueFloors(filteredRows);
    const visSummaryCount = filteredRows.filter(function (r) { return r.rowKind === "summary"; }).length;
    const depthLabel = (depthCfg && depthCfg.farEnabled)
      ? (summaryDepth === 0 ? "全部发摘要" : ("近 " + summaryDepth + " 层发正文"))
      : (depthCfg && depthCfg.nearEnabled ? "近层仅发正文" : "自定义规则");
    view.summaryStatsEl.textContent = (searchQuery.trim() || filterVal !== "visible")
      ? ("匹配 " + visFloorCount + " / " + totalFloorCount + " 层（含摘要 " + visSummaryCount + " 条）· " + depthLabel)
      : ("共 " + visFloorCount + " 层（含摘要 " + visSummaryCount + " 条）· " + depthLabel);

    const renderedRows = filteredRows.slice(0, visibleRowLimit);
    const remainingCount = Math.max(0, filteredRows.length - renderedRows.length);
    const selectableSummaryRows = renderedRows.filter(function (r) { return r.rowKind === "summary"; });
    const selectableKeys = selectableSummaryRows.map(function (r) { return r.key; });
    selection.pruneToKeys(selectableKeys);
    const selectMode = selectableKeys.length > 0 && selection.isActive();
    if (selectableKeys.length === 0) selection.exit();

    view.summarySelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
    view.summarySelectBtn.textContent = selectMode ? "完成" : "多选";
    view.summarySelectBtn.classList.toggle("is-active", selectMode);
    syncSummaryFab(selectMode);

    if (selectMode) {
      const byKey = {};
      selectableSummaryRows.forEach(function (r) { byKey[r.key] = r; });
      renderBatchBar(view.batchBar, selectableKeys, [
        {
          label: "删除",
          key: "delete",
          danger: true,
          onClick: function (keys) {
            const targets = keys.map(function (k) { return byKey[k]; }).filter(Boolean).map(function (r) {
              return { messageId: r.messageId, kind: r.block.kind, blockIndex: r.block.blockIndex };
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
    if (!renderedRows.length) {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-mem-empty";
      emptyEl.textContent = view.latestMessages.length === 0
        ? "暂无聊天消息，开始对话后可在此管理摘要。"
        : ((searchQuery.trim() || filterVal !== "visible")
          ? "未找到匹配的楼层或摘要。"
          : "暂无可显示的楼层。");
      view.feed.appendChild(emptyEl);
      return;
    }

    let dividerInserted = false;
    const showDivider = Boolean(
      summaryDepth > 0
      && depthCfg && depthCfg.farEnabled
      && !searchQuery.trim()
      && (filterVal === "visible" || filterVal === "all" || filterVal === "has_summary" || filterVal === "no_summary")
    );
    renderedRows.forEach(function (row) {
      if (showDivider && !dividerInserted && !row.isHidden && row.depth >= summaryDepth) {
        dividerInserted = true;
        const divEl = hd.createElement("div");
        divEl.className = "yd-mem-divider";
        divEl.setAttribute("data-yd-mem-divider", "true");
        divEl.textContent = "以下仅发摘要（超出最近 " + summaryDepth + " 层）";
        view.feed.appendChild(divEl);
      }

      if (row.rowKind === "volume") {
        const volRow = hd.createElement("div");
        volRow.className = "yd-mem-floor-row is-volume" + (row.isHidden ? " is-hidden" : "");
        volRow.setAttribute("data-yd-mem-row-kind", "volume");
        volRow.setAttribute("data-yd-mem-floor", String(row.floorNumber));
        const main = hd.createElement("div");
        main.className = "yd-mem-floor-row-main";
        const pill = hd.createElement("span");
        pill.className = "yd-mem-arch-pill";
        pill.textContent = row.isHidden ? "总结·已停用" : "总结";
        const idSpan = hd.createElement("span");
        idSpan.className = "yd-mem-floor-row-id";
        idSpan.textContent = formatDepthTag(row, floorDisplayMode);
        const titleSpan = hd.createElement("span");
        titleSpan.className = "yd-mem-floor-row-preview";
        titleSpan.textContent = row.volumeTitle + (row.preview ? (" — " + row.preview) : "");
        main.appendChild(pill);
        main.appendChild(idSpan);
        main.appendChild(titleSpan);
        volRow.appendChild(main);
        view.feed.appendChild(volRow);
        return;
      }

      if (row.rowKind === "empty") {
        const emptyRow = hd.createElement("div");
        emptyRow.className = "yd-mem-floor-row" + (row.isHidden ? " is-hidden" : "") + (row.isFarLayer ? " is-far" : "");
        emptyRow.setAttribute("data-yd-mem-row-kind", "empty");
        emptyRow.setAttribute("data-yd-mem-floor", String(row.floorNumber));
        const main = hd.createElement("div");
        main.className = "yd-mem-floor-row-main";
        const idSpan = hd.createElement("span");
        idSpan.className = "yd-mem-floor-row-id";
        idSpan.textContent = formatDepthTag(row, floorDisplayMode) + " · " + row.senderName;
        const prevSpan = hd.createElement("span");
        prevSpan.className = "yd-mem-floor-row-preview";
        prevSpan.textContent = row.preview || "（空白消息）";
        const statusPill = hd.createElement("span");
        statusPill.className = row.isFarLayer ? "yd-mem-cat-pill is-warn" : "yd-mem-arch-pill";
        statusPill.textContent = row.isHidden ? "已隐藏" : (row.isFarLayer ? "无摘要·仍发正文" : "无摘要");
        main.appendChild(idSpan);
        main.appendChild(statusPill);
        main.appendChild(prevSpan);
        emptyRow.appendChild(main);
        if (!selectMode) {
          const addBtn = hd.createElement("button");
          addBtn.type = "button";
          addBtn.className = "yd-mem-floor-row-add";
          addBtn.setAttribute("data-yd-action", "quick-add-summary");
          addBtn.setAttribute("data-yd-quick-add-floor", String(row.floorNumber));
          addBtn.title = "在此层补写摘要";
          addBtn.setAttribute("aria-label", "在 #" + row.floorNumber + " 层补写摘要");
          addBtn.textContent = "+";
          addBtn.addEventListener("click", function () {
            openMemoryModal({
              mode: "create",
              lockFloor: true,
              messageId: row.messageId,
              fingerprint: row.fingerprint,
              messages: view.latestMessages,
              chatId: view.latestChatId,
              existingKeywords: typeof collectExistingChatKeywords === "function" ? collectExistingChatKeywords() : [],
            });
          });
          emptyRow.appendChild(addBtn);
        }
        view.feed.appendChild(emptyRow);
        return;
      }

      const blk = row.block;
      const isSelected = selectMode && selection.has(row.key);
      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (row.isFarLayer || row.isHidden ? " is-far" : "") + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
      card.setAttribute("data-yd-mem-row-kind", "summary");
      card.setAttribute("data-yd-mem-kind", blk.kind);
      card.setAttribute("data-yd-mem-floor", String(row.floorNumber));
      card.setAttribute("data-yd-mem-send-mode", row.sendMode || "");

      const cardHead = hd.createElement("div");
      cardHead.className = "yd-mem-card-head";
      const metaLeft = hd.createElement("div");
      metaLeft.className = "yd-mem-card-meta";

      if (selectMode) {
        metaLeft.appendChild(createSelectCheckbox(row.key, isSelected));
        card.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
          selection.toggle(row.key);
        });
      }

      const floorSpan = hd.createElement("span");
      floorSpan.className = "yd-mem-floor-title";
      floorSpan.textContent = formatDepthTag(row, floorDisplayMode);
      const layerPill = hd.createElement("span");
      layerPill.className = (row.sendMode === "summary_only" || row.sendMode === "both") ? "yd-mem-cat-pill" : "yd-mem-arch-pill";
      layerPill.textContent = SEND_MODE_LABEL[row.sendMode] || "正文+摘要";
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
        editBlkBtn.setAttribute("data-yd-mem-edit-block", blk.kind + ":" + row.floorNumber + ":" + blk.blockIndex);
        editBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        editBlkBtn.addEventListener("click", function () {
          openMemoryModal({
            mode: "edit-block",
            messageId: row.messageId,
            floorDisplayLabel: formatDepthTag(row, floorDisplayMode),
            fingerprint: row.fingerprint,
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
        delBlkBtn.setAttribute("data-yd-mem-del-block", blk.kind + ":" + row.floorNumber + ":" + blk.blockIndex);
        delBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        delBlkBtn.addEventListener("click", function () {
          const snapChatId = view.latestChatId;
          openConfirmModal({
            title: "确认删除摘要",
            message: "确认从 #" + row.floorNumber + " 层删除该摘要？正文叙述将保留，该操作会同步改写聊天消息。",
            confirmLabel: "确认删除",
            cancelLabel: "取消",
            danger: true,
            isMemoryConfirm: true,
            onConfirm: function () {
              return applyChatMemoryUpdate(row.messageId, function (raw) {
                return deleteMemoryBlockInText(raw, blk.kind, blk.blockIndex);
              }, "已从 #" + row.floorNumber + " 层移除摘要", snapChatId, row.fingerprint);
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

    if (remainingCount > 0) {
      const moreBtn = hd.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "yd-btn-secondary yd-mem-load-more";
      moreBtn.setAttribute("data-yd-action", "summary-load-more");
      moreBtn.textContent = "展开更早楼层（还有 " + remainingCount + " 条）";
      moreBtn.addEventListener("click", function () {
        visibleRowLimit += SUMMARY_FEED_PAGE_SIZE;
        renderSummarySection(view, preset, depthCfg);
      });
      view.feed.appendChild(moreBtn);
    }
  }

  return renderSummarySection;
}
export { createSummaryViewRenderer };
