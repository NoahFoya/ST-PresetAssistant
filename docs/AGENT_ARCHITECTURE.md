# ST-PresetAssistant (`Starlight` v2.0.1) Agent Skill 与可内化前端插件架构

> **基线来源**：上游 SillyTavern 预设 [`preset/latest/ST-PresetAssistant_V2.0.1.json`](../preset/latest/ST-PresetAssistant_V2.0.1.json)（120 条提示词、20 条内置正则、867 KB TavernHelper 脚本）。  
> **目标形态**：**唯一真实源核心包（`starlight-core/`）+ 双兄弟 Agent Skill（`skills/starlight-story` & `skills/starlight-plugin-integrator`）+ 可选整包插件清单（`.claude-plugin/plugin.json`）**。  
> **红线原则**：上游 `preset/`、`CHANGELOG.md`、`LICENSE` 与根目录 `package.json` 保持只读原样；全部运行时、UI、脚本与测试零外部依赖，且浏览器端运行库与悬浮面板零 `node:*` 导入。

---

## 1. 整体架构图

```mermaid
flowchart TD
    Upstream["preset/latest/ST-PresetAssistant_V2.0.1.json (只读基线)"]
    Extractor["starlight-core/scripts/extract-upstream.mjs"]

    subgraph Core["starlight-core/ (唯一真实源 · 零依赖)"]
        Manifest["manifest.json (v2: 25组/103模块 + 完整中文UI元数据)"]
        Prompts["prompts/** (106份纯Markdown · 零ST宏)"]
        Profiles["profiles/ (5套功能方案 + 4套13项参数方案)"]
        Schemas["schemas/ (Draft 2020-12 校验契约)"]
        Runtime["runtime/ (纯ESM .mjs + .d.ts 类型声明)"]
        UI["ui/ (<starlight-floating-panel> Shadow DOM 组件 + preview.html)"]
    end

    subgraph Skills["双兄弟 Agent Skill"]
        Story["skills/starlight-story/ (文件即记忆创作工作流)"]
        Integrator["skills/starlight-plugin-integrator/ (目标前端插件内化 SOP)"]
    end

    Bundler["scripts/bundle-skills.mjs (导出独立单Skill目录包)"]

    Upstream --> Extractor
    Extractor --> Manifest
    Extractor --> Prompts
    Core --> Story
    Core --> Integrator
    Core --> Bundler
```

---

## 2. 核心设计决策

### 2.1 资产 100% 无损保留与零 SillyTavern 依赖
- 通过 `extract-upstream.mjs` 幂等提取全部 **25 组 103 条功能提示词 + 3 份核心守卫（`priority_rules.md` / `story_setting_guard.md` / `history_guard.md`）+ 6 份记忆与协议指南 = 106 个纯 Markdown 文件**。
- 彻底移除 `{{setvar}}` / `{{getvar}}` / `{{trim}}` / `{{if}}` / `{{//}}` / `</ToBeContinue>`，统一 28 处 `{{user}}` → `{{protagonist}}`，第 2 级优先级使用 `{{priority_2}}` 占位符按模式动态渲染。
- 从上游内嵌 TavernHelper 脚本静态无损提取 **103/103 `ITEM_TOOLTIPS`、25/25 分组 `HELP_TOPICS`、`PARAM_TOOLTIPS`、7 色 `COLOR_SWATCHES`、`PANEL_SIZE_PRESETS` 与 `DEFAULT_VOLUME_SUMMARY_PROMPT`** 写入 `manifest.json`（v2）与 `prompts/memory/volume_recap_system.md`，并刻意剔除酒馆正则页与更新器专属文案。

