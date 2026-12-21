// Pure regex normalization, CRUD, validation, banned words compiler, depth sync, and draft inner-tag sanitization.
function formatRegexDepthText(minDepth, maxDepth) {
  const hasMin = typeof minDepth === "number" && isFinite(minDepth);
  const hasMax = typeof maxDepth === "number" && isFinite(maxDepth);
  if (!hasMin && !hasMax) return "所有楼层";
  if (hasMin && hasMax) return "D " + minDepth + "~" + maxDepth;
  if (hasMin) return "D>=" + minDepth;
  return "D<=" + maxDepth;
}

function formatRegexEffectLabel(rx, shortForm) {
  const disp = Boolean(rx && rx.markdownOnly);
  const prm = Boolean(rx && rx.promptOnly);
  if (disp && !prm) return shortForm ? "仅显示" : "仅影响显示";
  if (!disp && prm) return shortForm ? "仅提示词" : "仅影响提示词";
  if (disp && prm) return shortForm ? "显示+提示词" : "仅影响显示与提示词";
  return shortForm ? "写入存档" : "直接改写并写入存档";
}

function formatRegexPlacementSummary(placement) {
  const arr = normalizePlacement(placement);
  if (!arr.length) return "无来源";
  if (arr.length <= 2) {
    return arr.map(function (v) { return REGEX_PLACEMENT_SHORT[v] || String(v); }).join("+");
  }
  return arr.length + " 来源";
}

function formatRegexSummary(rx) {
  const effect = formatRegexEffectLabel(rx, true);
  const depth = formatRegexDepthText(rx && rx.minDepth, rx && rx.maxDepth);
  const src = formatRegexPlacementSummary(rx && rx.placement);
  return effect + " · " + depth + " · " + src;
}

function formatRegexScopeClause(minDepth, maxDepth) {
  const hasMin = typeof minDepth === "number" && isFinite(minDepth);
  const hasMax = typeof maxDepth === "number" && isFinite(maxDepth);
  if (!hasMin && !hasMax) return "全部楼层";
  if (hasMin && hasMax) return "第 " + minDepth + "~" + maxDepth + " 层";
  if (hasMin) return "第 " + minDepth + " 层及更早";
  return "第 0~" + maxDepth + " 层（最近 " + (maxDepth + 1) + " 层）";
}

function resolveRegexTooltip(rx) {
  if (!rx) return "";
  const name = String(rx.name || "").trim();
  const minD = typeof rx.minDepth === "number" && isFinite(rx.minDepth) ? rx.minDepth : null;
  const maxD = typeof rx.maxDepth === "number" && isFinite(rx.maxDepth) ? rx.maxDepth : null;
  const scope = formatRegexScopeClause(minD, maxD);
  const baseDesc = REGEX_TOOLTIPS[name] || formatRegexEffectLabel(rx, false);
  return String(baseDesc).replace(/[。.]\s*$/, "") + "；当前作用域：" + scope + "。";
}

function formatRegexLabel(name) {
  const s = String(name || "").trim();
  if (s.indexOf(REGEX_HIDE_PREFIX) === 0) {
    return s.slice(REGEX_HIDE_PREFIX.length).trim() || s;
  }
  if (s.indexOf(REGEX_BEAUTIFY_PREFIX) === 0) {
    return s.slice(REGEX_BEAUTIFY_PREFIX.length).trim() || s;
  }
  if (s.indexOf(REGEX_CLEANER_PREFIX) === 0) {
    return s.slice(REGEX_CLEANER_PREFIX.length).trim() || s;
  }
  return s;
}


function normalizeOptionalDepth(val) {
  if (val === null || val === undefined || String(val).trim() === "") return null;
  const n = Number(val);
  return isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function normalizePlacement(val) {
  const allowed = { 1: true, 2: true, 3: true, 5: true, 6: true };
  const seen = {};
  const out = [];
  if (Array.isArray(val)) {
    val.forEach(function (v) {
      const n = Number(v);
      if (allowed[n] && !seen[n]) {
        seen[n] = true;
        out.push(n);
      }
    });
  } else if (val && typeof val === "object") {
    REGEX_PLACEMENT_OPTIONS.forEach(function (opt) {
      if (val[opt.key]) {
        seen[opt.value] = true;
        out.push(opt.value);
      }
    });
  }
  return out.sort(function (a, b) { return a - b; });
}

function normalizeTrimStrings(val) {
  if (!Array.isArray(val)) return [];
  return val.map(function (s) { return String(s === null || s === undefined ? "" : s); }).filter(function (s) { return s.length > 0; });
}

function normalizeSubstituteRegex(val) {
  if (val === 1 || val === "1") return 1;
  if (val === 2 || val === "2") return 2;
  return 0;
}

function isTavernRegexShape(raw) {
  if (!raw || typeof raw !== "object") return false;
  return ("script_name" in raw) || ("source" in raw) || ("destination" in raw);
}

function normalizeRegexEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || "").trim();
  if (isTavernRegexShape(raw)) {
    const dest = raw.destination && typeof raw.destination === "object" ? raw.destination : {};
    return {
      id: id,
      presetId: "",
      name: String(raw.script_name || id).trim(),
      enabled: Boolean(raw.enabled),
      findRegex: String(raw.find_regex || ""),
      replaceString: String(raw.replace_string || ""),
      trimStrings: normalizeTrimStrings(raw.trim_strings),
      placement: normalizePlacement(raw.source),
      markdownOnly: Boolean(dest.display),
      promptOnly: Boolean(dest.prompt),
      runOnEdit: typeof raw.run_on_edit === "boolean" ? raw.run_on_edit : true,
      substituteRegex: 0,
      minDepth: normalizeOptionalDepth(raw.min_depth),
      maxDepth: normalizeOptionalDepth(raw.max_depth),
    };
  }
  return {
    id: id,
    presetId: id,
    name: String(raw.scriptName || id).trim(),
    enabled: !Boolean(raw.disabled),
    findRegex: String(raw.findRegex || ""),
    replaceString: String(raw.replaceString || ""),
    trimStrings: normalizeTrimStrings(raw.trimStrings),
    placement: normalizePlacement(raw.placement),
    markdownOnly: Boolean(raw.markdownOnly),
    promptOnly: Boolean(raw.promptOnly),
    runOnEdit: typeof raw.runOnEdit === "boolean" ? raw.runOnEdit : true,
    substituteRegex: normalizeSubstituteRegex(raw.substituteRegex),
    minDepth: normalizeOptionalDepth(raw.minDepth),
    maxDepth: normalizeOptionalDepth(raw.maxDepth),
  };
}

