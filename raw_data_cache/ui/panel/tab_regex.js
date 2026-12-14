// Regex tab controller: live/preset regex rules list, mutex switching, depth sync, and banned words manager.
function createRegexTab(ctx) {
  const { hd, body } = ctx;

  const { ICON_SPECS, createSvgIcon, syncChildSequence, showToast, buildHelpHead, openRegexDeleteConfirm, openRegexModal } = ctx.ui;

  const { isCleaned, beginSelfUpdate, endSelfUpdate, syncRegexChange, renderFromPreset } = ctx;

  let regexView = null;
  let bannedQueue = Promise.resolve();

  async function toggleRegexItem(rxItem) {
    if (isCleaned()) return;
    const nextEnabled = !rxItem.enabled;
    let liveMatched = false;
    let presetMatched = false;
    let mutedCounterpartName = "";
    const counterTarget = nextEnabled ? findRegexMutexCounterpart(rxItem) : null;
    try {
      await syncRegexChange({
        tavernUpdater: function (list) {
          if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
          if (findRegexTargetIndices(list, rxItem).length > 0) liveMatched = true;
          if (counterTarget) {
            findRegexTargetIndices(list, counterTarget).forEach(function (i) {
              if (list[i] && list[i].enabled) {
                mutedCounterpartName = String(list[i].script_name || counterTarget.name || "");
              }
            });
          }
          return applyRegexToggleToTavernList(list, rxItem, nextEnabled);
        },
        presetUpdater: function (preset) {
          if (counterTarget && preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts)) {
            const scripts = preset.extensions.regex_scripts;
            findRegexTargetIndices(scripts, counterTarget).forEach(function (i) {
              if (scripts[i] && !scripts[i].disabled && !mutedCounterpartName) {
                mutedCounterpartName = String(scripts[i].scriptName || counterTarget.name || "");
              }
            });
          }
          presetMatched = applyRegexToggleToPreset(preset, rxItem, nextEnabled);
        },
      });
      if (!liveMatched && !presetMatched) {
        throw new Error("未在酒馆或预设中找到正则「" + rxItem.name + "」");
      }
      if (isCleaned()) return;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      showToast(
        "已" + (nextEnabled ? "启用" : "禁用") + "「" + formatRegexLabel(rxItem.name) + "」"
        + (mutedCounterpartName ? "（已自动关闭互斥项「" + formatRegexLabel(mutedCounterpartName) + "」）" : "")
      );
    } catch (err) {
      showToast("正则切换失败：" + (err && err.message ? err.message : String(err)), true);
    }
  }

  function createRegexView() {
    const toolbar = hd.createElement("div");
    toolbar.className = "yd-rx-toolbar";
    const totalMuted = hd.createElement("span");
    totalMuted.className = "yd-muted";
    const newBtn = hd.createElement("button");
    newBtn.type = "button";
    newBtn.className = "yd-btn-sm";
    newBtn.setAttribute("data-yd-action", "new-regex");
    newBtn.textContent = "+ 新建正则";
    newBtn.addEventListener("click", function () {
      openRegexModal(null);
    });
    toolbar.appendChild(totalMuted);
    toolbar.appendChild(newBtn);

    // 独立双楼层表单行（美化渲染楼层 + 记忆分层楼层）
    const paramsBar = hd.createElement("div");
    paramsBar.className = "yd-rx-params-bar";
    paramsBar.setAttribute("data-yd-rx-params-bar", "true");

    function createDepthParamField(labelText, attrName, titleText) {
      const item = hd.createElement("label");
      item.className = "yd-rx-param-item";
      item.setAttribute("data-yd-rx-param-row", attrName);
      item.title = titleText;
      const lbl = hd.createElement("span");
      lbl.className = "yd-rx-param-label";
      lbl.textContent = labelText;
      const ctrl = hd.createElement("span");
      ctrl.className = "yd-rx-param-ctrl";
      const inp = hd.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.max = "999";
      inp.step = "1";
      inp.className = "yd-rx-param-input";
      inp.setAttribute("data-yd-rx-param", attrName);
      inp.setAttribute("aria-label", labelText + "（层数）");
      const unit = hd.createElement("span");
      unit.className = "yd-rx-param-unit";
      unit.textContent = "层";
      ctrl.appendChild(inp);
      ctrl.appendChild(unit);
      item.appendChild(lbl);
      item.appendChild(ctrl);
      return { item: item, inp: inp };
    }

    const beautifyField = createDepthParamField(
      "美化渲染楼层",
      "beautify-depth",
      "设 X 层：仅对最近 X 层（0~(X-1) 层）启用思考草稿/状态栏/笔记/摘要/总结美化卡片；设 0 表示全部楼层美化（剧情选项卡的近层显示与早期隐藏规则保持独立）"
    );
    const memoryField = createDepthParamField(
      "记忆分层楼层",
      "memory-depth",
      "设 X 层：0~(X-1) 层保留正文与未归档 notes、不发 summary；X 层以上对含有效 summary/recap 的楼层剥离正文，只发 summary、recap 与未归档 notes（无摘要楼层及用户消息保留正文；设 0 则关闭近层剥离）"
    );
    paramsBar.appendChild(beautifyField.item);
    paramsBar.appendChild(memoryField.item);

    const loadErrEl = hd.createElement("div");
    loadErrEl.className = "yd-error-banner";
    loadErrEl.setAttribute("data-yd-regex-load-error", "true");
    loadErrEl.style.display = "none";

    // 禁词清洗（固定尾部持久区块，保留输入框焦点与内层列表滚动位置）
    const bannedSec = hd.createElement("div");
    bannedSec.className = "yd-sec";
    bannedSec.setAttribute("data-yd-section", "banned-words");

    const resetBtn = hd.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "yd-mini-link";
    resetBtn.setAttribute("data-yd-action", "reset-banned-words");
    resetBtn.textContent = "恢复默认词表";
    resetBtn.title = "将禁词列表恢复为内置 " + DEFAULT_BANNED_WORDS.length + " 条默认词表";
    resetBtn.addEventListener("click", function () {
      mutateBannedWords(function () {
        return {
          words: DEFAULT_BANNED_WORDS,
          toastMsg: "已按词表更新禁词清洗正则（" + DEFAULT_BANNED_WORDS.length + " 条）",
        };
      });
    });

    const bannedHeadRow = buildHelpHead(
      bannedSec,
      "禁词清洗",
      "banned",
      "0 / " + MAX_BANNED_WORDS + " 条",
      [resetBtn],
      {
        getContext: function () {
          return {
            kind: "banned",
            title: "禁词清洗",
            wordCount: viewObj.lastWordCount,
          };
        },
      }
    );
    const bannedCountEl = bannedHeadRow ? bannedHeadRow.querySelector(".yd-sec-count") : null;

    const bannedBody = hd.createElement("div");
    bannedBody.className = "yd-banned-body yd-sec-body";

    const warnEl = hd.createElement("div");
    warnEl.className = "yd-error-banner";
    warnEl.setAttribute("data-yd-banned-missing", "true");
    warnEl.style.display = "none";
    const warnText = hd.createElement("span");
    const restoreActWrap = hd.createElement("div");
    restoreActWrap.className = "yd-error-actions";
    const restoreBtn = hd.createElement("button");
    restoreBtn.type = "button";
    restoreBtn.className = "yd-btn-sm";
    restoreBtn.setAttribute("data-yd-action", "restore-banned-regex");
    restoreBtn.textContent = "快速恢复禁词正则";
    restoreBtn.addEventListener("click", function () {
      quickRestoreBannedRegex();
    });
    restoreActWrap.appendChild(restoreBtn);
    warnEl.appendChild(warnText);
    warnEl.appendChild(restoreActWrap);
    bannedBody.appendChild(warnEl);

    const form = hd.createElement("div");
    form.className = "yd-banned-form";
    const input = hd.createElement("input");
    input.type = "text";
    input.className = "yd-input";
    input.maxLength = MAX_BANNED_WORD_LEN;
    input.placeholder = "输入要剔除的词条（最多 " + MAX_BANNED_WORD_LEN + " 字）...";
    input.setAttribute("data-yd-input", "banned-word");
    input.setAttribute("aria-label", "新增历史禁词");
    const addBtn = hd.createElement("button");
    addBtn.type = "button";
    addBtn.className = "yd-btn-sm";
    addBtn.setAttribute("data-yd-action", "add-banned-word");
    addBtn.textContent = "添加";

    function submitNewWord() {
      const candidate = input.value;
      let accepted = false;
      mutateBannedWords(function (liveWords) {
        const res = addBannedWord(liveWords, candidate);
        if (!res.added) {
          const msgMap = {
            empty: "请输入要剔除的词条",
            too_long: "单个词条最多 " + MAX_BANNED_WORD_LEN + " 字",
            duplicate: "该词条已存在",
            limit: "禁词表最多支持 " + MAX_BANNED_WORDS + " 条",
          };
          return { abort: true, toastMsg: msgMap[res.reason] || "无法添加词条" };
        }
        accepted = true;
        return { words: res.words, toastMsg: "已按词表更新禁词清洗正则" };
      }).then(function () {
        if (accepted && input && input.isConnected) input.value = "";
      });
    }

    addBtn.addEventListener("click", submitNewWord);
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        submitNewWord();
      }
    });
    form.appendChild(input);
    form.appendChild(addBtn);
    bannedBody.appendChild(form);

    const tagsWrap = hd.createElement("div");
    tagsWrap.className = "yd-banned-tags";
    const emptyTagsEl = hd.createElement("div");
    emptyTagsEl.className = "yd-muted";
    emptyTagsEl.textContent = "当前未配置禁词，发送前不做词条清理。";
    bannedBody.appendChild(tagsWrap);
    bannedSec.appendChild(bannedBody);

    body.appendChild(toolbar);
    body.appendChild(paramsBar);
    body.appendChild(loadErrEl);
    body.appendChild(bannedSec);

    const viewObj = {
      toolbar: toolbar,
      totalMuted: totalMuted,
      paramsBar: paramsBar,
      beautifyDepthInput: beautifyField.inp,
      memoryDepthInput: memoryField.inp,
      prevDepthCfg: null,
      loadErrEl: loadErrEl,
      lastLoadError: "",
      groupSecs: {},
      bannedSec: bannedSec,
      bannedCountEl: bannedCountEl,
      warnEl: warnEl,
      warnText: warnText,
      tagsWrap: tagsWrap,
      emptyTagsEl: emptyTagsEl,
      tagByWord: {},
      lastWordCount: DEFAULT_BANNED_WORDS.length,
    };

    async function commitDepthChange(kind, rawStr) {
      if (isCleaned()) return;
      const fallbackDepth = kind === "beautify"
        ? ((viewObj.prevDepthCfg && typeof viewObj.prevDepthCfg.beautifyDepth === "number") ? viewObj.prevDepthCfg.beautifyDepth : DEFAULT_BEAUTIFY_DEPTH)
        : ((viewObj.prevDepthCfg && typeof viewObj.prevDepthCfg.memoryDepth === "number") ? viewObj.prevDepthCfg.memoryDepth : DEFAULT_MEMORY_DEPTH);
      let nextDepth;
      try {
        nextDepth = parseDepthInt(rawStr, kind === "beautify" ? "美化渲染楼层" : "记忆分层楼层");
      } catch (err) {
        const inpEl = kind === "beautify" ? viewObj.beautifyDepthInput : viewObj.memoryDepthInput;
        inpEl.value = String(fallbackDepth);
        showToast(err && err.message ? err.message : String(err), true);
        return;
      }
      if (nextDepth === fallbackDepth) return;
      try {
        await syncRegexChange({
          tavernUpdater: function (list) {
            return kind === "beautify"
              ? applyBeautifyDepthToTavernList(list, nextDepth)
              : applyMemoryDepthToTavernList(list, nextDepth);
          },
          presetUpdater: function (p) {
            if (kind === "beautify") {
              applyBeautifyDepthToPreset(p, nextDepth);
            } else {
              applyMemoryDepthToPreset(p, nextDepth);
            }
          },
        });
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        if (kind === "beautify") {
          showToast(nextDepth === 0
            ? "已设为 0 层：全部楼层启用卡片美化渲染"
            : ("已设置美化渲染楼层为最近 " + nextDepth + " 层（第 0~" + (nextDepth - 1) + " 层）"));
        } else {
          showToast(nextDepth === 0
            ? "已设为 0 层：关闭近层摘要清理，远层从 0 层起生效"
            : ("已设置记忆分层为 " + nextDepth + " 层（近层 0~" + (nextDepth - 1) + " 保留正文与未归档笔记，远层 " + nextDepth + "+ 优先发摘要与总结）"));
        }
      } catch (err) {
        const inpEl = kind === "beautify" ? viewObj.beautifyDepthInput : viewObj.memoryDepthInput;
        inpEl.value = String(fallbackDepth);
        showToast("更新楼层参数失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }

    beautifyField.inp.addEventListener("change", function () {
      commitDepthChange("beautify", beautifyField.inp.value);
    });
    beautifyField.inp.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        beautifyField.inp.blur();
      }
    });
    memoryField.inp.addEventListener("change", function () {
      commitDepthChange("memory", memoryField.inp.value);
    });
    memoryField.inp.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        memoryField.inp.blur();
      }
    });

    return viewObj;
  }

  function createRegexRowRec(rx, rxKey) {
    const row = hd.createElement("div");
    row.className = "yd-rx-row";
    row.setAttribute("data-yd-regex-id", rxKey);

    const toggleBtn = hd.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "yd-switch";
    toggleBtn.setAttribute("role", "switch");
    toggleBtn.setAttribute("data-yd-regex-toggle", rxKey);
    const thumb = hd.createElement("span");
    thumb.className = "yd-switch-thumb";
    toggleBtn.appendChild(thumb);

    const info = hd.createElement("div");
    info.className = "yd-rx-info";
    info.setAttribute("role", "button");
    info.tabIndex = 0;
    const nameEl = hd.createElement("span");
    nameEl.className = "yd-rx-name";
    const metaEl = hd.createElement("span");
    metaEl.className = "yd-rx-meta";
    info.appendChild(nameEl);
    info.appendChild(metaEl);

    const rowActions = hd.createElement("div");
    rowActions.className = "yd-rx-row-actions";

    const editBtn = hd.createElement("button");
    editBtn.type = "button";
    editBtn.className = "yd-icon-action";
    editBtn.title = "编辑正则";
    editBtn.setAttribute("data-yd-regex-edit", rxKey);
    editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
      fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
    }));

    const delBtn = hd.createElement("button");
    delBtn.type = "button";
    delBtn.className = "yd-icon-action is-danger";
    delBtn.title = "删除正则";
    delBtn.setAttribute("data-yd-regex-del", rxKey);
    delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
      fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
    }));

    rowActions.appendChild(editBtn);
    rowActions.appendChild(delBtn);
    row.appendChild(toggleBtn);
    row.appendChild(info);
    row.appendChild(rowActions);

    const rec = {
      row: row,
      toggleBtn: toggleBtn,
      info: info,
      nameEl: nameEl,
      metaEl: metaEl,
      editBtn: editBtn,
      delBtn: delBtn,
      rx: rx,
    };

    toggleBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      toggleRegexItem(rec.rx);
    });
    info.addEventListener("click", function () {
      toggleRegexItem(rec.rx);
    });
    info.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggleRegexItem(rec.rx);
      }
    });
    editBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      openRegexModal(rec.rx);
    });
    delBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      const curRx = rec.rx;
      openRegexDeleteConfirm({ id: curRx.id, presetId: curRx.presetId || curRx.id, name: curRx.name });
    });

    return rec;
  }

  function syncRegexRowRec(rec, rx) {
    rec.rx = rx;
    const label = formatRegexLabel(rx.name);
    const summary = formatRegexSummary(rx);
    const enabled = Boolean(rx.enabled);

    rec.row.classList.toggle("is-enabled", enabled);
    if (rec.row.title) {
      rec.row.removeAttribute("title");
    }
    rec.toggleBtn.classList.toggle("is-checked", enabled);
    rec.toggleBtn.setAttribute("aria-checked", String(enabled));
    rec.toggleBtn.setAttribute("aria-label", "启用 " + label);
    rec.info.setAttribute("aria-label", "切换启用 " + label);
    if (rec.nameEl.textContent !== label) rec.nameEl.textContent = label;
    if (rec.metaEl.textContent !== summary) rec.metaEl.textContent = summary;
    rec.editBtn.setAttribute("aria-label", "编辑 " + label);
    rec.delBtn.setAttribute("aria-label", "删除 " + label);
  }

  function renderRegexTab(preset) {
    if (!regexView) {
      regexView = createRegexView();
    }
    const view = regexView;
    const regexApi = resolveRegexApi();
    let liveList = [];
    let regexLoadError = "";
    if (regexApi && regexApi.getTavernRegexes) {
      try {
        const rawRes = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
        if (!Array.isArray(rawRes)) {
          throw new Error("getTavernRegexes 返回非数组结果");
        }
        liveList = rawRes;
      } catch (err) {
        regexLoadError = "读取酒馆实时正则失败：" + (err && err.message ? err.message : String(err));
        if (regexLoadError !== view.lastLoadError) showToast(regexLoadError, true);
      }
    }
    view.lastLoadError = regexLoadError;
    const presetScripts = (preset && preset.extensions && preset.extensions.regex_scripts) || [];
    const merged = mergePresetRegexes(liveList, presetScripts);
    const groups = classifyRegexSections(merged);

    view.totalMuted.textContent = "共 " + merged.length + " 条预设正则";
    const depthCfg = resolveSummaryDepthConfig(merged);
    view.prevDepthCfg = depthCfg;
    if (view.beautifyDepthInput) {
      view.beautifyDepthInput.disabled = !depthCfg.beautifyPresent;
      if (hd.activeElement !== view.beautifyDepthInput && view.beautifyDepthInput.value !== String(depthCfg.beautifyDepth)) {
        view.beautifyDepthInput.value = String(depthCfg.beautifyDepth);
      }
    }
    if (view.memoryDepthInput) {
      view.memoryDepthInput.disabled = !(depthCfg.nearPresent || depthCfg.farPresent);
      if (hd.activeElement !== view.memoryDepthInput && view.memoryDepthInput.value !== String(depthCfg.memoryDepth)) {
        view.memoryDepthInput.value = String(depthCfg.memoryDepth);
      }
    }
    if (regexLoadError) {
      view.loadErrEl.textContent = regexLoadError;
      view.loadErrEl.style.display = "";
    } else {
      view.loadErrEl.style.display = "none";
    }

    const nextGroupSecs = {};
    const desiredGroupEls = [];
    if (!groups.length) {
      let emptySec = view.groupSecs.__empty__;
      if (!emptySec) {
        const sec = hd.createElement("div");
        sec.className = "yd-sec";
        buildHelpHead(sec, "正则状态", null, "", null);
        const wrap = hd.createElement("div");
        wrap.className = "yd-chips yd-sec-body";
        const empty = hd.createElement("div");
        empty.className = "yd-muted";
        empty.textContent = "当前预设未检测到可管理的预设正则条目。";
        wrap.appendChild(empty);
        sec.appendChild(wrap);
        emptySec = { el: sec, wrap: wrap, rows: {} };
      }
      nextGroupSecs.__empty__ = emptySec;
      desiredGroupEls.push(emptySec.el);
    } else {
      groups.forEach(function (grp) {
        const gKey = "grp:" + grp.title;
        let secRec = view.groupSecs[gKey];
        if (!secRec) {
          const sec = hd.createElement("div");
          sec.className = "yd-sec";
          secRec = { el: sec, wrap: null, rows: {}, liveGroup: grp };
          buildHelpHead(sec, grp.title, grp.helpKey || null, "", null, {
            getContext: function () {
              return { kind: "regex", title: grp.title, group: secRec.liveGroup };
            },
          });
          const wrap = hd.createElement("div");
          wrap.className = "yd-rx-list yd-sec-body";
          sec.appendChild(wrap);
          secRec.wrap = wrap;
        } else {
          secRec.liveGroup = grp;
        }
        const nextRows = {};
        const desiredRowEls = [];
        grp.items.forEach(function (rx) {
          const rxKey = rx.id || rx.name;
          const rowRec = secRec.rows[rxKey] || createRegexRowRec(rx, rxKey);
          syncRegexRowRec(rowRec, rx);
          nextRows[rxKey] = rowRec;
          desiredRowEls.push(rowRec.row);
        });
        secRec.rows = nextRows;
        syncChildSequence(secRec.wrap, desiredRowEls, null, null);
        nextGroupSecs[gKey] = secRec;
        desiredGroupEls.push(secRec.el);
      });
    }
    view.groupSecs = nextGroupSecs;
    syncChildSequence(body, desiredGroupEls, view.loadErrEl, view.bannedSec);

    syncBannedWordsSection(view, preset, liveList, Boolean(regexApi && regexApi.getTavernRegexes && !regexLoadError));
  }

  async function quickRestoreBannedRegex() {
    if (isCleaned()) return;
    const api = resolvePresetApi();
    if (!api || !api.getPreset) {
      showToast("未检测到预设接口", true);
      return;
    }
    try {
      const curPreset = api.getPreset("in_use");
      const curWords = readPresetBannedWords(curPreset);
      await syncRegexChange({
        tavernUpdater: function (list) {
          return restoreBannedRegexInTavernList(list, curWords);
        },
        presetUpdater: function (p) {
          restoreBannedRegexInPreset(p, curWords);
        },
      });
      if (isCleaned()) return;
      await renderFromPreset({ preserveScroll: true, reposition: false });
      showToast("已快速恢复「" + BANNED_REGEX_NAME + "」正则规则");
    } catch (err) {
      showToast("恢复禁词正则失败：" + (err && err.message ? err.message : String(err)), true);
    }
  }

  function mutateBannedWords(transformFn) {
    bannedQueue = bannedQueue.then(async function () {
      if (isCleaned()) return;
      const api = resolvePresetApi();
      const regexApi = resolveRegexApi();
      if (!api || !api.updatePresetWith || !api.getPreset) {
        showToast("未检测到预设接口", true);
        return;
      }
      let outcome = null;
      beginSelfUpdate();
      try {
        const curPreset = api.getPreset("in_use");
        const liveWords = readPresetBannedWords(curPreset);
        const previewRes = transformFn(liveWords);
        if (previewRes && previewRes.abort) {
          if (previewRes.toastMsg && !isCleaned()) showToast(previewRes.toastMsg, true);
          return;
        }
        const nextRaw = previewRes && Array.isArray(previewRes.words) ? previewRes.words : (Array.isArray(previewRes) ? previewRes : liveWords);
        const cleanWords = normalizeBannedWords(nextRaw);
        const compiledFindRegex = compileBannedRegex(cleanWords);

        if (regexApi && regexApi.getTavernRegexes) {
          const liveRegexes = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
          applyBannedRegexToTavernList(liveRegexes, compiledFindRegex);
        }
        applyBannedRegexToPreset(JSON.parse(JSON.stringify(curPreset)), compiledFindRegex);

        await api.updatePresetWith("in_use", function (p) {
          const pWords = readPresetBannedWords(p);
          const res = transformFn(pWords);
          if (res && res.abort) {
            outcome = res;
            return p;
          }
          const nextWords = res && Array.isArray(res.words) ? res.words : (Array.isArray(res) ? res : pWords);
          const written = writePresetBannedWords(p, nextWords);
          outcome = { abort: false, words: written, toastMsg: res && res.toastMsg ? res.toastMsg : "" };
          return p;
        }, { render: "debounced" });
        if (outcome && outcome.abort) {
          if (outcome.toastMsg && !isCleaned()) showToast(outcome.toastMsg, true);
          return;
        }
        if (regexApi && regexApi.updateTavernRegexesWith) {
          const syncedRegex = compileBannedRegex(outcome ? outcome.words : cleanWords);
          await regexApi.updateTavernRegexesWith(function (list) {
            return applyBannedRegexToTavernList(list, syncedRegex);
          }, { type: "preset", name: "in_use" });
        }
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        if (outcome && outcome.toastMsg) showToast(outcome.toastMsg);
      } catch (err) {
        if (!isCleaned()) {
          showToast("禁词表更新失败：" + (err && err.message ? err.message : String(err)), true);
        }
      } finally {
        endSelfUpdate();
      }
    });
    return bannedQueue;
  }

  function syncBannedWordsSection(view, preset, liveList, hasLiveApi) {
    const words = readPresetBannedWords(preset);
    view.lastWordCount = words.length;
    if (view.bannedCountEl) {
      view.bannedCountEl.textContent = words.length + " / " + MAX_BANNED_WORDS + " 条";
    }

    const presetScripts = (preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts))
      ? preset.extensions.regex_scripts
      : [];
    const inPreset = hasBannedRegexEntry(presetScripts);
    const inLive = !hasLiveApi || hasBannedRegexEntry(liveList);
    if (!inPreset || !inLive) {
      view.warnText.textContent = (!inPreset && !inLive)
        ? ("未找到「" + BANNED_REGEX_NAME + "」正则规则，当前无法将词表写入正则；可点击下方按钮按当前词表一键恢复。")
        : ("「" + BANNED_REGEX_NAME + "」在预设或酒馆实时列表中存在缺失，当前词表无法完整写入；可点击下方按钮同步恢复。");
      view.warnEl.style.display = "";
    } else {
      view.warnEl.style.display = "none";
    }

    if (words.length === 0) {
      view.tagByWord = {};
      syncChildSequence(view.tagsWrap, [view.emptyTagsEl], null, null);
      return;
    }

    const nextTagByWord = {};
    const desiredTags = [];
    words.forEach(function (w) {
      let tagEl = view.tagByWord[w];
      if (!tagEl) {
        tagEl = hd.createElement("span");
        tagEl.className = "yd-banned-tag";
        tagEl.setAttribute("data-yd-banned-word", w);
        const txt = hd.createElement("span");
        txt.className = "yd-banned-tag-text";
        txt.textContent = w;
        txt.title = w;
        const del = hd.createElement("button");
        del.type = "button";
        del.className = "yd-tag-del";
        del.textContent = "×";
        del.title = "删除 " + w;
        del.setAttribute("aria-label", "删除 " + w);
        del.addEventListener("click", function () {
          mutateBannedWords(function (liveWords) {
            return { words: removeBannedWord(liveWords, w), toastMsg: "已移除「" + w + "」，并按词表更新禁词清洗正则" };
          });
        });
        tagEl.appendChild(txt);
        tagEl.appendChild(del);
      }
      nextTagByWord[w] = tagEl;
      desiredTags.push(tagEl);
    });
    view.tagByWord = nextTagByWord;
    syncChildSequence(view.tagsWrap, desiredTags, null, null);
  }

  return {
    renderRegexTab: renderRegexTab,
    resetView: function () { regexView = null; },
  };
}
