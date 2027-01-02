# ST-PresetAssistant (`Starlight` · 星光预设) — OpenNovelWriter 插件分支

本分支（`opennovelwriter`）提供适配开源小说写作工具 **[OpenNovelWriter](https://github.com/vibe-creator-art/OpenNovelWriter)** 的 **`ST-PresetAssistant v2.0.1`（故事模式）** 原生插件包。

将其安装至 OpenNovelWriter 的 `plugins/starlight-preset/` 目录后，会自动覆盖 OpenNovelWriter 内置的 `plugin-examples/starlight-preset`（v1.8.0）示例插件，提供完整的 **v2.0.1 提示词预设、双配套 Skill 与支持 5 套局部覆盖方案的可拖拽悬浮控制窗**。

> 原上游 `preset/`、`CHANGELOG.md`、`LICENSE` 与根目录 `package.json` 保持与 `main` 分支完全一致（0 字节改动）。

---

## 包含内容

| 路径 | 说明 |
| :--- | :--- |
| [`plugin.json`](plugin.json) | OpenNovelWriter 插件清单（`name`: 星光预设，`version`: `2.0.1`） |
| [`changes.patch`](changes.patch) | 编辑器宿主最小补丁（挂载悬浮控制窗与格式菜单显隐入口） |
| [`files/web/src/presets/assets/preset-starlight.json`](files/web/src/presets/assets/preset-starlight.json) | 编译生成的 `预设-星光续写`（`revision: 2.01`，共 `21` 项输入） |
| [`files/web/src/skill-presets/assets/`](files/web/src/skill-presets/assets/) | 双配套 Skill：`星光-Agent直写` 与 `星光-模型写作`（`revision: 2.01`） |
| [`files/web/src/plugins/starlight-preset/`](files/web/src/plugins/starlight-preset/) | 悬浮控制窗、5 套局部覆盖方案存储（`schemaVersion: 2`）、中英双语文案与测试 |
| [`files/web/src/app/api/plugins/starlight-preset/route.ts`](files/web/src/app/api/plugins/starlight-preset/route.ts) | GET / PUT / POST 服务端路由（含旧版升级选项失效回退逻辑） |
| [`scripts/build-onw-preset.mjs`](scripts/build-onw-preset.mjs) | 零依赖预设编译脚本（从 `preset/latest/ST-PresetAssistant_V2.0.1.json` 生成） |
| [`scripts/validate-onw-plugin.mjs`](scripts/validate-onw-plugin.mjs) | 零依赖插件校验脚本（清单、补丁、路径安全、选项交叉校验、幂等构建） |

---

## 安装方式

### 方式一：Git 克隆（推荐）

在你的 `OpenNovelWriter` 项目根目录下执行：

```bash
git clone -b opennovelwriter https://github.com/NoahFoya/ST-PresetAssistant.git plugins/starlight-preset
```

### 方式二：ZIP 解压安装

1. 在 GitHub 切换到 `opennovelwriter` 分支并下载 ZIP 压缩包。
2. 解压并重命名目录为 `starlight-preset`，放入 `OpenNovelWriter/plugins/starlight-preset/`（确保 `plugin.json`、`changes.patch`、`files/` 直接位于该目录下）。

### 检查与启用插件

```bash
# 检查插件兼容性与补丁冲突
bash plugin.sh check starlight-preset

# 交互式管理 / 应用插件
bash launcher-plugins.sh
```

启用并启动 OpenNovelWriter 后，打开任意小说编辑器页面，点击右侧 `✨` 星光悬浮球即可一键安装（或原地升级）`预设-星光续写` 与双配套 Skill。

---

## 相比 OpenNovelWriter 内置示例（v1.8.0）的升级内容

- **预设版本升级**：`metadata.revision` 从 `1.8` 升至 `2.01`，支持悬浮窗内检测并原地升级提示词与配套 Skill。
- **输入模块扩展（18 → 21 项）**：除 `sl_extra`（额外信息）外，新增 `sl_monologue`（内心独白）、`sl_story_control`（剧情控制）、`sl_story_resistance`（剧情阻力），共 **20 项可调控制项**。
- **三体裁写作规范**：`sl_writing_spec` 从 `general`/`relaxed` 升级为 **`小说`（默认）/ `视觉小说` / `RPG模拟`**。
- **6 档篇幅 + 自定义字数**：`sl_length` 升级为 `内容优先 (自适应)`（默认）、`较短`、`适中`、`较长`、`长`、`章回`，并保留与下拉互斥的自定义参考字数输入。
- **5 套局部覆盖方案（`schemaVersion: 2`）**：出厂方案精简为 `默认 / 日轻 / 暧昧拉扯 / 肉文 / 本子风`。仅「默认」重置全部 14 项方案字段，其余 4 套省略 `sl_pov`、`sl_length`、`sl_nsfw_bias`、`sl_plot_tendency`、`sl_personality_tendency`、`sl_nsfw_settings`，切换方案时保留作者当前设置（含自定义字数输入框草稿），同时兼容旧版 v1 完整快照。
- **平滑升级回退**：升级安装时启用 `preserveNewDefaultsOnAllInvalid`，旧版已移除的选项 ID（如 `yd_writing_spec_general`）自动回退至 v2.0.1 默认值，不清空为空白。
- **细节与文案同步**：`sl_cot_pre` 中 `防谄媚读心` 更新为 `防读心与防迎合`（保留 ID `yd_cot_knowledge`）；系统提示词与双 Skill 同步清除旧版酒馆宏及残余旧措辞。

---

## 本地开发与校验

要求 Node.js 22+（零第三方 npm 依赖）：

```bash
# 重新生成 preset-starlight.json
node scripts/build-onw-preset.mjs

# 校验插件结构、安全路径、补丁头、预设/常量/Skill 一致性与幂等性
node scripts/validate-onw-plugin.mjs
```

> 说明：`files/web/src/plugins/starlight-preset/starlight.test.ts` 依赖 OpenNovelWriter 宿主 `web/` 运行时模块（如 `@/lib/prompt-template-render`），需在安装进 OpenNovelWriter 后由宿主测试环境执行。

---

## 版权与开源协议

本分支继承上游仓库 [LICENSE](LICENSE)（**CC BY-NC-ND 4.0**，署名-非商业性使用-禁止演绎）：

- 原预设提示词模块、方案配置与说明文案版权归原作者 **`NoahFoya`** 所有，允许免费个人非商业使用与学习参考，请保留署名与仓库出处。
- 严禁商业用途、付费打包或未经授权修改后二次分发。
- 仓库地址：`https://github.com/NoahFoya/ST-PresetAssistant`
- 联系邮箱：`noahfoya@gmail.com` ｜ Discord：`noahfoya`
