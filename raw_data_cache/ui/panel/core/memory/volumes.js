import { DEFAULT_VOLUME_BATCH_SIZE, DEFAULT_VOLUME_SUMMARY_PROMPT, MAX_VOLUME_BATCH_SIZE, MIN_VOLUME_BATCH_SIZE, SUMMARY_MODULE_ID, VOLUMES_MODULE_ID, VOLUME_COVER_EXTRA_KEY, VOLUME_EXTRA_KEY } from "../constants.js";
import { getPromptId, resolveActiveCoreTask } from "../prompts_tasks.js";
import { buildMessageFingerprint, composeTextWithKeywords, extractFloorPreviewText, formatKeywordsHeader, normalizeKeywordsList, parseKeywordsHeader, parseMessageMemoryBlocks, resolveAnchoredMessageId, stripMaskedTagBlocks } from "./blocks.js";

function isVolumesModuleToggleOn(prompts) {
  const list = Array.isArray(prompts) ? prompts : [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p && getPromptId(p) === VOLUMES_MODULE_ID) {
      return Boolean(p.enabled);
    }
  }
  return true;
}

function isVolumesModuleEnabled(prompts) {
  if (!isVolumesModuleToggleOn(prompts)) return false;
  const activeTask = resolveActiveCoreTask(Array.isArray(prompts) ? prompts : []);
  return !activeTask || activeTask.id !== "yd_task_idle";
}

function isSummaryModuleToggleOn(prompts) {
  const list = Array.isArray(prompts) ? prompts : [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p && getPromptId(p) === SUMMARY_MODULE_ID) {
      return Boolean(p.enabled);
    }
  }
  return false;
}

function parseNonNegFloorInt(rawVal, label) {
  const n = Number(rawVal);
  if (!isFinite(n) || n < 0 || Math.floor(n) !== n) {
    throw new Error((label || "楼层号") + "必须是非负整数");
  }
  return n;
}

function normalizeVolumeBatchSize(rawVal) {
  if (rawVal === null || rawVal === undefined || String(rawVal).trim() === "") {
    return DEFAULT_VOLUME_BATCH_SIZE;
  }
  const n = Number(rawVal);
  if (!isFinite(n)) return DEFAULT_VOLUME_BATCH_SIZE;
  return Math.max(MIN_VOLUME_BATCH_SIZE, Math.min(MAX_VOLUME_BATCH_SIZE, Math.floor(n)));
}

function getMsgFloorId(msg, fallbackIdx) {
  return (msg && typeof msg.message_id === "number" && isFinite(msg.message_id))
    ? Math.floor(msg.message_id)
    : fallbackIdx;
}

function getMsgRawText(msg) {
  if (!msg || typeof msg !== "object") return "";
  if (msg.message !== undefined) return String(msg.message || "");
  if (msg.mes !== undefined) return String(msg.mes || "");
  return "";
}

function isMessageHiddenFlag(msg) {
  return Boolean(msg && (msg.is_hidden || msg.is_system));
}

function readMessageMetaField(msg, key) {
  if (!msg || typeof msg !== "object" || !key) return undefined;
  const check = function (obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return undefined;
    if (obj[key] !== undefined) return obj[key];
    if (obj.extra && typeof obj.extra === "object" && !Array.isArray(obj.extra) && obj.extra[key] !== undefined) {
      return obj.extra[key];
    }
    return undefined;
  };
  const direct = check(msg.extra);
  if (direct !== undefined) return direct;
  const infos = Array.isArray(msg.swipes_info)
    ? msg.swipes_info
    : (Array.isArray(msg.swipe_info) ? msg.swipe_info : null);
  if (infos && infos.length > 0) {
    const sid = (typeof msg.swipe_id === "number" && isFinite(msg.swipe_id))
      ? Math.max(0, Math.min(infos.length - 1, Math.floor(msg.swipe_id)))
      : 0;
    const fromSwipe = check(infos[sid]);
    if (fromSwipe !== undefined) return fromSwipe;
  }
  return undefined;
}

function getVolumeMeta(msg) {
  const meta = readMessageMetaField(msg, VOLUME_EXTRA_KEY);
  return (meta && typeof meta === "object" && !Array.isArray(meta) && meta.isVolume === true) ? meta : null;
}

function isVolumeMessage(msg) {
  return Boolean(getVolumeMeta(msg));
}

function getMessageVolumeCoverId(msg) {
  const val = readMessageMetaField(msg, VOLUME_COVER_EXTRA_KEY);
  return val ? String(val).trim() : "";
}

