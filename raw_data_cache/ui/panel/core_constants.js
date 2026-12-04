// Pure constants, task specs, param profiles, regex constants, tooltip & help dictionaries.
const PRESET_VERSION = "__PRESET_VERSION__";
const GITHUB_REPO = "NoahFoya/ST-PresetAssistant";
const GITHUB_CHANGELOG_URL = "https://github.com/" + GITHUB_REPO + "/blob/main/CHANGELOG.md";
const GITHUB_PACKAGE_URLS = [
  "https://raw.githubusercontent.com/" + GITHUB_REPO + "/main/package.json",
  "https://cdn.jsdelivr.net/gh/" + GITHUB_REPO + "@main/package.json",
];
const ROOT_EL_ID = "yd-floating-root";
const STYLE_EL_ID = "yd-floating-style";
const STORAGE_KEY = "yd_assistant_floating_state_v2";
const THEME_STORAGE_KEY = "yd_assistant_persona_themes_v1";
const GLOBAL_PARAM_PROFILES_VAR = "yd_param_profiles_v1";
const GLOBAL_ACTIVE_PROFILE_VAR = "yd_active_param_profile_v1";
const RENDER_MODULE_IDS = ["yd_writing_spec_render", "yd_add_settings_render", "yd_exec_rules_render"];
const DEFAULT_CORE_TASK_ID = "yd_task_continue";
const DEFAULT_CORE_TASK_SPEC = {
  enableRenders: true,
  oneShot: false,
  pillClass: "",
  pillHint: "",
  summaryText: "",
  warn: false,
  toastMsg: "",
};
const CORE_TASK_SPECS = {
  yd_task_continue: Object.assign({}, DEFAULT_CORE_TASK_SPEC),
  yd_task_full_summary: {
    enableRenders: false,
    oneShot: true,
    pillClass: "has-recap",
    pillHint: "全文总结已开启",
    summaryText: "全文总结中（本轮后切回）",
    warn: true,
    toastMsg: "已开启「全文总结」（暂缓常规汇总，本轮生成后自动切回）",
  },
  yd_task_idle: {
    enableRenders: false,
    oneShot: false,
    pillClass: "has-idle",
    pillHint: "空载模式中",
    summaryText: "空载模式（暂缓汇总）",
    warn: true,
    toastMsg: "已开启「空载模式」（暂缓常规汇总，可随时切回）",
  },
};
const TASK_PILL_CLASSES = Object.keys(CORE_TASK_SPECS)
  .map(function (k) { return CORE_TASK_SPECS[k].pillClass; })
  .filter(Boolean);
