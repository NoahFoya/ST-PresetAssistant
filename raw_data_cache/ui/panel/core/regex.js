import { DEFAULT_MEMORY_DEPTH, FACTORY_BASELINE, FAR_PROSE_REGEX_ID, FAR_PROSE_REGEX_NAME, NEAR_SUMMARY_REGEX_ID, NEAR_SUMMARY_REGEX_NAME, REGEX_BEAUTIFY_PREFIX, REGEX_CLEANER_PREFIX, REGEX_HIDE_PREFIX, REGEX_PLACEMENT_OPTIONS, REGEX_PLACEMENT_SHORT, REGEX_TOOLTIPS } from "./constants.js";

// Pure regex normalization, CRUD, validation, depth sync, and draft inner-tag sanitization.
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


function normalizeOptionalDepth(val, minAllowed) {
  if (val === null || val === undefined || String(val).trim() === "") return null;
  const n = Number(val);
  const floor = typeof minAllowed === "number" ? minAllowed : 0;
  return isFinite(n) && n >= floor ? Math.round(n) : null;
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

function isTavernRegexShape(raw) {
  if (!raw || typeof raw !== "object") return false;
  return ("script_name" in raw) || ("source" in raw) || ("destination" in raw);
}

function isNormalizedRegexShape(raw) {
  if (!raw || typeof raw !== "object") return false;
  return ("name" in raw) && ("enabled" in raw) && !isTavernRegexShape(raw) && !("scriptName" in raw) && !("disabled" in raw);
}

function normalizeRegexEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || "").trim();
  if (isNormalizedRegexShape(raw)) {
    return {
      id: id,
      name: String(raw.name || id).trim(),
      enabled: Boolean(raw.enabled),
      findRegex: String(raw.findRegex || ""),
      replaceString: String(raw.replaceString || ""),
      trimStrings: normalizeTrimStrings(raw.trimStrings),
      placement: normalizePlacement(raw.placement),
      markdownOnly: Boolean(raw.markdownOnly),
      promptOnly: Boolean(raw.promptOnly),
      runOnEdit: typeof raw.runOnEdit === "boolean" ? raw.runOnEdit : true,
      minDepth: normalizeOptionalDepth(raw.minDepth, -1),
      maxDepth: normalizeOptionalDepth(raw.maxDepth, 0),
    };
  }
  if (isTavernRegexShape(raw)) {
    const dest = raw.destination && typeof raw.destination === "object" ? raw.destination : {};
    return {
      id: id,
      name: String(raw.script_name || id).trim(),
      enabled: Boolean(raw.enabled),
      findRegex: String(raw.find_regex || ""),
      replaceString: String(raw.replace_string || ""),
      trimStrings: normalizeTrimStrings(raw.trim_strings),
      placement: normalizePlacement(raw.source),
      markdownOnly: Boolean(dest.display),
      promptOnly: Boolean(dest.prompt),
      runOnEdit: typeof raw.run_on_edit === "boolean" ? raw.run_on_edit : true,
      minDepth: normalizeOptionalDepth(raw.min_depth, -1),
      maxDepth: normalizeOptionalDepth(raw.max_depth, 0),
    };
  }
  return {
    id: id,
    name: String(raw.scriptName || id).trim(),
    enabled: !Boolean(raw.disabled),
    findRegex: String(raw.findRegex || ""),
    replaceString: String(raw.replaceString || ""),
    trimStrings: normalizeTrimStrings(raw.trimStrings),
    placement: normalizePlacement(raw.placement),
    markdownOnly: Boolean(raw.markdownOnly),
    promptOnly: Boolean(raw.promptOnly),
    runOnEdit: typeof raw.runOnEdit === "boolean" ? raw.runOnEdit : true,
    minDepth: normalizeOptionalDepth(raw.minDepth, -1),
    maxDepth: normalizeOptionalDepth(raw.maxDepth, 0),
  };
}

