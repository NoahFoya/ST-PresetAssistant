// Pure constants, task specs, param profiles, regex constants, tooltip & help dictionaries.
const PRESET_VERSION = "__PRESET_VERSION__";
const GITHUB_REPO = "NoahFoya/ST-PresetAssistant";
const GITHUB_REPO_URL = "https://github.com/" + GITHUB_REPO;
const GITHUB_CHANGELOG_URL = "https://github.com/" + GITHUB_REPO + "/blob/main/CHANGELOG.md";
const CONTACT_EMAIL = "noahfoya@gmail.com";
const CONTACT_DISCORD = "noahfoya";
const LICENSE_NAME = "CC BY-NC-ND 4.0";
const GITHUB_PACKAGE_URLS = [
  "https://raw.githubusercontent.com/" + GITHUB_REPO + "/main/package.json",
  "https://cdn.jsdelivr.net/gh/" + GITHUB_REPO + "@main/package.json",
];
const ROOT_EL_ID = "yd-floating-root";
const STYLE_EL_ID = "yd-floating-style";
const CARD_STYLE_EL_ID = "yd-card-style";
const PREFS_STORAGE_KEY = "yd_assistant_prefs";
const PREFS_SCHEMA_VERSION = 2;
const GLOBAL_PROFILES_VAR = "yd_assistant_profiles";
const PROFILES_SCHEMA_VERSION = 4;
const RELEASE_NOTICE = {
  version: PRESET_VERSION,
  title: "更新说明 · v" + PRESET_VERSION,
  highlights: [
    "提示词与文风全面升级（120 模块）：写作规范重构为小说 / 视觉小说 / RPG模拟三体裁，篇幅扩展至 6 档（默认内容优先自适应），新增故事模式专属 3 档内心独白、4 档剧情控制、3 档剧情阻力与角色扮演专属 3 档游玩难度，精修 12 档纯规范文风并理顺核心规则、莉莉丝人设与 NSFW 增强表述。",
    "三层记忆与总结重构：「记忆」页签拆分为笔记 / 摘要 / 总结 / 设置四子页签，支持可选「关键词：」首行与笔记工具；总结改为酒馆原生只读采集上下文，支持 API 预设 / 自定义 API、自定义提示词、发包预览与取消生成。",
    "方案管理重构：切换下拉框仅加载草稿，点击「应用」才写入预设；功能方案按预设分组排序并支持「保持预设设置 / 不启用 / 使用勾选项」；参数方案统一为简洁表单行并全量保存 13 项参数。",
    "正则与卡片全面去 iframe 化：全 6 张卡片支持右上角默认展开 / 折叠、动态楼层编号切换与流式防闪烁；首位新增写入净化正则，共 20 条内置正则（默认全部启用）。升级至 V2.0.0 前请提前留存旧版笔记与方案配置。",
  ],
};
const CARD_TOKEN_NAMES = [
  "--yd-card-bg",
  "--yd-card-surface",
  "--yd-card-fg",
  "--yd-card-muted",
  "--yd-card-border",
  "--yd-card-accent",
  "--yd-card-accent-fg",
  "--yd-card-accent-soft",
];
const CARD_BG_SWATCHES = [
  { hex: "#17171c", name: "曜石黑" },
  { hex: "#1d2f45", name: "普鲁士蓝" },
  { hex: "#2e241f", name: "咖啡棕" },
  { hex: "#2c2538", name: "烟灰紫" },
  { hex: "#efe4d2", name: "羊皮米" },
  { hex: "#e3ece7", name: "冰雾青" },
  { hex: "#faf8fb", name: "云白纸" },
];
const DEFAULT_CARD_THEME_CONFIG = {
  bgHex: "#17171c",
  syncAccent: true,
  customAccentHex: "#c69352",
};
const DEFAULT_CARD_FOLD_CONFIG = {
  think: false,
  notes: true,
  summary: true,
  recap: true,
  options: true,
};
const DEFAULT_FLOOR_DISPLAY_MODE = "floor";
const RENDER_MODULE_IDS = ["yd_writing_spec_render", "yd_add_settings_render", "yd_exec_rules_render"];
const DEFAULT_EXPANDED_PRESET_CATEGORY = "core_settings";
const DEFAULT_CORE_TASK_ID = "yd_task_continue";
const DEFAULT_CORE_TASK_SPEC = {
  enableRenders: true,
  oneShot: false,
  pillTone: "default",
  pillHint: "",
  warn: false,
  toastMsg: "",
};
const CORE_TASK_SPECS = {
  yd_task_continue: Object.assign({}, DEFAULT_CORE_TASK_SPEC),
  yd_task_discuss: {
    enableRenders: false,
    oneShot: false,
    pillTone: "warn",
    pillHint: "剧情讨论中",
    warn: true,
    toastMsg: "已开启「剧情讨论」（暂停剧情推进与格式汇总，保留聊天历史与已有总结）",
  },
  yd_task_idle: {
    enableRenders: false,
    oneShot: false,
    pillTone: "warn",
    pillHint: "空载模式中",
    warn: true,
    toastMsg: "已开启「空载模式」（暂缓常规汇总、笔记注入与自动总结，可随时切回）",
  },
};
const PRESET_CATEGORIES = [
  {
    key: "core_settings",
    title: "核心设置",
    groups: ["AI人设", "核心规则", "核心任务"],
  },
  {
    key: "narrative",
    title: "叙事要求",
    groups: ["视角", "文风", "节奏", "篇幅", "写作规范", "描写侧重", "描写增强", "内心独白", "NSFW倾向", "NSFW增强"],
  },
  {
    key: "additional",
    title: "附加设定",
    groups: ["剧情倾向", "性格倾向", "NSFW设定"],
  },
  {
    key: "execution",
    title: "执行规则",
    groups: ["输入处理", "代写边界", "剧情控制", "游玩难度", "剧情阻力", "前置思考", "主思考", "格式要求"],
  },
];

const COLOR_SWATCHES = [
  { hex: "#d46b94", name: "绯红" },
  { hex: "#3b9eff", name: "科技蓝" },
  { hex: "#18a4e0", name: "海盐鲸蓝" },
  { hex: "#c69352", name: "琥珀" },
  { hex: "#59a985", name: "翠玉" },
  { hex: "#9575d8", name: "紫藤" },
  { hex: "#828c9c", name: "石板" },
];

const DEFAULT_PANEL_ACCENT = "#c69352";

const PANEL_TABS = [
  { key: "preset", label: "功能列表" },
  { key: "params", label: "模型参数" },
  { key: "regex", label: "正则" },
  { key: "memory", label: "记忆" },
  { key: "assistant", label: "助手设置" },
];

const REASONING_EFFORT_OPTIONS = [
  { value: "auto", label: "auto" },
  { value: "low", label: "low" },
  { value: "medium", label: "medium" },
  { value: "high", label: "high" },
  { value: "max", label: "max" },
];