const PRESET_CATEGORIES = [
  {
    key: "core_persona",
    title: "核心人设",
    groups: ["AI人设", "核心规则"],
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
    groups: ["输入处理", "代写边界", "主思考", "思考增强", "格式要求", "记忆", "核心任务"],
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

const DEFAULT_PERSONA_COLORS = {
  lilith: "#d46b94",
  lingyin: "#9575d8",
  ark: "#3b9eff",
  dafeiyu: "#18a4e0",
  none: "#c69352",
  custom: "#9575d8",
};

const BUILTIN_PERSONAS = {
  yd_persona_lilith: {
    id: "yd_persona_lilith",
    key: "lilith",
    label: "莉莉丝：肉文写手",
    themeKey: "lilith",
  },
  yd_persona_lingyin: {
    id: "yd_persona_lingyin",
    key: "lingyin",
    label: "泠音：剧情小说",
    themeKey: "lingyin",
  },
  yd_persona_ark: {
    id: "yd_persona_ark",
    key: "ark",
    label: "Ark：角色扮演",
    themeKey: "ark",
  },
  yd_persona_dafeiyu: {
    id: "yd_persona_dafeiyu",
    key: "dafeiyu",
    label: "大肥鱼：努力干饭",
    themeKey: "dafeiyu",
  },
};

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
  "主思考": "think_main",
  "思考增强": "think_addon",
  "格式要求": "format_spec",
  "记忆": "memory_group",
  "核心任务": "core_task",
};

const HELP_TOPICS = {
  ai_persona: [
    { k: "本组功能", v: "设定陪伴写作的 AI 助手人设，影响其创作倾向、交互口吻与默认主题配色。" },
    { k: "使用规则", v: "单选且可关闭；全部关闭时由无额外人设修饰的默认助手承接。" },
  ],
  core_rules: [
    { k: "本组功能", v: "设定互动模式，决定由玩家固定扮演主角，还是由 AI 统筹扮演故事中的全部角色。" },
    { k: "跨组联动", v: "单选且必选一项；切换至「故事模式」时自动隐藏「代写边界」，并同步切换「输入处理 / 主思考」的对应条目。" },
  ],
  pov: [
    { k: "本组功能", v: "设定正文默认采用的人称视角，以及叙述可覆盖的见闻与心理范围。" },
    { k: "使用提醒", v: "单选且可关闭；若角色卡或开场白已约定特定人称，切换前需留意是否一致。" },
  ],
  style: [
    { k: "本组功能", v: "统一正文的语言质感、句式节奏与对白风格，涵盖日常、冲突与NSFW场景。" },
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
    { k: "本组功能", v: "设定NSFW场景默认描写焦距与共用推进规则：中性向按实际情境顺势分配笔墨，男性向与女性向各偏重视觉张力或主观体感。" },
    { k: "设定优先", v: "单选且可关闭；人物实际生理构造与互动关系以故事设定和前文为准。" },
  ],
  nsfw_addon: [
    { k: "本组功能", v: "为NSFW场景叠加表现手法，调整拟声词与台词风格、生理表现幅度，或启用事后才结算现实反馈的非写实演绎。" },
    { k: "独立生效", v: "支持多选或全部关闭；即使关闭上方「NSFW倾向」，已勾选条目仍照常生效。" },
  ],
  plot_tendency: [
    { k: "本组功能", v: "为剧情附加额外的事件走位倾向（如自我攻略、迪化脑补、修罗场、巧合或喜剧反差）。" },
    { k: "使用规则", v: "支持多选或全部关闭；作为外在剧情倾向叠加，仍保留各角色原有身份与性格。" },
  ],
  personality_tendency: [
    { k: "本组功能", v: "为在场角色叠加共有的相处性格倾向（无邪、病娇或傲娇）。" },
    { k: "组合提醒", v: "支持多选或全部关闭；方向相反的倾向同时开启会互相抵消。" },
  ],
  nsfw_settings: [
    { k: "本组功能", v: "在NSFW场景中叠加长期持续的情欲、恶堕、理想化非写实生理前提、主动推进或露骨挑逗等附加设定。" },
    { k: "生效方式", v: "支持多选或全部关闭；开启后随对话发展持续生效，同时保留角色原有性格差异。" },
  ],
  input_mode: [
    { k: "本组功能", v: "决定模型如何处理玩家本轮输入——直接承接其结果往下写，或先将其扩写为本轮开场再续写。" },
    { k: "模式联动", v: "单选且可关闭；具体生效规则随「核心规则」在角色扮演与故事模式间自动切换。" },
  ],
  player_control: [
    { k: "本组功能", v: "限定模型在角色扮演模式下可代写玩家主角（{{user}}）言行与反应的边界。" },
    { k: "显示条件", v: "单选且可关闭；仅在「角色扮演」模式下显示，切至「故事模式」自动隐藏；各档位均保留玩家明确给出的拒绝与底线。" },
  ],
  think_main: [
    { k: "本组功能", v: "设定写前构思路径：「轻量」简明核对；「重度」五步深度推演；「多轮复审」出初案后至多三轮迭代自查定案；「角色代入推演」按角色第一人称立场切入。" },
    { k: "与输出面板区别", v: "单选且可关闭；本组只定构思方式，是否输出思考草稿区块由「格式要求」控制。" },
  ],
  think_addon: [
    { k: "本组功能", v: "在写前构思中追加专项：多角色同场、潜台词、伏笔与角色差异化归入「构思补充」，防谄媚读心与防复读套话在「落笔前复核」集中纠偏。" },
    { k: "使用规则", v: "支持多选或全部关闭；勾选越多构思步骤越长，按实际需求选择性开启即可。" },
  ],
  format_spec: [
    { k: "本组功能", v: "控制正文之外附带输出的结构化标签块（<draft>、<scene>、<options>）及外部格式兼容规则。" },
    { k: "正则联动", v: "支持多选或全部关闭；生成的标签可在「正则」页配置美化渲染或界面隐藏。" },
  ],
  memory_group: [
    { k: "本组功能", v: "控制是否在正文后输出结构化剧情笔记（<notes>）或单轮摘要小结（<summary>）。" },
    { k: "跨页联动", v: "支持多选或全部关闭；生成后的记录可在「记忆」页编辑归档，并配合「正则」历史清洗控制上下文长度。" },
  ],
  core_task: [
    { k: "本组功能", v: "决定发送后本轮执行的核心指令：正常续写故事、生成全文总结，或进入空载模式。" },
    { k: "切换机制", v: "单选且必选一项；「全文总结」与「空载模式」均会临时关闭叙事、附加设定与执行汇总并在切回「续写故事」时自动恢复；「全文总结」生成一轮后自动切回。" },
  ],
  profiles: [
    { k: "本组功能", v: "一键切换内置或自定义的模型参数方案，仅修改 API 请求参数，不改动任何提示词。" },
    { k: "存储方式", v: "方案保存在酒馆助手全局存储中，升级预设不丢失；可通过右上角「重命名 / 删除」维护，或在助手设置恢复出厂默认。" },
  ],
  budget: [
    { k: "本组功能", v: "配置 API 层的模型原生思考深度、单次最大输出上限（Token）、上下文窗口长度，以及原生思考与流式输出开关。" },
    { k: "额度说明", v: "原生思考过程会消耗单次最大输出 Token 额度；调高思考深度时需相应预留足够输出上限。" },
  ],
  sampling: [
    { k: "本组功能", v: "调节模型采样的随机发散度（Temperature）与候选词概率截断范围（Top-P）。" },
    { k: "使用说明", v: "一般可直接使用上方模型方案的预设值，按实际输出表现再做微调。" },
  ],
  advanced: [
    { k: "本组功能", v: "配置次级采样截断（Top-K / Min-P / Top-A）与重复词惩罚参数（频率 / 存在 / 重复惩罚）。" },
    { k: "报错处理", v: "部分接口不支持惩罚或次级采样参数并报 400 错误时，点击右上角可一键清零惩罚项。" },
  ],
  regex_beautify: [
    { k: "本组功能", v: "将正文中的结构化 XML 标签在聊天界面渲染为折叠框、信息卡片或可点击选项卡。" },
    { k: "作用边界", v: "仅作用于界面显示，不修改本地聊天存档，也不影响发送给模型的上下文；可在上方输入栏设定美化渲染楼层。" },
  ],
  regex_hide: [
    { k: "本组功能", v: "在聊天界面渲染前隐藏指定的结构化标签区块。" },
    { k: "数据保留", v: "仅隐藏界面展示，底层文本仍保留在聊天记录中，可在「记忆」页查看编辑并按规则发给模型。" },
  ],
  regex_cleaner: [
    { k: "本组功能", v: "在发送历史记录给模型前，自动清理过期辅助标签、外泄原生思考标签或高频套话禁词。" },
    { k: "作用边界", v: "仅修改发送给模型的提示词数据，不影响屏幕显示与本地存档；可在上方输入栏设定记忆分层楼层。" },
  ],
  regex_other: [
    { k: "本组功能", v: "存放完结标记双端清理规则，以及第三方扩展或用户手动新建的自定义正则。" },
    { k: "维护操作", v: "支持逐条开关、点击编辑图标修改正则参数或直接删除。" },
  ],
  banned: [
    { k: "本组功能", v: "维护高频套话禁词表，在发送请求前自动剔除历史 AI 正文叙述中命中的词条。" },
    { k: "跳过规则", v: "不修改界面显示与本地存档，自动跳过对话引号、代码块、记忆笔记与外部标签；纯英文词按整词匹配。" },
  ],
  memory_panel: [
    { k: "本组功能", v: "扫描当前聊天全部楼层的 <notes>、<summary> 与 <recap> 记录并按时间轴展示，支持筛选、新增、编辑、删除与归档。" },
    { k: "分层与归档", v: "红虚线以下对应「正则」页设置的远层压缩区；单条笔记标记「归档」后仅本地保留，配合清理正则后不再发给模型。" },
  ],
};

const ITEM_TOOLTIPS = {
  yd_persona_lingyin: "设定为沉静平和的剧情向写手助手，侧重日常起居、市井细节与人物因果推进。",
  yd_persona_lilith: "设定为直爽热烈的成人向与爽文写手助手，侧重情欲推拉、NSFW互动与情绪爽点呈现。",
  yd_persona_ark: "设定为冷静理性的跑团向助手，落笔前侧重核对时间、距离、物资、伤势与能力边界。",
  yd_persona_dafeiyu: "设定为不挑题材的积极配合型助手，兼顾日常互动、脑洞剧情与NSFW场景。",
  yd_core_rules_roleplay: "玩家固定扮演主角 {{user}}，AI 负责环境局势推演与其余在场角色的扮演。",
  yd_core_rules_story: "不设玩家固定主角，玩家从故事外提供前提或走向，AI 统筹扮演故事中的全部角色。",
  yd_pov_1st: "以 {{user}} 的第一人称“我”叙述，镜头仅跟随“我”的当下见闻，不直写他人未表露心理。",
  yd_pov_2nd: "以第二人称“你”指代 {{user}} 叙述，镜头仅跟随“你”的当下见闻，他人心理通过外在言行侧面呈现。",
  yd_pov_3rd_limited: "以 {{user}} 的姓名为主、“他/她”为辅展开第三人称限知叙述，仅写其亲见亲闻，不透视他人心理。",
  yd_pov_omniscient: "采用第三人称全知视角，可在不同地点、势力与人物间切换聚焦并展现各角色私下行动与心理。",
  yd_style_natural: "平实自然的现代白话，句式松弛，靠日常物象带出画面，对白像平时说话。",
  yd_style_light_novel: "日系轻小说节奏，口语轻快，多短段对白来回，带角色内心吐槽和反差。",
  yd_style_delicate: "克制细写心理与潜台词，用小动作、停顿和眼神表现口是心非。",
  yd_style_web_brisk: "节奏快、直奔冲突与反转，少铺垫，多用短句推进交锋和结果。",
  yd_style_light_literature: "偏清冷的日系轻文学，句式舒缓、留白多，侧重光线、天气和人物距离感。",
  yd_style_classical: "《红楼梦》式古典白话，好读不晦涩，讲究称谓礼数，对白生动有腔调。",
  yd_style_western_trans: "西方小说中译本腔调，长定语与空间描写清晰，对白带礼节感与机锋。",
  yd_style_slice_of_life: "短句干脆、动词实在，带市井口语和生活细节，少抒情，直接写人做事。",
  yd_style_erotica: "慢热重氛围的情色文学，侧重光线、体温、呼吸与情绪渐进，台词少而克制。",
  yd_style_sensual: "侧重暧昧试探与你来我往的拉扯，放慢近身接触，双方都有态度和回应。",
  yd_style_pulp_smut: "直白干脆的现代肉文，直接写清动作、力道和身体触感，对白坦率不绕弯。",
  yd_style_fervor: "日系官能节奏，强刺激短句推进，侧重局部感官特写、喘息和情绪失守。",
  yd_pace_slow: "放慢时间流速，镜头停留在当下片刻细写对话停顿、微动作与感官过渡，不跨时段跳跃。",
  yd_pace_auto: "按事件轻重自动调节详略：遇转折、试探或情绪升温时展开细写，平淡过场则简略带过。",
  yd_pace_fast: "略去静态环境铺陈与无效寒暄，直接聚焦核心目的、意图交锋与事件结果。",
  yd_pace_jump: "略过等待、休息、赶路等无抉择过渡期，直接切入下一关键时间点或新场景并在段首交代时空。",
  yd_length_short: "单次正文参考篇幅 400–800 字，聚焦当下最核心的一组对话或行动交互。",
  yd_length_medium: "单次正文参考篇幅 800–1200 字，平衡展开在场人物言行反应、局面变动与氛围呼应。",
  yd_length_long: "单次正文参考篇幅 1200–1800 字，充分展开多轮对话交锋、动作细节与各方应对。",
  yd_writing_spec_general: "执行完整约束：时代用词一致、双引号直接引语、换人分段，并限制书面报告腔与高频套话复述。",
  yd_writing_spec_relaxed: "放开句式与修辞限制，仅保留时代用词一致、双引号分段标点及避免书面报告腔与跨轮复述。",
  yd_focus_balance: "顺应当前场景重点自然分配笔墨，不固定偏向单一描写类型。",
  yd_focus_dialogue: "以人物对话交锋、追问、打断与潜台词为主体，动作与环境仅简笔交代。",
  yd_focus_action: "以连贯肢体动态为主体，写清距离、发力、受阻与伴随的眼神脸色变化。",
  yd_focus_appearance: "结合光线、走动与神态交互自然带出人物五官、身姿与衣着线条，不做静态资料罗列。",
  yd_focus_psychology: "重点刻画视角允许角色的思绪起伏、权衡盘算与态度转变，其余人物通过外在言行侧面体现。",
  yd_focus_environment: "重点描写空间格局、光影冷暖、声音气味与陈设变化，以环境氛围呼应人物处境。",
  yd_desc_attire: "仅在服饰剪裁、材质或仪态牵动当下动作与试探时点出 1–2 处细节，不逐件罗列全身穿搭。",
  yd_desc_sensory: "紧扣当下碰触或压迫焦点，选取最突出的 1–2 处冷暖、触感、声响或阻力，不罗列五感清单。",
  yd_desc_subtext: "人物话里有话或有所保留时，通过语气停顿与目光避让表现弦外之意，不加旁白直接点破。",
  yd_desc_climax: "仅在冲突爆发或重大转折节点放慢镜头做局部动作或声光特写，常规过场不触发。",
  yd_nsfw_bias_neutral: "遵循设定与当前视角，完全基于当下实际情境、人物性格与主导权分配NSFW描写笔墨，含共用实时推进与穿脱体位约束。",
  yd_nsfw_bias_male: "遵循设定与当前视角，在NSFW场景中侧重视觉张力、身形轮廓、动作掌控与承接方反应，含共用实时推进约束。",
  yd_nsfw_bias_female: "遵循设定与当前视角，在NSFW场景中侧重当事人主观体感递进、情绪张力与心理起伏，含共用实时推进约束。",
  yd_nsfw_detail_manga_sfx: "在NSFW场景中融入漫画或本子风格的拟声词与高张力台词，同时保持小说引号与分段结构。",
  yd_nsfw_detail_exaggerated: "在刺激节点对肌肉绷紧、战栗、贴压变形或湿热痕迹等生理反应进行适度夸张强化。",
  yd_nsfw_detail_nonrealistic: "NSFW场景期间不套用现实生理与心理限制，按预期效果演绎；结束后再结算真实状态与影响。",
  yd_add_self_romance: "非死敌关系下，角色易将 {{user}} 的常规互动、冷淡或沉默往“对方在意自己”的方向自我说服。",
  yd_add_dihua: "在场角色易将 {{user}} 的寻常言行或沉默过度解读为深谋远虑的布局与试探，并按各自性格应对。",
  yd_add_shura: "多位与 {{user}} 有交集的角色暗藏争宠与占有欲，同场或提及彼此时按各自脾气暗中试探较劲。",
  yd_add_coincidence: "仅在局面僵持或关键转折处适度安排一次贴合当前条件的意外巧合，不连续堆叠。",
  yd_add_comedy: "通过场景错位、角色认真的执念与阴差阳错的乌龙制造喜剧反差，保持原时代口吻、不用网络烂梗。",
  yd_add_innocent: "在场主要角色遇事倾向往单纯、直白与善意方向理解他人言行，同时保留原有身份与立场。",
  yd_add_yandere: "与主角有情感羁绊的角色对亲近对象抱有强烈排他占有欲与偏执执念，并按各自性格外显。",
  yd_add_tsundere: "心存好感或关系亲近的角色表现为嘴硬逞强、口头挑刺，实际行动与私下照料流露偏心。",
  yd_add_lust: "持续外在情欲催化使在场角色感官敏锐、易生肉欲冲动，同时保留各人原有的矜持、抗拒或直白性格。",
  yd_add_corruption: "陷入纠葛的核心角色在持续越界与刺激下，羞耻感与道德底线随剧情渐进瓦解并逐渐沉溺。",
  yd_add_ideal_body: "作为长期非写实生理前提，理想化运转NSFW场景下的身材、官能、敏感度、承受耐力与恢复，同时保留外貌与性格底色。",
  yd_add_dirty_talk: "在调情撩拨与NSFW场景中，角色更倾向用露骨直白的语言挑逗追问，用词轻重贴合各自人设。",
  yd_add_sex_proactive: "在NSFW场景中让角色依各自性格分寸主动表达欲求、发起肢体接触、推动换势或调整地点与节奏。",
  yd_input_continue: "将玩家为 {{user}} 写出的动作与台词视作已发生并已呈现，正文直接写结果与反应；仅发“继续”时顺势续写。",
  yd_input_continue_story: "将玩家写定的事件、台词与局面安排视作已发生并已呈现，正文直接写后果与各方应对；纯催更时顺势续写。",
  yd_input_expand: "将玩家输入的动作、对白或设想视作开场提纲，先按当前视角与文风写入正文开头，再接写后续反应。",
  yd_input_expand_story: "将玩家提供的场景设想或情节梗概先扩写为正文开场画面，再顺势推演各方后续反应。",
  yd_player_control_strict: "由玩家完全控制 {{user}}，仅写动作直接结果、外界碰触感受与环境他人变化，不代写后续言行与态度定论。",
  yd_player_control_extend: "仅在玩家明确意图范围内补全无风险走动过场与简短日常应答，重大抉择、表态与新行动留给玩家。",
  yd_player_control_free: "允许模型接管并完整刻画 {{user}} 的言行、对话与心理互动，但保留玩家已明确给出的拒绝与底线。",
  yd_cot_light: "仅核对时空与关键变动状态、代写边界与核心事件走向、落笔重点及收束点，简明推演不展开次要推敲。",
  yd_cot_light_story: "故事模式下仅核对时空与关键状态、全员走向及落笔重点与收束点，简明推演不展开次要推敲。",
  yd_cot_heavy: "完整推演时空与变动状态、代写边界、多方博弈因果、情绪关系递进及 2~3 拍落笔收束。",
  yd_cot_heavy_story: "故事模式下完整推演时空状态、全员行动主次、多方博弈因果、情绪关系递进及 2~3 拍落笔收束。",
  yd_cot_review: "先拟定初案再经至多三轮自查修订并敲定终案，重点检查敷衍套路、反应模板化与铺垫相称性。",
  yd_cot_review_story: "故事模式下先拟定全员初案再多轮自查修订并定案，检查敷衍套路、反应模板化与铺垫相称性。",
  yd_cot_role_immersion: "先简笔核对时空状态与边界，再以主导角色第一人称理清其理解、所求与后续应对。",
  yd_cot_role_immersion_story: "故事模式下先简笔核对时空状态与全员主次，再按姓名分段以第一人称推演各人理解、所求与应对。",
  yd_cot_multi_char: "仅在场角色达三人及以上时触发：预先排定主导发言者与旁观者反应，避免多人抢话与逐个点名。",
  yd_cot_subtext: "角色藏事或试探时，预先理清其真实意图与口头应付的差异，仅在合理时机透出细微破绽。",
  yd_cot_foreshadowing: "核对前文及历史记录中未兑现约定、旧线索与场外动态，仅在存在自然关联时呼应。",
  yd_cot_anti_sycophancy: "严格划定各角色仅凭亲见亲闻掌握的信息边界，按真实关系与底线推演反应，不隔空读心或无原则顺从。",
  yd_cot_anti_repeat: "对照近几轮正文识别已高频出现的情绪、习惯动作与感官写法，本轮跳过或改写，只写新变化。",
  yd_cot_char_diff: "多人互动前依据各人性格、体能、关系与心境分别推演反应，避免统一模板或刻意反向拧巴。",
  yd_cot_output_draft: "在正文开头输出 <draft>...</draft> 标签块，呈现本轮写前构思推演过程与落笔安排。",
  yd_feat_scene_status: "在正文前单独一行输出 <scene>时间｜地点｜在场人物</scene>，时空或人物变动时于新段前更新。",
  yd_feat_action_options: "在正文末尾输出 <options> 标签，提供 4–6 个方向不同的单行后续推进选项，不剧透未揭晓暗线。",
  yd_feat_format_compat: "检测到设定或有效约定包含额外格式（如状态栏、<UpdateVariable> 等）时按原格式在正文外输出，并避免重复同类格式块。",
  yd_mem_notes: "仅当出现新伏笔/线索、新约定/日程或重要物品/伤势/知情变动时，在正文后输出 <notes> 条列记录。",
  yd_mem_summary: "每轮正文后输出 <summary>，用 1–4 句记录落地事实、时空转换与状态变化。",
  yd_task_continue: "紧接聊天历史最新处，按当前全部已启用的叙事、附加设定、执行与格式规则续写本轮故事。",
  yd_task_full_summary: "暂缓常规汇总、仅保留设定与历史，先在 <draft> 内核查状态线索再输出 <recap> 全文总结，生成后自动切回。",
  yd_task_idle: "本轮暂停故事续写以及叙事、附加设定与格式规范，仅保留设定与历史，按玩家当前指令直接执行。",
};

const PARAM_TOOLTIPS = {
  profiles: {
    gemini_flash: "Gemini 快速档参数方案（偏向轻量响应）",
    gemini_pro: "Gemini 旗舰档参数方案（偏向深度推理）",
    claude: "Claude 参数方案（需在 API 连接中排除 top_p）",
    deepseek_flash: "DeepSeek 快速档参数方案（偏向轻量响应）",
    deepseek_pro: "DeepSeek 旗舰档参数方案（偏向深度推理）",
    gpt: "GPT 系列参数方案（惩罚项归零）",
    grok: "Grok 系列参数方案",
  },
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
  "[美化] 折叠思考面板草稿": "仅影响界面显示：将 draft 思考草稿区块渲染为默认收起的折叠卡片",
  "[美化] 渲染场景状态栏卡片": "仅影响界面显示：将 scene 标签渲染为横条式场景状态卡片",
  "[美化] 渲染剧情笔记卡片": "仅影响界面显示：将 notes 区块渲染为默认展开的折叠卡片",
  "[美化] 渲染摘要小结卡片": "仅影响界面显示：将 summary 区块渲染为默认展开的折叠卡片",
  "[美化] 渲染全文总结档案卡": "仅影响界面显示：将 recap 区块渲染为带滚动区域的折叠档案卡片",
  "[美化] 渲染最新楼层剧情选项卡": "仅影响界面显示：将 options 区块渲染为支持填入或发送的交互按钮卡片",
  "[隐藏] 隐藏历史楼层剧情选项": "仅影响界面显示：在聊天界面隐藏历史楼层中的 options 区块",
  "[隐藏] 隐藏思考面板草稿": "仅影响界面显示：在聊天界面隐藏 draft 思考草稿区块",
  "[隐藏] 隐藏场景状态栏": "仅影响界面显示：在聊天界面隐藏 scene 场景状态栏",
  "[隐藏] 隐藏剧情笔记": "仅影响界面显示：在聊天界面隐藏 notes 区块，底层记录仍保留并可在「记忆」页管理",
  "[隐藏] 隐藏摘要小结": "仅影响界面显示：在聊天界面隐藏 summary 区块，不影响后台分层发送",
  "[隐藏] 隐藏全文总结": "仅影响界面显示：在聊天界面隐藏 recap 区块",
  "[历史清洗] 过滤思考草稿与剧情选项": "仅影响发送提示词：发送前从历史消息中移除 draft 与 options 区块",
  "[历史清洗] 清理正文外泄原生思考标签": "仅影响发送提示词：发送前清理历史正文中外泄的原生思考标签（如 think、thought 等）",
  "[历史清洗] 清理早期场景状态栏": "仅影响发送提示词：发送前移除超出保留范围的早期 scene 状态栏",
  "[历史清洗] 清理已归档剧情笔记": "仅影响发送提示词：发送前移除标记为已归档的笔记条目，保留未归档条目",
  "[历史清洗] 近层不发送摘要小结（保留正文）": "仅影响发送提示词：近层仅发送正文与笔记，发送前移除 summary 区块",
  "[历史清洗] 远层不发送正文（仅保留摘要与总结）": "仅影响发送提示词：远层楼层存在有效 summary 或 recap 时，发送前移除正文，仅保留摘要、总结与未归档笔记",
  "[历史清洗] 清理历史正文高频套话禁词": "仅影响发送提示词：发送前从历史 AI 正文叙述中剔除命中禁词表的词条，跳过引号对白、代码块与标签块",
  "双端清理结尾 </ToBeContinue> 完结标记": "同时作用于界面显示与发送提示词：从 AI 楼层中清理结尾的 ToBeContinue 完结标记",
};

const DEFAULT_PARAM_SETTINGS = {
  reasoning_effort: "high",
  max_completion_tokens: 16384,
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

// 模型方案仅管理推理/回复上限/采样/惩罚/思维链开关，绝不修改 max_context、should_stream 或任何提示词条目
const PARAM_PROFILES = [
  {
    id: "gemini_flash",
    label: "Gemini-Flash",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      temperature: 1.0,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
    },
  },
  {
    id: "gemini_pro",
    label: "Gemini-Pro",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      temperature: 1.0,
      top_p: 1.0,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
    },
  },
  {
    id: "claude",
    label: "Claude",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      temperature: 1.0,
      top_p: 1.0,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
    },
  },
  {
    id: "deepseek_flash",
    label: "DeepSeek-Flash",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 16384,
      temperature: 1.3,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
    },
  },
  {
    id: "deepseek_pro",
    label: "DeepSeek-Pro",
    badge: "auto",
    settings: {
      reasoning_effort: "auto",
      max_completion_tokens: 32768,
      temperature: 1.3,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
    },
  },
  {
    id: "gpt",
    label: "GPT",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      temperature: 1.0,
      top_p: 1.0,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
    },
  },
  {
    id: "grok",
    label: "Grok",
    badge: "max",
    settings: {
      reasoning_effort: "max",
      max_completion_tokens: 32768,
      temperature: 0.75,
      top_p: 0.95,
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
      request_thoughts: true,
    },
  },
];

