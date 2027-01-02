/**
 * Zero-dependency native Web Component `<starlight-floating-panel>` shell.
 *
 * Delegates markup generation to cohesive pure tab renderers under `./tabs/`
 * and style/contrast utilities under `./panel-styles.mjs`.
 *
 * Supports pointer-dragging the `✨` floating ball vertically (`yRatio`) and
 * snapping cleanly to the left or right viewport edge (`side`).
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 */

import { computeAccentForeground, escapeHtml, INLINE_CSS } from "./panel-styles.mjs";
import { renderAppearanceTab } from "./tabs/appearance-tab.mjs";
import { renderFeaturesTab } from "./tabs/features-tab.mjs";
import { renderMemoryTab } from "./tabs/memory-tab.mjs";
import { renderParamsTab } from "./tabs/params-tab.mjs";

const DRAG_THRESHOLD_PX = 6;

function clampYRatio(ratio) {
  return Math.min(0.88, Math.max(0.08, Number.isFinite(ratio) ? ratio : 0.72));
}

function buildPanelElementClass(BaseElement) {
  return class StarlightFloatingPanel extends BaseElement {
    constructor() {
      super();
      this._controller = null;
      this._unsubscribe = null;
      this._open = false;
      this._helpDialog = null;
      this._toastText = "";
      this._toastTimer = null;
      this._cssLoaded = false;
      this._shadow = this.attachShadow ? this.attachShadow({ mode: "open" }) : null;
      this._styleText = INLINE_CSS;
      this._noteDraft = "";
      this._noteKwDraft = "";
      this._suppressNextClick = false;
    }

    setController(controller, options = {}) {
      if (this._unsubscribe) {
        this._unsubscribe();
        this._unsubscribe = null;
      }
      this._controller = controller;
      if (options.initialOpen !== undefined) this._open = Boolean(options.initialOpen);
      if (options.cssUrl && !this._cssLoaded && typeof fetch === "function") {
        fetch(options.cssUrl)
          .then((r) => (r.ok ? r.text() : null))
          .then((css) => {
            if (css) {
              this._styleText = css;
              this._cssLoaded = true;
              this.render();
            }
          })
          .catch(() => {});
      }
      if (controller) {
        this._unsubscribe = controller.subscribe(() => this.render());
      }
      this.render();
    }

    get open() {
      return this._open;
    }

    set open(val) {
      this._open = Boolean(val);
      this.render();
    }

    disconnectedCallback() {
      if (this._unsubscribe) this._unsubscribe();
      if (this._toastTimer) clearTimeout(this._toastTimer);
    }

    _toast(msg) {
      this._toastText = msg;
      if (this._toastTimer) clearTimeout(this._toastTimer);
      this.render();
      this._toastTimer = setTimeout(() => {
        this._toastText = "";
        this.render();
      }, 2200);
    }

    render() {
      if (!this._shadow || !this._controller) return;
      const snap = this._controller.getSnapshot();
      const prefs = snap.uiPrefs;
      const accentFg = computeAccentForeground(prefs.accent);
      const taskWarn = snap.config.task !== "continue";
      const taskHint =
        snap.config.task === "discuss" ? "剧情讨论中" : snap.config.task === "idle" ? "空载模式中" : "";

      this.style?.setProperty("--sl-accent", prefs.accent);
      this.style?.setProperty("--sl-accent-fg", accentFg);
      this.style?.setProperty("--sl-panel-width", `${prefs.panelWidth}px`);
      this.style?.setProperty("--sl-panel-height", `${prefs.panelHeight}px`);

      const sideCls = prefs.fabPos?.side === "left" ? "is-left" : "is-right";
      const peekCls = !this._open && prefs.edgePeek ? "is-edge-peek" : "";
      const topPct = Math.round(clampYRatio(prefs.fabPos?.yRatio) * 100);

      const tabs = [
        ["features", "功能列表"],
        ["params", "模型参数"],
        ["memory", "三层记忆"],
        ["appearance", "外观设置"],
      ]
        .map(
          ([k, label]) =>
            `<button class="sl-tab ${prefs.activeTab === k ? "is-active" : ""}" data-action="switch-tab" data-tab="${k}">${label}</button>`
        )
        .join("");

      const manifest = this._controller.manifest;
      let bodyHtml = "";
      if (prefs.activeTab === "features") {
        bodyHtml = renderFeaturesTab(manifest, snap);
      } else if (prefs.activeTab === "params") {
        bodyHtml = renderParamsTab(manifest, snap);
      } else if (prefs.activeTab === "memory") {
        bodyHtml = renderMemoryTab(snap, {
          noteDraft: this._noteDraft,
          noteKwDraft: this._noteKwDraft,
        });
      } else {
        bodyHtml = renderAppearanceTab(manifest, snap);
      }

      const helpHtml = this._helpDialog
        ? `
          <div class="sl-help-popover" data-action="close-help">
            <div class="sl-help-dialog" data-stop="1">
              <div class="sl-card-title">
                <span>${escapeHtml(this._helpDialog.title)}</span>
                <button class="sl-icon-btn" data-action="close-help">✕</button>
              </div>
              ${this._helpDialog.rows
                .map((r) => `<div class="sl-help-row"><strong>${escapeHtml(r.k)}：</strong>${escapeHtml(r.v)}</div>`)
                .join("")}
            </div>
          </div>
        `
        : "";

      this._shadow.innerHTML = `
        <style>${this._styleText}</style>
        <button class="sl-fab ${sideCls} ${peekCls} ${taskWarn ? "is-task-warn" : ""}" style="top:${topPct}vh" data-action="toggle-open" data-role="fab" title="Starlight 控制面板（可拖拽贴边）">✨</button>
        <aside class="sl-panel ${sideCls} ${this._open ? "" : "is-hidden"}" role="dialog" aria-label="Starlight 控制面板">
          <header class="sl-header">
            <div class="sl-brand">
              <span class="sl-brand-dot"></span>
              <span>Starlight · 星光预设</span>
              ${taskHint ? `<span class="sl-task-pill">${taskHint}</span>` : ""}
            </div>
            <div class="sl-header-actions">
              <button class="sl-icon-btn" data-action="toggle-open" aria-label="关闭">✕</button>
            </div>
          </header>
          <nav class="sl-tabs">${tabs}</nav>
          <div class="sl-body">${bodyHtml}</div>
        </aside>
        ${helpHtml}
        ${this._toastText ? `<div class="sl-toast">${escapeHtml(this._toastText)}</div>` : ""}
      `;

      this._bindEvents();
      this._bindFabDrag();
    }

    _bindFabDrag() {
      const fab = this._shadow?.querySelector('[data-role="fab"]');
      if (!fab || typeof window === "undefined") return;

      fab.addEventListener("pointerdown", (startEvt) => {
        if (startEvt.button !== 0 && startEvt.pointerType === "mouse") return;
        const startX = startEvt.clientX;
        const startY = startEvt.clientY;
        let dragging = false;
        let latestSide = this._controller?.getSnapshot().uiPrefs.fabPos?.side || "right";
        let latestRatio = clampYRatio(this._controller?.getSnapshot().uiPrefs.fabPos?.yRatio);

        fab.setPointerCapture?.(startEvt.pointerId);

        const onMove = (moveEvt) => {
          const dx = moveEvt.clientX - startX;
          const dy = moveEvt.clientY - startY;
          if (!dragging && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
            dragging = true;
            fab.classList.add("is-dragging");
            fab.classList.remove("is-edge-peek");
          }
          if (!dragging) return;
          const vh = window.innerHeight || 1;
          const vw = window.innerWidth || 1;
          latestRatio = clampYRatio(moveEvt.clientY / vh);
          latestSide = moveEvt.clientX < vw / 2 ? "left" : "right";
          fab.style.top = `${Math.round(latestRatio * 100)}vh`;
          fab.classList.toggle("is-left", latestSide === "left");
          fab.classList.toggle("is-right", latestSide === "right");
        };

        const cleanup = () => {
          fab.removeEventListener("pointermove", onMove);
          fab.removeEventListener("pointerup", onUp);
          fab.removeEventListener("pointercancel", onUp);
          fab.classList.remove("is-dragging");
        };

        const onUp = () => {
          cleanup();
          if (dragging) {
            this._suppressNextClick = true;
            this._controller?.updateUiPrefs({
              fabPos: { side: latestSide, yRatio: Number(latestRatio.toFixed(3)) },
            });
          }
        };

        fab.addEventListener("pointermove", onMove);
        fab.addEventListener("pointerup", onUp);
        fab.addEventListener("pointercancel", onUp);
      });
    }

    _bindEvents() {
      const root = this._shadow;
      if (!root) return;

      const noteInput = root.querySelector('[data-role="note-text"]');
      if (noteInput) {
        noteInput.addEventListener("input", (e) => {
          this._noteDraft = e.target.value;
        });
      }
      const noteKwInput = root.querySelector('[data-role="note-kw"]');
      if (noteKwInput) {
        noteKwInput.addEventListener("input", (e) => {
          this._noteKwDraft = e.target.value;
        });
      }

      const changeActions = new Set([
        "input-param",
        "range-param",
        "input-size",
        "check-param",
        "mem-toggle",
        "mem-num",
        "toggle-edge-peek",
        "pick-accent",
      ]);

      root.querySelectorAll("[data-action]").forEach((el) => {
        const action = el.getAttribute("data-action");
        if (changeActions.has(action)) {
          el.addEventListener("change", () => this._handleAction(action, el));
          return;
        }
        if (action === "select-feature-profile" || action === "select-param-profile") return;
        el.addEventListener("click", (e) => {
          if (action === "toggle-open" && el.getAttribute("data-role") === "fab" && this._suppressNextClick) {
            this._suppressNextClick = false;
            e.preventDefault();
            return;
          }
          if (
            e.target?.closest?.('[data-stop="1"]') &&
            action === "close-help" &&
            el.classList.contains("sl-help-popover")
          ) {
            return;
          }
          this._handleAction(action, el);
        });
      });
    }

    _handleAction(action, el) {
      const ctrl = this._controller;
      if (!ctrl) return;
      const snap = ctrl.getSnapshot();

      switch (action) {
        case "toggle-open":
          this._open = !this._open;
          this.render();
          break;
        case "switch-tab":
          ctrl.updateUiPrefs({ activeTab: el.getAttribute("data-tab") });
          break;
        case "toggle-cat": {
          const cat = el.getAttribute("data-cat");
          const cur = Boolean(snap.uiPrefs.expandedCategories?.[cat]);
          ctrl.updateUiPrefs({ expandedCategories: { [cat]: !cur } });
          break;
        }
        case "toggle-option": {
          const g = el.getAttribute("data-group");
          const sel = el.getAttribute("data-selection");
          const req = el.getAttribute("data-required") === "1";
          const val = el.getAttribute("data-value");
          if (sel === "multi") {
            ctrl.toggleMultiOption(g, val);
          } else if (g === "core_rules") {
            ctrl.setMode(val);
            this._toast(`已切换至「${val === "story" ? "故事模式" : "角色扮演"}」`);
          } else if (g === "core_task") {
            ctrl.setTask(val);
          } else {
            const curVal = snap.config.selections[g];
            ctrl.setOption(g, curVal === val && !req ? null : val);
          }
          break;
        }
        case "apply-feature-profile": {
          const sel = this._shadow.querySelector('[data-action="select-feature-profile"]');
          if (sel?.value && ctrl.applyFeatureProfileById(sel.value)) {
            this._toast("已应用功能方案");
          }
          break;
        }
        case "save-feature-profile": {
          const cur = snap.config.feature_profile;
          const label = snap.featureProfiles.find((p) => p.id === cur)?.label || "自定义方案";
          ctrl.saveCustomFeatureProfile({ id: cur || undefined, label });
          this._toast("已保存功能方案");
          break;
        }
        case "new-feature-profile": {
          const name =
            typeof window !== "undefined" ? window.prompt("输入新方案名称：", "我的方案") : "我的方案";
          if (name && name.trim()) {
            ctrl.saveCustomFeatureProfile({ label: name.trim() });
            this._toast(`已新增方案「${name.trim()}」`);
          }
          break;
        }
        case "delete-feature-profile": {
          const cur = snap.config.feature_profile;
          if (cur && ctrl.deleteFeatureProfile(cur)) this._toast("已删除方案");
          break;
        }
        case "open-help": {
          const gid = el.getAttribute("data-group");
          const group = ctrl.manifest.groups.find((g) => g.id === gid);
          if (group) {
            this._helpDialog = { title: group.label, rows: group.help || [] };
            this.render();
          }
          break;
        }
        case "close-help":
          this._helpDialog = null;
          this.render();
          break;
        case "apply-param-profile": {
          const sel = this._shadow.querySelector('[data-action="select-param-profile"]');
          if (sel?.value && ctrl.applyParamProfileById(sel.value)) {
            this._toast("已应用参数方案");
          }
          break;
        }
        case "set-param":
          ctrl.setModelParam(el.getAttribute("data-key"), el.getAttribute("data-value"));
          break;
        case "input-param":
        case "range-param":
          ctrl.setModelParam(el.getAttribute("data-key"), Number(el.value));
          break;
        case "check-param":
          ctrl.setModelParam(el.getAttribute("data-key"), Boolean(el.checked));
          break;
        case "reset-penalties":
          ctrl.resetPenalties();
          this._toast("已清零惩罚项");
          break;
        case "mem-subtab":
          ctrl.updateUiPrefs({ memorySubTab: el.getAttribute("data-sub") });
          break;
        case "note-add":
          if (this._noteDraft.trim()) {
            ctrl.applyNotes(
              [{ op: "add", text: this._noteDraft.trim(), keywords: this._noteKwDraft }],
              { source: "manual" }
            );
            this._noteDraft = "";
            this._noteKwDraft = "";
            this._toast("已添加笔记");
          }
          break;
        case "note-op":
          ctrl.applyNotes(
            [{ op: el.getAttribute("data-op"), id: Number(el.getAttribute("data-id")) }],
            { source: "manual" }
          );
          break;
        case "note-rollback":
          ctrl.rollbackNotesTo(Number(el.getAttribute("data-seq")));
          this._toast("已回滚笔记");
          break;
        case "request-volume": {
          const res = ctrl.requestVolumeRecap();
          this._toast(res ? "已触发分卷总结请求" : "当前暂无可归卷轮次");
          break;
        }
        case "mem-toggle":
          ctrl.updateConfig({ memory: { [el.getAttribute("data-key")]: Boolean(el.checked) } });
          break;
        case "mem-num":
          ctrl.updateConfig({
            memory: { [el.getAttribute("data-key")]: Math.max(0, Number(el.value) || 0) },
          });
          break;
        case "set-accent":
          ctrl.updateUiPrefs({ accent: el.getAttribute("data-value") });
          break;
        case "pick-accent":
          ctrl.updateUiPrefs({ accent: el.value });
          break;
        case "set-size":
          ctrl.updateUiPrefs({
            panelWidth: Number(el.getAttribute("data-w")),
            panelHeight: Number(el.getAttribute("data-h")),
          });
          break;
        case "input-size": {
          const k = el.getAttribute("data-key");
          const v = Number(el.value);
          const bounds = k === "panelWidth" ? [320, 800] : [380, 1000];
          ctrl.updateUiPrefs({ [k]: Math.min(bounds[1], Math.max(bounds[0], v || bounds[0])) });
          break;
        }
        case "toggle-edge-peek":
          ctrl.updateUiPrefs({ edgePeek: Boolean(el.checked) });
          break;
        case "reset-defaults": {
          const ok =
            typeof window === "undefined"
              ? true
              : window.confirm("确认恢复出厂默认配置？（现有记忆将保留）");
          if (ok) {
            ctrl.resetFactoryDefaults({ keepMemory: true });
            this._toast("已恢复默认配置");
          }
          break;
        }
        default:
          break;
      }
    }
  };
}

export const StarlightFloatingPanel =
  typeof HTMLElement !== "undefined" ? buildPanelElementClass(HTMLElement) : null;

export function registerStarlightPanel(tagName = "starlight-floating-panel") {
  if (typeof customElements === "undefined" || !StarlightFloatingPanel) return false;
  if (!customElements.get(tagName)) {
    customElements.define(tagName, StarlightFloatingPanel);
  }
  return true;
}

/**
 * Convenience helper to mount `<starlight-floating-panel>` onto any DOM container.
 */
export function mountStarlightPanel(target, controller, options = {}) {
  if (typeof document === "undefined") {
    throw new Error("mountStarlightPanel requires a browser DOM environment.");
  }
  registerStarlightPanel(options.tagName || "starlight-floating-panel");
  const el = document.createElement(options.tagName || "starlight-floating-panel");
  const container = typeof target === "string" ? document.querySelector(target) : target;
  (container || document.body).appendChild(el);
  el.setController(controller, options);
  return el;
}