const PRESET_HELP_MAP = {
  "AI人设": "ai_persona",
  "核心规则": "core_rules",
  "视角": "pov",
  "文风": "style",
  "节奏": "pace",
  "篇幅": "length",
  "写作规范": "writing_spec",
  "描写侧重": "focus",
  "描写增强": "desc_addon",
  "内心独白": "monologue",
  "NSFW倾向": "nsfw_bias",
  "NSFW增强": "nsfw_addon",
  "剧情倾向": "plot_tendency",
  "性格倾向": "personality_tendency",
  "NSFW设定": "nsfw_settings",
  "输入处理": "input_mode",
  "代写边界": "player_control",
  "剧情控制": "story_control",
  "游玩难度": "difficulty",
  "剧情阻力": "story_resistance",
  "前置思考": "think_pre",
  "主思考": "think_main",
  "格式要求": "format_spec",
  "核心任务": "core_task",
};

const HELP_TOPICS = {
  ai_persona: [
    { k: "本组功能", v: "可选的协作搭档语气，默认关闭，不影响其余叙事与规则模块生效。" },
    { k: "使用规则", v: "单选且可关闭；全部关闭时不附加额外人设语气。" },
  ],
  core_rules: [
    { k: "本组功能", v: "设定互动模式，决定由玩家固定扮演主角，还是由 AI 统筹扮演故事中的全部角色。" },
    { k: "跨组联动", v: "单选且必选一项；切至「故事模式」隐藏「代写边界」「游玩难度」、显示「内心独白」「剧情控制」「剧情阻力」，并同步切换「主思考」对应条目。" },
  ],
  pov: [
    { k: "本组功能", v: "设定正文默认采用的人称视角，以及叙述可覆盖的见闻与心理范围。" },
    { k: "使用提醒", v: "单选且可关闭；若角色卡或开场白已约定特定人称，切换前需留意是否一致。" },
  ],
  style: [
    { k: "本组功能", v: "决定正文的语言质感、句式节奏、表达审美与对白风格，适配日常、冲突与NSFW场景。" },
    { k: "适用范围", v: "单选且可关闭；仅调整文字表达方式，不改变原有世界观与人物设定。" },
  ],
  pace: [
    { k: "本组功能", v: "控制本轮剧情的时间流速与事件推进速度，决定细写当前片刻或略过过渡直入下一节点。" },
    { k: "搭配说明", v: "单选且可关闭；本组控制剧情推进快慢，可与下方「篇幅」分别独立配置。" },
  ],
  length: [
    { k: "本组功能", v: "设定单次回复的正文参考字数，或设为「内容优先」随场景内容自适应。" },
    { k: "使用规则", v: "单选且可关闭；默认「内容优先」，仅控制正文体量，不干涉剧情节奏与描写重心。" },
  ],
  writing_spec: [
    { k: "本组功能", v: "按阅读体裁设定正文组织方式：小说偏完整叙事，视觉小说偏对白与即刻反应，RPG模拟偏条件与行动结果。" },
    { k: "使用说明", v: "单选且可关闭；默认「小说」，关闭时不注入体裁规范。" },
  ],
  focus: [
    { k: "本组功能", v: "设定本轮正文的主要描写重心（均衡、对话、动作、外貌、心理或环境）。" },
    { k: "与描写增强区别", v: "单选且可关闭；本组决定整段主笔墨分配，局部补充细节由下方「描写增强」控制。" },
  ],
  desc_addon: [
    { k: "本组功能", v: "针对服饰、感官、潜台词或关键瞬间增加具体描写比重。" },
    { k: "使用规则", v: "支持多选或全部关闭；按当前阅读偏好勾选，可与文风及描写侧重自由搭配。" },
  ],
  monologue: [
    { k: "本组功能", v: "仅在「故事模式」下可用，为角色提供不同程度的内心独白演绎，化入叙述段落与对白自然区分。" },
    { k: "跨组联动", v: "单选且可关闭；切回「角色扮演」时自动隐藏并停用。" },
  ],
  nsfw_bias: [
    { k: "本组功能", v: "决定写NSFW场景时笔墨优先落在哪类细节上：中性向均衡呈现，男性向偏重体态神情与动作张力，女性向偏重切肤体感与心绪起伏。" },
    { k: "设定优先", v: "单选且可关闭；只调整描写重心，不预设主被动关系。" },
  ],
  nsfw_addon: [
    { k: "本组功能", v: "为NSFW场景叠加专项表现：拟声词与喘息台词、夸张生理反应，或放开体力、次数与尺寸限制。" },
    { k: "独立生效", v: "支持多选或全部关闭；即使关闭上方「NSFW倾向」，已勾选条目仍照常生效。" },
  ],
  plot_tendency: [
    { k: "本组功能", v: "为剧情附加额外的故事走向倾向（如自我攻略、迪化脑补、修罗场、巧合或喜剧反差）。" },
    { k: "使用规则", v: "支持多选或全部关闭；作为外在剧情倾向叠加，仍保留各角色原有身份与性格。" },
  ],
  personality_tendency: [
    { k: "本组功能", v: "为在场角色叠加共有的相处性格倾向（无邪、病娇或傲娇）。" },
    { k: "组合提醒", v: "支持多选或全部关闭；方向相反的倾向同时开启会互相抵消。" },
  ],
  nsfw_settings: [
    { k: "本组功能", v: "收纳偏成人向的世界观与体质设定（无论日常互动还是NSFW场景皆作为故事前提持续成立，仅在相关人物或气氛触及时自然体现）。" },
    { k: "生效方式", v: "支持多选或全部关闭；在无关日常场景不强求显露，开启后仍保留各角色原有性格差异。" },
  ],
  input_mode: [
    { k: "本组功能", v: "决定模型如何处理玩家本轮输入——直接承接其结果往下写，或先将其扩写为本轮开场再续写。" },
    { k: "使用规则", v: "单选且可关闭；在角色扮演与故事模式下通用，配合当前控制边界生效。" },
  ],
  player_control: [
    { k: "本组功能", v: "限定模型在角色扮演模式下可代写玩家主角（{{user}}）言行与反应的边界。" },
    { k: "显示条件", v: "单选且可关闭；仅在「角色扮演」模式下显示，切至「故事模式」自动隐藏；各档位均保留玩家明确给出的拒绝与底线。" },
  ],
  story_control: [
    { k: "本组功能", v: "控制故事模式下 AI 单轮的推进范围与关键节点停驻边界（严控关键节点 / 仅控NSFW节点 / 稳步推进 / 自由推进）。" },
    { k: "显示条件", v: "单选且可关闭；仅在「故事模式」下显示，切回「角色扮演」自动隐藏并停用，内置功能方案默认保持预设设置。" },
  ],
  difficulty: [
    { k: "本组功能", v: "调节角色扮演中的事态条件、行动成败与在场角色防备门槛（轻松 / 标准 / 困难），各档均守住人物性格与基本立场。" },
    { k: "显示条件", v: "单选且可关闭；仅在「角色扮演」模式下显示，切至「故事模式」自动隐藏并停用，内置功能方案默认保持预设设置。" },
  ],
  story_resistance: [
    { k: "本组功能", v: "调节故事模式中事态顺逆、冲突代价与各方角色的防备和让步门槛（宽松 / 常规 / 严格），防止剧情或角色无故白给。" },
    { k: "显示条件", v: "单选且可关闭；仅在「故事模式」下显示，切回「角色扮演」自动隐藏并停用，内置功能方案默认保持预设设置。" },
  ],
  think_pre: [
    { k: "本组功能", v: "按需附加三类构思约束：角色知情与立场核对、多人同场互动协调、同人原作与已改写设定校准。" },
    { k: "使用规则", v: "支持多选或全部关闭；即使关闭「主思考」，本组仍独立生效。" },
  ],
  think_main: [
    { k: "本组功能", v: "设定动笔前的构思方式：轻量梳理、深入推演、初案复核或按主要角色视角代入推演。" },
    { k: "显示开关", v: "单选且可关闭；仅控制推理方法，是否在正文前输出思考过程由「输出思考面板」控制。" },
  ],
  format_spec: [
    { k: "本组功能", v: "控制正文前后附带输出的结构化格式块（<draft> 思考草稿、<scene> 场景状态栏、<options> 剧情选项）及兼容外部格式规则。" },
    { k: "联动与方案", v: "支持多选或全部关闭；生成的标签可在「正则」页美化或隐藏，功能方案中可单独配置。" },
  ],
  core_task: [
    { k: "本组功能", v: "决定发送后本轮执行的核心指令：正常续写故事、暂停剧情商讨大纲与设定，或进入空载模式。" },
    { k: "切换机制", v: "单选且必选；切至非续写任务时暂缓写作与格式汇总并保留原开关；剧情讨论保留历史与总结，空载模式同时暂停笔记注入与自动总结。" },
  ],
  profiles: [
    { k: "存储位置", v: "方案跨预设通用，与当前预设解耦；切换下拉框仅加载到编辑器，点击「应用」才会写入当前预设。" },
    { k: "完整覆盖", v: "参数方案保存全部 13 项模型参数，点击「应用」时完整写入当前预设。" },
  ],
  feature_profiles: [
    { k: "存储位置", v: "方案跨预设通用，与当前预设解耦；切换下拉框仅加载到编辑器，点击「应用」才会写入当前预设。" },
    { k: "局部覆盖", v: "单选组支持「保持预设设置 / 不启用（非必选组）/ 具体选项」，多选组支持「保持预设设置 / 不启用 / 使用勾选项」；「主思考」按档位自动匹配当前模式，「代写边界」「游玩难度」仅在角色扮演生效，「内心独白」「剧情控制」「剧情阻力」仅在故事模式生效。" },
  ],
  budget: [
    { k: "本组功能", v: "配置 API 层的模型原生思考深度、最大回复长度（Token）、最大上下文长度（Token），以及原生思考与流式输出开关。" },
    { k: "额度说明", v: "原生思考过程会消耗最大回复长度（Token）额度；调高思考深度时需相应预留足够上限。" },
  ],
  sampling: [
    { k: "本组功能", v: "调节模型采样的随机发散度（Temperature）与候选词概率截断范围（Top-P）。" },
    { k: "使用说明", v: "一般可直接使用参数方案卡片中的预设值，按实际输出表现再做微调。" },
  ],
  advanced: [
    { k: "本组功能", v: "配置次级采样截断（Top-K / Min-P / Top-A）与重复词惩罚参数（频率 / 存在 / 重复惩罚）。" },
    { k: "报错处理", v: "部分 API 不支持惩罚或次级采样参数并报 400 错误时，点击标题右侧可一键清零惩罚项。" },
  ],
  regex_beautify: [
    { k: "本组功能", v: "将正文中的结构化标签在聊天界面渲染为折叠面板、信息卡片或交互选项。" },
    { k: "作用边界", v: "仅影响界面显示，不改聊天记录；剧情选项仅在最近 2 层渲染，其余卡片全楼层生效，均先于隐藏规则执行。" },
  ],
  regex_hide: [
    { k: "本组功能", v: "在界面中隐藏未被美化规则处理的原始结构化标签区块。" },
    { k: "数据保留", v: "全楼层生效：仅隐藏显示，原始标签内容仍完整保留在聊天记录中。" },
  ],
  regex_cleaner: [
    { k: "本组功能", v: "发送历史消息前自动清理过期标签、原生思考标签，并控制近远层摘要/正文切换。" },
    { k: "作用边界", v: "只在发送前清理历史消息，不改界面显示与聊天记录。" },
  ],
  regex_other: [
    { k: "本组功能", v: "存放思考块内标签写入净化、双端完结标记清理，以及第三方扩展或用户新建正则。" },
    { k: "维护操作", v: "支持逐条开关、编辑参数或删除。" },
  ],
  memory_panel: [
    { k: "笔记", v: "保存在当前会话变量中，按编号（#1、#2…）管理，支持可选「关键词：」首行、锁定与玩家侧归档（归档内容对 AI 不可见）；开启后仅在「续写故事」时附带发送。" },
    { k: "摘要", v: "随 AI 回复写在楼层末尾（<summary>），支持可选「关键词：」首行；与总结彼此独立，配合「保留正文层数」决定发给 AI 时是「仅发正文」「仅发摘要」还是「正文+摘要」。" },
    { k: "总结", v: "将选定区间整理为独立总结楼层（<recap>）并隐藏原楼层，支持可选「关键词：」首行与手动取消生成；生成过程不改动当前对话状态。" },
    { k: "存储归属", v: "功能开关与「保留正文层数」随预设保存；自动总结、编号显示、卡片折叠偏好、总结 API、上下文勾选与自定义提示词仅存本机浏览器（重置时保留 API 配置）。" },
  ],
};

