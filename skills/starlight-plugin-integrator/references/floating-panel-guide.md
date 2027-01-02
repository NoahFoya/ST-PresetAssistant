# 悬浮控制面板挂载与原生重写指南

## 1. 路径 A：直接挂载 `<starlight-floating-panel>` Web Component

- **完全隔离**：使用 `Shadow DOM (mode: "open")`，不会污染宿主 CSS，也不会被 Tailwind / AntD / MUI 重置样式破坏。
- **内置回退样式**：`floating-panel.mjs` 通过 `ui/panel-styles.mjs` 内联了精简完整样式，即便不传 `cssUrl` 也可正常显示；传 `cssUrl` 可加载 `starlight-core/ui/floating-panel.css` 获得完整展开样式。
- **可拖拽贴边悬浮球**：`✨` 悬浮球支持指针上下拖拽调整高度（`yRatio`），松手自动吸附左侧或右侧边缘并持久化到 `uiPrefs.fabPos`，内置位移阈值防止拖拽误触展开面板。
- **模块化解耦**：4 个核心页签已拆分为独立纯渲染函数 `ui/tabs/{features,params,memory,appearance}-tab.mjs`，宿主可按需复用单个页签的渲染或样式工具。
- **主题变量联动**：面板自动依据用户所选 `--sl-accent` 计算 WCAG 对比度前景字色 `--sl-accent-fg`。宿主如需覆写背景或圆角，可直接通过 CSS Custom Properties 调整。
- **零构建独立预览**：启动任意静态文件服务器打开 `starlight-core/ui/preview.html` 即可交互体验全部 4 个页签。

## 2. 路径 B：使用宿主原生 UI 框架重写（保留 Headless 内核）

如果目标应用要求与自身设计系统 100% 统一，**请勿硬编码提示词文案**，而是直接消费 `manifest.json` 与 `StarlightPluginController`：

| 页签 | 读取的数据源 | 调用的控制器方法 |
| :--- | :--- | :--- |
| **功能列表** | `manifest.ui.categories`、`manifest.groups`（含 `selection`/`required`/`requires_mode`/`help`）、`manifest.modules`（含 `label`/`tooltip`）、`snapshot.featureProfiles` | `setMode`、`setTask`、`setOption`、`toggleMultiOption`、`applyFeatureProfileById`、`saveCustomFeatureProfile`、`renameFeatureProfile`、`deleteFeatureProfile` |
| **模型参数** | `snapshot.modelParams`、`snapshot.paramProfiles`、`manifest.ui.reasoning_effort_options`、`manifest.ui.param_tooltips` | `applyParamProfileById`、`setModelParam`、`resetPenalties`、`saveCustomParamProfile`、`deleteParamProfile` |
| **三层记忆** | `snapshot.memoryStore`（`notes` / `turns` / `volumes` / `scenes`）、`snapshot.config.memory` | `applyNotes`、`rollbackNotesTo`、`requestVolumeRecap`、`commitVolume`、`updateConfig` |
| **外观设置** | `manifest.ui.color_swatches`、`manifest.ui.panel_size_presets`、`manifest.ui.panel_size_bounds`、`snapshot.uiPrefs` | `updateUiPrefs`、`resetFactoryDefaults` |

## 3. 刻意剥离的 SillyTavern 专属模块
为保持目标前端轻量清晰，以下上游酒馆专属模块**不应**迁移至通用 Agent 前端面板：
- 20 条 SillyTavern `regex_scripts` 编辑器（已由 `memory-engine.mjs` 的解析器与分层窗口替代）。
- 酒馆 JSON 预设覆盖/导入检查与远程更新器（由目标前端自身的插件更新机制接管）。