function normalizeRegexList(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  list.forEach(function (item) {
    const norm = normalizeRegexEntry(item);
    if (norm) out.push(norm);
  });
  return out;
}

function classifyRegexSections(regexList) {
  const safeList = Array.isArray(regexList) ? regexList : [];
  const beautifyItems = [];
  const hideItems = [];
  const cleanerItems = [];
  const otherItems = [];

  safeList.forEach(function (rx) {
    const name = String(rx.name || "").trim();
    if (name.indexOf(REGEX_BEAUTIFY_PREFIX) === 0) {
      beautifyItems.push(rx);
    } else if (name.indexOf(REGEX_HIDE_PREFIX) === 0) {
      hideItems.push(rx);
    } else if (name.indexOf(REGEX_CLEANER_PREFIX) === 0) {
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
    const id = String(target.id || "").trim();
    return { id: id, name: String(target.name || "").trim() };
  }
  const sid = String(target || "").trim();
  return { id: sid, name: "" };
}

function findRegexTargetIndices(list, target) {
  const spec = resolveRegexTarget(target);
  const arr = Array.isArray(list) ? list : [];
  const byId = [];
  const byName = [];
  arr.forEach(function (item, idx) {
    if (!item) return;
    const itemId = String(item.id || "").trim();
    const itemName = String((isTavernRegexShape(item) ? item.script_name : (item.scriptName || item.name)) || "").trim();
    if (itemId && spec.id && itemId === spec.id) {
      byId.push(idx);
    } else if (spec.name && itemName === spec.name) {
      byName.push(idx);
    }
  });
  return byId.length > 0 ? byId : byName;
}

function ensureTavernList(list) {
  if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
  return list;
}

function getPresetRegexScripts(preset, createIfMissing) {
  if (!preset || typeof preset !== "object") return null;
  if (!preset.extensions) {
    if (!createIfMissing) return null;
    preset.extensions = {};
  }
  if (!Array.isArray(preset.extensions.regex_scripts)) {
    if (!createIfMissing) return null;
    preset.extensions.regex_scripts = [];
  }
  return preset.extensions.regex_scripts;
}

function applyRegexToggleToTavernList(list, target, nextEnabled, matchOut) {
  const safeList = ensureTavernList(list);
  const hitIndices = findRegexTargetIndices(safeList, target);
  if (matchOut) matchOut.matched = hitIndices.length > 0;
  if (!hitIndices.length) return safeList.slice();
  const enableFlag = Boolean(nextEnabled);
  return safeList.map(function (item, idx) {
    return hitIndices.indexOf(idx) !== -1 ? Object.assign({}, item, { enabled: enableFlag }) : item;
  });
}

function hasUnescapedSlash(body) {
  let escaped = false;
  let inClass = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
    } else if (ch === "[" && !inClass) {
      inClass = true;
    } else if (ch === "]" && inClass) {
      inClass = false;
    } else if (ch === "/" && !inClass) {
      return true;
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

function parseOptionalDepthField(raw, labelText, minAllowed) {
  const s = raw === null || raw === undefined ? "" : String(raw).trim();
  if (!s) return { ok: true, value: null };
  const n = Number(s);
  const floor = typeof minAllowed === "number" ? minAllowed : 0;
  if (!isFinite(n) || n < floor || Math.floor(n) !== n) {
    return { ok: false, error: labelText + "须为不小于 " + floor + " 的整数（留空表示不限）" };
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
  const minRes = parseOptionalDepthField(d.minDepth, "起始深度 (minDepth)", -1);
  if (!minRes.ok) return minRes;
  const maxRes = parseOptionalDepthField(d.maxDepth, "截止深度 (maxDepth)", 0);
  if (!maxRes.ok) return maxRes;
  if (minRes.value !== null && maxRes.value !== null && maxRes.value < minRes.value) {
    return { ok: false, error: "截止深度 (maxDepth) 不能小于起始深度 (minDepth)" };
  }

  const trimStrings = Array.isArray(d.trimStrings)
    ? normalizeTrimStrings(d.trimStrings)
    : normalizeTrimStrings(String(d.trimStringsText || "").split(/\r?\n/));

  const id = String((existingRx && existingRx.id) || d.id || "").trim() || generateRegexUuid();

  return {
    ok: true,
    data: {
      id: id,
      name: name,
      enabled: typeof d.enabled === "boolean" ? d.enabled : true,
      findRegex: parsedRe.normalized,
      replaceString: String(d.replaceString === null || d.replaceString === undefined ? "" : d.replaceString),
      trimStrings: trimStrings,
      placement: placement,
      markdownOnly: markdownOnly,
      promptOnly: promptOnly,
      runOnEdit: typeof d.runOnEdit === "boolean" ? d.runOnEdit : true,
      minDepth: minRes.value,
      maxDepth: maxRes.value,
    },
  };
}

function toTavernRegexRecord(data, existingRaw) {
  const base = existingRaw && typeof existingRaw === "object" && isTavernRegexShape(existingRaw)
    ? Object.assign({}, existingRaw)
    : {};
  const p = Array.isArray(data.placement) ? data.placement : normalizePlacement(data.placement);
  base.id = String((existingRaw && existingRaw.id) || data.id || "").trim() || generateRegexUuid();
  base.script_name = data.name;
  base.enabled = Boolean(data.enabled);
  base.find_regex = data.findRegex;
  base.replace_string = data.replaceString;
  base.trim_strings = Array.isArray(data.trimStrings) ? data.trimStrings.slice() : normalizeTrimStrings(data.trimStrings);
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
  base.min_depth = data.minDepth === null || typeof data.minDepth === "number" ? data.minDepth : normalizeOptionalDepth(data.minDepth, -1);
  base.max_depth = data.maxDepth === null || typeof data.maxDepth === "number" ? data.maxDepth : normalizeOptionalDepth(data.maxDepth, 0);
  return base;
}

function upsertRegexInList(list, data, target, toRecordFn) {
  const hitIndices = findRegexTargetIndices(list, target);
  if (!hitIndices.length) {
    return list.concat([toRecordFn(data, null)]);
  }
  const primary = hitIndices[0];
  const out = [];
  list.forEach(function (item, idx) {
    if (idx === primary) {
      out.push(toRecordFn(data, item));
    } else if (hitIndices.indexOf(idx) === -1) {
      out.push(item);
    }
  });
  return out;
}

function upsertRegexInTavernList(list, data, matchTarget) {
  const safeList = ensureTavernList(list);
  const target = matchTarget || { id: data.id, name: data.name };
  return upsertRegexInList(safeList, data, target, toTavernRegexRecord);
}

function deleteRegexFromTavernList(list, target, matchOut) {
  const safeList = ensureTavernList(list);
  const hitIndices = findRegexTargetIndices(safeList, target);
  if (matchOut) matchOut.matched = hitIndices.length > 0;
  if (!hitIndices.length) return safeList.slice();
  return safeList.filter(function (_item, idx) { return hitIndices.indexOf(idx) === -1; });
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
      findRegex: norm.findRegex,
      replaceString: norm.replaceString,
      trimStrings: norm.trimStrings.slice(),
      placement: norm.placement.slice(),
      markdownOnly: norm.markdownOnly,
      promptOnly: norm.promptOnly,
      runOnEdit: norm.runOnEdit,
      minDepth: norm.minDepth,
      maxDepth: norm.maxDepth,
    });
  });
  return specs;
}

