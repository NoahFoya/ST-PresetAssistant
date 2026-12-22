// Pure memory block protection, session-level creative notes engine, summary/recap parsing, floor picker helpers, timeline, and edits.
function cloneNotesActive(active) {
  const src = active && typeof active === "object" ? active : {};
  function cloneList(arr) {
    return (Array.isArray(arr) ? arr : [])
      .filter(function (it) { return it && typeof it === "object" && String(it.text || "").trim(); })
      .map(function (it) {
        return {
          id: String(it.id || "").trim(),
          text: String(it.text || "").trim(),
          locked: Boolean(it.locked),
        };
      });
  }
  return {
    pending: cloneList(src.pending),
    direction: cloneList(src.direction),
  };
}

function createEmptyNotesStore() {
  return {
    schemaVersion: NOTES_STORE_SCHEMA_VERSION,
    active: { pending: [], direction: [] },
    archived: [],
    history: [],
    nextSeq: 1,
    nextItemSeq: 1,
  };
}

function normalizeNoteDedupKey(rawText) {
  return String(rawText || "").replace(/\s+/g, " ").trim();
}

function normalizeNoteSingleLineText(rawText) {
  return String(rawText || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function nextNoteId(store, listKey) {
  const prefix = listKey === "direction" ? "d_" : "p_";
  const seq = (typeof store.nextItemSeq === "number" && isFinite(store.nextItemSeq) && store.nextItemSeq >= 1)
    ? Math.floor(store.nextItemSeq)
    : 1;
  store.nextItemSeq = seq + 1;
  return prefix + seq;
}

function normalizeNotesStore(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const activeSrc = src.active && typeof src.active === "object" && !Array.isArray(src.active) ? src.active : {};
  let maxItemSeq = (typeof src.nextItemSeq === "number" && isFinite(src.nextItemSeq) && src.nextItemSeq >= 1)
    ? Math.floor(src.nextItemSeq)
    : 1;
  const seenIds = {};

  function trackId(rawId, prefix) {
    const clean = String(rawId || "").trim();
    if (clean) {
      const m = clean.match(/_(\d+)$/);
      if (m) {
        const n = Number(m[1]);
        if (isFinite(n) && n >= maxItemSeq) maxItemSeq = n + 1;
      }
      if (!seenIds[clean]) {
        seenIds[clean] = true;
        return clean;
      }
    }
    const gen = prefix + maxItemSeq;
    maxItemSeq += 1;
    seenIds[gen] = true;
    return gen;
  }

  function normActiveList(arr, listKey) {
    const prefix = listKey === "direction" ? "d_" : "p_";
    const seenTexts = {};
    const out = [];
    (Array.isArray(arr) ? arr : []).forEach(function (it) {
      if (!it || typeof it !== "object") return;
      const text = normalizeNoteSingleLineText(it.text);
      if (!text) return;
      const dk = normalizeNoteDedupKey(text);
      if (seenTexts[dk]) return;
      seenTexts[dk] = true;
      out.push({
        id: trackId(it.id, prefix),
        text: text,
        locked: Boolean(it.locked),
      });
    });
    return out;
  }

  const pending = normActiveList(activeSrc.pending, "pending");
  const direction = normActiveList(activeSrc.direction, "direction");
  const archived = (Array.isArray(src.archived) ? src.archived : [])
    .filter(function (it) { return it && typeof it === "object" && normalizeNoteSingleLineText(it.text); })
    .map(function (it) {
      const listKey = it.list === "direction" ? "direction" : "pending";
      const prefix = listKey === "direction" ? "d_" : "p_";
      const cleanId = String(it.id || "").trim();
      if (cleanId) {
        const m = cleanId.match(/_(\d+)$/);
        if (m) {
          const n = Number(m[1]);
          if (isFinite(n) && n >= maxItemSeq) maxItemSeq = n + 1;
        }
      }
      return {
        id: cleanId || (prefix + (maxItemSeq++)),
        list: listKey,
        text: normalizeNoteSingleLineText(it.text),
        reason: normalizeNoteSingleLineText(it.reason),
        archivedAt: typeof it.archivedAt === "number" && isFinite(it.archivedAt) ? it.archivedAt : 0,
      };
    });

  let maxSeq = (typeof src.nextSeq === "number" && isFinite(src.nextSeq) && src.nextSeq >= 1)
    ? Math.floor(src.nextSeq)
    : 1;
  const rawHistory = Array.isArray(src.history) ? src.history : [];
  const normHistory = rawHistory
    .filter(function (h) { return h && typeof h === "object" && h.beforeActive && typeof h.beforeActive === "object"; })
    .map(function (h) {
      const seq = (typeof h.seq === "number" && isFinite(h.seq) && h.seq >= 1) ? Math.floor(h.seq) : (maxSeq++);
      if (seq >= maxSeq) maxSeq = seq + 1;
      const source = (h.source === "manual" || h.source === "restore") ? h.source : "ai";
      return {
        seq: seq,
        at: typeof h.at === "number" && isFinite(h.at) ? h.at : 0,
        source: source,
        beforeActive: cloneNotesActive(h.beforeActive),
        ops: Array.isArray(h.ops) ? h.ops.map(function (op) { return Object.assign({}, op); }) : [],
      };
    });
  const trimmedHistory = normHistory.length > MAX_NOTES_HISTORY
    ? normHistory.slice(normHistory.length - MAX_NOTES_HISTORY)
    : normHistory;

  return {
    schemaVersion: NOTES_STORE_SCHEMA_VERSION,
    active: { pending: pending, direction: direction },
    archived: archived,
    history: trimmedHistory,
    nextSeq: maxSeq,
    nextItemSeq: maxItemSeq,
  };
}

function isNotesModuleEnabled(prompts) {
  const list = Array.isArray(prompts) ? prompts : [];
  let toggleOn = false;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p && getPromptId(p) === NOTES_MODULE_ID) {
      toggleOn = Boolean(p.enabled);
      break;
    }
  }
  if (!toggleOn) return false;
  const activeTask = resolveActiveCoreTask(list);
  return Boolean(!activeTask || !activeTask.spec || activeTask.spec.enableRenders);
}

