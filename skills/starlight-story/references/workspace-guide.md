# Starlight 本地故事工作区规范（文件即记忆）

初始化后，故事工作区拥有以下完全透明、可直接手改、适合 Git 版本控制的目录结构：

```text
<story_dir>/
├── config.json               # 当前会话配置（模式、任务、选项、方案、记忆阈值）
├── world/
│   ├── setting.md            # 世界观、时代背景、核心规则与前提
│   ├── characters.md         # 主要角色档案、性格、关系与信息差
│   ├── protagonist.md        # 主角设定（首行写 `名称：xxx` 会自动注入 {{protagonist}}）
│   └── lorebook.md           # 补充世界书（势力、地点、器物、阶段性资料）
├── chapters/
│   └── turn-0001.md          # 纯净章节正文（已剥离思考块与协议标签）
└── memory/
    ├── store.json            # 权威 v3 记忆状态机（笔记、场景轨迹、轮次摘要、分卷、回滚历史）
    ├── notes.md              # 与 store.json 自动同步的可读笔记视图
    ├── summaries.md          # 与 store.json 自动同步的可读摘要与分卷视图
    └── recaps/
        └── vol_001.md        # 独立可读分卷总结正文
```

## 手动维护规则

1. **改设定**：直接编辑 `world/*.md`，下一轮运行 `workspace.mjs compose` 即自动生效。
2. **改配置**：可直接修改 `config.json` 或调用 `workspace.mjs set`；`mode`、`task` 与 `cot_main` 路由会自动校验兜底。
3. **改笔记**：建议通过 `workspace.mjs notes add|modify|delete|lock|unlock|rollback` 操作，确保 `store.json` 的历史快照与 `notes.md` 同步一致。
4. **从 SillyTavern 迁入**：
   - 将原角色卡 Description / Personality / Scenario 整理粘贴至 `world/characters.md` 与 `world/setting.md`。
   - 将原用户设定（Persona）粘贴至 `world/protagonist.md`，首行写明 `名称：主角名`。
   - 将原世界书条目按主题合并至 `world/lorebook.md`。
   - 原 `yd_notes_v1` 重要条目可用 `workspace.mjs notes add --text "..." --keywords "..."` 逐条录入并按需 `lock`。