function mergePresetRegexes(tavernList, presetScripts) {
  const liveById = {};
  const liveByName = {};
  const order = [];
  const liveArr = Array.isArray(tavernList) ? tavernList : [];
  const presetArr = Array.isArray(presetScripts) ? presetScripts : [];

  liveArr.forEach(function (item) {
    const norm = normalizeRegexEntry(item);
    if (!norm) return;
    const entry = { norm: norm, raw: item };
    if (norm.id && !liveById[norm.id]) liveById[norm.id] = entry;
    if (norm.name && !liveByName[norm.name]) liveByName[norm.name] = entry;
    order.push(entry);
  });

  if (presetArr.length > 0) {
    const result = [];
    const used = [];
    presetArr.forEach(function (item) {
      const pNorm = normalizeRegexEntry(item);
      if (!pNorm) return;
      const found = (pNorm.id && liveById[pNorm.id]) || (pNorm.name && liveByName[pNorm.name]) || null;
      if (found) {
        const lRaw = found.raw;
        const lNorm = found.norm;
        const hasSource = Boolean(lRaw && "source" in lRaw);
        const hasDest = Boolean(lRaw && "destination" in lRaw);
        const merged = {
          id: lNorm.id || pNorm.id,
          presetId: pNorm.id || "",
          name: lNorm.name || pNorm.name,
          enabled: ("enabled" in lRaw) ? lNorm.enabled : pNorm.enabled,
          findRegex: ("find_regex" in lRaw) ? lNorm.findRegex : pNorm.findRegex,
          replaceString: ("replace_string" in lRaw) ? lNorm.replaceString : pNorm.replaceString,
          trimStrings: ("trim_strings" in lRaw) ? lNorm.trimStrings : pNorm.trimStrings,
          placement: hasSource ? lNorm.placement : pNorm.placement,
          markdownOnly: hasDest ? lNorm.markdownOnly : pNorm.markdownOnly,
          promptOnly: hasDest ? lNorm.promptOnly : pNorm.promptOnly,
          runOnEdit: ("run_on_edit" in lRaw) ? lNorm.runOnEdit : pNorm.runOnEdit,
          substituteRegex: pNorm.substituteRegex,
          minDepth: ("min_depth" in lRaw) ? lNorm.minDepth : pNorm.minDepth,
          maxDepth: ("max_depth" in lRaw) ? lNorm.maxDepth : pNorm.maxDepth,
        };
        if (used.indexOf(found) === -1) used.push(found);
        result.push(merged);
      } else {
        result.push(pNorm);
      }
    });
    order.forEach(function (entry) {
      if (used.indexOf(entry) === -1) result.push(entry.norm);
    });
    return result;
  }

  return order.map(function (entry) { return entry.norm; });
}

function classifyRegexSections(regexList) {
  const safeList = Array.isArray(regexList) ? regexList : [];
  const beautifyItems = [];
  const hideItems = [];
  const cleanerItems = [];
  const otherItems = [];

  safeList.forEach(function (rx) {
    const name = String(rx.name || "").trim();
    const id = String(rx.id || "").trim();
    if (name.indexOf(REGEX_BEAUTIFY_PREFIX) === 0) {
      beautifyItems.push(rx);
    } else if (name.indexOf(REGEX_HIDE_PREFIX) === 0) {
      hideItems.push(rx);
    } else if (name.indexOf(REGEX_CLEANER_PREFIX) === 0 || id === BANNED_REGEX_ID) {
      cleanerItems.push(rx);
    } else {
      otherItems.push(rx);
    }
  });

  const groups = [];
  if (beautifyItems.length > 0) {
    groups.push({ key: "beautify", title: "美化", helpKey: "regex_beautify", items: beautifyItems });
  }
  if (hideItems.length > 0) {
    groups.push({ key: "hide", title: "显示隐藏", helpKey: "regex_hide", items: hideItems });
  }
  if (cleanerItems.length > 0) {
    groups.push({ key: "cleaner", title: "历史清洗", helpKey: "regex_cleaner", items: cleanerItems });
  }
  if (otherItems.length > 0) {
    groups.push({ key: "other", title: "其他", helpKey: "regex_other", items: otherItems });
  }
  return groups;
}

function resolveRegexTarget(target) {
  if (target && typeof target === "object") {
    const ids = [];
    [target.id, target.presetId].forEach(function (v) {
      const s = String(v || "").trim();
      if (s && ids.indexOf(s) === -1) ids.push(s);
    });
    return { ids: ids, name: String(target.name || "").trim() };
  }
  const sid = String(target || "").trim();
  return { ids: sid ? [sid] : [], name: "" };
}

function findRegexTargetIndices(list, target) {
  const spec = resolveRegexTarget(target);
  const arr = Array.isArray(list) ? list : [];
  const byId = [];
  const byName = [];
  arr.forEach(function (item, idx) {
    if (!item) return;
    const itemId = String(item.id || "").trim();
    const itemName = String((isTavernRegexShape(item) ? item.script_name : item.scriptName) || "").trim();
    if (itemId && spec.ids.indexOf(itemId) !== -1) {
      byId.push(idx);
    } else if (spec.name && itemName === spec.name) {
      byName.push(idx);
    }
  });
  return byId.length > 0 ? byId : byName;
}

