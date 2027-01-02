---
name: starlight-plugin-integrator
description: Internalize ST-PresetAssistant (Starlight v2.0.1) — its 103 modular prompts, Chinese UI metadata, zero-dependency ESM composer, v3 memory engine, and Shadow DOM floating panel — as a native plugin inside a target Agent frontend application (Web, Electron, React, Vue, Svelte, or Vanilla JS/TS). Activate when the user asks to integrate, embed, port, or internalize Starlight preset/floating panel into another Agent app or frontend codebase. Do NOT activate for routine coding tasks unrelated to Starlight integration.
---

# Starlight Plugin Integrator（目标 Agent 前端插件内化指南）

本 Skill 引导编程 Agent 将 **`starlight-core/`**（零依赖纯 ESM + 完整 TypeScript `.d.ts` + 原生 Shadow DOM Web Component 悬浮面板 + 106 份纯 Markdown 提示词 + 完整上游中文 UI 元数据）**无缝内化为任意目标 Agent 前端应用的原生插件**。

## 1. 定位核心资产包路径

按以下优先级定位 `starlight-core/`：
1. 独立打包形态：`./assets/starlight-core/`
2. 整仓形态：`../../starlight-core/`

关键资产清单（**浏览器端运行时严禁引入任何 `node:*` 模块，已校验零依赖**）：
- `manifest.json`（v2）：25 组 / 103 模块注册表、上游 `HELP_TOPICS`、`ITEM_TOOLTIPS`、`PARAM_TOOLTIPS`、7 色主题色板、面板尺寸预设
- `prompts/**`：106 个纯 Markdown 提示词资产（零 SillyTavern 宏）
- `profiles/{feature,param}-profiles.json`：5 套局部覆盖功能方案 + 4 套 13 项参数方案
- `schemas/*.schema.json`：Draft 2020-12 校验契约
- `runtime/composer.{mjs,d.ts}`：纯内存 Prompt Composer
- `runtime/memory-engine.{mjs,d.ts}`：v3 笔记守卫、写前净化、深度窗口、FNV-1a 分卷归档
- `runtime/host-adapter.{mjs,d.ts}`：`StorageAdapter` / `HostBridge` / `StarlightPluginController`
- `ui/floating-panel.{mjs,d.ts,css}` & `ui/preview.html`：`<starlight-floating-panel>` Web Component 与零构建预览页

## 2. 五步内化集成 SOP

### Step 1：侦察目标前端架构与挂载点
先阅读目标项目源码，定位 4 个关键接缝：
1. **持久化存储层**：`localStorage`、IndexedDB、Electron IPC、`tauri-plugin-store` 或服务端 DB。
2. **发包前拦截点**：构造 LLM `messages` 数组与采样/推理参数的位置。
3. **回复后钩子点**：流式输出完成、收到完整 `assistant` 文本的位置（以及是否支持后台摘要/分卷请求）。
4. **UI 挂载与主题层**：全局根节点（是否可挂载 Web Component）以及目标框架（React / Vue / Svelte / Vanilla）。

### Step 2：引入 `starlight-core/` 核心资产
- 将 `starlight-core/`（除 `tests/` 外）拷贝或作为本地 submodule/package 引入目标项目。
- 若使用 TypeScript，直接导入 `runtime/*.d.ts` 与 `ui/floating-panel.d.ts` 获取完整类型检查。
- 提示词加载方式：
  - Web 前端：`fetch` 加载 `manifest.json`、`profiles/*.json` 与 `manifest` 引用的 `.md`（或用 Vite `?raw` / `import.meta.glob` 静态打包）。
  - Electron/Node 主进程：直接调用 `runtime/workspace.mjs` 的 `loadCoreAssets()` 一次性读取。

### Step 3：实现 `StorageAdapter` 与 `HostBridge`
参考完整契约文档 [host-adapter-contract.md](./references/host-adapter-contract.md)：
- 用目标项目的存储 API 实现 `StorageAdapter`（`get / set / remove`），或直接使用内置 `createLocalStorageAdapter(prefix)`。
- 实现 `HostBridge`：
  - `getStoryContext()`：把宿主的角色卡/设定/世界书映射为 `StoryContext`。
  - `onConfigChange(config, modelParams)`：同步状态给宿主 UI 或日志。
  - `onRequestVolumeRecap(batch, snapshot)`：调用宿主 LLM 接口生成分卷概要，完成后调用 `controller.commitVolume(...)`。
  - `onSelectStoryOption(option, mode)`：接入输入框填入或直接发送。
- 在宿主发包前调用 `controller.composeTurn({ userInput })` 获取标准 `{ messages, model_params, metadata }`；在回复结束后调用 `controller.processAssistantReply({ rawText, userInput })` 完成标签净化与记忆入库。

### Step 4：挂载或原生重写悬浮面板
参考 [floating-panel-guide.md](./references/floating-panel-guide.md)：
- **路径 A（最快落地，零 UI 重写）**：直接调用 `mountStarlightPanel(document.body, controller, { cssUrl })` 挂载 Shadow DOM 隔离的 `<starlight-floating-panel>`（含悬浮球 + 4 核心页签，零样式污染）。
- **路径 B（深度融入宿主设计系统）**：保留 `StarlightPluginController` 作为 Headless 状态内核，直接读取 `manifest.json` 的 `ui.categories`、`groups[].help` 与 `modules[].tooltip`，用宿主的 React/Vue/Svelte 组件库渲染 4 个核心页签（功能列表 / 模型参数 / 三层记忆 / 外观设置）。

### Step 5：端到端集成验收清单
逐项核验后再交付用户：
- [ ] 模式切换（`story` ↔ `roleplay`）正确隐藏/显示对应专属组并路由 `cot_main`。
- [ ] 切换 5 套功能方案时保留 11 个受保护分组不被覆盖。
- [ ] 切至 `discuss` / `idle` 时暂停叙事/附加/执行规则与笔记注入，悬浮球显示警示角标。
- [ ] 模型参数 13 项与「清零惩罚项」正确透传给宿主 LLM 请求体。
- [ ] 笔记锁定（`locked: true`）拦截 AI 修改/删除，支持软归档与历史回滚。
- [ ] 超过 `keep_raw_turns`（默认 10 轮）后远层以摘要替换正文，缺失摘要时平滑降级原文。
- [ ] 分卷归档通过 FNV-1a 指纹防错位校验并保留原文不可变。
- [ ] 目标前端构建与类型检查全绿，无任何 `node:*` 打包报错。
