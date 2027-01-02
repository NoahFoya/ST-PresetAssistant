/**
 * Shared Shadow DOM style string, WCAG contrast calculator, and HTML escaping helpers
 * for `<starlight-floating-panel>` and its pure tab renderers.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

export const INLINE_CSS = `
:host{--sl-accent:#c69352;--sl-accent-fg:#141210;--sl-bg:rgba(20,22,28,.90);--sl-surface:rgba(255,255,255,.06);--sl-surface-hover:rgba(255,255,255,.11);--sl-border:rgba(255,255,255,.12);--sl-text:#f3f4f6;--sl-muted:rgba(243,244,246,.62);--sl-warn:#f59e0b;--sl-danger:#ef4444;--sl-panel-width:420px;--sl-panel-height:620px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;font-size:13px;line-height:1.45;color:var(--sl-text);position:fixed;inset:0;pointer-events:none;z-index:99990}
*,*::before,*::after{box-sizing:border-box}
.sl-fab{position:fixed;width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.28),transparent 55%),var(--sl-accent);color:var(--sl-accent-fg);box-shadow:0 8px 24px rgba(0,0,0,.36);display:inline-flex;align-items:center;justify-content:center;font-size:20px;cursor:grab;user-select:none;touch-action:none;pointer-events:auto;transition:transform .2s ease,opacity .2s ease;z-index:99992}
.sl-fab.is-left{left:16px}.sl-fab.is-right{right:16px}
.sl-fab.is-dragging{cursor:grabbing;transition:none;transform:scale(1.08);opacity:1}
.sl-fab.is-edge-peek.is-right{transform:translateX(26px);opacity:.72}
.sl-fab.is-edge-peek.is-left{transform:translateX(-26px);opacity:.72}
.sl-fab.is-edge-peek:hover{transform:translateX(0);opacity:1}
.sl-fab.is-task-warn::after{content:"";position:absolute;top:2px;right:2px;width:11px;height:11px;border-radius:50%;background:var(--sl-warn);border:2px solid #15171c}
.sl-panel{position:fixed;width:min(var(--sl-panel-width),calc(100vw - 24px));height:min(var(--sl-panel-height),calc(100vh - 24px));right:16px;bottom:72px;display:flex;flex-direction:column;background:var(--sl-bg);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--sl-border);border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.5);overflow:hidden;pointer-events:auto;z-index:99991}
.sl-panel.is-left{left:16px;right:auto}.sl-panel.is-hidden{display:none}
.sl-header{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 10px;border-bottom:1px dashed var(--sl-border);background:linear-gradient(135deg,color-mix(in srgb,var(--sl-accent) 22%,transparent),transparent 65%)}
.sl-brand{display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px}
.sl-brand-dot{width:8px;height:8px;border-radius:50%;background:var(--sl-accent)}
.sl-task-pill{font-size:11px;padding:2px 7px;border-radius:999px;background:rgba(245,158,11,.18);color:#fbbf24;border:1px solid rgba(245,158,11,.35)}
.sl-header-actions{display:flex;align-items:center;gap:6px}
.sl-icon-btn{width:28px;height:28px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--sl-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:14px}
.sl-icon-btn:hover{background:var(--sl-surface-hover);color:var(--sl-text)}
.sl-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:8px 10px;border-bottom:1px solid var(--sl-border)}
.sl-tab{border:0;border-radius:8px;padding:6px 4px;background:transparent;color:var(--sl-muted);font-size:12px;font-weight:500;cursor:pointer}
.sl-tab:hover{background:var(--sl-surface);color:var(--sl-text)}
.sl-tab.is-active{background:var(--sl-accent);color:var(--sl-accent-fg);font-weight:600}
.sl-body{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px}
.sl-profile-bar{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:10px;background:var(--sl-surface);border:1px solid var(--sl-border)}
.sl-profile-row{display:flex;align-items:center;gap:6px}
.sl-select,.sl-input,.sl-textarea{background:rgba(0,0,0,.28);color:var(--sl-text);border:1px solid var(--sl-border);border-radius:8px;padding:5px 8px;font-size:12px;font-family:inherit;outline:none}
.sl-select{flex:1;min-width:0}.sl-textarea{width:100%;resize:vertical;min-height:60px}
.sl-btn{border:1px solid var(--sl-border);background:var(--sl-surface);color:var(--sl-text);border-radius:8px;padding:5px 10px;font-size:12px;cursor:pointer;white-space:nowrap}
.sl-btn:hover{background:var(--sl-surface-hover)}
.sl-btn.is-primary{background:var(--sl-accent);color:var(--sl-accent-fg);border-color:transparent;font-weight:600}
.sl-btn.is-danger{border-color:rgba(239,68,68,.45);color:#fca5a5}
.sl-btn-sm{padding:3px 8px;font-size:11px}
.sl-cat{border-radius:12px;border:1px solid var(--sl-border);background:rgba(255,255,255,.03);overflow:hidden}
.sl-cat-header{width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border:0;background:transparent;color:var(--sl-text);font-weight:600;font-size:12.5px;cursor:pointer}
.sl-cat-body{padding:6px 10px 10px;display:flex;flex-direction:column;gap:10px;border-top:1px solid rgba(255,255,255,.06)}
.sl-group{display:flex;flex-direction:column;gap:6px}
.sl-group-head{display:flex;align-items:center;gap:6px}
.sl-group-label{font-size:12px;font-weight:600}
.sl-badge{font-size:10.5px;color:var(--sl-muted)}.sl-badge.is-required{color:var(--sl-accent)}
.sl-help-btn{margin-left:auto;width:18px;height:18px;border-radius:50%;border:1px solid transparent;background:transparent;color:var(--sl-muted);cursor:pointer;font-size:11px}
.sl-help-btn:hover{color:var(--sl-accent);border-color:var(--sl-accent)}
.sl-chips{display:flex;flex-wrap:wrap;gap:5px}
.sl-chip{border:1px solid var(--sl-border);background:var(--sl-surface);color:var(--sl-text);border-radius:7px;padding:4px 9px;font-size:11.5px;cursor:pointer}
.sl-chip.is-active{background:var(--sl-accent);color:var(--sl-accent-fg);border-color:transparent;font-weight:600}
.sl-card{padding:10px;border-radius:10px;background:var(--sl-surface);border:1px solid var(--sl-border);display:flex;flex-direction:column;gap:8px}
.sl-card-title{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:600}
.sl-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px}
.sl-grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.sl-field{display:flex;flex-direction:column;gap:3px}.sl-field-label{font-size:11px;color:var(--sl-muted)}
.sl-effort-bar{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.sl-subtabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:rgba(0,0,0,.2);padding:3px;border-radius:9px}
.sl-subtab{border:0;border-radius:6px;padding:5px 4px;background:transparent;color:var(--sl-muted);font-size:11.5px;cursor:pointer}
.sl-subtab.is-active{background:rgba(255,255,255,.14);color:var(--sl-text);font-weight:600}
.sl-note-item{padding:8px;border-radius:8px;background:rgba(0,0,0,.2);border:1px solid var(--sl-border);display:flex;flex-direction:column;gap:5px}
.sl-note-head{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600}
.sl-note-kw{font-size:11px;color:var(--sl-accent)}.sl-note-text{font-size:12px;white-space:pre-wrap;word-break:break-word}
.sl-divider{text-align:center;font-size:10.5px;color:var(--sl-accent);border-top:1px dashed var(--sl-accent);padding-top:4px;margin:4px 0}
.sl-swatches{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sl-swatch{width:24px;height:24px;border-radius:50%;border:2px solid transparent;cursor:pointer}
.sl-swatch.is-active{border-color:#fff;box-shadow:0 0 0 2px var(--sl-accent)}
.sl-help-popover{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;pointer-events:auto;z-index:99999;padding:16px}
.sl-help-dialog{width:min(380px,100%);max-height:75vh;overflow-y:auto;background:#1a1d24;border:1px solid var(--sl-border);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px}
.sl-help-row strong{color:var(--sl-accent)}
.sl-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:rgba(18,20,26,.96);color:var(--sl-text);border:1px solid var(--sl-accent);border-radius:999px;padding:6px 14px;font-size:12px;pointer-events:none;z-index:100000}
.sl-empty{color:var(--sl-muted);font-size:12px;text-align:center;padding:16px 8px}.sl-muted{color:var(--sl-muted);font-size:11px}
input[type="range"],input[type="checkbox"]{accent-color:var(--sl-accent)}
@media (max-width:600px){.sl-panel{inset:12px;width:auto;height:auto}.sl-grid-2{grid-template-columns:1fr}.sl-input,.sl-select,.sl-textarea{font-size:16px}}
`;

/**
 * Compute readable foreground color (dark vs light) using WCAG relative luminance.
 */
export function computeAccentForeground(hex) {
  const clean = String(hex || "#c69352").replace("#", "");
  if (clean.length !== 6) return "#141210";
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.42 ? "#141210" : "#f8fafc";
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