const ITEM_TOOLTIPS = {
  yd_persona_lingyin: "温和沉稳的协作搭档，侧重生活细节、人情往来与人物细微反应。",
  yd_persona_lilith: "魅魔气质的直爽搭档，聊天讨论时口无遮拦爱讲荤段子，写故事偏爱吸引拉扯、情欲互动与心动反差。",
  yd_persona_ark: "冷静理性的协作搭档，侧重条件、阻力与处境对行动结果和代价的实际影响。",
  yd_persona_dafeiyu: "轻量直爽的协作搭档语气，兼顾日常互动、脑洞展开与成人剧情。",
  yd_core_rules_roleplay: "玩家固定扮演主角 {{user}}，AI 负责环境局势推演与其余在场角色的扮演。",
  yd_core_rules_story: "不设玩家固定主角，玩家从故事外提供前提或走向，AI 统筹扮演故事中的全部角色。",
  yd_pov_1st: "以 {{user}} 的第一人称“我”叙述，只写“我”的当下见闻，不直写他人未表露心理。",
  yd_pov_2nd: "以第二人称“你”指代 {{user}} 叙述，只写“你”的当下见闻，他人心理通过外在言行侧面呈现。",
  yd_pov_3rd_limited: "以 {{user}} 的姓名为主、“他/她”为辅展开第三人称限知叙述，仅写其亲见亲闻，不透视他人心理。",
  yd_pov_omniscient: "采用第三人称全知视角，可在不同地点、势力与人物间切换聚焦并展现各角色私下行动与心理。",
  yd_style_natural: "平实自然的现代白话，从容平视讲故事，用寻常鲜活的细节带出现场实感，对白像真人平时搭腔。",
  yd_style_light_novel: "轻快明朗、顺畅好读的现代轻小说笔调，舒爽短段与鲜活口语往来，带出轻巧活泼的互动与反差。",
  yd_style_delicate: "细腻敏锐的心理叙事笔调，从具体由头一层层写出念头转折与情绪起伏，长短句配比衬托心境变化。",
  yd_style_web_brisk: "明快爽利的中文网文笔调，直切焦点、短句轻段因果直推，同时把交手阻碍与互动实感写扎实。",
  yd_style_light_literature: "清朗顺畅、富有文学美感的现代小说笔调，画面层次细腻、景物自然照应人物，情绪与冲突照样写足。",
  yd_style_classical: "以清朗白话为骨、融入古典白话语感与章法，句拍顿挫分明，讲究身份称谓、礼数分寸与举止神态。",
  yd_style_western_trans: "经典外国文学译本语感，重视空间光影与器物质感，长短句层次从容，对白带西式礼节与机锋。",
  yd_style_slice_of_life: "冷静实在的白描路子，短句顺叙、动词准确，重现场实感与平实口语，不由旁白抒情点题。",
  yd_style_erotica: "中文现当代文学情色笔调，语言讲究、画面饱满鲜明，日常具体生动，亲密性爱直白浓烈。",
  yd_style_sensual: "现代情感小说笔调，重人物魅力吸引、试探进退与感情变化，亲密性爱把肉体反应与情意波动揉在一处。",
  yd_style_pulp_smut: "地道中文通俗成人大白话，直来直去不端文艺架子，痛快写透色气肉感、性爱交合、水声热汗与鲜活荤话。",
  yd_style_fervor: "日系 Galgame 与成人轻小说官能笔调，重贴身情绪沉浸、细腻直白体感、色气肉感与鲜活喘息对白。",
  yd_pace_slow: "放慢时间行进，停留在当下这一刻细写神情、停顿、语气起伏与细微变化。",
  yd_pace_auto: "按事件分量自动调节详略：关系、认知、线索、策略或日常滋味有新动向或值得细品时从容展开，纯赶路等无新动向的过场简略带过。",
  yd_pace_fast: "略去静态环境铺陈与无效寒暄，直接聚焦核心目的、意图交锋与事件结果。",
  yd_pace_jump: "略过等待、休息、赶路等无抉择过渡期，直接切入下一关键时间点或新场景并在段首交代时空。",
  yd_length_adaptive: "不设固定字数，正文体量随场景内容自然增减。",
  yd_length_short: "参考正文长度约 600–1200 字，仅作篇幅参考。",
  yd_length_medium: "参考正文长度约 1200–1800 字，仅作篇幅参考。",
  yd_length_long: "参考正文长度约 1800–2400 字，仅作篇幅参考。",
  yd_length_very_long: "参考正文长度约 2400–3000 字，仅作篇幅参考。",
  yd_length_chapter: "参考正文长度 3000 字以上（章回篇幅）。",
  yd_writing_spec_novel: "常规小说体裁：时代用词一致、画面与情绪铺垫扎实、双引号规范对白与换人分段，适合绝大多数连载故事。",
  yd_writing_spec_vn: "视觉小说体裁：以角色台词、即刻神态与轻快短段推动戏份，景物从简、切场明快，贴合 Galgame 与 AVG 阅读节奏。",
  yd_writing_spec_rpg: "RPG模拟体裁：清晰交代位置、条件、阻力与行动成败后果，支持轻度跑团风叙事并顺畅融入设定自带的检定机制。",
  yd_focus_balance: "顺应当前场景重点自然分配笔墨，对话、动作、情绪流露或环境气氛哪头出彩就重点写活，不平均塞满。",
  yd_focus_dialogue: "以人物对话交锋、追问、打断与潜台词为主体，动作与环境仅简笔交代。",
  yd_focus_action: "以连贯肢体动态为主体，写清距离、发力、受阻与伴随的眼神脸色变化。",
  yd_focus_appearance: "紧扣光线、距离与举手投足充分刻画人物相貌神态、身形体态、气质与衣着装束，随互动自然铺开而不生硬罗列。",
  yd_focus_psychology: "重点刻画人物当下的心思起伏、判断权衡与言行背后的真实缘由，写清内心变化如何牵动后续反应。",
  yd_focus_environment: "重点描写空间格局、光影冷暖、声音气味与陈设变化，以环境氛围呼应人物处境。",
  yd_desc_attire: "写到衣着与配饰时，具体刻画剪裁、材质、配色、穿戴状态及衣料随动作和光线的变化。",
  yd_desc_sensory: "加强场景里的冷暖、触感、声响、气味、光影与轻重力道等具体感官描写。",
  yd_desc_subtext: "话里有话或有所保留时，把真实意思落在措辞、话题取舍、语气与言行反差里。",
  yd_desc_climax: "在场景里需要着力突出的关键瞬间集中笔墨，写清具体细节、神态姿态、动作变化与现场气氛。",
  yd_monologue_subtle: "故事模式专用：在当前视角允许直写内心的人物身上，于念头一转或心绪受触动的关键处点出一两句直白心声。",
  yd_monologue_balanced: "故事模式专用：在当前视角允许直写内心的人物身上，伴随互动与应对适度穿插贴合本人语气的直白心声。",
  yd_monologue_rich: "故事模式专用：在当前视角允许直写内心的人物身上，于关键对话、独处或心境起伏时充分展开连贯直白心声。",
  yd_nsfw_bias_neutral: "均衡兼顾外显神态、动作张力、切肤体感与情绪变化，不预先偏向单一感受层面。",
  yd_nsfw_bias_male: "偏重体态质感、皮肤细节、肌理神情与动作节奏等外显细节；只管描写重心，不预设性别站位或主被动。",
  yd_nsfw_bias_female: "贴近切肤冷暖分量与情绪起伏的内在体会；只管描写重心，不预设主被动或削弱局势推演。",
  yd_nsfw_detail_manga_sfx: "NSFW场景里加上漫画或本子风的拟声词（撞击、淫水搅动、拍打水声与喘息），角色开口也带出直白火辣、断断续续的喘息台词。",
  yd_nsfw_detail_exaggerated: "放开采用漫画、本子式强烈夸张生理表现，按角色实际身体条件层层放大前戏敏感反应、体液丰沛、剧烈晃动咬吸与高潮失神抽搐、潮吹喷溅等直白反应。",
  yd_nsfw_detail_nonrealistic: "NSFW场景中放开现实里的体力、恢复间隔、次数、尺寸与承受限制，按角色实际身体条件写透长时纠缠、连番高潮与浓稠灌满；空间、姿态、衣物与知情照常连贯。",
  yd_add_self_romance: "非死敌关系下，在场角色容易将 {{user}} 的寻常互动、冷淡或沉默往“对方在意自己”的方向自我说服，陷进去多深随性情与交情而异。",
  yd_add_dihua: "部分看在眼里或听在耳里的角色容易将 {{user}} 的寻常言行或沉默解读为深谋远虑的布局与试探，程度取决于各自阅历与立场。",
  yd_add_shura: "多位对 {{user}} 或核心人物心存好感或有感情牵扯的角色同场时，容易流露争宠与较劲，内敛者暗中机锋，强硬者直接针锋相对。",
  yd_add_coincidence: "在关键转折处更容易出现契合当下条件的意外插曲，用于松动僵局或撮合碰面，彼此留出正常间隔。",
  yd_add_comedy: "日常带着轻松好笑的荒诞反差，角色越认真较劲或各说各话越易闹乌龙，笑点贴合原时代口吻。",
  yd_add_innocent: "卷入纠葛的主要角色更容易往单纯善意方向理解他人言行，程度因人而异并顺着各自口吻流露。",
  yd_add_yandere: "对主角动了真情或结下深厚羁绊的角色容易生出强烈占有欲与偏执，察觉疏离或旁人靠近时会敏感多疑、执意留住对方。",
  yd_add_tsundere: "心存好感或关系亲近的角色更容易嘴硬逞强却在行动里偏心，贴合原有教养与口吻，程度因人而异。",
  yd_add_lust: "角色感官格外敏锐，近身碰触、对视或气氛起情欲引动时易生难耐渴求；寻常公事照常推进。",
  yd_add_corruption: "接连经受越界试探与诱惑时，原本底线会随让步慢慢松动、改观乃至沉溺，转变节奏随底色和前情积累推进。",
  yd_add_ideal_body: "主要人物在保留各自原有容貌与体格特征的前提下，体态比例耐看、敏感度出众且体力恢复远胜常人。",
  yd_add_dirty_talk: "挑逗、暧昧或情欲互动起兴时，更容易按各自性情说出露骨直白的调情话或欲望追问，寻常正事照旧。",
  yd_add_sex_proactive: "欲念或情意被眼前处境勾动时，角色依各自性格主动开口索取、发起贴近碰触并提议变换姿势与节奏。",
  yd_input_continue: "将玩家已写定的言行、情节前提与局面安排视作成立，正文直接承接结果与各方应对，未明结果顺势推演。",
  yd_input_expand: "忠实保留玩家写定的事实、人物举动与原意，顺着前文笔调与节奏把动作、对白或场景设想自然揉进开篇正文，再接写结果与各方应对。",
  yd_player_control_strict: "由玩家完全控制 {{user}}，在场他人照常自主言行与碰触，不代写 {{user}} 未明示的心思、立场、决定、释放与新行动。",
  yd_player_control_extend: "在场他人放开自主言行与碰触；对 {{user}} 仅顺延玩家明确意图内的无风险过场与应答，未明示心意、决策与释放留给玩家。",
  yd_player_control_free: "允许模型接管并完整刻画 {{user}} 的言行、对话与心理互动，但保留玩家已明确给出的拒绝与底线。",
  yd_story_control_strict: "故事模式专用：演活当前一幕，未经明确要求不跨入下一段主线，也不单轮决定重大抉择、立场改变或关系跨越。",
  yd_story_control_nsfw: "故事模式专用：常规与主线连贯展开；进入情欲与性爱场景后，未经明确要求不擅自跨入实质性爱或高潮与射精。",
  yd_story_control_steady: "故事模式专用：连贯展开当前场面与局部波折，按阶段逐步推进，遇到大转折或关键跨越时留出过程与停顿。",
  yd_story_control_free: "故事模式专用：除玩家明确写定的事实与走向外，由 AI 依人物性格与因果自主连贯推进较大段剧情与完整场面。",
  yd_difficulty_easy: "偏友好顺畅的角色扮演阻力：事态与条件更友好、偶有疏漏留有余地，NPC 守住根本立场但无冲突时更乐意配合。",
  yd_difficulty_normal: "如实推演的标准角色扮演阻力：事态顺逆与成败取决于各方本事与条件，NPC 按本性自然应对，不偏袒也不刁难。",
  yd_difficulty_hard: "高阻力的困难角色扮演尺度：局势复杂且容错偏低，尝试须有扎实准备与条件，NPC 主见与戒心更强、转变不易。",
  yd_story_resistance_loose: "偏顺畅温和的故事阻力：事态与条件更友好、容错更高，角色守住原本性格与根本立场，无根本冲突时更易沟通松口。",
  yd_story_resistance_normal: "如实推演的常规故事阻力：顺逆成败与代价取决于各方本事与条件，角色按本性自然周旋，既不凭空让步也不额外生事。",
  yd_story_resistance_strict: "高阻力的严格故事尺度：局势复杂且容错偏低，破局须有扎实准备与条件，角色戒心更强、态度与立场转变不易。",
  yd_cot_light: "轻度推演：抓住当下场合、已改写前提、{{user}} 已定言行，再按关键人物的认知常识、整体性格、所知信息与交情定出自然应对或自处。",
  yd_cot_light_story: "故事模式轻度推演：抓住当下场合、已写定情节与各人主次，再按关键人物的认知常识、整体性格、所知信息与交情定出自然应对或自处。",
  yd_cot_heavy: "深入推演：理清场合与 {{user}} 已定言行，再按人物认知常识、整体性格与有限信息想清理解、顾忌与应对，让偏好服从整个人格。",
  yd_cot_heavy_story: "故事模式深入推演：理清场合与全员主次，再按人物认知常识、整体性格与有限信息想清理解、顾忌与应对，让偏好服从整个人格。",
  yd_cot_review: "初案复核：先拟初步走向，再核对见闻范围、决定是否立足认知常识/整体性格/关系与场合（而非单凭局部偏好），以及成败代价与互动衔接。",
  yd_cot_review_story: "故事模式初案复核：先拟初步走向，再核对见闻范围、决定是否立足认知常识/整体性格/关系与场合（而非单凭局部偏好），以及成败代价与互动衔接。",
  yd_cot_role_immersion: "代入推演：挑关键人物按本人成长经历、常识认知、亲见亲闻与当前交情想清如何看待眼前事、有何顾忌及应对，再汇总主次。",
  yd_cot_role_immersion_story: "故事模式代入推演：挑推动场景的关键人物按本人成长经历、常识认知、亲见亲闻与当前交情想清如何看待眼前事、有何顾忌及应对，再汇总主次。",
  yd_cot_knowledge: "核对现场视听与遮挡范围，允许按阅历合理察言观色但不跳过见闻读心，并防止违背人设的无来由讨好。",
  yd_cot_multi_char: "三人及以上同场时排好主次与各自手头事务，兼顾视线所及与搭话呼应，自然互动。",
  yd_cot_fanfic_check: "同人或改编卡专用：确认原作阶段与已改写走势，理清认人、称呼与实力边界，拿不准的冷僻专名用身份称呼带过。",
  yd_feat_output_draft: "在正文前输出 <draft>...</draft>，以纯自然语言简明记下动笔前的场景判断与推演要点，独立于具体思考开关。",
  yd_feat_scene_status: "在正文前单独一行输出 <scene>时间｜地点｜在场人物</scene>，时空或人物变动时于新段前更新。",
  yd_feat_action_options: "在正文末尾输出 <options> 标签，给出 4–6 个方向有别且避开近轮重复的后续参考（不替玩家决定），不剧透暗线。",
  yd_feat_format_compat: "角色卡或前文含额外状态栏、数值标签时开启，保留外部格式并与正文及思考草稿隔离。",
  yd_mem_volumes: "允许生成并插入独立总结楼层；关闭后仅停止新增与自动总结，已有总结保持不变。",
  yd_mem_notes: "开启后在「续写故事」时附带当前生效的笔记列表并允许 AI 按需更新；可在「记忆 → 笔记」管理。",
  yd_mem_summary: "在回复末尾生成本轮事件摘要（<summary>），超出保留正文层数后替代原文发送；可在「记忆 → 摘要」管理。",
  yd_task_continue: "紧接聊天历史最新处，立足既定事实、人物当下的认知与性格及现场气氛自然续写本轮故事。",
  yd_task_discuss: "本轮暂停推进故事时间线及正文与格式输出，结合现有设定与历史记录探讨大纲或设定调整，切回续写后接着原进度继续。",
  yd_task_idle: "本轮暂停故事续写以及叙事、附加设定、格式规范、笔记注入与自动总结，按玩家当前指令直接执行。",
};