function extractRecapInnerText(rawText) {
  const src = String(rawText || "").trim();
  if (!src) return "";
  const recapBlocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === "recap"; });
  if (recapBlocks.length > 0) {
    return recapBlocks.map(function (b) { return String(b.inner || "").trim(); }).filter(Boolean).join("\n\n");
  }
  return src.replace(/^<recap>\s*/i, "").replace(/\s*<\/recap>$/i, "").trim();
}

function stripVolumeTitleHeader(innerText, title) {
  const cleanTitle = String(title || "").replace(/[\r\n]+/g, " ").trim();
  let body = String(innerText || "").trim();
  if (cleanTitle) {
    const prefix = "【" + cleanTitle + "】";
    if (body.indexOf(prefix) === 0) {
      body = body.slice(prefix.length).replace(/^\s+/, "");
    }
  }
  return body.trim();
}

function formatVolumeRecapMessage(title, bodyText, rawKeywords) {
  const cleanTitle = String(title || "").replace(/[\r\n]+/g, " ").trim();
  const unwrapped = extractRecapInnerText(bodyText);
  const afterTitle = stripVolumeTitleHeader(unwrapped, cleanTitle);
  const parsedKw = parseKeywordsHeader(afterTitle);
  const keywords = rawKeywords !== undefined ? normalizeKeywordsList(rawKeywords) : parsedKw.keywords;
  const cleanBody = composeTextWithKeywords(keywords, parsedKw.body);
  const lines = [];
  lines.push("<recap>");
  if (cleanTitle) lines.push("【" + cleanTitle + "】");
  if (cleanBody) lines.push(cleanBody);
  lines.push("</recap>");
  return lines.join("\n");
}

function generateVolumeId(existingVolumes) {
  const used = {};
  let maxSeq = 0;
  (Array.isArray(existingVolumes) ? existingVolumes : []).forEach(function (v) {
    const id = String((v && v.id) || "").trim();
    if (!id) return;
    used[id] = true;
    const m = id.match(/^vol_(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (isFinite(n) && n > maxSeq) maxSeq = n;
    }
  });
  let seq = maxSeq + 1;
  while (used["vol_" + seq]) seq += 1;
  return "vol_" + seq;
}

function scanChatVolumes(messages) {
  const list = Array.isArray(messages) ? messages : [];
  const depthByIndex = new Array(list.length);
  let visDepth = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (!m || typeof m !== "object" || isMessageHiddenFlag(m)) {
      depthByIndex[i] = -1;
    } else {
      depthByIndex[i] = visDepth++;
    }
  }
  const volumes = [];
  const coveredMap = {};
  const unrolledFloors = [];
  const allRecapTexts = [];

  for (let i = 0; i < list.length; i++) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    const messageId = getMsgFloorId(msg, i);
    const hidden = isMessageHiddenFlag(msg);
    const rawMessage = getMsgRawText(msg);

    if (isVolumeMessage(msg)) {
      const meta = getVolumeMeta(msg);
      const volId = String(meta.id || ("vol_msg_" + messageId)).trim();
      const title = String(meta.title || ("第 " + (volumes.length + 1) + " 卷")).replace(/[\r\n]+/g, " ").trim();
      const inner = extractRecapInnerText(rawMessage);
      const afterTitle = stripVolumeTitleHeader(inner, title);
      const parsedKw = parseKeywordsHeader(afterTitle);
      const bodyText = parsedKw.body;
      volumes.push({
        id: volId,
        title: title,
        messageId: messageId,
        depth: depthByIndex[i],
        isHidden: hidden,
        rawMessage: rawMessage,
        keywords: parsedKw.keywords,
        text: bodyText,
        coveredMessageIds: [],
        coveredCount: 0,
        hiddenCoveredCount: 0,
      });
      if (!hidden && bodyText) {
        allRecapTexts.push({ id: volId, title: title, keywords: parsedKw.keywords, text: bodyText, messageId: messageId });
      }
      continue;
    }

    const coverId = getMessageVolumeCoverId(msg);
    if (coverId) {
      if (!coveredMap[coverId]) coveredMap[coverId] = [];
      coveredMap[coverId].push({ messageId: messageId, isHidden: hidden });
    }

    if (!hidden && !coverId) {
      unrolledFloors.push({
        messageId: messageId,
        isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
        name: String(msg.name || "").trim(),
        rawMessage: rawMessage,
      });
    }
  }

  volumes.forEach(function (v) {
    const cov = coveredMap[v.id] || [];
    v.coveredMessageIds = cov.map(function (c) { return c.messageId; });
    v.coveredCount = cov.length;
    v.hiddenCoveredCount = cov.filter(function (c) { return c.isHidden; }).length;
  });

  return {
    volumes: volumes,
    unrolledFloors: unrolledFloors,
    allRecapTexts: allRecapTexts,
    nextVolumeSeq: volumes.length + 1,
  };
}

