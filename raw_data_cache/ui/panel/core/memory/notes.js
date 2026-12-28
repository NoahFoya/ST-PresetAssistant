import { MAX_NOTES_HISTORY, NOTES_MODULE_ID, NOTES_STORE_SCHEMA_VERSION } from "../constants.js";
import { getPromptId, resolveActiveCoreTask } from "../prompts_tasks.js";
import { formatKeywordsHeader, maskProtectedRegions, normalizeKeywordsList, parseKeywordsHeader } from "./blocks.js";

// Session-level numbered notes (#1, #2, ...): free-form multiline text with optional keywords and user-only archive state.

function normalizeNoteText(rawText) {
  return String(rawText || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map(function (line) { return line.replace(/[ \t]+$/g, ""); })
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

function cloneNoteFloors(floors) {
  return (Array.isArray(floors) ? floors : [])
    .filter(function (f) { return f && typeof f === "object" && normalizeNoteText(f.text); })
    .map(function (f) {
      return {
        id: Math.max(1, Math.floor(Number(f.id) || 1)),
        text: normalizeNoteText(f.text),
        keywords: normalizeKeywordsList(f.keywords),
        locked: Boolean(f.locked),
        archived: Boolean(f.archived),
        archivedAt: (typeof f.archivedAt === "number" && isFinite(f.archivedAt)) ? f.archivedAt : 0,
        archivedBy: f.archivedBy === "ai" ? "ai" : (f.archivedBy === "manual" ? "manual" : ""),
      };
    });
}

function createEmptyNotesStore() {
  return {
    schemaVersion: NOTES_STORE_SCHEMA_VERSION,
    floors: [],
    history: [],
    nextSeq: 1,
    nextFloorId: 1,
  };
}

function normalizeNotesStore(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return createEmptyNotesStore();
  }
  if (raw.schemaVersion !== NOTES_STORE_SCHEMA_VERSION) {
    return createEmptyNotesStore();
  }
  let maxFloorId = (typeof raw.nextFloorId === "number" && isFinite(raw.nextFloorId) && raw.nextFloorId >= 1)
    ? Math.floor(raw.nextFloorId)
    : 1;
  const seenIds = {};
  const floors = [];
  (Array.isArray(raw.floors) ? raw.floors : []).forEach(function (it) {
    if (!it || typeof it !== "object") return;
    const text = normalizeNoteText(it.text);
    if (!text) return;
    let fid = (typeof it.id === "number" && isFinite(it.id) && it.id >= 1) ? Math.floor(it.id) : 0;
    if (!fid || seenIds[fid]) {
      fid = maxFloorId++;
    }
    if (fid >= maxFloorId) maxFloorId = fid + 1;
    seenIds[fid] = true;
    const isArchived = Boolean(it.archived);
    floors.push({
      id: fid,
      text: text,
      keywords: normalizeKeywordsList(it.keywords),
      locked: Boolean(it.locked),
      archived: isArchived,
      archivedAt: isArchived && typeof it.archivedAt === "number" && isFinite(it.archivedAt) ? it.archivedAt : 0,
      archivedBy: isArchived ? (it.archivedBy === "ai" ? "ai" : "manual") : "",
    });
  });
  floors.sort(function (a, b) { return a.id - b.id; });

  let maxSeq = (typeof raw.nextSeq === "number" && isFinite(raw.nextSeq) && raw.nextSeq >= 1)
    ? Math.floor(raw.nextSeq)
    : 1;
  const normHistory = (Array.isArray(raw.history) ? raw.history : [])
    .filter(function (h) { return h && typeof h === "object" && Array.isArray(h.beforeFloors); })
    .map(function (h) {
      const seq = (typeof h.seq === "number" && isFinite(h.seq) && h.seq >= 1) ? Math.floor(h.seq) : (maxSeq++);
      if (seq >= maxSeq) maxSeq = seq + 1;
      const source = (h.source === "manual" || h.source === "restore") ? h.source : "ai";
      return {
        seq: seq,
        at: typeof h.at === "number" && isFinite(h.at) ? h.at : 0,
        source: source,
        beforeFloors: cloneNoteFloors(h.beforeFloors),
        ops: Array.isArray(h.ops) ? h.ops.map(function (op) { return Object.assign({}, op); }) : [],
      };
    });
  const trimmedHistory = normHistory.length > MAX_NOTES_HISTORY
    ? normHistory.slice(normHistory.length - MAX_NOTES_HISTORY)
    : normHistory;

  return {
    schemaVersion: NOTES_STORE_SCHEMA_VERSION,
    floors: floors,
    history: trimmedHistory,
    nextSeq: maxSeq,
    nextFloorId: maxFloorId,
  };
}

function getActiveNoteFloors(storeOrFloors) {
  const arr = Array.isArray(storeOrFloors)
    ? storeOrFloors
    : ((storeOrFloors && Array.isArray(storeOrFloors.floors)) ? storeOrFloors.floors : []);
  return arr
    .filter(function (f) { return f && !f.archived && normalizeNoteText(f.text); })
    .slice()
    .sort(function (a, b) { return a.id - b.id; });
}

function getArchivedNoteFloors(storeOrFloors) {
  const arr = Array.isArray(storeOrFloors)
    ? storeOrFloors
    : ((storeOrFloors && Array.isArray(storeOrFloors.floors)) ? storeOrFloors.floors : []);
  return arr
    .filter(function (f) { return f && f.archived && normalizeNoteText(f.text); })
    .slice()
    .sort(function (a, b) {
      if ((b.archivedAt || 0) !== (a.archivedAt || 0)) return (b.archivedAt || 0) - (a.archivedAt || 0);
      return b.id - a.id;
    });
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

function renderNotesModuleBlock(storeOrFloors) {
  const activeFloors = getActiveNoteFloors(storeOrFloors);
  const sentFloorIds = activeFloors.map(function (f) { return f.id; });

  if (!activeFloors.length) {
    const emptyText = [
      "## 笔记",
      "当前暂无笔记条目。当剧情出现值得长期留存的关键事实、约定、线索、状态变动或备忘信息时，可在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>` 按需新建笔记（无重要新信息时不必输出）；内容请写清具体人名、事件与人物知情范围，区分既定事实与个人猜测：",
      "<update_notes>",
      "[新增]",
      "关键词：可选关键词1、可选关键词2",
      "任意自由笔记内容（支持单行或多行；无关键词时可省略关键词行）",
      "</update_notes>",
    ].join("\n");
    return { text: emptyText, sentFloorIds: sentFloorIds };
  }

  const blocks = activeFloors.map(function (f) {
    const kwLine = formatKeywordsHeader(f.keywords);
    return "#" + f.id + "\n" + (kwLine ? (kwLine + "\n") : "") + normalizeNoteText(f.text);
  });

  const fullText = [
    "## 笔记",
    "以下是此前记录的笔记条目，供把握前情与状态参考；若与最新要求或已发生事实有出入，以后者为准。落笔到具体角色时，以该角色自身见闻为准。",
    "",
    "<notes>",
    blocks.join("\n\n"),
    "</notes>",
    "",
    "### 笔记更新规则",
    "- 当本轮出现值得长期留存的新信息、原有状态发生变化或事项已了结时，可在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>` 按编号直接新增、修改或删除（无变动时不必输出）：",
    "  - `[新增]`：新增一条笔记，下方写完整内容（首行可选附 `关键词：词1、词2`，支持多行）；写清具体人名、事件与知情范围，区分既定事实与猜测。",
    "  - `[修改|#N]`：当对应 `#N` 笔记的状态或内容更新时，改写完整新内容覆盖旧状态；省略 `关键词：` 行时保留原关键词，写空 `关键词：` 行可清空。",
    "  - `[删除|#N]`：当对应 `#N` 笔记的事项已了结或不再有效时，直接删除该条，无需附带正文。",
    "- 每个指令行独立起行，编号照抄上方 `<notes>` 中的整数。",
    "<update_notes>",
    "[新增]",
    "关键词：词1、词2",
    "新的笔记内容",
    "[修改|#1]",
    "改写后的完整内容",
    "[删除|#2]",
    "</update_notes>",
  ].join("\n");

  return { text: fullText, sentFloorIds: sentFloorIds };
}

function parseUpdateNotesOps(rawMessage) {
  const src = String(rawMessage || "");
  if (!/<update_notes(?=[\s>])/i.test(src)) {
    return { hasBlock: false, rawBlock: "", ops: [], skipped: 0 };
  }
  const masked = maskProtectedRegions(src);
  const re = /<update_notes(?![^>]*\bclass=["']?yd-)(?=[\s>])[^>]*>([\s\S]*?)<\/update_notes\b[^>]*>/gi;
  const headerRe = /^(?:[-*•·]\s*)?\[(新增|修改|删除)(?:\s*[|｜]\s*#?(\d+))?\]\s*(.*)$/;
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

    let current = null;
    function flushCurrent() {
      if (!current) return;
      const parsedKw = parseKeywordsHeader(current.lines.join("\n"));
      const body = normalizeNoteText(parsedKw.body);
      if (current.op === "add") {
        if (!body) {
          skipped += 1;
        } else {
          ops.push({
            op: "add",
            text: body,
            hasKeywords: parsedKw.hasHeader,
            keywords: parsedKw.keywords,
          });
        }
      } else if (current.op === "modify") {
        if (!body && !parsedKw.hasHeader) {
          skipped += 1;
        } else {
          ops.push({
            op: "modify",
            floorId: current.floorId,
            text: body,
            hasKeywords: parsedKw.hasHeader,
            keywords: parsedKw.keywords,
          });
        }
      }
      current = null;
    }

    inner.split(/\r?\n/).forEach(function (rawLine) {
      const trimmed = String(rawLine || "").trim();
      const hm = trimmed.match(headerRe);
      if (hm) {
        flushCurrent();
        const action = hm[1];
        const rawNum = hm[2];
        const rest = hm[3] || "";
        if (action === "新增" && !rawNum) {
          current = { op: "add", lines: rest ? [rest] : [] };
          return;
        }
        if (action === "修改" && rawNum) {
          current = { op: "modify", floorId: Math.floor(Number(rawNum)), lines: rest ? [rest] : [] };
          return;
        }
        if (action === "删除" && rawNum) {
          ops.push({ op: "delete", floorId: Math.floor(Number(rawNum)) });
          return;
        }
        skipped += 1;
        return;
      }
      if (current) {
        current.lines.push(rawLine);
      } else if (trimmed) {
        skipped += 1;
      }
    });
    flushCurrent();
  }

  if (!rawBodies.length) {
    return { hasBlock: false, rawBlock: "", ops: [], skipped: 0 };
  }
  return { hasBlock: true, rawBlock: rawBodies.join("\n"), ops: ops, skipped: skipped };
}

function pushNotesHistoryEntry(store, beforeFloors, ops, source, nowMs) {
  if (!Array.isArray(ops) || !ops.length) return;
  const seq = store.nextSeq;
  store.nextSeq = seq + 1;
  store.history.push({
    seq: seq,
    at: typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now(),
    source: (source === "manual" || source === "restore") ? source : "ai",
    beforeFloors: cloneNoteFloors(beforeFloors),
    ops: ops,
  });
  if (store.history.length > MAX_NOTES_HISTORY) {
    store.history = store.history.slice(store.history.length - MAX_NOTES_HISTORY);
  }
}

function findNoteFloor(store, floorId) {
  const target = Math.floor(Number(floorId) || 0);
  if (!target) return null;
  for (let i = 0; i < store.floors.length; i++) {
    if (store.floors[i].id === target) return store.floors[i];
  }
  return null;
}

function applyUpdateNotesToStore(rawStore, sentFloorIds, ops, opts) {
  const store = normalizeNotesStore(rawStore);
  const options = opts && typeof opts === "object" ? opts : {};
  const nowMs = typeof options.now === "number" && isFinite(options.now) ? options.now : Date.now();
  const source = options.source || "ai";
  const allowedIds = {};
  (Array.isArray(sentFloorIds) ? sentFloorIds : []).forEach(function (id) {
    const n = Math.floor(Number(id) || 0);
    if (n >= 1) allowedIds[n] = true;
  });
  const beforeFloors = cloneNoteFloors(store.floors);
  const safeOps = Array.isArray(ops) ? ops : [];
  const appliedOps = [];
  let blockedCount = 0;

  function areKeywordsEqual(a, b) {
    const la = normalizeKeywordsList(a);
    const lb = normalizeKeywordsList(b);
    if (la.length !== lb.length) return false;
    for (let i = 0; i < la.length; i++) {
      if (la[i] !== lb[i]) return false;
    }
    return true;
  }

  // 1) Modify active floors present in sentFloorIds
  safeOps.forEach(function (op) {
    if (!op || op.op !== "modify") return;
    const fid = Math.floor(Number(op.floorId) || 0);
    if (!allowedIds[fid]) return;
    const floor = findNoteFloor(store, fid);
    if (!floor || floor.archived) return;
    const rawNextText = normalizeNoteText(op.text);
    const nextText = rawNextText || floor.text;
    const nextKeywords = op.hasKeywords ? normalizeKeywordsList(op.keywords) : normalizeKeywordsList(floor.keywords);
    const textChanged = nextText !== floor.text;
    const kwChanged = !areKeywordsEqual(floor.keywords, nextKeywords);
    if (!textChanged && !kwChanged) return;
    if (floor.locked) {
      blockedCount += 1;
      appliedOps.push({ op: "blocked", floorId: fid, attemptedOp: "modify", text: floor.text, after: nextText });
      return;
    }
    const prevText = floor.text;
    const prevKeywords = normalizeKeywordsList(floor.keywords);
    floor.text = nextText;
    floor.keywords = nextKeywords;
    const rec = { op: "modify", floorId: fid, before: prevText, after: nextText };
    if (kwChanged) {
      rec.beforeKeywords = prevKeywords;
      rec.afterKeywords = nextKeywords;
    }
    appliedOps.push(rec);
  });

  // 2) AI delete -> user-side soft archive (AI never perceives archive status)
  const deletedSet = {};
  safeOps.forEach(function (op) {
    if (!op || op.op !== "delete") return;
    const fid = Math.floor(Number(op.floorId) || 0);
    if (!allowedIds[fid] || deletedSet[fid]) return;
    const floor = findNoteFloor(store, fid);
    if (!floor || floor.archived) return;
    deletedSet[fid] = true;
    if (floor.locked) {
      blockedCount += 1;
      appliedOps.push({ op: "blocked", floorId: fid, attemptedOp: "delete", text: floor.text });
      return;
    }
    floor.archived = true;
    floor.archivedAt = nowMs;
    floor.archivedBy = "ai";
    appliedOps.push({ op: "delete", floorId: fid, before: floor.text });
  });

  // 3) Append new notes
  safeOps.forEach(function (op) {
    if (!op || op.op !== "add") return;
    const nextText = normalizeNoteText(op.text);
    if (!nextText) return;
    const nextKeywords = normalizeKeywordsList(op.keywords);
    const newId = store.nextFloorId++;
    store.floors.push({
      id: newId,
      text: nextText,
      keywords: nextKeywords,
      locked: false,
      archived: false,
      archivedAt: 0,
      archivedBy: "",
    });
    const rec = { op: "add", floorId: newId, after: nextText };
    if (nextKeywords.length) rec.afterKeywords = nextKeywords;
    appliedOps.push(rec);
  });

  const changed = appliedOps.some(function (a) { return a.op !== "blocked"; });
  if (appliedOps.length > 0) {
    pushNotesHistoryEntry(store, beforeFloors, appliedOps, source, nowMs);
  }
  return { store: store, changed: changed, ops: appliedOps, blockedCount: blockedCount };
}

function addManualNoteFloor(rawStore, rawText, locked, nowMs, rawKeywords) {
  const store = normalizeNotesStore(rawStore);
  const text = normalizeNoteText(rawText);
  if (!text) return { store: store, ok: false, error: "请输入笔记内容" };
  const keywords = normalizeKeywordsList(rawKeywords);
  const beforeFloors = cloneNoteFloors(store.floors);
  const newId = store.nextFloorId++;
  store.floors.push({
    id: newId,
    text: text,
    keywords: keywords,
    locked: Boolean(locked),
    archived: false,
    archivedAt: 0,
    archivedBy: "",
  });
  const rec = { op: "add", floorId: newId, after: text };
  if (keywords.length) rec.afterKeywords = keywords;
  pushNotesHistoryEntry(store, beforeFloors, [rec], "manual", nowMs);
  return { store: store, ok: true, id: newId };
}

function updateManualNoteFloor(rawStore, floorId, rawText, nextLocked, nowMs, rawKeywords) {
  const store = normalizeNotesStore(rawStore);
  const floor = findNoteFloor(store, floorId);
  if (!floor) return { store: store, ok: false, error: "未找到该笔记条目" };
  const text = normalizeNoteText(rawText);
  if (!text) return { store: store, ok: false, error: "笔记内容不能为空" };
  const lockedVal = typeof nextLocked === "boolean" ? nextLocked : floor.locked;
  const prevKeywords = normalizeKeywordsList(floor.keywords);
  const nextKeywords = rawKeywords !== undefined ? normalizeKeywordsList(rawKeywords) : prevKeywords;
  const kwChanged = JSON.stringify(prevKeywords) !== JSON.stringify(nextKeywords);
  if (text === floor.text && lockedVal === floor.locked && !kwChanged) {
    return { store: store, ok: true, unchanged: true };
  }
  const textChanged = text !== floor.text;
  const beforeFloors = cloneNoteFloors(store.floors);
  const prevText = floor.text;
  floor.text = text;
  floor.keywords = nextKeywords;
  floor.locked = lockedVal;
  if (textChanged || kwChanged) {
    const rec = { op: "modify", floorId: floor.id, before: prevText, after: text };
    if (kwChanged) {
      rec.beforeKeywords = prevKeywords;
      rec.afterKeywords = nextKeywords;
    }
    pushNotesHistoryEntry(store, beforeFloors, [rec], "manual", nowMs);
  }
  return { store: store, ok: true };
}

function toggleManualNoteLocked(rawStore, floorId) {
  const store = normalizeNotesStore(rawStore);
  const floor = findNoteFloor(store, floorId);
  if (!floor || floor.archived) return { store: store, ok: false };
  floor.locked = !floor.locked;
  return { store: store, ok: true, locked: floor.locked };
}

function setManualNotesLockedBatch(rawStore, floorIds, lockedFlag) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(floorIds) ? floorIds : []).forEach(function (id) {
    const n = Math.floor(Number(id) || 0);
    if (n >= 1) targetSet[n] = true;
  });
  const nextLocked = Boolean(lockedFlag);
  let count = 0;
  store.floors.forEach(function (f) {
    if (!targetSet[f.id] || f.archived) return;
    if (f.locked !== nextLocked) {
      f.locked = nextLocked;
      count += 1;
    }
  });
  return { store: store, ok: count > 0, count: count };
}

function archiveManualNoteFloor(rawStore, floorId, nowMs) {
  return archiveManualNotesBatch(rawStore, [floorId], nowMs);
}

function archiveManualNotesBatch(rawStore, floorIds, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(floorIds) ? floorIds : []).forEach(function (id) {
    const n = Math.floor(Number(id) || 0);
    if (n >= 1) targetSet[n] = true;
  });
  const ts = typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now();
  const beforeFloors = cloneNoteFloors(store.floors);
  const ops = [];
  store.floors.forEach(function (f) {
    if (!targetSet[f.id] || f.archived) return;
    f.archived = true;
    f.archivedAt = ts;
    f.archivedBy = "manual";
    ops.push({ op: "archive", floorId: f.id, before: f.text });
  });
  if (!ops.length) return { store: store, ok: false, error: "未选中可归档楼层", count: 0 };
  pushNotesHistoryEntry(store, beforeFloors, ops, "manual", ts);
  return { store: store, ok: true, count: ops.length };
}

function restoreArchivedNoteFloor(rawStore, floorId, nowMs) {
  return restoreArchivedNotesBatch(rawStore, [floorId], nowMs);
}

function restoreArchivedNotesBatch(rawStore, floorIds, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(floorIds) ? floorIds : []).forEach(function (id) {
    const n = Math.floor(Number(id) || 0);
    if (n >= 1) targetSet[n] = true;
  });
  const ts = typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now();
  const beforeFloors = cloneNoteFloors(store.floors);
  const ops = [];
  store.floors.forEach(function (f) {
    if (!targetSet[f.id] || !f.archived) return;
    f.archived = false;
    f.archivedAt = 0;
    f.archivedBy = "";
    f.locked = false;
    ops.push({ op: "restore", floorId: f.id, after: f.text });
  });
  if (!ops.length) return { store: store, ok: false, error: "未选中可恢复楼层", count: 0 };
  pushNotesHistoryEntry(store, beforeFloors, ops, "restore", ts);
  return { store: store, ok: true, count: ops.length };
}

function deleteNoteFloor(rawStore, floorId, nowMs) {
  return deleteNoteFloorsBatch(rawStore, [floorId], nowMs);
}

function deleteNoteFloorsBatch(rawStore, floorIds, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const targetSet = {};
  (Array.isArray(floorIds) ? floorIds : []).forEach(function (id) {
    const n = Math.floor(Number(id) || 0);
    if (n >= 1) targetSet[n] = true;
  });
  const beforeFloors = cloneNoteFloors(store.floors);
  const ops = [];
  let removed = 0;
  store.floors = store.floors.filter(function (f) {
    if (!targetSet[f.id]) return true;
    removed += 1;
    if (!f.archived) {
      ops.push({ op: "delete", floorId: f.id, before: f.text });
    }
    return false;
  });
  if (!removed) return { store: store, ok: false, error: "未找到目标楼层", count: 0 };
  if (ops.length > 0) {
    pushNotesHistoryEntry(store, beforeFloors, ops, "manual", nowMs);
  }
  return { store: store, ok: true, count: removed };
}

function restoreNotesToBeforeHistory(rawStore, targetSeq, nowMs) {
  const store = normalizeNotesStore(rawStore);
  const hit = store.history.find(function (h) { return h.seq === targetSeq; });
  if (!hit) return { store: store, ok: false, error: "未找到对应的变更记录" };
  const beforeFloors = cloneNoteFloors(store.floors);
  let maxId = store.nextFloorId;
  const restored = cloneNoteFloors(hit.beforeFloors);
  restored.forEach(function (f) {
    if (f.id >= maxId) maxId = f.id + 1;
  });
  store.floors = restored;
  store.nextFloorId = maxId;
  pushNotesHistoryEntry(
    store,
    beforeFloors,
    [{ op: "restore", targetSeq: targetSeq, after: "恢复至变更 #" + targetSeq + " 之前的状态" }],
    "restore",
    nowMs
  );
  return { store: store, ok: true };
}

export {
  normalizeNoteText, cloneNoteFloors, createEmptyNotesStore,
  normalizeNotesStore, getActiveNoteFloors, getArchivedNoteFloors,
  isNotesModuleEnabled, renderNotesModuleBlock, parseUpdateNotesOps,
  applyUpdateNotesToStore, addManualNoteFloor, updateManualNoteFloor,
  toggleManualNoteLocked, setManualNotesLockedBatch,
  archiveManualNoteFloor, archiveManualNotesBatch,
  restoreArchivedNoteFloor, restoreArchivedNotesBatch,
  deleteNoteFloor, deleteNoteFloorsBatch, restoreNotesToBeforeHistory,
};
