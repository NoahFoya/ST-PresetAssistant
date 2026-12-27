import { DEFAULT_MEMORY_DEPTH } from "../../core/constants.js";
import { buildVolumeSummaryPrompt, extractRecapInnerText, extractVolumeSourceMessages, formatVolumeApiSummary, formatVolumePromptPreview, normalizeVolumeBatchSize, parseKeywordsHeader, scanChatVolumes, suggestNextVolumeRangeFromMessages } from "../../core/memory/index.js";
import { collectVolumeHostContext, loadMemoryPrefs, resolveActiveChatId, resolveGenerateRawApi, resolveVolumeGenHelpers } from "../../host/adapters.js";

function createVolumeModalOpener(deps) {
  const { hd, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField, copyTextToClipboard, trackModal, clearModal } = deps;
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

    let generating = false;
    let saving = false;
    let modalClosed = false;
    let activeGenId = "";
    let cancelledByUser = false;

    const shell = createModalShell({
      title: isCreate ? "生成总结" : "编辑总结",
      role: "dialog",
      modalKey: "volume-editor",
      onClose: function () {
        modalClosed = true;
        if (generating && activeGenId) {
          const helpers = resolveVolumeGenHelpers();
          if (helpers.stopGenerationById) {
            try { helpers.stopGenerationById(activeGenId); } catch (e) {}
          }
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

    const initMemPrefs = loadMemoryPrefs();
    const prevRefLabel = hd.createElement("label");
    prevRefLabel.className = "yd-check-item";
    const prevRefChk = hd.createElement("input");
    prevRefChk.type = "checkbox";
    prevRefChk.checked = Boolean(initMemPrefs.summaryContext && initMemPrefs.summaryContext.historyVolumes);
    prevRefChk.setAttribute("data-yd-vol-field", "includePrev");
    prevRefLabel.appendChild(prevRefChk);
    prevRefLabel.appendChild(hd.createTextNode("本次参考已有总结（默认随「记忆 → 设置」）"));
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
    previewBtn.className = "yd-chip";
    previewBtn.setAttribute("data-yd-action", "volume-preview-prompt");
    previewBtn.textContent = "发包预览";
    const cancelGenBtn = hd.createElement("button");
    cancelGenBtn.type = "button";
    cancelGenBtn.className = "yd-btn-danger";
    cancelGenBtn.setAttribute("data-yd-action", "volume-cancel-gen");
    cancelGenBtn.textContent = "取消生成";
    cancelGenBtn.style.display = "none";
    const genStatus = hd.createElement("span");
    genStatus.className = "yd-field-hint";
    genStatus.setAttribute("data-yd-vol-status", "true");
    genStatus.textContent = "当前接口：" + formatVolumeApiSummary(initMemPrefs.summaryApi);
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

    cancelGenBtn.addEventListener("click", function () {
      if (!generating || !activeGenId) return;
      cancelledByUser = true;
      cancelGenBtn.disabled = true;
      genStatus.textContent = "正在取消生成…";
      const helpers = resolveVolumeGenHelpers();
      if (helpers.stopGenerationById) {
        try { helpers.stopGenerationById(activeGenId); } catch (e) {}
      }
      genStatus.textContent = "已取消生成";
    });

    async function prepareVolumeRequest(opts) {
      const pOpts = opts && typeof opts === "object" ? opts : {};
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
          throw new Error(range.error);
        }
        srcMsgs = extractVolumeSourceMessages(messages, range.startFloor, range.endFloor);
        refLimit = range.startFloor;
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
      showToast(ok ? "已复制实际发包预览" : "复制失败", !ok);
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
        previewMeta.textContent = "实际发包预览 · " + formatted.messageCount + " 条消息 · " + formatted.charCount + " 字";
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
      const genApi = resolveGenerateRawApi();
      if (!genApi) {
        setErr("当前环境未检测到 TavernHelper.generateRaw 接口");
        return;
      }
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
      activeGenId = "yd_vol_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
      reqPayload.generation_id = activeGenId;
      cancelledByUser = false;

      setErr("");
      generating = true;
      genBtn.disabled = true;
      previewBtn.disabled = true;
      cancelGenBtn.disabled = false;
      cancelGenBtn.style.display = "";
      genStatus.textContent = "正在生成（" + formatVolumeApiSummary(memPrefs.summaryApi) + " · 参考 " + historyVolumes.length + " 卷前情 + " + srcMsgs.length + " 条原文）…";
      try {
        const rawRes = await Promise.resolve(genApi(reqPayload));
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
        const outText = typeof rawRes === "string" ? rawRes.trim() : String(rawRes || "").trim();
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
        genStatus.textContent = "已生成（" + textArea.value.length + " 字），确认后点击「" + (isCreate ? "插入总结楼层" : "保存修改") + "」";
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
        activeGenId = "";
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
      handleEsc: function () { return false; },
    };
    trackModal(controller);
    shell.focusEl(titleInput);
    return controller;
  }

  return openVolumeModal;
}
export { createVolumeModalOpener };
