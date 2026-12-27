import { buildFloorPickerEntries, composeTextWithKeywords, extractFloorPreviewText, filterFloorPickerEntries, formatFloorDisplayTag, parseKeywordsHeader, upsertMemoryBlockInText } from "../../core/memory/index.js";
import { loadMemoryPrefs } from "../../host/adapters.js";

function createFloorMemoryModalHelpers(deps) {
  const { hd, ctx, ICON_SPECS, createStrokeIcon, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField, setActiveModal } = deps;
  let activeMemoryModal = null;
  let pickerSeq = 0;
  function trackModal(shell) { activeMemoryModal = shell; if (setActiveModal) setActiveModal(shell); }
  function createFloorPickerControl(messages, initialFloorId, onSelectFloor, shell, pickerOpts) {
    const opts = pickerOpts && typeof pickerOpts === "object" ? pickerOpts : {};
    const floorDisplayMode = (opts.floorDisplayMode === "depth" || opts.floorDisplayMode === "floor")
      ? opts.floorDisplayMode
      : (loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor");
    let floorEntries = Array.isArray(opts.entries) ? opts.entries.slice() : buildFloorPickerEntries(messages, { floorDisplayMode: floorDisplayMode });
    let currentFloorId = (typeof initialFloorId === "number" && isFinite(initialFloorId)) ? initialFloorId : -1;
    let isFloorOpen = false;
    let searchQuery = "";
    let filteredEntries = floorEntries.slice();
    let activeIndex = -1;
    let optionRefs = [];
    let suppressEnterTriggerClick = false;
    let suppressEnterTimer = null;
    pickerSeq += 1;
    const listId = "yd-floor-picker-list-" + pickerSeq;
    const placeholderText = opts.placeholderText || "当前没有可选楼层";
    const fieldAttr = opts.fieldAttr || "data-yd-mem-field";
    const fieldValue = opts.fieldValue || "floor";
    const ariaLabel = opts.ariaLabel || "写入目标楼层";
    const searchPlaceholder = opts.searchPlaceholder || "搜楼层编号或内容…";
    const emptyText = opts.emptyText || (floorEntries.length ? "未找到匹配的楼层" : "当前没有可写入的聊天楼层");

    const picker = hd.createElement("div");
    picker.className = "yd-floor-picker";
    picker.setAttribute(fieldAttr, fieldValue);

    const triggerBtn = hd.createElement("button");
    triggerBtn.type = "button";
    triggerBtn.className = "yd-floor-trigger";
    triggerBtn.setAttribute("role", "combobox");
    triggerBtn.setAttribute("aria-haspopup", "listbox");
    triggerBtn.setAttribute("aria-expanded", "false");
    triggerBtn.setAttribute("aria-controls", listId);
    triggerBtn.setAttribute("aria-label", ariaLabel);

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
    searchInput.placeholder = searchPlaceholder;
    searchInput.setAttribute("aria-label", "筛选" + ariaLabel);

    const metaEl = hd.createElement("div");
    metaEl.className = "yd-floor-meta";

    const listEl = hd.createElement("div");
    listEl.id = listId;
    listEl.className = "yd-floor-list";
    listEl.setAttribute("role", "listbox");
    listEl.setAttribute("aria-label", ariaLabel + "列表");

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
        triggerText.textContent = placeholderText;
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
        ? ("匹配 " + filteredEntries.length + " / " + floorEntries.length + " 层")
        : ("共 " + floorEntries.length + " 层");
      listEl.innerHTML = "";
      optionRefs = [];
      if (!filteredEntries.length) {
        activeIndex = -1;
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-floor-empty";
        emptyEl.textContent = floorEntries.length ? "未找到匹配的楼层" : emptyText;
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
        optBtn.id = listId + "-opt-" + entry.messageId;
        optBtn.setAttribute("role", "option");
        optBtn.setAttribute("aria-selected", String(isSelected));
        optBtn.setAttribute("data-yd-floor-opt", String(entry.messageId));

        const headRow = hd.createElement("span");
        headRow.className = "yd-floor-opt-head-row";
        const headSpan = hd.createElement("span");
        headSpan.className = "yd-floor-opt-head";
        const roleText = entry.senderName || (entry.isUser ? "用户" : "AI");
        const idTag = formatFloorDisplayTag(entry.messageId, entry.depth, entry.isHidden, floorDisplayMode, {
          showLatest: true,
          hiddenLabel: "未计深度",
        });
        headSpan.textContent = idTag + " · " + roleText;
        headRow.appendChild(headSpan);
        if (entry.badge) {
          const badgeEl = hd.createElement("span");
          badgeEl.className = "yd-floor-opt-badge" + (entry.badgeTone === "warn" ? " is-warn" : "");
          badgeEl.textContent = entry.badge;
          headRow.appendChild(badgeEl);
        }
        optBtn.appendChild(headRow);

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
      if (typeof opts.onOpen === "function") opts.onOpen();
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
      getValue: function () { return currentFloorId; },
      getSelectedEntry: function () {
        return floorEntries.find(function (e) { return e.messageId === currentFloorId; }) || null;
      },
      setValue: function (nextId) {
        currentFloorId = (typeof nextId === "number" && isFinite(nextId)) ? nextId : -1;
        syncTriggerDisplay();
        if (isFloorOpen) renderOptions(false);
      },
      setEntries: function (nextEntries, nextId) {
        floorEntries = Array.isArray(nextEntries) ? nextEntries.slice() : [];
        if (nextId !== undefined) {
          currentFloorId = (typeof nextId === "number" && isFinite(nextId)) ? nextId : -1;
        } else if (currentFloorId >= 0 && !floorEntries.some(function (e) { return e.messageId === currentFloorId; })) {
          currentFloorId = -1;
        }
        syncTriggerDisplay();
        if (isFloorOpen) renderOptions(false);
      },
      close: function () {
        closeDropdown({ restoreFocus: false });
      },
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
    const lockFloor = Boolean(isCreate && opts && opts.lockFloor && typeof opts.messageId === "number" && opts.messageId >= 0);
    const messages = (opts && Array.isArray(opts.messages)) ? opts.messages : [];
    const floorDisplayMode = loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor";
    const candidateEntries = buildFloorPickerEntries(messages, { floorDisplayMode: floorDisplayMode });
    let selectedFloorId = (opts && typeof opts.messageId === "number") ? opts.messageId : -1;
    let selectedFingerprint = (opts && opts.fingerprint) || null;
    if (isCreate && selectedFloorId < 0 && candidateEntries.length > 0) {
      const preferredAi = candidateEntries.find(function (e) { return !e.isHidden && !e.isUser; });
      const preferredVis = candidateEntries.find(function (e) { return !e.isHidden; });
      const picked = preferredAi || preferredVis || candidateEntries[0];
      selectedFloorId = picked.messageId;
      selectedFingerprint = picked.fingerprint || null;
    } else if (isCreate && !selectedFingerprint && selectedFloorId >= 0) {
      const matched = candidateEntries.find(function (e) { return e.messageId === selectedFloorId; });
      if (matched) selectedFingerprint = matched.fingerprint || null;
    }

    const parsedInit = isCreate
      ? { keywords: [], body: "" }
      : parseKeywordsHeader(String((opts && opts.rawInner) || ""));

    const editTitleLabel = (opts && opts.floorDisplayLabel) ? opts.floorDisplayLabel : ("#" + (opts && opts.messageId));
    const shell = createModalShell({
      title: isCreate ? "新增摘要" : ("编辑摘要 · " + editTitleLabel),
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

      if (lockFloor) {
        const matched = candidateEntries.find(function (e) { return e.messageId === selectedFloorId; });
        const lockedBox = hd.createElement("div");
        lockedBox.className = "yd-floor-locked-box";
        lockedBox.setAttribute("data-yd-mem-locked-floor", String(selectedFloorId));
        if (matched) {
          const idTag = formatFloorDisplayTag(matched.messageId, matched.depth, matched.isHidden, floorDisplayMode, {
            showLatest: true,
            hiddenLabel: "未计深度",
          });
          const headText = idTag + " · " + (matched.senderName || (matched.isUser ? "用户" : "AI"));
          const prevText = matched.preview || extractFloorPreviewText("", 28);
          lockedBox.textContent = prevText ? (headText + " — " + prevText) : headText;
        } else {
          lockedBox.textContent = "#" + selectedFloorId;
        }
        metaCard.appendChild(createEditorField("目标楼层", lockedBox));
      } else {
        floorPickerCtrl = createFloorPickerControl(
          messages,
          selectedFloorId,
          function (nextFloorId) {
            selectedFloorId = nextFloorId;
            const picked = floorPickerCtrl ? floorPickerCtrl.getSelectedEntry() : null;
            selectedFingerprint = picked ? (picked.fingerprint || null) : null;
          },
          shell,
          { entries: candidateEntries }
        );
        metaCard.appendChild(createEditorField("写入目标楼层", floorPickerCtrl.el));
      }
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
    cancelBtn.className = "yd-btn-secondary";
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
          }, "已将新摘要写入 #" + selectedFloorId + " 层", expectedChatId, selectedFingerprint);
        } else {
          await ctx.applyChatMemoryUpdate(opts.messageId, function (raw) {
            return upsertMemoryBlockInText(raw, "summary", composed, opts.blockIndex);
          }, composed ? "已更新摘要" : "已移除空白摘要", expectedChatId, opts && opts.fingerprint);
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