function renderNotesModuleBlock(active) {
  const clean = cloneNotesActive(active);
  const sentSnapshot = [];
  let cursor = 0;
  const sections = [];

  if (clean.pending.length > 0) {
    const pLines = ["### 待承接事项"];
    clean.pending.forEach(function (it) {
      pLines.push("[" + cursor + "] " + it.text);
      sentSnapshot.push({ index: cursor, list: "pending", id: it.id, text: it.text });
      cursor += 1;
    });
    sections.push(pLines.join("\n"));
  }
  if (clean.direction.length > 0) {
    const dLines = ["### 创作方向"];
    clean.direction.forEach(function (it) {
      dLines.push("[" + cursor + "] " + it.text);
      sentSnapshot.push({ index: cursor, list: "direction", id: it.id, text: it.text });
      cursor += 1;
    });
    sections.push(dLines.join("\n"));
  }

  const hasItems = sentSnapshot.length > 0;
  if (!hasItems) {
    const emptyText = [
      "## 创作便笺",
      "当前暂无历史笔记。请在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>`，记录本轮新出现的待承接事项或创作方向：",
      "- `待承接事项`：已出现、尚未收束的伏笔、线索、约定与暗线。",
      "- `创作方向`：供后续参考的走向、节奏重点与提醒。",
      "<update_notes>",
      "- [新增|待承接事项] 新出现的未收束事项",
      "- [新增|创作方向] 新的参考方向或提醒",
      "</update_notes>",
    ].join("\n");
    return { text: emptyText, sentSnapshot: sentSnapshot };
  }

  const fullText = [
    "## 创作便笺",
    "以下是此前记录的历史笔记，写作时按需参考沿用。若与最新要求或已发生事实有出入，以后者为准。",
    "",
    "<notes>",
    sections.join("\n\n"),
    "</notes>",
    "",
    "### 笔记更新规则",
    "- `待承接事项`：已出现、尚未收束的伏笔、线索、约定与暗线；若含尚未公开的实情，可在句末括注供写作核对，角色仍按各自见闻知情。",
    "- `创作方向`：供后续参考的走向、节奏重点与提醒。",
    "- 请在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>`，对照本轮推进与最新要求，新增未收束的新事项或新方向，修改已有进展的旧条目，归档已兑现、失效或被取代的条目：",
    "  - 每行一条；下标照抄上方 `<notes>` 中的整数。",
    "  - `修改` 写出更新后的完整单行内容；`归档` 写明该条已兑现、失效或被取代的具体依据。",
    "<update_notes>",
    "- [新增|待承接事项] 新出现的未收束事项",
    "- [新增|创作方向] 新的参考方向或提醒",
    "- [修改|0] 修改后的完整单行内容",
    "- [归档|1] 该条已兑现、失效或被取代的具体依据",
    "</update_notes>",
  ].join("\n");
  return { text: fullText, sentSnapshot: sentSnapshot };
}

