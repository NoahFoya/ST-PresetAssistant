import { buildFloorPickerEntries, composeTextWithKeywords, filterFloorPickerEntries, parseKeywordsHeader, upsertMemoryBlockInText } from "../../core/memory/index.js";

function createFloorMemoryModalHelpers(deps) {
  const { hd, ctx, ICON_SPECS, createStrokeIcon, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField, setActiveModal } = deps;
  let activeMemoryModal = null;
  function trackModal(shell) { activeMemoryModal = shell; if (setActiveModal) setActiveModal(shell); }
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
    const messages = (opts && Array.isArray(opts.messages)) ? opts.messages : [];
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

    const parsedInit = isCreate
      ? { keywords: [], body: "" }
      : parseKeywordsHeader(String((opts && opts.rawInner) || ""));

    const shell = createModalShell({
      title: isCreate ? "新增摘要" : ("编辑摘要 · #" + (opts && opts.messageId)),
      role: "dialog",
      modalKey: "memory-editor",
      onClose: function () {
        if (floorPickerCtrl && typeof floorPickerCtrl.destroy === "function") {
          floorPickerCtrl.destroy();
        }
        if (activeMemoryModal === controller) { activeMemoryModal = null; if (setActiveModal) setActiveModal(null); }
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

    const kwCtrl = createKeywordsField(hd, {
      initialKeywords: parsedInit.keywords,
      existingKeywords: (opts && opts.existingKeywords) || [],
      attrName: "data-yd-mem-field",
      attrValue: "keywords",
    });
    contentCard.appendChild(kwCtrl.el);

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = isCreate ? 5 : 7;
    textArea.value = parsedInit.body;
    textArea.placeholder = isCreate
      ? "请输入摘要内容..."
      : "编辑摘要内容（留空保存将从该楼层移除摘要）";
    textArea.setAttribute("data-yd-mem-field", "content");
    const contentField = createEditorField("摘要内容", textArea);
    contentCard.appendChild(contentField);
    modalBody.appendChild(contentCard);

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
      const keywords = kwCtrl.getKeywords();
      if (isCreate && !bodyVal) {
        setModalError("请填写摘要内容");
        return;
      }
      if (isCreate && (typeof selectedFloorId !== "number" || selectedFloorId < 0)) {
        setModalError("当前没有可写入的聊天楼层");
        return;
      }
      saving = true;
      saveMemBtn.disabled = true;
      try {
        const composed = bodyVal ? composeTextWithKeywords(keywords, bodyVal) : "";
        if (isCreate) {
          await ctx.applyChatMemoryUpdate(selectedFloorId, function (raw) {
            return upsertMemoryBlockInText(raw, "summary", composed, -1);
          }, "已将新摘要写入第 #" + selectedFloorId + " 楼", expectedChatId);
        } else {
          await ctx.applyChatMemoryUpdate(opts.messageId, function (raw) {
            return upsertMemoryBlockInText(raw, "summary", composed, opts.blockIndex);
          }, composed ? "已更新摘要" : "已移除空白摘要", expectedChatId);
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
    trackModal(controller);
    shell.focusEl(textArea);
    return controller;
  }

  return { createFloorPickerControl: createFloorPickerControl, openMemoryModal: openMemoryModal };
}
export { createFloorMemoryModalHelpers };
