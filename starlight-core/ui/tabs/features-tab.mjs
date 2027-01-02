/**
 * Pure renderer for the Features tab (`功能列表`).
 *
 * ZERO `node:*` imports. ZERO DOM globals required.
 */

import { escapeHtml } from "../panel-styles.mjs";

function isOptionActive(group, mod, snap) {
  const cfg = snap.config;
  if (group.id === "core_rules") return cfg.mode === mod.option_key;
  if (group.id === "core_task") return cfg.task === mod.option_key;
  if (group.id === "memory") return Boolean(cfg.memory?.[mod.option_key]);
  if (group.id === "output_features") return Boolean(cfg.output_features?.[mod.option_key]);
  if (group.id === "cot_main") {
    return mod.logical_key === cfg.selections.cot_main && mod.requires_mode === cfg.mode;
  }
  const val = cfg.selections[group.id];
  if (group.selection === "multi") return Array.isArray(val) && val.includes(mod.option_key);
  return val === mod.option_key;
}

export function renderFeaturesTab(manifest, snap) {
  const mode = snap.config.mode;
  const profiles = snap.featureProfiles || [];
  const curProf = snap.config.feature_profile || "";
  const builtinIds = snap.builtinFeatureProfileIds || [];

  const profileOptions = profiles
    .map(
      (p) =>
        `<option value="${escapeHtml(p.id)}" ${p.id === curProf ? "selected" : ""}>${escapeHtml(p.label)}</option>`
    )
    .join("");

  const profileBar = `
    <div class="sl-profile-bar">
      <div class="sl-profile-row">
        <select class="sl-select" data-action="select-feature-profile">
          <option value="">（自定义 / 未选中方案）</option>
          ${profileOptions}
        </select>
        <button class="sl-btn is-primary sl-btn-sm" data-action="apply-feature-profile">应用</button>
        <button class="sl-btn sl-btn-sm" data-action="save-feature-profile">保存</button>
        <button class="sl-btn sl-btn-sm" data-action="new-feature-profile">新增</button>
        ${
          curProf && !builtinIds.includes(curProf)
            ? `<button class="sl-btn is-danger sl-btn-sm" data-action="delete-feature-profile">删</button>`
            : ""
        }
      </div>
    </div>
  `;

  const groupById = new Map((manifest.groups || []).map((g) => [g.id, g]));
  const modulesByGroup = new Map();
  for (const m of manifest.modules || []) {
    if (!modulesByGroup.has(m.group)) modulesByGroup.set(m.group, []);
    modulesByGroup.get(m.group).push(m);
  }

  const categoriesHtml = (manifest.ui?.categories || [])
    .map((cat) => {
      const expanded = Boolean(snap.uiPrefs?.expandedCategories?.[cat.key]);
      const groupsHtml = cat.groups
        .map((gid) => {
          const g = groupById.get(gid);
          if (!g) return "";
          if (g.requires_mode && g.requires_mode !== mode) return "";
          const mods = (modulesByGroup.get(gid) || []).filter(
            (m) => !m.requires_mode || m.requires_mode === mode
          );
          const badgeText = g.selection === "multi" ? "多选" : g.required ? "单选·必选" : "单选·可关";
          const chips = mods
            .map((m) => {
              const active = isOptionActive(g, m, snap);
              const val = g.id === "cot_main" ? m.logical_key : m.option_key;
              return `<button class="sl-chip ${active ? "is-active" : ""}" title="${escapeHtml(m.tooltip || "")}" data-action="toggle-option" data-group="${escapeHtml(g.id)}" data-selection="${escapeHtml(g.selection)}" data-required="${g.required ? "1" : "0"}" data-value="${escapeHtml(val)}">${escapeHtml(m.label)}</button>`;
            })
            .join("");
          return `
            <div class="sl-group">
              <div class="sl-group-head">
                <span class="sl-group-label">${escapeHtml(g.label)}</span>
                <span class="sl-badge ${g.required ? "is-required" : ""}">${badgeText}</span>
                <button class="sl-help-btn" data-action="open-help" data-group="${escapeHtml(g.id)}" aria-label="帮助">?</button>
              </div>
              <div class="sl-chips">${chips}</div>
            </div>
          `;
        })
        .join("");

      return `
        <div class="sl-cat">
          <button class="sl-cat-header" data-action="toggle-cat" data-cat="${escapeHtml(cat.key)}">
            <span>${escapeHtml(cat.label)}</span>
            <span>${expanded ? "▾" : "▸"}</span>
          </button>
          ${expanded ? `<div class="sl-cat-body">${groupsHtml}</div>` : ""}
        </div>
      `;
    })
    .join("");

  return profileBar + categoriesHtml;
}