function parseUpdateNotesOps(rawMessage) {
  const src = String(rawMessage || "");
  if (!/<update_notes(?=[\s>])/i.test(src)) {
    return { hasBlock: false, rawBlock: "", ops: [], skipped: 0 };
  }
  const masked = maskProtectedRegions(src);
  const re = /<update_notes(?![^>]*\bclass=["']?yd-)(?=[\s>])[^>]*>([\s\S]*?)<\/update_notes\b[^>]*>/gi;
  const rawBodies = [];
  const ops = [];
  let skipped = 0;
  let m;
  while ((m = re.exec(masked)) !== null) {
    const closeBracket = m[0].indexOf(">");
    const lastOpen = m[0].lastIndexOf("<");
    if (closeBracket === -1 || lastOpen <= closeBracket) continue;
    const inner = src.slice(m.index + closeBracket + 1, m.index + lastOpen);
    rawBodies.push(inner.trim());
    inner.split(/\r?\n/).forEach(function (rawLine) {
      const line = String(rawLine || "").trim();
      if (!line) return;
      const hm = line.match(/^(?:[-*•·]\s*)?\[([^\]]+)\]\s*(.*)$/);
      if (!hm) { skipped += 1; return; }
      const parts = String(hm[1] || "").split(/[|｜]/).map(function (s) { return s.trim(); });
      const action = parts[0] || "";
      const bodyText = normalizeNoteSingleLineText(hm[2]);
      if (action === "新增" && parts.length === 2) {
        const listName = parts[1];
        const listKey = listName === "待承接事项" ? "pending" : (listName === "创作方向" ? "direction" : "");
        if (!listKey || !bodyText) { skipped += 1; return; }
        ops.push({ op: "add", list: listKey, text: bodyText });
        return;
      }
      if (action === "修改" && parts.length === 2 && /^\d+$/.test(parts[1])) {
        if (!bodyText) { skipped += 1; return; }
        ops.push({ op: "modify", index: Number(parts[1]), text: bodyText });
        return;
      }
      if (action === "归档" && parts.length === 2 && /^\d+$/.test(parts[1])) {
        if (!bodyText) { skipped += 1; return; }
        ops.push({ op: "archive", index: Number(parts[1]), reason: bodyText });
        return;
      }
      skipped += 1;
    });
  }
  if (!rawBodies.length) {
    return { hasBlock: false, rawBlock: "", ops: [], skipped: 0 };
  }
  return { hasBlock: true, rawBlock: rawBodies.join("\n"), ops: ops, skipped: skipped };
}

function pushNotesHistoryEntry(store, beforeActive, ops, source, nowMs) {
  if (!Array.isArray(ops) || !ops.length) return;
  const seq = store.nextSeq;
  store.nextSeq = seq + 1;
  store.history.push({
    seq: seq,
    at: typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now(),
    source: (source === "manual" || source === "restore") ? source : "ai",
    beforeActive: cloneNotesActive(beforeActive),
    ops: ops,
  });
  if (store.history.length > MAX_NOTES_HISTORY) {
    store.history = store.history.slice(store.history.length - MAX_NOTES_HISTORY);
  }
}

function findActiveNoteRefById(active, targetId, hintList) {
  const lists = hintList ? [hintList] : ["pending", "direction"];
  for (let li = 0; li < lists.length; li++) {
    const lk = lists[li];
    const arr = active[lk];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].id === targetId) return { list: lk, idx: i, item: arr[i] };
    }
  }
  return null;
}