function applyRegexToggleToTavernList(list, target, nextEnabled) {
  if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
  const hitIndices = findRegexTargetIndices(list, target);
  if (!hitIndices.length) return list.slice();
  const enableFlag = Boolean(nextEnabled);
  return list.map(function (item, idx) {
    if (hitIndices.indexOf(idx) !== -1) {
      return Object.assign({}, item, { enabled: enableFlag });
    }
    return item;
  });
}

function applyRegexToggleToPreset(preset, target, nextEnabled) {
  if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
  const scripts = preset.extensions.regex_scripts;
  const hitIndices = findRegexTargetIndices(scripts, target);
  if (!hitIndices.length) return false;
  const enableFlag = Boolean(nextEnabled);
  hitIndices.forEach(function (idx) {
    scripts[idx].disabled = !enableFlag;
  });
  return true;
}

function hasUnescapedSlash(body) {
  let escaped = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "\\") {
      escaped = !escaped;
    } else {
      if (!escaped && ch === "/") return true;
      escaped = false;
    }
  }
  return false;
}

function parseRegexLiteral(text) {
  const raw = String(text === null || text === undefined ? "" : text).trim();
  if (!raw) {
    return { valid: false, error: "正则表达式不能为空" };
  }
  if (raw.charAt(0) === "/") {
    const m = raw.match(/^\/([\s\S]*)\/([a-zA-Z]*)$/);
    if (!m) {
      return { valid: false, error: "正则字面量格式需为 /pattern/flags（请检查结尾斜杠与标志）" };
    }
    if (!m[1]) {
      return { valid: false, error: "正则表达式匹配主体不能为空" };
    }
    if (hasUnescapedSlash(m[1])) {
      return { valid: false, error: "正则主体中包含未转义的 '/'" };
    }
    try {
      new RegExp(m[1], m[2]);
    } catch (err) {
      return { valid: false, error: "正则表达式语法错误：" + (err && err.message ? err.message : String(err)) };
    }
    return { valid: true, normalized: raw, pattern: m[1], flags: m[2] };
  }
  try {
    new RegExp(raw);
  } catch (err) {
    return { valid: false, error: "正则表达式语法错误：" + (err && err.message ? err.message : String(err)) };
  }
  return { valid: true, normalized: raw, pattern: raw, flags: "" };
}

function generateRegexUuid() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch (e) {}
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : ((r & 0x3) | 0x8);
    return v.toString(16);
  });
}

function parseOptionalDepthField(raw, labelText) {
  const s = raw === null || raw === undefined ? "" : String(raw).trim();
  if (!s) return { ok: true, value: null };
  const n = Number(s);
  if (!isFinite(n) || n < 0 || Math.floor(n) !== n) {
    return { ok: false, error: labelText + "须为不小于 0 的整数（留空表示不限）" };
  }
  return { ok: true, value: n };
}

function validateAndBuildRegexPayload(draft, existingRx) {
  const d = draft && typeof draft === "object" ? draft : {};
  const name = String(d.name || "").trim();
  if (!name) return { ok: false, error: "规则名称不能为空" };

  const parsedRe = parseRegexLiteral(d.findRegex);
  if (!parsedRe.valid) return { ok: false, error: parsedRe.error };

  const placement = normalizePlacement(d.placement);
  if (!placement.length) return { ok: false, error: "请至少选择一项适用来源" };

  const markdownOnly = Boolean(d.markdownOnly);
  const promptOnly = Boolean(d.promptOnly);
  const minRes = parseOptionalDepthField(d.minDepth, "起始深度 (minDepth)");
  if (!minRes.ok) return minRes;
  const maxRes = parseOptionalDepthField(d.maxDepth, "截止深度 (maxDepth)");
  if (!maxRes.ok) return maxRes;
  if (minRes.value !== null && maxRes.value !== null && maxRes.value < minRes.value) {
    return { ok: false, error: "截止深度 (maxDepth) 不能小于起始深度 (minDepth)" };
  }

  const trimStrings = Array.isArray(d.trimStrings)
    ? normalizeTrimStrings(d.trimStrings)
    : normalizeTrimStrings(String(d.trimStringsText || "").split(/\r?\n/));

  const id = String((existingRx && existingRx.id) || d.id || "").trim() || generateRegexUuid();
  const presetId = String((existingRx && existingRx.presetId) || d.presetId || id).trim() || id;

  return {
    ok: true,
    data: {
      id: id,
      presetId: presetId,
      name: name,
      enabled: typeof d.enabled === "boolean" ? d.enabled : true,
      findRegex: parsedRe.normalized,
      replaceString: String(d.replaceString === null || d.replaceString === undefined ? "" : d.replaceString),
      trimStrings: trimStrings,
      placement: placement,
      markdownOnly: markdownOnly,
      promptOnly: promptOnly,
      runOnEdit: typeof d.runOnEdit === "boolean" ? d.runOnEdit : true,
      substituteRegex: normalizeSubstituteRegex(d.substituteRegex),
      minDepth: minRes.value,
      maxDepth: maxRes.value,
    },
  };
}

function toPresetRegexRecord(data, existingRaw) {
  const id = String((existingRaw && existingRaw.id) || data.presetId || data.id || "").trim() || generateRegexUuid();
  return {
    id: id,
    scriptName: data.name,
    disabled: !Boolean(data.enabled),
    placement: normalizePlacement(data.placement),
    findRegex: data.findRegex,
    replaceString: data.replaceString,
    trimStrings: normalizeTrimStrings(data.trimStrings),
    runOnEdit: Boolean(data.runOnEdit),
    markdownOnly: Boolean(data.markdownOnly),
    promptOnly: Boolean(data.promptOnly),
    substituteRegex: normalizeSubstituteRegex(data.substituteRegex),
    minDepth: normalizeOptionalDepth(data.minDepth),
    maxDepth: normalizeOptionalDepth(data.maxDepth),
  };
}

