/**
 * Pure renderer for the Model Parameters tab (`模型参数`).
 *
 * ZERO `node:*` imports. ZERO DOM globals required.
 */

import { escapeHtml } from "../panel-styles.mjs";

const DEFAULT_EFFORTS = [
  { value: "auto", label: "auto" },
  { value: "low", label: "low" },
  { value: "medium", label: "medium" },
  { value: "high", label: "high" },
  { value: "max", label: "max" },
];

export function renderParamsTab(manifest, snap) {
  const p = snap.modelParams;
  const efforts = manifest.ui?.reasoning_effort_options || DEFAULT_EFFORTS;
  const profileOptions = (snap.paramProfiles || [])
    .map(
      (pr) =>
        `<option value="${escapeHtml(pr.id)}" ${pr.id === snap.config.param_profile ? "selected" : ""}>${escapeHtml(pr.label)}${pr.badge ? ` (${escapeHtml(pr.badge)})` : ""}</option>`
    )
    .join("");

  const effortButtons = efforts
    .map(
      (e) =>
        `<button class="sl-chip ${p.reasoning_effort === e.value ? "is-active" : ""}" data-action="set-param" data-key="reasoning_effort" data-value="${escapeHtml(e.value)}">${escapeHtml(e.label)}</button>`
    )
    .join("");

  return `
    <div class="sl-profile-bar">
      <div class="sl-profile-row">
        <select class="sl-select" data-action="select-param-profile">${profileOptions}</select>
        <button class="sl-btn is-primary sl-btn-sm" data-action="apply-param-profile">应用</button>
      </div>
    </div>
    <div class="sl-card">
      <div class="sl-card-title"><span>推理参数</span></div>
      <div class="sl-field">
        <span class="sl-field-label">思考深度</span>
        <div class="sl-effort-bar">${effortButtons}</div>
      </div>
      <div class="sl-grid-2">
        <label class="sl-field"><span class="sl-field-label">最大回复长度 (tokens)</span><input class="sl-input" type="number" data-action="input-param" data-key="max_completion_tokens" value="${p.max_completion_tokens}"></label>
        <label class="sl-field"><span class="sl-field-label">最大上下文 (tokens)</span><input class="sl-input" type="number" data-action="input-param" data-key="max_context_tokens" value="${p.max_context_tokens}"></label>
      </div>
      <label class="sl-row"><span>返回思考内容</span><input type="checkbox" data-action="check-param" data-key="request_thoughts" ${p.request_thoughts ? "checked" : ""}></label>
      <label class="sl-row"><span>流式输出</span><input type="checkbox" data-action="check-param" data-key="stream" ${p.stream ? "checked" : ""}></label>
    </div>
    <div class="sl-card">
      <div class="sl-card-title"><span>核心采样</span></div>
      <div class="sl-field">
        <div class="sl-row"><span>温度 (Temperature)</span><strong>${p.temperature}</strong></div>
        <input type="range" min="0" max="2" step="0.05" data-action="range-param" data-key="temperature" value="${p.temperature}">
      </div>
      <div class="sl-field">
        <div class="sl-row"><span>Top-P</span><strong>${p.top_p}</strong></div>
        <input type="range" min="0" max="1" step="0.01" data-action="range-param" data-key="top_p" value="${p.top_p}">
      </div>
    </div>
    <div class="sl-card">
      <div class="sl-card-title">
        <span>高级采样与惩罚</span>
        <button class="sl-btn sl-btn-sm" data-action="reset-penalties">清零惩罚项</button>
      </div>
      <div class="sl-grid-2">
        <label class="sl-field"><span class="sl-field-label">Top-K</span><input class="sl-input" type="number" step="1" data-action="input-param" data-key="top_k" value="${p.top_k}"></label>
        <label class="sl-field"><span class="sl-field-label">Min-P</span><input class="sl-input" type="number" step="0.01" data-action="input-param" data-key="min_p" value="${p.min_p}"></label>
        <label class="sl-field"><span class="sl-field-label">Top-A</span><input class="sl-input" type="number" step="0.01" data-action="input-param" data-key="top_a" value="${p.top_a}"></label>
        <label class="sl-field"><span class="sl-field-label">频率惩罚</span><input class="sl-input" type="number" step="0.05" data-action="input-param" data-key="frequency_penalty" value="${p.frequency_penalty}"></label>
        <label class="sl-field"><span class="sl-field-label">存在惩罚</span><input class="sl-input" type="number" step="0.05" data-action="input-param" data-key="presence_penalty" value="${p.presence_penalty}"></label>
        <label class="sl-field"><span class="sl-field-label">重复惩罚</span><input class="sl-input" type="number" step="0.01" data-action="input-param" data-key="repetition_penalty" value="${p.repetition_penalty}"></label>
      </div>
    </div>
  `;
}
