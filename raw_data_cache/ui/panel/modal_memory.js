// Memory floor picker control and memory entry/block editor modal.
function createMemoryModals(ctx, helpers) {
  const { hd } = ctx;
  const { ICON_SPECS, createStrokeIcon, closeHelpPopover, showToast, createEditorField, createModalShell } = helpers;
  let activeMemoryModal = null;

  function closeMemoryModal() {
    if (activeMemoryModal) activeMemoryModal.close();
  }

  function createFloorPickerControl(messages, initialFloorId, onSelectFloor, shell) {
    const floorEntries = buildFloorPickerEntries(messages);
    let currentFloorId = initialFloorId;
    let isFloorOpen = false;
    let searchQuery = "";
    let filteredEntries = floorEntries.slice();
    let activeIndex = -1;
    let optionRefs = [];
    let suppressEnterTriggerClick = false;
    let suppressEnterTimer = null;

    const picker = hd.createElement("div");
    picker.className = "yd-floor-picker";
    picker.setAttribute("data-yd-mem-field", "floor");

    const triggerBtn = hd.createElement("button");
    triggerBtn.type = "button";
    triggerBtn.className = "yd-floor-trigger";
    triggerBtn.setAttribute("role", "combobox");
    triggerBtn.setAttribute("aria-haspopup", "listbox");
    triggerBtn.setAttribute("aria-expanded", "false");
    triggerBtn.setAttribute("aria-controls", "yd-floor-picker-list");
    triggerBtn.setAttribute("aria-label", "写入目标楼层");

    const triggerText = hd.createElement("span");
    triggerText.className = "yd-floor-trigger-text";
    const triggerChevron = hd.createElement("span");
    triggerChevron.className = "yd-floor-chevron";
    triggerChevron.appendChild(createStrokeIcon(ICON_SPECS.chevronDown));
    triggerBtn.appendChild(triggerText);
    triggerBtn.appendChild(triggerChevron);

    const dropdown = hd.createElement("div");
    dropdown.className = "yd-floor-dropdown";

    const searchInput = hd.createElement("input");
    searchInput.type = "text";
    searchInput.className = "yd-input yd-floor-search";
    searchInput.placeholder = "搜楼层号、D深度或关键词…";
    searchInput.setAttribute("aria-label", "筛选目标楼层");

    const metaEl = hd.createElement("div");
    metaEl.className = "yd-floor-meta";

    const listEl = hd.createElement("div");
    listEl.id = "yd-floor-picker-list";
    listEl.className = "yd-floor-list";
    listEl.setAttribute("role", "listbox");
    listEl.setAttribute("aria-label", "目标楼层列表");

    dropdown.appendChild(searchInput);
    dropdown.appendChild(metaEl);
    dropdown.appendChild(listEl);
    picker.appendChild(triggerBtn);
    picker.appendChild(dropdown);

    function safeFocus(el) {
      if (el && typeof el.focus === "function") {
        try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (_) {} }
      }
    }

    function safeScrollIntoView(el) {
      if (el && typeof el.scrollIntoView === "function") {
        try { el.scrollIntoView({ block: "nearest" }); } catch (e) { try { el.scrollIntoView(); } catch (_) {} }
      }
    }

    function syncTriggerDisplay() {
      picker.setAttribute("data-yd-floor-value", String(currentFloorId));
      const chosen = floorEntries.find(function (e) { return e.messageId === currentFloorId; });
      if (chosen) {
        triggerText.textContent = chosen.label + (chosen.preview ? " — " + chosen.preview : "");
      } else if (floorEntries.length > 0 && currentFloorId >= 0) {
        triggerText.textContent = "#" + currentFloorId;
      } else {
        triggerText.textContent = "当前没有可选楼层";
      }
    }

    function syncActiveOption(shouldScroll) {
      let activeOptId = "";
      optionRefs.forEach(function (ref, idx) {
        const isActive = idx === activeIndex;
        ref.btn.classList.toggle("is-active", isActive);
        if (isActive) {
          activeOptId = ref.btn.id || "";
          if (shouldScroll) safeScrollIntoView(ref.btn);
        }
      });
      if (activeOptId) {
        triggerBtn.setAttribute("aria-activedescendant", activeOptId);
        searchInput.setAttribute("aria-activedescendant", activeOptId);
      } else {
        triggerBtn.removeAttribute("aria-activedescendant");
        searchInput.removeAttribute("aria-activedescendant");
      }
    }

    function closeDropdown(opts) {
      if (!isFloorOpen) return;
      isFloorOpen = false;
      picker.classList.remove("is-open");
      dropdown.classList.remove("is-open");
      triggerBtn.setAttribute("aria-expanded", "false");
      triggerBtn.removeAttribute("aria-activedescendant");
      searchInput.removeAttribute("aria-activedescendant");
      if (opts && opts.restoreFocus) safeFocus(triggerBtn);
    }

    function selectEntry(entry) {
      if (!entry) return;
      currentFloorId = entry.messageId;
      if (typeof onSelectFloor === "function") onSelectFloor(entry.messageId);
      syncTriggerDisplay();
      closeDropdown({ restoreFocus: true });
    }

    function handlePickerKeydown(ev) {
      if (!ev) return;
      if (ev.key === "Escape") {
        if (isFloorOpen) {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          if (typeof ev.stopPropagation === "function") ev.stopPropagation();
          closeDropdown({ restoreFocus: true });
        }
        return;
      }
      if (!isFloorOpen) {
        if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          openDropdown();
        }
        return;
      }
      if (ev.key === "ArrowDown") {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (optionRefs.length > 0) {
          activeIndex = activeIndex < 0 ? 0 : Math.min(optionRefs.length - 1, activeIndex + 1);
          syncActiveOption(true);
        }
        return;
      }
      if (ev.key === "ArrowUp") {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (optionRefs.length > 0) {
          activeIndex = activeIndex <= 0 ? 0 : (activeIndex - 1);
          syncActiveOption(true);
        }
        return;
      }
      if (ev.key === "Enter") {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (typeof ev.stopPropagation === "function") ev.stopPropagation();
        if (activeIndex >= 0 && optionRefs[activeIndex]) {
          suppressEnterTriggerClick = true;
          if (suppressEnterTimer) clearTimeout(suppressEnterTimer);
          suppressEnterTimer = setTimeout(function () {
            suppressEnterTriggerClick = false;
            suppressEnterTimer = null;
          }, 150);
          selectEntry(optionRefs[activeIndex].entry);
        }
      }
    }

    function renderOptions(scrollSelected) {
      filteredEntries = filterFloorPickerEntries(floorEntries, searchQuery);
      const hasQuery = Boolean(String(searchQuery || "").trim());
      metaEl.textContent = hasQuery
        ? ("匹配 " + filteredEntries.length + " / " + floorEntries.length + " 楼")
        : ("共 " + floorEntries.length + " 楼");
      listEl.innerHTML = "";
      optionRefs = [];
      if (!filteredEntries.length) {
        activeIndex = -1;
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-floor-empty";
        emptyEl.textContent = floorEntries.length ? "未找到匹配的楼层" : "当前没有可写入的聊天楼层";
        listEl.appendChild(emptyEl);
        syncActiveOption(false);
        return;
      }
      const selIdx = filteredEntries.findIndex(function (e) { return e.messageId === currentFloorId; });
      activeIndex = selIdx !== -1 ? selIdx : 0;
      filteredEntries.forEach(function (entry) {
        const isSelected = entry.messageId === currentFloorId;
        const optBtn = hd.createElement("button");
        optBtn.type = "button";
        optBtn.className = "yd-floor-option" + (isSelected ? " is-selected" : "");
        optBtn.id = "yd-floor-opt-" + entry.messageId;
        optBtn.setAttribute("role", "option");
        optBtn.setAttribute("aria-selected", String(isSelected));
        optBtn.setAttribute("data-yd-floor-opt", String(entry.messageId));

        const headSpan = hd.createElement("span");
        headSpan.className = "yd-floor-opt-head";
        headSpan.textContent = "#" + entry.messageId + " · " + (entry.isUser ? "用户" : "AI") + " · D" + entry.depth + (entry.depth === 0 ? " 最新" : "");
        optBtn.appendChild(headSpan);

        if (entry.preview) {
          const prevSpan = hd.createElement("span");
          prevSpan.className = "yd-floor-opt-preview";
          prevSpan.textContent = entry.preview;
          optBtn.appendChild(prevSpan);
        }

        optBtn.addEventListener("click", function () {
          selectEntry(entry);
        });
        optBtn.addEventListener("keydown", handlePickerKeydown);
        listEl.appendChild(optBtn);
        optionRefs.push({ entry: entry, btn: optBtn });
      });
      syncActiveOption(Boolean(scrollSelected));
    }

    function openDropdown() {
      if (isFloorOpen) return;
      isFloorOpen = true;
      searchQuery = "";
      searchInput.value = "";
      picker.classList.add("is-open");
      dropdown.classList.add("is-open");
      triggerBtn.setAttribute("aria-expanded", "true");
      renderOptions(true);
      safeScrollIntoView(dropdown);
      shell.focusEl(searchInput);
    }

    triggerBtn.addEventListener("click", function (ev) {
      if (suppressEnterTriggerClick && (!ev || ev.detail === 0)) {
        suppressEnterTriggerClick = false;
        if (suppressEnterTimer) {
          clearTimeout(suppressEnterTimer);
          suppressEnterTimer = null;
        }
        return;
      }
      if (isFloorOpen) closeDropdown({ restoreFocus: false });
      else openDropdown();
    });
    triggerBtn.addEventListener("keydown", handlePickerKeydown);
    triggerBtn.addEventListener("keyup", function (ev) {
      if (ev && ev.key === "Enter" && suppressEnterTriggerClick) {
        setTimeout(function () {
          suppressEnterTriggerClick = false;
          if (suppressEnterTimer) {
            clearTimeout(suppressEnterTimer);
            suppressEnterTimer = null;
          }
        }, 0);
      }
    });
    searchInput.addEventListener("input", function () {
      searchQuery = searchInput.value;
      renderOptions(false);
    });
    searchInput.addEventListener("keydown", handlePickerKeydown);

    shell.backdrop.addEventListener("click", function (ev) {
      if (!isFloorOpen) return;
      const target = ev && ev.target;
      if (target && picker.contains(target)) return;
      closeDropdown({ restoreFocus: false });
    });

    syncTriggerDisplay();
    return {
      el: picker,
      handleEsc: function () {
        if (!isFloorOpen) return false;
        closeDropdown({ restoreFocus: true });
        return true;
      },
      destroy: function () {
        if (suppressEnterTimer) {
          clearTimeout(suppressEnterTimer);
          suppressEnterTimer = null;
        }
        suppressEnterTriggerClick = false;
      },
    };
  }

  function openMemoryModal(opts) {
    closeHelpPopover();
    closeMemoryModal();
    const mode = (opts && opts.mode) || "create";
    const isCreate = mode === "create";
    const isItemEdit = mode === "edit-item";
    const messages = (opts && Array.isArray(opts.messages)) ? opts.messages : [];

    let currentKind = (opts && opts.kind) || "notes";
    let selectedFloorId = (opts && typeof opts.messageId === "number") ? opts.messageId : -1;
    if (selectedFloorId < 0 && messages.length > 0) {
      for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        const isUsr = Boolean(msg && (msg.is_user || String(msg.role || "").toLowerCase() === "user"));
        if (!isUsr) {
          selectedFloorId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
          break;
        }
      }
      if (selectedFloorId < 0) {
        const lastMsg = messages[messages.length - 1];
        selectedFloorId = (lastMsg && typeof lastMsg.message_id === "number" && isFinite(lastMsg.message_id)) ? lastMsg.message_id : (messages.length - 1);
      }
    }

    const initItem = (opts && opts.item) || {
      category: MEMORY_NOTE_CATEGORIES[0] || DEFAULT_MEMORY_NOTE_CATEGORY,
      archived: false,
      text: "",
    };
    let currentCat = String(initItem.category || "").trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
    let currentArchived = Boolean(initItem.archived);

    const titleMap = {
      create: "新增楼层记忆",
      "edit-item": "编辑剧情笔记条目",
      "edit-block": currentKind === "summary" ? "编辑摘要小结" : (currentKind === "recap" ? "编辑分卷总结" : "编辑整块剧情笔记"),
    };

    const shell = createModalShell({
      title: titleMap[mode] || "编辑记忆",
      role: "dialog",
      modalKey: "memory-editor",
      onClose: function () {
        if (floorPickerCtrl && typeof floorPickerCtrl.destroy === "function") {
          floorPickerCtrl.destroy();
        }
        if (activeMemoryModal === controller) activeMemoryModal = null;
      },
    });
    const modalBody = shell.body;

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-memory-error", "true");
    errBanner.style.display = "none";
    modalBody.appendChild(errBanner);

    function setModalError(msg) {
      errBanner.textContent = msg || "";
      errBanner.style.display = msg ? "block" : "none";
      if (msg) {
        modalBody.scrollTop = 0;
        showToast(msg, true);
      }
    }

    let floorPickerCtrl = null;
    if (isCreate) {
      const metaCard = hd.createElement("div");
      metaCard.className = "yd-param-card";

      const kindChips = hd.createElement("div");
      kindChips.className = "yd-chips";
      const kindBtns = {};
      const kindDefs = [
        { key: "notes", label: "笔记 <notes>" },
        { key: "summary", label: "摘要 <summary>" },
        { key: "recap", label: "总结 <recap>" },
      ];
      kindDefs.forEach(function (kd) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-chip" + (currentKind === kd.key ? " is-active" : "");
        btn.setAttribute("data-yd-mem-kind-opt", kd.key);
        btn.textContent = kd.label;
        btn.addEventListener("click", function () {
          currentKind = kd.key;
          kindDefs.forEach(function (other) {
            kindBtns[other.key].classList.toggle("is-active", currentKind === other.key);
          });
          syncKindVisibility();
        });
        kindBtns[kd.key] = btn;
        kindChips.appendChild(btn);
      });
      metaCard.appendChild(createEditorField("记忆类型", kindChips));

      floorPickerCtrl = createFloorPickerControl(
        messages,
        selectedFloorId,
        function (nextFloorId) {
          selectedFloorId = nextFloorId;
        },
        shell
      );
      metaCard.appendChild(createEditorField("写入目标楼层", floorPickerCtrl.el));
      modalBody.appendChild(metaCard);
    }

    const contentCard = hd.createElement("div");
    contentCard.className = "yd-param-card";

    const noteControlsWrap = hd.createElement("div");
    noteControlsWrap.className = "yd-sec-stack";

    const catChipsWrap = hd.createElement("div");
    catChipsWrap.className = "yd-chips";
    const catInput = hd.createElement("input");
    catInput.type = "text";
    catInput.className = "yd-input";
    catInput.value = currentCat;
    catInput.placeholder = "自定义类别（留空为「" + DEFAULT_MEMORY_NOTE_CATEGORY + "」）";
    catInput.setAttribute("data-yd-mem-field", "category");

    const catBtns = {};
    function refreshCatButtons() {
      const trimmed = catInput.value.trim();
      MEMORY_NOTE_CATEGORIES.forEach(function (c) {
        if (catBtns[c]) catBtns[c].classList.toggle("is-active", trimmed === c);
      });
    }
    MEMORY_NOTE_CATEGORIES.forEach(function (c) {
      const cBtn = hd.createElement("button");
      cBtn.type = "button";
      cBtn.className = "yd-chip" + (currentCat === c ? " is-active" : "");
      cBtn.setAttribute("data-yd-mem-cat", c);
      cBtn.textContent = c;
      cBtn.addEventListener("click", function () {
        currentCat = c;
        catInput.value = c;
        refreshCatButtons();
      });
      catBtns[c] = cBtn;
      catChipsWrap.appendChild(cBtn);
    });
    catInput.addEventListener("input", function () {
      currentCat = catInput.value.trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
      refreshCatButtons();
    });

    const archLabel = hd.createElement("label");
    archLabel.className = "yd-check-item";
    const archChk = hd.createElement("input");
    archChk.type = "checkbox";
    archChk.checked = currentArchived;
    archChk.setAttribute("data-yd-mem-field", "archived");
    archChk.addEventListener("change", function () {
      currentArchived = Boolean(archChk.checked);
    });
    archLabel.appendChild(archChk);
    archLabel.appendChild(hd.createTextNode("标为已归档（不随后续对话发送给模型）"));

    noteControlsWrap.appendChild(createEditorField("笔记类别", catChipsWrap));
    noteControlsWrap.appendChild(createEditorField("类别名称", catInput));
    noteControlsWrap.appendChild(archLabel);
    contentCard.appendChild(noteControlsWrap);

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = mode === "edit-block" ? 7 : 4;
    textArea.value = isItemEdit
      ? String(initItem.text || "")
      : (mode === "edit-block" ? String((opts && opts.rawInner) || "") : "");
    textArea.placeholder = mode === "edit-block"
      ? "编辑内容（留空保存将从该楼层移除整块标签）"
      : "请输入记忆内容...";
    textArea.setAttribute("data-yd-mem-field", "content");
    const contentField = createEditorField("记忆正文", textArea);
    contentCard.appendChild(contentField);
    modalBody.appendChild(contentCard);

    function syncKindVisibility() {
      const showNoteFields = isItemEdit || (isCreate && currentKind === "notes");
      noteControlsWrap.style.display = showNoteFields ? "" : "none";
    }
    syncKindVisibility();

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-chip";
    cancelBtn.setAttribute("data-yd-action", "memory-cancel");
    cancelBtn.textContent = "取消";
    cancelBtn.addEventListener("click", shell.close);

    const saveMemBtn = hd.createElement("button");
    saveMemBtn.type = "button";
    saveMemBtn.className = "yd-btn-primary";
    saveMemBtn.setAttribute("data-yd-action", "memory-save");
    saveMemBtn.textContent = isCreate ? "写入楼层" : "保存修改";
    let saving = false;

    const expectedChatId = opts && ("chatId" in opts) ? opts.chatId : undefined;
    saveMemBtn.addEventListener("click", async function () {
      if (saving) return;
      const bodyVal = textArea.value.trim();
      if ((isCreate || isItemEdit) && !bodyVal) {
        setModalError("请填写记忆内容");
        return;
      }
      if (isCreate && (typeof selectedFloorId !== "number" || selectedFloorId < 0)) {
        setModalError("当前没有可写入的聊天楼层");
        return;
      }
      saving = true;
      saveMemBtn.disabled = true;
      try {
        const resolvedCat = catInput.value.trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
        currentCat = resolvedCat;
        if (isCreate) {
          const payloadText = currentKind === "notes"
            ? serializeNoteItemLine({ archived: currentArchived, category: resolvedCat, text: bodyVal })
            : bodyVal;
          await ctx.applyChatMemoryUpdate(selectedFloorId, function (raw) {
            return upsertMemoryBlockInText(raw, currentKind, payloadText, -1);
          }, "已将新记忆写入第 #" + selectedFloorId + " 楼", expectedChatId);
        } else if (isItemEdit) {
          const nextNote = { archived: currentArchived, category: resolvedCat, text: bodyVal };
          await ctx.applyChatMemoryUpdate(opts.messageId, function (raw) {
            return updateNoteItemInText(raw, opts.blockIndex, opts.itemIndex, nextNote);
          }, "已保存剧情笔记修改", expectedChatId);
        } else {
          await ctx.applyChatMemoryUpdate(opts.messageId, function (raw) {
            return upsertMemoryBlockInText(raw, currentKind, bodyVal, opts.blockIndex);
          }, bodyVal ? "已更新楼层记忆" : "已移除空白记忆标签", expectedChatId);
        }
        shell.close();
      } catch (err) {
        setModalError(err && err.message ? err.message : String(err));
      } finally {
        saving = false;
        saveMemBtn.disabled = false;
      }
    });

    rightBtns.appendChild(cancelBtn);
    rightBtns.appendChild(saveMemBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      close: shell.close,
      handleEsc: function () {
        return Boolean(floorPickerCtrl && floorPickerCtrl.handleEsc());
      },
    };
    activeMemoryModal = controller;
    shell.focusEl(textArea);
    return controller;
  }

  function openNoteItemModal(opts) {
    closeHelpPopover();
    closeMemoryModal();
    const mode = (opts && opts.mode) || "create";
    const isCreate = mode === "create";
    const initItem = (opts && opts.item) || {};
    let currentList = (opts && opts.listKey === "direction") ? "direction" : "pending";
    let currentLocked = Boolean(initItem.locked);
    const expectedChatId = opts && ("chatId" in opts) ? opts.chatId : undefined;

    const shell = createModalShell({
      title: isCreate ? "新增便笺条目" : "编辑便笺条目",
      role: "dialog",
      modalKey: "note-item-editor",
      onClose: function () {
        if (activeMemoryModal === controller) activeMemoryModal = null;
      },
    });
    const modalBody = shell.body;

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-note-error", "true");
    errBanner.style.display = "none";
    modalBody.appendChild(errBanner);

    function setErr(msg) {
      errBanner.textContent = msg || "";
      errBanner.style.display = msg ? "block" : "none";
      if (msg) showToast(msg, true);
    }

    const card = hd.createElement("div");
    card.className = "yd-param-card";

    const listChips = hd.createElement("div");
    listChips.className = "yd-chips";
    const listBtns = {};
    [
      { key: "pending", label: "待承接事项" },
      { key: "direction", label: "创作方向" },
    ].forEach(function (ld) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-chip" + (currentList === ld.key ? " is-active" : "");
      btn.setAttribute("data-yd-note-list-opt", ld.key);
      btn.textContent = ld.label;
      btn.addEventListener("click", function () {
        currentList = ld.key;
        Object.keys(listBtns).forEach(function (k) {
          listBtns[k].classList.toggle("is-active", k === currentList);
        });
      });
      listBtns[ld.key] = btn;
      listChips.appendChild(btn);
    });
    card.appendChild(createEditorField("所属栏目", listChips));

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = 4;
    textArea.value = isCreate ? "" : String(initItem.text || "");
    textArea.placeholder = "请输入单行条目内容（避免方括号与竖线）…";
    textArea.setAttribute("data-yd-note-field", "content");
    card.appendChild(createEditorField("条目内容", textArea));

    const lockLabel = hd.createElement("label");
    lockLabel.className = "yd-check-item";
    const lockChk = hd.createElement("input");
    lockChk.type = "checkbox";
    lockChk.checked = currentLocked;
    lockChk.setAttribute("data-yd-note-field", "locked");
    lockChk.addEventListener("change", function () {
      currentLocked = Boolean(lockChk.checked);
    });
    lockLabel.appendChild(lockChk);
    lockLabel.appendChild(hd.createTextNode("锁定（仅后台生效，防止模型自动修改或归档）"));
    card.appendChild(lockLabel);
    modalBody.appendChild(card);

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-chip";
    cancelBtn.textContent = "取消";
    cancelBtn.addEventListener("click", shell.close);

    const saveBtn = hd.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "yd-btn-primary";
    saveBtn.setAttribute("data-yd-action", "note-save");
    saveBtn.textContent = isCreate ? "添加条目" : "保存修改";
    let saving = false;

    saveBtn.addEventListener("click", async function () {
      if (saving) return;
      const bodyVal = normalizeNoteSingleLineText(textArea.value);
      if (!bodyVal) {
        setErr("请填写条目内容");
        return;
      }
      saving = true;
      saveBtn.disabled = true;
      try {
        const res = await ctx.mutateSessionNotes(function (store) {
          return isCreate
            ? addManualNote(store, currentList, bodyVal, currentLocked)
            : updateManualNote(store, initItem.id, currentList, bodyVal, currentLocked);
        }, { expectedChatId: expectedChatId, okToast: isCreate ? "已添加便笺条目" : "已保存便笺修改" });
        if (res && res.ok === false) {
          setErr(res.error || "保存失败");
          return;
        }
        shell.close();
      } catch (err) {
        setErr(err && err.message ? err.message : String(err));
      } finally {
        saving = false;
        saveBtn.disabled = false;
      }
    });

    rightBtns.appendChild(cancelBtn);
    rightBtns.appendChild(saveBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      close: shell.close,
      handleEsc: function () { return false; },
    };
    activeMemoryModal = controller;
    shell.focusEl(textArea);
    return controller;
  }

  function openVolumeModal(opts) {
    closeMemoryModal();
    const o = opts && typeof opts === "object" ? opts : {};
    const isCreate = (o.mode || "create") === "create";
    const initVol = o.volume && typeof o.volume === "object" ? o.volume : null;
    const messages = Array.isArray(o.messages) ? o.messages : [];
    const expectedChatId = ("chatId" in o) ? o.chatId : undefined;
    const keepRawFloors = (typeof o.keepRawFloors === "number" && isFinite(o.keepRawFloors)) ? Math.max(0, Math.floor(o.keepRawFloors)) : DEFAULT_MEMORY_DEPTH;
    const batchSize = normalizeVolumeBatchSize(o.batchSize);
    const scan = scanChatVolumes(messages);
    const lastId = messages.reduce(function (acc, m, idx) {
      const mid = (m && typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
      return mid > acc ? mid : acc;
    }, -1);
    const suggested = isCreate
      ? suggestNextVolumeRangeFromMessages(messages, keepRawFloors, batchSize)
      : {
          available: true,
          startFloor: (initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0)
            ? Math.min.apply(null, initVol.coveredMessageIds)
            : 0,
          endFloor: (initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0)
            ? Math.max.apply(null, initVol.coveredMessageIds)
            : Math.max(0, initVol ? initVol.messageId - 1 : lastId),
          title: initVol ? initVol.title : ("第 " + scan.nextVolumeSeq + " 卷"),
          unrolledCount: scan.unrolledFloors.length,
          reason: "",
        };

    const shell = createModalShell({
      title: isCreate ? "生成总结" : "编辑总结",
      role: "dialog",
      modalKey: "volume-editor",
      onClose: function () {
        if (activeMemoryModal === controller) activeMemoryModal = null;
      },
    });
    const modalBody = shell.body;

    const errBanner = hd.createElement("div");
    errBanner.className = "yd-error-banner";
    errBanner.setAttribute("data-yd-vol-error", "true");
    errBanner.style.display = "none";
    modalBody.appendChild(errBanner);

    function setErr(msg) {
      errBanner.textContent = msg || "";
      errBanner.style.display = msg ? "block" : "none";
      if (msg) showToast(msg, true);
    }

    const card = hd.createElement("div");
    card.className = "yd-param-card";

    const titleInput = hd.createElement("input");
    titleInput.type = "text";
    titleInput.className = "yd-input";
    titleInput.value = initVol ? String(initVol.title || "") : String(suggested.title || "第 1 卷");
    titleInput.placeholder = "例如：第 1 卷";
    titleInput.setAttribute("data-yd-vol-field", "title");
    card.appendChild(createEditorField("名称", titleInput));

    const rangeGrid = hd.createElement("div");
    rangeGrid.className = "yd-mem-range-grid";
    const startInput = hd.createElement("input");
    startInput.type = "number";
    startInput.min = "0";
    startInput.step = "1";
    startInput.className = "yd-input";
    startInput.value = String(suggested.startFloor >= 0 ? suggested.startFloor : 0);
    startInput.setAttribute("data-yd-vol-field", "startFloor");
    const endInput = hd.createElement("input");
    endInput.type = "number";
    endInput.min = "0";
    endInput.step = "1";
    endInput.className = "yd-input";
    const fallbackEnd = suggested.endFloor >= 0 ? suggested.endFloor : Math.max(0, lastId);
    endInput.value = String(Math.max(Number(startInput.value) || 0, fallbackEnd));
    endInput.setAttribute("data-yd-vol-field", "endFloor");
    rangeGrid.appendChild(createEditorField("起始楼层", startInput));
    rangeGrid.appendChild(createEditorField("截止楼层", endInput));
    if (isCreate || !initVol || !Array.isArray(initVol.coveredMessageIds) || initVol.coveredMessageIds.length === 0) {
      card.appendChild(rangeGrid);
    }

    const hintEl = hd.createElement("div");
    hintEl.className = "yd-field-hint";
    if (!isCreate && initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0) {
      hintEl.textContent = "本卷已关联 " + initVol.coveredMessageIds.length + " 条原楼层；修改正文不会改动原楼层位置。";
    } else if (lastId >= 0) {
      hintEl.textContent = "当前未总结可见 " + scan.unrolledFloors.length + " 楼（分层缓冲 " + keepRawFloors + " 楼）。保存后将作为独立总结楼层插入截止楼层之后。" + (suggested.reason ? (" " + suggested.reason) : "");
    } else {
      hintEl.textContent = "当前暂无可总结的楼层。";
    }
    card.appendChild(hintEl);

    const prevRefLabel = hd.createElement("label");
    prevRefLabel.className = "yd-check-item";
    const prevRefChk = hd.createElement("input");
    prevRefChk.type = "checkbox";
    prevRefChk.checked = true;
    prevRefChk.setAttribute("data-yd-vol-field", "includePrev");
    prevRefLabel.appendChild(prevRefChk);
    prevRefLabel.appendChild(hd.createTextNode("参考已有总结（只读衔接，不重写历史总结）"));
    card.appendChild(prevRefLabel);

    const genRow = hd.createElement("div");
    genRow.className = "yd-mem-vol-actions";
    const genBtn = hd.createElement("button");
    genBtn.type = "button";
    genBtn.className = "yd-btn-sm";
    genBtn.setAttribute("data-yd-action", "volume-generate");
    genBtn.textContent = isCreate ? "使用酒馆连接生成" : "重新生成总结";
    const genStatus = hd.createElement("span");
    genStatus.className = "yd-field-hint";
    genStatus.setAttribute("data-yd-vol-status", "true");
    genRow.appendChild(genBtn);
    genRow.appendChild(genStatus);
    card.appendChild(genRow);

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = 8;
    textArea.value = initVol ? String(initVol.text || "") : "";
    textArea.placeholder = "点击上方「使用酒馆连接生成」自动草拟，也可直接编辑或粘贴内容…";
    textArea.setAttribute("data-yd-vol-field", "content");
    card.appendChild(createEditorField("总结内容", textArea));

    const hideLabel = hd.createElement("label");
    hideLabel.className = "yd-check-item";
    const hideChk = hd.createElement("input");
    hideChk.type = "checkbox";
    hideChk.checked = true;
    hideChk.setAttribute("data-yd-vol-field", "hideFloors");
    hideLabel.appendChild(hideChk);
    hideLabel.appendChild(hd.createTextNode("保存后隐藏原楼层（保留存档，可在卡片随时恢复）"));
    if (isCreate) card.appendChild(hideLabel);
    modalBody.appendChild(card);

    function parseCurrentRange() {
      const s = Number(String(startInput.value || "").trim());
      const e = Number(String(endInput.value || "").trim());
      if (!isFinite(s) || !isFinite(e) || Math.floor(s) !== s || Math.floor(e) !== e || s < 0 || e < 0) {
        return { ok: false, error: "起止楼层必须是非负整数" };
      }
      if (e < s) {
        return { ok: false, error: "截止楼层不能小于起始楼层" };
      }
      return { ok: true, startFloor: s, endFloor: e };
    }

    function refreshHistoryRefVisibility() {
      const refLimit = !isCreate && initVol
        ? initVol.messageId
        : (parseCurrentRange().ok ? parseCurrentRange().startFloor : Number.MAX_SAFE_INTEGER);
      const hasHistory = scan.allRecapTexts.some(function (r) {
        if (initVol && r.messageId === initVol.messageId) return false;
        return r.messageId < refLimit;
      });
      prevRefLabel.style.display = hasHistory ? "" : "none";
    }

    startInput.addEventListener("input", refreshHistoryRefVisibility);
    endInput.addEventListener("input", refreshHistoryRefVisibility);
    refreshHistoryRefVisibility();

    let generating = false;
    let saving = false;

    genBtn.addEventListener("click", async function () {
      if (generating || saving) return;
      const genApi = resolveGenerateRawApi();
      if (!genApi) {
        setErr("当前环境未检测到 TavernHelper.generateRaw 接口");
        return;
      }
      let srcMsgs = [];
      let refLimit = Number.MAX_SAFE_INTEGER;
      if (!isCreate && initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0) {
        const idSet = {};
        initVol.coveredMessageIds.forEach(function (cid) { idSet[cid] = true; });
        const picked = messages.filter(function (m, idx) {
          const mid = (m && typeof m.message_id === "number" && isFinite(m.message_id)) ? Math.floor(m.message_id) : idx;
          return Boolean(idSet[mid]);
        });
        const minId = Math.min.apply(null, initVol.coveredMessageIds);
        const maxId = Math.max.apply(null, initVol.coveredMessageIds);
        srcMsgs = extractVolumeSourceMessages(picked, minId, maxId, { includeHidden: true });
        refLimit = initVol.messageId;
      } else {
        const range = parseCurrentRange();
        if (!range.ok) {
          setErr(range.error);
          return;
        }
        srcMsgs = extractVolumeSourceMessages(messages, range.startFloor, range.endFloor);
        refLimit = range.startFloor;
      }
      if (!srcMsgs.length) {
        setErr("所选范围内没有可用于总结的对话正文");
        return;
      }
      const historyVolumes = prevRefChk.checked
        ? scan.allRecapTexts.filter(function (r) {
          if (initVol && r.messageId === initVol.messageId) return false;
          return r.messageId < refLimit;
        })
        : [];
      const reqPayload = buildVolumeSummaryPrompt(srcMsgs, { historyVolumes: historyVolumes });

      setErr("");
      generating = true;
      genBtn.disabled = true;
      genStatus.textContent = "正在调用酒馆连接生成（参考 " + historyVolumes.length + " 卷前情 + " + srcMsgs.length + " 条原文）…";
      try {
        const rawRes = await Promise.resolve(genApi(reqPayload));
        const curChat = resolveActiveChatId();
        if (expectedChatId !== undefined && expectedChatId !== null && curChat.known && curChat.chatId !== expectedChatId) {
          setErr("生成期间聊天已切换，结果已丢弃");
          genStatus.textContent = "";
          return;
        }
        const outText = typeof rawRes === "string" ? rawRes.trim() : String(rawRes || "").trim();
        if (!outText) {
          setErr("返回内容为空，请重试");
          genStatus.textContent = "";
          return;
        }
        textArea.value = extractRecapInnerText(outText);
        genStatus.textContent = "已生成（" + textArea.value.length + " 字），确认后点击「保存总结」";
        showToast("已生成总结草稿，确认后保存");
      } catch (err) {
        setErr("生成失败：" + (err && err.message ? err.message : String(err)));
        genStatus.textContent = "";
      } finally {
        generating = false;
        genBtn.disabled = false;
      }
    });

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-chip";
    cancelBtn.textContent = "取消";
    cancelBtn.addEventListener("click", shell.close);

    const saveBtn = hd.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "yd-btn-primary";
    saveBtn.setAttribute("data-yd-action", "volume-save");
    saveBtn.textContent = isCreate ? "插入总结楼层" : "保存修改";

    saveBtn.addEventListener("click", async function () {
      if (saving || generating) return;
      const bodyVal = String(textArea.value || "").trim();
      if (!bodyVal) {
        setErr("请先生成或填写总结内容");
        return;
      }
      let startFloor = 0;
      let endFloor = 0;
      if (isCreate) {
        const range = parseCurrentRange();
        if (!range.ok) {
          setErr(range.error);
          return;
        }
        startFloor = range.startFloor;
        endFloor = range.endFloor;
      }
      const nextTitle = String(titleInput.value || "").replace(/[\r\n]+/g, " ").trim() || (initVol ? initVol.title : ("第 " + scan.nextVolumeSeq + " 卷"));
      saving = true;
      saveBtn.disabled = true;
      try {
        if (typeof o.onSave === "function") {
          const res = await Promise.resolve(o.onSave({
            mode: isCreate ? "create" : "edit",
            existingVolume: initVol,
            title: nextTitle,
            startFloor: startFloor,
            endFloor: endFloor,
            text: bodyVal,
            hideFloors: isCreate ? Boolean(hideChk.checked) : false,
            expectedChatId: expectedChatId,
          }));
          if (res && res.ok === false) {
            setErr(res.error || "保存总结失败");
            return;
          }
        }
        shell.close();
      } catch (err) {
        setErr(err && err.message ? err.message : String(err));
      } finally {
        saving = false;
        saveBtn.disabled = false;
      }
    });

    rightBtns.appendChild(cancelBtn);
    rightBtns.appendChild(saveBtn);
    shell.foot.appendChild(rightBtns);

    const controller = {
      close: shell.close,
      handleEsc: function () { return false; },
    };
    activeMemoryModal = controller;
    shell.focusEl(titleInput);
    return controller;
  }

  return {
    getActiveModal: function () { return activeMemoryModal; },
    closeMemoryModal: closeMemoryModal,
    openMemoryModal: openMemoryModal,
    openNoteItemModal: openNoteItemModal,
    openVolumeModal: openVolumeModal,
  };
}
