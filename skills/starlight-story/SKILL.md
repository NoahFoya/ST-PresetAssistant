---
name: starlight-story
description: Run interactive fiction, roleplay, or story-mode writing sessions powered by ST-PresetAssistant (Starlight v2.0.1) using a local file-as-memory workspace. Activate ONLY when the user explicitly asks to write/continue a story, run Starlight preset, switch narrative modes/styles/profiles, or works inside an initialized Starlight story workspace (`config.json` + `memory/store.json`). Do NOT activate for normal software engineering, debugging, or code-editing tasks.
---

# Starlight Story（本地故事创作与三层记忆）

本 Skill 让你在任意支持 Agent Skills 的编程软件中，以**「文件即记忆」本地工作区**的方式无损运行 **Starlight（星光预设 v2.0.1）** 全部 25 组 103 条叙事资产与三层记忆系统。

## 1. 定位核心包路径（自动兼容整仓与独立打包）

执行任何 CLI 前，按以下优先级定位 `workspace.mjs`：
1. 若当前 Skill 目录下存在 `./assets/starlight-core/runtime/workspace.mjs`（独立打包形态），使用该路径；
2. 否则使用仓库共享路径 `../../starlight-core/runtime/workspace.mjs`（整仓形态）。

下文中记为 `$SL_WS`。需要 Node.js 20+，零 `npm install`、零第三方依赖。

## 2. 标准创作回合工作流

### 第 1 步：初始化或检查故事工作区
- 若目标目录尚未初始化，运行：
  ```bash
  node "$SL_WS" init --workspace "<story_dir>" --mode story --profile default
  ```
- 若已存在工作区，先检查当前状态与记忆统计：
  ```bash
  node "$SL_WS" status --workspace "<story_dir>"
  ```
- 详见 [workspace-guide.md](./references/workspace-guide.md)。

### 第 2 步：组装本轮生效规则与三层记忆
每次动笔前，**不要手动零散读取上百个提示词文件**，直接调用 `compose` 一次性获取当前配置生效的全部规则、6 级优先级、活跃笔记与近/远层记忆窗口：
```bash
node "$SL_WS" compose --workspace "<story_dir>" --input "<用户本轮输入>" --format markdown
```
- 严格遵循返回的 **6 级规则优先级**、当前互动模式（`story` / `roleplay`）、文风、节奏、写作规范、控制/阻力与 `core_task`。
- **原生思考优先**：如果你本身具备原生思考（reasoning / thinking），在内部思考中完成 `## 叙事推理` 要点，**不要**在回复正文外重复输出 `<draft>` 块。

### 第 3 步：生成回复并落盘记忆
1. 依规则输出故事正文；若启用了摘要/笔记更新/场景状态/剧情选项，按 `compose` 输出的协议规范附带精炼标签（或纯正文模式只写故事正文）。
2. 将本轮回复保存至临时文件或通过参数传给 `record-turn`，自动剥离协议标签写入纯净章节 `chapters/turn-XXXX.md` 并同步 `memory/store.json`、`memory/notes.md`、`memory/summaries.md`：
   ```bash
   node "$SL_WS" record-turn --workspace "<story_dir>" --user "<用户输入>" --file "<reply.md>"
   ```
   > 写回过程自动执行笔记 v3 守卫（`modify → delete → add`、`sent_note_ids` 白名单、`locked` 锁定保护、AI 软归档与 30 步回滚历史）。

### 第 4 步：分卷归档（当 `auto_volume_ready: true` 或用户主动要求总结时）
1. 检查并准备待归卷批次（获取 FNV-1a 防错位指纹与系统提示词）：
   ```bash
   node "$SL_WS" recap prepare --workspace "<story_dir>"
   ```
2. 依据输出的 `system_prompt` 与 `turns` 生成连贯分卷概要（不重写旧卷、不列清单）。
3. 携带 `source_fingerprint` 提交归档（保留原文不可变，仅标记 `volume_id`）：
   ```bash
   node "$SL_WS" recap commit --workspace "<story_dir>" --from <A> --to <B> --title "<卷名>" --fingerprint "<fnv1a:...>" --file "<recap.md>"
   ```

## 3. 自然语言快捷切换

当用户在对话中提出切换模式、任务、方案或单选项时，先调用 `workspace.mjs set` 或 `workspace.mjs notes` 持久化变更，再简要反馈结果（完整口令映射见 [quick-commands.md](./references/quick-commands.md)）：
- 切角色扮演 / 故事模式：`node "$SL_WS" set --workspace "<story_dir>" --mode roleplay|story`
- 切核心任务：`node "$SL_WS" set --workspace "<story_dir>" --task continue|discuss|idle`
- 应用功能方案（局部覆盖，保留模式与自选基线）：`node "$SL_WS" set --workspace "<story_dir>" --profile default|light_novel|romance|smut|doujin`
- 切换单项（如文风/篇幅/视角）：`node "$SL_WS" set --workspace "<story_dir>" --set style=light_novel`
- 笔记锁定/回滚：`node "$SL_WS" notes lock --id <N>` / `node "$SL_WS" notes rollback --seq <SEQ>`

## 4. 边界与禁忌
- **绝不**在 `discuss`（剧情讨论）或 `idle`（空载模式）下推进故事时间线或写入章节/记忆。
- **绝不**修改或删除被标记 `locked: true` 的笔记条目；仅在用户明确指示时通过 `--source manual`（即 `workspace.mjs notes` CLI）操作。
- 若用户提出要把星光预设**集成或内化进某个 Agent 前端应用作为插件**，请切换使用兄弟 Skill **`starlight-plugin-integrator`**。
