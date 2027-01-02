# ST-PresetAssistant (`Starlight` · 星光预设) — Agent Skill 与可内化前端插件版 (`agent` 分支)

本分支将上游 SillyTavern 预设 **[`ST-PresetAssistant v2.0.1`](preset/latest/ST-PresetAssistant_V2.0.1.json)** 无损改造为：
1. **双兄弟 Agent Skill**（兼容 Claude Code、Codex、Cursor、OpenCode、Antigravity 等支持 Agent Skills 的编程软件）；
2. **零依赖可内化前端插件核心包（`starlight-core/`）**，可作为原生插件无缝嵌入任意 Web / Electron / React / Vue / Svelte Agent 前端应用。

> **上游对照声明**：本分支原样保留 [`preset/`](preset/)、[`CHANGELOG.md`](CHANGELOG.md)、[`LICENSE`](LICENSE) 与根目录 [`package.json`](package.json) 供逐条核对与同步（酒馆原版说明请切换至 `main` 分支查看）。

---

## 目录导览

| 路径 | 用途 |
| :--- | :--- |
| [`starlight-core/`](starlight-core/) | 唯一真实源：106 份纯 Markdown 提示词（25 组 103 模块 1:1 覆盖）、`manifest.json`（含上游完整中文 UI 元数据）、5 功能方案 + 4 参数方案、Draft 2020-12 Schema、纯 ESM（`.mjs`）+ `.d.ts` 运行库与 `<starlight-floating-panel>` Web Component |
| [`skills/starlight-story/`](skills/starlight-story/) | **Skill 1**：在编程 Agent 中以「文件即记忆」本地工作区运行故事创作与三层记忆系统 |
| [`skills/starlight-plugin-integrator/`](skills/starlight-plugin-integrator/) | **Skill 2**：引导编程 Agent 将 `starlight-core/` 与悬浮面板内化为目标 Agent 前端的原生插件 |
| [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json) | 可选整包插件清单，一键注册两个兄弟 Skill |
| [`docs/AGENT_ARCHITECTURE.md`](docs/AGENT_ARCHITECTURE.md) | 完整架构设计与模块契约说明 |
| [`preset/`](preset/) | 只读保留的上游 SillyTavern `v2.0.1` 及历史版本预设基线 |

---

## 快速上手

### 1. 作为 Agent Skill / Plugin 导入
- **整仓 / Plugin 导入**：将本仓库 `agent` 分支作为插件源或克隆至目标工具插件目录（通过 `.claude-plugin/plugin.json` 自动注册两个 Skill）。
- **独立单 Skill 导出**：若目标软件仅支持拷贝单个 Skill 目录，运行零依赖打包脚本生成完全自包含的文件夹：
  ```bash
  node starlight-core/scripts/bundle-skills.mjs
  # 输出至 dist/skills/starlight-story/ 与 dist/skills/starlight-plugin-integrator/
  ```
  将对应目录拷入目标工具的 `skills/` 目录即可独立运行。

### 2. 本地「文件即记忆」故事工作区 CLI
```bash
# 初始化故事目录
node starlight-core/runtime/workspace.mjs init --workspace ./my-story --mode story

# 组装本轮生效规则与三层记忆
node starlight-core/runtime/workspace.mjs compose --workspace ./my-story --input "推开木门"

# 切换方案 / 模式 / 笔记锁定
node starlight-core/runtime/workspace.mjs set --workspace ./my-story --profile light_novel
node starlight-core/runtime/workspace.mjs notes add --workspace ./my-story --text "主角左手有旧伤" --keywords "伤势"
```

### 3. 零构建预览悬浮控制面板（`<starlight-floating-panel>`）
在仓库根目录启动任意静态文件服务（如 `python3 -m http.server 4173`），浏览器访问：
`http://localhost:4173/starlight-core/ui/preview.html`
即可实时体验 **功能列表 / 模型参数 / 三层记忆 / 外观设置** 四个核心页签（Shadow DOM 隔离，零构建、零样式污染）。

### 4. 内化进目标 Agent 前端
在编程 Agent 中激活 **`starlight-plugin-integrator`** Skill，或直接按需引入（完整 `exports` 见 [`starlight-core/package.json`](starlight-core/package.json)）：
- 浏览器安全运行库（零 `node:*` 依赖）：门面 `runtime/{composer,memory-engine,host-adapter}.mjs` 或细粒度子模块 `runtime/config-resolver.mjs`、`runtime/storage-adapters.mjs`、`runtime/memory/{store,notes,tag-parser,window-volume}.mjs`（含对应 `.d.ts`）
- 悬浮面板组件（支持拖拽吸附贴边）：`ui/floating-panel.{mjs,d.ts,css}` 及拆分后的 `ui/panel-styles.mjs`、`ui/tabs/{features,params,memory,appearance}-tab.mjs`

---

## 校验与测试（零 `npm install`）

```bash
# 从上游 ST-PresetAssistant_V2.0.1.json 幂等重新提取资产与中文 UI 元数据
node starlight-core/scripts/extract-upstream.mjs

# 全量完整性、103 模块 parity、UI 元数据、零 ST 宏与浏览器纯洁性校验
node starlight-core/scripts/validate.mjs

# 运行 Node.js 原生测试套件
node --test starlight-core/tests/*.test.mjs
```

---

## 版权声明
遵循 [CC BY-NC-ND 4.0](LICENSE) 协议，原作者 **`NoahFoya`**，仓库出处 `https://github.com/NoahFoya/ST-PresetAssistant`。
