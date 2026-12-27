import { GITHUB_PACKAGE_URLS, GITHUB_REPO, PRESET_VERSION } from "./constants.js";

// Version label formatting, semver comparison, remote preset validation, and GitHub dual-source updater.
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

function resolveRemotePresetImportName(remoteVersion, presetFile) {
  return resolveRemotePresetFilename(remoteVersion, presetFile).replace(/\.json$/i, "");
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
    const canImport = Boolean(options.canImportPreset);
    return {
      phase: "update",
      action: "download",
      label: canImport ? "获取更新" : "下载更新",
      disabled: false,
      highlighted: true,
      title: (canImport ? "获取并导入 " : "下载 ") + filename,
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
    ? (errMsg.indexOf("presetFile") !== -1 ? " · 更新信息不完整" : " · 暂未连接更新源")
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

export { buildRemotePresetUrls, checkRemoteUpdateOnce, compareSemver, downloadRemotePresetOnce, formatVerTag, normalizeRemotePresetFile, resolveRemotePresetImportName, resolveUpdateButtonState, resolveVersionLabel };