function restoreFactoryRegexRecords(curList, baseline, fallbackList) {
  const safeCur = Array.isArray(curList) ? curList : [];
  const safeFallback = Array.isArray(fallbackList) ? fallbackList : [];
  const specs = buildFactoryMetaSpecs(baseline);
  const consumed = {};
  const restored = [];

  specs.forEach(function (meta) {
    const target = { id: meta.id, name: meta.name };
    const hitIndices = findRegexTargetIndices(safeCur, target);
    hitIndices.forEach(function (idx) { consumed[idx] = true; });
    const curRaw = hitIndices.length ? safeCur[hitIndices[0]] : null;

    let findRegex = meta.findRegex;
    let replaceString = meta.replaceString;
    let trimStrings = meta.trimStrings.slice();
    if (!findRegex) {
      // Legacy fallback when a custom/test baseline omits canonical regex bodies
      const fbIndices = (!curRaw && safeFallback.length) ? findRegexTargetIndices(safeFallback, target) : [];
      const srcRaw = curRaw || (fbIndices.length ? safeFallback[fbIndices[0]] : null);
      const srcNorm = srcRaw ? normalizeRegexEntry(srcRaw) : null;
      if (!srcNorm || !srcNorm.findRegex) return;
      findRegex = srcNorm.findRegex;
      replaceString = srcNorm.replaceString;
      trimStrings = srcNorm.trimStrings.slice();
    }

    const mergedData = {
      id: (curRaw && curRaw.id) ? String(curRaw.id).trim() : meta.id,
      name: meta.name,
      enabled: meta.enabled,
      findRegex: findRegex,
      replaceString: replaceString,
      trimStrings: trimStrings,
      placement: meta.placement.slice(),
      markdownOnly: meta.markdownOnly,
      promptOnly: meta.promptOnly,
      runOnEdit: meta.runOnEdit,
      minDepth: meta.minDepth,
      maxDepth: meta.maxDepth,
    };
    restored.push(toTavernRegexRecord(mergedData, curRaw));
  });

  safeCur.forEach(function (item, idx) {
    if (consumed[idx]) return;
    const norm = normalizeRegexEntry(item);
    if (norm) restored.push(toTavernRegexRecord(norm, item));
  });
  return restored;
}

