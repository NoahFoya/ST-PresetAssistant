/**
 * Pure renderer for the Appearance Settings tab (`外观设置`).
 *
 * ZERO `node:*` imports. ZERO DOM globals required.
 */

import { escapeHtml } from "../panel-styles.mjs";

export function renderAppearanceTab(manifest, snap) {
  const prefs = snap.uiPrefs;
  const swatches = (manifest.ui?.color_swatches || [])
    .map(
      (sw) =>
        `<button class="sl-swatch ${prefs.accent.toLowerCase() === sw.hex.toLowerCase() ? "is-active" : ""}" style="background:${sw.hex}" title="${escapeHtml(sw.name)}" data-action="set-accent" data-value="${sw.hex}"></button>`
    )
    .join("");

  const sizePresets = (manifest.ui?.panel_size_presets || [])
    .map(
      (sp) =>
        `<button class="sl-chip ${prefs.panelWidth === sp.width && prefs.panelHeight === sp.height ? "is-active" : ""}" data-action="set-size" data-w="${sp.width}" data-h="${sp.height}">${escapeHtml(sp.label)} (${sp.width}×${sp.height})</button>`
    )
    .join("");

  return `
    <div class="sl-card">
      <div class="sl-card-title"><span>面板主题色</span></div>
      <div class="sl-swatches">
        ${swatches}
        <input type="color" data-action="pick-accent" value="${escapeHtml(prefs.accent)}" title="自定义颜色">
      </div>
    </div>
    <div class="sl-card">
      <div class="sl-card-title"><span>桌面端面板尺寸</span></div>
      <div class="sl-chips">${sizePresets}</div>
      <div class="sl-grid-2">
        <label class="sl-field"><span class="sl-field-label">宽度 (320-800)</span><input class="sl-input" type="number" min="320" max="800" data-action="input-size" data-key="panelWidth" value="${prefs.panelWidth}"></label>
        <label class="sl-field"><span class="sl-field-label">高度 (380-1000)</span><input class="sl-input" type="number" min="380" max="1000" data-action="input-size" data-key="panelHeight" value="${prefs.panelHeight}"></label>
      </div>
    </div>
    <div class="sl-card">
      <label class="sl-row"><span>悬浮球贴边半隐藏</span><input type="checkbox" data-action="toggle-edge-peek" ${prefs.edgePeek ? "checked" : ""}></label>
    </div>
    <div class="sl-card">
      <div class="sl-row">
        <span>恢复出厂默认配置（保留记忆）</span>
        <button class="sl-btn is-danger sl-btn-sm" data-action="reset-defaults">恢复默认</button>
      </div>
    </div>
  `;
}