const PARAM_TOOLTIPS = {
  effort: {
    auto: "由 API 或模型自行决定 API 原生思考投入深度。",
    low: "启用低档 API 原生思考投入，耗时与输出 Token 消耗较低。",
    medium: "启用中档 API 原生思考投入，在响应耗时与推理深度间取中间值。",
    high: "启用高档 API 原生思考投入，分配更多推理步骤与 Token 额度。",
    max: "启用最高档 API 原生思考投入，分配上限级推理额度，响应耗时最长。",
  },
  switches: {
    request_thoughts: "控制是否请求 API 返回模型原生思考过程，与预设正文前的 draft 思考面板相互独立。",
    should_stream: "开启时流式逐段输出回复，关闭时等待整条回复生成完毕后一次性返回。",
  },
  inputs: {
    max_completion_tokens: "单次回复可生成的最大 Token 上限（API 原生思考过程同样计入该上限）。",
    max_context: "每次请求允许携带的最大上下文 Token 总量（含设定、预设与历史对话）。",
    temperature: "控制采样随机性：数值越低输出越集中稳定，数值越高用词越发散（默认 1.0）。",
    top_p: "核采样阈值：仅从累计概率达到 P 的候选词集合中采样，1.0 表示不截断。",
    top_k: "每步采样仅保留概率最高的 K 个候选词，填 0 表示关闭限制。",
    min_p: "过滤概率低于「最高词概率 × Min-P」的候选词，填 0 表示关闭。",
    top_a: "按当前最高候选词概率动态收紧采样阈值，填 0 表示关闭。",
    frequency_penalty: "按词频施加惩罚：同一词在上下文中出现次数越多，再次生成的概率越低（仅部分 API 支持，默认 0）。",
    presence_penalty: "按是否出现过施加惩罚：对已出现过的词统一降权以增加新词出现概率（仅部分 API 支持，默认 0）。",
    repetition_penalty: "对重复词句按倍率降低生成概率，默认 1.0 表示不施加额外惩罚。",
  },
};