function restoreFactoryRegexesInTavernList(list, baseline, fallbackList) {
  return restoreFactoryRegexRecords(list, baseline, fallbackList);
}

function restoreFactoryRegexesInPreset(preset, baseline) {
  const cur = getPresetRegexScripts(preset, true);
  if (!cur) throw new Error("预设对象无效");
  preset.extensions.regex_scripts = restoreFactoryRegexRecords(cur, baseline, null);
  return true;
}

function parseDepthInt(rawDepth, label, minAllowed) {
  const str = String(rawDepth === null || rawDepth === undefined ? "" : rawDepth).trim();
  if (!str) throw new Error((label || "深度") + "不能为空");
  const n = Number(str);
  const floor = typeof minAllowed === "number" ? minAllowed : 0;
  if (!isFinite(n) || Math.floor(n) !== n || n < floor || n > 999) {
    throw new Error((label || "深度") + "须为 " + floor + "~999 的整数");
  }
  return n;
}

function resolveSummaryDepthConfig(regexList) {
  const safeList = Array.isArray(regexList) ? regexList : [];
  let nearRx = null;
  let farRx = null;
  safeList.forEach(function (rx) {
    if (!rx) return;
    const n = isNormalizedRegexShape(rx) ? rx : normalizeRegexEntry(rx);
    if (n.id === NEAR_SUMMARY_REGEX_ID || n.name === NEAR_SUMMARY_REGEX_NAME) {
      nearRx = n;
    } else if (n.id === FAR_PROSE_REGEX_ID || n.name === FAR_PROSE_REGEX_NAME) {
      farRx = n;
    }
  });
  let memoryDepth = DEFAULT_MEMORY_DEPTH;
  if (farRx && typeof farRx.minDepth === "number" && isFinite(farRx.minDepth)) {
    memoryDepth = Math.max(0, Math.floor(farRx.minDepth));
  } else if (nearRx && typeof nearRx.maxDepth === "number" && isFinite(nearRx.maxDepth)) {
    memoryDepth = Math.max(1, Math.floor(nearRx.maxDepth) + 1);
  }
  return {
    memoryDepth: memoryDepth,
    nearPresent: Boolean(nearRx),
    farPresent: Boolean(farRx),
    nearEnabled: Boolean(nearRx && nearRx.enabled),
    nearMaxDepth: (nearRx && typeof nearRx.maxDepth === "number" && isFinite(nearRx.maxDepth))
      ? Math.floor(nearRx.maxDepth)
      : (memoryDepth > 0 ? memoryDepth - 1 : 0),
    farEnabled: Boolean(farRx && farRx.enabled),
    farMinDepth: (farRx && typeof farRx.minDepth === "number" && isFinite(farRx.minDepth))
      ? Math.floor(farRx.minDepth)
      : memoryDepth,
  };
}

