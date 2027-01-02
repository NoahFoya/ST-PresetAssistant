# Starlight 快捷口令与 CLI 参数速查

## 1. 互动模式与核心任务

| 口令示例 | CLI 参数 | 说明 |
| :--- | :--- | :--- |
| 切故事模式 | `set --mode story` | AI 统筹扮演全员，启用 `剧情控制`/`剧情阻力`/`内心独白` |
| 切角色扮演 | `set --mode roleplay` | 玩家掌控主角，启用 `代写边界`/`游玩难度` |
| 续写故事 | `set --task continue` | 完整加载叙事/附加/执行规则与记忆 |
| 剧情讨论 | `set --task discuss` | 剧外探讨大纲与设定，不推进时间线、不写入章节与记忆 |
| 空载模式 | `set --task idle` | 暂停常规汇总与笔记注入，执行临时自由指令 |

## 2. 5 套局部覆盖功能方案（`--profile`）

| ID | 名称 | 覆盖特点（未列分组保持用户当前值） |
| :--- | :--- | :--- |
| `default` | 默认 | 恢复常规叙事基线（3rd_limited / natural / auto / adaptive / novel / balance / heavy） |
| `light_novel` | 日轻 | 轻小说 + 视觉小说规范 + 对话侧重 + 轻量主思考 |
| `romance` | 暧昧拉扯 | 暧昧言情 + 慢节奏 + 潜台词增强 + 防读心前置 + 深度主思考 |
| `smut` | 肉文 | 直白肉文 + 慢节奏 + 小说规范 + 感官增强 + 轻量主思考 |
| `doujin` | 本子风 | 日系官能 + 慢节奏 + 视觉小说 + 感官 + 全开三项 NSFW 增强 + 轻量主思考 |

## 3. 12 档文风（`--set style=<key>`）

`natural`（自然叙事）、`light_novel`（轻小说）、`delicate`（细腻心理）、`web_brisk`（快节奏网文）、`light_literature`（轻文学）、`classical`（古风白话）、`western_trans`（西式译文）、`slice_of_life`（写实白描）、`sensual`（暧昧言情）、`erotica`（情色文学）、`pulp_smut`（直白肉文）、`fervor`（日系官能）。

## 4. 常用单项设置键（`--set key=value`）

- 视角 `pov`: `1st` / `2nd` / `3rd_limited` / `omniscient`
- 节奏 `pace`: `slow` / `auto` / `fast` / `jump`
- 篇幅 `length`: `adaptive` / `short` / `medium` / `long` / `very_long` / `chapter`
- 写作规范 `writing_spec`: `novel` / `vn` / `rpg`
- 描写侧重 `focus`: `balance` / `dialogue` / `action` / `appearance` / `psychology` / `environment`
- 主思考 `cot_main`: `light` / `heavy` / `review` / `role_immersion`（自动匹配当前模式版本）
- 故事控制 `story_control`（story）: `strict` / `nsfw` / `steady` / `free`
- 剧情阻力 `story_resistance`（story）: `loose` / `normal` / `strict`
- 内心独白 `monologue`（story）: `subtle` / `balanced` / `rich`
- 代写边界 `player_control`（roleplay）: `strict` / `extend` / `free`
- 游玩难度 `difficulty`（roleplay）: `easy` / `normal` / `hard`
- 记忆开关：`memory.volumes=true|false`、`memory.notes=true|false`、`memory.summary=true|false`、`memory.keep_raw_turns=10`、`memory.auto_volume=true|false`、`memory.volume_batch_size=20`