const REGEX_TOOLTIPS = {
  "净化思考内标签": "写入存档：将 draft 与 think 系思考块内的非预期 XML/HTML 标签转为反引号文本，避免下游与角色卡正则误捕获",
  "[美化] 折叠思考面板": "界面显示：将 draft 区块渲染为可折叠思考面板",
  "[美化] 渲染场景状态栏": "界面显示：将 scene 标签渲染为横条式状态栏",
  "[美化] 渲染笔记更新": "界面显示：将 update_notes 更新块渲染为可折叠卡片",
  "[美化] 渲染摘要": "界面显示：将 summary 区块渲染为可折叠卡片",
  "[美化] 渲染总结": "界面显示：将 recap 区块渲染为可折叠卡片",
  "[美化] 渲染剧情选项": "界面显示：将 options 区块渲染为可折叠交互选项卡片",
  "[隐藏] 隐藏剧情选项": "界面显示：隐藏未美化的 options 区块",
  "[隐藏] 隐藏思考面板": "界面显示：隐藏未美化的 draft 区块",
  "[隐藏] 隐藏场景状态栏": "界面显示：隐藏未美化的 scene 标签",
  "[隐藏] 隐藏笔记更新": "界面显示：隐藏未美化的 update_notes 更新块",
  "[隐藏] 隐藏摘要": "界面显示：隐藏未美化的 summary 区块",
  "[隐藏] 隐藏总结": "界面显示：隐藏未美化的 recap 区块",
  "[历史清洗] 过滤思考面板与选项": "发前清理：从历史消息移除 draft 与 options 区块",
  "[历史清洗] 清理原生思考标签": "发前清理：移除历史正文外泄的原生思考标签",
  "[历史清洗] 清理场景状态栏": "发前清理：移除超出保留范围的旧 scene 标签",
  "[历史清洗] 清理笔记更新": "发前清理：移除历史消息中的 update_notes 更新块",
  "[历史清洗] 近层不发摘要": "发前清理：保留最近正文楼层时不发送 summary 区块",
  "[历史清洗] 远层不发正文": "发前清理：超出保留正文楼层且有摘要或旧总结时移除正文",
  "清理 </ToBeContinue> 标记": "双端清理：移除 AI 楼层结尾的 ToBeContinue 完结标记",
};

