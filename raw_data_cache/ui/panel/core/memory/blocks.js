import { DEFAULT_MEMORY_DEPTH, DEFAULT_MEMORY_NOTE_CATEGORY, VOLUME_EXTRA_KEY } from "../constants.js";

function maskProtectedRegions(rawText) {
  const src = String(rawText || "");
  const chars = src.split("");
  function maskSpan(start, end) {
    for (let i = start; i < end; i++) {
      if (chars[i] !== "\r" && chars[i] !== "\n") chars[i] = " ";
    }
  }
  const skipPatterns = [
    /(?:^|\n)[ \t]*```[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*```[ \t]*(?=\r?\n|$)|$)/g,
    /(?:^|\n)[ \t]*~~~[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*~~~[ \t]*(?=\r?\n|$)|$)/g,
    /<!--[\s\S]*?(?:-->|$)/g,
    /<draft(?=[\s>])[^>]*>[\s\S]*?(?:<\/draft\b[^>]*>|$)/gi,
    /<(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\s>])[^>]*>[\s\S]*?(?:<\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\b[^>]*>|$)/gi,
  ];
  skipPatterns.forEach(function (re) {
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(src)) !== null) {
      if (m[0].length === 0) { re.lastIndex += 1; continue; }
      maskSpan(m.index, m.index + m[0].length);
    }
  });
  return chars.join("");
}

function parseNoteItemLine(rawLine) {
  const line = String(rawLine || "").trim();
  if (!line) return null;
  const m = line.match(/^[-*•·]?\s*\[([^\]]*)\]\s*(.*)$/);
  if (m) {
    const tagRaw = String(m[1] || "").trim();
    const bodyText = String(m[2] || "").trim();
    const archMatch = tagRaw.match(/^已归档(?:\s*[|｜]\s*(.*))?$/);
    if (archMatch) {
      return {
        archived: true,
        category: String(archMatch[1] || "").trim() || DEFAULT_MEMORY_NOTE_CATEGORY,
        text: bodyText,
      };
    }
    return {
      archived: false,
      category: tagRaw || DEFAULT_MEMORY_NOTE_CATEGORY,
      text: bodyText,
    };
  }
  const plain = line.replace(/^[-*•·]\s*/, "").trim();
  if (!plain) return null;
  return { archived: false, category: DEFAULT_MEMORY_NOTE_CATEGORY, text: plain };
}

function serializeNoteItemLine(item) {
  const it = item && typeof item === "object" ? item : {};
  const cat = String(it.category || "").trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
  const text = String(it.text || "").trim();
  if (!text) return "";
  if (it.archived) {
    return "- [已归档|" + cat + "] " + text;
  }
  return "- [" + cat + "] " + text;
}

function parseNotesItems(bodyText) {
  const lines = String(bodyText || "").split(/\r?\n/);
  const out = [];
  lines.forEach(function (ln) {
    const parsed = parseNoteItemLine(ln);
    if (parsed && parsed.text) out.push(parsed);
  });
  return out;
}

function serializeNotesItems(items) {
  const list = Array.isArray(items) ? items : [];
  return list.map(serializeNoteItemLine).filter(Boolean).join("\n");
}