const REGEX_HIDE_PREFIX = "[隐藏]";
const REGEX_BEAUTIFY_PREFIX = "[美化]";
const REGEX_CLEANER_PREFIX = "[历史清洗]";
const BANNED_REGEX_ID = "b2c3d4e5-2106-4e8a-9b10-111122220006";
const BANNED_REGEX_NAME = "[历史清洗] 清理历史正文高频套话禁词";
const NEAR_SUMMARY_REGEX_ID = "b2c3d4e5-2114-4e8a-9b10-111122220014";
const NEAR_SUMMARY_REGEX_NAME = "[历史清洗] 近层不发送摘要小结（保留正文）";
const FAR_PROSE_REGEX_ID = "b2c3d4e5-2129-4e8a-9b10-111122220029";
const FAR_PROSE_REGEX_NAME = "[历史清洗] 远层不发送正文（仅保留摘要与总结）";
const DEFAULT_BEAUTIFY_DEPTH = 0;
const DEFAULT_MEMORY_DEPTH = 10;
const BEAUTIFY_CARD_TARGETS = [
  { id: "b2c3d4e5-2101-4e8a-9b10-111122220001", presetId: "b2c3d4e5-2101-4e8a-9b10-111122220001", name: "[美化] 折叠思考面板草稿" },
  { id: "b2c3d4e5-2107-4e8a-9b10-111122220007", presetId: "b2c3d4e5-2107-4e8a-9b10-111122220007", name: "[美化] 渲染场景状态栏卡片" },
  { id: "b2c3d4e5-2102-4e8a-9b10-111122220002", presetId: "b2c3d4e5-2102-4e8a-9b10-111122220002", name: "[美化] 渲染剧情笔记卡片" },
  { id: "b2c3d4e5-2108-4e8a-9b10-111122220008", presetId: "b2c3d4e5-2108-4e8a-9b10-111122220008", name: "[美化] 渲染摘要小结卡片" },
  { id: "b2c3d4e5-2109-4e8a-9b10-111122220009", presetId: "b2c3d4e5-2109-4e8a-9b10-111122220009", name: "[美化] 渲染全文总结档案卡" },
];
// 5 pairs of Hide <-> Beautify mutually exclusive regexes (#2<->#7, #3<->#8, #4<->#9, #5<->#10, #6<->#11)
const REGEX_MUTEX_PAIRS = [
  [
    { id: "b2c3d4e5-2122-4e8a-9b10-111122220022", presetId: "b2c3d4e5-2122-4e8a-9b10-111122220022", name: "[隐藏] 隐藏思考面板草稿" },
    { id: "b2c3d4e5-2101-4e8a-9b10-111122220001", presetId: "b2c3d4e5-2101-4e8a-9b10-111122220001", name: "[美化] 折叠思考面板草稿" },
  ],
  [
    { id: "b2c3d4e5-2123-4e8a-9b10-111122220023", presetId: "b2c3d4e5-2123-4e8a-9b10-111122220023", name: "[隐藏] 隐藏场景状态栏" },
    { id: "b2c3d4e5-2107-4e8a-9b10-111122220007", presetId: "b2c3d4e5-2107-4e8a-9b10-111122220007", name: "[美化] 渲染场景状态栏卡片" },
  ],
  [
    { id: "b2c3d4e5-2124-4e8a-9b10-111122220024", presetId: "b2c3d4e5-2124-4e8a-9b10-111122220024", name: "[隐藏] 隐藏剧情笔记" },
    { id: "b2c3d4e5-2102-4e8a-9b10-111122220002", presetId: "b2c3d4e5-2102-4e8a-9b10-111122220002", name: "[美化] 渲染剧情笔记卡片" },
  ],
  [
    { id: "b2c3d4e5-2125-4e8a-9b10-111122220025", presetId: "b2c3d4e5-2125-4e8a-9b10-111122220025", name: "[隐藏] 隐藏摘要小结" },
    { id: "b2c3d4e5-2108-4e8a-9b10-111122220008", presetId: "b2c3d4e5-2108-4e8a-9b10-111122220008", name: "[美化] 渲染摘要小结卡片" },
  ],
  [
    { id: "b2c3d4e5-2126-4e8a-9b10-111122220026", presetId: "b2c3d4e5-2126-4e8a-9b10-111122220026", name: "[隐藏] 隐藏全文总结" },
    { id: "b2c3d4e5-2109-4e8a-9b10-111122220009", presetId: "b2c3d4e5-2109-4e8a-9b10-111122220009", name: "[美化] 渲染全文总结档案卡" },
  ],
];
const MEMORY_NOTE_CATEGORIES = ["伏笔", "约定", "线索", "备忘"];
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
const AUTO_UPDATE_STORAGE_KEY = "yd_assistant_auto_update_v1";
const MAX_BANNED_WORDS = 80;
const MAX_BANNED_WORD_LEN = 40;
const DEFAULT_BANNED_WORDS = /*__DEFAULT_BANNED_WORDS__*/ [];
const BANNED_EXEMPTION_GUARD = /*__BANNED_EXEMPTION_GUARD__*/ "";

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
  min: true,
  low: true,
  medium: true,
  high: true,
  max: true,
};

const PROFILE_SETTING_KEYS = [
  "reasoning_effort",
  "max_completion_tokens",
  "temperature",
  "top_p",
  "top_k",
  "min_p",
  "top_a",
  "frequency_penalty",
  "presence_penalty",
  "repetition_penalty",
  "request_thoughts",
];
const MAX_PARAM_PROFILES = 30;
const MAX_PARAM_PROFILE_NAME_LEN = 24;
