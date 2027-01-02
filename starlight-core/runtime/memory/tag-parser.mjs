/**
 * Reasoning tag sanitizer, native thought stripper, and structured protocol tag parser.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

import { applyNoteOperations } from "./notes.mjs";
import { ensureMemoryStore, normalizeKeywords, recordSceneState, recordTurn } from "./store.mjs";

const NATIVE_THOUGHT_TAGS = [
  "think",
  "thinking",
  "thought",
  "reasoning",
  "scratchpad",
  "antThinking",
];

const PROTOCOL_TAGS = [
  "draft",
  "scene",
  "update_notes",
  "summary",
  "recap",
  "options",
  "notes",
];

const ALLOWED_INNER_TAGS = new Set(["br", "hr"]);

/**
 * Pre-write sanitizer: convert unexpected XML/HTML tags inside closed `<draft>`
 * and native reasoning blocks into inline backticks, preserving `<br>/<hr>` and code spans/fences.
 */
export function sanitizeReasoningTags(text) {
  if (!text) return "";
  const allTags = ["draft", ...NATIVE_THOUGHT_TAGS];
  const blockRe = new RegExp(`(<(${allTags.join("|")})\\b[^>]*>)([\\s\\S]*?)(<\\/\\2>)`, "gi");

  return String(text).replace(blockRe, (_match, openTag, _tagName, inner, closeTag) => {
    const protectedChunks = [];
    const stash = (segment) => {
      const token = `\u0000SLCODE${protectedChunks.length}\u0000`;
      protectedChunks.push(segment);
      return token;
    };

    let masked = inner.replace(/```[\s\S]*?```/g, stash);
    masked = masked.replace(/~~~[\s\S]*?~~~/g, stash);
    masked = masked.replace(/`[^`\n]*`/g, stash);

    masked = masked.replace(/<!--[\s\S]*?-->/g, (m) => `\`${m.replaceAll("`", "'")}\``);
    masked = masked.replace(/<\/?([a-zA-Z][\w:-]*)(?:\s[^<>]*)?\/?>/g, (m, name) => {
      if (ALLOWED_INNER_TAGS.has(String(name).toLowerCase())) return m;
      return `\`${m}\``;
    });

    const restored = masked.replace(/\u0000SLCODE(\d+)\u0000/g, (_m, idx) => protectedChunks[Number(idx)]);
    return `${openTag}${restored}${closeTag}`;
  });
}

/**
 * Strip native thought blocks (`<think>`, `<thinking>`, `<thought>`, `<reasoning>`, `<scratchpad>`, `<antThinking>`).
 */