function computeAutoVolumeBatch(messages, keepRawFloors, batchSize) {
  const scan = scanChatVolumes(messages);
  const keepRaw = Math.max(0, Math.floor(Number(keepRawFloors) || 0));
  const batch = normalizeVolumeBatchSize(batchSize);
  const unrolledCount = scan.unrolledFloors.length;
  const eligibleCount = Math.max(0, unrolledCount - keepRaw);
  if (eligibleCount < batch) {
    return {
      shouldTrigger: false,
      unrolledCount: unrolledCount,
      keepRawFloors: keepRaw,
      eligibleCount: eligibleCount,
      batchSize: batch,
      targetFloors: [],
      startFloor: -1,
      endFloor: -1,
      title: "第 " + scan.nextVolumeSeq + " 卷",
      historyVolumes: [],
    };
  }
  const targetFloors = scan.unrolledFloors.slice(0, batch);
  const startFloor = targetFloors[0].messageId;
  const endFloor = targetFloors[targetFloors.length - 1].messageId;
  const historyVolumes = scan.allRecapTexts.filter(function (r) { return r.messageId < startFloor; });
  return {
    shouldTrigger: true,
    unrolledCount: unrolledCount,
    keepRawFloors: keepRaw,
    eligibleCount: eligibleCount,
    batchSize: batch,
    targetFloors: targetFloors,
    startFloor: startFloor,
    endFloor: endFloor,
    title: "第 " + scan.nextVolumeSeq + " 卷",
    historyVolumes: historyVolumes,
  };
}

function suggestNextVolumeRangeFromMessages(messages, keepRawFloors, batchSize) {
  const scan = scanChatVolumes(messages);
  const keepRaw = Math.max(0, Math.floor(Number(keepRawFloors) || 0));
  const batch = normalizeVolumeBatchSize(batchSize);
  const eligibleCount = Math.max(0, scan.unrolledFloors.length - keepRaw);
  const title = "第 " + scan.nextVolumeSeq + " 卷";
  if (eligibleCount <= 0) {
    return {
      available: false,
      startFloor: -1,
      endFloor: -1,
      title: title,
      unrolledCount: scan.unrolledFloors.length,
      eligibleCount: 0,
      reason: "当前可总结楼层不足。",
    };
  }
  const takeCount = Math.min(eligibleCount, batch);
  const slice = scan.unrolledFloors.slice(0, takeCount);
  return {
    available: true,
    startFloor: slice[0].messageId,
    endFloor: slice[slice.length - 1].messageId,
    title: title,
    unrolledCount: scan.unrolledFloors.length,
    eligibleCount: eligibleCount,
    reason: "",
  };
}

function buildVolumeRangeCandidates(messages, keepRawFloors, options) {
  const list = Array.isArray(messages) ? messages : [];
  const opts = options && typeof options === "object" ? options : {};
  const floorDisplayMode = opts.floorDisplayMode === "depth" ? "depth" : "floor";
  const keepRaw = Math.max(0, Math.floor(Number(keepRawFloors) || 0));
  const depthByIndex = new Array(list.length);
  let visDepth = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (!m || typeof m !== "object" || isMessageHiddenFlag(m)) {
      depthByIndex[i] = -1;
    } else {
      depthByIndex[i] = visDepth++;
    }
  }
  const rawEntries = [];
  for (let i = 0; i < list.length; i++) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    if (isVolumeMessage(msg) || isMessageHiddenFlag(msg) || getMessageVolumeCoverId(msg)) continue;
    const messageId = getMsgFloorId(msg, i);
    const depth = depthByIndex[i];
    const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
    const roleLabel = isUser ? "用户" : "AI";
    const senderName = String(msg.name || roleLabel).trim() || roleLabel;
    const rawContent = getMsgRawText(msg);
    const preview = extractFloorPreviewText(rawContent, 36);
    const searchBody = extractFloorPreviewText(rawContent, 200);
    rawEntries.push({
      origIdx: i,
      messageId: messageId,
      depth: depth,
      isUser: isUser,
      roleLabel: roleLabel,
      senderName: senderName,
      rawContent: rawContent,
      preview: preview,
      searchBody: searchBody,
      fingerprint: buildMessageFingerprint(msg, i),
    });
  }
  const totalUnrolled = rawEntries.length;
  const eligibleCount = Math.max(0, totalUnrolled - keepRaw);
  const candidates = rawEntries.map(function (item, idx) {
    const inKeepWindow = idx >= eligibleCount;
    const idTag = floorDisplayMode === "depth"
      ? (item.depth === 0 ? "D0 最新" : ("D" + item.depth))
      : ("#" + item.messageId + (item.depth === 0 ? " 最新" : ""));
    const label = idTag + " (" + item.senderName + (inKeepWindow ? " · 保留层" : "") + ")";
    const searchText = [
      "#" + item.messageId,
      String(item.messageId),
      "d" + item.depth,
      item.isUser ? "用户" : "ai",
      item.senderName,
      inKeepWindow ? "保留层" : "",
      item.depth === 0 ? "最新" : "",
      item.searchBody,
    ].filter(Boolean).join(" ").toLowerCase();
    return {
      messageId: item.messageId,
      depth: item.depth,
      isUser: item.isUser,
      roleLabel: item.roleLabel,
      senderName: item.senderName,
      label: label,
      badge: inKeepWindow ? "保留层" : "",
      badgeTone: inKeepWindow ? "warn" : "",
      inKeepWindow: inKeepWindow,
      preview: item.preview,
      fingerprint: item.fingerprint,
      searchText: searchText,
    };
  });
  return {
    candidates: candidates,
    eligibleCount: eligibleCount,
    keepRawFloors: keepRaw,
    totalUnrolled: totalUnrolled,
  };
}