function toTavernRegexRecord(data, existingRaw) {
  const base = existingRaw && typeof existingRaw === "object" ? Object.assign({}, existingRaw) : {};
  const p = normalizePlacement(data.placement);
  base.id = String((existingRaw && existingRaw.id) || data.id || "").trim() || generateRegexUuid();
  base.script_name = data.name;
  base.enabled = Boolean(data.enabled);
  base.find_regex = data.findRegex;
  base.replace_string = data.replaceString;
  base.trim_strings = normalizeTrimStrings(data.trimStrings);
  base.source = {
    user_input: p.indexOf(1) !== -1,
    ai_output: p.indexOf(2) !== -1,
    slash_command: p.indexOf(3) !== -1,
    world_info: p.indexOf(5) !== -1,
    reasoning: p.indexOf(6) !== -1,
  };
  base.destination = {
    display: Boolean(data.markdownOnly),
    prompt: Boolean(data.promptOnly),
  };
  base.run_on_edit = Boolean(data.runOnEdit);
  base.min_depth = normalizeOptionalDepth(data.minDepth);
  base.max_depth = normalizeOptionalDepth(data.maxDepth);
  return base;
}

function upsertRegexInTavernList(list, data, matchTarget) {
  if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
  const target = matchTarget || { id: data.id, presetId: data.presetId, name: data.name };
  const hitIndices = findRegexTargetIndices(list, target);
  let out;
  if (!hitIndices.length) {
    out = list.concat([toTavernRegexRecord(data, null)]);
  } else {
    const primary = hitIndices[0];
    out = [];
    list.forEach(function (item, idx) {
      if (idx === primary) {
        out.push(toTavernRegexRecord(data, item));
      } else if (hitIndices.indexOf(idx) === -1) {
        out.push(item);
      }
    });
  }
  return out;
}

function upsertRegexInPreset(preset, data, matchTarget) {
  if (!preset || typeof preset !== "object") throw new Error("预设对象无效");
  if (!preset.extensions) preset.extensions = {};
  if (!Array.isArray(preset.extensions.regex_scripts)) preset.extensions.regex_scripts = [];
  const scripts = preset.extensions.regex_scripts;
  const target = matchTarget || { id: data.presetId || data.id, presetId: data.presetId, name: data.name };
  const hitIndices = findRegexTargetIndices(scripts, target);
  if (!hitIndices.length) {
    scripts.push(toPresetRegexRecord(data, null));
  } else {
    const primary = hitIndices[0];
    const updated = toPresetRegexRecord(data, scripts[primary]);
    for (let i = scripts.length - 1; i >= 0; i--) {
      if (i === primary) {
        scripts[i] = updated;
      } else if (hitIndices.indexOf(i) !== -1) {
        scripts.splice(i, 1);
      }
    }
  }
  return true;
}

function deleteRegexFromTavernList(list, target) {
  if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
  const hitIndices = findRegexTargetIndices(list, target);
  if (!hitIndices.length) return list.slice();
  return list.filter(function (_item, idx) { return hitIndices.indexOf(idx) === -1; });
}

function deleteRegexFromPreset(preset, target) {
  if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) {
    throw new Error("预设缺少 extensions.regex_scripts 结构");
  }
  const scripts = preset.extensions.regex_scripts;
  const hitIndices = findRegexTargetIndices(scripts, target);
  if (!hitIndices.length) return false;
  for (let i = hitIndices.length - 1; i >= 0; i--) {
    scripts.splice(hitIndices[i], 1);
  }
  return true;
}

function escapeRegexLiteral(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

function normalizeBannedWords(words) {
  if (!Array.isArray(words)) return [];
  const seen = {};
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = String(words[i] || "").trim().slice(0, MAX_BANNED_WORD_LEN);
    if (!w || seen[w]) continue;
    seen[w] = true;
    out.push(w);
    if (out.length >= MAX_BANNED_WORDS) break;
  }
  return out;
}

function compileBannedRegex(words) {
  const clean = normalizeBannedWords(words);
  if (clean.length === 0) {
    return "/^(?!)/";
  }
  const sorted = clean.slice().sort(function (a, b) {
    return (b.length - a.length) || (a < b ? -1 : (a > b ? 1 : 0));
  });
  const alts = sorted.map(function (w) {
    const esc = escapeRegexLiteral(w);
    if (/^[A-Za-z0-9_ ]+$/.test(w) && w.trim()) {
      return "(?<![A-Za-z0-9_])" + esc + "(?![A-Za-z0-9_])";
    }
    const suffixGuard = (w.endsWith("的") || w.endsWith("地")) ? "" : "(?![的里中])";
    if (/^(?:从|在)?某种/.test(w)) {
      return "(?:(?<=(?:^|[，,。！？；：\\n])[ \\t]*)" + esc + suffixGuard + "[，,、]?[ \\t]*|" + esc + suffixGuard + ")";
    }
    return esc + suffixGuard;
  });
  return "/(?:" + alts.join("|") + ")" + BANNED_EXEMPTION_GUARD + "/gi";
}

function readPresetBannedWords(preset) {
  const ext = preset && preset.extensions;
  const thVars = ext && ext.tavern_helper && ext.tavern_helper.variables;
  if (thVars && Array.isArray(thVars.yd_banned_words)) {
    return normalizeBannedWords(thVars.yd_banned_words);
  }
  return DEFAULT_BANNED_WORDS.slice();
}

function hasBannedRegexEntry(list) {
  if (!Array.isArray(list)) return false;
  return list.some(function (item) {
    if (!item) return false;
    const itemId = String(item.id || "").trim();
    const itemName = String((isTavernRegexShape(item) ? item.script_name : item.scriptName) || "").trim();
    return itemId === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME;
  });
}

