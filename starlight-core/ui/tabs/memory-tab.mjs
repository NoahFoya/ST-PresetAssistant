/**
 * Pure renderer for the 3-Layer Memory tab (`三层记忆`).
 *
 * ZERO `node:*` imports. ZERO DOM globals required.
 */

import { escapeHtml } from "../panel-styles.mjs";

export function renderMemoryTab(snap, draftState = {}) {
  const sub = snap.uiPrefs?.memorySubTab || "notes";
  const store = snap.memoryStore;
  const mem = snap.config.memory;
  const noteDraft = draftState.noteDraft || "";
  const noteKwDraft = draftState.noteKwDraft || "";

  const subTabs = [
    ["notes", "笔记"],
    ["summaries", "摘要"],
    ["volumes", "总结"],
    ["settings", "设置"],
  ]
    .map(
      ([k, label]) =>
        `<button class="sl-subtab ${sub === k ? "is-active" : ""}" data-action="mem-subtab" data-sub="${k}">${label}</button>`
    )
    .join("");

  let content = "";
  if (sub === "notes") {
    const items = store.notes?.items || [];
    const notesHtml = items.length
      ? items
          .slice()
          .reverse()
          .map(
            (it) => `
              <div class="sl-note-item">
                <div class="sl-note-head">
                  <span>#${it.id}</span>
                  ${it.locked ? `<span class="sl-badge is-required">已锁定</span>` : ""}
                  ${it.archived ? `<span class="sl-badge">${it.archived_by === "ai" ? "AI已删" : "已归档"}</span>` : ""}
                  <span style="margin-left:auto;display:flex;gap:4px">
                    <button class="sl-btn sl-btn-sm" data-action="note-op" data-op="${it.locked ? "unlock" : "lock"}" data-id="${it.id}">${it.locked ? "解锁" : "锁定"}</button>
                    <button class="sl-btn sl-btn-sm" data-action="note-op" data-op="${it.archived ? "restore" : "delete"}" data-id="${it.id}">${it.archived ? "恢复" : "归档"}</button>
                  </span>
                </div>
                ${it.keywords?.length ? `<div class="sl-note-kw">关键词：${escapeHtml(it.keywords.join("、"))}</div>` : ""}
                <div class="sl-note-text">${escapeHtml(it.text)}</div>
              </div>
            `
          )
          .join("")
      : `<div class="sl-empty">暂无笔记，可在下方新增。</div>`;

    const lastHist = store.notes?.history?.length
      ? store.notes.history[store.notes.history.length - 1]
      : null;
    content = `
      <div class="sl-card">
        <div class="sl-card-title">
          <span>新增笔记</span>
          ${lastHist ? `<button class="sl-btn sl-btn-sm" data-action="note-rollback" data-seq="${lastHist.seq}">撤销上次 (#${lastHist.seq})</button>` : ""}
        </div>
        <input class="sl-input" data-role="note-kw" placeholder="可选关键词（顿号或逗号分隔）" value="${escapeHtml(noteKwDraft)}">
        <textarea class="sl-textarea" data-role="note-text" placeholder="记录长期有效事实、约定、线索或人物知情边界…">${escapeHtml(noteDraft)}</textarea>
        <button class="sl-btn is-primary sl-btn-sm" data-action="note-add">添加笔记</button>
      </div>
      ${notesHtml}
    `;
  } else if (sub === "summaries") {
    const unarchived = (store.turns || []).filter((t) => !t.volume_id);
    const keepRaw = mem.keep_raw_turns ?? 10;
    if (unarchived.length === 0) {
      content = `<div class="sl-empty">暂无未归卷轮次。</div>`;
    } else {
      content = unarchived
        .map((t, idx) => {
          const depth = unarchived.length - 1 - idx;
          const divider =
            depth === keepRaw - 1 && unarchived.length > keepRaw
              ? `<div class="sl-divider">▼ 以上发送摘要 / 以下发送近 ${keepRaw} 轮原文 ▼</div>`
              : "";
          const body = t.summary?.text
            ? escapeHtml(t.summary.text)
            : `<span class="sl-muted">（暂无摘要，远层将自动保留原文）</span>`;
          return `${divider}<div class="sl-note-item"><div class="sl-note-head"><span>第 ${t.turn_id} 轮</span><span class="sl-muted">depth=${depth}</span></div><div class="sl-note-text">${body}</div></div>`;
        })
        .join("");
    }
  } else if (sub === "volumes") {
    const vols = store.volumes || [];
    const listHtml = vols.length
      ? vols
          .map(
            (v) => `
              <div class="sl-note-item">
                <div class="sl-note-head"><span>${escapeHtml(v.title)}</span><span class="sl-muted">第 ${v.from_turn_id}-${v.to_turn_id} 轮</span></div>
                ${v.keywords?.length ? `<div class="sl-note-kw">关键词：${escapeHtml(v.keywords.join("、"))}</div>` : ""}
                <div class="sl-note-text">${escapeHtml(v.body)}</div>
                <div class="sl-muted">${escapeHtml(v.source_fingerprint)}</div>
              </div>
            `
          )
          .join("")
      : `<div class="sl-empty">暂无已归档分卷。</div>`;
    content = `
      <div class="sl-card">
        <div class="sl-row">
          <span>未归卷轮次：<strong>${(store.turns || []).filter((t) => !t.volume_id).length}</strong></span>
          <button class="sl-btn is-primary sl-btn-sm" data-action="request-volume">生成分卷总结</button>
        </div>
      </div>
      ${listHtml}
    `;
  } else {
    content = `
      <div class="sl-card">
        <label class="sl-row"><span>启用分卷总结</span><input type="checkbox" data-action="mem-toggle" data-key="volumes" ${mem.volumes ? "checked" : ""}></label>
        <label class="sl-row"><span>启用长期笔记</span><input type="checkbox" data-action="mem-toggle" data-key="notes" ${mem.notes ? "checked" : ""}></label>
        <label class="sl-row"><span>启用每轮摘要</span><input type="checkbox" data-action="mem-toggle" data-key="summary" ${mem.summary ? "checked" : ""}></label>
        <label class="sl-row"><span>达到阈值自动触发总结</span><input type="checkbox" data-action="mem-toggle" data-key="auto_volume" ${mem.auto_volume ? "checked" : ""}></label>
        <div class="sl-grid-2">
          <label class="sl-field"><span class="sl-field-label">保留正文层数</span><input class="sl-input" type="number" min="0" data-action="mem-num" data-key="keep_raw_turns" value="${mem.keep_raw_turns}"></label>
          <label class="sl-field"><span class="sl-field-label">自动总结间隔</span><input class="sl-input" type="number" min="1" data-action="mem-num" data-key="volume_batch_size" value="${mem.volume_batch_size}"></label>
        </div>
      </div>
    `;
  }

  return `<div class="sl-subtabs">${subTabs}</div>${content}`;
}