function summarizeVolumeRangeSelection(messages, candidates, startId, endId) {
  const list = Array.isArray(messages) ? messages : [];
  const pool = Array.isArray(candidates) ? candidates : [];
  if (typeof startId !== "number" || typeof endId !== "number" || startId < 0 || endId < 0) {
    return {
      valid: false,
      startId: startId,
      endId: endId,
      startEntry: null,
      endEntry: null,
      includedCount: 0,
      skippedCount: 0,
      keepWindowOverlapCount: 0,
      selectedTargets: [],
      targetFingerprints: [],
    };
  }
  const sEntryRaw = pool.find(function (c) { return c.messageId === startId; }) || null;
  const eEntryRaw = pool.find(function (c) { return c.messageId === endId; }) || null;
  if (!sEntryRaw || !eEntryRaw) {
    return {
      valid: false,
      startId: startId,
      endId: endId,
      startEntry: sEntryRaw,
      endEntry: eEntryRaw,
      includedCount: 0,
      skippedCount: 0,
      keepWindowOverlapCount: 0,
      selectedTargets: [],
      targetFingerprints: [],
    };
  }
  const lo = Math.min(startId, endId);
  const hi = Math.max(startId, endId);
  const selectedTargets = pool.filter(function (c) { return c.messageId >= lo && c.messageId <= hi; });
  const targetIdSet = {};
  let keepWindowOverlapCount = 0;
  selectedTargets.forEach(function (c) {
    targetIdSet[c.messageId] = true;
    if (c.inKeepWindow) keepWindowOverlapCount += 1;
  });
  let skippedCount = 0;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m || typeof m !== "object") continue;
    const mid = getMsgFloorId(m, i);
    if (mid > lo && mid < hi && !targetIdSet[mid]) skippedCount += 1;
  }
  return {
    valid: selectedTargets.length > 0,
    startId: lo,
    endId: hi,
    startEntry: lo === startId ? sEntryRaw : eEntryRaw,
    endEntry: hi === endId ? eEntryRaw : sEntryRaw,
    includedCount: selectedTargets.length,
    skippedCount: skippedCount,
    keepWindowOverlapCount: keepWindowOverlapCount,
    selectedTargets: selectedTargets,
    targetFingerprints: selectedTargets.map(function (c) { return c.fingerprint; }),
  };
}

function resolveAnchoredVolumeTargets(liveMessages, targetFingerprints) {
  const list = Array.isArray(liveMessages) ? liveMessages : [];
  const fps = Array.isArray(targetFingerprints) ? targetFingerprints : [];
  if (!fps.length) {
    return { ok: false, error: "未指定目标总结楼层", targetIds: [] };
  }
  const resolvedIds = [];
  const seen = {};
  for (let i = 0; i < fps.length; i++) {
    const id = resolveAnchoredMessageId(list, fps[i]);
    if (id < 0) {
      return {
        ok: false,
        error: "所选楼层在生成期间已变动或被删除，为防止误藏已中止操作，请重新打开弹窗确认范围",
        targetIds: [],
      };
    }
    const targetMsg = list.find(function (m, idx) { return getMsgFloorId(m, idx) === id; });
    if (!targetMsg || isVolumeMessage(targetMsg) || isMessageHiddenFlag(targetMsg)) {
      return {
        ok: false,
        error: "所选楼层在生成期间已变动或被删除，为防止误藏已中止操作，请重新打开弹窗确认范围",
        targetIds: [],
      };
    }
    if (!seen[id]) {
      seen[id] = true;
      resolvedIds.push(id);
    }
  }
  resolvedIds.sort(function (a, b) { return a - b; });
  return { ok: true, targetIds: resolvedIds };
}

