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
      label: "已是最新",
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

function normalizeParamProfileRecord(raw) {
  if (!raw || typeof raw !== "object") return null;
  const label = String(raw.label || "").trim().slice(0, MAX_PARAM_PROFILE_NAME_LEN);
  const id = String(raw.id || "").trim();
  if (!label || !id) return null;
  const settings = extractProfileSettings(raw.settings);
  return {
    id: id,
    label: label,
    badge: settings.reasoning_effort,
    settings: settings,
  };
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

function normalizeParamProfilesList(list) {
  if (!Array.isArray(list)) return [];
  const seenIds = {};
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const norm = normalizeParamProfileRecord(list[i]);
    if (!norm || seenIds[norm.id]) continue;
    seenIds[norm.id] = true;
    out.push(norm);
    if (out.length >= MAX_PARAM_PROFILES) break;
  }
  return out;
}

function resolveStoredProfiles(profileList) {
  return profileList === undefined ? getDefaultParamProfiles() : normalizeParamProfilesList(profileList);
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

function matchParamProfile(settings, profileList) {
  const all = resolveStoredProfiles(profileList);
  for (let i = 0; i < all.length; i++) {
    if (profileMatchesSettings(all[i], settings)) return all[i];
  }
  return null;
}

function resolveActiveParamProfile(settings, profileList, activeId) {
  const all = resolveStoredProfiles(profileList);
  if (!activeId) return null;
  const target = all.find(function (p) { return p.id === activeId; });
  if (target && profileMatchesSettings(target, settings)) return target;
  return null;
}

function applyParamProfile(preset, profileId, profileList) {
  const prof = resolveStoredProfiles(profileList).find(function (p) { return p.id === profileId; });
  if (!prof) return null;
  writePresetSettings(preset, prof.settings);
  return prof;
}

function generateParamProfileId() {
  const rand = Math.random().toString(36).slice(2, 7);
  return "prof_" + Date.now().toString(36) + "_" + rand;
}

function createParamProfile(profileList, rawLabel, rawSettings) {
  const list = normalizeParamProfilesList(profileList);
  const label = String(rawLabel || "").trim();
  if (!label) return { ok: false, error: "方案名称不能为空", profiles: list };
  if (label.length > MAX_PARAM_PROFILE_NAME_LEN) {
    return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
  }
  if (list.length >= MAX_PARAM_PROFILES) {
    return { ok: false, error: "模型方案最多支持 " + MAX_PARAM_PROFILES + " 个", profiles: list };
  }
  const duplicate = list.some(function (p) {
    return p.label.toLowerCase() === label.toLowerCase();
  });
  if (duplicate) {
    return { ok: false, error: "已存在同名方案「" + label + "」", profiles: list };
  }
  const settings = extractProfileSettings(rawSettings);
  const profile = {
    id: generateParamProfileId(),
    label: label,
    badge: settings.reasoning_effort,
    settings: settings,
  };
  return { ok: true, profile: profile, profiles: list.concat([profile]) };
}

function updateParamProfile(profileList, profileId, patch) {
  const list = normalizeParamProfilesList(profileList);
  const idx = list.findIndex(function (p) { return p.id === profileId; });
  if (idx === -1) return { ok: false, error: "未找到目标模型方案", profiles: list };
  const pObj = patch && typeof patch === "object" ? patch : {};
  let nextLabel = list[idx].label;
  if ("label" in pObj) {
    const trimmed = String(pObj.label || "").trim();
    if (!trimmed) return { ok: false, error: "方案名称不能为空", profiles: list };
    if (trimmed.length > MAX_PARAM_PROFILE_NAME_LEN) {
      return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
    }
    const conflict = list.some(function (p) {
      return p.id !== profileId && p.label.toLowerCase() === trimmed.toLowerCase();
    });
    if (conflict) {
      return { ok: false, error: "已存在同名方案「" + trimmed + "」", profiles: list };
    }
    nextLabel = trimmed;
  }
  const nextSettings = "settings" in pObj ? extractProfileSettings(pObj.settings) : list[idx].settings;
  const updated = {
    id: list[idx].id,
    label: nextLabel,
    badge: nextSettings.reasoning_effort,
    settings: nextSettings,
  };
  const nextList = list.slice();
  nextList[idx] = updated;
  return { ok: true, profile: updated, profiles: nextList };
}

function deleteParamProfile(profileList, profileId) {
  const list = normalizeParamProfilesList(profileList);
  const next = list.filter(function (p) { return p.id !== profileId; });
  return { ok: next.length !== list.length, profiles: next };
}

function resolveParamProfileTooltip(prof) {
  if (!prof) return "";
  const summary = formatParamProfileSummary(prof);
  const factory = PARAM_PROFILES.find(function (p) { return p.id === prof.id; });
  const note = PARAM_TOOLTIPS.profiles[prof.id];
  if (factory && factory.label === prof.label && note) {
    return String(note).replace(/[。.]\s*$/, "") + "：当前配置 " + summary + "。";
  }
  return "自建生成参数方案「" + prof.label + "」：当前配置 " + summary + "。";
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

function formatPillPosition(xRatio, yRatio) {
  const rx = typeof xRatio === "number" && isFinite(xRatio) ? clampNumber(xRatio, 0, 1) : 0.92;
  const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.24;
  return "当前位置：距左 " + Math.round(rx * 100) + "% · 距顶 " + Math.round(ry * 100) + "%";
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
  DEFAULT_PERSONA_COLORS: DEFAULT_PERSONA_COLORS,
  BUILTIN_PERSONAS: BUILTIN_PERSONAS,
  PRESET_VERSION: PRESET_VERSION,
  GITHUB_REPO: GITHUB_REPO,
  GITHUB_CHANGELOG_URL: GITHUB_CHANGELOG_URL,
  GITHUB_PACKAGE_URLS: GITHUB_PACKAGE_URLS,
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
  DEFAULT_PARAM_SETTINGS: DEFAULT_PARAM_SETTINGS,
  PARAM_PROFILES: PARAM_PROFILES,
  PARAM_BOUNDS: PARAM_BOUNDS,
  PRESET_CATEGORIES: PRESET_CATEGORIES,
  RENDER_MODULE_IDS: RENDER_MODULE_IDS,
  DEFAULT_CORE_TASK_ID: DEFAULT_CORE_TASK_ID,
  CORE_TASK_SPECS: CORE_TASK_SPECS,
  PROFILE_SETTING_KEYS: PROFILE_SETTING_KEYS,
  GLOBAL_PARAM_PROFILES_VAR: GLOBAL_PARAM_PROFILES_VAR,
  GLOBAL_ACTIVE_PROFILE_VAR: GLOBAL_ACTIVE_PROFILE_VAR,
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
  MAX_BANNED_WORDS: MAX_BANNED_WORDS,
  MAX_BANNED_WORD_LEN: MAX_BANNED_WORD_LEN,
  DEFAULT_BANNED_WORDS: DEFAULT_BANNED_WORDS,
  normalizeHex: normalizeHex,
  buildThemeFromHex: buildThemeFromHex,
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
  discoverPersonas: discoverPersonas,
  resolveActivePersona: resolveActivePersona,
  resolveVersionLabel: resolveVersionLabel,
  compareSemver: compareSemver,
  normalizeRemotePresetFile: normalizeRemotePresetFile,
  resolveRemotePresetFilename: resolveRemotePresetFilename,
  buildRemotePresetUrls: buildRemotePresetUrls,
  checkRemoteUpdateOnce: checkRemoteUpdateOnce,
  downloadRemotePresetOnce: downloadRemotePresetOnce,
  resolveUpdateButtonState: resolveUpdateButtonState,
  readPresetThemes: readPresetThemes,
  writePresetThemeBinding: writePresetThemeBinding,
  getPersonaTheme: getPersonaTheme,
  applyDynamicToggle: applyDynamicToggle,
  clampNumber: clampNumber,
  normalizeParamValue: normalizeParamValue,
  readPresetSettings: readPresetSettings,
  writePresetSettings: writePresetSettings,
  extractProfileSettings: extractProfileSettings,
  normalizeParamProfileRecord: normalizeParamProfileRecord,
  normalizeParamProfilesList: normalizeParamProfilesList,
  getDefaultParamProfiles: getDefaultParamProfiles,
  profileMatchesSettings: profileMatchesSettings,
  matchParamProfile: matchParamProfile,
  resolveActiveParamProfile: resolveActiveParamProfile,
  applyParamProfile: applyParamProfile,
  createParamProfile: createParamProfile,
  updateParamProfile: updateParamProfile,
  deleteParamProfile: deleteParamProfile,
  formatParamProfileSummary: formatParamProfileSummary,
  resolveParamProfileTooltip: resolveParamProfileTooltip,
  zeroSamplingPenalties: zeroSamplingPenalties,
  formatPillPosition: formatPillPosition,
  computePillPosition: computePillPosition,
  posToRatio: posToRatio,
  computeDrawerPosition: computeDrawerPosition,
  computePopoverPosition: computePopoverPosition,
};