function applyUpdateNotesToStore(rawStore, sentSnapshot, ops, opts) {
  const store = normalizeNotesStore(rawStore);
  const options = opts && typeof opts === "object" ? opts : {};
  const nowMs = typeof options.now === "number" && isFinite(options.now) ? options.now : Date.now();
  const source = options.source || "ai";
  const snapByIndex = {};
  (Array.isArray(sentSnapshot) ? sentSnapshot : []).forEach(function (entry) {
    if (entry && typeof entry.index === "number" && isFinite(entry.index)) {
      snapByIndex[Math.floor(entry.index)] = entry;
    }
  });
  const beforeActive = cloneNotesActive(store.active);
  const safeOps = Array.isArray(ops) ? ops : [];
  const appliedOps = [];
  let blockedCount = 0;

  // 1) Modifications resolved strictly against sentSnapshot -> item id
  safeOps.forEach(function (op) {
    if (!op || op.op !== "modify") return;
    const snap = snapByIndex[op.index];
    if (!snap) return;
    const ref = findActiveNoteRefById(store.active, snap.id, snap.list);
    if (!ref) return;
    const nextText = normalizeNoteSingleLineText(op.text);
    if (!nextText || nextText === ref.item.text) return;
    if (ref.item.locked) {
      blockedCount += 1;
      appliedOps.push({ op: "blocked", list: ref.list, attemptedOp: "modify", text: ref.item.text, after: nextText });
      return;
    }
    const prevText = ref.item.text;
    ref.item.text = nextText;
    appliedOps.push({ op: "modify", list: ref.list, id: ref.item.id, before: prevText, after: nextText });
  });

  // 2) Archives collected against sentSnapshot (non-empty reason), removed once by id
  const toArchiveById = {};
  safeOps.forEach(function (op) {
    if (!op || op.op !== "archive") return;
    const reason = normalizeNoteSingleLineText(op.reason);
    if (!reason) return;
    const snap = snapByIndex[op.index];
    if (!snap || toArchiveById[snap.id]) return;
    const ref = findActiveNoteRefById(store.active, snap.id, snap.list);
    if (!ref) return;
    if (ref.item.locked) {
      blockedCount += 1;
      appliedOps.push({ op: "blocked", list: ref.list, attemptedOp: "archive", text: ref.item.text, reason: reason });
      toArchiveById[snap.id] = { blocked: true };
      return;
    }
    toArchiveById[snap.id] = { blocked: false, list: ref.list, id: ref.item.id, text: ref.item.text, reason: reason };
  });

  ["pending", "direction"].forEach(function (lk) {
    store.active[lk] = store.active[lk].filter(function (it) {
      const rec = toArchiveById[it.id];
      if (!rec || rec.blocked) return true;
      store.archived.unshift({
        id: it.id,
        list: lk,
        text: it.text,
        reason: rec.reason,
        archivedAt: nowMs,
      });
      appliedOps.push({ op: "archive", list: lk, id: it.id, before: it.text, reason: rec.reason });
      return false;
    });
  });

  // 3) Additions with exact normalized deduplication inside target list
  safeOps.forEach(function (op) {
    if (!op || op.op !== "add") return;
    const lk = op.list === "direction" ? "direction" : (op.list === "pending" ? "pending" : "");
    if (!lk) return;
    const nextText = normalizeNoteSingleLineText(op.text);
    if (!nextText) return;
    const dk = normalizeNoteDedupKey(nextText);
    const dup = store.active[lk].some(function (it) {
      return normalizeNoteDedupKey(it.text) === dk;
    });
    if (dup) return;
    const newId = nextNoteId(store, lk);
    store.active[lk].push({ id: newId, text: nextText, locked: false });
    appliedOps.push({ op: "add", list: lk, id: newId, after: nextText });
  });

  const changed = appliedOps.some(function (a) { return a.op !== "blocked"; });
  if (appliedOps.length > 0) {
    pushNotesHistoryEntry(store, beforeActive, appliedOps, source, nowMs);
  }
  return { store: store, changed: changed, ops: appliedOps, blockedCount: blockedCount };
}

