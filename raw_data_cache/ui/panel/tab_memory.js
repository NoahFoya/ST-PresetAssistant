// Memory tab controller: chat floor summary/notes/recap timeline, filtering, archive & editor bindings.
function createMemoryTab(ctx) {
  const { hd, head, body, pill } = ctx;

  const { ICON_SPECS, createSvgIcon, showToast, buildHelpHead, openConfirmModal, openMemoryModal } = ctx.ui;

  const { isCleaned, beginSelfUpdate, endSelfUpdate, renderFromPreset } = ctx;

  let memoryView = null;
  let memoryFilterKind = "all";
  let memoryOnlyUnarchived = false;
  let memoryQueue = Promise.resolve();

  function readLiveSummaryDepth(preset) {
    const regexApi = resolveRegexApi();
    let liveList = [];
    if (regexApi && regexApi.getTavernRegexes) {
      try {
        const res = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
        if (Array.isArray(res)) liveList = res;
      } catch (e) {}
    }
    const presetScripts = (preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts))
      ? preset.extensions.regex_scripts
      : [];
    const merged = mergePresetRegexes(liveList, presetScripts);
    return resolveSummaryDepthConfig(merged);
  }

  function loadAllChatMessagesSafe() {
    const chatApi = resolveChatMessagesApi();
    if (!chatApi) {
      return {
        ok: false,
        error: "未检测到酒馆消息读写接口（需要酒馆助手 getChatMessages / setChatMessages）",
        messages: [],
      };
    }
    try {
      let messages = [];
      if (typeof chatApi.getLastMessageId === "function") {
        const lastId = chatApi.getLastMessageId();
        if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) {
          return { ok: true, error: "", messages: [] };
        }
        messages = chatApi.getChatMessages("0-" + Math.floor(lastId));
      } else {
        messages = chatApi.getChatMessages("0-{{lastMessageId}}");
      }
      if (!Array.isArray(messages)) {
        return { ok: true, error: "", messages: [] };
      }
      return { ok: true, error: "", messages: messages };
    } catch (err) {
      return {
        ok: false,
        error: "读取聊天记录失败：" + (err && err.message ? err.message : String(err)),
        messages: [],
      };
    }
  }

  function applyChatMemoryUpdate(messageId, updaterFn, okToast) {
    memoryQueue = memoryQueue.then(async function () {
      if (isCleaned()) return;
      const chatApi = resolveChatMessagesApi();
      if (!chatApi || !chatApi.setChatMessages) {
        showToast("未检测到酒馆消息写入接口", true);
        return;
      }
      const loaded = loadAllChatMessagesSafe();
      if (!loaded.ok) {
        showToast(loaded.error || "读取聊天记录失败", true);
        return;
      }
      const targetMsg = loaded.messages.find(function (m, idx) {
        const mid = (m && typeof m.message_id === "number" && isFinite(m.message_id)) ? m.message_id : idx;
        return mid === messageId;
      });
      if (!targetMsg) {
        showToast("未找到第 #" + messageId + " 楼消息，可能已被删除", true);
        await renderFromPreset({ preserveScroll: true, reposition: false });
        return;
      }
      const rawText = targetMsg.message !== undefined ? String(targetMsg.message || "") : String(targetMsg.mes || "");
      const nextText = updaterFn(rawText);
      if (nextText === rawText) return;
      beginSelfUpdate();
      try {
        await Promise.resolve(chatApi.setChatMessages([{ message_id: messageId, message: nextText }], { refresh: "affected" }));
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        if (okToast) showToast(okToast);
      } catch (err) {
        if (!isCleaned()) showToast("更新楼层记忆失败：" + (err && err.message ? err.message : String(err)), true);
      } finally {
        endSelfUpdate();
      }
    });
    return memoryQueue;
  }

  function createMemoryView() {
    const wrap = hd.createElement("div");
    wrap.className = "yd-sec";
    wrap.setAttribute("data-yd-section", "memory-manager");

    const head = buildHelpHead(wrap, "楼层记忆总览", "memory_panel", "", null, {
      getContext: function () {
        return { kind: "memory", title: "楼层记忆总览" };
      },
    });
    const headCountEl = head ? head.querySelector(".yd-sec-count") : null;

    const toolbar = hd.createElement("div");
    toolbar.className = "yd-mem-toolbar";

    const filterWrap = hd.createElement("div");
    filterWrap.className = "yd-mem-filters";
    const filterDefs = [
      { key: "all", label: "全部" },
      { key: "notes", label: "笔记" },
      { key: "summary", label: "摘要" },
      { key: "recap", label: "总结" },
    ];
    const filterBtns = {};
    filterDefs.forEach(function (fd) {
      const fbtn = hd.createElement("button");
      fbtn.type = "button";
      fbtn.className = "yd-mem-filter-btn" + (memoryFilterKind === fd.key ? " is-active" : "");
      fbtn.setAttribute("data-yd-mem-filter", fd.key);
      fbtn.textContent = fd.label;
      fbtn.addEventListener("click", function () {
        memoryFilterKind = fd.key;
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      filterBtns[fd.key] = fbtn;
      filterWrap.appendChild(fbtn);
    });

    const addMemBtn = hd.createElement("button");
    addMemBtn.type = "button";
    addMemBtn.className = "yd-btn-sm";
    addMemBtn.setAttribute("data-yd-action", "new-memory");
    addMemBtn.textContent = "+ 新增";
    toolbar.appendChild(filterWrap);
    toolbar.appendChild(addMemBtn);

    const subbar = hd.createElement("div");
    subbar.className = "yd-mem-subbar";
    const statsEl = hd.createElement("span");
    const unarchLabel = hd.createElement("label");
    unarchLabel.className = "yd-mem-arch-toggle";
    const unarchChk = hd.createElement("input");
    unarchChk.type = "checkbox";
    unarchChk.checked = memoryOnlyUnarchived;
    unarchChk.setAttribute("data-yd-mem-only-unarchived", "true");
    unarchChk.addEventListener("change", function () {
      memoryOnlyUnarchived = Boolean(unarchChk.checked);
      renderMemoryTab(resolveCurrentPresetSafe());
    });
    unarchLabel.appendChild(unarchChk);
    unarchLabel.appendChild(hd.createTextNode("仅看未归档"));
    subbar.appendChild(statsEl);
    subbar.appendChild(unarchLabel);

    const errEl = hd.createElement("div");
    errEl.className = "yd-error-banner";
    errEl.setAttribute("data-yd-memory-load-error", "true");
    errEl.style.display = "none";

    const feed = hd.createElement("div");
    feed.className = "yd-mem-feed";
    feed.setAttribute("data-yd-mem-feed", "true");

    wrap.appendChild(toolbar);
    wrap.appendChild(subbar);
    wrap.appendChild(errEl);
    wrap.appendChild(feed);
    body.appendChild(wrap);

    const viewObj = {
      wrap: wrap,
      headCountEl: headCountEl,
      filterBtns: filterBtns,
      addMemBtn: addMemBtn,
      statsEl: statsEl,
      unarchLabel: unarchLabel,
      unarchChk: unarchChk,
      errEl: errEl,
      feed: feed,
      latestMessages: [],
    };

    addMemBtn.addEventListener("click", function () {
      const msgs = viewObj.latestMessages;
      if (!msgs.length) {
        showToast("当前聊天没有可用楼层，无法写入记忆", true);
        return;
      }
      openMemoryModal({
        mode: "create",
        kind: (memoryFilterKind === "summary" || memoryFilterKind === "recap") ? memoryFilterKind : "notes",
        messages: msgs,
      });
    });

    return viewObj;
  }

  function resolveCurrentPresetSafe() {
    const api = resolvePresetApi();
    if (!api || !api.getPreset) return null;
    try {
      return api.getPreset("in_use");
    } catch (e) {
      return null;
    }
  }

  function renderMemoryTab(preset) {
    if (!memoryView) {
      memoryView = createMemoryView();
    }
    const view = memoryView;
    const savedScrollTop = body.scrollTop;
    const depthCfg = readLiveSummaryDepth(preset);
    const summaryDepth = depthCfg.summaryDepth;

    Object.keys(view.filterBtns).forEach(function (k) {
      view.filterBtns[k].classList.toggle("is-active", memoryFilterKind === k);
    });
    view.unarchChk.checked = memoryOnlyUnarchived;
    view.unarchLabel.style.display = (memoryFilterKind === "all" || memoryFilterKind === "notes") ? "" : "none";

    const loaded = loadAllChatMessagesSafe();
    view.latestMessages = loaded.messages || [];
    view.addMemBtn.disabled = !loaded.ok || view.latestMessages.length === 0;

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.statsEl.textContent = "无法读取聊天楼层";
      if (view.headCountEl) view.headCountEl.textContent = "";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    const timeline = buildMemoryTimeline(view.latestMessages, summaryDepth);
    const visibleCards = [];
    timeline.forEach(function (floor) {
      floor.blocks.forEach(function (blk) {
        if (memoryFilterKind !== "all" && blk.kind !== memoryFilterKind) return;
        if (blk.kind === "notes") {
          const rawItems = Array.isArray(blk.items) ? blk.items : [];
          const shownItems = rawItems
            .map(function (it, idx) { return { item: it, itemIndex: idx }; })
            .filter(function (entry) { return !memoryOnlyUnarchived || !entry.item.archived; });
          if (memoryOnlyUnarchived && shownItems.length === 0) return;
          visibleCards.push({ floor: floor, blk: blk, shownItems: shownItems });
        } else {
          visibleCards.push({ floor: floor, blk: blk, shownItems: null });
        }
      });
    });

    const statsText = "共 " + visibleCards.length + " 块 · 分层线 " + (summaryDepth > 0 ? (summaryDepth + " 层") : "关闭");
    view.statsEl.textContent = statsText;
    if (view.headCountEl) view.headCountEl.textContent = visibleCards.length + " 块";

    view.feed.innerHTML = "";
    if (!visibleCards.length) {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-mem-empty";
      emptyEl.textContent = view.latestMessages.length === 0
        ? "当前尚未开始对话，开启对话后可在此浏览与管理各楼层记忆。"
        : "当前筛选条件下暂无 <notes> / <summary> / <recap> 记忆记录；可点击右上角「+ 新增」手动添加。";
      view.feed.appendChild(emptyEl);
      body.scrollTop = savedScrollTop;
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
        divEl.textContent = "以下进入 " + summaryDepth + " 层外远层区域（开启分层后，有摘要/总结的楼层优先发送摘要、总结与未归档笔记）";
        view.feed.appendChild(divEl);
      }

      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (floor.isFarLayer ? " is-far" : "");
      card.setAttribute("data-yd-mem-kind", blk.kind);
      card.setAttribute("data-yd-mem-floor", String(floor.floorNumber));

      const cardHead = hd.createElement("div");
      cardHead.className = "yd-mem-card-head";
      const metaLeft = hd.createElement("div");
      metaLeft.className = "yd-mem-card-meta";

      const badge = hd.createElement("span");
      badge.className = "yd-mem-badge" + (blk.kind === "summary" ? " is-summary" : (blk.kind === "recap" ? " is-recap" : ""));
      badge.textContent = blk.kind === "notes" ? "笔记" : (blk.kind === "summary" ? "摘要" : "总结");

      const floorSpan = hd.createElement("span");
      floorSpan.className = "yd-mem-floor";
      const depthTag = floor.depth === 0 ? "最新" : ("D" + floor.depth);
      floorSpan.textContent = "#" + floor.floorNumber + " · " + depthTag + (floor.isFarLayer ? " · 远层" : "");

      metaLeft.appendChild(badge);
      metaLeft.appendChild(floorSpan);

      const acts = hd.createElement("div");
      acts.className = "yd-rx-row-actions";

      if (blk.kind === "notes") {
        const addNoteBtn = hd.createElement("button");
        addNoteBtn.type = "button";
        addNoteBtn.className = "yd-mini-link";
        addNoteBtn.textContent = "+ 条目";
        addNoteBtn.title = "在该楼层 <notes> 中追加一条笔记";
        addNoteBtn.setAttribute("data-yd-mem-add-item", String(floor.floorNumber));
        addNoteBtn.addEventListener("click", function () {
          openMemoryModal({
            mode: "create",
            kind: "notes",
            messageId: floor.messageId,
            messages: view.latestMessages,
          });
        });
        acts.appendChild(addNoteBtn);
      }

      const editBlkBtn = hd.createElement("button");
      editBlkBtn.type = "button";
      editBlkBtn.className = "yd-icon-action";
      editBlkBtn.title = blk.kind === "notes" ? "编辑整块笔记原文" : ("编辑" + badge.textContent);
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
        });
      });

      const delBlkBtn = hd.createElement("button");
      delBlkBtn.type = "button";
      delBlkBtn.className = "yd-icon-action is-danger";
      delBlkBtn.title = "删除整块" + badge.textContent;
      delBlkBtn.setAttribute("data-yd-mem-del-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
      delBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
        fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
      }));
      delBlkBtn.addEventListener("click", function () {
        openConfirmModal({
          title: "确认删除记忆块",
          message: "确认从第 #" + floor.floorNumber + " 楼删除该「" + badge.textContent + "」块？正文叙述将保留，该操作会同步改写聊天消息。",
          confirmLabel: "确认删除",
          cancelLabel: "取消",
          danger: true,
          onConfirm: function () {
            return applyChatMemoryUpdate(floor.messageId, function (raw) {
              return deleteMemoryBlockInText(raw, blk.kind, blk.blockIndex);
            }, "已从第 #" + floor.floorNumber + " 楼移除「" + badge.textContent + "」");
          },
        });
      });

      acts.appendChild(editBlkBtn);
      acts.appendChild(delBlkBtn);
      cardHead.appendChild(metaLeft);
      cardHead.appendChild(acts);
      card.appendChild(cardHead);

      if (blk.kind === "notes") {
        const notesList = hd.createElement("div");
        notesList.className = "yd-mem-note-list";
        if (!entry.shownItems.length) {
          const emptyNotes = hd.createElement("div");
          emptyNotes.className = "yd-muted";
          emptyNotes.textContent = "（空白 <notes> 块）";
          notesList.appendChild(emptyNotes);
        } else {
          entry.shownItems.forEach(function (itRec) {
            const it = itRec.item;
            const row = hd.createElement("div");
            row.className = "yd-mem-note-row" + (it.archived ? " is-archived" : "");
            row.setAttribute("data-yd-mem-note-idx", String(itRec.itemIndex));

            const noteBody = hd.createElement("div");
            noteBody.className = "yd-mem-note-body";
            const tagsRow = hd.createElement("div");
            tagsRow.className = "yd-mem-note-tags";
            const catPill = hd.createElement("span");
            catPill.className = "yd-mem-cat-pill";
            catPill.textContent = it.category;
            tagsRow.appendChild(catPill);
            if (it.archived) {
              const archPill = hd.createElement("span");
              archPill.className = "yd-mem-arch-pill";
              archPill.textContent = "已归档";
              tagsRow.appendChild(archPill);
            }
            const txtEl = hd.createElement("div");
            txtEl.className = "yd-mem-note-text";
            txtEl.textContent = it.text;
            noteBody.appendChild(tagsRow);
            noteBody.appendChild(txtEl);

            const itemActs = hd.createElement("div");
            itemActs.className = "yd-mem-note-actions";

            const archBtn = hd.createElement("button");
            archBtn.type = "button";
            archBtn.className = "yd-mini-link" + (it.archived ? " is-active" : "");
            archBtn.textContent = it.archived ? "取消归档" : "归档";
            archBtn.setAttribute("data-yd-mem-archive", String(floor.floorNumber) + ":" + itRec.itemIndex);
            archBtn.addEventListener("click", function () {
              applyChatMemoryUpdate(floor.messageId, function (raw) {
                return toggleNoteItemArchivedInText(raw, blk.blockIndex, itRec.itemIndex);
              }, it.archived ? "已恢复该笔记发送状态" : "已归档该笔记（后续不再发给模型）");
            });

            const editItemBtn = hd.createElement("button");
            editItemBtn.type = "button";
            editItemBtn.className = "yd-icon-action";
            editItemBtn.title = "编辑该条笔记";
            editItemBtn.setAttribute("data-yd-mem-edit-item", String(floor.floorNumber) + ":" + itRec.itemIndex);
            editItemBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
              fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
            }));
            editItemBtn.addEventListener("click", function () {
              openMemoryModal({
                mode: "edit-item",
                kind: "notes",
                messageId: floor.messageId,
                blockIndex: blk.blockIndex,
                itemIndex: itRec.itemIndex,
                item: it,
              });
            });

            const delItemBtn = hd.createElement("button");
            delItemBtn.type = "button";
            delItemBtn.className = "yd-icon-action is-danger";
            delItemBtn.title = "删除该条笔记";
            delItemBtn.setAttribute("data-yd-mem-del-item", String(floor.floorNumber) + ":" + itRec.itemIndex);
            delItemBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
              fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
            }));
            delItemBtn.addEventListener("click", function () {
              openConfirmModal({
                title: "确认删除笔记条目",
                message: "确认删除第 #" + floor.floorNumber + " 楼笔记「[" + it.category + "] " + it.text.slice(0, 36) + (it.text.length > 36 ? "…" : "") + "」？",
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                onConfirm: function () {
                  return applyChatMemoryUpdate(floor.messageId, function (raw) {
                    return deleteNoteItemInText(raw, blk.blockIndex, itRec.itemIndex);
                  }, "已删除笔记条目");
                },
              });
            });

            itemActs.appendChild(archBtn);
            itemActs.appendChild(editItemBtn);
            itemActs.appendChild(delItemBtn);
            row.appendChild(noteBody);
            row.appendChild(itemActs);
            notesList.appendChild(row);
          });
        }
        card.appendChild(notesList);
      } else {
        const textDiv = hd.createElement("div");
        textDiv.className = "yd-mem-text";
        textDiv.textContent = blk.inner || "（空内容）";
        card.appendChild(textDiv);
      }

      view.feed.appendChild(card);
    });

    body.scrollTop = savedScrollTop;
  }

  return {
    renderMemoryTab: renderMemoryTab,
    applyChatMemoryUpdate: applyChatMemoryUpdate,
    resetView: function () { memoryView = null; },
  };
}