function buildDefaultBannedRegexData(words) {
  const clean = normalizeBannedWords(words);
  return {
    id: BANNED_REGEX_ID,
    presetId: BANNED_REGEX_ID,
    name: BANNED_REGEX_NAME,
    enabled: true,
    findRegex: compileBannedRegex(clean),
    replaceString: "",
    trimStrings: [],
    placement: [2],
    markdownOnly: false,
    promptOnly: true,
    runOnEdit: true,
    substituteRegex: 0,
    minDepth: null,
    maxDepth: null,
  };
}

function restoreBannedRegexInTavernList(list, words) {
  const data = buildDefaultBannedRegexData(words);
  return upsertRegexInTavernList(list, data, {
    id: BANNED_REGEX_ID,
    presetId: BANNED_REGEX_ID,
    name: BANNED_REGEX_NAME,
  });
}

function restoreBannedRegexInPreset(preset, words) {
  const data = buildDefaultBannedRegexData(words);
  return upsertRegexInPreset(preset, data, {
    id: BANNED_REGEX_ID,
    presetId: BANNED_REGEX_ID,
    name: BANNED_REGEX_NAME,
  });
}

function buildFactoryMetaSpecs(baseline) {
  const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
  const rawList = (b && Array.isArray(b.regexScripts)) ? b.regexScripts : [];
  const specs = [];
  const seen = {};
  rawList.forEach(function (raw) {
    if (!raw || typeof raw !== "object") return;
    const norm = normalizeRegexEntry(raw);
    if (!norm) return;
    const key = norm.id || norm.name;
    if (!key || seen[key]) return;
    seen[key] = true;
    specs.push({
      id: norm.id,
      name: norm.name,
      enabled: norm.enabled,
      placement: norm.placement.slice(),
      markdownOnly: norm.markdownOnly,
      promptOnly: norm.promptOnly,
      runOnEdit: norm.runOnEdit,
      substituteRegex: norm.substituteRegex,
      minDepth: norm.minDepth,
      maxDepth: norm.maxDepth,
    });
  });
  return specs;
}

function restoreFactoryRegexRecords(curList, baseline, bannedWords, fallbackList, toRecordFn) {
  const safeCur = Array.isArray(curList) ? curList : [];
  const safeFallback = Array.isArray(fallbackList) ? fallbackList : [];
  const bannedList = Array.isArray(bannedWords) ? bannedWords : DEFAULT_BANNED_WORDS;
  const specs = buildFactoryMetaSpecs(baseline);
  const consumed = {};
  const restored = [];
  let handledBanned = false;

  specs.forEach(function (meta) {
    const target = { id: meta.id, presetId: meta.id, name: meta.name };
    const hitIndices = findRegexTargetIndices(safeCur, target);
    hitIndices.forEach(function (idx) { consumed[idx] = true; });
    const curRaw = hitIndices.length ? safeCur[hitIndices[0]] : null;

    if (meta.id === BANNED_REGEX_ID || meta.name === BANNED_REGEX_NAME) {
      handledBanned = true;
      const bannedData = Object.assign(buildDefaultBannedRegexData(bannedList), {
        id: (curRaw && curRaw.id) ? String(curRaw.id).trim() : meta.id,
        presetId: meta.id,
        name: meta.name || BANNED_REGEX_NAME,
        enabled: meta.enabled,
        placement: meta.placement.slice(),
        markdownOnly: meta.markdownOnly,
        promptOnly: meta.promptOnly,
        runOnEdit: meta.runOnEdit,
        substituteRegex: meta.substituteRegex,
        minDepth: meta.minDepth,
        maxDepth: meta.maxDepth,
      });
      restored.push(toRecordFn(bannedData, curRaw));
      return;
    }

    const fbIndices = (!curRaw && safeFallback.length) ? findRegexTargetIndices(safeFallback, target) : [];
    const srcRaw = curRaw || (fbIndices.length ? safeFallback[fbIndices[0]] : null);
    if (!srcRaw) return;
    const srcNorm = normalizeRegexEntry(srcRaw);
    if (!srcNorm || !srcNorm.findRegex) return;

    const mergedData = Object.assign({}, srcNorm, {
      id: (curRaw && curRaw.id) ? String(curRaw.id).trim() : meta.id,
      presetId: meta.id,
      name: meta.name,
      enabled: meta.enabled,
      placement: meta.placement.slice(),
      markdownOnly: meta.markdownOnly,
      promptOnly: meta.promptOnly,
      runOnEdit: meta.runOnEdit,
      substituteRegex: meta.substituteRegex,
      minDepth: meta.minDepth,
      maxDepth: meta.maxDepth,
    });
    restored.push(toRecordFn(mergedData, curRaw));
  });

  if (!handledBanned) {
    const bannedHits = findRegexTargetIndices(safeCur, { id: BANNED_REGEX_ID, presetId: BANNED_REGEX_ID, name: BANNED_REGEX_NAME });
    bannedHits.forEach(function (idx) { consumed[idx] = true; });
    const bannedCur = bannedHits.length ? safeCur[bannedHits[0]] : null;
    restored.push(toRecordFn(buildDefaultBannedRegexData(bannedList), bannedCur));
  }

  safeCur.forEach(function (item, idx) {
    if (!consumed[idx]) restored.push(item);
  });
  return restored;
}

function restoreFactoryRegexesInTavernList(list, baseline, bannedWords, fallbackList) {
  return restoreFactoryRegexRecords(list, baseline, bannedWords, fallbackList, toTavernRegexRecord);
}