function buildSwipeExtraUpdatePayload(msg, patchExtraFn, isHiddenOpt) {
  const messageId = getMsgFloorId(msg, -1);
  if (messageId < 0) return null;
  const swipes = Array.isArray(msg.swipes) && msg.swipes.length > 0 ? msg.swipes : [getMsgRawText(msg)];
  const swipeId = (typeof msg.swipe_id === "number" && isFinite(msg.swipe_id))
    ? Math.max(0, Math.min(swipes.length - 1, Math.floor(msg.swipe_id)))
    : 0;
  const srcInfos = Array.isArray(msg.swipes_info)
    ? msg.swipes_info
    : (Array.isArray(msg.swipe_info) ? msg.swipe_info : []);
  const nextInfos = [];
  for (let i = 0; i < swipes.length; i++) {
    const baseInfo = (srcInfos[i] && typeof srcInfos[i] === "object" && !Array.isArray(srcInfos[i]))
      ? Object.assign({}, srcInfos[i])
      : (i === swipeId && msg.extra && typeof msg.extra === "object" && !Array.isArray(msg.extra) ? Object.assign({}, msg.extra) : {});
    nextInfos.push(baseInfo);
  }
  const targetInfo = nextInfos[swipeId] ? Object.assign({}, nextInfos[swipeId]) : {};
  patchExtraFn(targetInfo);
  if (targetInfo.extra && typeof targetInfo.extra === "object" && !Array.isArray(targetInfo.extra)) {
    const nestedExtra = Object.assign({}, targetInfo.extra);
    patchExtraFn(nestedExtra);
    targetInfo.extra = nestedExtra;
  }
  nextInfos[swipeId] = targetInfo;
  const payload = {
    message_id: messageId,
    swipes_info: nextInfos,
  };
  if (typeof isHiddenOpt === "boolean") {
    payload.is_hidden = isHiddenOpt;
  }
  return payload;
}

function extractVolumeSourceMessages(messages, startFloor, endFloor, opts) {
  const list = Array.isArray(messages) ? messages : [];
  const options = opts && typeof opts === "object" ? opts : {};
  const includeHidden = options.includeHidden === true;
  const start = parseNonNegFloorInt(startFloor, "起始楼层");
  const end = parseNonNegFloorInt(endFloor, "截止楼层");
  if (end < start) {
    throw new Error("截止楼层不能小于起始楼层");
  }
  const stripTags = "draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking|scene|notes|update_notes|summary|recap|options";
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    if (isVolumeMessage(msg)) continue;
    if (!includeHidden && isMessageHiddenFlag(msg)) continue;
    const messageId = getMsgFloorId(msg, i);
    if (messageId < start || messageId > end) continue;
    const rawContent = getMsgRawText(msg);
    const cleaned = stripMaskedTagBlocks(rawContent, stripTags)
      .replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (!cleaned) continue;
    const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
    const senderName = String(msg.name || (isUser ? "用户" : "故事叙述")).trim() || (isUser ? "用户" : "故事叙述");
    out.push({
      messageId: messageId,
      isUser: isUser,
      roleLabel: senderName,
      text: cleaned,
    });
  }
  return out;
}

const VOLUME_API_SOURCES = [
  "openai",
  "claude",
  "makersuite",
  "vertexai",
  "openrouter",
  "deepseek",
  "custom",
];

const DEFAULT_VOLUME_API_CONFIG = {
  mode: "current",
  profileId: "",
  profileName: "",
  legacyProxyName: "",
  apiurl: "",
  key: "",
  model: "",
  source: "openai",
  temperature: "",
  maxTokens: "",
};

const DEFAULT_VOLUME_CONTEXT_CONFIG = {
  charInfo: true,
  persona: true,
  worldInfo: true,
  examples: false,
  authorNote: false,
  historyVolumes: true,
};

function normalizeVolumeSummaryPrompt(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/^\n+|\n+$/g, "");
}