const DEFAULT_PARAM_SETTINGS = {
  reasoning_effort: "high",
  max_completion_tokens: 32768,
  max_context: 2000000,
  temperature: 1.0,
  top_p: 1.0,
  top_k: 0,
  min_p: 0,
  top_a: 0,
  frequency_penalty: 0,
  presence_penalty: 0,
  repetition_penalty: 1.0,
  request_thoughts: true,
  should_stream: true,
};

// 参数方案管理全部 13 项模型参数（含 max_context 与 should_stream）
const PARAM_PROFILES = [
  {
    id: "gemini_flash",
    label: "Gemini-Flash",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      max_context: 2000000,
      temperature: 1.0,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
      should_stream: true,
    },
  },
  {
    id: "gemini_pro",
    label: "Gemini-Pro",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      max_context: 2000000,
      temperature: 1.0,
      top_p: 1.0,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
      should_stream: true,
    },
  },
  {
    id: "claude",
    label: "Claude",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      max_context: 2000000,
      temperature: 1.0,
      top_p: 1.0,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
      should_stream: true,
    },
  },
  {
    id: "deepseek_flash",
    label: "DeepSeek-Flash",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 16384,
      max_context: 2000000,
      temperature: 1.3,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
      should_stream: true,
    },
  },
  {
    id: "deepseek_pro",
    label: "DeepSeek-Pro",
    badge: "auto",
    settings: {
      reasoning_effort: "auto",
      max_completion_tokens: 32768,
      max_context: 2000000,
      temperature: 1.3,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
      should_stream: true,
    },
  },
  {
    id: "gpt",
    label: "GPT",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      max_context: 2000000,
      temperature: 1.0,
      top_p: 1.0,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
      should_stream: true,
    },
  },
  {
    id: "grok",
    label: "Grok",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      max_context: 2000000,
      temperature: 0.75,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
      should_stream: true,
    },
  },
];