const NEAR_SUMMARY_TARGET = { id: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
const FAR_PROSE_TARGET = { id: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };

function resolveMemoryDepthPlan(list, rawDepth, isEnabledFn) {
  const depth = parseDepthInt(rawDepth, "记忆分层楼层");
  const nearIdx = findRegexTargetIndices(list, NEAR_SUMMARY_TARGET);
  const farIdx = findRegexTargetIndices(list, FAR_PROSE_TARGET);
  const farWasEnabled = farIdx.some(function (i) { return Boolean(list[i] && isEnabledFn(list[i])); });
  return {
    depth: depth,
    nearIdx: nearIdx,
    farIdx: farIdx,
    farWasEnabled: farWasEnabled,
    nearMaxDepth: depth === 0 ? 0 : (depth - 1),
  };
}

function applyMemoryDepthToTavernList(list, rawDepth) {
  const safeList = ensureTavernList(list);
  const plan = resolveMemoryDepthPlan(safeList, rawDepth, function (it) { return it.enabled; });
  return safeList.map(function (item, idx) {
    if (!item) return item;
    if (plan.nearIdx.indexOf(idx) !== -1) {
      const nextEnabled = plan.depth === 0 ? false : (plan.farWasEnabled ? true : Boolean(item.enabled));
      return Object.assign({}, item, {
        enabled: nextEnabled,
        min_depth: 0,
        max_depth: plan.nearMaxDepth,
      });
    }
    if (plan.farIdx.indexOf(idx) !== -1) {
      return Object.assign({}, item, {
        min_depth: plan.depth,
        max_depth: null,
      });
    }
    return item;
  });
}

const DRAFT_TAG_NAME_SRC = "[a-zA-Z_\\u4e00-\\u9fff][\\w:\\u4e00-\\u9fff-]*";
const DRAFT_ATTR_SRC = "(?:[ \\t]+(?:[a-zA-Z_\\u4e00-\\u9fff][\\w:\\u4e00-\\u9fff-]*=(?:\"[^\"\\r\\n<>]*\"|'[^'\\r\\n<>]*'|[^\\s\"'<>`]+)|open|hidden|disabled|checked|selected|readonly))";
const DRAFT_INNER_TAG_RE = new RegExp(
  "<(?:\\/" + DRAFT_TAG_NAME_SRC + "[ \\t]*|" + DRAFT_TAG_NAME_SRC + "(?:" + DRAFT_ATTR_SRC + "*[ \\t]*\\/?))>",
  "g"
);
const DRAFT_KEEP_TAG_RE = /^<\/?(?:br|hr)(?:[ \t]*\/?)?>$/i;
const RE_DRAFT_OPEN_ANY = /<draft(?=[\s>])/i;
const RE_DRAFT_CLOSE_ANY = /<\/draft\b/i;
const RE_FENCE_OPEN_Y = /[ \t]*(?:```[^`\r\n]*|~~~[^\r\n]*)(?=\r?\n|$)/y;
const RE_DRAFT_OPEN_Y = /<draft(?=[\s>])[^<>]*>/iy;
const RE_DRAFT_CLOSE_Y = /<\/draft\b[ \t]*>[ \t]*(?=\r?\n|$|<)/iy;
const RE_BT_FENCE_CLOSE = /^`+$/;
const RE_TD_FENCE_CLOSE = /^~+$/;

function isDraftStartAnchor(src, idx) {
  let k = idx - 1;
  while (k >= 0 && (src[k] === " " || src[k] === "\t")) k -= 1;
  if (k < 0 || src[k] === "\n") return true;
  if (src[k] === ">") {
    return /<\/[a-zA-Z_]+>$/.test(src.slice(Math.max(0, k - 63), k + 1));
  }
  return false;
}

function matchClosingFenceOffset(src, afterHeaderIdx, fenceChar) {
  const n = src.length;
  const closeRe = fenceChar === "`" ? RE_BT_FENCE_CLOSE : RE_TD_FENCE_CLOSE;
  let pos = afterHeaderIdx;
  while (pos < n) {
    const nl = src.indexOf("\n", pos);
    if (nl === -1) return -1;
    const lineStart = nl + 1;
    const nextNl = src.indexOf("\n", lineStart);
    const lineEnd = nextNl === -1 ? n : (src[nextNl - 1] === "\r" ? nextNl - 1 : nextNl);
    const trimmed = src.slice(lineStart, lineEnd).trim();
    if (trimmed.length >= 3 && trimmed[0] === fenceChar && closeRe.test(trimmed)) {
      return lineEnd;
    }
    pos = lineStart;
  }
  return -1;
}