function resolveEffectiveVolumeSummaryPrompt(customPrompt) {
  const norm = normalizeVolumeSummaryPrompt(customPrompt);
  return norm.trim() ? norm : DEFAULT_VOLUME_SUMMARY_PROMPT;
}

function normalizeOptionalParamStr(rawVal, minVal, maxVal, isInt) {
  if (rawVal === null || rawVal === undefined) return "";
  const s = String(rawVal).trim();
  if (!s) return "";
  const n = Number(s);
  if (!isFinite(n)) return "";
  const clamped = Math.max(minVal, Math.min(maxVal, isInt ? Math.floor(n) : n));
  return String(clamped);
}

function normalizeVolumeApiConfig(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const isLegacyProxy = src.mode === "proxy";
  const mode = (src.mode === "profile" || isLegacyProxy)
    ? "profile"
    : (src.mode === "custom" ? "custom" : "current");
  const profileId = isLegacyProxy ? "" : (typeof src.profileId === "string" ? src.profileId.trim() : "");
  const profileName = isLegacyProxy ? "" : (typeof src.profileName === "string" ? src.profileName.trim() : "");
  const rawLegacyProxy = isLegacyProxy
    ? (src.proxyPreset || src.legacyProxyName || "")
    : (src.legacyProxyName || "");
  const legacyProxyName = (mode === "profile" && !profileId)
    ? String(rawLegacyProxy || "").trim()
    : "";
  const rawSource = typeof src.source === "string" ? src.source.trim().toLowerCase() : "openai";
  const source = VOLUME_API_SOURCES.indexOf(rawSource) !== -1 ? rawSource : "openai";
  return {
    mode: mode,
    profileId: profileId,
    profileName: profileName,
    legacyProxyName: legacyProxyName,
    apiurl: typeof src.apiurl === "string" ? src.apiurl.trim() : "",
    key: typeof src.key === "string" ? src.key.trim() : "",
    model: typeof src.model === "string" ? src.model.trim() : "",
    source: source,
    temperature: normalizeOptionalParamStr(src.temperature, 0, 2, false),
    maxTokens: normalizeOptionalParamStr(src.maxTokens, 1, 1000000, true),
  };
}

function normalizeVolumeContextConfig(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    charInfo: typeof src.charInfo === "boolean" ? src.charInfo : DEFAULT_VOLUME_CONTEXT_CONFIG.charInfo,
    persona: typeof src.persona === "boolean" ? src.persona : DEFAULT_VOLUME_CONTEXT_CONFIG.persona,
    worldInfo: typeof src.worldInfo === "boolean" ? src.worldInfo : DEFAULT_VOLUME_CONTEXT_CONFIG.worldInfo,
    examples: typeof src.examples === "boolean" ? src.examples : DEFAULT_VOLUME_CONTEXT_CONFIG.examples,
    authorNote: typeof src.authorNote === "boolean" ? src.authorNote : DEFAULT_VOLUME_CONTEXT_CONFIG.authorNote,
    historyVolumes: typeof src.historyVolumes === "boolean" ? src.historyVolumes : DEFAULT_VOLUME_CONTEXT_CONFIG.historyVolumes,
  };
}

function buildVolumeCustomApiConfig(apiCfg) {
  const cfg = normalizeVolumeApiConfig(apiCfg);
  if (cfg.mode === "profile") {
    return undefined;
  }
  const out = {};
  if (cfg.mode === "custom") {
    if (!cfg.apiurl) {
      throw new Error("请先在「记忆 → 设置」填写自定义 API URL");
    }
    out.apiurl = cfg.apiurl;
    if (cfg.key) out.key = cfg.key;
    out.source = cfg.source || "openai";
  }
  if (cfg.model) out.model = cfg.model;
  if (cfg.temperature !== "") {
    const t = Number(cfg.temperature);
    if (isFinite(t) && t >= 0 && t <= 2) out.temperature = t;
  }
  if (cfg.maxTokens !== "") {
    const mt = Math.floor(Number(cfg.maxTokens));
    if (isFinite(mt) && mt >= 1) out.max_tokens = mt;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function buildVolumeProfileRequest(apiCfg, reqPayload) {
  const cfg = normalizeVolumeApiConfig(apiCfg);
  if (!cfg.profileId) {
    throw new Error("请先在「记忆 → 设置」选择酒馆 API 预设");
  }
  const payload = reqPayload && typeof reqPayload === "object" ? reqPayload : {};
  const messages = [];
  if (Array.isArray(payload.ordered_prompts)) {
    payload.ordered_prompts.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      const content = String(item.content || "");
      if (!content.trim()) return;
      messages.push({ role: String(item.role || "system"), content: content });
    });
  }
  if (typeof payload.user_input === "string" && payload.user_input.trim()) {
    messages.push({ role: "user", content: payload.user_input.trim() });
  }
  if (!messages.length) {
    throw new Error("所选范围内没有可用于总结的对话正文");
  }
  const overridePayload = {};
  if (cfg.model) overridePayload.model = cfg.model;
  if (cfg.temperature !== "") {
    const t = Number(cfg.temperature);
    if (isFinite(t) && t >= 0 && t <= 2) overridePayload.temperature = t;
  }
  if (cfg.maxTokens !== "") {
    const mt = Math.floor(Number(cfg.maxTokens));
    if (isFinite(mt) && mt >= 1) overridePayload.max_tokens = mt;
  }
  return {
    profileId: cfg.profileId,
    messages: messages,
    maxTokens: overridePayload.max_tokens,
    overridePayload: overridePayload,
  };
}

