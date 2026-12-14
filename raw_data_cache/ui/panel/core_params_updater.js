// Pure param settings/profile CRUD, layout geometry calculators, GitHub dual-source updater, and CoreEngine export.
function formatVerTag(rawVer) {
  const cleaned = String(rawVer || PRESET_VERSION).trim().replace(/^[vV]/, "");
  return "v" + (cleaned || PRESET_VERSION);
}

function resolveVersionLabel(preset) {
  const ext = preset && preset.extensions;
  const thVars = ext && ext.tavern_helper && ext.tavern_helper.variables;
  const rawVer = (thVars && thVars.st_preset_version) || PRESET_VERSION;
  return formatVerTag(rawVer);
}

function compareSemver(a, b) {
  const parse = function (v) {
    return String(v || "")
      .trim()
      .replace(/^[vV]/, "")
      .split("-")[0]
      .split(".")
      .map(function (part) {
        const n = parseInt(part, 10);
        return isFinite(n) ? n : 0;
      });
  };
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function normalizeRemotePresetFile(presetFile) {
  if (typeof presetFile !== "string") return null;
  let rel = presetFile.trim().replace(/\\/g, "/");
  if (!rel || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rel) || rel.indexOf("//") === 0) {
    return null;
  }
  rel = rel.replace(/^(?:\.\/)+/, "").replace(/^\/+/, "").replace(/\/+/g, "/");
  if (!rel || /\/$/.test(rel) || !/\.json$/i.test(rel) || /(?:^|\/)\.\.(?:\/|$)/.test(rel)) {
    return null;
  }
  return rel;
}

function resolveRemotePresetFilename(remoteVersion, presetFile) {
  const cleanVer = String(remoteVersion || PRESET_VERSION).trim().replace(/^[vV]/, "") || PRESET_VERSION;
  const rel = normalizeRemotePresetFile(presetFile);
  if (rel) {
    const tail = rel.split("/").pop();
    if (tail && /\.json$/i.test(tail)) return tail;
  }
  return "ST-PresetAssistant_V" + cleanVer + ".json";
}

function buildRemotePresetUrls(remoteVersion, presetFile, preferredSource) {
  const rel = normalizeRemotePresetFile(presetFile);
  if (!rel) {
    throw new Error("缺少有效的远程 presetFile 路径");
  }
  const encodedRel = rel.split("/").map(function (seg) {
    return encodeURIComponent(seg);
  }).join("/");
  const rawUrl = "https://raw.githubusercontent.com/" + GITHUB_REPO + "/main/" + encodedRel;
  const jsdelivrUrl = "https://cdn.jsdelivr.net/gh/" + GITHUB_REPO + "@main/" + encodedRel;
  if (preferredSource === "jsdelivr") {
    return [jsdelivrUrl, rawUrl];
  }
  return [rawUrl, jsdelivrUrl];
}