function locateDraftBodies(src) {
  if (typeof src !== "string" || !RE_DRAFT_OPEN_ANY.test(src) || !RE_DRAFT_CLOSE_ANY.test(src)) {
    return [];
  }
  const n = src.length;
  const spans = [];
  let i = 0;

  while (i < n) {
    if (i === 0 || src[i - 1] === "\n") {
      RE_FENCE_OPEN_Y.lastIndex = i;
      const fenceHeader = RE_FENCE_OPEN_Y.exec(src);
      if (fenceHeader) {
        const closedEnd = matchClosingFenceOffset(src, i + fenceHeader[0].length, fenceHeader[0].trimStart()[0]);
        if (closedEnd === -1) break;
        i = closedEnd;
        continue;
      }
    }
    if (src[i] === "<" && isDraftStartAnchor(src, i)) {
      RE_DRAFT_OPEN_Y.lastIndex = i;
      const openMatch = RE_DRAFT_OPEN_Y.exec(src);
      if (openMatch) {
        const bodyStart = i + openMatch[0].length;
        let j = bodyStart;
        let closedDraft = false;

        while (j < n) {
          if (src[j - 1] === "\n") {
            RE_FENCE_OPEN_Y.lastIndex = j;
            const innerFence = RE_FENCE_OPEN_Y.exec(src);
            if (innerFence) {
              const innerFenceEnd = matchClosingFenceOffset(src, j + innerFence[0].length, innerFence[0].trimStart()[0]);
              if (innerFenceEnd === -1) break;
              j = innerFenceEnd;
              continue;
            }
          }
          if (src[j] === "<" && (j === 0 || src[j - 1] !== "`")) {
            RE_DRAFT_CLOSE_Y.lastIndex = j;
            const closeMatch = RE_DRAFT_CLOSE_Y.exec(src);
            if (closeMatch) {
              spans.push({ start: bodyStart, end: j });
              i = j + closeMatch[0].length;
              closedDraft = true;
              break;
            }
          }
          j += 1;
        }
        if (closedDraft) {
          if (!RE_DRAFT_OPEN_ANY.test(src.slice(i))) break;
          continue;
        }
        break;
      }
    }
    i += 1;
  }
  return spans;
}