function formatVolumeApiSummary(apiCfg) {
  const cfg = normalizeVolumeApiConfig(apiCfg);
  if (cfg.mode === "profile") {
    if (!cfg.profileId) return "酒馆API预设（未选择）";
    return "API预设：" + (cfg.profileName || cfg.profileId) + (cfg.model ? (" · " + cfg.model) : "");
  }
  if (cfg.mode === "custom") {
    if (!cfg.apiurl) return "自定义 API（未配置）";
    return "自定义" + (cfg.model ? (" · " + cfg.model) : "");
  }
  return cfg.model ? ("跟随酒馆主API · " + cfg.model) : "跟随酒馆主API";
}

function joinContextLines(raw) {
  if (typeof raw === "string") return raw.trim();
  if (!Array.isArray(raw)) return "";
  return raw
    .map(function (it) { return String(it || "").trim(); })
    .filter(Boolean)
    .join("\n\n");
}

function buildVolumeSummaryPrompt(sourceMessages, options) {
  const list = Array.isArray(sourceMessages) ? sourceMessages.filter(function (m) {
    return m && typeof m === "object" && String(m.text || "").trim().length > 0;
  }) : [];
  if (!list.length) {
    throw new Error("所选范围内没有可用于总结的对话正文");
  }
  const opts = options && typeof options === "object" ? options : {};
  const ctxCfg = opts.contextConfig
    ? normalizeVolumeContextConfig(opts.contextConfig)
    : {
        charInfo: false,
        persona: false,
        worldInfo: false,
        examples: false,
        authorNote: false,
        historyVolumes: true,
      };
  const hc = opts.hostContext && typeof opts.hostContext === "object" ? opts.hostContext : {};

  const historyList = [];
  if (ctxCfg.historyVolumes && Array.isArray(opts.historyVolumes)) {
    opts.historyVolumes.forEach(function (hv) {
      if (!hv || typeof hv !== "object") return;
      const t = String(hv.text || "").trim();
      if (!t) return;
      historyList.push({
        title: String(hv.title || "").replace(/[\r\n]+/g, " ").trim(),
        keywords: normalizeKeywordsList(hv.keywords),
        text: t,
      });
    });
  }

  const instruction = resolveEffectiveVolumeSummaryPrompt(opts.summaryPrompt);

  const histBlockText = historyList.length > 0
    ? ("【历史前情纲要（仅用于对齐称谓、背景与因果承接，勿重写旧卷情节）】\n" + historyList.map(function (hv, idx) {
      const head = hv.title ? ("【" + hv.title + "】") : ("【历史前情 " + (idx + 1) + "】");
      const kwLine = formatKeywordsHeader(hv.keywords);
      return head + "\n" + (kwLine ? (kwLine + "\n") : "") + hv.text;
    }).join("\n\n"))
    : "";

  const settingBlocks = [];
  if (ctxCfg.worldInfo) {
    const wiBefore = joinContextLines(hc.worldInfoBefore);
    if (wiBefore) settingBlocks.push(wiBefore);
  }
  if (ctxCfg.charInfo) {
    const cDesc = joinContextLines(hc.charDescription);
    const cPers = joinContextLines(hc.charPersonality);
    const cScen = joinContextLines(hc.scenario);
    if (cDesc) settingBlocks.push("【角色描述】\n" + cDesc);
    if (cPers) settingBlocks.push("【角色性格】\n" + cPers);
    if (cScen) settingBlocks.push("【场景设定】\n" + cScen);
  }
  if (ctxCfg.persona) {
    const persona = joinContextLines(hc.persona);
    if (persona) settingBlocks.push("【用户设定】\n" + persona);
  }
  if (ctxCfg.worldInfo) {
    const wiAfter = joinContextLines(hc.worldInfoAfter);
    const wiDepth = joinContextLines(hc.worldInfoDepth);
    const wiAnBefore = joinContextLines(hc.worldInfoAnBefore);
    const wiAnAfter = joinContextLines(hc.worldInfoAnAfter);
    if (wiAfter) settingBlocks.push(wiAfter);
    if (wiDepth) settingBlocks.push(wiDepth);
    if (wiAnBefore) settingBlocks.push(wiAnBefore);
    if (wiAnAfter) settingBlocks.push(wiAnAfter);
  }
  if (ctxCfg.examples) {
    const examples = joinContextLines(hc.examples);
    if (examples) settingBlocks.push("【对话示例】\n" + examples);
  }
  if (ctxCfg.authorNote) {
    const anText = joinContextLines(hc.authorNote);
    if (anText) settingBlocks.push("【作者注释】\n" + anText);
  }

  const transcript = list.map(function (m) {
    return "[" + (m.roleLabel || (m.isUser ? "用户" : "故事叙述")) + "]\n" + m.text;
  }).join("\n\n");

  const orderedPrompts = [{ role: "system", content: instruction }];
  if (settingBlocks.length > 0) {
    orderedPrompts.push({
      role: "system",
      content: "<story_setting>\n" + settingBlocks.join("\n\n") + "\n</story_setting>",
    });
  }
  if (histBlockText) {
    orderedPrompts.push({ role: "system", content: histBlockText });
  }
  orderedPrompts.push({
    role: "user",
    content: "【本卷待整理原文】\n" + transcript,
  });

  const payload = {
    ordered_prompts: orderedPrompts,
    overrides: {
      world_info_before: "",
      world_info_after: "",
      persona_description: "",
      char_description: "",
      char_personality: "",
      scenario: "",
      dialogue_examples: "",
      chat_history: { with_depth_entries: false, author_note: "", prompts: [] },
    },
    user_input: "请根据上方本卷待整理原文，按整理要点与输出格式直接输出连贯清晰的分卷前情概要。",
    should_stream: false,
  };

  const customApi = opts.apiConfig !== undefined ? buildVolumeCustomApiConfig(opts.apiConfig) : undefined;
  if (customApi) {
    payload.custom_api = customApi;
  }
  return payload;
}