function restoreFactoryRegexesInPreset(preset, baseline, bannedWords) {
  if (!preset || typeof preset !== "object") throw new Error("预设对象无效");
  if (!preset.extensions) preset.extensions = {};
  const cur = Array.isArray(preset.extensions.regex_scripts) ? preset.extensions.regex_scripts : [];
  preset.extensions.regex_scripts = restoreFactoryRegexRecords(cur, baseline, bannedWords, null, function (data, curRaw) {
    const keepRaw = curRaw && curRaw.id === (data.presetId || data.id) ? curRaw : null;
    return toPresetRegexRecord(data, keepRaw);
  });
  return true;
}

function applyBannedRegexToTavernList(list, nextFindRegex) {
  if (!Array.isArray(list)) {
    throw new Error("酒馆正则列表格式异常，无法更新禁词清洗规则");
  }
  let found = false;
  const mapped = list.map(function (item) {
    if (!item) return item;
    const itemId = String(item.id || "");
    const itemName = String(item.script_name || "");
    if (itemId === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME) {
      found = true;
      return Object.assign({}, item, {
        find_regex: nextFindRegex,
        replace_string: "",
      });
    }
    return item;
  });
  if (!found) {
    throw new Error("未找到「" + BANNED_REGEX_NAME + "」正则规则，词表变更未写入正则");
  }
  return mapped;
}

function applyBannedRegexToPreset(preset, nextFindRegex) {
  if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) {
    throw new Error("预设缺少 extensions.regex_scripts 结构");
  }
  let found = false;
  preset.extensions.regex_scripts.forEach(function (item) {
    if (!item) return;
    const itemName = String(item.scriptName || "");
    if (String(item.id || "") === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME) {
      item.findRegex = nextFindRegex;
      item.replaceString = "";
      found = true;
    }
  });
  if (!found) {
    throw new Error("预设中未找到「" + BANNED_REGEX_NAME + "」正则规则，词表变更未写入正则");
  }
  return true;
}

function writePresetBannedWords(preset, words) {
  if (!preset || typeof preset !== "object") {
    throw new Error("预设对象无效");
  }
  const clean = normalizeBannedWords(words);
  applyBannedRegexToPreset(preset, compileBannedRegex(clean));
  if (!preset.extensions.tavern_helper) preset.extensions.tavern_helper = { scripts: [], variables: {} };
  if (!preset.extensions.tavern_helper.variables) preset.extensions.tavern_helper.variables = {};
  preset.extensions.tavern_helper.variables.yd_banned_words = clean;
  return clean;
}

function addBannedWord(words, rawInput) {
  const current = normalizeBannedWords(words);
  const val = String(rawInput || "").trim();
  if (!val) return { words: current, added: false, reason: "empty" };
  if (val.length > MAX_BANNED_WORD_LEN) return { words: current, added: false, reason: "too_long" };
  if (current.indexOf(val) !== -1) return { words: current, added: false, reason: "duplicate" };
  if (current.length >= MAX_BANNED_WORDS) return { words: current, added: false, reason: "limit" };
  return { words: current.concat([val]), added: true, reason: "ok" };
}

function removeBannedWord(words, targetWord) {
  const cleanTarget = String(targetWord || "").trim();
  return normalizeBannedWords(words).filter(function (w) {
    return w !== cleanTarget;
  });
}

function parseDepthInt(rawDepth, label) {
  const str = String(rawDepth === null || rawDepth === undefined ? "" : rawDepth).trim();
  if (!str) throw new Error((label || "深度") + "不能为空");
  const n = Number(str);
  if (!isFinite(n) || Math.floor(n) !== n || n < 0 || n > 999) {
    throw new Error((label || "深度") + "须为 0~999 的整数");
  }
  return n;
}

function isBeautifyCardEntry(normRx) {
  if (!normRx) return false;
  return BEAUTIFY_CARD_TARGETS.some(function (t) {
    return normRx.id === t.id || normRx.presetId === t.presetId || normRx.name === t.name;
  });
}

function resolveSummaryDepthConfig(regexList) {
  const safeList = Array.isArray(regexList) ? regexList : [];
  let nearRx = null;
  let farRx = null;
  const beautifyMatches = [];
  safeList.forEach(function (rx) {
    if (!rx) return;
    const n = normalizeRegexEntry(rx);
    if (n.id === NEAR_SUMMARY_REGEX_ID || n.presetId === NEAR_SUMMARY_REGEX_ID || n.name === NEAR_SUMMARY_REGEX_NAME) {
      nearRx = n;
    } else if (n.id === FAR_PROSE_REGEX_ID || n.presetId === FAR_PROSE_REGEX_ID || n.name === FAR_PROSE_REGEX_NAME) {
      farRx = n;
    } else if (isBeautifyCardEntry(n)) {
      beautifyMatches.push(n);
    }
  });
  let memoryDepth = DEFAULT_MEMORY_DEPTH;
  if (farRx && typeof farRx.minDepth === "number" && isFinite(farRx.minDepth)) {
    memoryDepth = Math.max(0, Math.floor(farRx.minDepth));
  } else if (nearRx && typeof nearRx.maxDepth === "number" && isFinite(nearRx.maxDepth)) {
    memoryDepth = Math.max(1, Math.floor(nearRx.maxDepth) + 1);
  }
  let beautifyDepth = beautifyMatches.length > 0 ? 0 : DEFAULT_BEAUTIFY_DEPTH;
  for (let i = 0; i < beautifyMatches.length; i++) {
    const m = beautifyMatches[i];
    if (typeof m.maxDepth === "number" && isFinite(m.maxDepth)) {
      beautifyDepth = Math.max(1, Math.floor(m.maxDepth) + 1);
      break;
    }
  }
  return {
    beautifyDepth: beautifyDepth,
    beautifyPresent: beautifyMatches.length > 0,
    memoryDepth: memoryDepth,
    summaryDepth: memoryDepth,
    nearPresent: Boolean(nearRx),
    farPresent: Boolean(farRx),
    tieringEnabled: Boolean((farRx && farRx.enabled) || (nearRx && nearRx.enabled)),
  };
}

