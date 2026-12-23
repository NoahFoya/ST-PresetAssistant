import { MAX_NOTES_HISTORY, NOTES_MODULE_ID, NOTES_STORE_SCHEMA_VERSION } from "../constants.js";
import { getPromptId, resolveActiveCoreTask } from "../prompts_tasks.js";
import { maskProtectedRegions } from "./blocks.js";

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

function setManualNotesLockedBatch(rawStore, noteIds, lockedFlag) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(noteIds) ? noteIds : []).forEach(function (id) {
    const clean = String(id || "").trim();
    if (clean) targetSet[clean] = true;
  });
  const nextLocked = Boolean(lockedFlag);
  let count = 0;
  ["pending", "direction"].forEach(function (lk) {
    store.active[lk].forEach(function (it) {
      if (!targetSet[it.id]) return;
      if (it.locked !== nextLocked) {
        it.locked = nextLocked;
        count += 1;
      }
    });
  });
  return { store: store, ok: count > 0, count: count };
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

function archiveManualNotesBatch(rawStore, noteIds, rawReason, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(noteIds) ? noteIds : []).forEach(function (id) {
    const clean = String(id || "").trim();
    if (clean) targetSet[clean] = true;
  });
  const reason = normalizeNoteSingleLineText(rawReason) || "手动归档";
  const ts = typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now();
  const beforeActive = cloneNotesActive(store.active);
  const ops = [];
  ["pending", "direction"].forEach(function (lk) {
    store.active[lk] = store.active[lk].filter(function (it) {
      if (!targetSet[it.id]) return true;
      store.archived.unshift({
        id: it.id,
        list: lk,
        text: it.text,
        reason: reason,
        archivedAt: ts,
      });
      ops.push({ op: "archive", list: lk, id: it.id, before: it.text, reason: reason });
      return false;
    });
  });
  if (!ops.length) return { store: store, ok: false, error: "未选中可归档条目", count: 0 };
  pushNotesHistoryEntry(store, beforeActive, ops, "manual", ts);
  return { store: store, ok: true, count: ops.length };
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

function restoreArchivedNotesBatch(rawStore, noteIds, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(noteIds) ? noteIds : []).forEach(function (id) {
    const clean = String(id || "").trim();
    if (clean) targetSet[clean] = true;
  });
  const ts = typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now();
  const beforeActive = cloneNotesActive(store.active);
  const ops = [];
  let removed = 0;
  store.archived = store.archived.filter(function (arch) {
    if (!targetSet[arch.id]) return true;
    removed += 1;
    const lk = arch.list === "direction" ? "direction" : "pending";
    const dk = normalizeNoteDedupKey(arch.text);
    if (!store.active[lk].some(function (it) { return normalizeNoteDedupKey(it.text) === dk; })) {
      const newId = findActiveNoteRefById(store.active, arch.id) ? nextNoteId(store, lk) : arch.id;
      store.active[lk].push({ id: newId, text: arch.text, locked: false });
      ops.push({ op: "add", list: lk, id: newId, after: arch.text });
    }
    return false;
  });
  if (!removed) return { store: store, ok: false, error: "未选中可恢复条目", count: 0 };
  if (ops.length > 0) {
    pushNotesHistoryEntry(store, beforeActive, ops, "restore", ts);
  }
  return { store: store, ok: true, count: removed, addedCount: ops.length };
}

function deleteArchivedNote(rawStore, noteId) {
  const store = normalizeNotesStore(rawStore);
  store.archived = store.archived.filter(function (it) { return it.id !== String(noteId || ""); });
  return store;
}

function deleteArchivedNotesBatch(rawStore, noteIds) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(noteIds) ? noteIds : []).forEach(function (id) {
    const clean = String(id || "").trim();
    if (clean) targetSet[clean] = true;
  });
  const prevLen = store.archived.length;
  store.archived = store.archived.filter(function (it) { return !targetSet[it.id]; });
  return { store: store, count: prevLen - store.archived.length };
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

export {
  cloneNotesActive, createEmptyNotesStore, normalizeNoteDedupKey,
  normalizeNoteSingleLineText, normalizeNotesStore, isNotesModuleEnabled,
  renderNotesModuleBlock, parseUpdateNotesOps, applyUpdateNotesToStore,
  addManualNote, updateManualNote, toggleManualNoteLocked, setManualNotesLockedBatch,
  archiveManualNote, archiveManualNotesBatch, restoreArchivedNote, restoreArchivedNotesBatch,
  deleteArchivedNote, deleteArchivedNotesBatch, clearArchivedNotes, restoreNotesToBeforeHistory,
};