function addManualNote(rawStore, listKey, rawText, locked, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const lk = listKey === "direction" ? "direction" : "pending";
  const text = normalizeNoteSingleLineText(rawText);
  if (!text) return { store: store, ok: false, error: "请输入条目内容" };
  const dk = normalizeNoteDedupKey(text);
  if (store.active[lk].some(function (it) { return normalizeNoteDedupKey(it.text) === dk; })) {
    return { store: store, ok: false, error: "该栏目已存在相同条目" };
  }
  const beforeActive = cloneNotesActive(store.active);
  const newId = nextNoteId(store, lk);
  store.active[lk].push({ id: newId, text: text, locked: Boolean(locked) });
  pushNotesHistoryEntry(store, beforeActive, [{ op: "add", list: lk, id: newId, after: text }], "manual", nowMs);
  return { store: store, ok: true, id: newId };
}

function updateManualNote(rawStore, noteId, nextListKey, rawText, nextLocked, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const ref = findActiveNoteRefById(store.active, String(noteId || ""));
  if (!ref) return { store: store, ok: false, error: "未找到该条目" };
  const text = normalizeNoteSingleLineText(rawText);
  if (!text) return { store: store, ok: false, error: "条目内容不能为空" };
  const targetList = (nextListKey === "direction" || nextListKey === "pending") ? nextListKey : ref.list;
  const dk = normalizeNoteDedupKey(text);
  const dup = store.active[targetList].some(function (it) {
    return it.id !== ref.item.id && normalizeNoteDedupKey(it.text) === dk;
  });
  if (dup) return { store: store, ok: false, error: "目标栏目已存在相同条目" };
  const lockedVal = typeof nextLocked === "boolean" ? nextLocked : ref.item.locked;
  if (targetList === ref.list && text === ref.item.text && lockedVal === ref.item.locked) {
    return { store: store, ok: true, unchanged: true };
  }
  const textOrListChanged = targetList !== ref.list || text !== ref.item.text;
  const beforeActive = cloneNotesActive(store.active);
  const prevText = ref.item.text;
  const prevList = ref.list;
  if (targetList !== ref.list) {
    store.active[ref.list].splice(ref.idx, 1);
    store.active[targetList].push({ id: ref.item.id, text: text, locked: lockedVal });
  } else {
    ref.item.text = text;
    ref.item.locked = lockedVal;
  }
  if (textOrListChanged) {
    pushNotesHistoryEntry(
      store,
      beforeActive,
      [{ op: "modify", list: targetList, fromList: prevList, id: ref.item.id, before: prevText, after: text }],
      "manual",
      nowMs
    );
  }
  return { store: store, ok: true };
}

function toggleManualNoteLocked(rawStore, noteId) {
  const store = normalizeNotesStore(rawStore);
  const ref = findActiveNoteRefById(store.active, String(noteId || ""));
  if (!ref) return { store: store, ok: false };
  ref.item.locked = !ref.item.locked;
  return { store: store, ok: true, locked: ref.item.locked };
}

function archiveManualNote(rawStore, noteId, rawReason, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const ref = findActiveNoteRefById(store.active, String(noteId || ""));
  if (!ref) return { store: store, ok: false, error: "未找到该条目" };
  const reason = normalizeNoteSingleLineText(rawReason) || "手动归档";
  const beforeActive = cloneNotesActive(store.active);
  store.active[ref.list].splice(ref.idx, 1);
  store.archived.unshift({
    id: ref.item.id,
    list: ref.list,
    text: ref.item.text,
    reason: reason,
    archivedAt: typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now(),
  });
  pushNotesHistoryEntry(store, beforeActive, [{ op: "archive", list: ref.list, id: ref.item.id, before: ref.item.text, reason: reason }], "manual", nowMs);
  return { store: store, ok: true };
}