function collectRegexIndexSet(list, targets) {
  const indexSet = {};
  (targets || []).forEach(function (t) {
    findRegexTargetIndices(list, t).forEach(function (idx) {
      indexSet[idx] = true;
    });
  });
  return indexSet;
}

function applyBeautifyDepthToTavernList(list, rawDepth) {
  if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
  const depth = parseDepthInt(rawDepth, "美化渲染楼层");
  const beautifySet = collectRegexIndexSet(list, BEAUTIFY_CARD_TARGETS);
  const nextMax = depth === 0 ? null : (depth - 1);
  return list.map(function (item, idx) {
    if (!item) return item;
    if (beautifySet[idx]) {
      return Object.assign({}, item, {
        min_depth: null,
        max_depth: nextMax,
      });
    }
    return item;
  });
}

function applyBeautifyDepthToPreset(preset, rawDepth) {
  if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
  const depth = parseDepthInt(rawDepth, "美化渲染楼层");
  const scripts = preset.extensions.regex_scripts;
  const beautifySet = collectRegexIndexSet(scripts, BEAUTIFY_CARD_TARGETS);
  const nextMax = depth === 0 ? null : (depth - 1);
  let touched = false;
  scripts.forEach(function (item, idx) {
    if (!item) return;
    if (beautifySet[idx]) {
      item.minDepth = null;
      item.maxDepth = nextMax;
      touched = true;
    }
  });
  return touched;
}