### 2.2 零依赖纯 ESM（`.mjs`）+ TypeScript 类型声明（`.d.ts`）
| 模块 | 环境 | 职责 |
| :--- | :--- | :--- |
| `runtime/config-resolver.mjs` | 浏览器 / Node 通用（零 `node:*`） | `SessionConfig` 默认值、双模式兜底、5 套功能方案局部覆盖与 13 项参数解析（可独立按需导入） |
| `runtime/memory/{store,notes,tag-parser,window-volume}.mjs` | 浏览器 / Node 通用（零 `node:*`） | 高内聚拆分：v3 状态与回合/场景/摘要存储、笔记守卫与 30 步回滚、写前净化与标签解析、L1/L2 深度窗口与 FNV-1a 分卷归档（由 `runtime/memory-engine.mjs` 统一门面重导出） |
| `runtime/composer.mjs` | 浏览器 / Node 通用（零 `node:*`） | 纯内存 Prompt Composer：双模式联动、`cot_main` 4×2 路由、3 任务挂起、3 输出协议 + 原生思考模式、`cache_first`/`recency_anchored` 双布局、4 角色视图切片 |
| `runtime/storage-adapters.mjs` | 浏览器 / Node 通用（零 `node:*`） | `MemoryStorageAdapter` / `LocalStorageAdapter` 与默认 UI 偏好工厂 |
| `runtime/host-adapter.mjs` | 浏览器 / Node 通用（零 `node:*`） | 目标 Agent 前端插件内化控制器：`StarlightPluginController`（同时重导出存储适配器） |
| `runtime/workspace-io.mjs` & `runtime/workspace.mjs` | Node.js（库 + CLI） | 资产加载/可读 Markdown 渲染与「文件即记忆」本地故事工作区 CLI（解耦 IO 与命令分发） |
| `ui/panel-styles.mjs` + `ui/tabs/{features,params,memory,appearance}-tab.mjs` + `ui/floating-panel.mjs` | 浏览器（Web Component） | 样式/WCAG 对比度工具、4 个无状态纯渲染页签、Shadow DOM `<starlight-floating-panel>` 外壳（支持悬浮球指针拖拽与左右边缘自动吸附） |

### 2.3 双兄弟 Skill 与独立分发策略
1. **`skills/starlight-story/`**：面向编程 Agent 直接运行互动小说，以「文件即记忆」本地目录（`config.json` + `world/*.md` + `chapters/*.md` + `memory/{store.json,notes.md,summaries.md,recaps/}`）持久化状态。
2. **`skills/starlight-plugin-integrator/`**：引导编程 Agent 按 5 步 SOP 将 `starlight-core/` 内化进任意目标 Agent 前端应用（Web / Electron / React / Vue / Svelte / Vanilla），支持「直接挂载 `<starlight-floating-panel>`」与「Headless 控制器 + 宿主原生 UI 重写」两条路径。
3. **整包与单包双兼容**：仓库根目录 `.claude-plugin/plugin.json` 注册两个 Skill；运行 `node starlight-core/scripts/bundle-skills.mjs` 可一键将任意单个 Skill 打包为完全自包含的独立目录（`dist/skills/<skill>/assets/starlight-core/`）。

---

## 3. 目标目录结构

```text
ST-PresetAssistant/  (branch: agent)
├── preset/                                   # [只读保留] 上游酒馆预设对照基线
├── .claude-plugin/plugin.json                # 插件整包清单（注册两个 Skill）
├── starlight-core/                           # [唯一真实源] 零依赖资产、运行库与悬浮面板
│   ├── package.json
│   ├── manifest.json                         # v2：25组/103模块 + 上游完整中文 UI 元数据
│   ├── prompts/                              # 106 份纯 Markdown 提示词资产
│   ├── profiles/                             # 5 功能方案 + 4 参数方案
│   ├── schemas/                              # Draft 2020-12 JSON Schema (3 份)
│   ├── runtime/                              # composer / memory-engine / host-adapter / workspace (.mjs + .d.ts)
│   ├── ui/                                   # floating-panel (.mjs + .d.ts + .css) + preview.html
│   ├── scripts/                              # extract-upstream.mjs / validate.mjs / bundle-skills.mjs
│   └── tests/                                # node:test 全量端到端测试套件
├── skills/
│   ├── starlight-story/                      # Skill 1：本地故事创作与三层记忆
│   └── starlight-plugin-integrator/          # Skill 2：目标前端插件内化指南
├── docs/AGENT_ARCHITECTURE.md                # 本文档
└── README.md                                 # agent 分支入口说明
```