// 功能方案显式声明核心叙事、附加设定与思考分组（记忆开关在「记忆」页独立管理，不随方案切换）
const FEATURE_PROFILES = [
  {
    id: "default",
    label: "默认",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_natural"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_adaptive"],
      "写作规范": ["yd_writing_spec_novel"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": [],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": [],
      "主思考": ["yd_cot_heavy"],
    },
  },
  {
    id: "light_novel",
    label: "日轻",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_light_novel"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_adaptive"],
      "写作规范": ["yd_writing_spec_vn"],
      "描写侧重": ["yd_focus_dialogue"],
      "描写增强": [],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
    },
  },
  {
    id: "romance",
    label: "暧昧拉扯",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_sensual"],
      "节奏": ["yd_pace_slow"],
      "篇幅": ["yd_length_adaptive"],
      "写作规范": ["yd_writing_spec_novel"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_subtext"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": ["yd_cot_knowledge"],
      "主思考": ["yd_cot_heavy"],
    },
  },
  {
    id: "smut",
    label: "肉文",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_pulp_smut"],
      "节奏": ["yd_pace_slow"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_novel"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_sensory"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
    },
  },
  {
    id: "doujin",
    label: "本子风",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_fervor"],
      "节奏": ["yd_pace_slow"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_vn"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_sensory"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": ["yd_nsfw_detail_manga_sfx", "yd_nsfw_detail_exaggerated", "yd_nsfw_detail_nonrealistic"],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
    },
  },
  {
    id: "fanfic",
    label: "同人",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_natural"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_adaptive"],
      "写作规范": ["yd_writing_spec_novel"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": [],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": ["yd_cot_fanfic_check", "yd_cot_knowledge"],
      "主思考": ["yd_cot_role_immersion"],
    },
  },
  {
    id: "web_novel",
    label: "爽文",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_web_brisk"],
      "节奏": ["yd_pace_fast"],
      "篇幅": ["yd_length_adaptive"],
      "写作规范": ["yd_writing_spec_novel"],
      "描写侧重": ["yd_focus_action"],
      "描写增强": ["yd_desc_climax"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
    },
  },
  {
    id: "ensemble",
    label: "群像",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_natural"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_novel"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_subtext"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": ["yd_cot_knowledge", "yd_cot_multi_char"],
      "主思考": ["yd_cot_review"],
    },
  },
  {
    id: "classical",
    label: "古风",
    snapshot: {
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_classical"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_novel"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_attire", "yd_desc_subtext"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "前置思考": ["yd_cot_knowledge"],
      "主思考": ["yd_cot_role_immersion"],
    },
  },
];

const REGEX_HIDE_PREFIX = "[隐藏]";
const REGEX_BEAUTIFY_PREFIX = "[美化]";
const REGEX_CLEANER_PREFIX = "[历史清洗]";
const NEAR_SUMMARY_REGEX_ID = "b2c3d4e5-2114-4e8a-9b10-111122220014";
const NEAR_SUMMARY_REGEX_NAME = "[历史清洗] 近层不发摘要";
const FAR_PROSE_REGEX_ID = "b2c3d4e5-2129-4e8a-9b10-111122220029";
const FAR_PROSE_REGEX_NAME = "[历史清洗] 远层不发正文";
const DEFAULT_MEMORY_DEPTH = 10;
const NOTES_MODULE_ID = "yd_mem_notes";
const NOTES_STORE_VAR = "yd_notes_v1";
const NOTES_PROMPT_VAR = "yd_notes_prompt";
const NOTES_STORE_SCHEMA_VERSION = 2;
const MAX_NOTES_HISTORY = 30;
const VOLUMES_MODULE_ID = "yd_mem_volumes";
const SUMMARY_MODULE_ID = "yd_mem_summary";
const MEMORY_MANAGED_GROUP_KEY = "记忆";
const DEFAULT_AUTO_VOLUME_ENABLED = false;
const DEFAULT_VOLUME_BATCH_SIZE = 20;
const MIN_VOLUME_BATCH_SIZE = 1;
const MAX_VOLUME_BATCH_SIZE = 500;
const VOLUME_MSG_NAME = "总结";
const VOLUME_EXTRA_KEY = "yd_volume";
const VOLUME_COVER_EXTRA_KEY = "yd_volume_id";
const DEFAULT_VOLUME_SUMMARY_PROMPT = [
  "请依据下方提供的本卷剧情原文，整理一份连贯、清晰、便于后续长程承接的分卷前情概要。本卷可能跨越多段场景、篇幅较长，请着眼于整段剧情的来龙去脉与长期有效影响，而非记录某一刻的瞬时状态或逐轮流水账。",
  "",
  "整理要点：",
  "- 梳理完整阶段脉络与因果：按剧情发展顺次交代本卷主要事件与重要支线因何而起、经过了哪些关键决定与互动节点、最终落到了什么结果；原文篇幅长、信息密时充分展开前因后果，让未读原文者也能顺畅接续，过渡性的日常琐节与随场景结束即失效的临时状态自然略过。",
  "- 交代人物关系与互动演进：写清主要人物之间态度、情感、信任、立场或亲疏关系的实质变化，保留对后续相处有长远影响的关键对话、表态、矛盾、默契或亲密进展。",
  "- 保留跨卷仍具效力的事实与待续事项：准确记下本卷之后依然成立的长期变化（如身份处境变化、关键物件的归属去向、长远伤病或条件变更、已立下的重要约定与交易，以及确仍悬而未决的线索或分歧）；已了结的经过交代结果即可，已自然收尾的篇章不必强留悬念。",
  "- 守住事实层级与信息差边界：区分已落地的事实结果、未遂行动、角色口头说辞（承诺、敷衍、试探或谎言）与主观推测；若关键事件或真相仅部分人物知情，写清各方知情与不知情、隐瞒或误判的边界。",
  "- 贴合原文原本重心：无论本卷侧重日常相处、情感升温、亲密互动、调查探索还是行动冲突，均按原文实际分量客观记述，不把平实段落拔高成“重大转折”，也不替角色脑补原文未体现的动机或推测后续走向。",
  "- 衔接历史前情：若上方附有历史前情纲要，仅用于对齐人物称谓、过往背景与因果承接，只整理本卷新展开的内容，不重写旧卷情节。",
  "",
  "输出格式：",
  "- 开头第一行可附可选的「关键词：词1、词2」（用顿号分隔 3–6 个核心人物、地点、物件或事件），次行起按阶段或事件脉络自然分段输出概要正文。",
  "- 采用中立、直白的记事叙事口吻，随本卷体量详略得当，不列状态清单或表格，不加总标题前缀、评论感言或 XML 标签。",
].join("\n");
const MEMORY_NOTE_CATEGORIES = ["主线", "关系", "伏笔", "线索", "约定", "状态"];
const DEFAULT_MEMORY_NOTE_CATEGORY = "备忘";
const REGEX_PLACEMENT_OPTIONS = [
  { value: 1, key: "user_input", label: "用户输入 [1]" },
  { value: 2, key: "ai_output", label: "AI 输出 [2]" },
  { value: 3, key: "slash_command", label: "快捷命令 [3]" },
  { value: 5, key: "world_info", label: "世界书 [5]" },
  { value: 6, key: "reasoning", label: "推理内容 [6]" },
];
const REGEX_PLACEMENT_SHORT = {
  1: "用户输入",
  2: "AI输出",
  3: "快捷命令",
  5: "世界书",
  6: "推理",
};
const REQUIRED_SINGLE_GROUPS = {
  "核心规则": true,
  "核心任务": true,
};
const FACTORY_BASELINE = "__FACTORY_BASELINE__";