function restoreArchivedNote(rawStore, noteId, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const idx = store.archived.findIndex(function (it) { return it.id === String(noteId || ""); });
  if (idx === -1) return { store: store, ok: false, error: "未找到该归档条目" };
  const arch = store.archived[idx];
  const lk = arch.list === "direction" ? "direction" : "pending";
  const dk = normalizeNoteDedupKey(arch.text);
  const beforeActive = cloneNotesActive(store.active);
  store.archived.splice(idx, 1);
  if (!store.active[lk].some(function (it) { return normalizeNoteDedupKey(it.text) === dk; })) {
    const newId = findActiveNoteRefById(store.active, arch.id) ? nextNoteId(store, lk) : arch.id;
    store.active[lk].push({ id: newId, text: arch.text, locked: false });
    pushNotesHistoryEntry(store, beforeActive, [{ op: "add", list: lk, id: newId, after: arch.text }], "restore", nowMs);
  }
  return { store: store, ok: true };
}

function deleteArchivedNote(rawStore, noteId) {
  const store = normalizeNotesStore(rawStore);
  store.archived = store.archived.filter(function (it) { return it.id !== String(noteId || ""); });
  return store;
}

function clearArchivedNotes(rawStore) {
  const store = normalizeNotesStore(rawStore);
  store.archived = [];
  return store;
}

function restoreNotesToBeforeHistory(rawStore, targetSeq, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const hit = store.history.find(function (h) { return h.seq === targetSeq; });
  if (!hit) return { store: store, ok: false, error: "未找到对应的变更记录" };
  const beforeActive = cloneNotesActive(store.active);
  store.active = cloneNotesActive(hit.beforeActive);
  pushNotesHistoryEntry(
    store,
    beforeActive,
    [{ op: "restore", list: "all", targetSeq: targetSeq, after: "恢复至变更 #" + targetSeq + " 之前的状态" }],
    "restore",
    nowMs
  );
  return { store: store, ok: true };
}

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

