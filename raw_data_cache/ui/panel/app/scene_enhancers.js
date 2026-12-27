import { parseKeywordsHeader } from "../core/memory/index.js";

// Post-render DOM enhancers for <scene> status bars, v2.0.0 <update_notes> op blocks, and optional keyword headers in <summary>/<recap>.
const SCENE_TEXT_SELECTOR = '.yd-scene-card .yd-scene-text:not([data-yd-scene-enhanced="1"]), .custom-yd-scene-card .custom-yd-scene-text:not([data-yd-scene-enhanced="1"])';
const NOTES_BODY_SELECTOR = '.yd-notes-box .yd-notes-body:not([data-yd-note-op-enhanced="1"]), .custom-yd-notes-box .custom-yd-notes-body:not([data-yd-note-op-enhanced="1"])';
const MEMORY_BODY_SELECTOR = '.yd-summary-box .yd-summary-body:not([data-yd-mem-kw-enhanced="1"]), .custom-yd-summary-box .custom-yd-summary-body:not([data-yd-mem-kw-enhanced="1"]), .yd-recap-box .yd-recap-body:not([data-yd-mem-kw-enhanced="1"]), .custom-yd-recap-box .custom-yd-recap-body:not([data-yd-mem-kw-enhanced="1"])';
const FOLD_CARD_SPECS = [
  { type: "think", label: "思考过程", selector: ".yd-think-box, .custom-yd-think-box" },
  { type: "notes", label: "笔记更新", selector: ".yd-notes-box, .custom-yd-notes-box" },
  { type: "summary", label: "摘要", selector: ".yd-summary-box, .custom-yd-summary-box" },
  { type: "recap", label: "总结", selector: ".yd-recap-box, .custom-yd-recap-box" },
  { type: "options", label: "剧情选项", selector: ".yd-opt-box, .custom-yd-opt-box" },
];
const FOLD_CARD_SELECTOR_ALL = FOLD_CARD_SPECS.map(function (s) { return s.selector; }).join(", ");
const OPT_CARD_SELECTOR = '.yd-opt-box:not([data-yd-opt-enhanced="1"]), .custom-yd-opt-box:not([data-yd-opt-enhanced="1"])';
const OPT_CARD_SELECTOR_ALL = ".yd-opt-box, .custom-yd-opt-box";
const OPTION_PREFIX_RE = /^(?:([A-Za-z0-9]+)\s*[.、:：)\]]|[-*•·])\s*(.+)$/;
const OPTION_TITLE_RE = /^(?:\[([^\]\n]+)\]|【([^】\n]+)】)\s*[：:.\-—]*\s*(.*)$/;
const OPTION_COLON_TITLE_RE = /^([^：:\n，。！？“"‘']{1,16})(?:：\s*|:(?!\d|\/\/)\s*)(.+)$/;
const NOTE_OP_HEADER_RE = /^(?:[-*•·]\s*)?\[(新增|修改|删除)(?:\s*[|｜]\s*(#?\d+))?\]\s*(.*)$/;
const BLOCK_TAGS = { P: 1, DIV: 1, LI: 1, BLOCKQUOTE: 1, PRE: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1 };
const LIST_CONTAINER_TAGS = { UL: 1, OL: 1 };
let lastOptionSendAt = 0;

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

function resolveFoldCardSpec(detailsEl) {
  if (!detailsEl || !detailsEl.classList) return null;
  for (let i = 0; i < FOLD_CARD_SPECS.length; i++) {
    const spec = FOLD_CARD_SPECS[i];
    const clsKey = spec.type === "options" ? "opt" : spec.type;
    const clsA = "yd-" + clsKey + "-box";
    const clsB = "custom-yd-" + clsKey + "-box";
    if (detailsEl.classList.contains(clsA) || detailsEl.classList.contains(clsB)) {
      return spec;
    }
  }
  return null;
}

function findDirectFoldBar(detailsEl) {
  const kids = detailsEl ? detailsEl.children : null;
  if (kids && kids.length) {
    for (let i = 0; i < kids.length; i++) {
      const ch = kids[i];
      if (ch && ch.classList && (ch.classList.contains("yd-fold-bar") || ch.classList.contains("custom-yd-fold-bar"))) {
        return ch;
      }
    }
  }
  return detailsEl && detailsEl.querySelector ? detailsEl.querySelector(".yd-fold-bar, .custom-yd-fold-bar") : null;
}

function applyFoldDefaultBtnVisual(btn, label, isOpen) {
  if (!btn) return;
  const openFlag = Boolean(isOpen);
  btn.textContent = openFlag ? "默认展开" : "默认折叠";
  btn.classList.toggle("is-open", openFlag);
  btn.setAttribute("aria-pressed", String(openFlag));
  btn.title = "点击切换「" + label + "」默认展开或折叠（当前：" + (openFlag ? "默认展开" : "默认折叠") + "）";
}

function syncFoldableCardsState(hd, cardType, isOpen, rootEl) {
  const scope = resolveEnhanceScope(hd, rootEl);
  if (!scope || !scope.querySelectorAll) return;
  const targetSpecs = cardType
    ? FOLD_CARD_SPECS.filter(function (s) { return s.type === cardType; })
    : FOLD_CARD_SPECS;
  targetSpecs.forEach(function (spec) {
    const nodes = scope.querySelectorAll(spec.selector);
    const openFlag = Boolean(isOpen && typeof isOpen === "object" ? isOpen[spec.type] : isOpen);
    for (let i = 0; i < nodes.length; i++) {
      const detailsEl = nodes[i];
      if (!detailsEl) continue;
      detailsEl.open = openFlag;
      if (openFlag) detailsEl.setAttribute("open", "");
      else detailsEl.removeAttribute("open");
      const btn = detailsEl.querySelector ? detailsEl.querySelector('[data-yd-fold-default-btn="' + spec.type + '"]') : null;
      applyFoldDefaultBtnVisual(btn, spec.label, openFlag);
    }
  });
}

function enhanceFoldableCards(hd, rootEl, opts) {
  const scope = resolveEnhanceScope(hd, rootEl);
  if (!scope || !scope.querySelectorAll) return;
  const o = opts && typeof opts === "object" ? opts : {};
  const getFoldPrefs = typeof o.getFoldPrefs === "function" ? o.getFoldPrefs : function () { return {}; };
  const onToggleFoldDefault = typeof o.onToggleFoldDefault === "function" ? o.onToggleFoldDefault : null;
  const nodes = scope.querySelectorAll(FOLD_CARD_SELECTOR_ALL);
  if (!nodes.length) return;
  const prefs = getFoldPrefs() || {};

  for (let i = 0; i < nodes.length; i++) {
    const detailsEl = nodes[i];
    if (!detailsEl || detailsEl.getAttribute("data-yd-fold-enhanced") === "1") continue;
    const spec = resolveFoldCardSpec(detailsEl);
    if (!spec) continue;
    detailsEl.setAttribute("data-yd-fold-enhanced", "1");
    detailsEl.setAttribute("data-yd-fold-type", spec.type);

    const defaultOpen = typeof prefs[spec.type] === "boolean"
      ? prefs[spec.type]
      : (spec.type !== "think");
    detailsEl.open = defaultOpen;
    if (defaultOpen) detailsEl.setAttribute("open", "");
    else detailsEl.removeAttribute("open");

    const barEl = findDirectFoldBar(detailsEl);
    if (!barEl) continue;
    let btn = barEl.querySelector ? barEl.querySelector('[data-yd-fold-default-btn="' + spec.type + '"]') : null;
    if (!btn) {
      btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-fold-default-btn";
      btn.setAttribute("data-yd-fold-default-btn", spec.type);
      btn.addEventListener("click", function (ev) {
        if (ev) {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          if (typeof ev.stopPropagation === "function") ev.stopPropagation();
        }
        const curPrefs = getFoldPrefs() || {};
        const curOpen = typeof curPrefs[spec.type] === "boolean" ? curPrefs[spec.type] : (spec.type !== "think");
        const nextOpen = !curOpen;
        if (onToggleFoldDefault) {
          onToggleFoldDefault(spec.type, nextOpen, spec.label);
        } else {
          syncFoldableCardsState(hd, spec.type, nextOpen, null);
        }
      });
      const arrowEl = barEl.querySelector ? barEl.querySelector(".yd-fold-arrow, .custom-yd-fold-arrow") : null;
      if (arrowEl && arrowEl.parentNode === barEl && typeof barEl.insertBefore === "function") {
        barEl.insertBefore(btn, arrowEl);
      } else {
        barEl.appendChild(btn);
      }
    }
    applyFoldDefaultBtnVisual(btn, spec.label, defaultOpen);
  }
}

function parseOptionLines(text) {
  const safeText = String(text || "").replace(/<br\s*\/?>/gi, "\n").trim();
  if (!safeText) return [];
  const rawLines = safeText.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  const items = [];
  const stripTitleBold = function (s) {
    return String(s || "").trim().replace(/^(?:\*\*|__)(.+?)(?:\*\*|__)$/, function (_, inner) { return inner; }).trim();
  };

  rawLines.forEach(function (line) {
    const pm = line.match(OPTION_PREFIX_RE);
    if (pm || items.length === 0) {
      const badge = pm && pm[1] ? pm[1].toUpperCase() : String.fromCharCode(65 + items.length);
      const body = pm ? pm[2].trim() : line;
      let title = "";
      let desc = body;
      const tm = body.match(OPTION_TITLE_RE);
      if (tm) {
        title = stripTitleBold(tm[1] || tm[2] || "");
        desc = (tm[3] || "").trim();
      } else {
        const cm = body.match(OPTION_COLON_TITLE_RE);
        if (cm) {
          const cleanCandidate = stripTitleBold(cm[1]);
          if (cleanCandidate && !/^\d+$/.test(cleanCandidate)) {
            title = cleanCandidate;
            desc = cm[2].trim();
          }
        }
      }
      items.push({ badge: badge, title: title, desc: desc || title || body });
    } else {
      items[items.length - 1].desc += "\n" + line;
    }
  });
  return items;
}

function extractOptionLinesFromBody(bodyEl) {
  if (!bodyEl) return [];
  const outLines = [];

  function pushLines(lines) {
    for (let i = 0; i < lines.length; i++) {
      const trimmed = String(lines[i] || "").trim();
      if (trimmed) outLines.push(trimmed);
    }
  }

  function walkContainer(container) {
    const kids = container.childNodes || [];
    let inlineBuf = "";
    function flushInline() {
      if (inlineBuf) {
        pushLines(inlineBuf.split(/\r?\n/));
        inlineBuf = "";
      }
    }
    for (let i = 0; i < kids.length; i++) {
      const node = kids[i];
      if (!node) continue;
      if (node.nodeType === 3) {
        inlineBuf += String(node.nodeValue || "");
        continue;
      }
      if (node.nodeType !== 1) continue;
      const tag = String(node.tagName || "").toUpperCase();
      if (tag === "BR") {
        inlineBuf += "\n";
        continue;
      }
      if (LIST_CONTAINER_TAGS[tag]) {
        flushInline();
        const startAttr = tag === "OL" ? Number(node.getAttribute && node.getAttribute("start")) : NaN;
        const startNum = isFinite(startAttr) && startAttr > 0 ? Math.floor(startAttr) : 1;
        const liNodes = node.children || node.childNodes || [];
        let liIdx = 0;
        for (let j = 0; j < liNodes.length; j++) {
          const ch = liNodes[j];
          if (!ch || ch.nodeType !== 1 || String(ch.tagName || "").toUpperCase() !== "LI") continue;
          const liLines = extractLogicalLines(ch).map(function (ln) { return ln.trim(); }).filter(Boolean);
          if (liLines.length) {
            if (!OPTION_PREFIX_RE.test(liLines[0])) {
              liLines[0] = (tag === "OL" ? ((startNum + liIdx) + ". ") : "- ") + liLines[0];
            }
            pushLines(liLines);
          }
          liIdx += 1;
        }
        continue;
      }
      if (BLOCK_TAGS[tag]) {
        flushInline();
        const hasChildList = Boolean(node.querySelector && node.querySelector("ol, ul"));
        if (hasChildList) {
          walkContainer(node);
        } else {
          pushLines(extractLogicalLines(node));
        }
        continue;
      }
      inlineBuf += String(node.textContent || "");
    }
    flushInline();
  }

  walkContainer(bodyEl);
  return outLines;
}

function findDirectOptionsBody(cardEl) {
  const kids = cardEl ? cardEl.children : null;
  if (kids && kids.length) {
    for (let i = 0; i < kids.length; i++) {
      const ch = kids[i];
      if (ch && ch.classList && (ch.classList.contains("yd-opt-body") || ch.classList.contains("custom-yd-opt-body"))) {
        return ch;
      }
    }
  }
  return cardEl && cardEl.querySelector ? cardEl.querySelector(".yd-opt-body, .custom-yd-opt-body") : null;
}

function applyModeButtonsInCard(cardEl, mode) {
  const safeMode = mode === "send" ? "send" : "fill";
  const btns = cardEl && cardEl.querySelectorAll ? cardEl.querySelectorAll(".yd-mode-btn") : [];
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i];
    const active = (b.getAttribute("data-mode") || "fill") === safeMode;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  }
}

function syncOptionsModeState(hd, nextMode, rootEl) {
  const scope = resolveEnhanceScope(hd, rootEl);
  if (!scope || !scope.querySelectorAll) return;
  const safeMode = nextMode === "send" ? "send" : "fill";
  const cards = scope.querySelectorAll(OPT_CARD_SELECTOR_ALL);
  for (let i = 0; i < cards.length; i++) {
    applyModeButtonsInCard(cards[i], safeMode);
  }
}

function isHistoricalOptionCard(cardEl, hd) {
  if (!cardEl || !hd) return false;
  const mesEl = typeof cardEl.closest === "function" ? cardEl.closest(".mes[mesid]") : null;
  if (!mesEl) return false;
  const chatEl = hd.getElementById ? hd.getElementById("chat") : (hd.querySelector ? hd.querySelector("#chat") : null);
  if (!chatEl) return false;
  let cur = chatEl.lastElementChild;
  while (cur && !(cur.classList && cur.classList.contains("mes") && cur.hasAttribute && cur.hasAttribute("mesid"))) {
    cur = cur.previousElementSibling;
  }
  return Boolean(cur && cur !== mesEl);
}

function writeComposer(hd, ta, value) {
  const EventCtor = (hd && hd.defaultView && hd.defaultView.Event) || (typeof Event !== "undefined" ? Event : null);
  ta.value = value;
  if (EventCtor && typeof ta.dispatchEvent === "function") {
    ta.dispatchEvent(new EventCtor("input", { bubbles: true }));
    ta.dispatchEvent(new EventCtor("change", { bubbles: true }));
  }
  if (typeof ta.focus === "function") ta.focus();
}

function stopSummaryToggle(ev) {
  if (!ev) return;
  if (typeof ev.preventDefault === "function") ev.preventDefault();
  if (typeof ev.stopPropagation === "function") ev.stopPropagation();
}

function enhanceOptionsCards(hd, rootEl, opts) {
  const scope = resolveEnhanceScope(hd, rootEl);
  if (!scope || !scope.querySelectorAll) return;
  const o = opts && typeof opts === "object" ? opts : {};
  const getMode = typeof o.getMode === "function" ? o.getMode : function () { return "fill"; };
  const onModeChange = typeof o.onModeChange === "function" ? o.onModeChange : null;
  const cards = scope.querySelectorAll(OPT_CARD_SELECTOR);
  if (!cards.length) return;

  const initialMode = getMode() === "send" ? "send" : "fill";
  const hostWin = (hd && hd.defaultView) || (typeof window !== "undefined" ? window : null);
  const hostNav = (hostWin && hostWin.navigator) || (typeof navigator !== "undefined" ? navigator : null);

  for (let i = 0; i < cards.length; i++) {
    const cardEl = cards[i];
    if (!cardEl || cardEl.getAttribute("data-yd-opt-enhanced") === "1") continue;
    cardEl.setAttribute("data-yd-opt-enhanced", "1");

    const bodyEl = findDirectOptionsBody(cardEl);
    if (!bodyEl) continue;
    const rawLines = extractOptionLinesFromBody(bodyEl);
    const parsedItems = parseOptionLines(rawLines.join("\n"));

    let toastTimer = null;
    const toastEl = hd.createElement("div");
    toastEl.className = "yd-opt-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    function showCardToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add("show");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.classList.remove("show");
      }, 2400);
    }

    const barEl = findDirectFoldBar(cardEl);
    if (barEl) {
      let countEl = barEl.querySelector ? barEl.querySelector(".yd-opt-count") : null;
      if (!countEl) {
        countEl = hd.createElement("span");
        countEl.className = "yd-opt-count";
        const titleEl = barEl.querySelector ? barEl.querySelector(".yd-fold-title, .custom-yd-fold-title") : null;
        if (titleEl && titleEl.parentNode === barEl && typeof barEl.insertBefore === "function") {
          barEl.insertBefore(countEl, titleEl.nextSibling);
        } else {
          barEl.appendChild(countEl);
        }
      }
      countEl.textContent = parsedItems.length + " 项";

      let modesEl = barEl.querySelector ? barEl.querySelector(".yd-opt-modes") : null;
      if (!modesEl) {
        modesEl = hd.createElement("div");
        modesEl.className = "yd-opt-modes";
        modesEl.setAttribute("role", "group");
        modesEl.setAttribute("aria-label", "输入模式");
        modesEl.addEventListener("click", stopSummaryToggle);

        [
          { mode: "fill", label: "填入", title: "填入输入框（已有草稿时换行追加）" },
          { mode: "send", label: "发送", title: "清空输入框后立即填入并发送" },
        ].forEach(function (spec) {
          const mBtn = hd.createElement("button");
          mBtn.type = "button";
          mBtn.className = "yd-mode-btn";
          mBtn.setAttribute("data-mode", spec.mode);
          mBtn.title = spec.title;
          mBtn.textContent = spec.label;
          mBtn.addEventListener("click", function (ev) {
            stopSummaryToggle(ev);
            if (onModeChange) {
              onModeChange(spec.mode);
            } else {
              syncOptionsModeState(hd, spec.mode, null);
            }
          });
          modesEl.appendChild(mBtn);
        });

        let controlsEl = barEl.querySelector ? barEl.querySelector(".yd-opt-controls") : null;
        if (!controlsEl) {
          controlsEl = hd.createElement("span");
          controlsEl.className = "yd-opt-controls";
          barEl.appendChild(controlsEl);
        }
        controlsEl.appendChild(modesEl);
        const foldDefaultEl = barEl.querySelector ? barEl.querySelector(".yd-fold-default-btn") : null;
        if (foldDefaultEl) controlsEl.appendChild(foldDefaultEl);
        const foldArrowEl = barEl.querySelector ? barEl.querySelector(".yd-fold-arrow, .custom-yd-fold-arrow") : null;
        if (foldArrowEl) controlsEl.appendChild(foldArrowEl);
      }
      applyModeButtonsInCard(cardEl, initialMode);
    }

    const listEl = hd.createElement("div");
    listEl.className = "yd-opt-list";
    let pickedBtn = null;

    if (parsedItems.length > 0) {
      parsedItems.forEach(function (item) {
        const fillText = item.desc;
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-opt-item";

        const topRow = hd.createElement("div");
        topRow.className = "yd-opt-item-top";

        const badgeEl = hd.createElement("span");
        badgeEl.className = "yd-opt-badge";
        badgeEl.textContent = item.badge;
        topRow.appendChild(badgeEl);

        if (item.title) {
          const labelEl = hd.createElement("span");
          labelEl.className = "yd-opt-label";
          labelEl.textContent = item.title;
          topRow.appendChild(labelEl);
        }

        const descEl = hd.createElement("div");
        descEl.className = "yd-opt-desc";
        descEl.textContent = item.desc;

        btn.appendChild(topRow);
        btn.appendChild(descEl);

        btn.addEventListener("click", function () {
          if (pickedBtn && pickedBtn !== btn) pickedBtn.classList.remove("is-picked");
          pickedBtn = btn;
          btn.classList.add("is-picked");

          const ta = hd.querySelector ? hd.querySelector("#send_textarea") : null;
          const sendBtn = hd.querySelector ? hd.querySelector("#send_but") : null;
          const curMode = getMode() === "send" ? "send" : "fill";

          if (ta) {
            const histBlocked = curMode === "send" && isHistoricalOptionCard(cardEl, hd);
            if (curMode === "send" && !histBlocked) {
              const now = Date.now();
              if (now - lastOptionSendAt < 800) {
                showCardToast("操作过快，请稍候再试");
                return;
              }
              writeComposer(hd, ta, fillText);
              const sendReady = sendBtn && !sendBtn.disabled && sendBtn.offsetParent !== null && sendBtn.getAttribute("aria-disabled") !== "true";
              if (sendReady) {
                lastOptionSendAt = now;
                sendBtn.click();
                showCardToast("已直接发送");
              } else {
                showCardToast("发送按钮不可用，已填入输入框");
              }
            } else {
              const rawDraft = String(ta.value || "");
              const existingDraft = rawDraft.trim();
              const appended = existingDraft.length > 0;
              if (appended && existingDraft.charAt(0) === "/") {
                showCardToast("输入框内已有酒馆命令，请先处理后再填入");
                return;
              }
              writeComposer(hd, ta, appended ? (rawDraft.replace(/\s+$/, "") + "\n" + fillText) : fillText);
              showCardToast(histBlocked
                ? (appended ? "历史楼层仅追加至输入框" : "历史楼层仅填入输入框")
                : (appended ? "已追加至输入框" : "已填入输入框"));
            }
          } else if (hostNav && hostNav.clipboard && typeof hostNav.clipboard.writeText === "function") {
            hostNav.clipboard.writeText(fillText).then(function () {
              showCardToast("已复制选项内容");
            }).catch(function () {
              showCardToast("未找到酒馆输入框，请长按复制文本");
            });
          } else {
            showCardToast("未找到酒馆输入框，请手动复制文本");
          }
        });

        listEl.appendChild(btn);
      });
    } else {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-opt-empty";
      emptyEl.textContent = "未识别到有效选项，请检查原始输出。";
      listEl.appendChild(emptyEl);
    }

    bodyEl.innerHTML = "";
    bodyEl.appendChild(listEl);
    cardEl.appendChild(toastEl);
  }
}

export { enhanceSceneCards, enhanceNotesCards, enhanceMemoryCards, enhanceFoldableCards, syncFoldableCardsState, parseOptionLines, enhanceOptionsCards, syncOptionsModeState };