const PARAM_BOUNDS = {
  max_completion_tokens: { min: 256, max: 131072, step: 1, integer: true },
  max_context: { min: 4096, max: 2000000, step: 1, integer: true },
  temperature: { min: 0, max: 2, step: 0.01, integer: false },
  top_p: { min: 0, max: 1, step: 0.01, integer: false },
  top_k: { min: 0, max: 500, step: 1, integer: true },
  min_p: { min: 0, max: 1, step: 0.01, integer: false },
  top_a: { min: 0, max: 1, step: 0.01, integer: false },
  frequency_penalty: { min: -2, max: 2, step: 0.05, integer: false },
  presence_penalty: { min: -2, max: 2, step: 0.05, integer: false },
  repetition_penalty: { min: 1, max: 2, step: 0.05, integer: false },
};

const VALID_REASONING_EFFORTS = {
  auto: true,
  low: true,
  medium: true,
  high: true,
  max: true,
};

const PROFILE_SETTING_KEYS = [
  "reasoning_effort",
  "max_completion_tokens",
  "max_context",
  "temperature",
  "top_p",
  "top_k",
  "min_p",
  "top_a",
  "frequency_penalty",
  "presence_penalty",
  "repetition_penalty",
  "request_thoughts",
  "should_stream",
];
const MAX_PARAM_PROFILES = 30;
const MAX_PARAM_PROFILE_NAME_LEN = 24;

export { CARD_BG_SWATCHES, CARD_STYLE_EL_ID, CARD_TOKEN_NAMES, COLOR_SWATCHES, CONTACT_DISCORD, CONTACT_EMAIL, CORE_TASK_SPECS, DEFAULT_AUTO_VOLUME_ENABLED, DEFAULT_CARD_FOLD_CONFIG, DEFAULT_CARD_THEME_CONFIG, DEFAULT_CORE_TASK_ID, DEFAULT_CORE_TASK_SPEC, DEFAULT_EXPANDED_PRESET_CATEGORY, DEFAULT_FLOOR_DISPLAY_MODE, DEFAULT_MEMORY_DEPTH, DEFAULT_MEMORY_NOTE_CATEGORY, DEFAULT_PANEL_ACCENT, DEFAULT_PARAM_SETTINGS, DEFAULT_VOLUME_BATCH_SIZE, DEFAULT_VOLUME_SUMMARY_PROMPT, FACTORY_BASELINE, FAR_PROSE_REGEX_ID, FAR_PROSE_REGEX_NAME, FEATURE_PROFILES, GITHUB_CHANGELOG_URL, GITHUB_PACKAGE_URLS, GITHUB_REPO, GITHUB_REPO_URL, GLOBAL_PROFILES_VAR, HELP_TOPICS, ITEM_TOOLTIPS, LICENSE_NAME, MAX_NOTES_HISTORY, MAX_PARAM_PROFILES, MAX_PARAM_PROFILE_NAME_LEN, MAX_VOLUME_BATCH_SIZE, MEMORY_MANAGED_GROUP_KEY, MEMORY_NOTE_CATEGORIES, MIN_VOLUME_BATCH_SIZE, NEAR_SUMMARY_REGEX_ID, NEAR_SUMMARY_REGEX_NAME, NOTES_MODULE_ID, NOTES_PROMPT_VAR, NOTES_STORE_SCHEMA_VERSION, NOTES_STORE_VAR, PANEL_TABS, PARAM_BOUNDS, PARAM_PROFILES, PARAM_TOOLTIPS, PREFS_SCHEMA_VERSION, PREFS_STORAGE_KEY, PRESET_CATEGORIES, PRESET_HELP_MAP, PRESET_VERSION, PROFILES_SCHEMA_VERSION, PROFILE_SETTING_KEYS, REASONING_EFFORT_OPTIONS, REGEX_BEAUTIFY_PREFIX, REGEX_CLEANER_PREFIX, REGEX_HIDE_PREFIX, REGEX_PLACEMENT_OPTIONS, REGEX_PLACEMENT_SHORT, REGEX_TOOLTIPS, RELEASE_NOTICE, RENDER_MODULE_IDS, REQUIRED_SINGLE_GROUPS, ROOT_EL_ID, STYLE_EL_ID, SUMMARY_MODULE_ID, VALID_REASONING_EFFORTS, VOLUMES_MODULE_ID, VOLUME_COVER_EXTRA_KEY, VOLUME_EXTRA_KEY, VOLUME_MSG_NAME };