async function checkRemoteUpdateOnce(currentVer, customFetch) {
  const fetcher = customFetch || (typeof fetch === "function" ? fetch : null);
  if (!fetcher) {
    return {
      checked: false,
      hasUpdate: false,
      remoteVersion: null,
      remotePresetFile: null,
      preferredSource: null,
      error: "当前运行环境不支持网络请求 (fetch)",
    };
  }
  let lastError = "";
  for (let i = 0; i < GITHUB_PACKAGE_URLS.length; i++) {
    const url = GITHUB_PACKAGE_URLS[i];
    let timer = null;
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      if (ctrl) {
        timer = setTimeout(function () { ctrl.abort(); }, 6000);
      }
      const resp = await fetcher(url, {
        method: "GET",
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!resp || !resp.ok) {
        lastError = resp && resp.status ? ("HTTP " + resp.status) : "远端响应异常";
        continue;
      }
      const data = await resp.json();
      const remoteVer = data && typeof data.version === "string" ? data.version.trim() : "";
      const remotePresetFile = normalizeRemotePresetFile(data && data.presetFile);
      if (!remoteVer) {
        lastError = "远程 package.json 缺少 version 字段";
        continue;
      }
      if (!remotePresetFile) {
        lastError = "远程 package.json 缺少有效 presetFile 字段";
        continue;
      }
      const preferredSource = url.indexOf("cdn.jsdelivr.net") !== -1 ? "jsdelivr" : "raw";
      return {
        checked: true,
        hasUpdate: compareSemver(remoteVer, currentVer) > 0,
        remoteVersion: remoteVer,
        remotePresetFile: remotePresetFile,
        preferredSource: preferredSource,
        sourceUrl: url,
      };
    } catch (e) {
      lastError = (e && e.name === "AbortError")
        ? "检查更新超时"
        : ((e && e.message) ? String(e.message) : "网络连接失败");
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return {
    checked: false,
    hasUpdate: false,
    remoteVersion: null,
    remotePresetFile: null,
    preferredSource: null,
    error: lastError || "暂未连接到更新源",
  };
}

async function downloadRemotePresetOnce(remoteVersion, presetFile, preferredSource, customFetch) {
  const fetcher = customFetch || (typeof fetch === "function" ? fetch : null);
  if (!fetcher) {
    return { ok: false, error: "当前运行环境不支持网络请求 (fetch)" };
  }
  let urls;
  try {
    urls = buildRemotePresetUrls(remoteVersion, presetFile, preferredSource);
  } catch (pathErr) {
    return {
      ok: false,
      error: (pathErr && pathErr.message) ? String(pathErr.message) : "无效的 presetFile 路径",
    };
  }
  const filename = resolveRemotePresetFilename(remoteVersion, presetFile);
  let lastError = "";
  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    let timer = null;
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      if (ctrl) {
        timer = setTimeout(function () { ctrl.abort(); }, 15000);
      }
      const resp = await fetcher(url, {
        method: "GET",
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!resp || !resp.ok) {
        lastError = resp && resp.status ? ("HTTP " + resp.status) : "远程文件响应异常";
        continue;
      }
      let text = "";
      if (typeof resp.text === "function") {
        text = await resp.text();
      } else if (typeof resp.json === "function") {
        text = JSON.stringify(await resp.json(), null, 2);
      }
      if (!text || !String(text).trim()) {
        lastError = "下载响应内容为空";
        continue;
      }
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch (parseErr) {
        lastError = "返回内容不是有效的 JSON";
        continue;
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !Array.isArray(parsed.prompts) || parsed.prompts.length === 0) {
        lastError = "预设 JSON 缺少有效的 prompts 数组";
        continue;
      }
      return {
        ok: true,
        filename: filename,
        text: text,
        sourceUrl: url,
      };
    } catch (e) {
      lastError = (e && e.name === "AbortError")
        ? "请求超时 (15s)"
        : ((e && e.message) ? String(e.message) : "网络连接失败");
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return {
    ok: false,
    error: lastError || "双源下载均失败",
  };
}

function resolveUpdateButtonState(updateResult, opts) {
  const options = opts && typeof opts === "object" ? opts : {};
  const isChecking = Boolean(options.isCheckingUpdate || options.isChecking);
  const isDownloading = Boolean(options.isDownloadingUpdate || options.isDownloading);
  const baseVer = options.baseVerLabel ? formatVerTag(options.baseVerLabel) : formatVerTag(PRESET_VERSION);
  const res = updateResult && typeof updateResult === "object" ? updateResult : null;

  if (isDownloading) {
    const nextVer = res && res.remoteVersion ? formatVerTag(res.remoteVersion) : "";
    const dlName = resolveRemotePresetFilename(res && res.remoteVersion, res && res.remotePresetFile);
    return {
      phase: "downloading",
      action: "busy",
      label: "下载中...",
      disabled: true,
      highlighted: true,
      title: "正在下载 " + dlName,
      statusText: "当前版本：" + baseVer + " · 正在下载 " + (nextVer || "新版预设") + "...",
    };
  }
  if (isChecking) {
    return {
      phase: "checking",
      action: "busy",
      label: "检查中...",
      disabled: true,
      highlighted: false,
      title: "正在连接更新源检查更新...",
      statusText: "当前版本：" + baseVer + " · 正在检查更新...",
    };
  }
  if (res && res.hasUpdate && res.remoteVersion) {
    const nextVer = formatVerTag(res.remoteVersion);
    const filename = resolveRemotePresetFilename(res.remoteVersion, res.remotePresetFile);
    return {
      phase: "update",
      action: "download",
      label: "下载更新",
      disabled: false,
      highlighted: true,
      title: "下载 " + filename,
      statusText: "当前版本：" + baseVer + " · 发现新版本 " + nextVer,
    };
  }
  if (res && res.checked && !res.hasUpdate) {
    return {
      phase: "latest",
      action: "check",
      label: "重新检查",
      disabled: false,
      highlighted: false,
      title: "点击重新检查更新",
      statusText: "当前版本：" + baseVer + " · 已是最新",
    };
  }
  const errMsg = res && typeof res.error === "string" ? res.error : "";
  const statusSuffix = res
    ? (errMsg.indexOf("presetFile") !== -1 ? " · 更新信息异常（缺少 presetFile）" : " · 暂未连接更新源")
    : "";
  return {
    phase: res ? "error" : "idle",
    action: "check",
    label: "检查更新",
    disabled: false,
    highlighted: false,
    title: "立即连接更新源检查是否有新版本",
    statusText: "当前版本：" + baseVer + statusSuffix,
  };
}

function clampNumber(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function normalizeParamValue(key, rawVal, fallbackVal) {
  if (key === "reasoning_effort") {
    const low = String(rawVal || "").trim().toLowerCase();
    return VALID_REASONING_EFFORTS[low] ? low : (fallbackVal || DEFAULT_PARAM_SETTINGS.reasoning_effort);
  }
  if (key === "request_thoughts" || key === "should_stream") {
    return typeof rawVal === "boolean" ? rawVal : Boolean(fallbackVal);
  }
  const spec = PARAM_BOUNDS[key];
  const num = Number(rawVal);
  if (!spec || rawVal === null || rawVal === "" || !isFinite(num)) {
    return fallbackVal;
  }
  const clamped = clampNumber(num, spec.min, spec.max);
  return spec.integer ? Math.round(clamped) : Math.round(clamped * 1000) / 1000;
}

function pickDefined(obj, keys) {
  if (!obj || typeof obj !== "object") return undefined;
  for (let i = 0; i < keys.length; i++) {
    if (obj[keys[i]] !== undefined && obj[keys[i]] !== null) {
      return obj[keys[i]];
    }
  }
  return undefined;
}

function resolveSettingsTarget(preset, createIfMissing) {
  if (!preset || typeof preset !== "object") return null;
  if (preset.settings && typeof preset.settings === "object") return preset.settings;
  if ("openai_max_tokens" in preset || "temperature" in preset) return preset;
  if (createIfMissing) {
    preset.settings = {};
    return preset.settings;
  }
  return {};
}

function readPresetSettings(preset) {
  const raw = resolveSettingsTarget(preset, false) || {};
  return {
    reasoning_effort: normalizeParamValue("reasoning_effort", pickDefined(raw, ["reasoning_effort"]), DEFAULT_PARAM_SETTINGS.reasoning_effort),
    max_completion_tokens: normalizeParamValue("max_completion_tokens", pickDefined(raw, ["max_completion_tokens", "openai_max_tokens"]), DEFAULT_PARAM_SETTINGS.max_completion_tokens),
    max_context: normalizeParamValue("max_context", pickDefined(raw, ["max_context", "openai_max_context"]), DEFAULT_PARAM_SETTINGS.max_context),
    temperature: normalizeParamValue("temperature", pickDefined(raw, ["temperature"]), DEFAULT_PARAM_SETTINGS.temperature),
    top_p: normalizeParamValue("top_p", pickDefined(raw, ["top_p"]), DEFAULT_PARAM_SETTINGS.top_p),
    top_k: normalizeParamValue("top_k", pickDefined(raw, ["top_k"]), DEFAULT_PARAM_SETTINGS.top_k),
    min_p: normalizeParamValue("min_p", pickDefined(raw, ["min_p"]), DEFAULT_PARAM_SETTINGS.min_p),
    top_a: normalizeParamValue("top_a", pickDefined(raw, ["top_a"]), DEFAULT_PARAM_SETTINGS.top_a),
    frequency_penalty: normalizeParamValue("frequency_penalty", pickDefined(raw, ["frequency_penalty"]), DEFAULT_PARAM_SETTINGS.frequency_penalty),
    presence_penalty: normalizeParamValue("presence_penalty", pickDefined(raw, ["presence_penalty"]), DEFAULT_PARAM_SETTINGS.presence_penalty),
    repetition_penalty: normalizeParamValue("repetition_penalty", pickDefined(raw, ["repetition_penalty"]), DEFAULT_PARAM_SETTINGS.repetition_penalty),
    request_thoughts: normalizeParamValue("request_thoughts", pickDefined(raw, ["request_thoughts", "show_thoughts"]), DEFAULT_PARAM_SETTINGS.request_thoughts),
    should_stream: normalizeParamValue("should_stream", pickDefined(raw, ["should_stream", "stream_openai"]), DEFAULT_PARAM_SETTINGS.should_stream),
  };
}

function writePairedSettingKey(target, primaryKey, legacyKey, val) {
  if (primaryKey in target || !(legacyKey in target)) {
    target[primaryKey] = val;
  }
  if (legacyKey in target) {
    target[legacyKey] = val;
  }
}

function writePresetSettings(preset, patch) {
  if (!preset || typeof preset !== "object" || !patch || typeof patch !== "object") return readPresetSettings(preset);
  const target = resolveSettingsTarget(preset, true);
  const current = readPresetSettings(preset);
  const aliasPairs = {
    max_completion_tokens: ["max_completion_tokens", "openai_max_tokens"],
    max_context: ["max_context", "openai_max_context"],
    request_thoughts: ["request_thoughts", "show_thoughts"],
    should_stream: ["should_stream", "stream_openai"],
  };

  Object.keys(patch).forEach(function (k) {
    if (!(k in DEFAULT_PARAM_SETTINGS)) return;
    const val = normalizeParamValue(k, patch[k], current[k]);
    if (aliasPairs[k]) {
      writePairedSettingKey(target, aliasPairs[k][0], aliasPairs[k][1], val);
    } else {
      target[k] = val;
    }
  });
  return readPresetSettings(preset);
}

function extractProfileSettings(rawSettings) {
  const s = rawSettings && typeof rawSettings === "object" ? rawSettings : {};
  const out = {};
  PROFILE_SETTING_KEYS.forEach(function (k) {
    out[k] = normalizeParamValue(k, s[k], DEFAULT_PARAM_SETTINGS[k]);
  });
  return out;
}

function getDefaultParamProfiles() {
  return PARAM_PROFILES.map(function (p) {
    return {
      id: p.id,
      label: p.label,
      badge: p.badge,
      settings: extractProfileSettings(p.settings),
    };
  });
}

function profileMatchesSettings(prof, settings) {
  if (!prof || !prof.settings) return false;
  const s = settings && typeof settings === "object" ? settings : DEFAULT_PARAM_SETTINGS;
  const spec = prof.settings;
  const keys = Object.keys(spec);
  for (let j = 0; j < keys.length; j++) {
    const k = keys[j];
    const a = s[k];
    const b = spec[k];
    if (typeof b === "number") {
      if (Math.abs(Number(a) - b) > 1e-4) return false;
    } else if (a !== b) {
      return false;
    }
  }
  return true;
}

function applyParamProfile(preset, profileId, profileList) {
  const list = profileList === undefined ? getDefaultParamProfiles() : PARAM_PROFILE_OPS.normalizeList(profileList);
  const prof = list.find(function (p) { return p.id === profileId; });
  if (!prof) return null;
  writePresetSettings(preset, prof.settings);
  return prof;
}

function resolveParamProfileTooltip(prof) {
  if (!prof) return "";
  return "参数方案「" + prof.label + "」：当前配置 " + formatParamProfileSummary(prof) + "。";
}

function formatParamProfileSummary(prof) {
  const s = (prof && prof.settings) || {};
  const eff = s.reasoning_effort || DEFAULT_PARAM_SETTINGS.reasoning_effort;
  const tokNum = Number(s.max_completion_tokens) || DEFAULT_PARAM_SETTINGS.max_completion_tokens;
  const tokStr = tokNum >= 1024 && tokNum % 1024 === 0 ? (tokNum / 1024) + "K" : String(tokNum);
  const temp = typeof s.temperature === "number" ? s.temperature : DEFAULT_PARAM_SETTINGS.temperature;
  const topP = typeof s.top_p === "number" ? s.top_p : DEFAULT_PARAM_SETTINGS.top_p;
  return eff + " · " + tokStr + " · T" + temp + " · P" + topP;
}

function zeroSamplingPenalties(preset) {
  return writePresetSettings(preset, {
    top_k: 0,
    min_p: 0,
    top_a: 0,
    frequency_penalty: 0,
    presence_penalty: 0,
    repetition_penalty: 1.0,
  });
}

function applyFactoryPromptsReset(prompts, baseline) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
  const rows = (b && Array.isArray(b.prompts)) ? b.prompts : [];
  const factoryEnabledById = {};
  rows.forEach(function (pair) {
    if (!Array.isArray(pair) || !pair[0]) return;
    factoryEnabledById[String(pair[0])] = Boolean(pair[1]);
  });
  safePrompts.forEach(function (p) {
    if (!p) return;
    const pid = getPromptId(p);
    if (pid && Object.prototype.hasOwnProperty.call(factoryEnabledById, pid)) {
      p.enabled = factoryEnabledById[pid];
      return;
    }
    const meta = parsePromptEntry(p);
    if (meta && meta.selectType === "single") {
      p.enabled = false;
    }
  });
  syncBoundVisibility(safePrompts);
  syncCoreTaskRenderModules(safePrompts);
  return safePrompts;
}

function applyFactorySettingsReset(preset, baseline) {
  const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
  const baseSettings = (b && b.settings && typeof b.settings === "object") ? b.settings : DEFAULT_PARAM_SETTINGS;
  return writePresetSettings(preset, baseSettings);
}

function applyFactoryResetToPreset(preset, baseline) {
  if (!preset || typeof preset !== "object") throw new Error("预设对象无效");
  const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
  applyFactoryPromptsReset(preset.prompts || [], b);
  applyFactorySettingsReset(preset, b);
  restoreFactoryRegexesInPreset(preset, b, DEFAULT_BANNED_WORDS);
  if (!preset.extensions) preset.extensions = {};
  if (!preset.extensions.tavern_helper || typeof preset.extensions.tavern_helper !== "object") {
    preset.extensions.tavern_helper = {};
  }
  if (!preset.extensions.tavern_helper.variables || typeof preset.extensions.tavern_helper.variables !== "object") {
    preset.extensions.tavern_helper.variables = {};
  }
  preset.extensions.tavern_helper.variables.yd_banned_words = DEFAULT_BANNED_WORDS.slice();
  if (typeof PRESET_VERSION === "string" && PRESET_VERSION && !/^__/.test(PRESET_VERSION)) {
    preset.extensions.tavern_helper.variables.st_preset_version = PRESET_VERSION;
  }
  return preset;
}

function computePillPosition(xRatio, yRatio, vw, vh, pillW, pillH) {
  const margin = 8;
  const w = Math.max(vw || 1280, pillW + margin * 2);
  const h = Math.max(vh || 720, pillH + margin * 2);
  const availW = Math.max(1, w - pillW - margin * 2);
  const availH = Math.max(1, h - pillH - margin * 2);
  const rx = typeof xRatio === "number" && isFinite(xRatio) ? clampNumber(xRatio, 0, 1) : 0.92;
  const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.24;
  return {
    left: Math.round(margin + rx * availW),
    top: Math.round(margin + ry * availH),
    xRatio: rx,
    yRatio: ry,
  };
}

function posToRatio(left, top, vw, vh, pillW, pillH) {
  const margin = 8;
  const availW = Math.max(1, (vw || 1280) - pillW - margin * 2);
  const availH = Math.max(1, (vh || 720) - pillH - margin * 2);
  return {
    xRatio: clampNumber((left - margin) / availW, 0, 1),
    yRatio: clampNumber((top - margin) / availH, 0, 1),
  };
}

function computeDrawerPosition(pillLeft, pillTop, pillW, pillH, vw, vh, drawerW, drawerH) {
  const margin = 8;
  const safeVW = vw || 1280;
  const safeVH = vh || 720;
  const effW = Math.min(drawerW || 360, safeVW - margin * 2);
  const effH = Math.min(drawerH || 490, safeVH - margin * 2);

  // Align right edge with pill when on right half, left edge when on left half, then clamp
  const alignRight = pillLeft + (pillW || 42) / 2 > safeVW / 2;
  const rawLeft = alignRight ? (pillLeft + (pillW || 42) - effW) : pillLeft;
  const left = Math.round(clampNumber(rawLeft, margin, Math.max(margin, safeVW - effW - margin)));

  // Open near pill top without exceeding bottom edge
  const maxTop = Math.max(margin, safeVH - effH - margin);
  const top = Math.round(clampNumber(pillTop, margin, maxTop));
  return { left: left, top: top };
}

function computeSchemeHandlePosition(side, yRatio, stageW, stageH, btnW, btnH, margin) {
  const m = typeof margin === "number" ? margin : 4;
  const bw = Math.max(btnW || 30, 16);
  const bh = Math.max(btnH || 30, 16);
  const sw = Math.max(stageW || 360, bw + m * 2);
  const sh = Math.max(stageH || 400, bh + m * 2);
  const normSide = side === "left" ? "left" : "right";
  const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.2;
  const availH = Math.max(1, sh - bh - m * 2);
  return {
    side: normSide,
    yRatio: ry,
    left: normSide === "right" ? Math.round(Math.max(m, sw - bw - m)) : m,
    top: Math.round(m + ry * availH),
  };
}

function snapSchemeHandlePosition(nextLeft, nextTop, stageW, stageH, btnW, btnH, margin) {
  const m = typeof margin === "number" ? margin : 4;
  const bw = Math.max(btnW || 30, 16);
  const bh = Math.max(btnH || 30, 16);
  const sw = Math.max(stageW || 360, bw + m * 2);
  const sh = Math.max(stageH || 400, bh + m * 2);
  const availH = Math.max(1, sh - bh - m * 2);
  const side = (Number(nextLeft || 0) + bw / 2) > (sw / 2) ? "right" : "left";
  const clampedTop = clampNumber(Number(nextTop || 0), m, Math.max(m, sh - bh - m));
  const yRatio = clampNumber((clampedTop - m) / availH, 0, 1);
  return computeSchemeHandlePosition(side, yRatio, sw, sh, bw, bh, m);
}

function computePopoverPosition(anchorRect, containerRect, popW, popH, margin) {
  const m = typeof margin === "number" ? margin : 10;
  const cw = Math.max((containerRect && containerRect.width) || 360, m * 2 + 120);
  const ch = Math.max((containerRect && containerRect.height) || 490, m * 2 + 80);
  const maxW = Math.max(120, cw - m * 2);
  const effW = Math.min(popW || maxW, maxW);
  const fullMaxH = Math.max(120, ch - m * 2);

  const cLeft = (containerRect && containerRect.left) || 0;
  const cTop = (containerRect && containerRect.top) || 0;
  const aLeft = ((anchorRect && anchorRect.left) || cLeft) - cLeft;
  const aTop = ((anchorRect && anchorRect.top) || cTop) - cTop;
  const aBottom = ((anchorRect && anchorRect.bottom) || (cTop + aTop + 18)) - cTop;

  const spaceBelow = Math.max(0, ch - aBottom - m - 6);
  const spaceAbove = Math.max(0, aTop - m - 6);
  const rawH = Math.max(popH || 140, 80);
  const fitsBelow = rawH <= spaceBelow;
  const fitsAbove = rawH <= spaceAbove;
  const placeAbove = !fitsBelow && (fitsAbove || spaceAbove > spaceBelow);
  const availSide = placeAbove ? spaceAbove : spaceBelow;

  let effH;
  let maxHeight;
  let top;
  if (availSide >= 160 || availSide >= rawH) {
    maxHeight = Math.min(fullMaxH, Math.max(120, Math.floor(availSide)));
    effH = Math.min(rawH, maxHeight);
    top = placeAbove ? (aTop - effH - 6) : (aBottom + 6);
  } else {
    maxHeight = fullMaxH;
    effH = Math.min(rawH, fullMaxH);
    const rawTop = placeAbove ? (aTop - effH - 6) : (aBottom + 6);
    top = clampNumber(rawTop, m, Math.max(m, ch - effH - m));
  }
  top = Math.round(clampNumber(top, m, Math.max(m, ch - effH - m)));
  const left = Math.round(clampNumber(aLeft - 8, m, Math.max(m, cw - effW - m)));

  return {
    left: left,
    top: top,
    width: Math.round(effW),
    maxHeight: Math.round(maxHeight),
    placement: placeAbove ? "top" : "bottom",
  };
}

const CoreEngine = {
  COLOR_SWATCHES: COLOR_SWATCHES,
  DEFAULT_PANEL_ACCENT: DEFAULT_PANEL_ACCENT,
  PRESET_VERSION: PRESET_VERSION,
  GITHUB_REPO: GITHUB_REPO,
  GITHUB_REPO_URL: GITHUB_REPO_URL,
  GITHUB_CHANGELOG_URL: GITHUB_CHANGELOG_URL,
  GITHUB_PACKAGE_URLS: GITHUB_PACKAGE_URLS,
  CONTACT_EMAIL: CONTACT_EMAIL,
  CONTACT_DISCORD: CONTACT_DISCORD,
  LICENSE_NAME: LICENSE_NAME,
  PANEL_TABS: PANEL_TABS,
  REASONING_EFFORT_OPTIONS: REASONING_EFFORT_OPTIONS,
  PRESET_HELP_MAP: PRESET_HELP_MAP,
  HELP_TOPICS: HELP_TOPICS,
  ITEM_TOOLTIPS: ITEM_TOOLTIPS,
  PARAM_TOOLTIPS: PARAM_TOOLTIPS,
  REGEX_TOOLTIPS: REGEX_TOOLTIPS,
  REGEX_PLACEMENT_OPTIONS: REGEX_PLACEMENT_OPTIONS,
  REGEX_PLACEMENT_SHORT: REGEX_PLACEMENT_SHORT,
  REGEX_SUBSTITUTE_OPTIONS: REGEX_SUBSTITUTE_OPTIONS,
  resolveItemTooltip: resolveItemTooltip,
  resolvePresetSectionRule: resolvePresetSectionRule,
  summarizeCategorySelections: summarizeCategorySelections,
  buildHelpPopoverModel: buildHelpPopoverModel,
  formatRegexDepthText: formatRegexDepthText,
  formatRegexEffectLabel: formatRegexEffectLabel,
  formatRegexPlacementSummary: formatRegexPlacementSummary,
  formatRegexSummary: formatRegexSummary,
  resolveRegexTooltip: resolveRegexTooltip,
  hasBannedRegexEntry: hasBannedRegexEntry,
  buildDefaultBannedRegexData: buildDefaultBannedRegexData,
  restoreBannedRegexInTavernList: restoreBannedRegexInTavernList,
  restoreBannedRegexInPreset: restoreBannedRegexInPreset,
  restoreFactoryRegexesInTavernList: restoreFactoryRegexesInTavernList,
  restoreFactoryRegexesInPreset: restoreFactoryRegexesInPreset,
  applyFactoryResetToPreset: applyFactoryResetToPreset,
  DEFAULT_PARAM_SETTINGS: DEFAULT_PARAM_SETTINGS,
  PARAM_PROFILES: PARAM_PROFILES,
  PARAM_BOUNDS: PARAM_BOUNDS,
  PRESET_CATEGORIES: PRESET_CATEGORIES,
  DEFAULT_EXPANDED_PRESET_CATEGORY: DEFAULT_EXPANDED_PRESET_CATEGORY,
  RENDER_MODULE_IDS: RENDER_MODULE_IDS,
  DEFAULT_CORE_TASK_ID: DEFAULT_CORE_TASK_ID,
  CORE_TASK_SPECS: CORE_TASK_SPECS,
  PROFILE_SETTING_KEYS: PROFILE_SETTING_KEYS,
  PREFS_STORAGE_KEY: PREFS_STORAGE_KEY,
  GLOBAL_PROFILES_VAR: GLOBAL_PROFILES_VAR,
  FACTORY_BASELINE: FACTORY_BASELINE,
  FEATURE_PROFILE_EXCLUDED_GROUPS: FEATURE_PROFILE_EXCLUDED_GROUPS,
  FEATURE_TIER_GROUP: FEATURE_TIER_GROUP,
  MAX_PARAM_PROFILES: MAX_PARAM_PROFILES,
  MAX_PARAM_PROFILE_NAME_LEN: MAX_PARAM_PROFILE_NAME_LEN,
  REGEX_HIDE_PREFIX: REGEX_HIDE_PREFIX,
  REGEX_BEAUTIFY_PREFIX: REGEX_BEAUTIFY_PREFIX,
  REGEX_CLEANER_PREFIX: REGEX_CLEANER_PREFIX,
  REQUIRED_SINGLE_GROUPS: REQUIRED_SINGLE_GROUPS,
  BANNED_REGEX_ID: BANNED_REGEX_ID,
  BANNED_REGEX_NAME: BANNED_REGEX_NAME,
  NEAR_SUMMARY_REGEX_ID: NEAR_SUMMARY_REGEX_ID,
  NEAR_SUMMARY_REGEX_NAME: NEAR_SUMMARY_REGEX_NAME,
  FAR_PROSE_REGEX_ID: FAR_PROSE_REGEX_ID,
  FAR_PROSE_REGEX_NAME: FAR_PROSE_REGEX_NAME,
  DEFAULT_BEAUTIFY_DEPTH: DEFAULT_BEAUTIFY_DEPTH,
  DEFAULT_MEMORY_DEPTH: DEFAULT_MEMORY_DEPTH,
  BEAUTIFY_CARD_TARGETS: BEAUTIFY_CARD_TARGETS,
  REGEX_MUTEX_PAIRS: REGEX_MUTEX_PAIRS,
  MEMORY_NOTE_CATEGORIES: MEMORY_NOTE_CATEGORIES,
  DEFAULT_MEMORY_NOTE_CATEGORY: DEFAULT_MEMORY_NOTE_CATEGORY,
  MAX_BANNED_WORDS: MAX_BANNED_WORDS,
  MAX_BANNED_WORD_LEN: MAX_BANNED_WORD_LEN,
  DEFAULT_BANNED_WORDS: DEFAULT_BANNED_WORDS,
  ROOT_EL_ID: ROOT_EL_ID,
  CARD_STYLE_EL_ID: CARD_STYLE_EL_ID,
  CARD_TOKEN_NAMES: CARD_TOKEN_NAMES,
  CARD_BG_SWATCHES: CARD_BG_SWATCHES,
  DEFAULT_CARD_THEME_CONFIG: DEFAULT_CARD_THEME_CONFIG,
  normalizeHex: normalizeHex,
  buildThemeFromHex: buildThemeFromHex,
  computeHexRelativeLuminance: computeHexRelativeLuminance,
  computeContrastRatio: computeContrastRatio,
  ensureAccentLegible: ensureAccentLegible,
  normalizeCardThemeConfig: normalizeCardThemeConfig,
  resolveCardThemeTokens: resolveCardThemeTokens,
  getPromptId: getPromptId,
  parsePromptEntry: parsePromptEntry,
  isPromptVisible: isPromptVisible,
  syncBoundVisibility: syncBoundVisibility,
  buildPresetSections: buildPresetSections,
  buildVisiblePresetSections: buildVisiblePresetSections,
  categorizePresetSections: categorizePresetSections,
  resolveActiveCoreTask: resolveActiveCoreTask,
  setRenderModulesEnabled: setRenderModulesEnabled,
  syncCoreTaskRenderModules: syncCoreTaskRenderModules,
  switchCoreTask: switchCoreTask,
  formatRegexLabel: formatRegexLabel,
  formatRegexScopeClause: formatRegexScopeClause,
  normalizeRegexEntry: normalizeRegexEntry,
  mergePresetRegexes: mergePresetRegexes,
  classifyRegexSections: classifyRegexSections,
  findRegexMutexCounterpart: findRegexMutexCounterpart,
  applyRegexToggleToTavernList: applyRegexToggleToTavernList,
  applyRegexToggleToPreset: applyRegexToggleToPreset,
  parseRegexLiteral: parseRegexLiteral,
  validateAndBuildRegexPayload: validateAndBuildRegexPayload,
  upsertRegexInTavernList: upsertRegexInTavernList,
  upsertRegexInPreset: upsertRegexInPreset,
  deleteRegexFromTavernList: deleteRegexFromTavernList,
  deleteRegexFromPreset: deleteRegexFromPreset,
  createDefaultCollapsedSections: createDefaultCollapsedSections,
  toggleCollapsedSection: toggleCollapsedSection,
  normalizeBannedWords: normalizeBannedWords,
  compileBannedRegex: compileBannedRegex,
  readPresetBannedWords: readPresetBannedWords,
  writePresetBannedWords: writePresetBannedWords,
  applyBannedRegexToTavernList: applyBannedRegexToTavernList,
  applyBannedRegexToPreset: applyBannedRegexToPreset,
  addBannedWord: addBannedWord,
  removeBannedWord: removeBannedWord,
  resolveSummaryDepthConfig: resolveSummaryDepthConfig,
  applyBeautifyDepthToTavernList: applyBeautifyDepthToTavernList,
  applyBeautifyDepthToPreset: applyBeautifyDepthToPreset,
  applyMemoryDepthToTavernList: applyMemoryDepthToTavernList,
  applyMemoryDepthToPreset: applyMemoryDepthToPreset,
  maskProtectedRegions: maskProtectedRegions,
  parseNoteItemLine: parseNoteItemLine,
  serializeNoteItemLine: serializeNoteItemLine,
  parseNotesItems: parseNotesItems,
  serializeNotesItems: serializeNotesItems,
  parseMessageMemoryBlocks: parseMessageMemoryBlocks,
  extractFloorPreviewText: extractFloorPreviewText,
  buildFloorPickerEntries: buildFloorPickerEntries,
  filterFloorPickerEntries: filterFloorPickerEntries,
  buildMemoryTimeline: buildMemoryTimeline,
  toggleNoteItemArchivedInText: toggleNoteItemArchivedInText,
  updateNoteItemInText: updateNoteItemInText,
  deleteNoteItemInText: deleteNoteItemInText,
  upsertMemoryBlockInText: upsertMemoryBlockInText,
  deleteMemoryBlockInText: deleteMemoryBlockInText,
  locateDraftBodies: locateDraftBodies,
  sanitizeDraftInnerTags: sanitizeDraftInnerTags,
  resolveVersionLabel: resolveVersionLabel,
  compareSemver: compareSemver,
  normalizeRemotePresetFile: normalizeRemotePresetFile,
  buildRemotePresetUrls: buildRemotePresetUrls,
  checkRemoteUpdateOnce: checkRemoteUpdateOnce,
  downloadRemotePresetOnce: downloadRemotePresetOnce,
  resolveUpdateButtonState: resolveUpdateButtonState,
  resolvePanelTheme: resolvePanelTheme,
  applyDynamicToggle: applyDynamicToggle,
  clampNumber: clampNumber,
  normalizeParamValue: normalizeParamValue,
  readPresetSettings: readPresetSettings,
  writePresetSettings: writePresetSettings,
  extractProfileSettings: extractProfileSettings,
  PARAM_PROFILE_OPS: PARAM_PROFILE_OPS,
  FEATURE_PROFILE_OPS: FEATURE_PROFILE_OPS,
  getDefaultParamProfiles: getDefaultParamProfiles,
  profileMatchesSettings: profileMatchesSettings,
  applyParamProfile: applyParamProfile,
  formatParamProfileSummary: formatParamProfileSummary,
  resolveParamProfileTooltip: resolveParamProfileTooltip,
  isFeatureManagedGroup: isFeatureManagedGroup,
  extractThinkTierKey: extractThinkTierKey,
  resolveActiveCoreRuleMode: resolveActiveCoreRuleMode,
  normalizeFeatureSnapshot: normalizeFeatureSnapshot,
  captureFeatureSnapshot: captureFeatureSnapshot,
  featureSnapshotMatches: featureSnapshotMatches,
  applyFeatureProfile: applyFeatureProfile,
  formatFeatureProfileSummary: formatFeatureProfileSummary,
  resolveFeatureProfileTooltip: resolveFeatureProfileTooltip,
  getDefaultGlobalProfilesState: getDefaultGlobalProfilesState,
  normalizeGlobalProfilesState: normalizeGlobalProfilesState,
  resolveDomainSelectionState: resolveDomainSelectionState,
  zeroSamplingPenalties: zeroSamplingPenalties,
  computePillPosition: computePillPosition,
  posToRatio: posToRatio,
  computeDrawerPosition: computeDrawerPosition,
  computePopoverPosition: computePopoverPosition,
  computeSchemeHandlePosition: computeSchemeHandlePosition,
  snapSchemeHandlePosition: snapSchemeHandlePosition,
};