function applyMemoryDepthToTavernList(list, rawDepth) {
  if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
  const depth = parseDepthInt(rawDepth, "记忆分层楼层");
  const nearTarget = { id: NEAR_SUMMARY_REGEX_ID, presetId: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
  const farTarget = { id: FAR_PROSE_REGEX_ID, presetId: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };
  const nearIdx = findRegexTargetIndices(list, nearTarget);
  const farIdx = findRegexTargetIndices(list, farTarget);
  const farWasEnabled = farIdx.some(function (i) { return Boolean(list[i] && list[i].enabled); });
  return list.map(function (item, idx) {
    if (!item) return item;
    if (nearIdx.indexOf(idx) !== -1) {
      const nextEnabled = depth === 0 ? false : (farWasEnabled ? true : Boolean(item.enabled));
      return Object.assign({}, item, {
        enabled: nextEnabled,
        min_depth: 0,
        max_depth: depth === 0 ? 0 : (depth - 1),
      });
    }
    if (farIdx.indexOf(idx) !== -1) {
      return Object.assign({}, item, {
        min_depth: depth,
        max_depth: null,
      });
    }
    return item;
  });
}

function applyMemoryDepthToPreset(preset, rawDepth) {
  if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
  const depth = parseDepthInt(rawDepth, "记忆分层楼层");
  const scripts = preset.extensions.regex_scripts;
  const nearTarget = { id: NEAR_SUMMARY_REGEX_ID, presetId: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
  const farTarget = { id: FAR_PROSE_REGEX_ID, presetId: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };
  const nearIdx = findRegexTargetIndices(scripts, nearTarget);
  const farIdx = findRegexTargetIndices(scripts, farTarget);
  const farWasEnabled = farIdx.some(function (i) { return Boolean(scripts[i] && !scripts[i].disabled); });
  let touched = false;
  nearIdx.forEach(function (idx) {
    const nextDisabled = depth === 0 ? true : (farWasEnabled ? false : Boolean(scripts[idx].disabled));
    scripts[idx].disabled = nextDisabled;
    scripts[idx].minDepth = 0;
    scripts[idx].maxDepth = depth === 0 ? 0 : (depth - 1);
    touched = true;
  });
  farIdx.forEach(function (idx) {
    scripts[idx].minDepth = depth;
    scripts[idx].maxDepth = null;
    touched = true;
  });
  return touched;
}

const DRAFT_TAG_NAME_SRC = "[a-zA-Z_\\u4e00-\\u9fff][\\w:\\u4e00-\\u9fff-]*";
const DRAFT_ATTR_SRC = "(?:[ \\t]+(?:[a-zA-Z_\\u4e00-\\u9fff][\\w:\\u4e00-\\u9fff-]*=(?:\"[^\"\\r\\n<>]*\"|'[^'\\r\\n<>]*'|[^\\s\"'<>`]+)|open|hidden|disabled|checked|selected|readonly))";
const DRAFT_INNER_TAG_RE = new RegExp(
  "<(?:\\/" + DRAFT_TAG_NAME_SRC + "[ \\t]*|" + DRAFT_TAG_NAME_SRC + "(?:" + DRAFT_ATTR_SRC + "*[ \\t]*\\/?))>",
  "g"
);
const DRAFT_KEEP_TAG_RE = /^<\/?(?:br|hr)(?:[ \t]*\/?)?>$/i;

function isDraftStartAnchor(src, idx) {
  let k = idx - 1;
  while (k >= 0 && (src[k] === " " || src[k] === "\t")) k -= 1;
  if (k < 0 || src[k] === "\n") return true;
  if (src[k] === ">") {
    const tail = src.slice(Math.max(0, k - 63), k + 1);
    return /<\/[a-zA-Z]+>$/.test(tail);
  }
  return false;
}

function skipInlineBacktickSpan(src, startIdx, eolIdx) {
  let tickLen = 0;
  while (startIdx + tickLen < eolIdx && src[startIdx + tickLen] === "`") {
    tickLen += 1;
  }
  let scan = startIdx + tickLen;
  while (scan < eolIdx) {
    if (src[scan] === "`") {
      let run = 0;
      while (scan + run < eolIdx && src[scan + run] === "`") run += 1;
      if (run === tickLen) return { closed: true, next: scan + run };
      scan += run;
    } else {
      scan += 1;
    }
  }
  return { closed: false, next: eolIdx };
}

function matchClosingFenceOffset(src, afterHeaderIdx, marker) {
  const n = src.length;
  let pos = afterHeaderIdx;
  while (pos < n) {
    const nl = src.indexOf("\n", pos);
    if (nl === -1) return -1;
    const lineStart = nl + 1;
    const nextNl = src.indexOf("\n", lineStart);
    const lineEnd = nextNl === -1 ? n : (src[nextNl - 1] === "\r" ? nextNl - 1 : nextNl);
    const line = src.slice(lineStart, lineEnd);
    const trimmed = line.replace(/^[ \t]+|[ \t]+$/g, "");
    if (trimmed.indexOf(marker) === 0 && trimmed.replace(new RegExp("^" + marker[0] + "+"), "") === "") {
      return lineEnd;
    }
    pos = lineStart;
  }
  return -1;
}

function matchClosingNativeThinkOffset(src, afterOpenIdx, tagName) {
  const closeRe = new RegExp("</" + tagName + "\\b[^<>]*>", "gi");
  closeRe.lastIndex = afterOpenIdx;
  let m;
  while ((m = closeRe.exec(src))) {
    if (m.index === 0 || src[m.index - 1] !== "`") {
      return m.index + m[0].length;
    }
  }
  return -1;
}

function locateDraftBodies(src) {
  const n = src.length;
  const spans = [];
  let i = 0;

  while (i < n) {
    if (i === 0 || src[i - 1] === "\n") {
      const fenceHeader = src.slice(i).match(/^[ \t]*(```|~~~)[^\r\n]*/);
      if (fenceHeader) {
        const closedEnd = matchClosingFenceOffset(src, i + fenceHeader[0].length, fenceHeader[1]);
        if (closedEnd === -1) break;
        i = closedEnd;
        continue;
      }
    }
    if (src.startsWith("<!--", i)) {
      const cEnd = src.indexOf("-->", i + 4);
      if (cEnd === -1) break;
      i = cEnd + 3;
      continue;
    }
    if (src[i] === "`") {
      const eol = src.indexOf("\n", i);
      i = skipInlineBacktickSpan(src, i, eol === -1 ? n : eol).next;
      continue;
    }
    if (src[i] === "<") {
      const nativeOpen = src.slice(i).match(/^<(think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\s>])[^<>]*>/i);
      if (nativeOpen) {
        const nativeEnd = matchClosingNativeThinkOffset(src, i + nativeOpen[0].length, nativeOpen[1]);
        if (nativeEnd === -1) break;
        i = nativeEnd;
        continue;
      }
      if (isDraftStartAnchor(src, i)) {
        const openMatch = src.slice(i).match(/^<draft(?=[\s>])[^<>]*>/i);
        if (openMatch) {
          const bodyStart = i + openMatch[0].length;
          let j = bodyStart;
          let closedDraft = false;

          while (j < n) {
            if (src[j - 1] === "\n") {
              const innerFence = src.slice(j).match(/^[ \t]*(```|~~~)[^\r\n]*/);
              if (innerFence) {
                const innerFenceEnd = matchClosingFenceOffset(src, j + innerFence[0].length, innerFence[1]);
                if (innerFenceEnd === -1) break;
                j = innerFenceEnd;
                continue;
              }
            }
            if (src[j] === "`") {
              const eol = src.indexOf("\n", j);
              j = skipInlineBacktickSpan(src, j, eol === -1 ? n : eol).next;
              continue;
            }
            if (src[j] === "<") {
              if (src.startsWith("<!--", j)) {
                const cEnd = src.indexOf("-->", j + 4);
                if (cEnd !== -1) {
                  j = cEnd + 3;
                  continue;
                }
              }
              const innerNative = src.slice(j).match(/^<(think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\s>])[^<>]*>/i);
              if (innerNative) {
                const innerNativeEnd = matchClosingNativeThinkOffset(src, j + innerNative[0].length, innerNative[1]);
                if (innerNativeEnd !== -1) {
                  j = innerNativeEnd;
                  continue;
                }
              }
              const nestedInlineDraft = src.slice(j).match(/^<draft(?=[\s>])[^<>]*>(?:`[^`\r\n]*?`|[^\r\n<]|<(?!draft\b|\/draft\b[^<>]*>))*<\/draft\b[^<>]*>/i);
              if (nestedInlineDraft) {
                j += nestedInlineDraft[0].length;
                continue;
              }
              if (j === 0 || src[j - 1] !== "`") {
                const eolClose = src.slice(j).match(/^<\/draft\b[ \t]*>[ \t]*(?=\r?\n|$|<)/i);
                if (eolClose) {
                  spans.push({ start: bodyStart, end: j });
                  i = j + eolClose[0].length;
                  closedDraft = true;
                  break;
                }
              }
            }
            j += 1;
          }
          if (closedDraft) continue;
          break;
        }
      }
    }
    i += 1;
  }
  return spans;
}

function sanitizeDraftInnerTags(messageText) {
  if (typeof messageText !== "string" || !/<draft(?=[\s>])/i.test(messageText)) {
    return messageText;
  }
  const spans = locateDraftBodies(messageText);
  if (!spans.length) return messageText;

  let out = "";
  let cursor = 0;
  let changed = false;
  for (let sIdx = 0; sIdx < spans.length; sIdx++) {
    const sp = spans[sIdx];
    const body = messageText.slice(sp.start, sp.end);
    const next = body.replace(DRAFT_INNER_TAG_RE, function (m) {
      if (DRAFT_KEEP_TAG_RE.test(m)) return m;
      return "‹" + m.slice(1, -1) + "›";
    });
    if (next !== body) changed = true;
    out += messageText.slice(cursor, sp.start) + next;
    cursor = sp.end;
  }
  if (!changed) return messageText;
  return out + messageText.slice(cursor);
}