export function stripNativeThoughts(text) {
  if (!text) return "";
  const tags = NATIVE_THOUGHT_TAGS.join("|");
  const re = new RegExp(`<(${tags})\\b[^>]*>[\\s\\S]*?<\\/\\1>`, "gi");
  return String(text).replace(re, "").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Strip all protocol XML blocks (`<draft>`, `<scene>`, `<update_notes>`, `<summary>`, `<recap>`, `<options>`, `<notes>`).
 */
export function stripProtocolTags(text) {
  if (!text) return "";
  let out = stripNativeThoughts(text);
  const tags = PROTOCOL_TAGS.join("|");
  const re = new RegExp(`<(${tags})\\b[^>]*>[\\s\\S]*?<\\/\\1>`, "gi");
  out = out.replace(re, "");
  const openFragRe = new RegExp(`<(${tags})\\b[^>]*>[\\s\\S]*$`, "gi");
  out = out.replace(openFragRe, "");
  out = out.replaceAll("</ToBeContinue>", "");
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

function parseNotesBlock(blockText) {
  const ops = [];
  const lines = String(blockText || "").replace(/\r\n/g, "\n").split("\n");
  let current = null;

  const flush = () => {
    if (!current) return;
    if (current.op === "delete") {
      ops.push({ op: "delete", id: current.id });
    } else {
      const bodyLines = [...current.lines];
      let keywords;
      while (bodyLines.length > 0 && bodyLines[0].trim() === "") bodyLines.shift();
      if (bodyLines.length > 0) {
        const kwMatch = /^关键词\s*[：:]\s*(.*)$/.exec(bodyLines[0].trim());
        if (kwMatch) {
          keywords = kwMatch[1].trim() ? normalizeKeywords(kwMatch[1]) : [];
          bodyLines.shift();
        }
      }
      const text = bodyLines.join("\n").trim();
      const entry = { op: current.op, text };
      if (current.id !== undefined) entry.id = current.id;
      if (keywords !== undefined) entry.keywords = keywords;
      ops.push(entry);
    }
    current = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^\[新增\]$/.test(line)) {
      flush();
      current = { op: "add", lines: [] };
    } else {
      const modMatch = /^\[修改\|#?(\d+)\]$/.exec(line);
      const delMatch = /^\[删除\|#?(\d+)\]$/.exec(line);
      if (modMatch) {
        flush();
        current = { op: "modify", id: Number(modMatch[1]), lines: [] };
      } else if (delMatch) {
        flush();
        current = { op: "delete", id: Number(delMatch[1]), lines: [] };
      } else if (current) {
        current.lines.push(rawLine);
      }
    }
  }
  flush();
  return ops;
}

function parseSceneLine(content) {
  const parts = String(content || "").split(/[｜|]/).map((p) => p.trim());
  const chars = (parts[2] || "")
    .split(/[、,，]/)
    .map((c) => c.trim())
    .filter(Boolean);
  return {
    time: parts[0] || "",
    location: parts[1] || "",
    present_characters: chars,
    raw: String(content || "").trim(),
  };
}

function parseSummaryBlock(blockText) {
  const lines = String(blockText || "").replace(/\r\n/g, "\n").split("\n").map((l) => l.trim());
  while (lines.length > 0 && !lines[0]) lines.shift();
  let keywords = [];
  if (lines.length > 0) {
    const kwMatch = /^关键词\s*[：:]\s*(.*)$/.exec(lines[0]);
    if (kwMatch) {
      keywords = normalizeKeywords(kwMatch[1]);
      lines.shift();
    }
  }
  return {
    keywords,
    text: lines.join("\n").trim(),
    knowledge_boundaries: "",
  };
}

function parseOptionsBlock(blockText) {
  const options = [];
  const lines = String(blockText || "").replace(/\r\n/g, "\n").split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const m = /^([A-F])[.、)）]\s*([^：:]+)[：:]\s*(.+)$/.exec(line);
    if (m) {
      options.push({ id: m[1], title: m[2].trim(), action: m[3].trim() });
    }
  }
  return options;
}

/**
 * Parse structured tags (`<draft>/<scene>/<update_notes>/<summary>/<options>`)
 * from a model reply and optionally persist them through the guarded v3 state machine.
 */
export function parseStructuredTags(rawText, options = {}) {
  const { store = null, turnId = null, userInput = "", applyToStore = null } = options;
  const shouldApply = applyToStore !== null ? Boolean(applyToStore) : Boolean(store);
  const sanitized = sanitizeReasoningTags(String(rawText || ""));
  const withoutNative = stripNativeThoughts(sanitized);

  const drafts = [];
  for (const m of withoutNative.matchAll(/<draft\b[^>]*>([\s\S]*?)<\/draft>/gi)) {
    drafts.push(m[1].trim());
  }

  const scenes = [];
  for (const m of withoutNative.matchAll(/<scene\b[^>]*>([\s\S]*?)<\/scene>/gi)) {
    scenes.push(parseSceneLine(m[1]));
  }

  const noteOps = [];
  for (const m of withoutNative.matchAll(/<update_notes\b[^>]*>([\s\S]*?)<\/update_notes>/gi)) {
    noteOps.push(...parseNotesBlock(m[1]));
  }

  let summary = null;
  for (const m of withoutNative.matchAll(/<summary\b[^>]*>([\s\S]*?)<\/summary>/gi)) {
    summary = parseSummaryBlock(m[1]);
  }

  let storyOptions = [];
  for (const m of withoutNative.matchAll(/<options\b[^>]*>([\s\S]*?)<\/options>/gi)) {
    storyOptions = parseOptionsBlock(m[1]);
  }

  const narrative = stripProtocolTags(withoutNative);

  let updatedStore = store ? ensureMemoryStore(store) : null;
  let noteResult = null;
  if (shouldApply && updatedStore) {
    const effectiveTurnId =
      turnId ??
      updatedStore.turns.reduce((max, t) => Math.max(max, Number(t.turn_id) || 0), 0) + 1;

    updatedStore = recordTurn(updatedStore, {
      turn_id: effectiveTurnId,
      user_input: userInput,
      narrative,
      summary,
    }).store;

    for (const sc of scenes) {
      updatedStore = recordSceneState(updatedStore, { ...sc, turn_id: effectiveTurnId }).store;
    }

    if (noteOps.length > 0) {
      noteResult = applyNoteOperations(updatedStore, noteOps, {
        source: "tag",
        turnId: effectiveTurnId,
      });
      updatedStore = noteResult.store;
    }
  }

  return {
    narrative,
    draft: drafts.join("\n\n"),
    scenes,
    note_ops: noteOps,
    summary,
    options: storyOptions,
    store: updatedStore,
    note_result: noteResult,
  };
}