function parseMessageMemoryBlocks(rawText) {
  const src = String(rawText || "");
  const masked = maskProtectedRegions(src);
  const re = /<(notes|summary|recap)(?![^>]*\bclass=["']?yd-)(?=[\s>])[^>]*>([\s\S]*?)<\/\1\b[^>]*>/gi;
  const counters = { notes: 0, summary: 0, recap: 0 };
  const blocks = [];
  let m;
  while ((m = re.exec(masked)) !== null) {
    const kind = String(m[1] || "").toLowerCase();
    const closeBracket = m[0].indexOf(">");
    const lastOpen = m[0].lastIndexOf("<");
    if (closeBracket === -1 || lastOpen <= closeBracket) continue;
    const start = m.index;
    const end = m.index + m[0].length;
    const innerStart = start + closeBracket + 1;
    const innerEnd = start + lastOpen;
    const inner = src.slice(innerStart, innerEnd).trim();
    const blockIndex = counters[kind] || 0;
    counters[kind] = blockIndex + 1;
    blocks.push({
      kind: kind,
      blockIndex: blockIndex,
      start: start,
      end: end,
      innerStart: innerStart,
      innerEnd: innerEnd,
      inner: inner,
      items: kind === "notes" ? parseNotesItems(inner) : null,
    });
  }
  return blocks;
}

function maskCodeRegionsForTagScan(rawText) {
  const src = String(rawText || "");
  const chars = src.split("");
  function maskSpan(start, end) {
    for (let i = start; i < end; i++) {
      if (chars[i] !== "\r" && chars[i] !== "\n") chars[i] = " ";
    }
  }
  const blockPatterns = [
    /(?:^|\n)[ \t]*```[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*```[ \t]*(?=\r?\n|$)|$)/g,
    /(?:^|\n)[ \t]*~~~[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*~~~[ \t]*(?=\r?\n|$)|$)/g,
    /<!--[\s\S]*?(?:-->|$)/g,
  ];
  blockPatterns.forEach(function (re) {
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(src)) !== null) {
      if (m[0].length === 0) { re.lastIndex += 1; continue; }
      maskSpan(m.index, m.index + m[0].length);
    }
  });
  const afterBlocks = chars.join("");
  const inlineCodeRe = /``[^\r\n]*?``|`[^`\r\n]*?`/g;
  let im;
  while ((im = inlineCodeRe.exec(afterBlocks)) !== null) {
    if (im[0].length === 0) { inlineCodeRe.lastIndex += 1; continue; }
    maskSpan(im.index, im.index + im[0].length);
  }
  return chars.join("");
}

function stripMaskedTagBlocks(rawText, tagPatternSrc) {
  const src = String(rawText || "");
  if (!src) return "";
  const masked = maskCodeRegionsForTagScan(src);
  const re = new RegExp(
    "<(" + tagPatternSrc + ")(?=[\\s>])[^>]*>[\\s\\S]*?(?:<\\/\\1\\b[^>]*>|$)",
    "gi"
  );
  const out = [];
  let cursor = 0;
  let m;
  while ((m = re.exec(masked)) !== null) {
    if (m[0].length === 0) { re.lastIndex += 1; continue; }
    if (m.index > cursor) out.push(src.slice(cursor, m.index));
    out.push(" ");
    cursor = m.index + m[0].length;
  }
  if (cursor < src.length) out.push(src.slice(cursor));
  return out.join("");
}

function extractFloorPreviewText(rawText, maxLen) {
  const limit = (typeof maxLen === "number" && isFinite(maxLen) && maxLen >= 0)
    ? Math.floor(maxLen)
    : 28;
  const src = String(rawText || "");
  if (!src || limit === 0) return "";
  const withoutThinking = stripMaskedTagBlocks(
    src,
    "draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking"
  );
  const withoutBlocks = stripMaskedTagBlocks(
    withoutThinking,
    "scene|notes|summary|recap|options"
  );
  const cleaned = withoutBlocks
    .replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned) return cleaned.slice(0, limit);
  const fallbackWithoutThinking = withoutThinking
    .replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (fallbackWithoutThinking) return fallbackWithoutThinking.slice(0, limit);
  return src
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

function computeVisibleDepths(messages) {
  const list = Array.isArray(messages) ? messages : [];
  const depths = new Array(list.length);
  let visDepth = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (!m || typeof m !== "object" || m.is_hidden || m.is_system) {
      depths[i] = -1;
    } else {
      depths[i] = visDepth++;
    }
  }
  return depths;
}

function readVolumeLikeMeta(msg) {
  if (!msg || typeof msg !== "object") return null;
  const pick = function (obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return undefined;
    if (obj[VOLUME_EXTRA_KEY] !== undefined) return obj[VOLUME_EXTRA_KEY];
    if (obj.extra && typeof obj.extra === "object" && !Array.isArray(obj.extra) && obj.extra[VOLUME_EXTRA_KEY] !== undefined) {
      return obj.extra[VOLUME_EXTRA_KEY];
    }
    return undefined;
  };
  let meta = pick(msg.extra);
  if (meta === undefined) {
    const infos = Array.isArray(msg.swipes_info)
      ? msg.swipes_info
      : (Array.isArray(msg.swipe_info) ? msg.swipe_info : null);
    if (infos && infos.length > 0) {
      const sid = (typeof msg.swipe_id === "number" && isFinite(msg.swipe_id))
        ? Math.max(0, Math.min(infos.length - 1, Math.floor(msg.swipe_id)))
        : 0;
      meta = pick(infos[sid]);
    }
  }
  return (meta && typeof meta === "object" && !Array.isArray(meta) && meta.isVolume === true) ? meta : null;
}

function isVolumeLikeMessage(msg) {
  return Boolean(readVolumeLikeMeta(msg));
}

const FINGERPRINT_STRIP_TAGS = "draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking|scene|notes|update_notes|summary|recap|options";

function fnv1aHex32(str) {
  const s = String(str || "");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function normalizeFingerprintText(rawText) {
  const src = String(rawText || "");
  if (!src) return "";
  const stripped = stripMaskedTagBlocks(src, FINGERPRINT_STRIP_TAGS)
    .replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (stripped) return stripped;
  return src.replace(/\s+/g, " ").trim();
}

function buildMessageFingerprint(msg, fallbackIdx) {
  const m = msg && typeof msg === "object" ? msg : {};
  const rawContent = m.message !== undefined ? String(m.message || "") : (m.mes !== undefined ? String(m.mes || "") : "");
  const messageId = (typeof m.message_id === "number" && isFinite(m.message_id))
    ? Math.floor(m.message_id)
    : (typeof fallbackIdx === "number" ? fallbackIdx : -1);
  const isUser = Boolean(m.is_user) || String(m.role || "").toLowerCase() === "user";
  return {
    messageId: messageId,
    isUser: isUser,
    name: String(m.name || "").trim(),
    sendDate: String(m.send_date || "").trim(),
    preview: extractFloorPreviewText(rawContent, 28),
    textHash: fnv1aHex32(normalizeFingerprintText(rawContent)),
  };
}

function resolveAnchoredMessageId(liveMessages, fingerprint) {
  if (!fingerprint || typeof fingerprint !== "object" || !fingerprint.textHash) return -1;
  const list = Array.isArray(liveMessages) ? liveMessages : [];
  const targetId = (typeof fingerprint.messageId === "number" && isFinite(fingerprint.messageId))
    ? Math.floor(fingerprint.messageId)
    : -1;
  const targetIsUser = Boolean(fingerprint.isUser);
  const targetName = String(fingerprint.name || "").trim();
  const targetDate = String(fingerprint.sendDate || "").trim();
  const targetHash = String(fingerprint.textHash);
  const exactMatches = [];
  for (let i = 0; i < list.length; i++) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    const fp = buildMessageFingerprint(msg, i);
    if (fp.isUser !== targetIsUser || fp.name !== targetName || fp.textHash !== targetHash) continue;
    if (targetDate && fp.sendDate && fp.sendDate !== targetDate) continue;
    if (fp.messageId === targetId) return fp.messageId;
    exactMatches.push(fp);
  }
  if (!exactMatches.length) return -1;
  const sameDate = targetDate ? exactMatches.filter(function (fp) { return fp.sendDate === targetDate; }) : [];
  const pool = sameDate.length > 0 ? sameDate : exactMatches;
  if (targetId < 0) return pool[0].messageId;
  pool.sort(function (a, b) {
    return Math.abs(a.messageId - targetId) - Math.abs(b.messageId - targetId);
  });
  return pool[0].messageId;
}

function formatFloorDisplayTag(floorNumber, depth, isHidden, displayMode, opts) {
  const mode = displayMode === "depth" ? "depth" : "floor";
  const o = opts && typeof opts === "object" ? opts : {};
  const showLatest = Boolean(o.showLatest);
  const hiddenLabel = o.hiddenLabel !== undefined ? String(o.hiddenLabel) : "已隐藏";
  if (mode === "depth") {
    if (isHidden || typeof depth !== "number" || !isFinite(depth) || depth < 0) {
      return hiddenLabel;
    }
    return (depth === 0 && showLatest) ? "D0 最新" : ("D" + depth);
  }
  const base = "#" + floorNumber;
  return (!isHidden && depth === 0 && showLatest) ? (base + " 最新") : base;
}

function buildFloorPickerEntries(messages, options) {
  const list = Array.isArray(messages) ? messages : [];
  const opts = options && typeof options === "object" ? options : {};
  const includeVolumes = opts.includeVolumes === true;
  const floorDisplayMode = opts.floorDisplayMode === "depth" ? "depth" : "floor";
  const depthByIndex = computeVisibleDepths(list);
  const total = list.length;
  const entries = [];
  for (let i = total - 1; i >= 0; i--) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    if (!includeVolumes && isVolumeLikeMessage(msg)) continue;
    const rawContent = msg.message !== undefined ? msg.message : (msg.mes !== undefined ? msg.mes : "");
    const messageId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? Math.floor(msg.message_id) : i;
    const depth = depthByIndex[i];
    const isHidden = depth < 0;
    const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
    const roleLabel = isUser ? "用户" : "AI";
    const senderName = String(msg.name || roleLabel).trim() || roleLabel;
    const idTag = formatFloorDisplayTag(messageId, depth, isHidden, floorDisplayMode, {
      showLatest: true,
      hiddenLabel: "未计深度",
    });
    const label = isHidden
      ? (floorDisplayMode === "depth" ? (roleLabel + " · 已隐藏") : ("#" + messageId + " (" + roleLabel + " · 已隐藏)"))
      : (idTag + " (" + roleLabel + ")");
    const preview = extractFloorPreviewText(rawContent, 28);
    const searchBody = extractFloorPreviewText(rawContent, 200);
    const searchText = [
      "#" + messageId,
      String(messageId),
      isHidden ? "已隐藏" : ("d" + depth),
      isUser ? "用户" : "ai",
      senderName,
      (!isHidden && depth === 0) ? "最新" : "",
      searchBody,
    ].filter(Boolean).join(" ").toLowerCase();
    entries.push({
      messageId: messageId,
      depth: depth,
      isHidden: isHidden,
      isUser: isUser,
      senderName: senderName,
      label: label,
      badge: isHidden ? "已隐藏" : "",
      badgeTone: "",
      preview: preview,
      fingerprint: buildMessageFingerprint(msg, i),
      searchText: searchText,
    });
  }
  return entries;
}

function filterFloorPickerEntries(entries, rawQuery) {
  const list = Array.isArray(entries) ? entries : [];
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return list.slice();
  const tokens = q.split(/\s+/).filter(Boolean);
  if (!tokens.length) return list.slice();
  const matched = list.filter(function (entry) {
    const hay = String((entry && entry.searchText) || "").toLowerCase();
    return tokens.every(function (tok) {
      return hay.indexOf(tok) !== -1;
    });
  });
  const hasIdOrDepthToken = tokens.some(function (tok) {
    return /^#?\d+$/.test(tok) || /^d\d+$/.test(tok);
  });
  if (!hasIdOrDepthToken || matched.length <= 1) return matched;
  function exactScore(entry) {
    if (!entry || typeof entry !== "object") return 0;
    const idStr = typeof entry.messageId === "number" ? String(entry.messageId) : "";
    const hashIdStr = idStr ? ("#" + idStr) : "";
    const depthStr = typeof entry.depth === "number" ? ("d" + entry.depth) : "";
    let score = 0;
    tokens.forEach(function (tok) {
      if ((hashIdStr && tok === hashIdStr) || (idStr && tok === idStr) || (depthStr && tok === depthStr)) {
        score += 1;
      }
    });
    return score;
  }
  return matched
    .map(function (entry, idx) { return { entry: entry, idx: idx, score: exactScore(entry) }; })
    .sort(function (a, b) { return (b.score - a.score) || (a.idx - b.idx); })
    .map(function (item) { return item.entry; });
}

const KEYWORDS_HEADER_RE = /^关键词\s*[:：]\s*(.*)$/;

function normalizeKeywordsList(raw) {
  let parts = [];
  if (Array.isArray(raw)) {
    raw.forEach(function (item) {
      if (item === null || item === undefined) return;
      String(item).split(/[、,，;；]+/).forEach(function (seg) {
        parts.push(seg);
      });
    });
  } else if (typeof raw === "string") {
    parts = raw.split(/[、,，;；]+/);
  }
  const seen = {};
  const out = [];
  parts.forEach(function (seg) {
    const clean = String(seg || "").trim();
    if (!clean || seen[clean]) return;
    seen[clean] = true;
    out.push(clean);
  });
  return out;
}

function parseKeywordsHeader(rawText) {
  const src = String(rawText || "").replace(/\r\n?/g, "\n");
  const lines = src.split("\n");
  let firstIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim()) {
      firstIdx = i;
      break;
    }
  }
  if (firstIdx === -1) {
    return { hasHeader: false, keywords: [], body: "" };
  }
  const firstTrimmed = lines[firstIdx].trim();
  const m = firstTrimmed.match(KEYWORDS_HEADER_RE);
  if (!m) {
    return { hasHeader: false, keywords: [], body: src.trim() };
  }
  const bodyLines = lines.slice(firstIdx + 1);
  while (bodyLines.length && !bodyLines[0].trim()) bodyLines.shift();
  while (bodyLines.length && !bodyLines[bodyLines.length - 1].trim()) bodyLines.pop();
  return {
    hasHeader: true,
    keywords: normalizeKeywordsList(m[1]),
    body: bodyLines.join("\n"),
  };
}

function formatKeywordsHeader(keywords) {
  const list = normalizeKeywordsList(keywords);
  return list.length ? ("关键词：" + list.join("、")) : "";
}

function composeTextWithKeywords(keywords, bodyText) {
  const header = formatKeywordsHeader(keywords);
  const body = String(bodyText || "").replace(/\r\n?/g, "\n").trim();
  if (header && body) return header + "\n" + body;
  if (header) return header;
  return body;
}

function resolveLayerRules(summaryDepth, layerRules) {
  const split = (typeof summaryDepth === "number" && isFinite(summaryDepth))
    ? Math.max(0, Math.floor(summaryDepth))
    : DEFAULT_MEMORY_DEPTH;
  if (layerRules && typeof layerRules === "object") {
    return {
      nearEnabled: Boolean(layerRules.nearEnabled),
      nearMaxDepth: typeof layerRules.nearMaxDepth === "number" && isFinite(layerRules.nearMaxDepth)
        ? Math.floor(layerRules.nearMaxDepth)
        : (split > 0 ? split - 1 : 0),
      farEnabled: Boolean(layerRules.farEnabled),
      farMinDepth: typeof layerRules.farMinDepth === "number" && isFinite(layerRules.farMinDepth)
        ? Math.floor(layerRules.farMinDepth)
        : split,
    };
  }
  return {
    nearEnabled: split > 0,
    nearMaxDepth: split > 0 ? split - 1 : 0,
    farEnabled: true,
    farMinDepth: split,
  };
}

function resolveFloorSendMode(depth, isHidden, rules) {
  if (isHidden) return "hidden";
  if (rules.farEnabled && depth >= rules.farMinDepth) return "summary_only";
  if (rules.nearEnabled && depth <= rules.nearMaxDepth) return "prose_only";
  return "both";
}

function buildMemoryTimeline(messages, summaryDepth, layerRules) {
  const list = Array.isArray(messages) ? messages : [];
  const total = list.length;
  const rules = resolveLayerRules(summaryDepth, layerRules);
  const depthByIndex = computeVisibleDepths(list);

  const floors = [];
  for (let i = total - 1; i >= 0; i--) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    const rawContent = msg.message !== undefined ? msg.message : "";
    const blocks = parseMessageMemoryBlocks(rawContent);
    if (!blocks.length) continue;
    blocks.forEach(function (blk) {
      if (blk.kind === "summary" || blk.kind === "recap") {
        const parsedKw = parseKeywordsHeader(blk.inner);
        blk.keywords = parsedKw.keywords;
        blk.body = parsedKw.body;
      }
    });
    const floorId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
    const depth = depthByIndex[i];
    const isHidden = depth < 0;
    const sendMode = resolveFloorSendMode(depth, isHidden, rules);
    floors.push({
      messageId: floorId,
      floorNumber: floorId,
      depth: depth,
      isHidden: isHidden,
      sendMode: sendMode,
      isFarLayer: sendMode === "summary_only",
      isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
      senderName: String(msg.name || (msg.is_user ? "User" : "AI") || "AI"),
      rawMessage: String(rawContent || ""),
      blocks: blocks,
    });
  }
  return floors;
}

function buildSummaryFloorTimeline(messages, summaryDepth, layerRules) {
  const list = Array.isArray(messages) ? messages : [];
  const total = list.length;
  const rules = resolveLayerRules(summaryDepth, layerRules);
  const depthByIndex = computeVisibleDepths(list);
  const rows = [];

  for (let i = total - 1; i >= 0; i--) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    const rawContent = msg.message !== undefined ? String(msg.message || "") : (msg.mes !== undefined ? String(msg.mes || "") : "");
    const floorId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? Math.floor(msg.message_id) : i;
    const depth = depthByIndex[i];
    const isHidden = depth < 0;
    const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
    const senderName = String(msg.name || (isUser ? "用户" : "AI")).trim() || (isUser ? "用户" : "AI");
    const volMeta = readVolumeLikeMeta(msg);
    if (volMeta) {
      const blocks = parseMessageMemoryBlocks(rawContent);
      const recapBlk = blocks.filter(function (b) { return b.kind === "recap"; })[0];
      const volTitle = String(volMeta.title || "总结").replace(/[\r\n]+/g, " ").trim();
      const afterTitle = recapBlk
        ? String(recapBlk.inner || "").trim().replace(new RegExp("^【" + volTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "】\\s*"), "")
        : "";
      const parsedKw = parseKeywordsHeader(afterTitle);
      rows.push({
        rowKind: "volume",
        key: "volume:" + floorId,
        messageId: floorId,
        floorNumber: floorId,
        depth: depth,
        isHidden: isHidden,
        sendMode: isHidden ? "hidden" : "recap",
        isFarLayer: false,
        isUser: false,
        senderName: senderName,
        volumeId: String(volMeta.id || ("vol_msg_" + floorId)).trim(),
        volumeTitle: volTitle,
        keywords: parsedKw.keywords,
        preview: extractFloorPreviewText(parsedKw.body || rawContent, 44),
      });
      continue;
    }

    const fingerprint = buildMessageFingerprint(msg, i);
    const summaryBlocks = parseMessageMemoryBlocks(rawContent).filter(function (b) { return b.kind === "summary"; });
    if (summaryBlocks.length > 0) {
      const sendMode = resolveFloorSendMode(depth, isHidden, rules);
      summaryBlocks.forEach(function (blk) {
        const parsedKw = parseKeywordsHeader(blk.inner);
        blk.keywords = parsedKw.keywords;
        blk.body = parsedKw.body;
        rows.push({
          rowKind: "summary",
          key: "summary:" + floorId + ":" + blk.blockIndex,
          messageId: floorId,
          floorNumber: floorId,
          depth: depth,
          isHidden: isHidden,
          sendMode: sendMode,
          isFarLayer: sendMode === "summary_only",
          isUser: isUser,
          senderName: senderName,
          block: blk,
          fingerprint: fingerprint,
        });
      });
    } else {
      const isFarLayer = !isHidden && rules.farEnabled && depth >= rules.farMinDepth;
      rows.push({
        rowKind: "empty",
        key: "empty:" + floorId,
        messageId: floorId,
        floorNumber: floorId,
        depth: depth,
        isHidden: isHidden,
        sendMode: isHidden ? "hidden" : "prose_only",
        isFarLayer: isFarLayer,
        isUser: isUser,
        senderName: senderName,
        preview: extractFloorPreviewText(rawContent, 48),
        fingerprint: fingerprint,
      });
    }
  }
  return rows;
}

function collapseRemovedBlockGap(rawText, start, end) {
  const src = String(rawText || "");
  const before = src.slice(0, start).replace(/[ \t]+$/, "");
  const after = src.slice(end).replace(/^[ \t]+/, "");
  const leftTrimmed = before.replace(/(?:\r?\n[ \t]*)+$/, "");
  const rightTrimmed = after.replace(/^(?:[ \t]*\r?\n)+/, "");
  if (!leftTrimmed) return rightTrimmed;
  if (!rightTrimmed) return leftTrimmed;
  return leftTrimmed + "\n\n" + rightTrimmed;
}

function deleteMemoryBlockInText(rawText, kind, blockIndex) {
  const src = String(rawText || "");
  const targetKind = String(kind || "").toLowerCase();
  const targetIdx = typeof blockIndex === "number" ? blockIndex : 0;
  const blocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === targetKind; });
  const blk = blocks[targetIdx];
  if (!blk) return src;
  return collapseRemovedBlockGap(src, blk.start, blk.end);
}

function toggleNoteItemArchivedInText(rawText, blockIndex, itemIndex) {
  const src = String(rawText || "");
  const noteBlocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === "notes"; });
  const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
  if (!blk || !Array.isArray(blk.items) || !blk.items[itemIndex]) return src;
  const nextItems = blk.items.map(function (it, idx) {
    if (idx === itemIndex) return Object.assign({}, it, { archived: !it.archived });
    return it;
  });
  const nextInner = serializeNotesItems(nextItems);
  return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
}

function updateNoteItemInText(rawText, blockIndex, itemIndex, nextItem) {
  const src = String(rawText || "");
  const noteBlocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === "notes"; });
  const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
  if (!blk || !Array.isArray(blk.items)) return src;
  const normalized = parseNoteItemLine(serializeNoteItemLine(nextItem));
  if (!normalized) return deleteNoteItemInText(src, blockIndex, itemIndex);
  const nextItems = blk.items.slice();
  if (itemIndex < 0 || itemIndex >= nextItems.length) {
    return src;
  }
  nextItems[itemIndex] = normalized;
  const nextInner = serializeNotesItems(nextItems);
  return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
}

function deleteNoteItemInText(rawText, blockIndex, itemIndex) {
  const src = String(rawText || "");
  const noteBlocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === "notes"; });
  const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
  if (!blk || !Array.isArray(blk.items) || !blk.items[itemIndex]) return src;
  const nextItems = blk.items.filter(function (_it, idx) { return idx !== itemIndex; });
  if (!nextItems.length) {
    return collapseRemovedBlockGap(src, blk.start, blk.end);
  }
  const nextInner = serializeNotesItems(nextItems);
  return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
}

function findBlockInsertOffset(rawText, kind) {
  const src = String(rawText || "");
  const masked = maskProtectedRegions(src);
  let stopTags;
  if (kind === "notes") {
    stopTags = /<(?:summary(?!\s+class=["']?yd-)|recap|options)(?=[\s>])|<\/?ToBeContinue\b/gi;
  } else if (kind === "summary") {
    stopTags = /<(?:recap|options)(?=[\s>])|<\/?ToBeContinue\b/gi;
  } else {
    stopTags = /<options(?=[\s>])|<\/?ToBeContinue\b/gi;
  }
  const m = stopTags.exec(masked);
  return m ? m.index : -1;
}

function upsertMemoryBlockInText(rawText, kind, nextInnerText, blockIndex) {
  const src = String(rawText || "");
  const targetKind = String(kind || "").toLowerCase();
  if (targetKind !== "notes" && targetKind !== "summary" && targetKind !== "recap") return src;
  let body = String(nextInnerText || "").trim();
  if (targetKind === "notes" && body) {
    const parsed = parseNotesItems(body);
    if (parsed.length) body = serializeNotesItems(parsed);
  }
  const existing = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === targetKind; });
  if (typeof blockIndex === "number" && blockIndex >= 0 && existing[blockIndex]) {
    if (!body) return deleteMemoryBlockInText(src, targetKind, blockIndex);
    const blk = existing[blockIndex];
    return src.slice(0, blk.start) + "<" + targetKind + ">\n" + body + "\n</" + targetKind + ">" + src.slice(blk.end);
  }
  if (!body) return src;
  if (targetKind === "notes" && existing.length > 0) {
    const firstBlk = existing[0];
    const mergedItems = (firstBlk.items || []).concat(parseNotesItems(body));
    const mergedBody = serializeNotesItems(mergedItems);
    return src.slice(0, firstBlk.start) + "<notes>\n" + mergedBody + "\n</notes>" + src.slice(firstBlk.end);
  }
  const formatted = "<" + targetKind + ">\n" + body + "\n</" + targetKind + ">";
  const insertAt = findBlockInsertOffset(src, targetKind);
  if (insertAt !== -1) {
    const before = src.slice(0, insertAt).replace(/[ \t]+$/, "");
    const after = src.slice(insertAt);
    const leftClean = before.replace(/(?:\r?\n[ \t]*)+$/, "");
    const rightClean = after.replace(/^(?:[ \t]*\r?\n)+/, "");
    return (leftClean ? leftClean + "\n\n" : "") + formatted + "\n\n" + rightClean;
  }
  const tailTrim = src.replace(/\s+$/, "");
  return tailTrim ? (tailTrim + "\n\n" + formatted) : formatted;
}

// Floor-based volume summary engine (standalone <recap> messages with extra markers).

export {
  normalizeKeywordsList, parseKeywordsHeader, formatKeywordsHeader, composeTextWithKeywords,
  maskProtectedRegions, parseNoteItemLine, serializeNoteItemLine,
  parseNotesItems, serializeNotesItems, parseMessageMemoryBlocks,
  maskCodeRegionsForTagScan, stripMaskedTagBlocks, extractFloorPreviewText,
  buildMessageFingerprint, resolveAnchoredMessageId, formatFloorDisplayTag,
  buildFloorPickerEntries, filterFloorPickerEntries, buildMemoryTimeline, buildSummaryFloorTimeline,
  deleteMemoryBlockInText, toggleNoteItemArchivedInText,
  updateNoteItemInText, deleteNoteItemInText, upsertMemoryBlockInText,
};
