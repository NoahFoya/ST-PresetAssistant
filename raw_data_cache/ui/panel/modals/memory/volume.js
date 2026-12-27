import { DEFAULT_MEMORY_DEPTH } from "../../core/constants.js";
import { buildVolumeProfileRequest, buildVolumeRangeCandidates, buildVolumeSummaryPrompt, extractFloorPreviewText, extractRecapInnerText, extractVolumeSourceMessages, formatFloorDisplayTag, formatVolumeApiSummary, formatVolumePromptPreview, getMsgFloorId, getMsgRawText, normalizeVolumeApiConfig, normalizeVolumeBatchSize, parseKeywordsHeader, scanChatVolumes, summarizeVolumeRangeSelection } from "../../core/memory/index.js";
import { collectVolumeHostContext, executeVolumeSummaryGeneration, loadMemoryPrefs, resolveActiveChatId } from "../../host/adapters.js";

function createVolumeModalOpener(deps) {
  const { hd, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField, copyTextToClipboard, trackModal, clearModal, createFloorPickerControl } = deps;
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
    const hasFixedCovered = Boolean(!isCreate && initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0);
    const floorDisplayMode = loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor";
    const rangePool = buildVolumeRangeCandidates(messages, keepRawFloors, { floorDisplayMode: floorDisplayMode });
    const allCandidates = rangePool.candidates;
    let startId = -1;
    let endId = -1;
    if (!hasFixedCovered && rangePool.eligibleCount > 0) {
      const takeCount = Math.min(rangePool.eligibleCount, batchSize);
      startId = allCandidates[0].messageId;
      endId = allCandidates[takeCount - 1].messageId;
    }

    let generating = false;
    let saving = false;
    let modalClosed = false;
    let cancelActiveGen = null;
    let cancelledByUser = false;
    let startPickerCtrl = null;
    let endPickerCtrl = null;

    const shell = createModalShell({
      title: isCreate ? "生成总结" : "编辑总结",
      role: "dialog",
      modalKey: "volume-editor",
      onClose: function () {
        modalClosed = true;
        if (startPickerCtrl && typeof startPickerCtrl.destroy === "function") startPickerCtrl.destroy();
        if (endPickerCtrl && typeof endPickerCtrl.destroy === "function") endPickerCtrl.destroy();
        if (generating && typeof cancelActiveGen === "function") {
          try { cancelActiveGen(); } catch (e) {}
        }
        clearModal(controller);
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
    titleInput.value = initVol ? String(initVol.title || "") : ("第 " + scan.nextVolumeSeq + " 卷");
    titleInput.placeholder = "例如：第 1 卷";
    titleInput.setAttribute("data-yd-vol-field", "title");
    card.appendChild(createEditorField("名称", titleInput));

    const hintEl = hd.createElement("div");
    hintEl.className = "yd-field-hint";

    function getEndCandidates(curStartId) {
      if (typeof curStartId === "number" && curStartId >= 0) {
        return allCandidates.filter(function (c) { return c.messageId >= curStartId; });
      }
      return allCandidates.slice();
    }

    function getCurrentSelection() {
      return summarizeVolumeRangeSelection(messages, allCandidates, startId, endId);
    }

    function updateRangeHint() {
      if (hasFixedCovered) {
        const sortedIds = initVol.coveredMessageIds.slice().sort(function (a, b) { return a - b; });
        const msgById = {};
        messages.forEach(function (m, idx) {
          msgById[getMsgFloorId(m, idx)] = m;
        });
        const firstMsg = msgById[sortedIds[0]];
        const lastMsg = msgById[sortedIds[sortedIds.length - 1]];
        const firstPrev = firstMsg ? extractFloorPreviewText(getMsgRawText(firstMsg), 16) : "";
        const lastPrev = lastMsg ? extractFloorPreviewText(getMsgRawText(lastMsg), 16) : "";
        const rangeText = (firstPrev || lastPrev)
          ? ("（起：" + (firstPrev || ("#" + sortedIds[0])) + " → 止：" + (lastPrev || ("#" + sortedIds[sortedIds.length - 1])) + "）")
          : "";
        hintEl.textContent = "已关联 " + sortedIds.length + " 条原对话" + rangeText + "；修改正文不影响原楼层位置。";
        return;
      }
      if (!allCandidates.length) {
        hintEl.textContent = "当前没有未总结的可见对话楼层。";
        return;
      }
      const sel = getCurrentSelection();
      if (!sel.valid) {
        if (startId < 0 && endId < 0 && rangePool.eligibleCount === 0) {
          hintEl.textContent = "当前未总结的 " + rangePool.totalUnrolled + " 层均在最近保留层内，请手动选择起止消息或点上方快捷按钮。";
        } else {
          hintEl.textContent = "请同时选择「开始于」与「结束于」消息以确定总结区间。";
        }
        return;
      }
      const startTag = formatFloorDisplayTag(sel.startId, sel.startEntry ? sel.startEntry.depth : -1, false, floorDisplayMode);
      const endTag = formatFloorDisplayTag(sel.endId, sel.endEntry ? sel.endEntry.depth : -1, false, floorDisplayMode);
      const parts = [
        "已选 " + sel.includedCount + " 条对话（" + startTag + " 至 " + endTag + "），保存后插在所选末尾之后",
      ];
      if (sel.skippedCount > 0) parts.push("自动跳过 " + sel.skippedCount + " 条已隐藏/总结层");
      if (sel.keepWindowOverlapCount > 0) parts.push("含保留层内 " + sel.keepWindowOverlapCount + " 层");
      hintEl.textContent = parts.join(" · ");
    }

    function applyRangeSelection(nextStart, nextEnd) {
      startId = (typeof nextStart === "number" && isFinite(nextStart)) ? nextStart : -1;
      endId = (typeof nextEnd === "number" && isFinite(nextEnd)) ? nextEnd : -1;
      if (startPickerCtrl) startPickerCtrl.setValue(startId);
      if (endPickerCtrl) endPickerCtrl.setEntries(getEndCandidates(startId), endId);
      updateRangeHint();
      refreshHistoryRefVisibility();
    }

    if (!hasFixedCovered) {
      if (allCandidates.length > 0) {
        const quickRow = hd.createElement("div");
        quickRow.className = "yd-mem-vol-quick";
        const batchTake = rangePool.eligibleCount > 0 ? Math.min(rangePool.eligibleCount, batchSize) : batchSize;
        const quickBatchBtn = hd.createElement("button");
        quickBatchBtn.type = "button";
        quickBatchBtn.className = "yd-mini-link";
        quickBatchBtn.setAttribute("data-yd-action", "vol-quick-batch");
        quickBatchBtn.textContent = "待总结前 " + batchTake + " 层";
        quickBatchBtn.disabled = rangePool.eligibleCount <= 0;
        quickBatchBtn.addEventListener("click", function () {
          if (rangePool.eligibleCount <= 0) return;
          const cnt = Math.min(rangePool.eligibleCount, batchSize);
          applyRangeSelection(allCandidates[0].messageId, allCandidates[cnt - 1].messageId);
        });
        quickRow.appendChild(quickBatchBtn);

        const quickEligBtn = hd.createElement("button");
        quickEligBtn.type = "button";
        quickEligBtn.className = "yd-mini-link";
        quickEligBtn.setAttribute("data-yd-action", "vol-quick-eligible");
        quickEligBtn.textContent = "全部待总结 (" + rangePool.eligibleCount + ")";
        quickEligBtn.disabled = rangePool.eligibleCount <= 0;
        quickEligBtn.addEventListener("click", function () {
          if (rangePool.eligibleCount <= 0) return;
          applyRangeSelection(allCandidates[0].messageId, allCandidates[rangePool.eligibleCount - 1].messageId);
        });
        quickRow.appendChild(quickEligBtn);

        if (rangePool.totalUnrolled > rangePool.eligibleCount) {
          const quickAllBtn = hd.createElement("button");
          quickAllBtn.type = "button";
          quickAllBtn.className = "yd-mini-link";
          quickAllBtn.setAttribute("data-yd-action", "vol-quick-all-unrolled");
          quickAllBtn.textContent = "全部未总结 (" + rangePool.totalUnrolled + ")";
          quickAllBtn.addEventListener("click", function () {
            applyRangeSelection(allCandidates[0].messageId, allCandidates[allCandidates.length - 1].messageId);
          });
          quickRow.appendChild(quickAllBtn);
        }
        card.appendChild(quickRow);
      }

      const rangeStack = hd.createElement("div");
      rangeStack.className = "yd-mem-range-stack";
      startPickerCtrl = createFloorPickerControl(
        messages,
        startId,
        function (nextId) {
          startId = nextId;
          const nextEndPool = getEndCandidates(startId);
          if (endId >= 0 && endId < startId) {
            endId = startId;
          }
          if (endPickerCtrl) endPickerCtrl.setEntries(nextEndPool, endId);
          updateRangeHint();
          refreshHistoryRefVisibility();
        },
        shell,
        {
          entries: allCandidates,
          floorDisplayMode: floorDisplayMode,
          fieldAttr: "data-yd-vol-field",
          fieldValue: "startFloor",
          ariaLabel: "起始消息",
          placeholderText: "请选择起始消息",
          searchPlaceholder: "搜发言者、编号或正文…",
          emptyText: "当前没有未总结的可见对话",
          onOpen: function () { if (endPickerCtrl) endPickerCtrl.close(); },
        }
      );
      endPickerCtrl = createFloorPickerControl(
        messages,
        endId,
        function (nextId) {
          endId = nextId;
          updateRangeHint();
        },
        shell,
        {
          entries: getEndCandidates(startId),
          floorDisplayMode: floorDisplayMode,
          fieldAttr: "data-yd-vol-field",
          fieldValue: "endFloor",
          ariaLabel: "结束消息",
          placeholderText: "请选择结束消息",
          searchPlaceholder: "搜发言者、编号或正文…",
          emptyText: "当前没有可选的结束消息",
          onOpen: function () { if (startPickerCtrl) startPickerCtrl.close(); },
        }
      );
      rangeStack.appendChild(createEditorField("开始于", startPickerCtrl.el));
      rangeStack.appendChild(createEditorField("结束于", endPickerCtrl.el));
      card.appendChild(rangeStack);
    }
    card.appendChild(hintEl);

    const initMemPrefs = loadMemoryPrefs();
    const prevRefLabel = hd.createElement("label");
    prevRefLabel.className = "yd-check-item";
    const prevRefChk = hd.createElement("input");
    prevRefChk.type = "checkbox";
    prevRefChk.checked = Boolean(initMemPrefs.summaryContext && initMemPrefs.summaryContext.historyVolumes);
    prevRefChk.setAttribute("data-yd-vol-field", "includePrev");
    prevRefLabel.appendChild(prevRefChk);
    prevRefLabel.appendChild(hd.createTextNode("参考已有总结"));
    card.appendChild(prevRefLabel);

    const genRow = hd.createElement("div");
    genRow.className = "yd-mem-vol-actions";
    const genBtn = hd.createElement("button");
    genBtn.type = "button";
    genBtn.className = "yd-btn-sm";
    genBtn.setAttribute("data-yd-action", "volume-generate");
    genBtn.textContent = isCreate ? "生成总结" : "重新生成总结";
    const previewBtn = hd.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "yd-btn-secondary";
    previewBtn.setAttribute("data-yd-action", "volume-preview-prompt");
    previewBtn.textContent = "提示词预览";
    const cancelGenBtn = hd.createElement("button");
    cancelGenBtn.type = "button";
    cancelGenBtn.className = "yd-btn-danger";
    cancelGenBtn.setAttribute("data-yd-action", "volume-cancel-gen");
    cancelGenBtn.textContent = "取消生成";
    cancelGenBtn.style.display = "none";
    const genStatus = hd.createElement("span");
    genStatus.className = "yd-field-hint";
    genStatus.setAttribute("data-yd-vol-status", "true");
    genStatus.textContent = "当前 API：" + formatVolumeApiSummary(initMemPrefs.summaryApi);
    genRow.appendChild(genBtn);
    genRow.appendChild(previewBtn);
    genRow.appendChild(cancelGenBtn);
    genRow.appendChild(genStatus);
    card.appendChild(genRow);

    const previewBox = hd.createElement("div");
    previewBox.setAttribute("data-yd-vol-preview-box", "true");
    previewBox.style.display = "none";
    const previewHead = hd.createElement("div");
    previewHead.className = "yd-pref-row-inline";
    previewHead.style.marginBottom = "5px";
    const previewMeta = hd.createElement("span");
    previewMeta.className = "yd-field-hint";
    previewMeta.setAttribute("data-yd-vol-preview-meta", "true");
    const previewBtns = hd.createElement("div");
    previewBtns.className = "yd-mem-vol-actions";
    const previewCopyBtn = hd.createElement("button");
    previewCopyBtn.type = "button";
    previewCopyBtn.className = "yd-mini-link";
    previewCopyBtn.setAttribute("data-yd-action", "volume-preview-copy");
    previewCopyBtn.textContent = "复制";
    const previewCloseBtn = hd.createElement("button");
    previewCloseBtn.type = "button";
    previewCloseBtn.className = "yd-mini-link";
    previewCloseBtn.setAttribute("data-yd-action", "volume-preview-close");
    previewCloseBtn.textContent = "收起";
    previewBtns.appendChild(previewCopyBtn);
    previewBtns.appendChild(previewCloseBtn);
    previewHead.appendChild(previewMeta);
    previewHead.appendChild(previewBtns);
    const previewPre = hd.createElement("pre");
    previewPre.className = "yd-mem-preview-pre";
    previewPre.style.maxHeight = "220px";
    previewPre.style.overflowY = "auto";
    previewPre.setAttribute("data-yd-vol-preview-pre", "true");
    previewBox.appendChild(previewHead);
    previewBox.appendChild(previewPre);
    card.appendChild(previewBox);
    let lastPreviewText = "";

    const kwCtrl = createKeywordsField(hd, {
      initialKeywords: initVol && Array.isArray(initVol.keywords) ? initVol.keywords : [],
      existingKeywords: Array.isArray(o.existingKeywords) ? o.existingKeywords : [],
      attrName: "data-yd-vol-field",
      attrValue: "keywords",
    });
    card.appendChild(kwCtrl.el);

    const textArea = hd.createElement("textarea");
    textArea.className = "yd-textarea";
    textArea.rows = 8;
    textArea.value = initVol ? String(initVol.text || "") : "";
    textArea.placeholder = "点击上方「生成总结」自动草拟，也可直接编辑或粘贴内容…";
    textArea.setAttribute("data-yd-vol-field", "content");
    card.appendChild(createEditorField("总结内容", textArea));

    const hideLabel = hd.createElement("label");
    hideLabel.className = "yd-check-item";
    const hideChk = hd.createElement("input");
    hideChk.type = "checkbox";
    hideChk.checked = true;
    hideChk.setAttribute("data-yd-vol-field", "hideFloors");
    hideLabel.appendChild(hideChk);
    hideLabel.appendChild(hd.createTextNode("保存后隐藏原楼层（可随时恢复）"));
    if (isCreate) card.appendChild(hideLabel);
    modalBody.appendChild(card);

    function refreshHistoryRefVisibility() {
      const refLimit = !isCreate && initVol
        ? initVol.messageId
        : (startId >= 0 ? startId : Number.MAX_SAFE_INTEGER);
      const hasHistory = scan.allRecapTexts.some(function (r) {
        if (initVol && r.messageId === initVol.messageId) return false;
        return r.messageId < refLimit;
      });
      prevRefLabel.style.display = hasHistory ? "" : "none";
    }

    updateRangeHint();
    refreshHistoryRefVisibility();

    cancelGenBtn.addEventListener("click", function () {
      if (!generating || typeof cancelActiveGen !== "function") return;
      cancelledByUser = true;
      cancelGenBtn.disabled = true;
      genStatus.textContent = "正在取消生成…";
      try { cancelActiveGen(); } catch (e) {}
      genStatus.textContent = "已取消生成";
    });

    async function prepareVolumeRequest(opts) {
      const pOpts = opts && typeof opts === "object" ? opts : {};
      let srcMsgs = [];
      let refLimit = Number.MAX_SAFE_INTEGER;
      if (hasFixedCovered) {
        const idSet = {};
        initVol.coveredMessageIds.forEach(function (cid) { idSet[cid] = true; });
        const picked = messages.filter(function (m, idx) {
          const mid = getMsgFloorId(m, idx);
          return Boolean(idSet[mid]);
        });
        const minId = Math.min.apply(null, initVol.coveredMessageIds);
        const maxId = Math.max.apply(null, initVol.coveredMessageIds);
        srcMsgs = extractVolumeSourceMessages(picked, minId, maxId, { includeHidden: true });
        refLimit = initVol.messageId;
      } else {
        const sel = getCurrentSelection();
        if (!sel.valid) {
          throw new Error("请先选择「开始于」与「结束于」消息确定总结范围");
        }
        const idSet = {};
        sel.selectedTargets.forEach(function (c) { idSet[c.messageId] = true; });
        const picked = messages.filter(function (m, idx) {
          return Boolean(idSet[getMsgFloorId(m, idx)]);
        });
        srcMsgs = extractVolumeSourceMessages(picked, sel.startId, sel.endId);
        refLimit = sel.startId;
      }
      if (!srcMsgs.length) {
        throw new Error("所选范围内没有可用于总结的对话正文");
      }
      const memPrefs = loadMemoryPrefs();
      const effectiveCtxCfg = Object.assign({}, memPrefs.summaryContext, {
        historyVolumes: Boolean(prevRefChk.checked),
      });
      const historyVolumes = prevRefChk.checked
        ? scan.allRecapTexts.filter(function (r) {
          if (initVol && r.messageId === initVol.messageId) return false;
          return r.messageId < refLimit;
        })
        : [];
      const hostContext = await collectVolumeHostContext(srcMsgs, effectiveCtxCfg);
      const buildOpts = {
        historyVolumes: historyVolumes,
        contextConfig: effectiveCtxCfg,
        hostContext: hostContext,
        summaryPrompt: memPrefs.summaryPrompt,
      };
      if (!pOpts.forPreview) {
        buildOpts.apiConfig = memPrefs.summaryApi;
      }
      const reqPayload = Object.assign({}, buildVolumeSummaryPrompt(srcMsgs, buildOpts));
      if (!pOpts.forPreview && normalizeVolumeApiConfig(memPrefs.summaryApi).mode === "profile") {
        buildVolumeProfileRequest(memPrefs.summaryApi, reqPayload);
      }
      return {
        reqPayload: reqPayload,
        srcMsgs: srcMsgs,
        historyVolumes: historyVolumes,
        memPrefs: memPrefs,
      };
    }

    previewCloseBtn.addEventListener("click", function () {
      previewBox.style.display = "none";
    });
    previewCopyBtn.addEventListener("click", async function () {
      if (!lastPreviewText || typeof copyTextToClipboard !== "function") return;
      const ok = await copyTextToClipboard(lastPreviewText);
      showToast(ok ? "已复制提示词预览" : "复制失败", !ok);
    });
    previewBtn.addEventListener("click", async function () {
      if (generating || previewBtn.disabled) return;
      previewBtn.disabled = true;
      setErr("");
      try {
        const prepared = await prepareVolumeRequest({ forPreview: true });
        if (modalClosed) return;
        const formatted = formatVolumePromptPreview(prepared.reqPayload);
        lastPreviewText = formatted.text;
        previewMeta.textContent = "实际提示词预览 · " + formatted.messageCount + " 条消息 · " + formatted.charCount + " 字";
        previewPre.textContent = formatted.text;
        previewBox.style.display = "";
      } catch (err) {
        if (!modalClosed) setErr(err && err.message ? err.message : String(err));
      } finally {
        previewBtn.disabled = false;
      }
    });

    genBtn.addEventListener("click", async function () {
      if (generating || saving) return;
      let prepared;
      try {
        prepared = await prepareVolumeRequest({ forPreview: false });
      } catch (cfgErr) {
        setErr(cfgErr && cfgErr.message ? cfgErr.message : String(cfgErr));
        return;
      }
      if (modalClosed) return;
      const reqPayload = prepared.reqPayload;
      const srcMsgs = prepared.srcMsgs;
      const historyVolumes = prepared.historyVolumes;
      const memPrefs = prepared.memPrefs;
      const activeGenId = "yd_vol_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
      cancelActiveGen = null;
      cancelledByUser = false;

      setErr("");
      generating = true;
      genBtn.disabled = true;
      previewBtn.disabled = true;
      cancelGenBtn.disabled = false;
      cancelGenBtn.style.display = "";
      genStatus.textContent = "正在生成（" + formatVolumeApiSummary(memPrefs.summaryApi) + " · " + historyVolumes.length + " 卷前情 + " + srcMsgs.length + " 层对话）…";
      try {
        const outText = await executeVolumeSummaryGeneration(reqPayload, memPrefs.summaryApi, {
          generationId: activeGenId,
          onRegisterCancel: function (fn) { cancelActiveGen = fn; },
        });
        if (modalClosed) return;
        if (cancelledByUser) {
          genStatus.textContent = "已取消生成";
          return;
        }
        const curChat = resolveActiveChatId();
        if (expectedChatId !== undefined && expectedChatId !== null && curChat.known && curChat.chatId !== expectedChatId) {
          setErr("生成期间聊天已切换，结果已丢弃");
          genStatus.textContent = "";
          return;
        }
        if (!outText) {
          setErr("返回内容为空，请重试");
          genStatus.textContent = "";
          return;
        }
        const extracted = extractRecapInnerText(outText);
        const parsedKw = parseKeywordsHeader(extracted);
        if (parsedKw.hasHeader) {
          kwCtrl.setKeywords(parsedKw.keywords);
        }
        textArea.value = parsedKw.body;
        genStatus.textContent = "已生成 " + textArea.value.length + " 字";
        showToast("已生成总结草稿，确认后保存");
      } catch (err) {
        if (modalClosed) return;
        if (cancelledByUser) {
          genStatus.textContent = "已取消生成";
          return;
        }
        setErr("生成失败：" + (err && err.message ? err.message : String(err)));
        genStatus.textContent = "";
      } finally {
        generating = false;
        cancelActiveGen = null;
        genBtn.disabled = false;
        previewBtn.disabled = false;
        cancelGenBtn.style.display = "none";
        cancelGenBtn.disabled = false;
      }
    });

    const rightBtns = hd.createElement("div");
    rightBtns.className = "yd-modal-foot-right";
    const cancelBtn = hd.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "yd-btn-secondary";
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
      let targetMessageIds = [];
      let targetFingerprints = [];
      if (isCreate) {
        const sel = getCurrentSelection();
        if (!sel.valid) {
          setErr("请先选择「开始于」与「结束于」消息确定总结范围");
          return;
        }
        startFloor = sel.startId;
        endFloor = sel.endId;
        targetMessageIds = sel.selectedTargets.map(function (c) { return c.messageId; });
        targetFingerprints = sel.targetFingerprints;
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
            targetMessageIds: targetMessageIds,
            targetFingerprints: targetFingerprints,
            keywords: kwCtrl.getKeywords(),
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
      handleEsc: function () {
        if (startPickerCtrl && startPickerCtrl.handleEsc()) return true;
        if (endPickerCtrl && endPickerCtrl.handleEsc()) return true;
        return false;
      },
    };
    trackModal(controller);
    shell.focusEl(titleInput);
    return controller;
  }

  return openVolumeModal;
}
export { createVolumeModalOpener };