function formatVolumePromptPreview(reqPayload) {
  const payload = reqPayload && typeof reqPayload === "object" ? reqPayload : {};
  const messages = [];
  if (Array.isArray(payload.ordered_prompts)) {
    payload.ordered_prompts.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      const role = String(item.role || "system");
      const content = String(item.content || "");
      if (!content.trim()) return;
      messages.push({ role: role, content: content });
    });
  }
  if (typeof payload.user_input === "string" && payload.user_input.trim()) {
    messages.push({ role: "user", content: payload.user_input.trim() });
  }
  const text = messages.map(function (m, idx) {
    return "[#" + (idx + 1) + " · " + m.role + "]\n" + m.content;
  }).join("\n\n");
  return {
    text: text,
    messageCount: messages.length,
    charCount: text.length,
  };
}

export {
  VOLUME_API_SOURCES, DEFAULT_VOLUME_API_CONFIG, DEFAULT_VOLUME_CONTEXT_CONFIG,
  DEFAULT_VOLUME_SUMMARY_PROMPT, normalizeVolumeSummaryPrompt, resolveEffectiveVolumeSummaryPrompt,
  formatVolumePromptPreview,
  normalizeVolumeApiConfig, normalizeVolumeContextConfig, buildVolumeCustomApiConfig, buildVolumeProfileRequest, formatVolumeApiSummary,
  isVolumesModuleToggleOn, isVolumesModuleEnabled, isSummaryModuleToggleOn,
  parseNonNegFloorInt, normalizeVolumeBatchSize, getMsgFloorId, getMsgRawText,
  isMessageHiddenFlag, readMessageMetaField, getVolumeMeta, isVolumeMessage,
  getMessageVolumeCoverId, extractRecapInnerText, stripVolumeTitleHeader,
  formatVolumeRecapMessage, generateVolumeId, scanChatVolumes,
  computeAutoVolumeBatch, suggestNextVolumeRangeFromMessages,
  buildSwipeExtraUpdatePayload, extractVolumeSourceMessages, buildVolumeSummaryPrompt,
  buildVolumeRangeCandidates, summarizeVolumeRangeSelection, resolveAnchoredVolumeTargets,
};