function buildFloorPickerEntries(messages) {
  const list = Array.isArray(messages) ? messages : [];
  const total = list.length;
  const entries = [];
  for (let i = total - 1; i >= 0; i--) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    const rawContent = msg.message !== undefined ? msg.message : (msg.mes !== undefined ? msg.mes : "");
    const messageId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
    const depth = total - 1 - i;
    const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
    const roleLabel = isUser ? "用户" : "AI";
    const label = "#" + messageId + " (" + roleLabel + " · D" + depth + (depth === 0 ? " 最新" : "") + ")";
    const preview = extractFloorPreviewText(rawContent, 28);
    const searchBody = extractFloorPreviewText(rawContent, 200);
    const searchText = [
      "#" + messageId,
      String(messageId),
      "d" + depth,
      isUser ? "用户" : "ai",
      depth === 0 ? "最新" : "",
      searchBody,
    ].filter(Boolean).join(" ").toLowerCase();
    entries.push({
      messageId: messageId,
      depth: depth,
      isUser: isUser,
      label: label,
      preview: preview,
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

function buildMemoryTimeline(messages, summaryDepth) {
  const list = Array.isArray(messages) ? messages : [];
  const total = list.length;
  const split = (typeof summaryDepth === "number" && isFinite(summaryDepth))
    ? Math.max(0, Math.floor(summaryDepth))
    : DEFAULT_MEMORY_DEPTH;
  const floors = [];
  for (let i = total - 1; i >= 0; i--) {
    const msg = list[i];
    if (!msg || typeof msg !== "object") continue;
    const rawContent = msg.message !== undefined ? msg.message : (msg.mes !== undefined ? msg.mes : "");
    const blocks = parseMessageMemoryBlocks(rawContent);
    if (!blocks.length) continue;
    const floorId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
    const depth = total - 1 - i;
    floors.push({
      messageId: floorId,
      floorNumber: floorId,
      depth: depth,
      isFarLayer: split > 0 ? depth >= split : false,
      isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
      senderName: String(msg.name || (msg.is_user ? "User" : "AI") || "AI"),
      rawMessage: String(rawContent || ""),
      blocks: blocks,
    });
  }
  return floors;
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

function formatVolumeRecapMessage(title, bodyText) {
  const cleanTitle = String(title || "").replace(/[\r\n]+/g, " ").trim();
  const unwrapped = extractRecapInnerText(bodyText);
  const cleanBody = stripVolumeTitleHeader(unwrapped, cleanTitle);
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
      const bodyText = stripVolumeTitleHeader(inner, title);
      volumes.push({
        id: volId,
        title: title,
        messageId: messageId,
        isHidden: hidden,
        rawMessage: rawMessage,
        text: bodyText,
        coveredMessageIds: [],
        coveredCount: 0,
        hiddenCoveredCount: 0,
      });
      if (!hidden && bodyText) {
        allRecapTexts.push({ id: volId, title: title, text: bodyText, messageId: messageId });
      }
      continue;
    }

    const coverId = getMessageVolumeCoverId(msg);
    if (coverId) {
      if (!coveredMap[coverId]) coveredMap[coverId] = [];
      coveredMap[coverId].push({ messageId: messageId, isHidden: hidden });
    }

    if (!hidden) {
      const recapBlocks = parseMessageMemoryBlocks(rawMessage).filter(function (b) { return b.kind === "recap"; });
      if (recapBlocks.length > 0) {
        const joined = recapBlocks.map(function (b) { return String(b.inner || "").trim(); }).filter(Boolean).join("\n\n");
        if (joined) {
          allRecapTexts.push({ id: "", title: "", text: joined, messageId: messageId });
        }
      }
      if (!coverId) {
        unrolledFloors.push({
          messageId: messageId,
          isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
          name: String(msg.name || "").trim(),
          rawMessage: rawMessage,
        });
      }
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
      startFloor: 0,
      endFloor: -1,
      title: title,
      unrolledCount: scan.unrolledFloors.length,
      eligibleCount: 0,
      reason: "当前未总结且超出分层缓冲的楼层不足，仍可手动填写起止楼层。",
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

function buildVolumeSummaryPrompt(sourceMessages, options) {
  const list = Array.isArray(sourceMessages) ? sourceMessages.filter(function (m) {
    return m && typeof m === "object" && String(m.text || "").trim().length > 0;
  }) : [];
  if (!list.length) {
    throw new Error("所选范围内没有可用于总结的对话正文");
  }
  const opts = options && typeof options === "object" ? options : {};
  const historyList = [];
  if (Array.isArray(opts.historyVolumes)) {
    opts.historyVolumes.forEach(function (hv) {
      if (!hv || typeof hv !== "object") return;
      const t = String(hv.text || "").trim();
      if (!t) return;
      historyList.push({
        title: String(hv.title || "").replace(/[\r\n]+/g, " ").trim(),
        text: t,
      });
    });
  } else if (String(opts.prevVolumeText || "").trim()) {
    historyList.push({
      title: String(opts.prevVolumeTitle || "").replace(/[\r\n]+/g, " ").trim(),
      text: String(opts.prevVolumeText || "").trim(),
    });
  }

  const instruction = [
    "请依据下方提供的本卷剧情原文，整理一份连贯自然的前情概要。",
    "- 按事件发展的先后脉络写清这一段实际发生了什么、关键转折、重要对话对局势的影响、人物态度与认知的变化，以及本段结束时尚未了结的事项。",
    "- 若上方附有历史前情纲要，仅用于衔接人物称谓、过往背景与因果脉络，不要重写或照抄已总结过的内容。",
    "- 区分已落地的行动结果与口头说辞、猜测、谎言或未遂动作，只记录原文确有依据的内容。",
    "- 不强制固定分栏或字数，不列实时状态表，不添加评论、标题前缀、XML 标签或额外解释，直接输出概要正文。",
  ].join("\n");

  const userParts = [];
  if (historyList.length > 0) {
    const histBody = historyList.map(function (hv, idx) {
      const head = hv.title ? ("【" + hv.title + "】") : ("【历史前情 " + (idx + 1) + "】");
      return head + "\n" + hv.text;
    }).join("\n\n");
    userParts.push("【历史前情纲要（只读衔接参考，不要重写或照抄）】\n" + histBody);
  }
  const transcript = list.map(function (m) {
    return "[" + (m.roleLabel || (m.isUser ? "用户" : "故事叙述")) + "]\n" + m.text;
  }).join("\n\n");
  userParts.push("【本卷待整理原文】\n" + transcript);

  const userContent = userParts.join("\n\n");
  return {
    ordered_prompts: [
      { role: "system", content: instruction },
    ],
    user_input: userContent,
    should_stream: false,
  };
}
