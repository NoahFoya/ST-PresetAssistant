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
const PROFILES_SCHEMA_VERSION = 3;
const RELEASE_NOTICE = {
  version: PRESET_VERSION,
  title: "更新说明 · v" + PRESET_VERSION,
  highlights: [
    "右上角「保存预设」保存整个酒馆预设；边缘方案图标里的「保存方案」只保存常用搭配，两边分开不容易点错。",
    "内置了多套常用功能方案，点开边缘的方案图标就能一键切换，也能展开查看当前开了哪些功能。",
    "「AI人设」默认关闭，只是可选的搭档语气，不开也不影响写故事。",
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
const RENDER_MODULE_IDS = ["yd_writing_spec_render", "yd_add_settings_render", "yd_exec_rules_render"];
const DEFAULT_EXPANDED_PRESET_CATEGORY = "core_settings";
const DEFAULT_CORE_TASK_ID = "yd_task_continue";
const DEFAULT_CORE_TASK_SPEC = {
  enableRenders: true,
  oneShot: false,
  pillTone: "default",
  pillHint: "",
  summaryText: "",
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
    summaryText: "剧情讨论（暂缓汇总）",
    warn: true,
    toastMsg: "已开启「剧情讨论」（暂停剧情推进与格式汇总，保留聊天历史与已有总结）",
  },
  yd_task_idle: {
    enableRenders: false,
    oneShot: false,
    pillTone: "warn",
    pillHint: "空载模式中",
    summaryText: "空载模式（暂缓汇总）",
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
    groups: ["视角", "文风", "节奏", "篇幅", "写作规范", "描写侧重", "描写增强", "NSFW倾向", "NSFW增强"],
  },
  {
    key: "additional",
    title: "附加设定",
    groups: ["剧情倾向", "性格倾向", "NSFW设定"],
  },
  {
    key: "execution",
    title: "执行规则",
    groups: ["输入处理", "代写边界", "前置思考", "主思考", "格式要求"],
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
  "NSFW倾向": "nsfw_bias",
  "NSFW增强": "nsfw_addon",
  "剧情倾向": "plot_tendency",
  "性格倾向": "personality_tendency",
  "NSFW设定": "nsfw_settings",
  "输入处理": "input_mode",
  "代写边界": "player_control",
  "前置思考": "think_pre",
  "主思考": "think_main",
  "格式要求": "format_spec",
  "核心任务": "core_task",
};

const HELP_TOPICS = {
  ai_persona: [
    { k: "本组功能", v: "可选的写作搭档语气，默认关闭；不开也能正常写故事，其余功能照常生效。" },
    { k: "使用规则", v: "单选且可关闭；全部关闭时由无额外修饰的默认助手承接。" },
  ],
  core_rules: [
    { k: "本组功能", v: "设定互动模式，决定由玩家固定扮演主角，还是由 AI 统筹扮演故事中的全部角色。" },
    { k: "跨组联动", v: "单选且必选一项；切换至「故事模式」时自动隐藏「代写边界」，并同步切换「主思考」的对应条目。" },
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
    { k: "本组功能", v: "设定单次回复的正文参考字数区间。" },
    { k: "收束规则", v: "单选且可关闭；到达需要玩家表态或抉择的节点时按规则停笔，不强行凑足字数。" },
  ],
  writing_spec: [
    { k: "本组功能", v: "设定时代用词一致性、对白引号与分段规范，以及对套话和复述的限制程度。" },
    { k: "使用说明", v: "单选且可关闭；「标准」执行完整约束，「宽松」放开句式与修辞限制，关闭则不注入该项规范。" },
  ],
  focus: [
    { k: "本组功能", v: "设定本轮正文的主要描写重心（均衡、对话、动作、外貌、心理或环境）。" },
    { k: "与描写增强区别", v: "单选且可关闭；本组决定整段主笔墨分配，局部补充细节由下方「描写增强」控制。" },
  ],
  desc_addon: [
    { k: "本组功能", v: "在现有文风与描写侧重之上叠加局部细节要求，仅在贴合当前场景的片段触发。" },
    { k: "使用规则", v: "支持多选或全部关闭；按当前场景需要勾选，同时开启过多会增加描写密度。" },
  ],
  nsfw_bias: [
    { k: "本组功能", v: "决定写NSFW场景时笔墨优先落在哪类细节上：中性向均衡呈现，男性向偏重体态神情与动作张力，女性向偏重切肤体感与心绪起伏。" },
    { k: "设定优先", v: "单选且可关闭；只调整描写重心，不预设主被动关系。" },
  ],
  nsfw_addon: [
    { k: "本组功能", v: "给NSFW场景增添表现效果：可按需启用漫画风拟声词与台词、夸张生理反应，或在场景中暂不顾忌体力极限放开写、事后再算真实余波。" },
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
  think_pre: [
    { k: "本组功能", v: "针对性约束常见生成偏差：防止偷看剧本与无原则让步（防谄媚读心）、保障群像互动自然（群像演绎）、校准同人卡边界与已改写设定（同人设定校准）。" },
    { k: "使用规则", v: "支持多选或全部关闭；即使关闭「主思考」，本组仍独立生效。" },
  ],
  think_main: [
    { k: "本组功能", v: "控制模型落笔前的构思深度与方式：轻量推演梳理节奏，深度推演校准见闻与代价，多轮复审反复核查偏离，角色代入推演分别体会主要人物意图。" },
    { k: "显示开关", v: "单选且可关闭；仅控制推理方法，是否在正文前输出思考过程由「输出思考面板」控制。" },
  ],
  format_spec: [
    { k: "本组功能", v: "控制正文前后附带输出的结构化格式块（<draft> 思考草稿、<scene> 场景状态栏、<options> 剧情选项）及兼容外部格式规则。" },
    { k: "联动与方案", v: "支持多选或全部关闭；生成标签可在「正则」页美化或隐藏，切换或保存功能方案时会一并记录。" },
  ],
  core_task: [
    { k: "本组功能", v: "决定发送后本轮执行的核心指令：正常续写故事、暂停剧情商讨大纲与设定，或进入空载模式。" },
    { k: "切换机制", v: "单选且必选一项；切换其他任务时暂缓常规写作规则并保留原开关，切回「续写故事」后恢复；剧情讨论保留聊天历史与已有总结，空载模式暂停笔记注入与自动总结。" },
  ],
  profiles: [
    { k: "存储位置", v: "方案跨预设通用；改动预设请点顶栏「保存预设」。" },
    { k: "本组功能", v: "管理全部 13 项模型参数（含最大上下文与流式输出）；选中下拉框立即切换，支持保存方案、另存为、改名、还原与删除，下方实时展示当前配置并高亮差异项。" },
  ],
  feature_profiles: [
    { k: "存储位置", v: "方案跨预设通用；改动预设请点顶栏「保存预设」。" },
    { k: "本组功能", v: "管理「功能列表」选项（含核心设置、输入处理、代写边界、格式要求与自定义分组）；切换方案不会改动「记忆」页内的开关。" },
  ],
  budget: [
    { k: "本组功能", v: "配置 API 层的模型原生思考深度、单次最大输出上限（Token）、上下文窗口长度，以及原生思考与流式输出开关。" },
    { k: "额度说明", v: "原生思考过程会消耗单次最大输出 Token 额度；调高思考深度时需相应预留足够输出上限。" },
  ],
  sampling: [
    { k: "本组功能", v: "调节模型采样的随机发散度（Temperature）与候选词概率截断范围（Top-P）。" },
    { k: "使用说明", v: "一般可直接使用方案抽屉中的参数方案预设值，按实际输出表现再做微调。" },
  ],
  advanced: [
    { k: "本组功能", v: "配置次级采样截断（Top-K / Min-P / Top-A）与重复词惩罚参数（频率 / 存在 / 重复惩罚）。" },
    { k: "报错处理", v: "部分接口不支持惩罚或次级采样参数并报 400 错误时，点击标题右侧可一键清零惩罚项。" },
  ],
  regex_beautify: [
    { k: "本组功能", v: "将正文中的结构化标签在聊天界面渲染为折叠面板、信息卡片或交互选项。" },
    { k: "作用边界", v: "只改界面显示，不改聊天记录；5 张静态卡片全楼层生效，剧情选项固定只显示最近 2 层，先于隐藏规则执行。" },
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
    { k: "本组功能", v: "存放双端完结标记清理规则，以及第三方扩展或用户新建正则。" },
    { k: "维护操作", v: "支持逐条开关、编辑参数或删除。" },
  ],
  memory_panel: [
    { k: "设置页", v: "统一开关「启用笔记 / 启用摘要 / 启用总结 / 启用自动总结」，并配置「记忆分层楼层」（留出最近原文并同步 #18/#19）与「自动总结间隔」。" },
    { k: "笔记", v: "会话内独立编号的笔记楼层（#1、#2…），支持多行自由内容与玩家侧归档（归档内容对 AI 不可见）；开启后仅在「续写故事」时附带发送。" },
    { k: "摘要", v: "随 AI 回复写入聊天楼层（<summary>）；列表仅展示未归卷楼层。" },
    { k: "总结", v: "以独立总结楼层（<recap>）插在区间之后并隐藏原楼层；生成时参考全部已有总结。" },
  ],
};

const ITEM_TOOLTIPS = {
  yd_persona_lingyin: "温和沉稳的剧情搭档，对人情冷暖和生活质感敏感，擅长从习惯与小反应里读出人物心思。",
  yd_persona_lilith: "魅魔气质的直爽搭档，对暧昧与吸引力天然敏感，爱把情欲拉扯和爽点写得热烈有味。",
  yd_persona_ark: "冷静理性的跑团搭档，判断成败时看条件与阻力，让能力、准备和处境实际影响结果与代价。",
  yd_persona_dafeiyu: "不挑题材的积极干饭搭档，兼顾日常互动、脑洞剧情与成人桥段。",
  yd_core_rules_roleplay: "玩家固定扮演主角 {{user}}，AI 负责环境局势推演与其余在场角色的扮演。",
  yd_core_rules_story: "不设玩家固定主角，玩家从故事外提供前提或走向，AI 统筹扮演故事中的全部角色。",
  yd_pov_1st: "以 {{user}} 的第一人称“我”叙述，只写“我”的当下见闻，不直写他人未表露心理。",
  yd_pov_2nd: "以第二人称“你”指代 {{user}} 叙述，只写“你”的当下见闻，他人心理通过外在言行侧面呈现。",
  yd_pov_3rd_limited: "以 {{user}} 的姓名为主、“他/她”为辅展开第三人称限知叙述，仅写其亲见亲闻，不透视他人心理。",
  yd_pov_omniscient: "采用第三人称全知视角，可在不同地点、势力与人物间切换聚焦并展现各角色私下行动与心理。",
  yd_style_natural: "平实自然的现代白话，句式松弛，靠日常物象带出画面，对白像平时说话。",
  yd_style_light_novel: "轻快活泼、以自然舒爽短段落为主（不硬拆一行一句），口语鲜活，借短段对话来回展现各自脾气与语气分寸。",
  yd_style_delicate: "细腻准确的心理描写，从具体由头切入写出心思转折与情绪起伏，长短句配比随心境变化。",
  yd_style_web_brisk: "好读利落、推进快，直奔眼下场面与事件变化，省去无关枝蔓而不省略展现性格关系的日常互动或实质过招。",
  yd_style_light_literature: "介于通俗与纯文学之间，清雅干净、好读有余味，光影与事态顺手融在一处，照人物原本性情写足情绪与场面力度。",
  yd_style_classical: "以白话为骨、古韵自然流畅，句拍顿挫分明，讲究古代称谓礼数与对白神态。",
  yd_style_western_trans: "经典外国文学译本语感，依场景需要呈现空间光影与器物质感，长短句衔接典雅，对白带西式礼节与机锋。",
  yd_style_slice_of_life: "冷静实在的白描路子，短句顺叙、动词准确，重现场细节、实在分量与口语分寸，少做抒情点题。",
  yd_style_erotica: "审美丰润、富有画面感染力的情色文学，日常善写容貌风姿与光影质感，亲密场景坦然直写过程、分量与欢愉起伏，台词顺各人性格。",
  yd_style_sensual: "重在写出人物魅力风采、心动吸引、情欲暗流与关系流转，进退分寸随人物性情自然生发，亲密过程直白交融而不落套路。",
  yd_style_pulp_smut: "热辣痛快的通俗白话，写人写景鲜活带劲，亲密动作痛快写透且聚焦吃劲接触点与发力重心，对白按各人原本性情直白开口。",
  yd_style_fervor: "日系官能写法，紧贴容貌体态、材质色彩对照与肌肤声息的近身五感张力，日常独处与亲密涌动皆饱满流畅。",
  yd_pace_slow: "放慢时间行进，停笔细写当下片刻的对话停顿、微动作与感官过渡，不跨时段跳跃。",
  yd_pace_auto: "按事件分量自动调节详略：关系、认知、线索、策略或日常滋味有看点时从容展开，纯赶路等无新意图的过场简略带过。",
  yd_pace_fast: "略去静态环境铺陈与无效寒暄，直接聚焦核心目的、意图交锋与事件结果。",
  yd_pace_jump: "略过等待、休息、赶路等无抉择过渡期，直接切入下一关键时间点或新场景并在段首交代时空。",
  yd_length_short: "单次正文参考篇幅 400–800 字，聚焦核心互动与自然停笔节点，不为凑字硬添闲笔。",
  yd_length_medium: "单次正文参考篇幅 800–1200 字，平衡展开言行反应与氛围呼应，到达自然收束处即停。",
  yd_length_long: "单次正文参考篇幅 1200–1800 字，充分展开多轮交锋与现场细节，始终服从控制与剧情边界。",
  yd_writing_spec_general: "执行完整约束：时代用词一致、双引号直接引语、换人分段，并限制书面报告腔与高频套话复述。",
  yd_writing_spec_relaxed: "放开句式与修辞限制，仅保留时代用词一致、双引号分段标点及避免书面报告腔与跨轮复述。",
  yd_focus_balance: "顺应当前场景重点自然分配笔墨，不固定偏向单一描写类型。",
  yd_focus_dialogue: "以人物对话交锋、追问、打断与潜台词为主体，动作与环境仅简笔交代。",
  yd_focus_action: "以连贯肢体动态为主体，写清距离、发力、受阻与伴随的眼神脸色变化。",
  yd_focus_appearance: "借光影和动作顺手带出人物长相、神态和穿搭，不搞从头到脚像报简历似的硬介绍。",
  yd_focus_psychology: "重点刻画视角允许角色的思绪起伏、权衡盘算与态度转变，其余人物通过外在言行侧面体现。",
  yd_focus_environment: "重点描写空间格局、光影冷暖、声音气味与陈设变化，以环境氛围呼应人物处境。",
  yd_desc_attire: "仅在服饰剪裁、材质或仪态牵动当下动作与试探时点出 1–2 处细节，不逐件罗列全身穿搭。",
  yd_desc_sensory: "只挑当下碰触或吃力最明显的那一处冷暖、触感或声响写透，不凑五感清单。",
  yd_desc_subtext: "人物话里有话或有所保留时，通过语气停顿与目光避让表现弦外之意，不加旁白直接点破。",
  yd_desc_climax: "只在矛盾爆发、情绪顶峰或大转折时放缓笔触，挑出最打动人的动作细节、神情或现场声光写透，平时不动用。",
  yd_nsfw_bias_neutral: "均衡兼顾外显神态、动作张力、切肤体感与情绪变化，不预先偏向单一关注维度。",
  yd_nsfw_bias_male: "偏重身形轮廓、肌理神气与动作节奏等外显细节；只管描写重心，不预设性别站位或主被动。",
  yd_nsfw_bias_female: "贴近切肤冷暖分量与情绪起伏的内在体会；只管描写重心，不预设主被动或削弱局势推演。",
  yd_nsfw_detail_manga_sfx: "NSFW场景里加上漫画或本子风的拟声词，角色开口也带出直白火辣、断断续续的喘息台词。",
  yd_nsfw_detail_exaggerated: "NSFW场景到了刺激处适当放大肌理紧绷、发抖发软、皮肉凹陷起伏与湿热，紧贴动作与互动反应写透，不孤立罗列部位。",
  yd_nsfw_detail_nonrealistic: "NSFW期间先抛开体力极限和心理包袱，怎么爽快怎么写；完事后再算真实的累劲、痕迹和后续影响。",
  yd_add_self_romance: "非死敌关系下，角色易将 {{user}} 的常规互动、冷淡或沉默往“对方在意自己”的方向自我说服。",
  yd_add_dihua: "在场角色易将 {{user}} 的寻常言行或沉默过度解读为深谋远虑的布局与试探，并按各自性格应对。",
  yd_add_shura: "多位对 {{user}} 或核心人物心存好感、有情感纠葛的角色同场争宠吃醋，按各自脾气隐约试探或明面较劲。",
  yd_add_coincidence: "仅在局面僵持或关键转折处适度安排一次贴合当前条件的意外巧合，不连续堆叠。",
  yd_add_comedy: "通过场景错位、角色认真的执念与阴差阳错的乌龙制造喜剧反差，保持原时代口吻、不用网络烂梗。",
  yd_add_innocent: "在场主要角色遇事倾向往单纯、直白与善意方向理解他人言行，同时保留原有身份与立场。",
  yd_add_yandere: "与主角有情感羁绊的角色对亲近对象抱有强烈排他占有欲与偏执执念，并按各自性格外显。",
  yd_add_tsundere: "心存好感或关系亲近的角色表现为嘴硬逞强、口头挑刺，实际行动与私下照料流露偏心。",
  yd_add_lust: "感官格外敏锐：对视、碰触或起情欲气氛时易泛燥热渴求，各人照原本脾气忍耐、遮掩或坦率应对。",
  yd_add_corruption: "主线纠葛或情欲牵连下，经历接连越界试探后底线渐松、反差显现，转变随前情积累而成。",
  yd_add_ideal_body: "全篇体质设定：保留各自原有容貌、高矮与体格特征，体态比例耐看匀停、感官敏锐且体力恢复与承受力远胜常人。",
  yd_add_dirty_talk: "言语挑逗、暧昧试探或情欲互动时更容易说出露骨挑弄与欲望追问，寻常正事仍照各自原本口吻谈。",
  yd_add_sex_proactive: "被欲念或情意勾动时，各人依性格主动索取或发起贴近碰触，床笫间也会直接提议换姿势与调节奏。",
  yd_input_continue: "将玩家写明的人物言行、剧情事件与局面安排视作已发生并已呈现，正文直接写结果与各方应对；仅发“继续”时顺势续写。",
  yd_input_expand: "保留玩家写明的核心事实、人物动静与情节意图，按当前视角、文风与前文节奏把动作、对白或场景设想自然揉进开篇正文，再接写结果与各方应对。",
  yd_player_control_strict: "由玩家完全控制 {{user}}，只承接已给出的言行结果与环境他人变化，不代写未明示的心思想法、心理立场、情绪态度与最终决定。",
  yd_player_control_extend: "仅在玩家明确意图范围内补全无风险过场与简短日常应答，未明示的内心想法、心理立场、情绪态度、最终决定与独立新行动留给玩家。",
  yd_player_control_free: "允许模型接管并完整刻画 {{user}} 的言行、对话与心理互动，但保留玩家已明确给出的拒绝与底线。",
  yd_cot_light: "轻量想一轮再写：快速核对时间地点、谁在场、哪些能替玩家写、各人知道多少，顺手接上旧线索。",
  yd_cot_light_story: "故事模式下轻量想一轮：快速理清时间地点、已写定剧情、谁主谁次和各人知道多少，推出后面怎么走。",
  yd_cot_heavy: "下笔前细盘一轮：分清见闻遮挡与真意潜台词（不臆测玩家内心、不强添城府），算准行动成败代价，顺手接住旧伏笔。",
  yd_cot_heavy_story: "故事模式下细盘一轮：排好全员主次、分清见闻遮挡与真意潜台词（不硬添多余心机），算准行动代价并接住旧伏笔。",
  yd_cot_review: "先打草稿复核两三轮再写：防偷看剧本、性格失真或硬造潜台词，核准代价边界与旧线索承接，避开近轮套话。",
  yd_cot_review_story: "故事模式下先打草稿复核两三轮：防全员偷看剧本、性格跑偏或硬造心机，核准剧情阶段与代价边界，避开套话。",
  yd_cot_role_immersion: "先看清现场站位和遮挡，再轮流站进关键角色的脑子里想一遍“我看到了啥、想要啥”，再合起来写。",
  yd_cot_role_immersion_story: "故事模式下先看清局势和遮挡，再轮流站进主要人物心里盘算一遍眼下所见和打算，最后排好主次开写。",
  yd_cot_knowledge: "防AI偷看全局剧本隔空猜心，也防角色没理由就顺着玩家软下来或让步。",
  yd_cot_multi_char: "防三人以上配角变背景板或排队捧哏，让在场每个人各忙各的、眼神和话头有来有往。",
  yd_cot_fanfic_check: "跑同人或改编卡时用，防AI乱剧透后期剧情、叫错称呼实力，也不把已经改写的剧情掰回去。",
  yd_feat_output_draft: "在正文开头输出 <draft>...</draft> 标签块，以纯自然语言呈现落笔前的关键构思与推理结论，与是否开启具体思考模块互相独立。",
  yd_feat_scene_status: "在正文前单独一行输出 <scene>时间｜地点｜在场人物</scene>，时空或人物变动时于新段前更新。",
  yd_feat_action_options: "在正文末尾输出 <options> 标签，给出 4–6 个方向有别且避开近轮重复的后续参考（不替玩家决定），不剧透暗线。",
  yd_feat_format_compat: "角色卡或前文含额外状态栏、数值标签时开启，保留外部格式并与正文及思考草稿隔离。",
  yd_mem_volumes: "控制是否允许「自动总结」和新插入总结楼层；关闭后已插入的总结楼层维持原样。",
  yd_mem_notes: "仅在「续写故事」下经执行规则汇总发出此前记录的创作便笺与更新规则，按需沿用；在「记忆 → 笔记」管理。",
  yd_mem_summary: "按时间记录本轮实际发生的事件与直接结果，在正文后附 <summary> 并交代在场与不知情范围；在「记忆 → 摘要」管理。",
  yd_task_continue: "紧接聊天历史最新处，按当前全部已启用的叙事、附加设定、执行与格式规则续写本轮故事。",
  yd_task_discuss: "本轮暂停推进故事时间线及正文与格式输出，结合现有设定与历史记录探讨大纲或设定调整，切回续写后接着原进度继续。",
  yd_task_idle: "本轮暂停故事续写以及叙事、附加设定、格式规范、笔记注入与自动总结，按玩家当前指令直接执行。",
};

const PARAM_TOOLTIPS = {
  effort: {
    min: "启用最低档 API 原生思考投入，响应耗时最短，推理深度最浅。",
    auto: "由接口或模型自行决定 API 原生思考投入深度。",
    low: "启用低档 API 原生思考投入，耗时与输出 Token 消耗较低。",
    medium: "启用中档 API 原生思考投入，在响应耗时与推理深度间取中间值。",
    high: "启用高档 API 原生思考投入，分配更多推理步骤与 Token 额度。",
    max: "启用最高档 API 原生思考投入，分配上限级推理额度，响应耗时最长。",
  },
  switches: {
    request_thoughts: "控制是否请求接口返回模型原生推理过程，与预设正文前的 draft 思考面板相互独立。",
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
    frequency_penalty: "按词频施加惩罚：同一词在上下文中出现次数越多，再次生成的概率越低（仅部分接口支持，默认 0）。",
    presence_penalty: "按是否出现过施加惩罚：对已出现过的词统一降权以增加新词出现概率（仅部分接口支持，默认 0）。",
    repetition_penalty: "对重复词句按倍率降低生成概率，默认 1.0 表示不施加额外惩罚。",
  },
};

const REGEX_TOOLTIPS = {
  "[美化] 折叠思考面板": "界面显示：将 draft 区块渲染为默认收起的折叠面板",
  "[美化] 渲染场景状态栏": "界面显示：将 scene 标签渲染为横条式状态栏",
  "[美化] 渲染便笺更新": "界面显示：将 update_notes 更新块渲染为默认展开卡片",
  "[美化] 渲染摘要小结": "界面显示：将 summary 区块渲染为默认展开卡片",
  "[美化] 渲染分卷总结": "界面显示：将 recap 区块渲染为可滚动档案卡片",
  "[美化] 渲染剧情选项": "界面显示：将 options 区块渲染为交互选项按钮",
  "[隐藏] 隐藏剧情选项": "界面显示：隐藏未美化的 options 区块",
  "[隐藏] 隐藏思考面板": "界面显示：隐藏未美化的 draft 区块",
  "[隐藏] 隐藏场景状态栏": "界面显示：隐藏未美化的 scene 标签",
  "[隐藏] 隐藏便笺更新": "界面显示：隐藏未美化的 update_notes 更新块，保留存档",
  "[隐藏] 隐藏摘要小结": "界面显示：隐藏未美化的 summary 区块",
  "[隐藏] 隐藏分卷总结": "界面显示：隐藏未美化的 recap 区块",
  "[历史清洗] 过滤思考面板与选项": "发前清理：从历史消息移除 draft 与 options 区块",
  "[历史清洗] 清理原生思考标签": "发前清理：移除历史正文外泄的原生思考标签",
  "[历史清洗] 清理场景状态栏": "发前清理：移除超出保留范围的旧 scene 标签",
  "[历史清洗] 清理便笺更新": "发前清理：移除历史消息中的 update_notes 更新块",
  "[历史清洗] 近层不发摘要小结": "发前清理：保留最近原文楼层时不发送 summary 区块",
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

// 功能方案显式声明全部 20 个功能列表分组（记忆开关在「记忆」页独立管理，不随方案切换）
const FEATURE_PROFILES = [
  {
    id: "default",
    label: "默认",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_natural"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_medium"],
      "写作规范": ["yd_writing_spec_general"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": [],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": [],
      "主思考": ["yd_cot_heavy"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "light_novel",
    label: "日轻",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_light_novel"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_medium"],
      "写作规范": ["yd_writing_spec_general"],
      "描写侧重": ["yd_focus_dialogue"],
      "描写增强": [],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "romance",
    label: "暧昧拉扯",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_sensual"],
      "节奏": ["yd_pace_slow"],
      "篇幅": ["yd_length_medium"],
      "写作规范": ["yd_writing_spec_general"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_subtext"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": ["yd_cot_knowledge"],
      "主思考": ["yd_cot_heavy"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "smut",
    label: "肉文",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_pulp_smut"],
      "节奏": ["yd_pace_slow"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_relaxed"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_sensory"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "doujin",
    label: "本子风",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_fervor"],
      "节奏": ["yd_pace_slow"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_relaxed"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_sensory"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": ["yd_nsfw_detail_manga_sfx", "yd_nsfw_detail_exaggerated", "yd_nsfw_detail_nonrealistic"],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "fanfic",
    label: "同人",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_natural"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_medium"],
      "写作规范": ["yd_writing_spec_general"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": [],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": ["yd_cot_fanfic_check", "yd_cot_knowledge"],
      "主思考": ["yd_cot_role_immersion"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "web_novel",
    label: "爽文",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_web_brisk"],
      "节奏": ["yd_pace_fast"],
      "篇幅": ["yd_length_medium"],
      "写作规范": ["yd_writing_spec_general"],
      "描写侧重": ["yd_focus_action"],
      "描写增强": ["yd_desc_climax"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": [],
      "主思考": ["yd_cot_light"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "ensemble",
    label: "群像",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_natural"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_general"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_subtext"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": ["yd_cot_knowledge", "yd_cot_multi_char"],
      "主思考": ["yd_cot_review"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
  {
    id: "classical",
    label: "古风",
    snapshot: {
      "AI人设": [],
      "核心规则": ["yd_core_rules_roleplay"],
      "核心任务": ["yd_task_continue"],
      "视角": ["yd_pov_3rd_limited"],
      "文风": ["yd_style_classical"],
      "节奏": ["yd_pace_auto"],
      "篇幅": ["yd_length_long"],
      "写作规范": ["yd_writing_spec_general"],
      "描写侧重": ["yd_focus_balance"],
      "描写增强": ["yd_desc_attire", "yd_desc_subtext"],
      "NSFW倾向": ["yd_nsfw_bias_neutral"],
      "NSFW增强": [],
      "剧情倾向": [],
      "性格倾向": [],
      "NSFW设定": [],
      "输入处理": ["yd_input_continue"],
      "代写边界": ["yd_player_control_extend"],
      "前置思考": ["yd_cot_knowledge"],
      "主思考": ["yd_cot_role_immersion"],
      "格式要求": ["yd_feat_output_draft", "yd_feat_action_options", "yd_feat_format_compat"],
    },
  },
];

const REGEX_HIDE_PREFIX = "[隐藏]";
const REGEX_BEAUTIFY_PREFIX = "[美化]";
const REGEX_CLEANER_PREFIX = "[历史清洗]";
const NEAR_SUMMARY_REGEX_ID = "b2c3d4e5-2114-4e8a-9b10-111122220014";
const NEAR_SUMMARY_REGEX_NAME = "[历史清洗] 近层不发摘要小结";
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
const DEFAULT_RECENT_RAW_FLOORS = 10;
const MAX_RECENT_RAW_FLOORS = 200;
const DEFAULT_AUTO_VOLUME_ENABLED = false;
const DEFAULT_VOLUME_BATCH_SIZE = 20;
const MIN_VOLUME_BATCH_SIZE = 1;
const MAX_VOLUME_BATCH_SIZE = 500;
const VOLUME_MSG_NAME = "分卷总结";
const VOLUME_EXTRA_KEY = "yd_volume";
const VOLUME_COVER_EXTRA_KEY = "yd_volume_id";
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
const REGEX_SUBSTITUTE_OPTIONS = [
  { value: 0, label: "不展开 (0)" },
  { value: 1, label: "按原值展开 (1)" },
  { value: 2, label: "转义后展开 (2)" },
];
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

export { CARD_BG_SWATCHES, CARD_STYLE_EL_ID, CARD_TOKEN_NAMES, COLOR_SWATCHES, CONTACT_DISCORD, CONTACT_EMAIL, CORE_TASK_SPECS, DEFAULT_AUTO_VOLUME_ENABLED, DEFAULT_CARD_THEME_CONFIG, DEFAULT_CORE_TASK_ID, DEFAULT_CORE_TASK_SPEC, DEFAULT_EXPANDED_PRESET_CATEGORY, DEFAULT_MEMORY_DEPTH, DEFAULT_MEMORY_NOTE_CATEGORY, DEFAULT_PANEL_ACCENT, DEFAULT_PARAM_SETTINGS, DEFAULT_RECENT_RAW_FLOORS, DEFAULT_VOLUME_BATCH_SIZE, FACTORY_BASELINE, FAR_PROSE_REGEX_ID, FAR_PROSE_REGEX_NAME, FEATURE_PROFILES, GITHUB_CHANGELOG_URL, GITHUB_PACKAGE_URLS, GITHUB_REPO, GITHUB_REPO_URL, GLOBAL_PROFILES_VAR, HELP_TOPICS, ITEM_TOOLTIPS, LICENSE_NAME, MAX_NOTES_HISTORY, MAX_PARAM_PROFILES, MAX_PARAM_PROFILE_NAME_LEN, MAX_RECENT_RAW_FLOORS, MAX_VOLUME_BATCH_SIZE, MEMORY_MANAGED_GROUP_KEY, MEMORY_NOTE_CATEGORIES, MIN_VOLUME_BATCH_SIZE, NEAR_SUMMARY_REGEX_ID, NEAR_SUMMARY_REGEX_NAME, NOTES_MODULE_ID, NOTES_PROMPT_VAR, NOTES_STORE_SCHEMA_VERSION, NOTES_STORE_VAR, PANEL_TABS, PARAM_BOUNDS, PARAM_PROFILES, PARAM_TOOLTIPS, PREFS_SCHEMA_VERSION, PREFS_STORAGE_KEY, PRESET_CATEGORIES, PRESET_HELP_MAP, PRESET_VERSION, PROFILES_SCHEMA_VERSION, PROFILE_SETTING_KEYS, REASONING_EFFORT_OPTIONS, REGEX_BEAUTIFY_PREFIX, REGEX_CLEANER_PREFIX, REGEX_HIDE_PREFIX, REGEX_PLACEMENT_OPTIONS, REGEX_PLACEMENT_SHORT, REGEX_SUBSTITUTE_OPTIONS, REGEX_TOOLTIPS, RELEASE_NOTICE, RENDER_MODULE_IDS, REQUIRED_SINGLE_GROUPS, ROOT_EL_ID, STYLE_EL_ID, SUMMARY_MODULE_ID, VALID_REASONING_EFFORTS, VOLUMES_MODULE_ID, VOLUME_COVER_EXTRA_KEY, VOLUME_EXTRA_KEY, VOLUME_MSG_NAME };
