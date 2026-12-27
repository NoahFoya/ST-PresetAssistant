import { parseKeywordsHeader } from "../core/memory/index.js";

// Post-render DOM enhancers for <scene> status bars, v2.0.0 <update_notes> op blocks, and optional keyword headers in <summary>/<recap>.
const SCENE_TEXT_SELECTOR = '.yd-scene-card .yd-scene-text:not([data-yd-scene-enhanced="1"]), .custom-yd-scene-card .custom-yd-scene-text:not([data-yd-scene-enhanced="1"])';
const NOTES_BODY_SELECTOR = '.yd-notes-box .yd-notes-body:not([data-yd-note-op-enhanced="1"]), .custom-yd-notes-box .custom-yd-notes-body:not([data-yd-note-op-enhanced="1"])';
const MEMORY_BODY_SELECTOR = '.yd-summary-box .yd-summary-body:not([data-yd-mem-kw-enhanced="1"]), .custom-yd-summary-box .custom-yd-summary-body:not([data-yd-mem-kw-enhanced="1"]), .yd-recap-box .yd-recap-body:not([data-yd-mem-kw-enhanced="1"]), .custom-yd-recap-box .custom-yd-recap-body:not([data-yd-mem-kw-enhanced="1"])';
const NOTE_OP_HEADER_RE = /^(?:[-*•·]\s*)?\[(新增|修改|删除)(?:\s*[|｜]\s*(#?\d+))?\]\s*(.*)$/;
const BLOCK_TAGS = { P: 1, DIV: 1, LI: 1, BLOCKQUOTE: 1, PRE: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1 };
const LIST_CONTAINER_TAGS = { UL: 1, OL: 1 };

function resolveEnhanceScope(hd, rootEl) {
  if (rootEl) return rootEl;
  return hd ? hd.getElementById("chat") : null;
}

function enhanceSceneCards(hd, rootEl) {
  const scope = resolveEnhanceScope(hd, rootEl);
  if (!scope) return;
  const nodes = scope.querySelectorAll(SCENE_TEXT_SELECTOR);
  if (!nodes.length) return;
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (el.getAttribute("data-yd-scene-enhanced") === "1") continue;
    el.setAttribute("data-yd-scene-enhanced", "1");
    const raw = String(el.textContent || "").trim();
    const parts = raw.split("｜").map(function (s) { return s.trim(); });
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) continue;
    el.classList.add("is-segmented");
    el.innerHTML = "";
    for (let j = 0; j < parts.length; j++) {
      if (j > 0) {
        const sep = hd.createElement("span");
        sep.className = "yd-scene-sep";
        sep.setAttribute("aria-hidden", "true");
        el.appendChild(sep);
      }
      const seg = hd.createElement("span");
      seg.className = "yd-scene-seg";
      seg.textContent = parts[j];
      el.appendChild(seg);
    }
  }
}

function extractLogicalLines(rootNode) {
  const lines = [];
  let cur = "";
  let justFlushedBr = false;

  function flush(fromBr) {
    lines.push(cur);
    cur = "";
    justFlushedBr = Boolean(fromBr);
  }

  function hasBlockChild(el) {
    const kids = el.childNodes || [];
    for (let i = 0; i < kids.length; i++) {
      if (kids[i].nodeType === 1) {
        const t = String(kids[i].tagName || "").toUpperCase();
        if (BLOCK_TAGS[t] || LIST_CONTAINER_TAGS[t]) return true;
      }
    }
    return false;
  }

  function walk(node, skipWhitespaceText) {
    if (!node) return;
    if (node.nodeType === 3) {
      let text = String(node.nodeValue || "").replace(/\r\n?/g, "\n");
      if (skipWhitespaceText && !text.trim()) return;
      if (justFlushedBr && text.charAt(0) === "\n") {
        text = text.slice(1);
      }
      if (!text) return;
      justFlushedBr = false;
      const parts = text.split("\n");
      cur += parts[0];
      for (let i = 1; i < parts.length; i++) {
        flush(false);
        cur += parts[i];
      }
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = String(node.tagName || "").toUpperCase();
    if (tag === "BR") {
      flush(true);
      return;
    }
    const isBlock = Boolean(BLOCK_TAGS[tag]);
    const isList = Boolean(LIST_CONTAINER_TAGS[tag]);
    if ((isBlock || isList) && cur) flush(false);
    justFlushedBr = false;
    const skipChildWs = isList || hasBlockChild(node);
    const children = node.childNodes || [];
    for (let i = 0; i < children.length; i++) {
      walk(children[i], skipChildWs);
    }
    if ((isBlock || isList) && cur) flush(false);
    if (isBlock || isList) justFlushedBr = false;
  }

  const skipTopWs = hasBlockChild(rootNode);
  const children = rootNode.childNodes || [];
  for (let i = 0; i < children.length; i++) {
    walk(children[i], skipTopWs);
  }
  if (cur) flush(false);
  return lines;
}

function parseNoteOpBlocks(lines) {
  const ops = [];
  let current = null;

  function finalizeCurrent() {
    if (!current) return;
    const bodyLines = current.lines.map(function (ln) { return ln.replace(/[ \t]+$/g, ""); });
    while (bodyLines.length && !bodyLines[0].trim()) bodyLines.shift();
    while (bodyLines.length && !bodyLines[bodyLines.length - 1].trim()) bodyLines.pop();
    current.body = bodyLines.join("\n");
    ops.push(current);
    current = null;
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    const m = trimmed.match(NOTE_OP_HEADER_RE);
    if (m) {
      finalizeCurrent();
      const action = m[1];
      const rawRef = m[2] || "";
      const ref = rawRef ? (rawRef.charAt(0) === "#" ? rawRef : ("#" + rawRef)) : "";
      const inlineRest = m[3] ? m[3].trim() : "";
      current = {
        action: action,
        ref: ref,
        lines: inlineRest ? [inlineRest] : [],
        body: "",
      };
    } else if (current) {
      current.lines.push(rawLine);
    }
  }
  finalizeCurrent();
  return ops;
}

function createKeywordRowEl(hd, keywords) {
  if (!Array.isArray(keywords) || !keywords.length) return null;
  const row = hd.createElement("div");
  row.className = "yd-note-kw-row";
  for (let i = 0; i < keywords.length; i++) {
    const pill = hd.createElement("span");
    pill.className = "yd-note-kw-pill";
    pill.textContent = keywords[i];
    row.appendChild(pill);
  }
  return row;
}

function enhanceNotesCards(hd, rootEl) {
  const scope = resolveEnhanceScope(hd, rootEl);
  if (!scope) return;
  const bodies = scope.querySelectorAll(NOTES_BODY_SELECTOR);
  if (!bodies.length) return;
  for (let i = 0; i < bodies.length; i++) {
    const bodyEl = bodies[i];
    if (bodyEl.getAttribute("data-yd-note-op-enhanced") === "1") continue;
    bodyEl.setAttribute("data-yd-note-op-enhanced", "1");
    const ops = parseNoteOpBlocks(extractLogicalLines(bodyEl));
    if (!ops.length) continue;

    const listEl = hd.createElement("div");
    listEl.className = "yd-note-op-list";
    for (let j = 0; j < ops.length; j++) {
      const op = ops[j];
      const itemEl = hd.createElement("div");
      itemEl.className = "yd-note-op-item";

      const tagEl = hd.createElement("span");
      const modCls = op.action === "删除" ? " is-delete" : (op.action === "修改" ? " is-edit" : "");
      tagEl.className = "yd-note-op-tag" + modCls;
      tagEl.textContent = op.ref ? (op.action + " · " + op.ref) : op.action;
      itemEl.appendChild(tagEl);

      if (op.body) {
        const parsedKw = parseKeywordsHeader(op.body);
        const kwRow = createKeywordRowEl(hd, parsedKw.keywords);
        if (kwRow) itemEl.appendChild(kwRow);
        if (parsedKw.body) {
          const textEl = hd.createElement("div");
          textEl.className = "yd-note-op-text";
          textEl.textContent = parsedKw.body;
          itemEl.appendChild(textEl);
        }
      }
      listEl.appendChild(itemEl);
    }
    bodyEl.innerHTML = "";
    bodyEl.appendChild(listEl);
  }
}

function isWhitespaceOnlyText(node) {
  return node && node.nodeType === 3 && !/\S/.test(String(node.nodeValue || ""));
}

function isEmptyContainerNode(el) {
  if (!el || el.nodeType !== 1) return false;
  const kids = el.childNodes || [];
  for (let i = 0; i < kids.length; i++) {
    const child = kids[i];
    if (child.nodeType === 3) {
      if (/\S/.test(String(child.nodeValue || ""))) return false;
    } else if (child.nodeType === 1) {
      const tag = String(child.tagName || "").toUpperCase();
      if (tag === "BR") continue;
      if ((BLOCK_TAGS[tag] || LIST_CONTAINER_TAGS[tag]) && isEmptyContainerNode(child)) continue;
      return false;
    }
  }
  return true;
}

function trimLeadingNewlinesAfterBreak(node) {
  if (!node || node.nodeType !== 3) return;
  const norm = String(node.nodeValue || "").replace(/\r\n?/g, "\n");
  const stripped = norm.replace(/^\n+/, "");
  if (!stripped) {
    if (node.parentNode) node.parentNode.removeChild(node);
  } else if (stripped !== norm) {
    node.nodeValue = stripped;
  }
}

function cleanupLeadingBreaks(container) {
  while (container && container.firstChild) {
    const first = container.firstChild;
    if (isWhitespaceOnlyText(first)) {
      const next = first.nextSibling;
      if (next && next.nodeType === 1 && String(next.tagName || "").toUpperCase() === "BR") {
        container.removeChild(first);
        continue;
      }
      if (!next) {
        container.removeChild(first);
        continue;
      }
      break;
    }
    if (first.nodeType === 1 && String(first.tagName || "").toUpperCase() === "BR") {
      container.removeChild(first);
      trimLeadingNewlinesAfterBreak(container.firstChild);
      continue;
    }
    break;
  }
}

function stripLeadingLogicalLine(container) {
  while (container && container.firstChild) {
    const first = container.firstChild;
    if (isWhitespaceOnlyText(first)) {
      container.removeChild(first);
      continue;
    }
    if (first.nodeType === 1) {
      const tag = String(first.tagName || "").toUpperCase();
      if (tag === "BR") {
        container.removeChild(first);
        continue;
      }
      if (BLOCK_TAGS[tag] || LIST_CONTAINER_TAGS[tag]) {
        if (isEmptyContainerNode(first)) {
          container.removeChild(first);
          continue;
        }
        const innerRemoved = stripLeadingLogicalLine(first);
        if (first.parentNode === container && isEmptyContainerNode(first)) {
          container.removeChild(first);
        }
        if (innerRemoved) {
          cleanupLeadingBreaks(container);
          return true;
        }
        continue;
      }
    }
    break;
  }

  let removedAny = false;
  while (container && container.firstChild) {
    const cur = container.firstChild;
    if (cur.nodeType === 3) {
      const val = String(cur.nodeValue || "").replace(/\r\n?/g, "\n");
      const nlIdx = val.indexOf("\n");
      if (nlIdx >= 0) {
        const rest = val.slice(nlIdx + 1).replace(/^\n+/, "");
        if (rest) cur.nodeValue = rest;
        else container.removeChild(cur);
        removedAny = true;
        break;
      }
      if (/\S/.test(val)) removedAny = true;
      container.removeChild(cur);
      continue;
    }
    if (cur.nodeType === 1) {
      const tag = String(cur.tagName || "").toUpperCase();
      if (tag === "BR") {
        container.removeChild(cur);
        trimLeadingNewlinesAfterBreak(container.firstChild);
        removedAny = true;
        break;
      }
      if (BLOCK_TAGS[tag] || LIST_CONTAINER_TAGS[tag]) {
        break;
      }
      const innerText = String(cur.textContent || "");
      const hasInlineBreak = cur.querySelector && Boolean(cur.querySelector("br"));
      if (innerText.indexOf("\n") >= 0 || hasInlineBreak) {
        const innerDone = stripLeadingLogicalLine(cur);
        if (cur.parentNode === container && isEmptyContainerNode(cur)) container.removeChild(cur);
        if (innerDone) {
          removedAny = true;
          break;
        }
        continue;
      }
      if (/\S/.test(innerText)) removedAny = true;
      container.removeChild(cur);
      continue;
    }
    container.removeChild(cur);
  }
  cleanupLeadingBreaks(container);
  return removedAny;
}

function enhanceMemoryCards(hd, rootEl) {
  const scope = resolveEnhanceScope(hd, rootEl);
  if (!scope) return;
  const bodies = scope.querySelectorAll(MEMORY_BODY_SELECTOR);
  if (!bodies.length) return;
  for (let i = 0; i < bodies.length; i++) {
    const bodyEl = bodies[i];
    if (bodyEl.getAttribute("data-yd-mem-kw-enhanced") === "1") continue;
    bodyEl.setAttribute("data-yd-mem-kw-enhanced", "1");
    const rawLines = extractLogicalLines(bodyEl);
    let idx = 0;
    while (idx < rawLines.length && !rawLines[idx].trim()) idx += 1;
    if (idx >= rawLines.length) continue;

    let titleLine = "";
    if (/^【[^】\r\n]+】$/.test(rawLines[idx].trim())) {
      titleLine = rawLines[idx].trim();
      idx += 1;
      while (idx < rawLines.length && !rawLines[idx].trim()) idx += 1;
      if (idx >= rawLines.length) continue;
    }
    const parsedKw = parseKeywordsHeader(rawLines.slice(idx).join("\n"));
    if (!parsedKw.hasHeader || !parsedKw.keywords.length) continue;

    const kwRow = createKeywordRowEl(hd, parsedKw.keywords);
    if (titleLine) {
      stripLeadingLogicalLine(bodyEl);
    }
    stripLeadingLogicalLine(bodyEl);
    cleanupLeadingBreaks(bodyEl);

    const anchor = bodyEl.firstChild;
    if (titleLine) {
      const tEl = hd.createElement("p");
      tEl.textContent = titleLine;
      bodyEl.insertBefore(tEl, anchor);
    }
    if (kwRow) {
      bodyEl.insertBefore(kwRow, anchor);
    }
  }
}

export { enhanceSceneCards, enhanceNotesCards, enhanceMemoryCards };