function sanitizeDraftInnerTags(messageText) {
  if (typeof messageText !== "string" || !RE_DRAFT_OPEN_ANY.test(messageText) || !RE_DRAFT_CLOSE_ANY.test(messageText)) {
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

function applyTrimStrings(text, trimList) {
  let out = String(text === null || text === undefined ? "" : text);
  if (!out || !trimList || !trimList.length) return out;
  for (let i = 0; i < trimList.length; i++) {
    const t = trimList[i];
    if (t) out = out.split(t).join("");
  }
  return out;
}

function simulateRegexDraft(draft, sampleText) {
  const d = draft && typeof draft === "object" ? draft : {};
  const parsed = parseRegexLiteral(d.findRegex);
  if (!parsed.valid) {
    return { ok: false, error: parsed.error, output: "", matchCount: 0 };
  }
  const src = String(sampleText === null || sampleText === undefined ? "" : sampleText);
  const replaceTpl = String(d.replaceString === null || d.replaceString === undefined ? "" : d.replaceString);
  const trimList = Array.isArray(d.trimStrings)
    ? normalizeTrimStrings(d.trimStrings)
    : normalizeTrimStrings(String(d.trimStringsText || "").split(/\r?\n/));

  let re;
  try {
    re = new RegExp(parsed.pattern, parsed.flags);
  } catch (err) {
    return {
      ok: false,
      error: "正则表达式语法错误：" + (err && err.message ? err.message : String(err)),
      output: "",
      matchCount: 0,
    };
  }

  function buildReplacement(matchArr) {
    const rawMatch = matchArr[0] || "";
    const trimmedMatch = applyTrimStrings(rawMatch, trimList);
    const namedGroups = matchArr.groups && typeof matchArr.groups === "object" ? matchArr.groups : null;
    return replaceTpl.replace(/\{\{match\}\}|\$\$|\$&|\$<([^>]+)>|\$(\d{1,2})/gi, function (tok, namedKey, numKey) {
      if (tok.toLowerCase() === "{{match}}") return trimmedMatch;
      if (tok === "$$") return "$";
      if (tok === "$&") return trimmedMatch;
      if (namedKey !== undefined) {
        if (!namedGroups || !Object.prototype.hasOwnProperty.call(namedGroups, namedKey)) return "";
        return applyTrimStrings(namedGroups[namedKey] || "", trimList);
      }
      if (numKey !== undefined) {
        const idx = Number(numKey);
        if (idx === 0) return trimmedMatch;
        if (idx >= 1 && idx < matchArr.length) {
          return applyTrimStrings(matchArr[idx] || "", trimList);
        }
        return "";
      }
      return tok;
    });
  }

  if (!re.global) {
    const m = re.exec(src);
    if (!m) {
      return { ok: true, error: "", output: src, matchCount: 0 };
    }
    const out = src.slice(0, m.index) + buildReplacement(m) + src.slice(m.index + m[0].length);
    return { ok: true, error: "", output: out, matchCount: 1 };
  }

  const MAX_MATCHES = 1000;
  let out = "";
  let cursor = 0;
  let count = 0;
  let m;
  while (count < MAX_MATCHES && (m = re.exec(src)) !== null) {
    out += src.slice(cursor, m.index) + buildReplacement(m);
    cursor = m.index + m[0].length;
    count += 1;
    if (m[0].length === 0) {
      if (re.lastIndex >= src.length) break;
      re.lastIndex += 1;
    }
  }
  out += src.slice(cursor);
  return { ok: true, error: "", output: out, matchCount: count, truncated: count >= MAX_MATCHES };
}

export { applyMemoryDepthToTavernList, applyRegexToggleToTavernList, classifyRegexSections, deleteRegexFromTavernList, findRegexTargetIndices, formatRegexDepthText, formatRegexEffectLabel, formatRegexLabel, formatRegexPlacementSummary, formatRegexScopeClause, formatRegexSummary, locateDraftBodies, normalizeRegexEntry, normalizeRegexList, parseDepthInt, parseRegexLiteral, resolveRegexTooltip, resolveSummaryDepthConfig, restoreFactoryRegexesInPreset, restoreFactoryRegexesInTavernList, sanitizeDraftInnerTags, simulateRegexDraft, upsertRegexInTavernList, validateAndBuildRegexPayload };
