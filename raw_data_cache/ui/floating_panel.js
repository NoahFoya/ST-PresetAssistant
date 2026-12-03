/**
 * ST-PresetAssistant (Starlight · 星光预设) · 酒馆助手 (JS-Slash-Runner) 悬浮控制面板
 * 单源脚本：经 scripts/sync_ui.py 同步版本号并注入 preset_manifest.json -> extensions.tavern_helper.scripts[0].content
 */
(function (root) {
  "use strict";

  const PRESET_VERSION = "1.5.0";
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
      { k: "本组功能", v: "统一正文的语言质感、句式节奏与对白风格，涵盖日常、冲突与亲密场景。" },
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
      { k: "本组功能", v: "设定NSFW场景默认采用的描写重心与观察视角，不预先绑定特定性别或配对。" },
      { k: "设定优先", v: "单选且可关闭；角色的生理构造与互动关系以故事设定和前文为准。" },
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
      { k: "本组功能", v: "在NSFW场景中叠加长期持续的情欲、恶堕、理想化身材或露骨挑逗等附加前提。" },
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
      { k: "本组功能", v: "控制写前构思推演的推理深度与详略：「重度」推演状态、边界、博弈因果、情绪递进与节拍落点；「轻量」仅作核心核对。" },
      { k: "与输出面板区别", v: "单选且可关闭；本组仅定义构思内容，是否在正文前输出 `<draft>` 区块由下方「格式要求」控制。" },
    ],
    think_addon: [
      { k: "本组功能", v: "在写前构思中追加专项核查项，针对多角色同场、潜台词、伏笔、防读心、防复读或角色差异进行预检。" },
      { k: "使用规则", v: "支持多选或全部关闭；勾选越多构思步骤越长，按实际需求选择性开启即可。" },
    ],
    format_spec: [
      { k: "本组功能", v: "控制正文之外附带输出的结构化标签块（`<draft>`、`<scene>`、`<options>`）及外部格式兼容规则。" },
      { k: "正则联动", v: "支持多选或全部关闭；生成的标签可在「正则」页配置美化渲染或界面隐藏。" },
    ],
    memory_group: [
      { k: "本组功能", v: "控制是否在正文后输出结构化剧情笔记（`<notes>`）或单轮摘要小结（`<summary>`）。" },
      { k: "跨页联动", v: "支持多选或全部关闭；生成后的记录可在「记忆」页编辑归档，并配合「正则」历史清洗控制上下文长度。" },
    ],
    core_task: [
      { k: "本组功能", v: "决定发送后本轮执行的核心指令：正常续写故事、生成全文总结，或进入空载模式。" },
      { k: "切换机制", v: "单选且必选一项；「全文总结」生成一轮后自动切回续写，「空载模式」会暂缓叙事与执行汇总并在切回时恢复。" },
    ],
    profiles: [
      { k: "本组功能", v: "一键切换内置或自定义的模型参数方案，仅修改 API 请求参数，不改动任何提示词。" },
      { k: "存储方式", v: "方案保存在酒馆助手全局存储中，升级预设不丢失；可通过右上角「更名 / 删除」维护，或在助手设置恢复出厂默认。" },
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
      { k: "作用边界", v: "仅作用于界面显示，不修改本地聊天存档，也不影响发送给模型的上下文。" },
    ],
    regex_hide: [
      { k: "本组功能", v: "在聊天界面渲染前隐藏指定的结构化标签区块。" },
      { k: "数据保留", v: "仅隐藏界面展示，底层文本仍保留在聊天记录中，可在「记忆」页查看编辑并按规则发给模型。" },
    ],
    regex_cleaner: [
      { k: "本组功能", v: "在发送历史记录给模型前，自动清理过期辅助标签、外泄原生思考标签或高频套话禁词。" },
      { k: "作用边界", v: "仅修改发送给模型的提示词数据，不影响屏幕显示与本地存档；可在上方输入栏调整摘要分层与状态栏保留层数。" },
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
      { k: "本组功能", v: "扫描当前聊天全部楼层的 `<notes>`、`<summary>` 与 `<recap>` 记录并按时间轴展示，支持筛选、新增、编辑、删除与归档。" },
      { k: "分层与归档", v: "红虚线以下对应「正则」页设置的远层压缩区；单条笔记标记「归档」后仅本地保留，配合清理正则后不再发给模型。" },
    ],
  };

  const ITEM_TOOLTIPS = {
    yd_persona_lingyin: "设定为沉静平和的剧情向写手助手，侧重日常起居、市井细节与人物因果推进。",
    yd_persona_lilith: "设定为直爽热烈的成人向与爽文写手助手，侧重欲念拉扯、亲密互动与情绪爽点呈现。",
    yd_persona_ark: "设定为冷静理性的跑团向助手，落笔前侧重核对时间、距离、物资、伤势与能力边界。",
    yd_persona_dafeiyu: "设定为不挑题材的积极配合型助手，兼顾日常互动、脑洞剧情与NSFW场景。",
    yd_core_rules_roleplay: "玩家固定扮演主角 {{user}}，AI 负责环境局势推演与其余在场角色的扮演。",
    yd_core_rules_story: "不设玩家固定主角，玩家从故事外提供前提或走向，AI 统筹扮演故事中的全部角色。",
    yd_pov_1st: "以默认主角 {{user}} 的第一人称“我”叙述，镜头仅跟随“我”的当下见闻，不直写他人未表露心理。",
    yd_pov_2nd: "以第二人称“你”指代默认主角 {{user}} 叙述，镜头仅跟随“你”的当下见闻，他人心理通过外在言行侧面呈现。",
    yd_pov_3rd_limited: "以默认主角姓名及“他/她”展开第三人称限知叙述，仅写其亲见亲闻，不透视他人未表露心理。",
    yd_pov_omniscient: "采用第三人称全知视角，可在不同地点、势力与人物间切换聚焦并展现各角色私下行动与心理。",
    yd_style_natural: "参考汪曾祺式现代白话语感，行文平实清晰、句式随情节自然长短切换，不堆砌辞藻。",
    yd_style_light_novel: "参考日系轻小说叙事节拍，以口语化对白、利落短句与角色言行反差推进互动。",
    yd_style_delicate: "参考张爱玲与契诃夫式心理观察，侧重细微情绪变化、潜台词错位与器物动作细节。",
    yd_style_web_brisk: "参考快节奏网文叙事，直切矛盾焦点与筹码交锋，多用紧凑短句推进反转与结果。",
    yd_style_light_literature: "参考清冷系日系轻文学语感，行文克制轻盈，侧重光影季节氛围、停顿与留白。",
    yd_style_classical: "参考中式古典白话章法，用词凝练雅正，对白称谓与说话节拍贴合古风语境。",
    yd_style_western_trans: "参考西方文学与奇幻中译本语感，句式舒展、侧重空间与质感修饰，避免现代网络用语与机翻腔。",
    yd_style_slice_of_life: "参考老舍式写实白描，少用抽象修饰，通过具体动词、生活器物与日常口语呈现处境。",
    yd_style_erotica: "参考感官文学笔调，将体温、光线、气味与肌肤接触融入对话、暧昧及亲密场景。",
    yd_style_sensual: "侧重暧昧挑逗与攻防拉锯，着重描写眼神试探、刻意停顿的近身动作与带钩子的对白。",
    yd_style_pulp_smut: "采用直白写实的NSFW叙事风格，不绕弯打码，直接描写肢体碰撞、力道变化与坦率台词。",
    yd_style_fervor: "参考日系官能小说的高烈度叙事节拍，多用短促句式与强对比特写呈现情绪与官能冲击。",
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
    yd_nsfw_bias_neutral: "按角色设定与实际生理构造展开亲密描写，不预设固定配对或强弱站位，依人物性格分配笔墨。",
    yd_nsfw_bias_male: "遵循设定中的实际生理构造，侧重视觉张力、肢体碰撞力度、动作掌控与承接方反应。",
    yd_nsfw_bias_female: "遵循设定中的实际生理构造，侧重当事人主观身体感受、心理体验与双方情绪回应。",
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
    yd_add_corruption: "陷入纠葛的核心角色在持续越界与刺激下，羞耻感与道德底线随剧情渐进瓦解并滑向沉溺。",
    yd_add_ideal_body: "在NSFW场景中按表现需要突出理想化的身材比例、曲线与肌肤特征，同时保留角色原有外貌辨识度。",
    yd_add_dirty_talk: "亲密调情与欢爱期间，角色更倾向使用露骨直白的语言撩拨或追问，用词轻重贴合各自人设。",
    yd_input_continue: "将玩家为 {{user}} 写出的动作与台词视作已发生并已呈现，正文直接写结果与反应；仅发“继续”时顺势续写。",
    yd_input_continue_story: "将玩家写定的事件、台词与局面安排视作已发生并已呈现，正文直接写后果与各方应对；纯催更时顺势续写。",
    yd_input_expand: "将玩家输入的动作、对白或设想视作开场提纲，先按当前视角与文风写入正文开头，再接写后续反应。",
    yd_input_expand_story: "将玩家提供的场景设想或情节梗概先扩写为正文开场画面，再顺势推演各方后续反应。",
    yd_player_control_strict: "由玩家完全控制 {{user}}，仅写动作直接结果、外界碰触感受与环境他人变化，不代写后续言行与态度定论。",
    yd_player_control_extend: "仅在玩家明确意图范围内补全无风险走动过场与简短日常应答，重大抉择、表态与新行动留给玩家。",
    yd_player_control_free: "允许模型接管并完整刻画 {{user}} 的言行、对话与心理互动，但保留玩家已明确给出的拒绝与底线。",
    yd_cot_heavy: "完整推演时空与变动状态、代写边界、多方博弈因果、情绪关系递进及 2~3 拍落笔收束。",
    yd_cot_heavy_story: "故事模式下完整推演时空状态、全员行动主次、多方博弈因果、情绪关系递进及 2~3 拍落笔收束。",
    yd_cot_light: "仅核对时空与关键变动状态、代写边界与核心事件走向、落笔重点及收束点，简明推演不展开次要推敲。",
    yd_cot_light_story: "故事模式下仅核对时空与关键状态、全员走向及落笔重点与收束点，简明推演不展开次要推敲。",
    yd_cot_multi_char: "仅在场角色达三人及以上时触发：预先排定主导发言者与旁观者反应，避免多人抢话与逐个点名。",
    yd_cot_subtext: "角色藏事或试探时，预先理清其真实意图与口头应付的差异，仅在合理时机透出细微破绽。",
    yd_cot_foreshadowing: "核对前文及 `<notes>` / `<recap>` 中未兑现约定、旧线索与场外动态，仅在存在自然关联时呼应。",
    yd_cot_anti_sycophancy: "严格划定各角色仅凭亲见亲闻掌握的信息边界，按真实关系与底线推演反应，不隔空读心或无原则顺从。",
    yd_cot_anti_repeat: "对照近几轮正文识别已高频出现的情绪、习惯动作与感官写法，本轮跳过或改写，只写新变化。",
    yd_cot_char_diff: "多人互动前依据各人性格、体能、关系与心境分别推演反应，避免统一模板或刻意反向拧巴。",
    yd_cot_output_draft: "在正文开头输出 `<draft>...</draft>` 标签块，呈现本轮写前构思推演过程与落笔安排。",
    yd_feat_scene_status: "在正文前单独一行输出 `<scene>时间｜地点｜在场人物</scene>`，时空或人物变动时于新段前更新。",
    yd_feat_action_options: "在正文末尾输出 `<options>` 标签，提供 4–6 个方向不同的单行后续推进选项，不剧透未揭晓暗线。",
    yd_feat_format_compat: "检测到设定或有效约定包含额外格式（如状态栏、`<UpdateVariable>` 等）时按原格式在正文外输出，并避免重复同类内置格式。",
    yd_mem_notes: "仅当出现新伏笔/线索、新约定/日程或重要物品/伤势/知情变动时，在正文后输出 `<notes>` 条列记录。",
    yd_mem_summary: "每轮正文结束后输出 `<summary>`，用 2–4 句客观概括本轮实际落地的抉择、事件进展与状态变化。",
    yd_task_continue: "紧接聊天历史最新处，按当前全部已启用的叙事、附加设定、执行与格式规则续写本轮故事。",
    yd_task_full_summary: "本轮暂停故事续写与常规格式，合并设定、对话与旧记录输出 `<recap>` 全文总结档案，生成后自动切回续写。",
    yd_task_idle: "本轮暂停故事续写以及叙事、附加设定与格式规范，仅保留设定与历史，按玩家当前指令直接执行。",
  };

  const PARAM_TOOLTIPS = {
    profiles: {
      gemini_flash: "Gemini 快速档参数方案：思考深度 max、最大输出 32K、Temperature 1.0、Top-P 0.95。",
      gemini_pro: "Gemini 旗舰档参数方案：思考深度 max、最大输出 32K、Temperature 1.0、Top-P 1.0。",
      claude: "Claude 参数方案：思考深度 max、最大输出 32K、Temperature 1.0（需在 API 连接中排除 top_p）。",
      deepseek_flash: "DeepSeek 快速档参数方案：思考深度 max、最大输出 16K、Temperature 1.3、Top-P 0.95。",
      deepseek_pro: "DeepSeek 旗舰档参数方案：思考深度 auto、最大输出 32K、Temperature 1.3、Top-P 0.95。",
      gpt: "GPT 系列参数方案：思考深度 max、最大输出 32K、Temperature 1.0、Top-P 1.0，惩罚项归零。",
      grok: "Grok 系列参数方案：思考深度 max、最大输出 32K、Temperature 0.75、Top-P 0.95。",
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
      request_thoughts: "控制是否请求接口返回模型原生推理过程，与预设正文前的 `<draft>` 思考面板相互独立。",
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
    "[美化] 折叠思考面板草稿": "仅影响界面显示：将 `<draft>` 区块渲染为默认收起的折叠卡片。",
    "[美化] 渲染场景状态栏卡片": "仅影响界面显示：将 `<scene>` 标签渲染为横条式场景状态卡片。",
    "[美化] 渲染剧情笔记卡片": "仅影响界面显示：将 `<notes>` 区块渲染为默认展开的折叠卡片。",
    "[美化] 渲染摘要小结卡片": "仅影响界面显示：将 `<summary>` 区块渲染为默认展开的折叠卡片。",
    "[美化] 渲染全文总结档案卡": "仅影响界面显示：将 `<recap>` 区块渲染为带滚动区域的折叠档案卡片。",
    "[美化] 渲染最新楼层剧情选项卡": "仅影响界面显示：将最新 0~1 层的 `<options>` 渲染为支持填入或发送的交互按钮卡片。",
    "[隐藏] 隐藏历史楼层剧情选项": "仅影响界面显示：隐藏第 2 层及更早楼层中的 `<options>` 区块。",
    "[隐藏] 隐藏思考面板草稿": "仅影响界面显示：在聊天界面隐藏全部楼层的 `<draft>` 区块。",
    "[隐藏] 隐藏场景状态栏": "仅影响界面显示：在聊天界面隐藏全部楼层的 `<scene>` 状态栏。",
    "[隐藏] 隐藏剧情笔记": "仅影响界面显示：在聊天界面隐藏 `<notes>` 区块，底层记录仍保留并可在「记忆」页管理。",
    "[隐藏] 隐藏摘要小结": "仅影响界面显示：在聊天界面隐藏 `<summary>` 区块，不影响后台分层发送。",
    "[隐藏] 隐藏全文总结": "仅影响界面显示：在聊天界面隐藏全部楼层的 `<recap>` 区块。",
    "[历史清洗] 过滤思考草稿与剧情选项": "仅影响发送提示词：发送前从历史消息中移除 `<draft>` 与 `<options>` 区块。",
    "[历史清洗] 清理正文外泄原生思考标签": "仅影响发送提示词：发送前清理历史正文中外泄的原生思考标签（如 `<think>` / `<thought>` 等）。",
    "[历史清洗] 清理早期场景状态栏": "仅影响发送提示词：仅保留最近 4 层的 `<scene>` 状态栏，第 4 层及更早楼层的在发送前移除。",
    "[历史清洗] 清理已归档剧情笔记": "仅影响发送提示词：发送前移除标记为 `[已归档|...]` 的笔记条目，保留未归档条目。",
    "[历史清洗] 近层不发送摘要小结（保留正文）": "仅影响发送提示词：第 0~9 层仅发送正文与笔记，发送前移除 `<summary>` 区块。",
    "[历史清洗] 远层不发送正文（仅保留摘要与总结）": "仅影响发送提示词：第 10 层及更早楼层存在有效 `<summary>` 或 `<recap>` 时，发送前移除正文，仅保留摘要、总结与未归档笔记。",
    "[历史清洗] 清理历史正文高频套话禁词": "仅影响发送提示词：发送前从历史 AI 正文叙述中剔除命中禁词表的词条，跳过引号对白、代码块与标签块。",
    "双端清理结尾 </ToBeContinue> 完结标记": "同时作用于界面显示与发送提示词：从所有 AI 楼层中清理结尾的 `</ToBeContinue>` 标记。",
  };

  function resolveItemTooltip(sec, item) {
    if (!item) return "";
    if (ITEM_TOOLTIPS[item.id]) return ITEM_TOOLTIPS[item.id];
    if (sec && sec.key === "AI人设") {
      return "用户自建的写手搭档预设，切换为该角色口吻及主题配色。";
    }
    return "开启或切换当前条目对应的自定义提示词规则。";
  }

  function formatRegexDepthText(minDepth, maxDepth) {
    const hasMin = typeof minDepth === "number" && isFinite(minDepth);
    const hasMax = typeof maxDepth === "number" && isFinite(maxDepth);
    if (!hasMin && !hasMax) return "所有楼层";
    if (hasMin && hasMax) return "D " + minDepth + "~" + maxDepth;
    if (hasMin) return "D>=" + minDepth;
    return "D<=" + maxDepth;
  }

  function formatRegexEffectLabel(rx, shortForm) {
    const disp = Boolean(rx && rx.markdownOnly);
    const prm = Boolean(rx && rx.promptOnly);
    if (disp && !prm) return shortForm ? "仅显示" : "仅影响显示";
    if (!disp && prm) return shortForm ? "仅提示词" : "仅影响提示词";
    if (disp && prm) return shortForm ? "显示+提示词" : "仅影响显示与提示词";
    return shortForm ? "写入存档" : "直接改写并写入存档";
  }

  function formatRegexPlacementSummary(placement) {
    const arr = normalizePlacement(placement);
    if (!arr.length) return "无来源";
    if (arr.length <= 2) {
      return arr.map(function (v) { return REGEX_PLACEMENT_SHORT[v] || String(v); }).join("+");
    }
    return arr.length + " 来源";
  }

  function formatRegexSummary(rx) {
    const effect = formatRegexEffectLabel(rx, true);
    const depth = formatRegexDepthText(rx && rx.minDepth, rx && rx.maxDepth);
    const src = formatRegexPlacementSummary(rx && rx.placement);
    return effect + " · " + depth + " · " + src;
  }

  function resolveRegexTooltip(rx) {
    if (!rx) return "";
    const name = String(rx.name || "").trim();
    const minD = typeof rx.minDepth === "number" && isFinite(rx.minDepth) ? rx.minDepth : null;
    const maxD = typeof rx.maxDepth === "number" && isFinite(rx.maxDepth) ? rx.maxDepth : null;
    if (name === "[历史清洗] 清理早期场景状态栏" && minD !== null && maxD === null) {
      return "仅影响发送提示词：仅保留最近 " + minD + " 层的 `<scene>` 状态栏，第 " + minD + " 层及更早楼层的在发送前移除。";
    }
    if (name === "[历史清洗] 近层不发送摘要小结（保留正文）" && minD !== null && maxD !== null) {
      return "仅影响发送提示词：第 " + minD + "~" + maxD + " 层仅发送正文与笔记，发送前移除 `<summary>` 区块。";
    }
    if (name === "[历史清洗] 远层不发送正文（仅保留摘要与总结）" && minD !== null && maxD === null) {
      return "仅影响发送提示词：第 " + minD + " 层及更早楼层存在有效 `<summary>` 或 `<recap>` 时，发送前移除正文，仅保留摘要、总结与未归档笔记。";
    }
    if (name === "[美化] 渲染最新楼层剧情选项卡" && maxD !== null) {
      return "仅影响界面显示：将最新 " + (minD !== null ? minD : 0) + "~" + maxD + " 层的 `<options>` 渲染为支持填入或发送的交互按钮卡片。";
    }
    if (name === "[隐藏] 隐藏历史楼层剧情选项" && minD !== null) {
      return "仅影响界面显示：隐藏第 " + minD + " 层及更早楼层中的 `<options>` 区块。";
    }
    if (REGEX_TOOLTIPS[name]) return REGEX_TOOLTIPS[name];
    const effectLong = formatRegexEffectLabel(rx, false);
    const depth = formatRegexDepthText(minD, maxD);
    return effectLong + " · 生效范围 " + depth + "。";
  }

  const DEFAULT_PARAM_SETTINGS = {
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
  const SCENE_CLEANER_REGEX_ID = "b2c3d4e5-2110-4e8a-9b10-111122220010";
  const SCENE_CLEANER_REGEX_NAME = "[历史清洗] 清理早期场景状态栏";
  const NEAR_SUMMARY_REGEX_ID = "b2c3d4e5-2114-4e8a-9b10-111122220014";
  const NEAR_SUMMARY_REGEX_NAME = "[历史清洗] 近层不发送摘要小结（保留正文）";
  const FAR_PROSE_REGEX_ID = "b2c3d4e5-2129-4e8a-9b10-111122220029";
  const FAR_PROSE_REGEX_NAME = "[历史清洗] 远层不发送正文（仅保留摘要与总结）";
  const DEFAULT_SUMMARY_SPLIT_DEPTH = 10;
  const DEFAULT_SCENE_KEEP_DEPTH = 4;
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
  const DEFAULT_BANNED_WORDS = [
    "本能般地",
    "本能般",
    "本能地",
    "硬生生",
    "不可置信地",
    "不容置疑地",
    "不由自主地",
    "不由自主",
    "下意识地",
    "下意识",
    "微不可察地",
    "微不可察",
    "几不可察地",
    "死死地",
    "死死",
    "狠狠地",
    "狠狠",
    "莫名地",
    "一丝丝",
    "一抹抹",
    "从某种角度上来说",
    "从某种意义上来说",
    "从某种程度上来说",
    "某种意义上来说",
    "某种程度上来说",
    "从某种角度上看",
    "从某种角度来说",
    "从某种意义上",
    "从某种程度上",
    "在某种意义上",
    "在某种程度上",
    "某种角度来说",
    "某种意义上",
    "某种程度上",
    "条件反射般地",
    "条件反射性地",
    "条件反射地",
    "条件反射般",
    "生理性地",
    "生理性",
    "显而易见地",
    "不可否认地",
    "毫无疑问地",
    "一丝不易察觉的",
    "一抹不易察觉的",
    "一丝难以察觉的",
    "一抹难以察觉的",
    "不自觉地",
    "莫名其妙地",
    "难以置信地",
    "机械般",
    "机械地",
  ];

  function normalizeHex(hex) {
    const raw = String(hex || "").trim();
    if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
    if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
      return ("#" + raw[1] + raw[1] + raw[2] + raw[2] + raw[3] + raw[3]).toLowerCase();
    }
    return null;
  }

  function hexToRgba(hex, alpha) {
    const clean = normalizeHex(hex) || "#828c9c";
    const n = parseInt(clean.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }

  function buildThemeFromHex(hex, key) {
    const clean = normalizeHex(hex) || "#828c9c";
    return {
      key: key || "custom",
      accent: clean,
      accentSoft: hexToRgba(clean, 0.16),
      accentBorder: hexToRgba(clean, 0.48),
      glow: hexToRgba(clean, 0.28),
    };
  }

  function getPromptId(p) {
    return String((p && (p.id || p.identifier)) || "").trim();
  }

  function parsePromptEntry(p) {
    if (!p || p.marker) return null;
    const rawName = String((p && p.name) || "").trim();
    const match = rawName.match(/^\[([^\]]+)\]\s*(.+?)\s*\[(单选|多选)\]((?:\s*&\s*[^&\s][^&]*)*)\s*$/);
    if (!match) return null;
    const bindRaw = match[4] || "";
    const bindNames = bindRaw
      ? bindRaw.split("&").map(function (s) { return s.trim(); }).filter(Boolean)
      : [];
    return {
      group: match[1].trim(),
      label: match[2].trim(),
      selectType: match[3] === "单选" ? "single" : "multi",
      bindNames: bindNames,
    };
  }

  function isPromptVisible(entry, prompts) {
    const bindNames = entry && Array.isArray(entry.bindNames) ? entry.bindNames : [];
    if (!bindNames.length) return true;
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const matched = [];
    safePrompts.forEach(function (p) {
      if (!p) return;
      const pName = String(p.name || "").trim();
      const pParsed = parsePromptEntry(p);
      const hit = bindNames.some(function (t) {
        return pName === t || (pParsed && pParsed.label === t);
      });
      if (hit) matched.push(p);
    });
    if (!matched.length) return true;
    return matched.some(function (p) { return Boolean(p.enabled); });
  }

  function syncBoundVisibility(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    for (let pass = 0; pass <= safePrompts.length; pass++) {
      let changed = false;
      safePrompts.forEach(function (p) {
        if (!p || !p.enabled) return;
        const parsed = parsePromptEntry(p);
        if (!parsed || !parsed.bindNames.length) return;
        if (!isPromptVisible(parsed, safePrompts)) {
          p.enabled = false;
          changed = true;
        }
      });
      if (!changed) break;
    }
  }

  function formatRegexLabel(name) {
    const s = String(name || "").trim();
    if (s.indexOf(REGEX_HIDE_PREFIX) === 0) {
      return s.slice(REGEX_HIDE_PREFIX.length).trim() || s;
    }
    if (s.indexOf(REGEX_BEAUTIFY_PREFIX) === 0) {
      return s.slice(REGEX_BEAUTIFY_PREFIX.length).trim() || s;
    }
    if (s.indexOf(REGEX_CLEANER_PREFIX) === 0) {
      return s.slice(REGEX_CLEANER_PREFIX.length).trim() || s;
    }
    return s;
  }

  function buildPresetSections(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const groupMap = {};
    const groupOrder = [];

    safePrompts.forEach(function (p) {
      const pid = getPromptId(p);
      if (!pid) return;
      const parsed = parsePromptEntry(p);
      if (!parsed) return;
      if (!groupMap[parsed.group]) {
        groupMap[parsed.group] = { key: parsed.group, title: parsed.group, items: [] };
        groupOrder.push(groupMap[parsed.group]);
      }
      groupMap[parsed.group].items.push({
        prompt: p,
        id: pid,
        label: parsed.label,
        selectType: parsed.selectType,
        bindNames: parsed.bindNames,
      });
    });

    return groupOrder;
  }

  function buildVisiblePresetSections(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    return buildPresetSections(safePrompts).map(function (sec) {
      return {
        key: sec.key,
        title: sec.title,
        items: sec.items.filter(function (item) {
          return isPromptVisible(item, safePrompts);
        }),
      };
    }).filter(function (sec) {
      return sec.items.length > 0;
    });
  }

  function categorizePresetSections(sections) {
    const safeSections = Array.isArray(sections) ? sections : [];
    const byKey = {};
    safeSections.forEach(function (sec) {
      if (sec && sec.key) byKey[sec.key] = sec;
    });

    const used = {};
    const out = [];
    PRESET_CATEGORIES.forEach(function (cat) {
      const catSecs = [];
      cat.groups.forEach(function (gKey) {
        if (byKey[gKey] && !used[gKey]) {
          used[gKey] = true;
          catSecs.push(byKey[gKey]);
        }
      });
      if (catSecs.length > 0) {
        out.push({ key: cat.key, title: cat.title, sections: catSecs });
      }
    });

    const extraSecs = safeSections.filter(function (sec) {
      return sec && sec.key && !used[sec.key];
    });
    if (extraSecs.length > 0) {
      out.push({ key: "other_groups", title: "其他分组", sections: extraSecs });
    }
    return out;
  }

  function normalizeOptionalDepth(val) {
    if (val === null || val === undefined || String(val).trim() === "") return null;
    const n = Number(val);
    return isFinite(n) && n >= 0 ? Math.round(n) : null;
  }

  function normalizePlacement(val) {
    const allowed = { 1: true, 2: true, 3: true, 5: true, 6: true };
    const seen = {};
    const out = [];
    if (Array.isArray(val)) {
      val.forEach(function (v) {
        const n = Number(v);
        if (allowed[n] && !seen[n]) {
          seen[n] = true;
          out.push(n);
        }
      });
    } else if (val && typeof val === "object") {
      REGEX_PLACEMENT_OPTIONS.forEach(function (opt) {
        if (val[opt.key]) {
          seen[opt.value] = true;
          out.push(opt.value);
        }
      });
    }
    return out.sort(function (a, b) { return a - b; });
  }

  function normalizeTrimStrings(val) {
    if (!Array.isArray(val)) return [];
    return val.map(function (s) { return String(s === null || s === undefined ? "" : s); }).filter(function (s) { return s.length > 0; });
  }

  function normalizeSubstituteRegex(val) {
    if (val === 1 || val === "1") return 1;
    if (val === 2 || val === "2") return 2;
    return 0;
  }

  function isTavernRegexShape(raw) {
    if (!raw || typeof raw !== "object") return false;
    return ("script_name" in raw) || ("source" in raw) || ("destination" in raw);
  }

  function normalizeRegexEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.id || "").trim();
    if (isTavernRegexShape(raw)) {
      const dest = raw.destination && typeof raw.destination === "object" ? raw.destination : {};
      return {
        id: id,
        presetId: "",
        name: String(raw.script_name || id).trim(),
        enabled: Boolean(raw.enabled),
        findRegex: String(raw.find_regex || ""),
        replaceString: String(raw.replace_string || ""),
        trimStrings: normalizeTrimStrings(raw.trim_strings),
        placement: normalizePlacement(raw.source),
        markdownOnly: Boolean(dest.display),
        promptOnly: Boolean(dest.prompt),
        runOnEdit: typeof raw.run_on_edit === "boolean" ? raw.run_on_edit : true,
        substituteRegex: 0,
        minDepth: normalizeOptionalDepth(raw.min_depth),
        maxDepth: normalizeOptionalDepth(raw.max_depth),
      };
    }
    return {
      id: id,
      presetId: id,
      name: String(raw.scriptName || id).trim(),
      enabled: !Boolean(raw.disabled),
      findRegex: String(raw.findRegex || ""),
      replaceString: String(raw.replaceString || ""),
      trimStrings: normalizeTrimStrings(raw.trimStrings),
      placement: normalizePlacement(raw.placement),
      markdownOnly: Boolean(raw.markdownOnly),
      promptOnly: Boolean(raw.promptOnly),
      runOnEdit: typeof raw.runOnEdit === "boolean" ? raw.runOnEdit : true,
      substituteRegex: normalizeSubstituteRegex(raw.substituteRegex),
      minDepth: normalizeOptionalDepth(raw.minDepth),
      maxDepth: normalizeOptionalDepth(raw.maxDepth),
    };
  }

  function mergePresetRegexes(tavernList, presetScripts) {
    const liveById = {};
    const liveByName = {};
    const order = [];
    const liveArr = Array.isArray(tavernList) ? tavernList : [];
    const presetArr = Array.isArray(presetScripts) ? presetScripts : [];

    liveArr.forEach(function (item) {
      const norm = normalizeRegexEntry(item);
      if (!norm) return;
      const entry = { norm: norm, raw: item };
      if (norm.id && !liveById[norm.id]) liveById[norm.id] = entry;
      if (norm.name && !liveByName[norm.name]) liveByName[norm.name] = entry;
      order.push(entry);
    });

    if (presetArr.length > 0) {
      const result = [];
      const used = [];
      presetArr.forEach(function (item) {
        const pNorm = normalizeRegexEntry(item);
        if (!pNorm) return;
        const found = (pNorm.id && liveById[pNorm.id]) || (pNorm.name && liveByName[pNorm.name]) || null;
        if (found) {
          const lRaw = found.raw;
          const lNorm = found.norm;
          const hasSource = Boolean(lRaw && "source" in lRaw);
          const hasDest = Boolean(lRaw && "destination" in lRaw);
          const merged = {
            id: lNorm.id || pNorm.id,
            presetId: pNorm.id || "",
            name: lNorm.name || pNorm.name,
            enabled: ("enabled" in lRaw) ? lNorm.enabled : pNorm.enabled,
            findRegex: ("find_regex" in lRaw) ? lNorm.findRegex : pNorm.findRegex,
            replaceString: ("replace_string" in lRaw) ? lNorm.replaceString : pNorm.replaceString,
            trimStrings: ("trim_strings" in lRaw) ? lNorm.trimStrings : pNorm.trimStrings,
            placement: hasSource ? lNorm.placement : pNorm.placement,
            markdownOnly: hasDest ? lNorm.markdownOnly : pNorm.markdownOnly,
            promptOnly: hasDest ? lNorm.promptOnly : pNorm.promptOnly,
            runOnEdit: ("run_on_edit" in lRaw) ? lNorm.runOnEdit : pNorm.runOnEdit,
            substituteRegex: pNorm.substituteRegex,
            minDepth: ("min_depth" in lRaw) ? lNorm.minDepth : pNorm.minDepth,
            maxDepth: ("max_depth" in lRaw) ? lNorm.maxDepth : pNorm.maxDepth,
          };
          if (used.indexOf(found) === -1) used.push(found);
          result.push(merged);
        } else {
          result.push(pNorm);
        }
      });
      order.forEach(function (entry) {
        if (used.indexOf(entry) === -1) result.push(entry.norm);
      });
      return result;
    }

    return order.map(function (entry) { return entry.norm; });
  }

  function classifyRegexSections(regexList) {
    const safeList = Array.isArray(regexList) ? regexList : [];
    const beautifyItems = [];
    const hideItems = [];
    const cleanerItems = [];
    const otherItems = [];

    safeList.forEach(function (rx) {
      const name = String(rx.name || "").trim();
      const id = String(rx.id || "").trim();
      if (name.indexOf(REGEX_BEAUTIFY_PREFIX) === 0) {
        beautifyItems.push(rx);
      } else if (name.indexOf(REGEX_HIDE_PREFIX) === 0) {
        hideItems.push(rx);
      } else if (name.indexOf(REGEX_CLEANER_PREFIX) === 0 || id === BANNED_REGEX_ID) {
        cleanerItems.push(rx);
      } else {
        otherItems.push(rx);
      }
    });

    const groups = [];
    if (beautifyItems.length > 0) {
      groups.push({ key: "beautify", title: "美化", helpKey: "regex_beautify", items: beautifyItems });
    }
    if (hideItems.length > 0) {
      groups.push({ key: "hide", title: "显示隐藏", helpKey: "regex_hide", items: hideItems });
    }
    if (cleanerItems.length > 0) {
      groups.push({ key: "cleaner", title: "历史清洗", helpKey: "regex_cleaner", items: cleanerItems });
    }
    if (otherItems.length > 0) {
      groups.push({ key: "other", title: "其他", helpKey: "regex_other", items: otherItems });
    }
    return groups;
  }

  function resolveRegexTarget(target) {
    if (target && typeof target === "object") {
      const ids = [];
      [target.id, target.presetId].forEach(function (v) {
        const s = String(v || "").trim();
        if (s && ids.indexOf(s) === -1) ids.push(s);
      });
      return { ids: ids, name: String(target.name || "").trim() };
    }
    const sid = String(target || "").trim();
    return { ids: sid ? [sid] : [], name: "" };
  }

  function findRegexTargetIndices(list, target) {
    const spec = resolveRegexTarget(target);
    const arr = Array.isArray(list) ? list : [];
    const byId = [];
    const byName = [];
    arr.forEach(function (item, idx) {
      if (!item) return;
      const itemId = String(item.id || "").trim();
      const itemName = String((isTavernRegexShape(item) ? item.script_name : item.scriptName) || "").trim();
      if (itemId && spec.ids.indexOf(itemId) !== -1) {
        byId.push(idx);
      } else if (spec.name && itemName === spec.name) {
        byName.push(idx);
      }
    });
    return byId.length > 0 ? byId : byName;
  }

  function applyRegexToggleToTavernList(list, target, nextEnabled) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    const hitIndices = findRegexTargetIndices(list, target);
    if (!hitIndices.length) return list.slice();
    return list.map(function (item, idx) {
      if (hitIndices.indexOf(idx) !== -1) {
        return Object.assign({}, item, { enabled: Boolean(nextEnabled) });
      }
      return item;
    });
  }

  function applyRegexToggleToPreset(preset, target, nextEnabled) {
    if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
    const scripts = preset.extensions.regex_scripts;
    const hitIndices = findRegexTargetIndices(scripts, target);
    if (!hitIndices.length) return false;
    hitIndices.forEach(function (idx) {
      scripts[idx].disabled = !Boolean(nextEnabled);
    });
    return true;
  }

  function hasUnescapedSlash(body) {
    let escaped = false;
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (ch === "\\") {
        escaped = !escaped;
      } else {
        if (!escaped && ch === "/") return true;
        escaped = false;
      }
    }
    return false;
  }

  function parseRegexLiteral(text) {
    const raw = String(text === null || text === undefined ? "" : text).trim();
    if (!raw) {
      return { valid: false, error: "正则表达式不能为空" };
    }
    if (raw.charAt(0) === "/") {
      const m = raw.match(/^\/([\s\S]*)\/([a-zA-Z]*)$/);
      if (!m) {
        return { valid: false, error: "正则字面量格式需为 /pattern/flags（请检查结尾斜杠与标志）" };
      }
      if (!m[1]) {
        return { valid: false, error: "正则表达式匹配主体不能为空" };
      }
      if (hasUnescapedSlash(m[1])) {
        return { valid: false, error: "正则主体中包含未转义的 '/'" };
      }
      try {
        new RegExp(m[1], m[2]);
      } catch (err) {
        return { valid: false, error: "正则表达式语法错误：" + (err && err.message ? err.message : String(err)) };
      }
      return { valid: true, normalized: raw, pattern: m[1], flags: m[2] };
    }
    try {
      new RegExp(raw);
    } catch (err) {
      return { valid: false, error: "正则表达式语法错误：" + (err && err.message ? err.message : String(err)) };
    }
    return { valid: true, normalized: raw, pattern: raw, flags: "" };
  }

  function generateRegexUuid() {
    try {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
      }
    } catch (e) {}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = Math.floor(Math.random() * 16);
      const v = c === "x" ? r : ((r & 0x3) | 0x8);
      return v.toString(16);
    });
  }

  function parseOptionalDepthField(raw, labelText) {
    const s = raw === null || raw === undefined ? "" : String(raw).trim();
    if (!s) return { ok: true, value: null };
    const n = Number(s);
    if (!isFinite(n) || n < 0 || Math.floor(n) !== n) {
      return { ok: false, error: labelText + "须为不小于 0 的整数（留空表示不限）" };
    }
    return { ok: true, value: n };
  }

  function validateAndBuildRegexPayload(draft, existingRx) {
    const d = draft && typeof draft === "object" ? draft : {};
    const name = String(d.name || "").trim();
    if (!name) return { ok: false, error: "规则名称不能为空" };

    const parsedRe = parseRegexLiteral(d.findRegex);
    if (!parsedRe.valid) return { ok: false, error: parsedRe.error };

    const placement = normalizePlacement(d.placement);
    if (!placement.length) return { ok: false, error: "请至少选择一项适用来源" };

    const markdownOnly = Boolean(d.markdownOnly);
    const promptOnly = Boolean(d.promptOnly);
    const minRes = parseOptionalDepthField(d.minDepth, "起始深度 (minDepth)");
    if (!minRes.ok) return minRes;
    const maxRes = parseOptionalDepthField(d.maxDepth, "截止深度 (maxDepth)");
    if (!maxRes.ok) return maxRes;
    if (minRes.value !== null && maxRes.value !== null && maxRes.value < minRes.value) {
      return { ok: false, error: "截止深度 (maxDepth) 不能小于起始深度 (minDepth)" };
    }

    const trimStrings = Array.isArray(d.trimStrings)
      ? normalizeTrimStrings(d.trimStrings)
      : normalizeTrimStrings(String(d.trimStringsText || "").split(/\r?\n/));

    const id = String((existingRx && existingRx.id) || d.id || "").trim() || generateRegexUuid();
    const presetId = String((existingRx && existingRx.presetId) || d.presetId || id).trim() || id;

    return {
      ok: true,
      data: {
        id: id,
        presetId: presetId,
        name: name,
        enabled: typeof d.enabled === "boolean" ? d.enabled : true,
        findRegex: parsedRe.normalized,
        replaceString: String(d.replaceString === null || d.replaceString === undefined ? "" : d.replaceString),
        trimStrings: trimStrings,
        placement: placement,
        markdownOnly: markdownOnly,
        promptOnly: promptOnly,
        runOnEdit: typeof d.runOnEdit === "boolean" ? d.runOnEdit : true,
        substituteRegex: normalizeSubstituteRegex(d.substituteRegex),
        minDepth: minRes.value,
        maxDepth: maxRes.value,
      },
    };
  }

  function toPresetRegexRecord(data, existingRaw) {
    const id = String((existingRaw && existingRaw.id) || data.presetId || data.id || "").trim() || generateRegexUuid();
    return {
      id: id,
      scriptName: data.name,
      disabled: !Boolean(data.enabled),
      placement: normalizePlacement(data.placement),
      findRegex: data.findRegex,
      replaceString: data.replaceString,
      trimStrings: normalizeTrimStrings(data.trimStrings),
      runOnEdit: Boolean(data.runOnEdit),
      markdownOnly: Boolean(data.markdownOnly),
      promptOnly: Boolean(data.promptOnly),
      substituteRegex: normalizeSubstituteRegex(data.substituteRegex),
      minDepth: normalizeOptionalDepth(data.minDepth),
      maxDepth: normalizeOptionalDepth(data.maxDepth),
    };
  }

  function toTavernRegexRecord(data, existingRaw) {
    const base = existingRaw && typeof existingRaw === "object" ? Object.assign({}, existingRaw) : {};
    const p = normalizePlacement(data.placement);
    base.id = String((existingRaw && existingRaw.id) || data.id || "").trim() || generateRegexUuid();
    base.script_name = data.name;
    base.enabled = Boolean(data.enabled);
    base.find_regex = data.findRegex;
    base.replace_string = data.replaceString;
    base.trim_strings = normalizeTrimStrings(data.trimStrings);
    base.source = {
      user_input: p.indexOf(1) !== -1,
      ai_output: p.indexOf(2) !== -1,
      slash_command: p.indexOf(3) !== -1,
      world_info: p.indexOf(5) !== -1,
      reasoning: p.indexOf(6) !== -1,
    };
    base.destination = {
      display: Boolean(data.markdownOnly),
      prompt: Boolean(data.promptOnly),
    };
    base.run_on_edit = Boolean(data.runOnEdit);
    base.min_depth = normalizeOptionalDepth(data.minDepth);
    base.max_depth = normalizeOptionalDepth(data.maxDepth);
    return base;
  }

  function upsertRegexInTavernList(list, data, matchTarget) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    const target = matchTarget || { id: data.id, presetId: data.presetId, name: data.name };
    const hitIndices = findRegexTargetIndices(list, target);
    if (!hitIndices.length) {
      return list.concat([toTavernRegexRecord(data, null)]);
    }
    const primary = hitIndices[0];
    const out = [];
    list.forEach(function (item, idx) {
      if (idx === primary) {
        out.push(toTavernRegexRecord(data, item));
      } else if (hitIndices.indexOf(idx) === -1) {
        out.push(item);
      }
    });
    return out;
  }

  function upsertRegexInPreset(preset, data, matchTarget) {
    if (!preset || typeof preset !== "object") throw new Error("预设对象无效");
    if (!preset.extensions) preset.extensions = {};
    if (!Array.isArray(preset.extensions.regex_scripts)) preset.extensions.regex_scripts = [];
    const scripts = preset.extensions.regex_scripts;
    const target = matchTarget || { id: data.presetId || data.id, presetId: data.presetId, name: data.name };
    const hitIndices = findRegexTargetIndices(scripts, target);
    if (!hitIndices.length) {
      scripts.push(toPresetRegexRecord(data, null));
      return true;
    }
    const primary = hitIndices[0];
    const updated = toPresetRegexRecord(data, scripts[primary]);
    for (let i = scripts.length - 1; i >= 0; i--) {
      if (i === primary) {
        scripts[i] = updated;
      } else if (hitIndices.indexOf(i) !== -1) {
        scripts.splice(i, 1);
      }
    }
    return true;
  }

  function deleteRegexFromTavernList(list, target) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    const hitIndices = findRegexTargetIndices(list, target);
    if (!hitIndices.length) return list.slice();
    return list.filter(function (_item, idx) { return hitIndices.indexOf(idx) === -1; });
  }

  function deleteRegexFromPreset(preset, target) {
    if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) {
      throw new Error("预设缺少 extensions.regex_scripts 结构");
    }
    const scripts = preset.extensions.regex_scripts;
    const hitIndices = findRegexTargetIndices(scripts, target);
    if (!hitIndices.length) return false;
    for (let i = hitIndices.length - 1; i >= 0; i--) {
      scripts.splice(hitIndices[i], 1);
    }
    return true;
  }

  function toggleCollapsedSection(collapsedMap, sectionKey) {
    const next = Object.assign({}, collapsedMap && typeof collapsedMap === "object" ? collapsedMap : {});
    if (!sectionKey) return next;
    next[sectionKey] = !Boolean(next[sectionKey]);
    return next;
  }

  function escapeRegexLiteral(text) {
    return String(text || "").replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  }

  function normalizeBannedWords(words) {
    if (!Array.isArray(words)) return [];
    const seen = {};
    const out = [];
    for (let i = 0; i < words.length; i++) {
      const w = String(words[i] || "").trim().slice(0, MAX_BANNED_WORD_LEN);
      if (!w || seen[w]) continue;
      seen[w] = true;
      out.push(w);
      if (out.length >= MAX_BANNED_WORDS) break;
    }
    return out;
  }

  // <SYNC:BANNED_EXEMPTION_GUARD>
  const BANNED_EXEMPTION_GUARD = "(?<!“[^”\\r\\n]*|「[^」\\r\\n]*|『[^』\\r\\n]*|<[a-zA-Z\\/!?][^<>\\r\\n]*|(?:^|\\n)(?:[^`\\r\\n]|(?<!`)``(?!`)(?:[^`\\r\\n]|(?<!`)`(?!`))*?(?<!`)``(?!`)|(?<!`)`(?!`)[^`\\r\\n]*(?<!`)`(?!`))*(?:(?<!`)``(?!`)(?:[^`\\r\\n]|(?<!`)`(?!`))*|(?<!`)`(?!`)[^`\\r\\n]*)|^(?:[^`~<]|`(?!``)|~(?!~~)|(?<!(?:^|\\n)[ \\t]*)```|(?<!(?:^|\\n)[ \\t]*)~~~|<!--(?:[^-]|-(?!->))*-->|(?<=^|\\n|<\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking|style|details|aside|scene|notes|summary|recap|options)>)[ \\t]*<draft(?=[\\s>])[^<>]*>(?:[^<]|(?!(?:(?<=^|\\n)[ \\t]*|(?<=(?:^|\\n|<\\/[a-zA-Z]+>)[ \\t]*<draft\\b[^<>\\r\\n]*>(?:[^\\r\\n<]|<(?!draft\\b))*))(?<!`)<\\/draft\\b[ \\t]*>[ \\t]*(?=\\r?\\n|$|<))<)*<\\/draft\\b[^<>]*>|(?<!`[^`\\r\\n]*)<(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\\s>])[^<>]*>(?:[^<]|(?!(?<!`)<\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b)<)*<\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b[^<>]*>|(?<=^|\\n)[ \\t]*```[^\\r\\n]*\\r?\\n(?:[^`]|`(?!``)|(?<!(?:^|\\n)[ \\t]*)```)*(?<=^|\\n)[ \\t]*```[ \\t]*(?=\\r?\\n|$)|(?<=^|\\n)[ \\t]*~~~[^\\r\\n]*\\r?\\n(?:[^~]|~(?!~~)|(?<!(?:^|\\n)[ \\t]*)~~~)*(?<=^|\\n)[ \\t]*~~~[ \\t]*(?=\\r?\\n|$)|<)*(?:(?<=^|\\n)[ \\t]*```[^\\r\\n]*(?:\\r?\\n(?:[^`<]|`(?!``)|(?<!(?:^|\\n)[ \\t]*)```|(?!<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*)?|(?<=^|\\n)[ \\t]*~~~[^\\r\\n]*(?:\\r?\\n(?:[^~<]|~(?!~~)|(?<!(?:^|\\n)[ \\t]*)~~~|(?!<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*)?)|(?<!(?<!`[^`\\r\\n]*)<(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\\s>])[^<>]*>(?:[^<]|(?!(?<!`)<\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b[^<>]*>|<\\/(?:details|aside)>\\s*<style\\b)<)*)(?<=^|\\n|<\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking|style|details|aside|scene|notes|summary|recap|options)>)[ \\t]*<draft(?=[\\s>])[^<>]*>(?:[^<]|(?!(?:(?<=^|\\n)[ \\t]*|(?<=(?:^|\\n|<\\/[a-zA-Z]+>)[ \\t]*<draft\\b[^<>\\r\\n]*>(?:[^\\r\\n<]|<(?!draft\\b))*))(?<!`)<\\/draft\\b[ \\t]*>[ \\t]*(?=\\r?\\n|$|<))<)*|(?<!(?<=^|\\n|<\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking|style|details|aside|scene|notes|summary|recap|options)>)[ \\t]*<draft(?=[\\s>])[^<>]*>(?:[^<]|(?!(?:(?<=^|\\n)[ \\t]*|(?<=(?:^|\\n|<\\/[a-zA-Z]+>)[ \\t]*<draft\\b[^<>\\r\\n]*>(?:[^\\r\\n<]|<(?!draft\\b))*))(?<!`)<\\/draft\\b[ \\t]*>[ \\t]*(?=\\r?\\n|$|<))<)*)(?<!`[^`\\r\\n]*)<(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\\s>])[^<>]*>(?:[^<]|(?!(?<!`)<\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b[^<>]*>|<\\/(?:details|aside)>\\s*<style\\b)<)*|<!--(?:[^-<]|-(?!->)|(?!<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*|<(?:UpdateVariable|VariableEdit|Variables)\\b(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!<\\/(?:UpdateVariable|VariableEdit|Variables)\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*|<(?:details|aside)\\b(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!<\\/(?:details|aside)\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*|<(?:div|table)\\b(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!<\\/(?:div|table)\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*|<(?:style|script|textarea|pre|code)\\b(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!<\\/(?:style|script|textarea|pre|code)\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*|(?<=(?:^|\\n)[ \\t]*)<(?!(?:em|strong|i|b|u|s|del|ins|sub|sup|mark|small|ruby|rt|rp|span|a|font|p|blockquote|br|hr|q|cite|ToBeContinue|draft|scene|notes|summary|recap|options|think(?:ing)?|thought|reasoning|scratchpad|antThinking|(?:UpdateVariable|VariableEdit|Variables)|(?:details|aside)|(?:div|table)|style|script|textarea|pre|code)\\b)[a-zA-Z_][\\w:-]*(?=[\\s>])(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!<\\/(?!(?:em|strong|i|b|u|s|del|ins|sub|sup|mark|small|ruby|rt|rp|span|a|font|p|blockquote|br|hr|q|cite|(?:UpdateVariable|VariableEdit|Variables)|(?:details|aside)|(?:div|table)|style|script|textarea|pre|code)\\b)[a-zA-Z_][\\w:-]*\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b|<\\/(?:details|aside)>\\s*<style\\b)<)*|(?<=^|\\n|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking|style|details|aside|scene|notes|summary|recap|options)>)[ \\t]*(?:<scene(?=[ \\t>])[^<>]*>(?:[^<]|(?!<\\/scene\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b)<)*|<notes(?=[ \\t>])[^<>]*>(?:[^<]|(?!<\\/notes\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b)<)*|<summary(?=[ \\t>])[^<>]*>(?:[^<]|(?!<\\/summary\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b)<)*|<recap(?=[ \\t>])[^<>]*>(?:[^<]|(?!<\\/recap\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b)<)*|<options(?=[ \\t>])[^<>]*>(?:[^<]|(?!<\\/options\\b[^<>]*>|<\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\b)<)*))";
  // </SYNC:BANNED_EXEMPTION_GUARD>

  function compileBannedRegex(words) {
    const clean = normalizeBannedWords(words);
    if (clean.length === 0) {
      return "/^(?!)/";
    }
    const sorted = clean.slice().sort(function (a, b) {
      return (b.length - a.length) || (a < b ? -1 : (a > b ? 1 : 0));
    });
    const alts = sorted.map(function (w) {
      const esc = escapeRegexLiteral(w);
      if (/^[A-Za-z0-9_ ]+$/.test(w) && w.trim()) {
        return "(?<![A-Za-z0-9_])" + esc + "(?![A-Za-z0-9_])";
      }
      const suffixGuard = (w.endsWith("的") || w.endsWith("地")) ? "" : "(?![的里中])";
      if (/^(?:从|在)?某种/.test(w)) {
        return "(?:(?<=(?:^|[，,。！？；：\\n])[ \\t]*)" + esc + suffixGuard + "[，,、]?[ \\t]*|" + esc + suffixGuard + ")";
      }
      return esc + suffixGuard;
    });
    return "/(?:" + alts.join("|") + ")" + BANNED_EXEMPTION_GUARD + "/gi";
  }

  function readPresetBannedWords(preset) {
    const ext = preset && preset.extensions;
    const thVars = ext && ext.tavern_helper && ext.tavern_helper.variables;
    if (thVars && Array.isArray(thVars.yd_banned_words)) {
      return normalizeBannedWords(thVars.yd_banned_words);
    }
    return DEFAULT_BANNED_WORDS.slice();
  }

  function hasBannedRegexEntry(list) {
    if (!Array.isArray(list)) return false;
    return list.some(function (item) {
      if (!item) return false;
      const itemId = String(item.id || "").trim();
      const itemName = String((isTavernRegexShape(item) ? item.script_name : item.scriptName) || "").trim();
      return itemId === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME;
    });
  }

  function buildDefaultBannedRegexData(words) {
    const clean = normalizeBannedWords(words);
    return {
      id: BANNED_REGEX_ID,
      presetId: BANNED_REGEX_ID,
      name: BANNED_REGEX_NAME,
      enabled: true,
      findRegex: compileBannedRegex(clean),
      replaceString: "",
      trimStrings: [],
      placement: [2],
      markdownOnly: false,
      promptOnly: true,
      runOnEdit: true,
      substituteRegex: 0,
      minDepth: null,
      maxDepth: null,
    };
  }

  function restoreBannedRegexInTavernList(list, words) {
    const data = buildDefaultBannedRegexData(words);
    return upsertRegexInTavernList(list, data, {
      id: BANNED_REGEX_ID,
      presetId: BANNED_REGEX_ID,
      name: BANNED_REGEX_NAME,
    });
  }

  function restoreBannedRegexInPreset(preset, words) {
    const data = buildDefaultBannedRegexData(words);
    return upsertRegexInPreset(preset, data, {
      id: BANNED_REGEX_ID,
      presetId: BANNED_REGEX_ID,
      name: BANNED_REGEX_NAME,
    });
  }

  function applyBannedRegexToTavernList(list, nextFindRegex) {
    if (!Array.isArray(list)) {
      throw new Error("酒馆正则列表格式异常，无法更新禁词清洗规则");
    }
    let found = false;
    const mapped = list.map(function (item) {
      if (!item) return item;
      const itemId = String(item.id || "");
      const itemName = String(item.script_name || "");
      if (itemId === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME) {
        found = true;
        return Object.assign({}, item, {
          find_regex: nextFindRegex,
          replace_string: "",
        });
      }
      return item;
    });
    if (!found) {
      throw new Error("未找到「" + BANNED_REGEX_NAME + "」正则规则，词表变更未写入正则");
    }
    return mapped;
  }

  function applyBannedRegexToPreset(preset, nextFindRegex) {
    if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) {
      throw new Error("预设缺少 extensions.regex_scripts 结构");
    }
    let found = false;
    preset.extensions.regex_scripts.forEach(function (item) {
      if (!item) return;
      const itemName = String(item.scriptName || "");
      if (String(item.id || "") === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME) {
        item.findRegex = nextFindRegex;
        item.replaceString = "";
        found = true;
      }
    });
    if (!found) {
      throw new Error("预设中未找到「" + BANNED_REGEX_NAME + "」正则规则，词表变更未写入正则");
    }
    return true;
  }

  function writePresetBannedWords(preset, words) {
    if (!preset || typeof preset !== "object") {
      throw new Error("预设对象无效");
    }
    const clean = normalizeBannedWords(words);
    applyBannedRegexToPreset(preset, compileBannedRegex(clean));
    if (!preset.extensions.tavern_helper) preset.extensions.tavern_helper = { scripts: [], variables: {} };
    if (!preset.extensions.tavern_helper.variables) preset.extensions.tavern_helper.variables = {};
    preset.extensions.tavern_helper.variables.yd_banned_words = clean;
    return clean;
  }

  function addBannedWord(words, rawInput) {
    const current = normalizeBannedWords(words);
    const val = String(rawInput || "").trim();
    if (!val) return { words: current, added: false, reason: "empty" };
    if (val.length > MAX_BANNED_WORD_LEN) return { words: current, added: false, reason: "too_long" };
    if (current.indexOf(val) !== -1) return { words: current, added: false, reason: "duplicate" };
    if (current.length >= MAX_BANNED_WORDS) return { words: current, added: false, reason: "limit" };
    return { words: current.concat([val]), added: true, reason: "ok" };
  }

  function removeBannedWord(words, targetWord) {
    const cleanTarget = String(targetWord || "").trim();
    return normalizeBannedWords(words).filter(function (w) {
      return w !== cleanTarget;
    });
  }

  function parseDepthInt(rawDepth, label) {
    const str = String(rawDepth === null || rawDepth === undefined ? "" : rawDepth).trim();
    if (!str) throw new Error((label || "深度") + "不能为空");
    const n = Number(str);
    if (!isFinite(n) || Math.floor(n) !== n || n < 0 || n > 999) {
      throw new Error((label || "深度") + "须为 0~999 的整数");
    }
    return n;
  }

  function resolveSummaryDepthConfig(regexList) {
    const safeList = Array.isArray(regexList) ? regexList : [];
    let nearRx = null;
    let farRx = null;
    let sceneRx = null;
    safeList.forEach(function (rx) {
      if (!rx) return;
      const n = normalizeRegexEntry(rx);
      if (n.id === NEAR_SUMMARY_REGEX_ID || n.presetId === NEAR_SUMMARY_REGEX_ID || n.name === NEAR_SUMMARY_REGEX_NAME) {
        nearRx = n;
      } else if (n.id === FAR_PROSE_REGEX_ID || n.presetId === FAR_PROSE_REGEX_ID || n.name === FAR_PROSE_REGEX_NAME) {
        farRx = n;
      } else if (n.id === SCENE_CLEANER_REGEX_ID || n.presetId === SCENE_CLEANER_REGEX_ID || n.name === SCENE_CLEANER_REGEX_NAME) {
        sceneRx = n;
      }
    });
    let summaryDepth = DEFAULT_SUMMARY_SPLIT_DEPTH;
    if (farRx && typeof farRx.minDepth === "number" && isFinite(farRx.minDepth)) {
      summaryDepth = Math.max(0, Math.floor(farRx.minDepth));
    } else if (nearRx && typeof nearRx.maxDepth === "number" && isFinite(nearRx.maxDepth)) {
      summaryDepth = Math.max(1, Math.floor(nearRx.maxDepth) + 1);
    }
    let sceneDepth = DEFAULT_SCENE_KEEP_DEPTH;
    if (sceneRx && typeof sceneRx.minDepth === "number" && isFinite(sceneRx.minDepth)) {
      sceneDepth = Math.max(0, Math.floor(sceneRx.minDepth));
    }
    return {
      summaryDepth: summaryDepth,
      sceneDepth: sceneDepth,
      nearPresent: Boolean(nearRx),
      farPresent: Boolean(farRx),
      scenePresent: Boolean(sceneRx),
      tieringEnabled: Boolean((farRx && farRx.enabled) || (nearRx && nearRx.enabled)),
    };
  }

  function applySummaryDepthToTavernList(list, rawDepth) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    const depth = parseDepthInt(rawDepth, "摘要分层");
    const nearTarget = { id: NEAR_SUMMARY_REGEX_ID, presetId: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
    const farTarget = { id: FAR_PROSE_REGEX_ID, presetId: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };
    const nearIdx = findRegexTargetIndices(list, nearTarget);
    const farIdx = findRegexTargetIndices(list, farTarget);
    const farWasEnabled = farIdx.some(function (i) { return Boolean(list[i] && list[i].enabled); });
    return list.map(function (item, idx) {
      if (!item) return item;
      if (nearIdx.indexOf(idx) !== -1) {
        const nextEnabled = depth === 0 ? false : (farWasEnabled ? true : Boolean(item.enabled));
        return Object.assign({}, item, {
          enabled: nextEnabled,
          min_depth: 0,
          max_depth: depth === 0 ? 0 : (depth - 1),
        });
      }
      if (farIdx.indexOf(idx) !== -1) {
        return Object.assign({}, item, {
          min_depth: depth,
          max_depth: null,
        });
      }
      return item;
    });
  }

  function applySummaryDepthToPreset(preset, rawDepth) {
    if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
    const depth = parseDepthInt(rawDepth, "摘要分层");
    const scripts = preset.extensions.regex_scripts;
    const nearTarget = { id: NEAR_SUMMARY_REGEX_ID, presetId: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
    const farTarget = { id: FAR_PROSE_REGEX_ID, presetId: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };
    const nearIdx = findRegexTargetIndices(scripts, nearTarget);
    const farIdx = findRegexTargetIndices(scripts, farTarget);
    const farWasEnabled = farIdx.some(function (i) { return Boolean(scripts[i] && !scripts[i].disabled); });
    let touched = false;
    nearIdx.forEach(function (idx) {
      const nextDisabled = depth === 0 ? true : (farWasEnabled ? false : Boolean(scripts[idx].disabled));
      scripts[idx].disabled = nextDisabled;
      scripts[idx].minDepth = 0;
      scripts[idx].maxDepth = depth === 0 ? 0 : (depth - 1);
      touched = true;
    });
    farIdx.forEach(function (idx) {
      scripts[idx].minDepth = depth;
      scripts[idx].maxDepth = null;
      touched = true;
    });
    return touched;
  }

  function applySceneDepthToTavernList(list, rawDepth) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    const depth = parseDepthInt(rawDepth, "状态栏保留");
    const sceneTarget = { id: SCENE_CLEANER_REGEX_ID, presetId: SCENE_CLEANER_REGEX_ID, name: SCENE_CLEANER_REGEX_NAME };
    const hitIndices = findRegexTargetIndices(list, sceneTarget);
    if (!hitIndices.length) return list.slice();
    return list.map(function (item, idx) {
      if (hitIndices.indexOf(idx) !== -1) {
        return Object.assign({}, item, { min_depth: depth, max_depth: null });
      }
      return item;
    });
  }

  function applySceneDepthToPreset(preset, rawDepth) {
    if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
    const depth = parseDepthInt(rawDepth, "状态栏保留");
    const scripts = preset.extensions.regex_scripts;
    const sceneTarget = { id: SCENE_CLEANER_REGEX_ID, presetId: SCENE_CLEANER_REGEX_ID, name: SCENE_CLEANER_REGEX_NAME };
    const hitIndices = findRegexTargetIndices(scripts, sceneTarget);
    if (!hitIndices.length) return false;
    hitIndices.forEach(function (idx) {
      scripts[idx].minDepth = depth;
      scripts[idx].maxDepth = null;
    });
    return true;
  }

  function maskProtectedRegions(rawText) {
    const src = String(rawText || "");
    const chars = src.split("");
    function maskSpan(start, end) {
      for (let i = start; i < end; i++) {
        if (chars[i] !== "\r" && chars[i] !== "\n") chars[i] = " ";
      }
    }
    const skipPatterns = [
      /(?:^|\n)[ \t]*```[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*```[ \t]*(?=\r?\n|$)|$)/g,
      /(?:^|\n)[ \t]*~~~[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*~~~[ \t]*(?=\r?\n|$)|$)/g,
      /<!--[\s\S]*?(?:-->|$)/g,
      /<draft(?=[\s>])[^>]*>[\s\S]*?(?:<\/draft\b[^>]*>|$)/gi,
      /<(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\s>])[^>]*>[\s\S]*?(?:<\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\b[^>]*>|$)/gi,
    ];
    skipPatterns.forEach(function (re) {
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(src)) !== null) {
        if (m[0].length === 0) { re.lastIndex += 1; continue; }
        maskSpan(m.index, m.index + m[0].length);
      }
    });
    return chars.join("");
  }

  function parseNoteItemLine(rawLine) {
    const line = String(rawLine || "").trim();
    if (!line) return null;
    const m = line.match(/^[-*•·]?\s*\[([^\]]*)\]\s*(.*)$/);
    if (m) {
      const tagRaw = String(m[1] || "").trim();
      const bodyText = String(m[2] || "").trim();
      const archMatch = tagRaw.match(/^已归档(?:\s*[|｜]\s*(.*))?$/);
      if (archMatch) {
        return {
          archived: true,
          category: String(archMatch[1] || "").trim() || "备忘",
          text: bodyText,
        };
      }
      return {
        archived: false,
        category: tagRaw || "备忘",
        text: bodyText,
      };
    }
    const plain = line.replace(/^[-*•·]\s*/, "").trim();
    if (!plain) return null;
    return { archived: false, category: "备忘", text: plain };
  }

  function serializeNoteItemLine(item) {
    const it = item && typeof item === "object" ? item : {};
    const cat = String(it.category || "").trim() || "备忘";
    const text = String(it.text || "").trim();
    if (!text) return "";
    if (it.archived) {
      return "- [已归档|" + cat + "] " + text;
    }
    return "- [" + cat + "] " + text;
  }

  function parseNotesItems(bodyText) {
    const lines = String(bodyText || "").split(/\r?\n/);
    const out = [];
    lines.forEach(function (ln) {
      const parsed = parseNoteItemLine(ln);
      if (parsed && parsed.text) out.push(parsed);
    });
    return out;
  }

  function serializeNotesItems(items) {
    const list = Array.isArray(items) ? items : [];
    return list.map(serializeNoteItemLine).filter(Boolean).join("\n");
  }

  function parseMessageMemoryBlocks(rawText) {
    const src = String(rawText || "");
    const masked = maskProtectedRegions(src);
    const re = /<(notes|summary|recap)(?![^>]*\bclass=["']?yd-)(?=[\s>])[^>]*>([\s\S]*?)<\/\1\b[^>]*>/gi;
    const counters = { notes: 0, summary: 0, recap: 0 };
    const blocks = [];
    let m;
    while ((m = re.exec(masked)) !== null) {
      const kind = String(m[1] || "").toLowerCase();
      const closeBracket = m[0].indexOf(">");
      const lastOpen = m[0].lastIndexOf("<");
      if (closeBracket === -1 || lastOpen <= closeBracket) continue;
      const start = m.index;
      const end = m.index + m[0].length;
      const innerStart = start + closeBracket + 1;
      const innerEnd = start + lastOpen;
      const inner = src.slice(innerStart, innerEnd).trim();
      const blockIndex = counters[kind] || 0;
      counters[kind] = blockIndex + 1;
      blocks.push({
        kind: kind,
        blockIndex: blockIndex,
        start: start,
        end: end,
        innerStart: innerStart,
        innerEnd: innerEnd,
        inner: inner,
        items: kind === "notes" ? parseNotesItems(inner) : null,
      });
    }
    return blocks;
  }

  function buildMemoryTimeline(messages, summaryDepth) {
    const list = Array.isArray(messages) ? messages : [];
    const total = list.length;
    const split = (typeof summaryDepth === "number" && isFinite(summaryDepth))
      ? Math.max(0, Math.floor(summaryDepth))
      : DEFAULT_SUMMARY_SPLIT_DEPTH;
    const floors = [];
    for (let i = total - 1; i >= 0; i--) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      const rawContent = msg.message !== undefined ? msg.message : (msg.mes !== undefined ? msg.mes : "");
      const blocks = parseMessageMemoryBlocks(rawContent);
      if (!blocks.length) continue;
      const floorId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
      const depth = total - 1 - i;
      floors.push({
        messageId: floorId,
        floorNumber: floorId,
        depth: depth,
        isFarLayer: split > 0 ? depth >= split : false,
        isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
        senderName: String(msg.name || (msg.is_user ? "User" : "AI") || "AI"),
        rawMessage: String(rawContent || ""),
        blocks: blocks,
      });
    }
    return floors;
  }

  function collapseRemovedBlockGap(rawText, start, end) {
    const src = String(rawText || "");
    const before = src.slice(0, start).replace(/[ \t]+$/, "");
    const after = src.slice(end).replace(/^[ \t]+/, "");
    const leftTrimmed = before.replace(/(?:\r?\n[ \t]*)+$/, "");
    const rightTrimmed = after.replace(/^(?:[ \t]*\r?\n)+/, "");
    if (!leftTrimmed) return rightTrimmed;
    if (!rightTrimmed) return leftTrimmed;
    return leftTrimmed + "\n\n" + rightTrimmed;
  }

  function deleteMemoryBlockInText(rawText, kind, blockIndex) {
    const src = String(rawText || "");
    const targetKind = String(kind || "").toLowerCase();
    const targetIdx = typeof blockIndex === "number" ? blockIndex : 0;
    const blocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === targetKind; });
    const blk = blocks[targetIdx];
    if (!blk) return src;
    return collapseRemovedBlockGap(src, blk.start, blk.end);
  }

  function toggleNoteItemArchivedInText(rawText, blockIndex, itemIndex) {
    const src = String(rawText || "");
    const noteBlocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === "notes"; });
    const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
    if (!blk || !Array.isArray(blk.items) || !blk.items[itemIndex]) return src;
    const nextItems = blk.items.map(function (it, idx) {
      if (idx === itemIndex) return Object.assign({}, it, { archived: !it.archived });
      return it;
    });
    const nextInner = serializeNotesItems(nextItems);
    return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
  }

  function updateNoteItemInText(rawText, blockIndex, itemIndex, nextItem) {
    const src = String(rawText || "");
    const noteBlocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === "notes"; });
    const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
    if (!blk || !Array.isArray(blk.items)) return src;
    const normalized = parseNoteItemLine(serializeNoteItemLine(nextItem));
    if (!normalized) return deleteNoteItemInText(src, blockIndex, itemIndex);
    const nextItems = blk.items.slice();
    if (itemIndex >= 0 && itemIndex < nextItems.length) {
      nextItems[itemIndex] = normalized;
    } else {
      nextItems.push(normalized);
    }
    const nextInner = serializeNotesItems(nextItems);
    return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
  }

  function deleteNoteItemInText(rawText, blockIndex, itemIndex) {
    const src = String(rawText || "");
    const noteBlocks = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === "notes"; });
    const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
    if (!blk || !Array.isArray(blk.items) || !blk.items[itemIndex]) return src;
    const nextItems = blk.items.filter(function (_it, idx) { return idx !== itemIndex; });
    if (!nextItems.length) {
      return collapseRemovedBlockGap(src, blk.start, blk.end);
    }
    const nextInner = serializeNotesItems(nextItems);
    return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
  }

  function findBlockInsertOffset(rawText, kind) {
    const src = String(rawText || "");
    const masked = maskProtectedRegions(src);
    let stopTags;
    if (kind === "notes") {
      stopTags = /<(?:summary(?!\s+class=["']?yd-)|recap|options)(?=[\s>])|<\/?ToBeContinue\b/gi;
    } else if (kind === "summary") {
      stopTags = /<(?:recap|options)(?=[\s>])|<\/?ToBeContinue\b/gi;
    } else {
      stopTags = /<options(?=[\s>])|<\/?ToBeContinue\b/gi;
    }
    const m = stopTags.exec(masked);
    return m ? m.index : -1;
  }

  function upsertMemoryBlockInText(rawText, kind, nextInnerText, blockIndex) {
    const src = String(rawText || "");
    const targetKind = String(kind || "").toLowerCase();
    if (targetKind !== "notes" && targetKind !== "summary" && targetKind !== "recap") return src;
    let body = String(nextInnerText || "").trim();
    if (targetKind === "notes" && body) {
      const parsed = parseNotesItems(body);
      if (parsed.length) body = serializeNotesItems(parsed);
    }
    const existing = parseMessageMemoryBlocks(src).filter(function (b) { return b.kind === targetKind; });
    if (typeof blockIndex === "number" && blockIndex >= 0 && existing[blockIndex]) {
      if (!body) return deleteMemoryBlockInText(src, targetKind, blockIndex);
      const blk = existing[blockIndex];
      return src.slice(0, blk.start) + "<" + targetKind + ">\n" + body + "\n</" + targetKind + ">" + src.slice(blk.end);
    }
    if (!body) return src;
    if (targetKind === "notes" && existing.length > 0) {
      const firstBlk = existing[0];
      const mergedItems = (firstBlk.items || []).concat(parseNotesItems(body));
      const mergedBody = serializeNotesItems(mergedItems);
      return src.slice(0, firstBlk.start) + "<notes>\n" + mergedBody + "\n</notes>" + src.slice(firstBlk.end);
    }
    const formatted = "<" + targetKind + ">\n" + body + "\n</" + targetKind + ">";
    const insertAt = findBlockInsertOffset(src, targetKind);
    if (insertAt !== -1) {
      const before = src.slice(0, insertAt).replace(/[ \t]+$/, "");
      const after = src.slice(insertAt);
      const leftClean = before.replace(/(?:\r?\n[ \t]*)+$/, "");
      const rightClean = after.replace(/^(?:[ \t]*\r?\n)+/, "");
      return (leftClean ? leftClean + "\n\n" : "") + formatted + "\n\n" + rightClean;
    }
    const tailTrim = src.replace(/\s+$/, "");
    return tailTrim ? (tailTrim + "\n\n" + formatted) : formatted;
  }

  function discoverPersonas(prompts) {
    const list = [];
    const safePrompts = Array.isArray(prompts) ? prompts : [];

    safePrompts.forEach(function (p) {
      const pid = getPromptId(p);
      if (!pid) return;
      const parsed = parsePromptEntry(p);
      if (!parsed || parsed.group !== "AI人设") return;
      if (BUILTIN_PERSONAS[pid]) {
        list.push(Object.assign({}, BUILTIN_PERSONAS[pid], { label: parsed.label || BUILTIN_PERSONAS[pid].label }));
      } else {
        list.push({
          id: pid,
          key: "custom:" + pid,
          label: parsed.label,
          themeKey: "custom",
        });
      }
    });

    return list;
  }

  function resolveActivePersona(prompts, personas) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const candidates = personas || discoverPersonas(safePrompts);
    for (let i = 0; i < candidates.length; i++) {
      const item = candidates[i];
      if (!item.id) continue;
      const found = safePrompts.find(function (p) { return getPromptId(p) === item.id; });
      if (found && found.enabled) return item;
    }
    return {
      id: null,
      key: "none",
      label: "",
      themeKey: "none",
    };
  }

  function formatVerTag(rawVer) {
    const cleaned = String(rawVer || PRESET_VERSION).trim().replace(/^[vV]/, "");
    return "v" + (cleaned || PRESET_VERSION);
  }

  function resolveVersionLabel(preset) {
    const ext = preset && preset.extensions;
    const thVars = ext && ext.tavern_helper && ext.tavern_helper.variables;
    const rawVer = (thVars && thVars.st_preset_version) || PRESET_VERSION;
    return formatVerTag(rawVer);
  }

  function compareSemver(a, b) {
    const parse = function (v) {
      return String(v || "")
        .trim()
        .replace(/^[vV]/, "")
        .split("-")[0]
        .split(".")
        .map(function (part) {
          const n = parseInt(part, 10);
          return isFinite(n) ? n : 0;
        });
    };
    const pa = parse(a);
    const pb = parse(b);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const va = pa[i] || 0;
      const vb = pb[i] || 0;
      if (va > vb) return 1;
      if (va < vb) return -1;
    }
    return 0;
  }

  async function checkRemoteUpdateOnce(currentVer, customFetch) {
    const fetcher = customFetch || (typeof fetch === "function" ? fetch : null);
    if (!fetcher) {
      return { checked: false, hasUpdate: false, remoteVersion: null };
    }
    for (let i = 0; i < GITHUB_PACKAGE_URLS.length; i++) {
      const url = GITHUB_PACKAGE_URLS[i];
      let timer = null;
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        if (ctrl) {
          timer = setTimeout(function () { ctrl.abort(); }, 6000);
        }
        const resp = await fetcher(url, {
          method: "GET",
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (!resp || !resp.ok) continue;
        const data = await resp.json();
        const remoteVer = data && typeof data.version === "string" ? data.version.trim() : "";
        if (!remoteVer) continue;
        return {
          checked: true,
          hasUpdate: compareSemver(remoteVer, currentVer) > 0,
          remoteVersion: remoteVer,
          sourceUrl: url,
        };
      } catch (e) {
        // 忽略当前地址异常，改用下一备用地址
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    return { checked: false, hasUpdate: false, remoteVersion: null };
  }

  function readPresetThemes(preset) {
    const ext = preset && preset.extensions;
    const thVars = ext && ext.tavern_helper && ext.tavern_helper.variables;
    const raw = thVars && thVars.yd_persona_themes;
    return raw && typeof raw === "object" ? Object.assign({}, raw) : {};
  }

  function writePresetThemeBinding(preset, personaKey, hex) {
    const clean = normalizeHex(hex);
    if (!preset || !personaKey || !clean) return null;
    if (!preset.extensions) preset.extensions = {};
    if (!preset.extensions.tavern_helper) preset.extensions.tavern_helper = { scripts: [], variables: {} };
    if (!preset.extensions.tavern_helper.variables) preset.extensions.tavern_helper.variables = {};
    const prev = preset.extensions.tavern_helper.variables.yd_persona_themes;
    const map = prev && typeof prev === "object" ? Object.assign({}, prev) : {};
    map[personaKey] = clean;
    preset.extensions.tavern_helper.variables.yd_persona_themes = map;
    return map;
  }

  function getPersonaTheme(activePersona, savedThemes) {
    const pKey = (activePersona && activePersona.key) || "none";
    const tKey = (activePersona && activePersona.themeKey) || "none";
    const boundHex = savedThemes && normalizeHex(savedThemes[pKey]);
    const fallbackHex = DEFAULT_PERSONA_COLORS[tKey] || DEFAULT_PERSONA_COLORS.none;
    return buildThemeFromHex(boundHex || fallbackHex, pKey);
  }

  function applyDynamicToggle(prompts, sec, targetId) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const target = safePrompts.find(function (p) { return getPromptId(p) === targetId; });
    if (!target) return false;

    const targetMeta = parsePromptEntry(target);
    if (!targetMeta) return false;
    const nextState = !target.enabled;
    if (!nextState && targetMeta.selectType === "single" && REQUIRED_SINGLE_GROUPS[targetMeta.group]) {
      return false;
    }
    const hadCoreOnBefore = safePrompts.some(function (p) {
      if (!p || !p.enabled) return false;
      const pid = getPromptId(p);
      return pid === "yd_core_rules_roleplay" || pid === "yd_core_rules_story";
    });

    const beforeVisibleEnabled = {};
    safePrompts.forEach(function (p) {
      if (!p || !p.enabled) return;
      const meta = parsePromptEntry(p);
      if (!meta || !meta.bindNames.length) return;
      if (isPromptVisible(meta, safePrompts)) {
        beforeVisibleEnabled[meta.group + "::" + meta.label] = true;
      }
    });

    if (targetMeta.selectType === "single" && sec && Array.isArray(sec.items)) {
      const singleIds = {};
      sec.items.forEach(function (item) {
        if (item.selectType === "single") singleIds[item.id] = true;
      });
      safePrompts.forEach(function (p) {
        const pid = getPromptId(p);
        if (singleIds[pid]) {
          p.enabled = pid === targetId ? nextState : false;
        }
      });
    } else {
      target.enabled = nextState;
    }

    const becameHiddenKeys = {};
    safePrompts.forEach(function (p) {
      if (!p || !p.enabled) return;
      const meta = parsePromptEntry(p);
      if (!meta || !meta.bindNames.length) return;
      const key = meta.group + "::" + meta.label;
      if (beforeVisibleEnabled[key] && !isPromptVisible(meta, safePrompts)) {
        becameHiddenKeys[key] = true;
      }
    });

    syncBoundVisibility(safePrompts);

    safePrompts.forEach(function (p) {
      if (!p || p.enabled) return;
      const meta = parsePromptEntry(p);
      if (!meta || !meta.bindNames.length) return;
      const key = meta.group + "::" + meta.label;
      if (becameHiddenKeys[key] && isPromptVisible(meta, safePrompts)) {
        p.enabled = true;
      }
    });

    if ((targetId === "yd_core_rules_roleplay" || targetId === "yd_core_rules_story") && nextState) {
      const ensureVisibleGroupDefault = function (groupKey, fallbackId) {
        const groupVisible = safePrompts.filter(function (p) {
          const meta = parsePromptEntry(p);
          return meta && meta.group === groupKey && isPromptVisible(meta, safePrompts);
        });
        if (groupVisible.length && !groupVisible.some(function (p) { return Boolean(p.enabled); })) {
          const fallback = groupVisible.find(function (p) { return getPromptId(p) === fallbackId; }) || groupVisible[0];
          if (fallback) fallback.enabled = true;
        }
      };
      if (targetId === "yd_core_rules_roleplay") {
        ensureVisibleGroupDefault("代写边界", "yd_player_control_extend");
      }
      if (!hadCoreOnBefore) {
        if (targetId === "yd_core_rules_roleplay") {
          ensureVisibleGroupDefault("输入处理", "yd_input_continue");
          ensureVisibleGroupDefault("主思考", "yd_cot_heavy");
        } else {
          ensureVisibleGroupDefault("输入处理", "yd_input_continue_story");
          ensureVisibleGroupDefault("主思考", "yd_cot_heavy_story");
        }
      }
    }

    if (nextState && (targetId === "yd_task_idle" || targetId === "yd_task_continue" || targetId === "yd_task_full_summary")) {
      const shouldEnableRenders = targetId !== "yd_task_idle";
      setRenderModulesEnabled(safePrompts, shouldEnableRenders);
    }
    return nextState;
  }

  function setRenderModulesEnabled(prompts, enabled) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const targetState = Boolean(enabled);
    safePrompts.forEach(function (p) {
      const pid = getPromptId(p);
      if (RENDER_MODULE_IDS.indexOf(pid) !== -1) {
        p.enabled = targetState;
      }
    });
  }

  function clampNumber(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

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

  function normalizeParamValue(key, rawVal, fallbackVal) {
    if (key === "reasoning_effort") {
      const low = String(rawVal || "").trim().toLowerCase();
      return VALID_REASONING_EFFORTS[low] ? low : (fallbackVal || DEFAULT_PARAM_SETTINGS.reasoning_effort);
    }
    if (key === "request_thoughts" || key === "should_stream") {
      return typeof rawVal === "boolean" ? rawVal : Boolean(fallbackVal);
    }
    const spec = PARAM_BOUNDS[key];
    const num = Number(rawVal);
    if (!spec || rawVal === null || rawVal === "" || !isFinite(num)) {
      return fallbackVal;
    }
    const clamped = clampNumber(num, spec.min, spec.max);
    return spec.integer ? Math.round(clamped) : Math.round(clamped * 1000) / 1000;
  }

  function pickDefined(obj, keys) {
    if (!obj || typeof obj !== "object") return undefined;
    for (let i = 0; i < keys.length; i++) {
      if (obj[keys[i]] !== undefined && obj[keys[i]] !== null) {
        return obj[keys[i]];
      }
    }
    return undefined;
  }

  function resolveSettingsTarget(preset, createIfMissing) {
    if (!preset || typeof preset !== "object") return null;
    if (preset.settings && typeof preset.settings === "object") return preset.settings;
    if ("openai_max_tokens" in preset || "temperature" in preset) return preset;
    if (createIfMissing) {
      preset.settings = {};
      return preset.settings;
    }
    return {};
  }

  function readPresetSettings(preset) {
    const raw = resolveSettingsTarget(preset, false) || {};
    return {
      reasoning_effort: normalizeParamValue("reasoning_effort", pickDefined(raw, ["reasoning_effort"]), DEFAULT_PARAM_SETTINGS.reasoning_effort),
      max_completion_tokens: normalizeParamValue("max_completion_tokens", pickDefined(raw, ["max_completion_tokens", "openai_max_tokens"]), DEFAULT_PARAM_SETTINGS.max_completion_tokens),
      max_context: normalizeParamValue("max_context", pickDefined(raw, ["max_context", "openai_max_context"]), DEFAULT_PARAM_SETTINGS.max_context),
      temperature: normalizeParamValue("temperature", pickDefined(raw, ["temperature"]), DEFAULT_PARAM_SETTINGS.temperature),
      top_p: normalizeParamValue("top_p", pickDefined(raw, ["top_p"]), DEFAULT_PARAM_SETTINGS.top_p),
      top_k: normalizeParamValue("top_k", pickDefined(raw, ["top_k"]), DEFAULT_PARAM_SETTINGS.top_k),
      min_p: normalizeParamValue("min_p", pickDefined(raw, ["min_p"]), DEFAULT_PARAM_SETTINGS.min_p),
      top_a: normalizeParamValue("top_a", pickDefined(raw, ["top_a"]), DEFAULT_PARAM_SETTINGS.top_a),
      frequency_penalty: normalizeParamValue("frequency_penalty", pickDefined(raw, ["frequency_penalty"]), DEFAULT_PARAM_SETTINGS.frequency_penalty),
      presence_penalty: normalizeParamValue("presence_penalty", pickDefined(raw, ["presence_penalty"]), DEFAULT_PARAM_SETTINGS.presence_penalty),
      repetition_penalty: normalizeParamValue("repetition_penalty", pickDefined(raw, ["repetition_penalty"]), DEFAULT_PARAM_SETTINGS.repetition_penalty),
      request_thoughts: normalizeParamValue("request_thoughts", pickDefined(raw, ["request_thoughts", "show_thoughts"]), DEFAULT_PARAM_SETTINGS.request_thoughts),
      should_stream: normalizeParamValue("should_stream", pickDefined(raw, ["should_stream", "stream_openai"]), DEFAULT_PARAM_SETTINGS.should_stream),
    };
  }

  function writePairedSettingKey(target, primaryKey, legacyKey, val) {
    if (primaryKey in target || !(legacyKey in target)) {
      target[primaryKey] = val;
    }
    if (legacyKey in target) {
      target[legacyKey] = val;
    }
  }

  function writePresetSettings(preset, patch) {
    if (!preset || typeof preset !== "object" || !patch || typeof patch !== "object") return readPresetSettings(preset);
    const target = resolveSettingsTarget(preset, true);
    const current = readPresetSettings(preset);
    const aliasPairs = {
      max_completion_tokens: ["max_completion_tokens", "openai_max_tokens"],
      max_context: ["max_context", "openai_max_context"],
      request_thoughts: ["request_thoughts", "show_thoughts"],
      should_stream: ["should_stream", "stream_openai"],
    };

    Object.keys(patch).forEach(function (k) {
      if (!(k in DEFAULT_PARAM_SETTINGS)) return;
      const val = normalizeParamValue(k, patch[k], current[k]);
      if (aliasPairs[k]) {
        writePairedSettingKey(target, aliasPairs[k][0], aliasPairs[k][1], val);
      } else {
        target[k] = val;
      }
    });
    return readPresetSettings(preset);
  }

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

  function extractProfileSettings(rawSettings) {
    const s = rawSettings && typeof rawSettings === "object" ? rawSettings : {};
    const out = {};
    PROFILE_SETTING_KEYS.forEach(function (k) {
      out[k] = normalizeParamValue(k, s[k], DEFAULT_PARAM_SETTINGS[k]);
    });
    return out;
  }

  function normalizeParamProfileRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const label = String(raw.label || "").trim().slice(0, MAX_PARAM_PROFILE_NAME_LEN);
    const id = String(raw.id || "").trim();
    if (!label || !id) return null;
    const settings = extractProfileSettings(raw.settings);
    return {
      id: id,
      label: label,
      badge: settings.reasoning_effort,
      settings: settings,
    };
  }

  function getDefaultParamProfiles() {
    return PARAM_PROFILES.map(function (p) {
      return {
        id: p.id,
        label: p.label,
        badge: p.badge,
        settings: extractProfileSettings(p.settings),
      };
    });
  }

  function normalizeParamProfilesList(list) {
    if (!Array.isArray(list)) return [];
    const seenIds = {};
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const norm = normalizeParamProfileRecord(list[i]);
      if (!norm || seenIds[norm.id]) continue;
      seenIds[norm.id] = true;
      out.push(norm);
      if (out.length >= MAX_PARAM_PROFILES) break;
    }
    return out;
  }

  function resolveStoredProfiles(profileList) {
    return profileList === undefined ? getDefaultParamProfiles() : normalizeParamProfilesList(profileList);
  }

  function profileMatchesSettings(prof, settings) {
    if (!prof || !prof.settings) return false;
    const s = settings && typeof settings === "object" ? settings : DEFAULT_PARAM_SETTINGS;
    const spec = prof.settings;
    const keys = Object.keys(spec);
    for (let j = 0; j < keys.length; j++) {
      const k = keys[j];
      const a = s[k];
      const b = spec[k];
      if (typeof b === "number") {
        if (Math.abs(Number(a) - b) > 1e-4) return false;
      } else if (a !== b) {
        return false;
      }
    }
    return true;
  }

  function matchParamProfile(settings, profileList) {
    const all = resolveStoredProfiles(profileList);
    for (let i = 0; i < all.length; i++) {
      if (profileMatchesSettings(all[i], settings)) return all[i];
    }
    return null;
  }

  function resolveActiveParamProfile(settings, profileList, activeId) {
    const all = resolveStoredProfiles(profileList);
    if (!activeId) return null;
    const target = all.find(function (p) { return p.id === activeId; });
    if (target && profileMatchesSettings(target, settings)) return target;
    return null;
  }

  function applyParamProfile(preset, profileId, profileList) {
    const prof = resolveStoredProfiles(profileList).find(function (p) { return p.id === profileId; });
    if (!prof) return null;
    writePresetSettings(preset, prof.settings);
    return prof;
  }

  function generateParamProfileId() {
    const rand = Math.random().toString(36).slice(2, 7);
    return "prof_" + Date.now().toString(36) + "_" + rand;
  }

  function createParamProfile(profileList, rawLabel, rawSettings) {
    const list = normalizeParamProfilesList(profileList);
    const label = String(rawLabel || "").trim();
    if (!label) return { ok: false, error: "方案名称不能为空", profiles: list };
    if (label.length > MAX_PARAM_PROFILE_NAME_LEN) {
      return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
    }
    if (list.length >= MAX_PARAM_PROFILES) {
      return { ok: false, error: "模型方案最多支持 " + MAX_PARAM_PROFILES + " 个", profiles: list };
    }
    const duplicate = list.some(function (p) {
      return p.label.toLowerCase() === label.toLowerCase();
    });
    if (duplicate) {
      return { ok: false, error: "已存在同名方案「" + label + "」", profiles: list };
    }
    const settings = extractProfileSettings(rawSettings);
    const profile = {
      id: generateParamProfileId(),
      label: label,
      badge: settings.reasoning_effort,
      settings: settings,
    };
    return { ok: true, profile: profile, profiles: list.concat([profile]) };
  }

  function updateParamProfile(profileList, profileId, patch) {
    const list = normalizeParamProfilesList(profileList);
    const idx = list.findIndex(function (p) { return p.id === profileId; });
    if (idx === -1) return { ok: false, error: "未找到目标模型方案", profiles: list };
    const pObj = patch && typeof patch === "object" ? patch : {};
    let nextLabel = list[idx].label;
    if ("label" in pObj) {
      const trimmed = String(pObj.label || "").trim();
      if (!trimmed) return { ok: false, error: "方案名称不能为空", profiles: list };
      if (trimmed.length > MAX_PARAM_PROFILE_NAME_LEN) {
        return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
      }
      const conflict = list.some(function (p) {
        return p.id !== profileId && p.label.toLowerCase() === trimmed.toLowerCase();
      });
      if (conflict) {
        return { ok: false, error: "已存在同名方案「" + trimmed + "」", profiles: list };
      }
      nextLabel = trimmed;
    }
    const nextSettings = "settings" in pObj ? extractProfileSettings(pObj.settings) : list[idx].settings;
    const updated = {
      id: list[idx].id,
      label: nextLabel,
      badge: nextSettings.reasoning_effort,
      settings: nextSettings,
    };
    const nextList = list.slice();
    nextList[idx] = updated;
    return { ok: true, profile: updated, profiles: nextList };
  }

  function deleteParamProfile(profileList, profileId) {
    const list = normalizeParamProfilesList(profileList);
    const next = list.filter(function (p) { return p.id !== profileId; });
    return { ok: next.length !== list.length, profiles: next };
  }

  function resolveParamProfileTooltip(prof) {
    if (!prof) return "";
    const factory = PARAM_PROFILES.find(function (p) { return p.id === prof.id; });
    if (factory && factory.label === prof.label && profileMatchesSettings(factory, prof.settings) && PARAM_TOOLTIPS.profiles[prof.id]) {
      return PARAM_TOOLTIPS.profiles[prof.id];
    }
    return "自建生成参数方案「" + prof.label + "」：" + formatParamProfileSummary(prof) + "。";
  }

  function formatParamProfileSummary(prof) {
    const s = (prof && prof.settings) || {};
    const eff = s.reasoning_effort || "max";
    const tokNum = Number(s.max_completion_tokens) || 32768;
    const tokStr = tokNum >= 1024 && tokNum % 1024 === 0 ? (tokNum / 1024) + "K" : String(tokNum);
    const temp = typeof s.temperature === "number" ? s.temperature : 1;
    const topP = typeof s.top_p === "number" ? s.top_p : 1;
    return eff + " · " + tokStr + " · T" + temp + " · P" + topP;
  }

  function zeroSamplingPenalties(preset) {
    return writePresetSettings(preset, {
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1.0,
    });
  }

  function formatPillPosition(xRatio, yRatio) {
    const rx = typeof xRatio === "number" && isFinite(xRatio) ? clampNumber(xRatio, 0, 1) : 0.92;
    const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.24;
    return "当前位置：距左 " + Math.round(rx * 100) + "% · 距顶 " + Math.round(ry * 100) + "%";
  }

  function computePillPosition(xRatio, yRatio, vw, vh, pillW, pillH) {
    const margin = 8;
    const w = Math.max(vw || 1280, pillW + margin * 2);
    const h = Math.max(vh || 720, pillH + margin * 2);
    const availW = Math.max(1, w - pillW - margin * 2);
    const availH = Math.max(1, h - pillH - margin * 2);
    const rx = typeof xRatio === "number" && isFinite(xRatio) ? clampNumber(xRatio, 0, 1) : 0.92;
    const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.24;
    return {
      left: Math.round(margin + rx * availW),
      top: Math.round(margin + ry * availH),
      xRatio: rx,
      yRatio: ry,
    };
  }

  function posToRatio(left, top, vw, vh, pillW, pillH) {
    const margin = 8;
    const availW = Math.max(1, (vw || 1280) - pillW - margin * 2);
    const availH = Math.max(1, (vh || 720) - pillH - margin * 2);
    return {
      xRatio: clampNumber((left - margin) / availW, 0, 1),
      yRatio: clampNumber((top - margin) / availH, 0, 1),
    };
  }

  function computeDrawerPosition(pillLeft, pillTop, pillW, pillH, vw, vh, drawerW, drawerH) {
    const margin = 8;
    const safeVW = vw || 1280;
    const safeVH = vh || 720;
    const effW = Math.min(drawerW || 360, safeVW - margin * 2);
    const effH = Math.min(drawerH || 490, safeVH - margin * 2);

    // Align right edge with pill when on right half, left edge when on left half, then clamp
    const alignRight = pillLeft + (pillW || 42) / 2 > safeVW / 2;
    const rawLeft = alignRight ? (pillLeft + (pillW || 42) - effW) : pillLeft;
    const left = Math.round(clampNumber(rawLeft, margin, Math.max(margin, safeVW - effW - margin)));

    // Open near pill top without exceeding bottom edge
    const maxTop = Math.max(margin, safeVH - effH - margin);
    const top = Math.round(clampNumber(pillTop, margin, maxTop));
    return { left: left, top: top };
  }

  function computePopoverPosition(anchorRect, containerRect, popW, popH, margin) {
    const m = typeof margin === "number" ? margin : 10;
    const cw = Math.max((containerRect && containerRect.width) || 360, m * 2 + 120);
    const ch = Math.max((containerRect && containerRect.height) || 490, m * 2 + 80);
    const maxW = Math.max(120, cw - m * 2);
    const effW = Math.min(popW || maxW, maxW);
    const fullMaxH = Math.max(120, ch - m * 2);

    const cLeft = (containerRect && containerRect.left) || 0;
    const cTop = (containerRect && containerRect.top) || 0;
    const aLeft = ((anchorRect && anchorRect.left) || cLeft) - cLeft;
    const aTop = ((anchorRect && anchorRect.top) || cTop) - cTop;
    const aBottom = ((anchorRect && anchorRect.bottom) || (cTop + aTop + 18)) - cTop;

    const spaceBelow = Math.max(0, ch - aBottom - m - 6);
    const spaceAbove = Math.max(0, aTop - m - 6);
    const rawH = Math.max(popH || 140, 80);
    const fitsBelow = rawH <= spaceBelow;
    const fitsAbove = rawH <= spaceAbove;
    const placeAbove = !fitsBelow && (fitsAbove || spaceAbove > spaceBelow);
    const availSide = placeAbove ? spaceAbove : spaceBelow;

    let effH;
    let maxHeight;
    let top;
    if (availSide >= 160 || availSide >= rawH) {
      maxHeight = Math.min(fullMaxH, Math.max(120, Math.floor(availSide)));
      effH = Math.min(rawH, maxHeight);
      top = placeAbove ? (aTop - effH - 6) : (aBottom + 6);
    } else {
      maxHeight = fullMaxH;
      effH = Math.min(rawH, fullMaxH);
      const rawTop = placeAbove ? (aTop - effH - 6) : (aBottom + 6);
      top = clampNumber(rawTop, m, Math.max(m, ch - effH - m));
    }
    top = Math.round(clampNumber(top, m, Math.max(m, ch - effH - m)));
    const left = Math.round(clampNumber(aLeft - 8, m, Math.max(m, cw - effW - m)));

    return {
      left: left,
      top: top,
      width: Math.round(effW),
      maxHeight: Math.round(maxHeight),
      placement: placeAbove ? "top" : "bottom",
    };
  }

  function resolvePresetSectionRule(sec) {
    if (!sec) return { key: "multi", label: "多选" };
    if (REQUIRED_SINGLE_GROUPS[sec.key]) {
      return { key: "required", label: "单选·必选" };
    }
    const hasSingle = Array.isArray(sec.items) && sec.items.some(function (it) { return it && it.selectType === "single"; });
    if (hasSingle) {
      return { key: "single", label: "单选·可关" };
    }
    return { key: "multi", label: "多选" };
  }

  function summarizeCategorySelections(cat) {
    const secs = (cat && Array.isArray(cat.sections)) ? cat.sections : [];
    const byKey = {};
    secs.forEach(function (s) {
      if (s && s.key) byKey[s.key] = s;
    });
    function getActiveItems(secKey) {
      const s = byKey[secKey];
      if (!s || !Array.isArray(s.items)) return [];
      return s.items.filter(function (it) { return it && it.prompt && it.prompt.enabled; });
    }
    function cleanShortLabel(lbl) {
      return String(lbl || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
    }

    if (cat && cat.key === "core_persona") {
      const personaActive = getActiveItems("AI人设")[0];
      const ruleActive = getActiveItems("核心规则")[0];
      const personaStr = personaActive
        ? (String(personaActive.label || "").split(/[：:]/)[0].trim() || personaActive.label)
        : "默认助手";
      const ruleStr = ruleActive ? ruleActive.label : "未选规则";
      return { text: personaStr + " · " + ruleStr, warn: false };
    }

    if (cat && cat.key === "narrative") {
      const parts = [];
      ["文风", "篇幅", "视角", "节奏"].forEach(function (gKey) {
        if (parts.length >= 2 && gKey === "视角") return;
        if (parts.length >= 3) return;
        const first = getActiveItems(gKey)[0];
        if (first) parts.push(cleanShortLabel(first.label));
      });
      const multiCount = ["描写增强", "NSFW增强"].reduce(function (sum, gKey) {
        return sum + getActiveItems(gKey).length;
      }, 0);
      if (multiCount > 0) parts.push("+" + multiCount + "增强");
      if (!parts.length) {
        const anyOn = secs.some(function (s) { return getActiveItems(s.key).length > 0; });
        return { text: anyOn ? "已自选" : "未开启", warn: false };
      }
      return { text: parts.join(" · "), warn: false };
    }

    if (cat && cat.key === "additional") {
      const activeNames = [];
      secs.forEach(function (s) {
        getActiveItems(s.key).forEach(function (it) {
          activeNames.push(it.label);
        });
      });
      if (!activeNames.length) return { text: "未开启", warn: false };
      if (activeNames.length <= 2) return { text: activeNames.join(" · "), warn: false };
      return { text: "已开 " + activeNames.length + " 项", warn: false };
    }

    if (cat && cat.key === "execution") {
      const taskActive = getActiveItems("核心任务")[0];
      if (taskActive && taskActive.id === "yd_task_full_summary") {
        return { text: "全文总结中（本轮后切回）", warn: true };
      }
      if (taskActive && taskActive.id === "yd_task_idle") {
        return { text: "空载模式（暂缓汇总）", warn: true };
      }
      const parts = [];
      ["输入处理", "代写边界"].forEach(function (gKey) {
        const first = getActiveItems(gKey)[0];
        if (first) parts.push(first.label);
      });
      if (taskActive) {
        parts.push(taskActive.id === "yd_task_continue" ? "续写" : taskActive.label);
      }
      return { text: parts.length ? parts.join(" · ") : "已配置", warn: false };
    }

    const totalOn = secs.reduce(function (sum, s) { return sum + getActiveItems(s.key).length; }, 0);
    return { text: totalOn > 0 ? ("已开 " + totalOn + " 项") : "未开启", warn: false };
  }

  function buildHelpPopoverModel(topicKey, context) {
    const overview = (topicKey && HELP_TOPICS[topicKey]) ? HELP_TOPICS[topicKey] : [];
    const ctx = context || {};
    let title = ctx.title || "";
    const entries = [];

    if (ctx.kind === "preset" && ctx.sec) {
      title = title || ctx.sec.title || "";
      (ctx.sec.items || []).forEach(function (item) {
        entries.push({
          name: item.label,
          desc: resolveItemTooltip(ctx.sec, item),
          active: Boolean(item.prompt && item.prompt.enabled),
        });
      });
    } else if (ctx.kind === "profiles") {
      title = title || "模型方案";
      const list = Array.isArray(ctx.profiles)
        ? ctx.profiles
        : (ctx.store && Array.isArray(ctx.store.profiles) ? ctx.store.profiles : PARAM_PROFILES);
      list.forEach(function (prof) {
        entries.push({
          name: prof.label,
          desc: resolveParamProfileTooltip(prof),
          active: Boolean(ctx.activeProfile && ctx.activeProfile.id === prof.id),
        });
      });
    } else if (ctx.kind === "budget") {
      title = title || "推理参数";
      const cur = ctx.cur || DEFAULT_PARAM_SETTINGS;
      const effortHints = {
        min: "（最低）",
        auto: "（自动）",
        low: "（低）",
        medium: "（中）",
        high: "（高）",
        max: "（最高）",
      };
      const effortList = cur.reasoning_effort === "min"
        ? [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS)
        : REASONING_EFFORT_OPTIONS;
      effortList.forEach(function (opt) {
        entries.push({
          name: "思考深度：" + opt.label + (effortHints[opt.value] || ""),
          desc: PARAM_TOOLTIPS.effort[opt.value] || "",
          active: cur.reasoning_effort === opt.value,
        });
      });
      entries.push({
        name: "最大回复长度（tokens）",
        desc: PARAM_TOOLTIPS.inputs.max_completion_tokens,
        active: false,
      });
      entries.push({
        name: "最大上下文长度（tokens）",
        desc: PARAM_TOOLTIPS.inputs.max_context,
        active: false,
      });
      entries.push({
        name: "返回思考内容",
        desc: PARAM_TOOLTIPS.switches.request_thoughts,
        active: Boolean(cur.request_thoughts),
      });
      entries.push({
        name: "流式输出",
        desc: PARAM_TOOLTIPS.switches.should_stream,
        active: Boolean(cur.should_stream),
      });
    } else if (ctx.kind === "sampling") {
      title = title || "核心采样";
      [
        { key: "temperature", label: "温度 (Temperature)" },
        { key: "top_p", label: "Top-P" },
      ].forEach(function (f) {
        entries.push({
          name: f.label,
          desc: PARAM_TOOLTIPS.inputs[f.key] || "",
          active: false,
        });
      });
    } else if (ctx.kind === "advanced") {
      title = title || "高级采样与惩罚";
      [
        { key: "top_k", label: "Top-K" },
        { key: "min_p", label: "Min-P" },
        { key: "top_a", label: "Top-A" },
        { key: "frequency_penalty", label: "频率惩罚" },
        { key: "presence_penalty", label: "存在惩罚" },
        { key: "repetition_penalty", label: "重复惩罚" },
      ].forEach(function (f) {
        entries.push({
          name: f.label,
          desc: PARAM_TOOLTIPS.inputs[f.key] || "",
          active: false,
        });
      });
    } else if (ctx.kind === "regex" && ctx.group) {
      title = title || ctx.group.title || "";
      (ctx.group.items || []).forEach(function (rx) {
        entries.push({
          name: formatRegexLabel(rx.name),
          desc: resolveRegexTooltip(rx),
          active: Boolean(rx.enabled),
        });
      });
    } else if (ctx.kind === "banned") {
      title = title || "禁词清洗";
      const wordCount = typeof ctx.wordCount === "number" ? ctx.wordCount : DEFAULT_BANNED_WORDS.length;
      entries.push({
        name: "禁词清洗词表（" + wordCount + " / " + MAX_BANNED_WORDS + " 条）",
        desc: "支持增删词条或恢复默认 " + DEFAULT_BANNED_WORDS.length + " 条，变更自动编译写入「清理历史正文高频套话禁词」正则。",
        active: wordCount > 0,
      });
      entries.push({
        name: "发前替换范围与自动跳过",
        desc: "发送前从历史 AI 正文叙述中剔除命中禁词表的词条，跳过引号对白、代码块与标签块。",
        active: true,
      });
    } else if (ctx.kind === "memory") {
      title = title || "楼层记忆总览";
      entries.push({
        name: "剧情笔记 <notes>",
        desc: "记录伏笔、约定、线索与关键状态变动，支持在「记忆」页逐条编辑、修改分类、删除或归档。",
        active: false,
      });
      entries.push({
        name: "摘要小结 <summary>",
        desc: "每轮结尾记录 2–4 句客观事件变化，在远层压缩区开启分层清洗时用于替代旧正文。",
        active: false,
      });
      entries.push({
        name: "全文总结 <recap>",
        desc: "手动触发生成的长篇回顾档案，汇总主线进展、人物状态、未解伏笔与当前定格画面。",
        active: false,
      });
      entries.push({
        name: "仅看未归档与增删改",
        desc: "点击条目的归档开关或右上角新增，可直接把变动保存进对应聊天楼层。",
        active: false,
      });
    }

    return {
      title: title,
      overview: overview,
      entries: entries,
    };
  }

  const CoreEngine = {
    COLOR_SWATCHES: COLOR_SWATCHES,
    DEFAULT_PERSONA_COLORS: DEFAULT_PERSONA_COLORS,
    BUILTIN_PERSONAS: BUILTIN_PERSONAS,
    PRESET_VERSION: PRESET_VERSION,
    GITHUB_REPO: GITHUB_REPO,
    GITHUB_CHANGELOG_URL: GITHUB_CHANGELOG_URL,
    GITHUB_PACKAGE_URLS: GITHUB_PACKAGE_URLS,
    PANEL_TABS: PANEL_TABS,
    REASONING_EFFORT_OPTIONS: REASONING_EFFORT_OPTIONS,
    PRESET_HELP_MAP: PRESET_HELP_MAP,
    HELP_TOPICS: HELP_TOPICS,
    ITEM_TOOLTIPS: ITEM_TOOLTIPS,
    PARAM_TOOLTIPS: PARAM_TOOLTIPS,
    REGEX_TOOLTIPS: REGEX_TOOLTIPS,
    REGEX_PLACEMENT_OPTIONS: REGEX_PLACEMENT_OPTIONS,
    REGEX_PLACEMENT_SHORT: REGEX_PLACEMENT_SHORT,
    REGEX_SUBSTITUTE_OPTIONS: REGEX_SUBSTITUTE_OPTIONS,
    resolveItemTooltip: resolveItemTooltip,
    resolvePresetSectionRule: resolvePresetSectionRule,
    summarizeCategorySelections: summarizeCategorySelections,
    buildHelpPopoverModel: buildHelpPopoverModel,
    formatRegexDepthText: formatRegexDepthText,
    formatRegexEffectLabel: formatRegexEffectLabel,
    formatRegexPlacementSummary: formatRegexPlacementSummary,
    formatRegexSummary: formatRegexSummary,
    resolveRegexTooltip: resolveRegexTooltip,
    hasBannedRegexEntry: hasBannedRegexEntry,
    buildDefaultBannedRegexData: buildDefaultBannedRegexData,
    restoreBannedRegexInTavernList: restoreBannedRegexInTavernList,
    restoreBannedRegexInPreset: restoreBannedRegexInPreset,
    DEFAULT_PARAM_SETTINGS: DEFAULT_PARAM_SETTINGS,
    PARAM_PROFILES: PARAM_PROFILES,
    PARAM_BOUNDS: PARAM_BOUNDS,
    PRESET_CATEGORIES: PRESET_CATEGORIES,
    RENDER_MODULE_IDS: RENDER_MODULE_IDS,
    PROFILE_SETTING_KEYS: PROFILE_SETTING_KEYS,
    GLOBAL_PARAM_PROFILES_VAR: GLOBAL_PARAM_PROFILES_VAR,
    GLOBAL_ACTIVE_PROFILE_VAR: GLOBAL_ACTIVE_PROFILE_VAR,
    MAX_PARAM_PROFILES: MAX_PARAM_PROFILES,
    MAX_PARAM_PROFILE_NAME_LEN: MAX_PARAM_PROFILE_NAME_LEN,
    REGEX_HIDE_PREFIX: REGEX_HIDE_PREFIX,
    REGEX_BEAUTIFY_PREFIX: REGEX_BEAUTIFY_PREFIX,
    REGEX_CLEANER_PREFIX: REGEX_CLEANER_PREFIX,
    REQUIRED_SINGLE_GROUPS: REQUIRED_SINGLE_GROUPS,
    BANNED_REGEX_ID: BANNED_REGEX_ID,
    BANNED_REGEX_NAME: BANNED_REGEX_NAME,
    SCENE_CLEANER_REGEX_ID: SCENE_CLEANER_REGEX_ID,
    SCENE_CLEANER_REGEX_NAME: SCENE_CLEANER_REGEX_NAME,
    NEAR_SUMMARY_REGEX_ID: NEAR_SUMMARY_REGEX_ID,
    NEAR_SUMMARY_REGEX_NAME: NEAR_SUMMARY_REGEX_NAME,
    FAR_PROSE_REGEX_ID: FAR_PROSE_REGEX_ID,
    FAR_PROSE_REGEX_NAME: FAR_PROSE_REGEX_NAME,
    DEFAULT_SUMMARY_SPLIT_DEPTH: DEFAULT_SUMMARY_SPLIT_DEPTH,
    DEFAULT_SCENE_KEEP_DEPTH: DEFAULT_SCENE_KEEP_DEPTH,
    MEMORY_NOTE_CATEGORIES: MEMORY_NOTE_CATEGORIES,
    MAX_BANNED_WORDS: MAX_BANNED_WORDS,
    MAX_BANNED_WORD_LEN: MAX_BANNED_WORD_LEN,
    DEFAULT_BANNED_WORDS: DEFAULT_BANNED_WORDS,
    normalizeHex: normalizeHex,
    buildThemeFromHex: buildThemeFromHex,
    getPromptId: getPromptId,
    parsePromptEntry: parsePromptEntry,
    isPromptVisible: isPromptVisible,
    syncBoundVisibility: syncBoundVisibility,
    buildPresetSections: buildPresetSections,
    buildVisiblePresetSections: buildVisiblePresetSections,
    categorizePresetSections: categorizePresetSections,
    setRenderModulesEnabled: setRenderModulesEnabled,
    formatRegexLabel: formatRegexLabel,
    normalizeRegexEntry: normalizeRegexEntry,
    mergePresetRegexes: mergePresetRegexes,
    classifyRegexSections: classifyRegexSections,
    applyRegexToggleToTavernList: applyRegexToggleToTavernList,
    applyRegexToggleToPreset: applyRegexToggleToPreset,
    parseRegexLiteral: parseRegexLiteral,
    validateAndBuildRegexPayload: validateAndBuildRegexPayload,
    upsertRegexInTavernList: upsertRegexInTavernList,
    upsertRegexInPreset: upsertRegexInPreset,
    deleteRegexFromTavernList: deleteRegexFromTavernList,
    deleteRegexFromPreset: deleteRegexFromPreset,
    toggleCollapsedSection: toggleCollapsedSection,
    normalizeBannedWords: normalizeBannedWords,
    compileBannedRegex: compileBannedRegex,
    readPresetBannedWords: readPresetBannedWords,
    writePresetBannedWords: writePresetBannedWords,
    applyBannedRegexToTavernList: applyBannedRegexToTavernList,
    applyBannedRegexToPreset: applyBannedRegexToPreset,
    addBannedWord: addBannedWord,
    removeBannedWord: removeBannedWord,
    resolveSummaryDepthConfig: resolveSummaryDepthConfig,
    applySummaryDepthToTavernList: applySummaryDepthToTavernList,
    applySummaryDepthToPreset: applySummaryDepthToPreset,
    applySceneDepthToTavernList: applySceneDepthToTavernList,
    applySceneDepthToPreset: applySceneDepthToPreset,
    maskProtectedRegions: maskProtectedRegions,
    parseNoteItemLine: parseNoteItemLine,
    serializeNoteItemLine: serializeNoteItemLine,
    parseNotesItems: parseNotesItems,
    serializeNotesItems: serializeNotesItems,
    parseMessageMemoryBlocks: parseMessageMemoryBlocks,
    buildMemoryTimeline: buildMemoryTimeline,
    toggleNoteItemArchivedInText: toggleNoteItemArchivedInText,
    updateNoteItemInText: updateNoteItemInText,
    deleteNoteItemInText: deleteNoteItemInText,
    upsertMemoryBlockInText: upsertMemoryBlockInText,
    deleteMemoryBlockInText: deleteMemoryBlockInText,
    discoverPersonas: discoverPersonas,
    resolveActivePersona: resolveActivePersona,
    resolveVersionLabel: resolveVersionLabel,
    compareSemver: compareSemver,
    checkRemoteUpdateOnce: checkRemoteUpdateOnce,
    readPresetThemes: readPresetThemes,
    writePresetThemeBinding: writePresetThemeBinding,
    getPersonaTheme: getPersonaTheme,
    applyDynamicToggle: applyDynamicToggle,
    clampNumber: clampNumber,
    normalizeParamValue: normalizeParamValue,
    readPresetSettings: readPresetSettings,
    writePresetSettings: writePresetSettings,
    extractProfileSettings: extractProfileSettings,
    normalizeParamProfileRecord: normalizeParamProfileRecord,
    normalizeParamProfilesList: normalizeParamProfilesList,
    getDefaultParamProfiles: getDefaultParamProfiles,
    profileMatchesSettings: profileMatchesSettings,
    matchParamProfile: matchParamProfile,
    resolveActiveParamProfile: resolveActiveParamProfile,
    applyParamProfile: applyParamProfile,
    createParamProfile: createParamProfile,
    updateParamProfile: updateParamProfile,
    deleteParamProfile: deleteParamProfile,
    formatParamProfileSummary: formatParamProfileSummary,
    resolveParamProfileTooltip: resolveParamProfileTooltip,
    zeroSamplingPenalties: zeroSamplingPenalties,
    formatPillPosition: formatPillPosition,
    computePillPosition: computePillPosition,
    posToRatio: posToRatio,
    computeDrawerPosition: computeDrawerPosition,
    computePopoverPosition: computePopoverPosition,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = CoreEngine;
  }
  root.__YD_CORE_ENGINE__ = CoreEngine;

  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  function getHostWin() {
    try {
      if (window.parent && window.parent !== window && window.parent.document) {
        return window.parent;
      }
    } catch (e) {}
    return window;
  }

  function getHostDoc() {
    const hw = getHostWin();
    return hw && hw.document ? hw.document : document;
  }

  function resolvePresetApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
    const getPreset = window.getPreset || (th && th.getPreset) || (hw && hw.getPreset) || null;
    const updatePresetWith = window.updatePresetWith || (th && th.updatePresetWith) || (hw && hw.updatePresetWith) || null;
    const replacePreset = window.replacePreset || (th && th.replacePreset) || (hw && hw.replacePreset) || null;
    const getLoadedPresetName = window.getLoadedPresetName || (th && th.getLoadedPresetName) || (hw && hw.getLoadedPresetName) || null;
    if (!getPreset || !updatePresetWith) return null;
    return {
      getPreset: getPreset,
      updatePresetWith: updatePresetWith,
      replacePreset: replacePreset,
      getLoadedPresetName: getLoadedPresetName,
    };
  }

  function resolveRegexApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
    const getTavernRegexes = window.getTavernRegexes || (th && th.getTavernRegexes) || (hw && hw.getTavernRegexes) || null;
    const updateTavernRegexesWith = window.updateTavernRegexesWith || (th && th.updateTavernRegexesWith) || (hw && hw.updateTavernRegexesWith) || null;
    if (!getTavernRegexes || !updateTavernRegexesWith) return null;
    return {
      getTavernRegexes: getTavernRegexes,
      updateTavernRegexesWith: updateTavernRegexesWith,
    };
  }

  function resolveGlobalVarsApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
    const getVariables = window.getVariables || (th && th.getVariables) || (hw && hw.getVariables) || null;
    const updateVariablesWith = window.updateVariablesWith || (th && th.updateVariablesWith) || (hw && hw.updateVariablesWith) || null;
    if (!getVariables || !updateVariablesWith) return null;
    return {
      getVariables: getVariables,
      updateVariablesWith: updateVariablesWith,
    };
  }

  function resolveChatMessagesApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || (hw && hw.TavernHelper) || null;
    const getLastMessageId = window.getLastMessageId || (th && th.getLastMessageId) || (hw && hw.getLastMessageId) || null;
    const getChatMessages = window.getChatMessages || (th && th.getChatMessages) || (hw && hw.getChatMessages) || null;
    const setChatMessages = window.setChatMessages || (th && th.setChatMessages) || (hw && hw.setChatMessages) || null;
    if (!getChatMessages || !setChatMessages) return null;
    return {
      getLastMessageId: getLastMessageId,
      getChatMessages: getChatMessages,
      setChatMessages: setChatMessages,
    };
  }

  function loadPanelState() {
    try {
      const raw = getHostWin().localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const tab = parsed.activeTab;
        const collapsed = parsed.collapsedSections && typeof parsed.collapsedSections === "object" && !Array.isArray(parsed.collapsedSections)
          ? parsed.collapsedSections
          : {};
        return {
          open: Boolean(parsed.open),
          activeTab: (tab === "params" || tab === "regex" || tab === "memory" || tab === "assistant") ? tab : "preset",
          xRatio: typeof parsed.xRatio === "number" ? clampNumber(parsed.xRatio, 0, 1) : 0.92,
          yRatio: typeof parsed.yRatio === "number" ? clampNumber(parsed.yRatio, 0, 1) : 0.24,
          collapsedSections: collapsed,
        };
      }
    } catch (e) {}
    return { open: false, activeTab: "preset", xRatio: 0.92, yRatio: 0.24, collapsedSections: {} };
  }

  function savePanelState(state) {
    try {
      getHostWin().localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function loadLocalThemes() {
    try {
      const raw = getHostWin().localStorage.getItem(THEME_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (e) {}
    return {};
  }

  function saveLocalThemes(themes) {
    try {
      getHostWin().localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(themes || {}));
    } catch (e) {}
  }

  function ensureStyles(hd) {
    const old = hd.getElementById(STYLE_EL_ID);
    if (old) old.remove();
    const style = hd.createElement("style");
    style.id = STYLE_EL_ID;
    style.textContent = [
      `#${ROOT_EL_ID} {`,
      `  --yd-accent: #d46b94;`,
      `  --yd-accent-soft: rgba(212, 107, 148, 0.16);`,
      `  --yd-accent-border: rgba(212, 107, 148, 0.46);`,
      `  --yd-glow: rgba(212, 107, 148, 0.26);`,
      `  --yd-fg: var(--SmartThemeBodyColor, #ece4ea);`,
      `  --yd-bg: var(--SmartThemeBlurTintColor, rgba(28, 24, 31, 0.94));`,
      `  --yd-surface: color-mix(in srgb, var(--yd-fg) 6%, transparent);`,
      `  --yd-border: color-mix(in srgb, var(--yd-fg) 15%, transparent);`,
      `  --yd-border-strong: color-mix(in srgb, var(--yd-fg) 22%, transparent);`,
      `  --yd-muted: color-mix(in srgb, var(--yd-fg) 72%, transparent);`,
      `  position: fixed; z-index: 9998;`,
      `  font-family: var(--mainFontFamily, "PingFang SC", "Microsoft YaHei", sans-serif);`,
      `  color: var(--yd-fg); font-size: 13px; line-height: 1.45;`,
      `}`,
      `#${ROOT_EL_ID} * { box-sizing: border-box; }`,
      `#${ROOT_EL_ID} .yd-pill.has-recap { border-color: #d99b43; box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.24), 0 0 12px rgba(217, 155, 67, 0.48); }`,
      `@keyframes yd-sphere-breathe {`,
      `  0%, 100% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.22), 0 0 10px var(--yd-glow); }`,
      `  50% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.26), 0 6px 18px rgba(0,0,0,0.25), 0 0 15px var(--yd-accent-border); }`,
      `}`,
      `@keyframes yd-star-orbit {`,
      `  from { transform: rotate(0deg); }`,
      `  to { transform: rotate(360deg); }`,
      `}`,
      `@keyframes yd-twinkle {`,
      `  0%, 100% { opacity: 0.96; transform: scale(1); }`,
      `  50% { opacity: 0.56; transform: scale(0.9); }`,
      `}`,
      `@keyframes yd-update-pulse {`,
      `  0% { box-shadow: 0 0 0 2px var(--yd-bg), 0 0 0 2px var(--yd-accent); }`,
      `  70% { box-shadow: 0 0 0 2px var(--yd-bg), 0 0 0 5px transparent; }`,
      `  100% { box-shadow: 0 0 0 2px var(--yd-bg), 0 0 0 2px transparent; }`,
      `}`,
      `@keyframes yd-sec-enter {`,
      `  from { opacity: 0; transform: translateY(4px); }`,
      `  to { opacity: 1; transform: translateY(0); }`,
      `}`,
      `#${ROOT_EL_ID} .yd-pill {`,
      `  position: relative; display: inline-flex; align-items: center; justify-content: center; overflow: visible;`,
      `  width: 42px; height: 42px; padding: 0; border-radius: 50%; cursor: grab; user-select: none; touch-action: none;`,
      `  background: radial-gradient(circle at 30% 28%, color-mix(in srgb, var(--yd-accent) 16%, transparent), color-mix(in srgb, var(--yd-bg) 78%, transparent));`,
      `  color: var(--yd-accent); opacity: 0.88;`,
      `  border: 1.5px solid var(--yd-accent-border);`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.22), 0 0 10px var(--yd-glow);`,
      `  backdrop-filter: blur(12px) saturate(135%); -webkit-backdrop-filter: blur(12px) saturate(135%);`,
      `  animation: yd-sphere-breathe 5.2s ease-in-out infinite;`,
      `  transition: opacity 0.24s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.24s ease, box-shadow 0.24s ease, visibility 0s linear 0s;`,
      `}`,
      `#${ROOT_EL_ID} .yd-pill:hover {`,
      `  opacity: 1; transform: scale(1.04);`,
      `  border-color: var(--yd-accent);`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 7px 20px rgba(0,0,0,0.26), 0 0 16px var(--yd-accent-border);`,
      `}`,
      `#${ROOT_EL_ID} .yd-pill:active, #${ROOT_EL_ID} .yd-pill.is-dragging {`,
      `  cursor: grabbing; opacity: 1; transform: scale(1.06); animation: none;`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.3), 0 10px 24px rgba(0,0,0,0.32), 0 0 20px var(--yd-accent-border);`,
      `}`,
      `#${ROOT_EL_ID} .yd-pill-orbit {`,
      `  position: absolute; inset: -7px; width: calc(100% + 14px); height: calc(100% + 14px);`,
      `  color: var(--yd-accent); opacity: 0.64; pointer-events: none;`,
      `  filter: drop-shadow(0 0 4px var(--yd-glow));`,
      `  animation: yd-star-orbit 14s linear infinite;`,
      `  transition: opacity 0.3s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-pill:hover .yd-pill-orbit, #${ROOT_EL_ID} .yd-pill.is-dragging .yd-pill-orbit { opacity: 0.94; }`,
      `#${ROOT_EL_ID} .yd-pill-sparkle {`,
      `  width: 21px; height: 21px; display: block; flex-shrink: 0; position: relative; z-index: 1;`,
      `  color: var(--yd-accent); filter: drop-shadow(0 0 5px var(--yd-glow)); pointer-events: none;`,
      `  transition: opacity 0.24s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-pill-sparkle path:nth-child(2) { transform-box: fill-box; transform-origin: center; animation: yd-twinkle 4.2s ease-in-out infinite; }`,
      `#${ROOT_EL_ID} .yd-pill-sparkle path:nth-child(3) { transform-box: fill-box; transform-origin: center; animation: yd-twinkle 4.2s ease-in-out 1.8s infinite; }`,
      `#${ROOT_EL_ID} .yd-pill-update-dot {`,
      `  display: none; position: absolute; top: 1px; right: 1px; z-index: 2;`,
      `  width: 8px; height: 8px; border-radius: 50%; background: var(--yd-accent);`,
      `  box-shadow: 0 0 0 2px var(--yd-bg), 0 0 8px var(--yd-accent); pointer-events: none;`,
      `}`,
      `#${ROOT_EL_ID} .yd-pill.has-update .yd-pill-update-dot { display: block; animation: yd-update-pulse 2.6s ease-out infinite; }`,
      `#${ROOT_EL_ID} .yd-drawer {`,
      `  position: fixed; width: min(360px, calc(100vw - 16px)); height: min(490px, calc(100dvh - 24px));`,
      `  display: flex; flex-direction: column; border-radius: 12px; overflow: hidden;`,
      `  background: color-mix(in srgb, var(--yd-bg) 92%, transparent); color: var(--yd-fg);`,
      `  border: 1px solid var(--yd-accent-border);`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 36px rgba(0,0,0,0.34), 0 0 20px var(--yd-glow);`,
      `  backdrop-filter: blur(16px) saturate(135%); -webkit-backdrop-filter: blur(16px) saturate(135%);`,
      `  opacity: 0; visibility: hidden; pointer-events: none; transform: translateY(-4px) scale(0.97);`,
      `  transition: opacity 0.22s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0.24s;`,
      `}`,
      `#${ROOT_EL_ID}.is-open .yd-drawer {`,
      `  opacity: 1; visibility: visible; pointer-events: auto; transform: translateY(0) scale(1);`,
      `  transition: opacity 0.22s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0s;`,
      `}`,
      `#${ROOT_EL_ID}.is-open .yd-pill { opacity: 0; visibility: hidden; pointer-events: none; transform: scale(0.86); animation: none; transition: opacity 0.16s ease, transform 0.18s ease, visibility 0s linear 0.18s; }`,
      `#${ROOT_EL_ID}.is-open .yd-pill-orbit { animation: none; }`,
      `#${ROOT_EL_ID} .yd-head {`,
      `  display: flex; align-items: center; justify-content: space-between; gap: 6px;`,
      `  padding: 9px 11px; background: linear-gradient(180deg, color-mix(in srgb, var(--yd-accent) 16%, transparent), color-mix(in srgb, var(--yd-accent) 7%, transparent));`,
      `  border-bottom: 1px dashed var(--yd-accent-border);`,
      `}`,
      `#${ROOT_EL_ID} .yd-head-title { font-weight: 700; font-size: 13px; color: var(--yd-accent); display: flex; align-items: center; gap: 6px; min-width: 0; }`,
      `#${ROOT_EL_ID} .yd-ver-badge { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; cursor: pointer; font-size: 10.5px; font-weight: 600; padding: 1px 6px; border-radius: 999px; background: var(--yd-surface); border: 1px solid var(--yd-accent-border); color: var(--yd-accent); letter-spacing: 0.02em; flex-shrink: 0; transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease; }`,
      `#${ROOT_EL_ID} .yd-ver-badge:hover { background: var(--yd-accent-soft); color: var(--yd-fg); }`,
      `#${ROOT_EL_ID} .yd-ver-badge.is-update { background: var(--yd-accent-soft); border-color: var(--yd-accent); color: var(--yd-fg); box-shadow: 0 0 8px var(--yd-glow); }`,
      `#${ROOT_EL_ID} .yd-head-btns { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-icon-btn {`,
      `  display: inline-flex; align-items: center; justify-content: center; height: 25px; padding: 0 9px;`,
      `  border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);`,
      `  border-radius: 6px; font-size: 11.5px; cursor: pointer; font-family: inherit;`,
      `  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease, color 0.18s ease, background 0.18s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-icon-btn.is-icon-only { width: 25px; padding: 0; }`,
      `#${ROOT_EL_ID} .yd-icon-btn svg { width: 13px; height: 13px; display: block; pointer-events: none; }`,
      `#${ROOT_EL_ID} .yd-icon-btn:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }`,
      `#${ROOT_EL_ID} .yd-icon-btn:active { transform: scale(0.97); }`,
      `#${ROOT_EL_ID} .yd-tabs { display: flex; gap: 3px; padding: 6px 8px; border-bottom: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 3%, transparent); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-tab { flex: 1 1 auto; min-width: 0; white-space: nowrap; border: 1px solid transparent; background: transparent; color: var(--yd-muted); border-radius: 7px; padding: 5px 4px; font-size: 11px; font-weight: 600; cursor: pointer; font-family: inherit; transition: color 0.18s ease, background 0.2s ease, border-color 0.2s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease; text-align: center; }`,
      `#${ROOT_EL_ID} .yd-tab:hover { color: var(--yd-fg); background: var(--yd-surface); }`,
      `#${ROOT_EL_ID} .yd-tab:active { transform: scale(0.98); }`,
      `#${ROOT_EL_ID} .yd-tab.is-active { background: linear-gradient(135deg, color-mix(in srgb, var(--yd-accent) 20%, transparent), color-mix(in srgb, var(--yd-accent) 10%, transparent)); border-color: var(--yd-accent-border); color: var(--yd-accent); box-shadow: inset 0 1px 0 rgba(255,255,255,0.1), 0 1px 4px rgba(0,0,0,0.1); }`,
      `#${ROOT_EL_ID} .yd-card-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); flex-wrap: wrap; transition: border-color 0.18s ease; }`,
      `#${ROOT_EL_ID} .yd-sec-stack { display: flex; flex-direction: column; gap: 7px; }`,
      `#${ROOT_EL_ID} .yd-muted { font-size: 11.5px; color: var(--yd-muted); line-height: 1.45; }`,
      `#${ROOT_EL_ID} .yd-link-btn { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); border-radius: 6px; padding: 4px 9px; font-size: 11.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, color 0.18s ease; }`,
      `#${ROOT_EL_ID} .yd-link-btn:hover { background: var(--yd-accent); color: #fff; border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-link-btn:active { transform: scale(0.97); }`,
      `#${ROOT_EL_ID} .yd-body { flex: 1; min-width: 0; min-height: 0; padding: 10px 12px 14px; overflow-y: auto; overflow-anchor: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 11px; scrollbar-gutter: stable; }`,
      `#${ROOT_EL_ID} .yd-body.is-entering > .yd-sec, #${ROOT_EL_ID} .yd-body.is-entering > .yd-cat-group { animation: yd-sec-enter 0.2s cubic-bezier(0.22, 1, 0.36, 1) both; }`,
      `#${ROOT_EL_ID} .yd-body, #${ROOT_EL_ID} .yd-modal-body, #${ROOT_EL_ID} .yd-banned-tags, #${ROOT_EL_ID} .yd-help-popover { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--yd-accent) 42%, transparent) transparent; }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar, #${ROOT_EL_ID} .yd-modal-body::-webkit-scrollbar, #${ROOT_EL_ID} .yd-banned-tags::-webkit-scrollbar, #${ROOT_EL_ID} .yd-help-popover::-webkit-scrollbar { width: 3px; }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-track, #${ROOT_EL_ID} .yd-modal-body::-webkit-scrollbar-track, #${ROOT_EL_ID} .yd-banned-tags::-webkit-scrollbar-track, #${ROOT_EL_ID} .yd-help-popover::-webkit-scrollbar-track { background: transparent; margin: 5px 0; }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-thumb, #${ROOT_EL_ID} .yd-modal-body::-webkit-scrollbar-thumb, #${ROOT_EL_ID} .yd-banned-tags::-webkit-scrollbar-thumb, #${ROOT_EL_ID} .yd-help-popover::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--yd-accent) 42%, transparent); border-radius: 999px; }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-thumb:hover, #${ROOT_EL_ID} .yd-modal-body::-webkit-scrollbar-thumb:hover, #${ROOT_EL_ID} .yd-banned-tags::-webkit-scrollbar-thumb:hover, #${ROOT_EL_ID} .yd-help-popover::-webkit-scrollbar-thumb:hover { background: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-button, #${ROOT_EL_ID} .yd-modal-body::-webkit-scrollbar-button, #${ROOT_EL_ID} .yd-banned-tags::-webkit-scrollbar-button, #${ROOT_EL_ID} .yd-help-popover::-webkit-scrollbar-button { display: none; height: 0; width: 0; }`,
      `#${ROOT_EL_ID} .yd-cat-group { display: flex; flex-direction: column; gap: 9px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-cat-group.is-collapsed { gap: 0; }`,
      `#${ROOT_EL_ID} .yd-cat-group.is-collapsed > .yd-sec { display: none; }`,
      `#${ROOT_EL_ID} .yd-cat-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 3px 4px; margin: 0 -4px; border-bottom: 1px solid var(--yd-border); border-radius: 5px; cursor: pointer; user-select: none; transition: background 0.16s ease, border-color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-cat-head:hover { background: var(--yd-surface); }`,
      `#${ROOT_EL_ID} .yd-cat-head:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 1px; }`,
      `#${ROOT_EL_ID} .yd-cat-title { font-size: 11px; font-weight: 700; color: var(--yd-muted); letter-spacing: 0.04em; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-cat-right { display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1; justify-content: flex-end; }`,
      `#${ROOT_EL_ID} .yd-cat-summary { font-size: 10px; font-weight: 500; color: var(--yd-muted); opacity: 0.84; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; max-width: 100%; }`,
      `#${ROOT_EL_ID} .yd-cat-summary.is-warn { color: #d99b43; font-weight: 600; opacity: 1; }`,
      `#${ROOT_EL_ID} .yd-cat-chevron { display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; color: var(--yd-muted); opacity: 0.85; flex-shrink: 0; transition: transform 0.18s ease, color 0.16s ease, opacity 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-cat-chevron svg { width: 12px; height: 12px; display: block; pointer-events: none; }`,
      `#${ROOT_EL_ID} .yd-cat-head:hover .yd-cat-chevron { color: var(--yd-accent); opacity: 1; }`,
      `#${ROOT_EL_ID} .yd-cat-group.is-collapsed .yd-cat-chevron { transform: rotate(-90deg); opacity: 0.62; }`,
      `#${ROOT_EL_ID} .yd-sec { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-sec-title { font-size: 11.5px; font-weight: 700; color: var(--yd-accent); letter-spacing: 0.03em; }`,
      `#${ROOT_EL_ID} .yd-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }`,
      `#${ROOT_EL_ID} .yd-sec-head-left { display: flex; align-items: center; gap: 5px; min-width: 0; }`,
      `#${ROOT_EL_ID} .yd-sec-head-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; min-width: 0; flex-wrap: wrap; justify-content: flex-end; }`,
      `#${ROOT_EL_ID} .yd-sec-count { font-size: 10.5px; color: var(--yd-muted); font-variant-numeric: tabular-nums; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
      `#${ROOT_EL_ID} .yd-sec-rule { font-size: 10px; line-height: 1.3; color: var(--yd-muted); padding: 1px 6px; border-radius: 999px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 4%, transparent); white-space: nowrap; opacity: 0.88; }`,
      `#${ROOT_EL_ID} .yd-sec-rule.is-required { color: var(--yd-accent); border-color: var(--yd-accent-border); background: var(--yd-accent-soft); opacity: 0.96; }`,
      `#${ROOT_EL_ID} .yd-help-btn { width: 15px; height: 15px; padding: 0; border-radius: 4px; border: none; background: transparent; color: var(--yd-muted); font-size: 11px; font-weight: 700; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-family: inherit; transition: background 0.16s ease, color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-help-btn:hover, #${ROOT_EL_ID} .yd-help-btn.is-active { background: var(--yd-accent-soft); color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-mini-link { border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); border-radius: 5px; padding: 2px 7px; font-size: 11px; cursor: pointer; font-family: inherit; opacity: 0.88; transition: border-color 0.16s ease, color 0.16s ease, background 0.16s ease, opacity 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-mini-link:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); opacity: 1; }`,
      `#${ROOT_EL_ID} .yd-mini-link.is-active { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 600; opacity: 1; }`,
      `#${ROOT_EL_ID} .yd-mini-link.is-danger-active { border-color: rgba(224, 108, 117, 0.58); background: rgba(224, 108, 117, 0.16); color: #e06c75; font-weight: 600; opacity: 1; }`,
      `#${ROOT_EL_ID} .yd-help-popover {`,
      `  position: absolute; z-index: 30; display: none; flex-direction: column; gap: 6px;`,
      `  padding: 9px 11px; border-radius: 9px;`,
      `  border: 1px solid var(--yd-accent-border);`,
      `  background: color-mix(in srgb, var(--yd-bg) 96%, transparent);`,
      `  color: color-mix(in srgb, var(--yd-fg) 94%, transparent);`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 10px 26px rgba(0,0,0,0.36), 0 0 14px var(--yd-glow);`,
      `  backdrop-filter: blur(16px) saturate(140%); -webkit-backdrop-filter: blur(16px) saturate(140%);`,
      `  font-size: 11.5px; line-height: 1.5; max-height: calc(100% - 20px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;`,
      `  animation: yd-sec-enter 0.15s ease-out;`,
      `}`,
      `#${ROOT_EL_ID} .yd-help-popover.is-open { display: flex; }`,
      `#${ROOT_EL_ID} .yd-help-popover strong { color: var(--yd-accent); font-weight: 600; }`,
      `#${ROOT_EL_ID} .yd-help-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-help-title { font-size: 12px; font-weight: 700; color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-help-close { border: none; background: transparent; color: var(--yd-muted); width: 18px; height: 18px; border-radius: 4px; cursor: pointer; font-size: 14px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; padding: 0; font-family: inherit; }`,
      `#${ROOT_EL_ID} .yd-help-close:hover { background: var(--yd-accent-soft); color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-help-overview { display: flex; flex-direction: column; gap: 4px; font-size: 11px; line-height: 1.48; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-help-divider { height: 1px; background: var(--yd-border); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-help-subhead { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 10.5px; font-weight: 700; color: var(--yd-muted); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-help-opts { display: flex; flex-direction: column; gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-help-opt { padding: 5px 7px; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); background: color-mix(in srgb, var(--yd-fg) 4%, transparent); display: flex; flex-direction: column; gap: 2px; }`,
      `#${ROOT_EL_ID} .yd-help-opt.is-active { border-color: var(--yd-accent-border); background: color-mix(in srgb, var(--yd-accent) 10%, transparent); }`,
      `#${ROOT_EL_ID} .yd-help-opt-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }`,
      `#${ROOT_EL_ID} .yd-help-opt-name { font-size: 11px; font-weight: 600; color: var(--yd-fg); min-width: 0; word-break: break-word; }`,
      `#${ROOT_EL_ID} .yd-help-opt.is-active .yd-help-opt-name { color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-help-opt-badge { font-size: 9.5px; font-weight: 600; padding: 0 5px; border-radius: 999px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-help-opt-desc { font-size: 11px; line-height: 1.44; color: color-mix(in srgb, var(--yd-fg) 88%, transparent); word-break: break-word; }`,
      `#${ROOT_EL_ID} .yd-error-banner { display: flex; flex-direction: column; gap: 6px; padding: 7px 9px; border-radius: 7px; border: 1px solid rgba(224, 108, 117, 0.55); background: rgba(224, 108, 117, 0.12); color: #e06c75; font-size: 11.5px; line-height: 1.45; }`,
      `#${ROOT_EL_ID} .yd-error-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }`,
      `@keyframes yd-modal-pop {`,
      `  from { opacity: 0; transform: translateY(6px) scale(0.98); }`,
      `  to { opacity: 1; transform: translateY(0) scale(1); }`,
      `}`,
      `#${ROOT_EL_ID} .yd-rx-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }`,
      `#${ROOT_EL_ID} .yd-rx-params-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 10px; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); }`,
      `#${ROOT_EL_ID} .yd-rx-param-item { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--yd-fg); min-width: 0; }`,
      `#${ROOT_EL_ID} .yd-rx-param-label { font-weight: 600; color: var(--yd-fg); opacity: 0.9; white-space: nowrap; }`,
      `#${ROOT_EL_ID} .yd-rx-param-input { width: 52px; height: 24px; padding: 1px 5px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 11.5px; text-align: center; font-variant-numeric: tabular-nums; outline: none; transition: border-color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-rx-param-input:focus { border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-rx-param-unit { font-size: 11px; color: var(--yd-muted); white-space: nowrap; }`,
      `#${ROOT_EL_ID} .yd-rx-list { display: flex; flex-direction: column; gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-rx-row { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); transition: border-color 0.16s ease, background 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-rx-row.is-enabled { border-color: color-mix(in srgb, var(--yd-accent) 36%, var(--yd-border)); background: color-mix(in srgb, var(--yd-accent) 7%, var(--yd-surface)); }`,
      `#${ROOT_EL_ID} .yd-switch { position: relative; display: inline-flex; align-items: center; width: 32px; height: 18px; padding: 2px; border-radius: 999px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 14%, transparent); cursor: pointer; flex-shrink: 0; transition: background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease; }`,
      `#${ROOT_EL_ID} .yd-switch:hover { border-color: var(--yd-accent-border); }`,
      `#${ROOT_EL_ID} .yd-switch:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 2px; }`,
      `#${ROOT_EL_ID} .yd-switch-thumb { width: 12px; height: 12px; border-radius: 50%; background: color-mix(in srgb, var(--yd-fg) 76%, transparent); transform: translateX(0); transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease; pointer-events: none; }`,
      `#${ROOT_EL_ID} .yd-switch.is-checked { border-color: var(--yd-accent); background: var(--yd-accent); box-shadow: 0 0 8px var(--yd-glow); }`,
      `#${ROOT_EL_ID} .yd-switch.is-checked .yd-switch-thumb { background: #fff; transform: translateX(14px); }`,
      `#${ROOT_EL_ID} .yd-rx-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; cursor: pointer; border-radius: 4px; }`,
      `#${ROOT_EL_ID} .yd-rx-info:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 2px; }`,
      `#${ROOT_EL_ID} .yd-rx-name { font-size: 12px; font-weight: 600; color: var(--yd-fg); line-height: 1.38; white-space: normal; word-break: break-word; }`,
      `#${ROOT_EL_ID} .yd-rx-meta { font-size: 10.5px; color: var(--yd-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
      `#${ROOT_EL_ID} .yd-mem-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }`,
      `#${ROOT_EL_ID} .yd-mem-filters { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; flex: 1; min-width: 0; }`,
      `#${ROOT_EL_ID} .yd-mem-filter-btn { border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-muted); border-radius: 999px; padding: 3px 8px; font-size: 11px; font-weight: 600; cursor: pointer; font-family: inherit; transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease; }`,
      `#${ROOT_EL_ID} .yd-mem-filter-btn:hover { border-color: var(--yd-accent-border); color: var(--yd-fg); }`,
      `#${ROOT_EL_ID} .yd-mem-filter-btn.is-active { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-mem-subbar { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; color: var(--yd-muted); }`,
      `#${ROOT_EL_ID} .yd-mem-arch-toggle { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--yd-fg); opacity: 0.86; cursor: pointer; user-select: none; }`,
      `#${ROOT_EL_ID} .yd-mem-arch-toggle input { accent-color: var(--yd-accent); margin: 0; cursor: pointer; }`,
      `#${ROOT_EL_ID} .yd-mem-feed { display: flex; flex-direction: column; gap: 7px; }`,
      `#${ROOT_EL_ID} .yd-mem-divider { display: flex; align-items: center; gap: 6px; margin: 3px 0; font-size: 10.5px; font-weight: 600; color: #e06c75; }`,
      `#${ROOT_EL_ID} .yd-mem-divider::before, #${ROOT_EL_ID} .yd-mem-divider::after { content: ""; flex: 1; height: 0; border-top: 1px dashed rgba(224, 108, 117, 0.58); }`,
      `#${ROOT_EL_ID} .yd-mem-card { display: flex; flex-direction: column; gap: 6px; padding: 8px 9px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); transition: border-color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-mem-card.is-far { border-style: dashed; }`,
      `#${ROOT_EL_ID} .yd-mem-card-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }`,
      `#${ROOT_EL_ID} .yd-mem-card-meta { display: flex; align-items: center; gap: 5px; min-width: 0; flex-wrap: wrap; }`,
      `#${ROOT_EL_ID} .yd-mem-badge { font-size: 10.5px; font-weight: 700; padding: 1px 6px; border-radius: 5px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-mem-badge.is-summary { background: color-mix(in srgb, var(--yd-fg) 8%, transparent); color: var(--yd-fg); border-color: var(--yd-border); }`,
      `#${ROOT_EL_ID} .yd-mem-badge.is-recap { background: color-mix(in srgb, var(--yd-accent) 18%, transparent); color: var(--yd-accent); border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-mem-floor { font-size: 10.5px; color: var(--yd-muted); font-variant-numeric: tabular-nums; }`,
      `#${ROOT_EL_ID} .yd-mem-note-list { display: flex; flex-direction: column; gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-mem-note-row { display: flex; align-items: flex-start; gap: 6px; padding: 5px 6px; border-radius: 6px; background: color-mix(in srgb, var(--yd-bg) 38%, transparent); border: 1px solid color-mix(in srgb, var(--yd-border) 70%, transparent); }`,
      `#${ROOT_EL_ID} .yd-mem-note-row.is-archived { opacity: 0.62; }`,
      `#${ROOT_EL_ID} .yd-mem-note-row.is-archived .yd-mem-note-text { text-decoration: line-through; }`,
      `#${ROOT_EL_ID} .yd-mem-note-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }`,
      `#${ROOT_EL_ID} .yd-mem-note-tags { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }`,
      `#${ROOT_EL_ID} .yd-mem-cat-pill { font-size: 10px; font-weight: 600; padding: 0 5px; border-radius: 4px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); }`,
      `#${ROOT_EL_ID} .yd-mem-arch-pill { font-size: 10px; padding: 0 5px; border-radius: 4px; background: color-mix(in srgb, var(--yd-fg) 10%, transparent); color: var(--yd-muted); }`,
      `#${ROOT_EL_ID} .yd-mem-note-text, #${ROOT_EL_ID} .yd-mem-text { font-size: 11.5px; line-height: 1.5; color: var(--yd-fg); opacity: 0.92; white-space: pre-wrap; word-break: break-word; }`,
      `#${ROOT_EL_ID} .yd-mem-note-actions { display: flex; align-items: center; gap: 3px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-mem-empty { padding: 14px 10px; text-align: center; font-size: 11.5px; line-height: 1.55; color: var(--yd-muted); border: 1px dashed var(--yd-border); border-radius: 8px; }`,
      `#${ROOT_EL_ID} .yd-rx-row-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-icon-action { width: 26px; height: 26px; padding: 0; border-radius: 6px; border: 1px solid var(--yd-border); background: var(--yd-surface); color: color-mix(in srgb, var(--yd-fg) 78%, transparent); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: border-color 0.16s ease, color 0.16s ease, background 0.16s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1); }`,
      `#${ROOT_EL_ID} .yd-icon-action svg { width: 13px; height: 13px; display: block; pointer-events: none; }`,
      `#${ROOT_EL_ID} .yd-icon-action:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }`,
      `#${ROOT_EL_ID} .yd-icon-action.is-danger:hover { border-color: rgba(224, 108, 117, 0.55); color: #e06c75; background: rgba(224, 108, 117, 0.14); }`,
      `#${ROOT_EL_ID} .yd-icon-action:active { transform: scale(0.94); }`,
      `#${ROOT_EL_ID} .yd-icon-action:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 1px; }`,
      `#${ROOT_EL_ID} .yd-modal-backdrop { position: fixed; inset: 0; z-index: 10002; display: flex; align-items: center; justify-content: center; padding: 12px; background: rgba(8, 7, 11, 0.56); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }`,
      `#${ROOT_EL_ID} .yd-modal-backdrop.is-confirm { z-index: 10003; background: rgba(8, 7, 11, 0.62); }`,
      `#${ROOT_EL_ID} .yd-modal { width: min(440px, 100%); max-height: min(86dvh, 680px); display: flex; flex-direction: column; border-radius: 12px; overflow: hidden; background: color-mix(in srgb, var(--yd-bg) 94%, transparent); color: var(--yd-fg); border: 1px solid var(--yd-accent-border); box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 18px 46px rgba(0,0,0,0.44), 0 0 22px var(--yd-glow); backdrop-filter: blur(18px) saturate(140%); -webkit-backdrop-filter: blur(18px) saturate(140%); animation: yd-modal-pop 0.18s cubic-bezier(0.22, 1, 0.36, 1); }`,
      `#${ROOT_EL_ID} .yd-modal.is-confirm { width: min(360px, 100%); }`,
      `#${ROOT_EL_ID} .yd-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; background: color-mix(in srgb, var(--yd-accent) 8%, transparent); border-bottom: 1px solid var(--yd-border); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-modal-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 700; color: var(--yd-accent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
      `#${ROOT_EL_ID} .yd-modal-body { flex: 1; min-height: 0; padding: 12px 13px; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 10px; scrollbar-gutter: stable; }`,
      `#${ROOT_EL_ID} .yd-modal-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; border-top: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 3%, transparent); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-modal-foot-right { display: flex; align-items: center; gap: 7px; margin-left: auto; }`,
      `#${ROOT_EL_ID} .yd-confirm-msg { font-size: 12.5px; line-height: 1.58; color: var(--yd-fg); opacity: 0.92; word-break: break-word; }`,
      `#${ROOT_EL_ID} .yd-field { display: flex; flex-direction: column; gap: 4px; }`,
      `#${ROOT_EL_ID} .yd-field-label { font-size: 11.5px; font-weight: 600; color: var(--yd-fg); opacity: 0.9; }`,
      `#${ROOT_EL_ID} .yd-field-hint { font-size: 10.5px; color: var(--yd-muted); line-height: 1.4; }`,
      `#${ROOT_EL_ID} .yd-textarea { width: 100%; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; resize: vertical; outline: none; transition: border-color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-textarea:focus { border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-select { width: 100%; height: 28px; padding: 3px 7px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 75%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 12px; outline: none; }`,
      `#${ROOT_EL_ID} .yd-select option { background: var(--yd-bg); color: var(--yd-fg); }`,
      `#${ROOT_EL_ID} .yd-select:focus { border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-check-grid { display: flex; flex-wrap: wrap; gap: 6px 10px; }`,
      `#${ROOT_EL_ID} .yd-check-item { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; cursor: pointer; user-select: none; }`,
      `#${ROOT_EL_ID} .yd-check-item input { accent-color: var(--yd-accent); margin: 0; cursor: pointer; }`,
      `#${ROOT_EL_ID} .yd-btn-primary { height: 28px; padding: 0 12px; border-radius: 6px; border: 1px solid var(--yd-accent); background: var(--yd-accent); color: #fff; font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; transition: opacity 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-btn-primary:hover { opacity: 0.9; }`,
      `#${ROOT_EL_ID} .yd-btn-danger { height: 28px; padding: 0 10px; border-radius: 6px; border: 1px solid rgba(224, 108, 117, 0.55); background: rgba(224, 108, 117, 0.14); color: #e06c75; font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.16s ease, color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-btn-danger:hover { background: #e06c75; color: #fff; }`,
      `#${ROOT_EL_ID} .yd-btn-primary:disabled, #${ROOT_EL_ID} .yd-btn-danger:disabled { opacity: 0.55; cursor: not-allowed; }`,
      `#${ROOT_EL_ID} .yd-banned-body { display: flex; flex-direction: column; gap: 6px; }`,
      `#${ROOT_EL_ID} .yd-banned-form { display: flex; gap: 5px; align-items: center; }`,
      `#${ROOT_EL_ID} .yd-input { flex: 1; min-width: 0; height: 28px; padding: 3px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); font-family: inherit; font-size: 12px; outline: none; transition: border-color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-input:focus { border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-btn-sm { height: 28px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; flex-shrink: 0; transition: background 0.16s ease, color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-btn-sm:hover { background: var(--yd-accent); color: #fff; }`,
      `#${ROOT_EL_ID} .yd-banned-tags { display: flex; flex-wrap: wrap; gap: 5px; align-items: flex-start; align-content: flex-start; max-height: 94px; overflow-y: auto; overflow-anchor: auto; padding: 6px; border-radius: 8px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 35%, transparent); }`,
      `#${ROOT_EL_ID} .yd-banned-tag { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); border-radius: 6px; padding: 2px 4px 2px 7px; font-size: 11.5px; max-width: 100%; }`,
      `#${ROOT_EL_ID} .yd-banned-tag-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 220px; }`,
      `#${ROOT_EL_ID} .yd-tag-del { border: none; background: transparent; color: var(--yd-muted); cursor: pointer; font-size: 13px; line-height: 1; padding: 1px 4px; border-radius: 4px; font-family: inherit; transition: color 0.14s ease, background 0.14s ease; }`,
      `#${ROOT_EL_ID} .yd-tag-del:hover { color: #e06c75; background: rgba(224, 108, 117, 0.14); }`,
      `#${ROOT_EL_ID} .yd-chips { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }`,
      `#${ROOT_EL_ID} .yd-effort-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-effort-grid.has-min { grid-template-columns: repeat(6, minmax(0, 1fr)); }`,
      `#${ROOT_EL_ID} .yd-quick-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-param-switch-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 2px; }`,
      `#${ROOT_EL_ID} .yd-chip {`,
      `  display: inline-flex; align-items: center; justify-content: center; gap: 4px;`,
      `  border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);`,
      `  border-radius: 7px; padding: 4px 9px; font-size: 12px; cursor: pointer; font-family: inherit;`,
      `  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, color 0.18s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-chip:hover { border-color: var(--yd-accent-border); }`,
      `#${ROOT_EL_ID} .yd-chip:active { transform: scale(0.97); }`,
      `#${ROOT_EL_ID} .yd-chip.is-active {`,
      `  background: linear-gradient(135deg, color-mix(in srgb, var(--yd-accent) 20%, transparent), color-mix(in srgb, var(--yd-accent) 10%, transparent));`,
      `  border-color: var(--yd-accent); color: var(--yd-accent); font-weight: 600;`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 0 8px var(--yd-glow);`,
      `}`,
      `#${ROOT_EL_ID} .yd-chip.is-edit-mode { border-style: dashed; border-color: var(--yd-accent-border); }`,
      `#${ROOT_EL_ID} .yd-chip.is-edit-mode:hover { border-color: var(--yd-accent); color: var(--yd-accent); background: var(--yd-accent-soft); }`,
      `#${ROOT_EL_ID} .yd-chip.is-delete-mode { border-color: rgba(224, 108, 117, 0.45); }`,
      `#${ROOT_EL_ID} .yd-chip.is-delete-mode:hover { border-color: #e06c75; color: #e06c75; background: rgba(224, 108, 117, 0.12); }`,
      `#${ROOT_EL_ID} .yd-chip.is-add { border-style: dashed; border-color: var(--yd-accent-border); color: var(--yd-accent); background: transparent; font-weight: 600; }`,
      `#${ROOT_EL_ID} .yd-chip.is-add:hover { background: var(--yd-accent-soft); }`,
      `#${ROOT_EL_ID} .yd-chip-badge-edit { display: inline-flex; align-items: center; justify-content: center; color: var(--yd-accent); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-chip-badge-edit svg { width: 11px; height: 11px; display: block; pointer-events: none; }`,
      `#${ROOT_EL_ID} .yd-chip-badge-x { color: #e06c75; font-weight: 700; line-height: 1; }`,
      `#${ROOT_EL_ID} .yd-effort-grid .yd-chip, #${ROOT_EL_ID} .yd-quick-grid .yd-chip { width: 100%; min-width: 0; text-align: center; padding: 4px 4px; font-size: 11.5px; }`,
      `#${ROOT_EL_ID} .yd-swatches { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }`,
      `#${ROOT_EL_ID} .yd-swatch {`,
      `  width: 20px; height: 20px; border-radius: 50%; padding: 0; cursor: pointer;`,
      `  border: 2px solid transparent; transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease, box-shadow 0.18s ease;`,
      `  box-shadow: 0 1px 3px rgba(0,0,0,0.28);`,
      `}`,
      `#${ROOT_EL_ID} .yd-swatch:hover { transform: scale(1.08); }`,
      `#${ROOT_EL_ID} .yd-swatch:active { transform: scale(0.95); }`,
      `#${ROOT_EL_ID} .yd-swatch.is-active { border-color: var(--yd-fg); transform: scale(1.06); box-shadow: 0 0 8px var(--yd-glow); }`,
      `#${ROOT_EL_ID} .yd-color-wrap {`,
      `  position: relative; width: 20px; height: 20px; border-radius: 50%; overflow: hidden;`,
      `  border: 1.5px solid var(--yd-border); display: inline-flex; align-items: center; justify-content: center;`,
      `  background: conic-gradient(#d46b94, #c69352, #59a985, #3b9eff, #9575d8, #d46b94); cursor: pointer;`,
      `  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);`,
      `}`,
      `#${ROOT_EL_ID} .yd-color-wrap:hover { transform: scale(1.08); }`,
      `#${ROOT_EL_ID} .yd-color-wrap.is-active { border: 2px solid var(--yd-fg); transform: scale(1.06); }`,
      `#${ROOT_EL_ID} .yd-color-input {`,
      `  position: absolute; inset: -4px; width: 28px; height: 28px; opacity: 0; cursor: pointer; border: none; padding: 0;`,
      `}`,
      `#${ROOT_EL_ID} .yd-param-card { display: flex; flex-direction: column; gap: 7px; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); }`,
      `#${ROOT_EL_ID} .yd-param-row { display: flex; flex-direction: column; gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-param-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }`,
      `#${ROOT_EL_ID} .yd-param-label { font-size: 11.5px; font-weight: 600; color: var(--yd-fg); opacity: 0.9; }`,
      `#${ROOT_EL_ID} .yd-param-slider-wrap { display: flex; align-items: center; gap: 8px; }`,
      `#${ROOT_EL_ID} .yd-range {`,
      `  flex: 1; min-width: 0; height: 4px; margin: 0; cursor: pointer; border-radius: 999px;`,
      `  -webkit-appearance: none; appearance: none; accent-color: var(--yd-accent);`,
      `  background: linear-gradient(to right, var(--yd-accent) var(--yd-pct, 50%), color-mix(in srgb, var(--yd-fg) 14%, transparent) var(--yd-pct, 50%));`,
      `}`,
      `#${ROOT_EL_ID} .yd-range::-webkit-slider-thumb {`,
      `  -webkit-appearance: none; appearance: none; width: 13px; height: 13px; border-radius: 50%;`,
      `  background: var(--yd-accent); border: 2px solid var(--yd-bg); box-shadow: 0 1px 4px rgba(0,0,0,0.34); cursor: pointer; transition: transform 0.14s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-range::-webkit-slider-thumb:hover { transform: scale(1.12); }`,
      `#${ROOT_EL_ID} .yd-range::-moz-range-thumb {`,
      `  width: 13px; height: 13px; border-radius: 50%;`,
      `  background: var(--yd-accent); border: 2px solid var(--yd-bg); box-shadow: 0 1px 4px rgba(0,0,0,0.34); cursor: pointer;`,
      `}`,
      `#${ROOT_EL_ID} .yd-num-input {`,
      `  width: 78px; height: 26px; padding: 2px 6px; border-radius: 6px;`,
      `  border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg);`,
      `  font-family: inherit; font-size: 11.5px; text-align: right; outline: none; font-variant-numeric: tabular-nums;`,
      `  transition: border-color 0.16s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-num-input:focus { border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-param-inline-num { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }`,
      `#${ROOT_EL_ID} .yd-param-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 8px; }`,
      `#${ROOT_EL_ID} .yd-param-field { display: flex; align-items: center; justify-content: space-between; gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-param-field .yd-param-label { font-size: 11px; font-weight: 500; opacity: 0.84; }`,
      `#${ROOT_EL_ID} .yd-param-field .yd-num-input { width: 64px; }`,
      `#${ROOT_EL_ID} .yd-toast {`,
      `  position: absolute; left: 50%; bottom: 12px; z-index: 40;`,
      `  width: max-content; max-width: calc(100% - 24px);`,
      `  display: flex; align-items: center; gap: 8px; flex-wrap: nowrap;`,
      `  font-size: 11.5px; line-height: 1.4; padding: 7px 12px; border-radius: 10px;`,
      `  border: 1px solid var(--yd-accent-border);`,
      `  background: color-mix(in srgb, var(--yd-bg) 94%, transparent);`,
      `  color: var(--yd-fg);`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 24px rgba(0,0,0,0.36), 0 0 14px var(--yd-glow);`,
      `  backdrop-filter: blur(14px) saturate(140%); -webkit-backdrop-filter: blur(14px) saturate(140%);`,
      `  opacity: 0; visibility: hidden; pointer-events: none;`,
      `  transform: translate(-50%, 8px) scale(0.97);`,
      `  transition: opacity 0.18s cubic-bezier(0.22, 1, 0.36, 1), transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0.2s;`,
      `}`,
      `#${ROOT_EL_ID} .yd-toast.is-error { border-color: rgba(224, 108, 117, 0.62); background: color-mix(in srgb, var(--yd-bg) 92%, rgba(224, 108, 117, 0.24)); color: #e06c75; }`,
      `#${ROOT_EL_ID} .yd-toast.is-warn { border-color: rgba(217, 155, 67, 0.62); background: color-mix(in srgb, var(--yd-bg) 92%, rgba(217, 155, 67, 0.2)); color: var(--yd-fg); }`,
      `#${ROOT_EL_ID} .yd-toast.show {`,
      `  opacity: 1; visibility: visible; transform: translate(-50%, 0) scale(1);`,
      `  transition: opacity 0.18s cubic-bezier(0.22, 1, 0.36, 1), transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0s;`,
      `}`,
      `#${ROOT_EL_ID} .yd-toast.show.has-action { pointer-events: auto; }`,
      `#${ROOT_EL_ID} .yd-toast-msg { min-width: 0; word-break: break-word; }`,
      `#${ROOT_EL_ID} .yd-toast-action { flex-shrink: 0; border: 1px solid currentColor; background: color-mix(in srgb, currentColor 14%, transparent); color: inherit; border-radius: 6px; padding: 2px 8px; font-size: 11px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.15s ease; }`,
      `#${ROOT_EL_ID} .yd-toast-action:hover { background: color-mix(in srgb, currentColor 24%, transparent); }`,
      `@media (max-width: 600px) {`,
      `  #${ROOT_EL_ID} .yd-drawer { width: calc(100vw - 16px); }`,
      `  #${ROOT_EL_ID} .yd-toast { bottom: 10px; max-width: calc(100% - 20px); }`,
      `  #${ROOT_EL_ID} .yd-modal-backdrop { padding: 10px; }`,
      `  #${ROOT_EL_ID} .yd-modal { max-height: calc(100dvh - 20px); }`,
      `  #${ROOT_EL_ID} .yd-icon-action { width: 28px; height: 28px; }`,
      `  #${ROOT_EL_ID} .yd-chip { min-height: 32px; padding: 6px 10px; }`,
      `  #${ROOT_EL_ID} .yd-tab { min-height: 32px; padding: 6px 3px; font-size: 11px; }`,
      `  #${ROOT_EL_ID} .yd-icon-btn { min-height: 28px; padding: 0 10px; }`,
      `  #${ROOT_EL_ID} .yd-icon-btn.is-icon-only { width: 28px; padding: 0; }`,
      `  #${ROOT_EL_ID} .yd-input { height: 32px; font-size: 16px; }`,
      `  #${ROOT_EL_ID} .yd-textarea { font-size: 14px; }`,
      `  #${ROOT_EL_ID} .yd-select { height: 32px; font-size: 14px; }`,
      `  #${ROOT_EL_ID} .yd-num-input { width: 98px; height: 30px; font-size: 14px; }`,
      `  #${ROOT_EL_ID} .yd-param-field .yd-num-input { width: 72px; }`,
      `  #${ROOT_EL_ID} .yd-btn-sm, #${ROOT_EL_ID} .yd-btn-primary, #${ROOT_EL_ID} .yd-btn-danger { height: 32px; padding: 0 12px; }`,
      `  #${ROOT_EL_ID} .yd-help-btn { width: 20px; height: 20px; font-size: 12px; }`,
      `  #${ROOT_EL_ID} .yd-tag-del { padding: 2px 6px; font-size: 15px; }`,
      `}`,
      `@media (prefers-reduced-motion: reduce) {`,
      `  #${ROOT_EL_ID} .yd-pill, #${ROOT_EL_ID} .yd-pill-orbit, #${ROOT_EL_ID} .yd-pill-sparkle path, #${ROOT_EL_ID} .yd-pill-update-dot, #${ROOT_EL_ID} .yd-body.is-entering > .yd-sec, #${ROOT_EL_ID} .yd-body.is-entering > .yd-cat-group, #${ROOT_EL_ID} .yd-modal { animation: none !important; }`,
      `  #${ROOT_EL_ID} * { transition-duration: 0.01ms !important; }`,
      `}`,
    ].join("\n");
    (hd.head || hd.documentElement).appendChild(style);
  }

  function mountPanel() {
    const hw = getHostWin();
    const hd = getHostDoc();
    if (!hd || !hd.body) return null;

    const existing = hd.getElementById(ROOT_EL_ID);
    if (existing) existing.remove();
    ensureStyles(hd);

    const state = loadPanelState();
    const rootEl = hd.createElement("div");
    rootEl.id = ROOT_EL_ID;
    if (state.open) rootEl.classList.add("is-open");

    function createSvgIcon(viewBox, specs, attrs) {
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = hd.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", viewBox);
      svg.setAttribute("aria-hidden", "true");
      if (attrs) {
        Object.keys(attrs).forEach(function (k) {
          svg.setAttribute(k, String(attrs[k]));
        });
      }
      specs.forEach(function (spec) {
        const node = hd.createElementNS(svgNS, spec.tag || "path");
        Object.keys(spec).forEach(function (k) {
          if (k !== "tag") node.setAttribute(k, String(spec[k]));
        });
        svg.appendChild(node);
      });
      return svg;
    }

    function createCheckOption(opts) {
      const lbl = hd.createElement("label");
      lbl.className = "yd-check-item";
      const chk = hd.createElement("input");
      chk.type = "checkbox";
      chk.checked = Boolean(opts.checked);
      if (opts.attrs) {
        Object.keys(opts.attrs).forEach(function (k) {
          chk.setAttribute(k, String(opts.attrs[k]));
        });
      }
      chk.addEventListener("change", function () {
        opts.onChange(chk.checked);
      });
      const span = hd.createElement("span");
      span.textContent = opts.label;
      lbl.appendChild(chk);
      lbl.appendChild(span);
      return lbl;
    }

    const ICON_SPECS = {
      pencil: [
        { d: "M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" },
        { d: "m15 5 4 4" },
      ],
      trash: [
        { d: "M3 6h18" },
        { d: "M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" },
        { d: "M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6" },
        { tag: "line", x1: 10, y1: 11, x2: 10, y2: 17 },
        { tag: "line", x1: 14, y1: 11, x2: 14, y2: 17 },
      ],
      close: [
        { d: "M18 6 6 18" },
        { d: "m6 6 12 12" },
      ],
      chevronDown: [
        { d: "m6 9 6 6 6-6" },
      ],
    };

    function createStrokeIcon(specs) {
      return createSvgIcon("0 0 24 24", specs, {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 2,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
    }

    const pill = hd.createElement("button");
    pill.type = "button";
    pill.className = "yd-pill";
    pill.title = "ST-PresetAssistant（点击展开，按住拖动）";
    pill.setAttribute("aria-label", "打开 ST-PresetAssistant 面板");

    const orbitSvg = createSvgIcon("0 0 56 56", [
      { tag: "circle", cx: 28, cy: 28, r: 24, fill: "none", stroke: "currentColor", "stroke-width": 0.9, "stroke-dasharray": "16 14 7 18", "stroke-linecap": "round", opacity: 0.45 },
      { d: "M45 7.5L45.7 9.8L48 10.5L45.7 11.2L45 13.5L44.3 11.2L42 10.5L44.3 9.8Z", fill: "currentColor", opacity: 0.88 },
      { d: "M7.5 16L8 17.6L9.6 18.1L8 18.6L7.5 20.2L7 18.6L5.4 18.1L7 17.6Z", fill: "currentColor", opacity: 0.88 },
      { tag: "circle", cx: 25, cy: 51.8, r: 1.35, fill: "currentColor", opacity: 0.78 },
    ], { class: "yd-pill-orbit" });

    const sparkleSvg = createSvgIcon("0 0 24 24", [
      { d: "M10 2.5L11.75 8.25L17.5 10L11.75 11.75L10 17.5L8.25 11.75L2.5 10L8.25 8.25Z" },
      { d: "M18.5 3L19.35 5.45L21.8 6.3L19.35 7.15L18.5 9.6L17.65 7.15L15.2 6.3L17.65 5.45Z" },
      { d: "M18 15.2L18.7 17.3L20.8 18L18.7 18.7L18 20.8L17.3 18.7L15.2 18L17.3 17.3Z" },
    ], { class: "yd-pill-sparkle", fill: "currentColor" });

    const updateDot = hd.createElement("span");
    updateDot.className = "yd-pill-update-dot";
    pill.appendChild(orbitSvg);
    pill.appendChild(sparkleSvg);
    pill.appendChild(updateDot);

    const drawer = hd.createElement("div");
    drawer.className = "yd-drawer";

    const head = hd.createElement("div");
    head.className = "yd-head";
    const headTitle = hd.createElement("div");
    headTitle.className = "yd-head-title";
    const titleMain = hd.createElement("span");
    titleMain.textContent = "ST-PresetAssistant";
    const verBadge = hd.createElement("a");
    verBadge.className = "yd-ver-badge";
    verBadge.href = GITHUB_CHANGELOG_URL;
    verBadge.target = "_blank";
    verBadge.rel = "noopener noreferrer";
    verBadge.textContent = "v" + PRESET_VERSION;
    verBadge.title = "点击前往 GitHub 查看更新日志";
    headTitle.appendChild(titleMain);
    headTitle.appendChild(verBadge);

    const headBtns = hd.createElement("div");
    headBtns.className = "yd-head-btns";
    const saveBtn = hd.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "yd-icon-btn";
    saveBtn.textContent = "保存";
    saveBtn.title = "将当前预设、正则与AI人设配色写入已加载预设";
    const closeBtn = hd.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "yd-icon-btn is-icon-only";
    closeBtn.appendChild(createStrokeIcon(ICON_SPECS.close));
    closeBtn.title = "收起";
    closeBtn.setAttribute("aria-label", "收起面板");
    headBtns.appendChild(saveBtn);
    headBtns.appendChild(closeBtn);
    head.appendChild(headTitle);
    head.appendChild(headBtns);

    const tabsBar = hd.createElement("div");
    tabsBar.className = "yd-tabs";
    tabsBar.setAttribute("role", "tablist");
    const tabButtons = {};
    PANEL_TABS.forEach(function (tab) {
      const tbtn = hd.createElement("button");
      tbtn.type = "button";
      tbtn.className = "yd-tab" + (state.activeTab === tab.key ? " is-active" : "");
      tbtn.setAttribute("role", "tab");
      tbtn.setAttribute("data-yd-tab", tab.key);
      tbtn.setAttribute("aria-selected", String(state.activeTab === tab.key));
      tbtn.textContent = tab.label;
      tbtn.addEventListener("click", function () {
        if (state.activeTab === tab.key) return;
        profileOpMode = "none";
        state.activeTab = tab.key;
        savePanelState(state);
        renderFromPreset({ preserveScroll: false, reposition: false });
      });
      tabButtons[tab.key] = tbtn;
      tabsBar.appendChild(tbtn);
    });

    const body = hd.createElement("div");
    body.className = "yd-body";

    const toast = hd.createElement("div");
    toast.className = "yd-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    const toastMsgEl = hd.createElement("span");
    toastMsgEl.className = "yd-toast-msg";
    const toastActionBtn = hd.createElement("button");
    toastActionBtn.type = "button";
    toastActionBtn.className = "yd-toast-action";
    toastActionBtn.setAttribute("data-yd-toast-action", "true");
    toastActionBtn.style.display = "none";
    toast.appendChild(toastMsgEl);
    toast.appendChild(toastActionBtn);
    const helpPopover = hd.createElement("div");
    helpPopover.className = "yd-help-popover";
    helpPopover.setAttribute("role", "tooltip");
    helpPopover.setAttribute("data-yd-help-popover", "true");

    drawer.appendChild(head);
    drawer.appendChild(tabsBar);
    drawer.appendChild(body);
    drawer.appendChild(toast);
    drawer.appendChild(helpPopover);

    rootEl.appendChild(pill);
    rootEl.appendChild(drawer);
    hd.body.appendChild(rootEl);

    let lastPillMetrics = { w: 42, h: 42 };
    function getPillMetrics() {
      const rect = pill.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        lastPillMetrics = { w: rect.width, h: rect.height };
      }
      return lastPillMetrics;
    }

    function getViewportSize() {
      const vv = hw.visualViewport;
      const vw = (vv && vv.width) || hw.innerWidth || 1280;
      const vh = (vv && vv.height) || hw.innerHeight || 720;
      return { vw: vw, vh: vh };
    }

    function applyRelativePosition() {
      const vp = getViewportSize();
      const vw = vp.vw;
      const vh = vp.vh;
      const pm = getPillMetrics();
      const pos = computePillPosition(state.xRatio, state.yRatio, vw, vh, pm.w, pm.h);
      rootEl.style.left = pos.left + "px";
      rootEl.style.top = pos.top + "px";
      if (state.open) {
        const dw = Math.min(360, vw - 16);
        const dh = Math.min(490, vh - 24);
        const dpos = computeDrawerPosition(pos.left, pos.top, pm.w, pm.h, vw, vh, dw, dh);
        drawer.style.left = dpos.left + "px";
        drawer.style.top = dpos.top + "px";
      }
    }

    applyRelativePosition();

    let toastTimer = null;
    let activeToastAction = null;
    let isRecapToastActive = false;
    let selfUpdateCount = 0;
    let bannedQueue = Promise.resolve();
    let globalProfileQueue = Promise.resolve();
    let globalSeedStarted = false;
    let profileOpMode = "none";
    let updateCheckResult = null;
    let hasCheckedUpdateOnLoad = false;
    let activeHelpTopic = null;
    let activeRegexModal = null;
    let activeMemoryModal = null;
    let activeParamProfileModal = null;
    let activeConfirmModal = null;
    let activeRenderedTab = "";
    let presetView = null;
    let paramsView = null;
    let regexView = null;
    let memoryView = null;
    let assistantView = null;
    let memoryFilterKind = "all";
    let memoryOnlyUnarchived = false;
    let chatEventSubs = [];

    function resetTabViews() {
      presetView = null;
      paramsView = null;
      regexView = null;
      memoryView = null;
      assistantView = null;
      activeRenderedTab = "";
    }

    /** Reconcile ordered DOM children in [startAfterNode..endBeforeNode) without tearing down surviving nodes. */
    function syncChildSequence(parentEl, desiredNodes, startAfterNode, endBeforeNode) {
      const keep = typeof Set === "function" ? new Set(desiredNodes) : null;
      let cursor = startAfterNode ? startAfterNode.nextSibling : parentEl.firstChild;
      while (cursor && cursor !== endBeforeNode) {
        const next = cursor.nextSibling;
        const match = keep ? keep.has(cursor) : desiredNodes.indexOf(cursor) !== -1;
        if (!match) parentEl.removeChild(cursor);
        cursor = next;
      }
      let slot = startAfterNode ? startAfterNode.nextSibling : parentEl.firstChild;
      for (let i = 0; i < desiredNodes.length; i++) {
        const node = desiredNodes[i];
        if (slot === node) {
          slot = slot.nextSibling;
        } else {
          parentEl.insertBefore(node, slot || endBeforeNode || null);
        }
      }
    }

    function ensureSeedGlobalProfiles() {
      if (globalSeedStarted) return;
      globalSeedStarted = true;
      mutateGlobalProfileStore(function (profiles, activeId) {
        return { profiles: profiles, activeId: activeId };
      }).catch(function () {
        globalSeedStarted = false;
      });
    }

    function readGlobalProfileStore() {
      const gApi = resolveGlobalVarsApi();
      if (!gApi) {
        return {
          ok: false,
          error: "未检测到酒馆助手全局变量接口（getVariables / updateVariablesWith）",
          profiles: getDefaultParamProfiles(),
          activeId: "",
        };
      }
      try {
        const gVars = gApi.getVariables({ type: "global" });
        if (!gVars || typeof gVars !== "object") {
          return {
            ok: false,
            error: "酒馆全局变量返回格式异常",
            profiles: getDefaultParamProfiles(),
            activeId: "",
          };
        }
        const hasProfiles = Object.prototype.hasOwnProperty.call(gVars, GLOBAL_PARAM_PROFILES_VAR) && gVars[GLOBAL_PARAM_PROFILES_VAR] !== undefined;
        const profiles = hasProfiles
          ? normalizeParamProfilesList(gVars[GLOBAL_PARAM_PROFILES_VAR])
          : getDefaultParamProfiles();
        const rawActive = typeof gVars[GLOBAL_ACTIVE_PROFILE_VAR] === "string" ? gVars[GLOBAL_ACTIVE_PROFILE_VAR] : "";
        const activeId = profiles.some(function (p) { return p.id === rawActive; }) ? rawActive : "";
        if (!hasProfiles) ensureSeedGlobalProfiles();
        return { ok: true, error: "", profiles: profiles, activeId: activeId };
      } catch (err) {
        return {
          ok: false,
          error: "读取酒馆全局变量失败：" + (err && err.message ? err.message : String(err)),
          profiles: getDefaultParamProfiles(),
          activeId: "",
        };
      }
    }

    function mutateGlobalProfileStore(transformFn) {
      const next = globalProfileQueue.then(async function () {
        const gApi = resolveGlobalVarsApi();
        if (!gApi) {
          throw new Error("未检测到酒馆助手全局变量接口（getVariables / updateVariablesWith）");
        }
        let outcome = null;
        await gApi.updateVariablesWith(function (vars) {
          const safeVars = vars && typeof vars === "object" ? Object.assign({}, vars) : {};
          const hasProfiles = Object.prototype.hasOwnProperty.call(safeVars, GLOBAL_PARAM_PROFILES_VAR) && safeVars[GLOBAL_PARAM_PROFILES_VAR] !== undefined;
          const curProfiles = hasProfiles
            ? normalizeParamProfilesList(safeVars[GLOBAL_PARAM_PROFILES_VAR])
            : getDefaultParamProfiles();
          const curActive = typeof safeVars[GLOBAL_ACTIVE_PROFILE_VAR] === "string" ? safeVars[GLOBAL_ACTIVE_PROFILE_VAR] : "";
          const res = transformFn(curProfiles, curActive, safeVars) || {};
          const nextProfiles = Array.isArray(res.profiles) ? normalizeParamProfilesList(res.profiles) : curProfiles;
          const nextActive = typeof res.activeId === "string"
            ? (nextProfiles.some(function (p) { return p.id === res.activeId; }) ? res.activeId : "")
            : (nextProfiles.some(function (p) { return p.id === curActive; }) ? curActive : "");
          safeVars[GLOBAL_PARAM_PROFILES_VAR] = nextProfiles;
          safeVars[GLOBAL_ACTIVE_PROFILE_VAR] = nextActive;
          outcome = Object.assign({}, res, { profiles: nextProfiles, activeId: nextActive });
          return safeVars;
        }, { type: "global" });
        return outcome;
      });
      globalProfileQueue = next.catch(function () {});
      return next;
    }

    let cleaned = false;
    let presetChangedSub = null;
    let recapAutoOffSub = null;

    function syncHelpButtons() {
      const btns = drawer.querySelectorAll(".yd-help-btn[data-yd-help-toggle]");
      btns.forEach(function (b) {
        const key = b.getAttribute("data-yd-help-toggle");
        const active = activeHelpTopic === key;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-expanded", String(active));
      });
    }

    function closeHelpPopover() {
      if (!activeHelpTopic && !helpPopover.classList.contains("is-open")) return;
      activeHelpTopic = null;
      helpPopover.classList.remove("is-open");
      helpPopover.removeAttribute("data-yd-help-topic");
      syncHelpButtons();
    }

    function openHelpPopover(topicKey, anchorBtn, contextGetter, fallbackTitle) {
      if (activeHelpTopic === topicKey) {
        closeHelpPopover();
        return;
      }
      const ctx = typeof contextGetter === "function" ? contextGetter() : (contextGetter || {});
      const model = buildHelpPopoverModel(topicKey, Object.assign({ title: fallbackTitle || "" }, ctx));
      if (!model || !model.overview || !model.overview.length) return;
      activeHelpTopic = topicKey;
      helpPopover.innerHTML = "";
      helpPopover.scrollTop = 0;
      helpPopover.style.maxHeight = "";
      helpPopover.setAttribute("data-yd-help-topic", topicKey);

      const popHead = hd.createElement("div");
      popHead.className = "yd-help-head";
      const popTitle = hd.createElement("span");
      popTitle.className = "yd-help-title";
      popTitle.textContent = (model.title || "功能") + "说明";
      const popClose = hd.createElement("button");
      popClose.type = "button";
      popClose.className = "yd-help-close";
      popClose.textContent = "×";
      popClose.setAttribute("aria-label", "关闭说明");
      popClose.addEventListener("click", function (ev) {
        ev.stopPropagation();
        closeHelpPopover();
      });
      popHead.appendChild(popTitle);
      popHead.appendChild(popClose);
      helpPopover.appendChild(popHead);

      const overviewEl = hd.createElement("div");
      overviewEl.className = "yd-help-overview";
      model.overview.forEach(function (item) {
        const line = hd.createElement("div");
        const strong = hd.createElement("strong");
        strong.textContent = item.k + "：";
        line.appendChild(strong);
        line.appendChild(hd.createTextNode(item.v));
        overviewEl.appendChild(line);
      });
      helpPopover.appendChild(overviewEl);

      if (model.entries && model.entries.length > 0) {
        const divLine = hd.createElement("div");
        divLine.className = "yd-help-divider";
        helpPopover.appendChild(divLine);

        const subHead = hd.createElement("div");
        subHead.className = "yd-help-subhead";
        const subTitle = hd.createElement("span");
        subTitle.textContent = "选项说明";
        const subCount = hd.createElement("span");
        subCount.textContent = "共 " + model.entries.length + " 项";
        subHead.appendChild(subTitle);
        subHead.appendChild(subCount);
        helpPopover.appendChild(subHead);

        const listEl = hd.createElement("div");
        listEl.className = "yd-help-opts";
        model.entries.forEach(function (ent) {
          const row = hd.createElement("div");
          row.className = "yd-help-opt" + (ent.active ? " is-active" : "");
          const rowHead = hd.createElement("div");
          rowHead.className = "yd-help-opt-head";
          const nameEl = hd.createElement("span");
          nameEl.className = "yd-help-opt-name";
          nameEl.textContent = ent.name;
          rowHead.appendChild(nameEl);
          if (ent.active) {
            const badgeEl = hd.createElement("span");
            badgeEl.className = "yd-help-opt-badge";
            badgeEl.textContent = "启用中";
            rowHead.appendChild(badgeEl);
          }
          row.appendChild(rowHead);
          if (ent.desc) {
            const descEl = hd.createElement("div");
            descEl.className = "yd-help-opt-desc";
            descEl.textContent = ent.desc;
            row.appendChild(descEl);
          }
          listEl.appendChild(row);
        });
        helpPopover.appendChild(listEl);
      }

      helpPopover.style.visibility = "hidden";
      helpPopover.classList.add("is-open");
      const dRect = drawer.getBoundingClientRect();
      const bRect = anchorBtn.getBoundingClientRect();
      const maxPopW = Math.min(316, Math.max(180, (dRect.width || 360) - 20));
      helpPopover.style.width = maxPopW + "px";
      const popH = helpPopover.scrollHeight || helpPopover.offsetHeight || 120;
      const pos = computePopoverPosition(bRect, dRect, maxPopW, popH, 10);
      helpPopover.style.left = pos.left + "px";
      helpPopover.style.top = pos.top + "px";
      helpPopover.style.width = pos.width + "px";
      if (pos.maxHeight) helpPopover.style.maxHeight = pos.maxHeight + "px";
      helpPopover.setAttribute("data-yd-placement", pos.placement);
      helpPopover.style.visibility = "visible";
      syncHelpButtons();
    }

    function beginSelfUpdate() {
      selfUpdateCount += 1;
    }

    function endSelfUpdate() {
      setTimeout(function () {
        selfUpdateCount = Math.max(0, selfUpdateCount - 1);
      }, 320);
    }

    function isAutoUpdateEnabled() {
      try {
        const raw = hw.localStorage && hw.localStorage.getItem(AUTO_UPDATE_STORAGE_KEY);
        if (raw === "0" || raw === "false") return false;
      } catch (e) {}
      return true;
    }

    function setAutoUpdateEnabled(val) {
      try {
        if (hw.localStorage) hw.localStorage.setItem(AUTO_UPDATE_STORAGE_KEY, val ? "1" : "0");
      } catch (e) {}
    }

    async function runInitialUpdateCheck(forceManual) {
      if (cleaned) return;
      if (!forceManual) {
        if (hasCheckedUpdateOnLoad || !isAutoUpdateEnabled()) return;
        hasCheckedUpdateOnLoad = true;
      }
      let curVer = PRESET_VERSION;
      try {
        const api = resolvePresetApi();
        const preset = api && api.getPreset("in_use");
        curVer = resolveVersionLabel(preset).replace(/^v/i, "");
      } catch (e) {}
      const testFetcher = window.__YD_TEST_FETCH__ || (hw && hw.__YD_TEST_FETCH__) || null;
      const res = await checkRemoteUpdateOnce(curVer, testFetcher);
      if (cleaned) return;
      updateCheckResult = res;
      if (res && res.hasUpdate && res.remoteVersion) {
        const nextVer = formatVerTag(res.remoteVersion);
        verBadge.textContent = formatVerTag(curVer) + " · 有新版 " + nextVer;
        verBadge.classList.add("is-update");
        verBadge.title = "发现新版本 " + nextVer + "，点击前往 GitHub 查看更新日志";
        pill.classList.add("has-update");
        if (forceManual) showToast("发现新版本 " + nextVer);
      } else if (res && res.checked) {
        verBadge.classList.remove("is-update");
        pill.classList.remove("has-update");
        verBadge.textContent = formatVerTag(curVer);
        verBadge.title = "当前已是最新版本 (" + formatVerTag(curVer) + ") · 点击前往 GitHub 查看更新日志";
        if (forceManual) showToast("当前已是最新版本 (" + formatVerTag(curVer) + ")");
      } else if (forceManual) {
        showToast("暂未连接到更新源，请稍后重试");
      }
      if (state.open && state.activeTab === "assistant") {
        renderFromPreset({ preserveScroll: true, reposition: false });
      }
    }

    function hideToast() {
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      activeToastAction = null;
      isRecapToastActive = false;
      toast.classList.remove("show", "is-error", "is-warn", "has-action");
      toastActionBtn.style.display = "none";
    }

    toastActionBtn.addEventListener("click", function () {
      const fn = activeToastAction;
      hideToast();
      if (typeof fn === "function") fn();
    });

    function showToast(msgOrOpts, isError) {
      if (cleaned) return;
      const opts = (msgOrOpts && typeof msgOrOpts === "object")
        ? msgOrOpts
        : { msg: msgOrOpts, tone: isError ? "error" : "info" };
      const tone = opts.tone || "info";
      const hasAction = Boolean(opts.actionLabel && typeof opts.onAction === "function");
      toastMsgEl.textContent = String(opts.msg || "");
      toast.classList.toggle("is-error", tone === "error");
      toast.classList.toggle("is-warn", tone === "warn");
      toast.classList.toggle("has-action", hasAction);
      if (hasAction) {
        toastActionBtn.textContent = opts.actionLabel;
        toastActionBtn.style.display = "";
        activeToastAction = opts.onAction;
      } else {
        toastActionBtn.style.display = "none";
        activeToastAction = null;
      }
      isRecapToastActive = Boolean(opts.isRecapToast);
      toast.classList.add("show");
      if (toastTimer) clearTimeout(toastTimer);
      const duration = typeof opts.durationMs === "number"
        ? opts.durationMs
        : (tone === "error" ? 3400 : 2200);
      toastTimer = setTimeout(hideToast, duration);
    }

    function switchBackFromFullSummary(toastMsg) {
      return mutatePreset(function (p) {
        const list = p.prompts || [];
        const summaryTarget = list.find(function (x) { return x && getPromptId(x) === "yd_task_full_summary"; });
        if (summaryTarget) summaryTarget.enabled = false;
        const contTarget = list.find(function (x) { return x && getPromptId(x) === "yd_task_continue"; });
        if (contTarget) contTarget.enabled = true;
        setRenderModulesEnabled(list, true);
      }, toastMsg || "已切回「续写故事」，恢复正常续写");
    }

    function syncHostColors() {
      try {
        const rootStyle = hw.getComputedStyle(hd.documentElement);
        const bodyStyle = hw.getComputedStyle(hd.body);
        const fg = bodyStyle.getPropertyValue("--SmartThemeBodyColor").trim() ||
          rootStyle.getPropertyValue("--SmartThemeBodyColor").trim() ||
          bodyStyle.color || "#ece4ea";
        const bg = bodyStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() ||
          rootStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() ||
          bodyStyle.backgroundColor;
        if (fg) rootEl.style.setProperty("--yd-fg", fg);
        if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") {
          rootEl.style.setProperty("--yd-bg", bg);
        }
      } catch (e) {}
    }

    function applyThemeColors(theme) {
      rootEl.style.setProperty("--yd-accent", theme.accent);
      rootEl.style.setProperty("--yd-accent-soft", theme.accentSoft);
      rootEl.style.setProperty("--yd-accent-border", theme.accentBorder);
      rootEl.style.setProperty("--yd-glow", theme.glow);
      rootEl.setAttribute("data-yd-persona", theme.key);
      rootEl.setAttribute("data-yd-accent", theme.accent);
    }

    async function mutatePreset(updaterFn, toastMsg) {
      if (cleaned) return;
      const api = resolvePresetApi();
      if (!api) {
        showToast("未检测到预设接口");
        return;
      }
      beginSelfUpdate();
      try {
        await api.updatePresetWith("in_use", function (preset) {
          updaterFn(preset);
          return preset;
        }, { render: "debounced" });
        if (cleaned) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        if (toastMsg) showToast(toastMsg);
      } catch (err) {
        showToast("更新失败：" + (err && err.message ? err.message : String(err)));
      } finally {
        endSelfUpdate();
      }
    }

    function buildHelpHead(secEl, titleText, topicKey, badgeText, extraRightNodes, headOpts) {
      const opts = headOpts || {};
      const items = topicKey && HELP_TOPICS[topicKey];
      const hasRightBtns = Boolean(extraRightNodes && extraRightNodes.length);
      const hasRuleBadge = Boolean(opts.ruleBadge);
      const hasRight = hasRightBtns || hasRuleBadge;
      if (!items && !badgeText && !hasRight) {
        const t = hd.createElement("div");
        t.className = "yd-sec-title";
        t.textContent = titleText;
        secEl.appendChild(t);
        return null;
      }

      const headRow = hd.createElement("div");
      headRow.className = "yd-sec-head";

      const headLeft = hd.createElement("div");
      headLeft.className = "yd-sec-head-left";

      const tEl = hd.createElement("span");
      tEl.className = "yd-sec-title";
      tEl.textContent = titleText;
      headLeft.appendChild(tEl);

      if (items) {
        const isOpen = activeHelpTopic === topicKey;
        const helpBtn = hd.createElement("button");
        helpBtn.type = "button";
        helpBtn.className = "yd-help-btn" + (isOpen ? " is-active" : "");
        helpBtn.textContent = "?";
        helpBtn.title = "查看" + titleText + "说明与选项详解";
        helpBtn.setAttribute("aria-label", titleText + "说明");
        helpBtn.setAttribute("aria-expanded", String(isOpen));
        helpBtn.setAttribute("data-yd-help-toggle", topicKey);
        headLeft.appendChild(helpBtn);

        helpBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openHelpPopover(topicKey, helpBtn, opts.getContext, titleText);
        });
      }

      if (badgeText) {
        const countEl = hd.createElement("span");
        countEl.className = "yd-sec-count";
        countEl.textContent = badgeText;
        headLeft.appendChild(countEl);
      }

      headRow.appendChild(headLeft);
      if (hasRight) {
        const headRight = hd.createElement("div");
        headRight.className = "yd-sec-head-right";
        if (hasRuleBadge) {
          const ruleEl = hd.createElement("span");
          ruleEl.className = "yd-sec-rule" + (opts.ruleTone === "required" ? " is-required" : "");
          ruleEl.setAttribute("data-yd-rule-badge", opts.ruleTone || "multi");
          ruleEl.textContent = opts.ruleBadge;
          headRight.appendChild(ruleEl);
        }
        if (hasRightBtns) {
          extraRightNodes.forEach(function (node) {
            headRight.appendChild(node);
          });
        }
        headRow.appendChild(headRight);
      }

      secEl.appendChild(headRow);
      return headRow;
    }

    function renderSection(titleText, buildFn, containerClass, helpTopicKey, sectionOpts) {
      const opts = sectionOpts || {};
      const sec = hd.createElement("div");
      sec.className = "yd-sec";
      buildHelpHead(sec, titleText, helpTopicKey || null, "", null, opts.headOpts || null);
      const wrap = hd.createElement("div");
      wrap.className = (containerClass || "yd-chips") + " yd-sec-body";
      sec.appendChild(wrap);
      buildFn(wrap, sec);
      const hostEl = opts.parentEl || body;
      hostEl.appendChild(sec);
      return sec;
    }

    function syncTabButtons() {
      PANEL_TABS.forEach(function (tab) {
        const btn = tabButtons[tab.key];
        if (!btn) return;
        const active = state.activeTab === tab.key;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }

    async function syncRegexChange(opts) {
      if (cleaned) return;
      const api = resolvePresetApi();
      const regexApi = resolveRegexApi();
      if (!api || !api.updatePresetWith) {
        throw new Error("未检测到预设接口");
      }
      beginSelfUpdate();
      try {
        if (regexApi && regexApi.updateTavernRegexesWith && opts.tavernUpdater) {
          await regexApi.updateTavernRegexesWith(opts.tavernUpdater, { type: "preset", name: "in_use" });
        }
        await api.updatePresetWith("in_use", function (preset) {
          opts.presetUpdater(preset);
          return preset;
        }, { render: "debounced" });
      } finally {
        endSelfUpdate();
      }
    }

    async function toggleRegexItem(rxItem) {
      if (cleaned) return;
      const nextEnabled = !rxItem.enabled;
      let liveMatched = false;
      let presetMatched = false;
      try {
        await syncRegexChange({
          tavernUpdater: function (list) {
            if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
            if (findRegexTargetIndices(list, rxItem).length > 0) liveMatched = true;
            return applyRegexToggleToTavernList(list, rxItem, nextEnabled);
          },
          presetUpdater: function (preset) {
            presetMatched = applyRegexToggleToPreset(preset, rxItem, nextEnabled);
          },
        });
        if (!liveMatched && !presetMatched) {
          throw new Error("未在酒馆或预设中找到正则「" + rxItem.name + "」");
        }
        if (cleaned) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast("已" + (nextEnabled ? "启用" : "禁用") + "「" + formatRegexLabel(rxItem.name) + "」");
      } catch (err) {
        showToast("正则切换失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }

    function renderPresetTab(prompts) {
      const sections = buildVisiblePresetSections(prompts);
      if (!presetView) {
        presetView = { cats: {}, emptySec: null };
      }

      if (!sections.length) {
        if (!presetView.emptySec) {
          const emptySec = hd.createElement("div");
          emptySec.className = "yd-sec";
          buildHelpHead(emptySec, "预设条目", null, "", null);
          const wrap = hd.createElement("div");
          wrap.className = "yd-chips yd-sec-body";
          const empty = hd.createElement("div");
          empty.className = "yd-muted";
          empty.textContent = "当前预设未检测到可管理的条目。";
          wrap.appendChild(empty);
          emptySec.appendChild(wrap);
          presetView.emptySec = emptySec;
        }
        presetView.cats = {};
        syncChildSequence(body, [presetView.emptySec], null, null);
        return;
      }

      const presetHelpMap = PRESET_HELP_MAP;

      const categories = categorizePresetSections(sections);
      const nextCats = {};
      const desiredCatEls = [];

      categories.forEach(function (cat) {
        const catSecKey = "cat:" + cat.key;
        let catRec = presetView.cats[cat.key];
        if (!catRec) {
          const catEl = hd.createElement("div");
          catEl.className = "yd-cat-group";
          catEl.setAttribute("data-yd-category", cat.key);
          catEl.setAttribute("data-yd-cat-key", catSecKey);

          const catHead = hd.createElement("div");
          catHead.className = "yd-cat-head";
          catHead.setAttribute("role", "button");
          catHead.tabIndex = 0;

          const catTitle = hd.createElement("span");
          catTitle.className = "yd-cat-title";

          const catRight = hd.createElement("div");
          catRight.className = "yd-cat-right";

          const catSummary = hd.createElement("span");
          catSummary.className = "yd-cat-summary";
          catSummary.setAttribute("data-yd-cat-summary", cat.key);

          const catChev = hd.createElement("span");
          catChev.className = "yd-cat-chevron";
          catChev.setAttribute("aria-hidden", "true");
          catChev.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.chevronDown, {
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 1.8,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          }));

          catRec = {
            el: catEl,
            headEl: catHead,
            titleEl: catTitle,
            summaryEl: catSummary,
            secs: {},
          };

          function toggleCat() {
            closeHelpPopover();
            state.collapsedSections = toggleCollapsedSection(state.collapsedSections, catSecKey);
            savePanelState(state);
            const collapsedNow = Boolean(state.collapsedSections[catSecKey]);
            catEl.classList.toggle("is-collapsed", collapsedNow);
            catHead.setAttribute("aria-expanded", String(!collapsedNow));
          }
          catHead.addEventListener("click", toggleCat);
          catHead.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              toggleCat();
            }
          });

          catRight.appendChild(catSummary);
          catRight.appendChild(catChev);
          catHead.appendChild(catTitle);
          catHead.appendChild(catRight);
          catEl.appendChild(catHead);
        }

        const isCatCollapsed = Boolean(state.collapsedSections && state.collapsedSections[catSecKey]);
        catRec.el.classList.toggle("is-collapsed", isCatCollapsed);
        catRec.headEl.setAttribute("aria-expanded", String(!isCatCollapsed));
        catRec.headEl.title = "点击展开或收起「" + cat.title + "」";
        if (catRec.titleEl.textContent !== cat.title) {
          catRec.titleEl.textContent = cat.title;
        }
        const catSum = summarizeCategorySelections(cat);
        if (catRec.summaryEl.textContent !== catSum.text) {
          catRec.summaryEl.textContent = catSum.text;
        }
        catRec.summaryEl.classList.toggle("is-warn", Boolean(catSum.warn));

        const nextSecs = {};
        const desiredSecEls = [];
        cat.sections.forEach(function (sec) {
          const helpKey = presetHelpMap[sec.key] || null;
          const ruleMeta = resolvePresetSectionRule(sec);
          let secRec = catRec.secs[sec.key];
          if (!secRec) {
            const secEl = hd.createElement("div");
            secEl.className = "yd-sec";
            secEl.setAttribute("data-yd-preset-group", sec.key);
            secRec = { el: secEl, wrap: null, items: {}, liveSec: sec, ruleEl: null };
            const headEl = buildHelpHead(secEl, sec.title, helpKey, "", null, {
              ruleBadge: ruleMeta.label,
              ruleTone: ruleMeta.key,
              getContext: function () {
                return { kind: "preset", title: secRec.liveSec.title, sec: secRec.liveSec };
              },
            });
            secRec.ruleEl = headEl ? headEl.querySelector(".yd-sec-rule") : null;
            const wrap = hd.createElement("div");
            wrap.className = "yd-chips yd-sec-body";
            secEl.appendChild(wrap);
            secRec.wrap = wrap;
          } else {
            secRec.liveSec = sec;
            if (secRec.ruleEl) {
              if (secRec.ruleEl.textContent !== ruleMeta.label) secRec.ruleEl.textContent = ruleMeta.label;
              secRec.ruleEl.classList.toggle("is-required", ruleMeta.key === "required");
              secRec.ruleEl.setAttribute("data-yd-rule-badge", ruleMeta.key);
            }
          }

          const nextItems = {};
          const desiredBtns = [];
          sec.items.forEach(function (item) {
            let itemRec = secRec.items[item.id];
            if (!itemRec) {
              const btn = hd.createElement("button");
              btn.type = "button";
              btn.className = "yd-chip";
              btn.setAttribute("data-yd-item-id", item.id);
              itemRec = { btn: btn, item: item };
              btn.addEventListener("click", function () {
                const liveItem = itemRec.item;
                const liveGroupSec = secRec.liveSec;
                if (liveItem.selectType === "single" && liveItem.prompt.enabled && REQUIRED_SINGLE_GROUPS[liveGroupSec.key]) {
                  showToast("「" + liveGroupSec.title + "」至少需保留一项开启");
                  return;
                }
                const toastCfg = liveItem.id === "yd_task_full_summary"
                  ? {
                      msg: "已开启「全文总结」（本轮生成后自动切回）",
                      tone: "warn",
                      durationMs: 4200,
                      actionLabel: "立即切回",
                      isRecapToast: true,
                      onAction: function () {
                        switchBackFromFullSummary("已切回「续写故事」，恢复正常续写");
                      },
                    }
                  : undefined;
                mutatePreset(function (p) {
                  const targetSec = buildPresetSections(p.prompts || []).find(function (s) { return s.key === liveGroupSec.key; }) || liveGroupSec;
                  applyDynamicToggle(p.prompts || [], targetSec, liveItem.id);
                }, toastCfg);
              });
            } else {
              itemRec.item = item;
            }

            itemRec.btn.classList.toggle("is-active", Boolean(item.prompt.enabled));
            if (itemRec.btn.textContent !== item.label) {
              itemRec.btn.textContent = item.label;
            }
            if (itemRec.btn.title) {
              itemRec.btn.removeAttribute("title");
            }

            nextItems[item.id] = itemRec;
            desiredBtns.push(itemRec.btn);
          });

          secRec.items = nextItems;
          syncChildSequence(secRec.wrap, desiredBtns, null, null);
          nextSecs[sec.key] = secRec;
          desiredSecEls.push(secRec.el);
        });

        catRec.secs = nextSecs;
        syncChildSequence(catRec.el, desiredSecEls, catRec.headEl, null);
        nextCats[cat.key] = catRec;
        desiredCatEls.push(catRec.el);
      });

      presetView.cats = nextCats;
      syncChildSequence(body, desiredCatEls, null, null);
    }

    function createParamsView() {
      const view = {
        state: { cur: null, store: null, activeProfile: null },
        prevCur: null,
        profileRecs: {},
        effortBtns: {},
        numBindings: [],
        sliderBindings: [],
        quickBindings: [],
        switchBindings: [],
      };

      async function applyPresetAndProfileSync(mutator, targetActiveId, shouldSyncActiveProfile, toastMsg) {
        if (cleaned) return;
        const api = resolvePresetApi();
        if (!api) {
          showToast("未检测到预设接口");
          return;
        }
        beginSelfUpdate();
        try {
          let syncedSettings = null;
          await api.updatePresetWith("in_use", function (p) {
            mutator(p);
            syncedSettings = readPresetSettings(p);
            return p;
          }, { render: "debounced" });
          if (cleaned) return;
          if (shouldSyncActiveProfile && targetActiveId && syncedSettings) {
            try {
              await mutateGlobalProfileStore(function (profiles) {
                const res = updateParamProfile(profiles, targetActiveId, { settings: syncedSettings });
                return { profiles: res.ok ? res.profiles : profiles, activeId: targetActiveId };
              });
            } catch (syncErr) {
              showToast("方案同步至酒馆存储失败：" + (syncErr && syncErr.message ? syncErr.message : String(syncErr)), true);
            }
          }
          if (cleaned) return;
          await renderFromPreset({ preserveScroll: true, reposition: false });
          if (toastMsg) showToast(toastMsg);
        } catch (err) {
          showToast("更新失败：" + (err && err.message ? err.message : String(err)));
        } finally {
          endSelfUpdate();
        }
      }

      function commitPatch(patch, toastMsg) {
        const st = view.state;
        const patchKeys = patch && typeof patch === "object" ? Object.keys(patch) : [];
        const touchesProfile = patchKeys.some(function (k) {
          return PROFILE_SETTING_KEYS.indexOf(k) !== -1;
        });
        const targetSyncId = (st.store && st.store.ok && st.activeProfile && touchesProfile) ? st.activeProfile.id : "";
        return applyPresetAndProfileSync(function (p) {
          writePresetSettings(p, patch);
        }, targetSyncId, Boolean(targetSyncId), toastMsg);
      }

      function syncSliderPct(sliderEl, rawVal, bounds) {
        const span = Math.max(1e-6, bounds.max - bounds.min);
        const pct = clampNumber(((Number(rawVal) - bounds.min) / span) * 100, 0, 100);
        sliderEl.style.setProperty("--yd-pct", pct.toFixed(1) + "%");
      }

      function createNumericInput(key, ariaLabel, onCommit) {
        const inp = hd.createElement("input");
        inp.type = "number";
        inp.className = "yd-num-input";
        inp.min = String(PARAM_BOUNDS[key].min);
        inp.max = String(PARAM_BOUNDS[key].max);
        inp.step = String(PARAM_BOUNDS[key].step);
        inp.setAttribute("data-yd-param", key);
        inp.setAttribute("aria-label", ariaLabel);
        inp.addEventListener("change", onCommit);
        inp.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter") {
            ev.preventDefault();
            onCommit();
          }
        });
        view.numBindings.push({ key: key, inp: inp });
        return inp;
      }

      // 1. 模型方案
      const profSec = hd.createElement("div");
      profSec.className = "yd-sec";
      profSec.setAttribute("data-yd-section", "param-profiles");

      const editModeBtn = hd.createElement("button");
      editModeBtn.type = "button";
      editModeBtn.className = "yd-mini-link";
      editModeBtn.setAttribute("data-yd-action", "toggle-profile-edit");
      editModeBtn.textContent = "更名";
      editModeBtn.title = "进入/退出模型方案更名模式";
      editModeBtn.addEventListener("click", function () {
        const store = view.state.store;
        if (!store || !store.ok) {
          showToast((store && store.error) || "方案存储未就绪", true);
          return;
        }
        profileOpMode = profileOpMode === "edit" ? "none" : "edit";
        renderFromPreset({ preserveScroll: true, reposition: false });
      });

      const manageModeBtn = hd.createElement("button");
      manageModeBtn.type = "button";
      manageModeBtn.className = "yd-mini-link";
      manageModeBtn.setAttribute("data-yd-action", "toggle-profile-manage");
      manageModeBtn.textContent = "删除";
      manageModeBtn.title = "进入/退出模型方案删除模式";
      manageModeBtn.addEventListener("click", function () {
        const store = view.state.store;
        if (!store || !store.ok) {
          showToast((store && store.error) || "方案存储未就绪", true);
          return;
        }
        profileOpMode = profileOpMode === "delete" ? "none" : "delete";
        renderFromPreset({ preserveScroll: true, reposition: false });
      });

      const profHeadRow = buildHelpHead(
        profSec,
        "模型方案",
        "profiles",
        "",
        [editModeBtn, manageModeBtn],
        {
          getContext: function () {
            return {
              kind: "profiles",
              title: "模型方案",
              store: view.state.store,
              activeProfile: view.state.activeProfile,
            };
          },
        }
      );
      if (profHeadRow) profHeadRow.setAttribute("data-yd-param-head", "true");

      const storeErrEl = hd.createElement("div");
      storeErrEl.className = "yd-error-banner";
      storeErrEl.setAttribute("data-yd-global-store-error", "true");
      storeErrEl.style.display = "none";
      profSec.appendChild(storeErrEl);

      const chipsWrap = hd.createElement("div");
      chipsWrap.className = "yd-chips yd-sec-body";

      const addBtn = hd.createElement("button");
      addBtn.type = "button";
      addBtn.className = "yd-chip is-add";
      addBtn.setAttribute("data-yd-action", "add-custom-profile");
      addBtn.textContent = "自定义 +";
      addBtn.title = "将当前生成参数另存为模型方案（写入酒馆存储，跨版本共享）";
      addBtn.addEventListener("click", function () {
        const store = view.state.store;
        if (!store || !store.ok) {
          showToast((store && store.error) || "方案存储未就绪", true);
          return;
        }
        profileOpMode = "none";
        openParamProfileModal({ mode: "create", settings: view.state.cur });
      });
      chipsWrap.appendChild(addBtn);
      profSec.appendChild(chipsWrap);
      body.appendChild(profSec);

      // 2. 推理参数
      const effortChips = hd.createElement("div");
      effortChips.className = "yd-effort-grid";
      [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS).forEach(function (opt) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-chip";
        btn.setAttribute("data-yd-effort", opt.value);
        btn.textContent = opt.label;
        btn.addEventListener("click", function () {
          if (view.state.cur && view.state.cur.reasoning_effort === opt.value) return;
          commitPatch({ reasoning_effort: opt.value }, "思考深度已设为 " + opt.value);
        });
        view.effortBtns[opt.value] = btn;
      });

      renderSection("推理参数", function (card) {
        const effortRow = hd.createElement("div");
        effortRow.className = "yd-param-row";
        const effortTop = hd.createElement("div");
        effortTop.className = "yd-param-top";
        const effortLabel = hd.createElement("span");
        effortLabel.className = "yd-param-label";
        effortLabel.textContent = "思考深度";
        effortTop.appendChild(effortLabel);
        effortRow.appendChild(effortTop);
        effortRow.appendChild(effortChips);
        card.appendChild(effortRow);

        function buildBudgetRow(labelText, key, quickList) {
          const row = hd.createElement("div");
          row.className = "yd-param-row";
          const top = hd.createElement("div");
          top.className = "yd-param-inline-num";
          const lbl = hd.createElement("span");
          lbl.className = "yd-param-label";
          lbl.textContent = labelText;
          const numInput = createNumericInput(key, labelText, function () {
            const cur = view.state.cur;
            const nextVal = normalizeParamValue(key, numInput.value, cur[key]);
            numInput.value = String(nextVal);
            if (nextVal !== cur[key]) {
              const patch = {};
              patch[key] = nextVal;
              commitPatch(patch);
            }
          });
          top.appendChild(lbl);
          top.appendChild(numInput);
          row.appendChild(top);

          const quickChips = hd.createElement("div");
          quickChips.className = "yd-quick-grid";
          quickList.forEach(function (q) {
            const btn = hd.createElement("button");
            btn.type = "button";
            btn.className = "yd-chip";
            btn.setAttribute("data-yd-param-quick", key + ":" + q.value);
            btn.textContent = q.label;
            btn.addEventListener("click", function () {
              if (view.state.cur && view.state.cur[key] === q.value) return;
              const patch = {};
              patch[key] = q.value;
              commitPatch(patch);
            });
            quickChips.appendChild(btn);
            view.quickBindings.push({ key: key, value: q.value, btn: btn });
          });
          row.appendChild(quickChips);
          card.appendChild(row);
        }

        buildBudgetRow("最大回复长度（tokens）", "max_completion_tokens", [
          { value: 8192, label: "8192" },
          { value: 16384, label: "16384" },
          { value: 32768, label: "32768" },
          { value: 65536, label: "65536" },
        ]);
        buildBudgetRow("最大上下文长度（tokens）", "max_context", [
          { value: 200000, label: "200K" },
          { value: 500000, label: "500K" },
          { value: 1000000, label: "1M" },
          { value: 2000000, label: "2M" },
        ]);

        [
          { key: "request_thoughts", label: "返回思考内容" },
          { key: "should_stream", label: "流式输出" },
        ].forEach(function (sw) {
          const row = hd.createElement("div");
          row.className = "yd-param-switch-row";
          const lbl = hd.createElement("span");
          lbl.className = "yd-param-label";
          lbl.textContent = sw.label;
          const swBtn = hd.createElement("button");
          swBtn.type = "button";
          swBtn.className = "yd-switch";
          swBtn.setAttribute("role", "switch");
          swBtn.setAttribute("aria-label", sw.label);
          swBtn.setAttribute("data-yd-param", sw.key);
          const thumb = hd.createElement("span");
          thumb.className = "yd-switch-thumb";
          swBtn.appendChild(thumb);
          swBtn.addEventListener("click", function () {
            const patch = {};
            patch[sw.key] = !(view.state.cur && view.state.cur[sw.key]);
            commitPatch(patch);
          });
          row.appendChild(lbl);
          row.appendChild(swBtn);
          card.appendChild(row);
          view.switchBindings.push({ key: sw.key, btn: swBtn });
        });
      }, "yd-param-card", "budget", {
        headOpts: {
          getContext: function () {
            return { kind: "budget", title: "推理参数", cur: view.state.cur };
          },
        },
      });

      // 3. 核心采样
      renderSection("核心采样", function (card) {
        function buildSliderRow(labelText, key, sliderStep) {
          const bounds = PARAM_BOUNDS[key];
          const row = hd.createElement("div");
          row.className = "yd-param-row";

          const top = hd.createElement("div");
          top.className = "yd-param-top";
          const lbl = hd.createElement("span");
          lbl.className = "yd-param-label";
          lbl.textContent = labelText;
          top.appendChild(lbl);
          row.appendChild(top);

          const wrap = hd.createElement("div");
          wrap.className = "yd-param-slider-wrap";

          const slider = hd.createElement("input");
          slider.type = "range";
          slider.className = "yd-range";
          slider.min = String(bounds.min);
          slider.max = String(bounds.max);
          slider.step = String(sliderStep);
          slider.setAttribute("data-yd-slider", key);
          slider.setAttribute("aria-label", labelText);

          const numInput = createNumericInput(key, labelText + " 数值", function () {
            const cur = view.state.cur;
            const nextVal = normalizeParamValue(key, numInput.value, cur[key]);
            numInput.value = String(nextVal);
            slider.value = String(nextVal);
            syncSliderPct(slider, nextVal, bounds);
            if (Math.abs(nextVal - cur[key]) > 1e-4) {
              const patch = {};
              patch[key] = nextVal;
              commitPatch(patch);
            }
          });

          slider.addEventListener("input", function () {
            numInput.value = slider.value;
            syncSliderPct(slider, slider.value, bounds);
          });
          slider.addEventListener("change", function () {
            const cur = view.state.cur;
            const nextVal = normalizeParamValue(key, slider.value, cur[key]);
            slider.value = String(nextVal);
            numInput.value = String(nextVal);
            syncSliderPct(slider, nextVal, bounds);
            if (Math.abs(nextVal - cur[key]) > 1e-4) {
              const patch = {};
              patch[key] = nextVal;
              commitPatch(patch);
            }
          });

          view.sliderBindings.push({ key: key, slider: slider, bounds: bounds });
          wrap.appendChild(slider);
          wrap.appendChild(numInput);
          row.appendChild(wrap);
          card.appendChild(row);
        }

        buildSliderRow("温度 (Temperature)", "temperature", 0.05);
        buildSliderRow("Top-P", "top_p", 0.01);
      }, "yd-param-card", "sampling", {
        headOpts: {
          getContext: function () {
            return { kind: "sampling", title: "核心采样", cur: view.state.cur };
          },
        },
      });

      // 4. 高级采样与惩罚
      const advSec = hd.createElement("div");
      advSec.className = "yd-sec";
      advSec.setAttribute("data-yd-section", "param-advanced");

      const zeroBtn = hd.createElement("button");
      zeroBtn.type = "button";
      zeroBtn.className = "yd-mini-link";
      zeroBtn.setAttribute("data-yd-action", "zero-penalties");
      zeroBtn.textContent = "清零惩罚项";
      zeroBtn.title = "清空惩罚与次级采样参数（保留温度/Top-P）";
      zeroBtn.addEventListener("click", function () {
        const st = view.state;
        const targetSyncId = (st.store && st.store.ok && st.activeProfile) ? st.activeProfile.id : "";
        applyPresetAndProfileSync(function (p) {
          zeroSamplingPenalties(p);
        }, targetSyncId, Boolean(targetSyncId), "已清零惩罚与次级采样参数");
      });

      buildHelpHead(advSec, "高级采样与惩罚", "advanced", "", [zeroBtn], {
        getContext: function () {
          return { kind: "advanced", title: "高级采样与惩罚", cur: view.state.cur };
        },
      });

      const advCard = hd.createElement("div");
      advCard.className = "yd-param-card";
      const advGrid = hd.createElement("div");
      advGrid.className = "yd-param-grid2";
      [
        { key: "top_k", label: "Top-K" },
        { key: "min_p", label: "Min-P" },
        { key: "top_a", label: "Top-A" },
        { key: "frequency_penalty", label: "频率惩罚" },
        { key: "presence_penalty", label: "存在惩罚" },
        { key: "repetition_penalty", label: "重复惩罚" },
      ].forEach(function (field) {
        const cell = hd.createElement("div");
        cell.className = "yd-param-field";
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = field.label;
        const inp = createNumericInput(field.key, field.label, function () {
          const cur = view.state.cur;
          const nextVal = normalizeParamValue(field.key, inp.value, cur[field.key]);
          inp.value = String(nextVal);
          if (Math.abs(nextVal - cur[field.key]) > 1e-4) {
            const patch = {};
            patch[field.key] = nextVal;
            commitPatch(patch);
          }
        });
        cell.appendChild(lbl);
        cell.appendChild(inp);
        advGrid.appendChild(cell);
      });
      advCard.appendChild(advGrid);
      advSec.appendChild(advCard);
      body.appendChild(advSec);

      view.editModeBtn = editModeBtn;
      view.manageModeBtn = manageModeBtn;
      view.storeErrEl = storeErrEl;
      view.chipsWrap = chipsWrap;
      view.addBtn = addBtn;
      view.effortChips = effortChips;
      view.syncSliderPct = syncSliderPct;
      return view;
    }

    function createProfileChipRec(prof, view) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-chip";
      btn.setAttribute("data-yd-profile", prof.id);
      const labelNode = hd.createTextNode(prof.label);
      btn.appendChild(labelNode);
      const rec = { btn: btn, labelNode: labelNode, prof: prof, badgeKey: "" };

      btn.addEventListener("click", async function () {
        const liveProf = rec.prof;
        const store = view.state.store;
        if (!store || !store.ok) {
          showToast((store && store.error) || "方案存储未就绪", true);
          return;
        }
        if (profileOpMode === "edit") {
          openParamProfileModal({ mode: "rename", profile: liveProf, settings: view.state.cur });
          return;
        }
        if (profileOpMode === "delete") {
          openConfirmModal({
            title: "确认删除模型方案",
            message: "确认删除模型方案「" + liveProf.label + "」？该操作会将其从酒馆全局存储中移除（可在「助手设置」随时恢复默认方案），不影响当前已写入预设的参数值。",
            confirmLabel: "确认删除",
            cancelLabel: "取消",
            danger: true,
            onConfirm: async function () {
              const out = await mutateGlobalProfileStore(function (profiles, curActiveId) {
                const res = deleteParamProfile(profiles, liveProf.id);
                if (!res.ok) throw new Error("未找到目标模型方案");
                return {
                  profiles: res.profiles,
                  activeId: curActiveId === liveProf.id ? "" : curActiveId,
                };
              });
              if (out && out.profiles && out.profiles.length === 0) {
                profileOpMode = "none";
              }
              if (cleaned) return;
              await renderFromPreset({ preserveScroll: true, reposition: false });
              showToast("已删除模型方案「" + liveProf.label + "」");
            },
          });
          return;
        }
        profileOpMode = "none";
        try {
          const out = await mutateGlobalProfileStore(function (profiles) {
            return { profiles: profiles, activeId: liveProf.id };
          });
          const latestProfiles = out && Array.isArray(out.profiles) ? out.profiles : store.profiles;
          await mutatePreset(function (p) {
            applyParamProfile(p, liveProf.id, latestProfiles);
          }, "已应用「" + liveProf.label + "」参数方案");
        } catch (err) {
          showToast(err && err.message ? err.message : String(err), true);
        }
      });

      return rec;
    }

    function syncProfileChipBtn(rec, prof, isActive, opMode) {
      rec.prof = prof;
      if (rec.labelNode.nodeValue !== prof.label) {
        rec.labelNode.nodeValue = prof.label;
      }
      rec.btn.classList.toggle("is-active", Boolean(isActive));
      rec.btn.classList.toggle("is-edit-mode", opMode === "edit");
      rec.btn.classList.toggle("is-delete-mode", opMode === "delete");

      if (rec.badgeKey !== opMode) {
        while (rec.labelNode.nextSibling) {
          rec.btn.removeChild(rec.labelNode.nextSibling);
        }
        if (opMode === "delete") {
          const xEl = hd.createElement("span");
          xEl.className = "yd-chip-badge-x";
          xEl.setAttribute("aria-hidden", "true");
          xEl.textContent = "×";
          rec.btn.appendChild(xEl);
        } else if (opMode === "edit") {
          const editBadge = hd.createElement("span");
          editBadge.className = "yd-chip-badge-edit";
          editBadge.setAttribute("aria-hidden", "true");
          editBadge.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
            fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
          rec.btn.appendChild(editBadge);
        }
        rec.badgeKey = opMode;
      }

      if (opMode === "delete") {
        rec.btn.setAttribute("aria-label", "删除模型方案 " + prof.label);
        rec.btn.title = "点击删除「" + prof.label + "」";
      } else if (opMode === "edit") {
        rec.btn.setAttribute("aria-label", "重命名模型方案 " + prof.label);
        rec.btn.title = "点击重命名「" + prof.label + "」";
      } else {
        rec.btn.removeAttribute("aria-label");
        if (rec.btn.title) rec.btn.removeAttribute("title");
      }
    }

    function renderParamsTab(preset) {
      if (!paramsView) {
        paramsView = createParamsView();
      }
      const view = paramsView;
      const cur = readPresetSettings(preset);
      const store = readGlobalProfileStore();
      const activeProfile = store.ok ? resolveActiveParamProfile(cur, store.profiles, store.activeId) : null;
      if (!store.ok || !store.profiles.length) {
        profileOpMode = "none";
      }
      const prevCur = view.prevCur;
      view.state = { cur: cur, store: store, activeProfile: activeProfile };

      view.editModeBtn.classList.toggle("is-active", profileOpMode === "edit");
      view.editModeBtn.setAttribute("aria-pressed", String(profileOpMode === "edit"));
      view.manageModeBtn.classList.toggle("is-danger-active", profileOpMode === "delete");
      view.manageModeBtn.setAttribute("aria-pressed", String(profileOpMode === "delete"));

      if (!store.ok) {
        view.storeErrEl.textContent = store.error + "（模型方案仅保存在酒馆助手全局存储，请先安装或启用酒馆助手）";
        view.storeErrEl.style.display = "";
      } else {
        view.storeErrEl.style.display = "none";
      }

      const nextProfileRecs = {};
      const desiredProfileBtns = [];
      store.profiles.forEach(function (prof) {
        const rec = view.profileRecs[prof.id] || createProfileChipRec(prof, view);
        const isActive = Boolean(store.ok && activeProfile && activeProfile.id === prof.id);
        syncProfileChipBtn(rec, prof, isActive, profileOpMode);
        nextProfileRecs[prof.id] = rec;
        desiredProfileBtns.push(rec.btn);
      });
      view.profileRecs = nextProfileRecs;
      syncChildSequence(view.chipsWrap, desiredProfileBtns, null, view.addBtn);

      const hasMin = cur.reasoning_effort === "min";
      const effortOpts = hasMin
        ? [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS)
        : REASONING_EFFORT_OPTIONS;
      view.effortChips.classList.toggle("has-min", hasMin);
      const desiredEffortBtns = effortOpts.map(function (opt) {
        const btn = view.effortBtns[opt.value];
        btn.classList.toggle("is-active", cur.reasoning_effort === opt.value);
        return btn;
      });
      syncChildSequence(view.effortChips, desiredEffortBtns, null, null);
      if (!hasMin && view.effortBtns.min) {
        view.effortBtns.min.classList.remove("is-active");
      }

      view.numBindings.forEach(function (b) {
        const nextStr = String(cur[b.key]);
        const valueChanged = !prevCur || prevCur[b.key] !== cur[b.key];
        if ((valueChanged || hd.activeElement !== b.inp) && b.inp.value !== nextStr) {
          b.inp.value = nextStr;
        }
      });

      view.sliderBindings.forEach(function (b) {
        const nextStr = String(cur[b.key]);
        const valueChanged = !prevCur || prevCur[b.key] !== cur[b.key];
        if (valueChanged || hd.activeElement !== b.slider) {
          if (b.slider.value !== nextStr) b.slider.value = nextStr;
          view.syncSliderPct(b.slider, cur[b.key], b.bounds);
        }
      });

      view.quickBindings.forEach(function (b) {
        b.btn.classList.toggle("is-active", cur[b.key] === b.value);
      });

      view.switchBindings.forEach(function (b) {
        const on = Boolean(cur[b.key]);
        b.btn.classList.toggle("is-checked", on);
        b.btn.setAttribute("aria-checked", String(on));
      });

      view.prevCur = cur;
    }

    function createEditorField(labelText, controlEl, hintText) {
      const f = hd.createElement("div");
      f.className = "yd-field";
      const lbl = hd.createElement("label");
      lbl.className = "yd-field-label";
      lbl.textContent = labelText;
      f.appendChild(lbl);
      f.appendChild(controlEl);
      if (hintText) {
        const hint = hd.createElement("div");
        hint.className = "yd-field-hint";
        hint.textContent = hintText;
        f.appendChild(hint);
      }
      return f;
    }

    function createModalShell(opts) {
      const prevFocus = hd.activeElement;
      const backdrop = hd.createElement("div");
      backdrop.className = "yd-modal-backdrop" + (opts.isConfirm ? " is-confirm" : "");
      backdrop.setAttribute("data-yd-modal", opts.modalKey || "modal");

      const modal = hd.createElement("div");
      modal.className = "yd-modal" + (opts.isConfirm ? " is-confirm" : "");
      modal.setAttribute("role", opts.role || "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.tabIndex = -1;

      const head = hd.createElement("div");
      head.className = "yd-modal-head";
      const titleEl = hd.createElement("div");
      titleEl.className = "yd-modal-title";
      titleEl.textContent = opts.title || "";
      const closeX = hd.createElement("button");
      closeX.type = "button";
      closeX.className = "yd-icon-btn is-icon-only";
      closeX.appendChild(createStrokeIcon(ICON_SPECS.close));
      closeX.title = "关闭";
      closeX.setAttribute("aria-label", "关闭弹窗");
      head.appendChild(titleEl);
      head.appendChild(closeX);

      const modalBody = hd.createElement("div");
      modalBody.className = "yd-modal-body";
      const foot = hd.createElement("div");
      foot.className = "yd-modal-foot";

      modal.appendChild(head);
      modal.appendChild(modalBody);
      modal.appendChild(foot);
      backdrop.appendChild(modal);

      let closed = false;
      function close() {
        if (closed) return;
        closed = true;
        backdrop.remove();
        if (typeof opts.onClose === "function") opts.onClose();
        if (prevFocus && typeof prevFocus.focus === "function" && hd.contains(prevFocus)) {
          try { prevFocus.focus({ preventScroll: true }); } catch (e) { try { prevFocus.focus(); } catch (_) {} }
        }
      }

      closeX.addEventListener("click", close);
      backdrop.addEventListener("click", function (ev) {
        if (ev.target === backdrop) close();
      });

      rootEl.appendChild(backdrop);
      return {
        backdrop: backdrop,
        modal: modal,
        body: modalBody,
        foot: foot,
        close: close,
        focusEl: function (el) {
          setTimeout(function () {
            if (!closed && el && typeof el.focus === "function") {
              try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (_) {} }
            }
          }, 0);
        },
      };
    }

    function closeConfirmModal() {
      if (activeConfirmModal) activeConfirmModal.close();
    }

    function closeRegexModal() {
      if (activeRegexModal) activeRegexModal.close();
    }

    function closeMemoryModal() {
      if (activeMemoryModal) activeMemoryModal.close();
    }

    function closeParamProfileModal() {
      if (activeParamProfileModal) activeParamProfileModal.close();
    }

    function openParamProfileModal(opts) {
      closeHelpPopover();
      closeParamProfileModal();
      const options = opts || {};
      const isRename = options.mode === "rename" && options.profile;
      const targetProf = options.profile || null;
      const curSettings = options.settings || DEFAULT_PARAM_SETTINGS;

      const shell = createModalShell({
        title: isRename ? ("重命名方案：" + targetProf.label) : "新增自定义模型方案",
        role: "dialog",
        modalKey: "param-profile",
        isConfirm: true,
        onClose: function () {
          if (activeParamProfileModal === controller) activeParamProfileModal = null;
        },
      });

      const errBanner = hd.createElement("div");
      errBanner.className = "yd-error-banner";
      errBanner.setAttribute("data-yd-profile-error", "true");
      errBanner.style.display = "none";
      shell.body.appendChild(errBanner);

      const card = hd.createElement("div");
      card.className = "yd-param-card";

      const nameInput = hd.createElement("input");
      nameInput.type = "text";
      nameInput.className = "yd-input";
      nameInput.maxLength = MAX_PARAM_PROFILE_NAME_LEN;
      nameInput.value = isRename ? targetProf.label : "";
      nameInput.placeholder = "例如：我的长文慢节奏";
      nameInput.setAttribute("data-yd-profile-name-input", "true");
      card.appendChild(createEditorField(
        "方案名称",
        nameInput,
        isRename
          ? "仅修改方案显示名称，已绑定参数与生效状态保持不变。"
          : ("当前快照：" + formatParamProfileSummary({ settings: curSettings }) + "（保存至酒馆助手全局存储，跨预设版本共享）")
      ));
      shell.body.appendChild(card);

      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-chip";
      cancelBtn.setAttribute("data-yd-action", "profile-modal-cancel");
      cancelBtn.textContent = "取消";
      cancelBtn.addEventListener("click", shell.close);

      const okBtn = hd.createElement("button");
      okBtn.type = "button";
      okBtn.className = "yd-btn-primary";
      okBtn.setAttribute("data-yd-action", "profile-modal-save");
      okBtn.textContent = isRename ? "保存名称" : "保存方案";

      let submitting = false;
      async function submit() {
        if (submitting) return;
        submitting = true;
        okBtn.disabled = true;
        errBanner.style.display = "none";
        errBanner.textContent = "";
        try {
          const out = await mutateGlobalProfileStore(function (profiles, curActive) {
            const res = isRename
              ? updateParamProfile(profiles, targetProf.id, { label: nameInput.value })
              : createParamProfile(profiles, nameInput.value, curSettings);
            if (!res.ok) {
              throw new Error(res.error || "保存失败");
            }
            return {
              profile: res.profile,
              profiles: res.profiles,
              activeId: isRename ? curActive : res.profile.id,
            };
          });
          if (isRename) profileOpMode = "none";
          shell.close();
          if (cleaned) return;
          await renderFromPreset({ preserveScroll: true, reposition: false });
          const savedLabel = out && out.profile ? out.profile.label : nameInput.value.trim();
          showToast(isRename ? ("已重命名为「" + savedLabel + "」") : ("已保存模型方案「" + savedLabel + "」"));
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          errBanner.textContent = msg;
          errBanner.style.display = "block";
          showToast(msg, true);
        } finally {
          submitting = false;
          okBtn.disabled = false;
        }
      }

      okBtn.addEventListener("click", submit);
      nameInput.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submit();
        }
      });

      rightBtns.appendChild(cancelBtn);
      rightBtns.appendChild(okBtn);
      shell.foot.appendChild(rightBtns);

      const controller = { close: shell.close };
      activeParamProfileModal = controller;
      shell.focusEl(nameInput);
      return controller;
    }

    function openConfirmModal(opts) {
      closeHelpPopover();
      closeConfirmModal();
      const shell = createModalShell({
        title: opts.title || "请确认操作",
        role: "alertdialog",
        modalKey: "confirm",
        isConfirm: true,
        onClose: function () {
          if (activeConfirmModal === controller) activeConfirmModal = null;
        },
      });

      const msgEl = hd.createElement("div");
      msgEl.className = "yd-confirm-msg";
      msgEl.textContent = opts.message || "";
      shell.body.appendChild(msgEl);

      const errBanner = hd.createElement("div");
      errBanner.className = "yd-error-banner";
      errBanner.setAttribute("data-yd-confirm-error", "true");
      errBanner.style.display = "none";
      shell.body.appendChild(errBanner);

      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-chip";
      cancelBtn.setAttribute("data-yd-action", "confirm-cancel");
      cancelBtn.textContent = opts.cancelLabel || "取消";
      cancelBtn.addEventListener("click", shell.close);

      const okBtn = hd.createElement("button");
      okBtn.type = "button";
      okBtn.className = opts.danger ? "yd-btn-danger" : "yd-btn-primary";
      okBtn.setAttribute("data-yd-action", "confirm-ok");
      okBtn.textContent = opts.confirmLabel || "确认";
      okBtn.addEventListener("click", async function () {
        if (okBtn.disabled) return;
        okBtn.disabled = true;
        cancelBtn.disabled = true;
        errBanner.style.display = "none";
        errBanner.textContent = "";
        try {
          if (typeof opts.onConfirm === "function") await opts.onConfirm();
          shell.close();
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          errBanner.textContent = msg;
          errBanner.style.display = "block";
          showToast(msg, true);
          okBtn.disabled = false;
          cancelBtn.disabled = false;
        }
      });

      rightBtns.appendChild(cancelBtn);
      rightBtns.appendChild(okBtn);
      shell.foot.appendChild(rightBtns);

      const controller = { close: shell.close };
      activeConfirmModal = controller;
      shell.focusEl(cancelBtn);
      return controller;
    }

    async function executeDeleteRegex(target) {
      let deletedLive = false;
      let deletedPreset = false;
      await syncRegexChange({
        tavernUpdater: function (list) {
          if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
          deletedLive = findRegexTargetIndices(list, target).length > 0;
          return deleteRegexFromTavernList(list, target);
        },
        presetUpdater: function (preset) {
          deletedPreset = deleteRegexFromPreset(preset, target);
        },
      });
      if (!deletedLive && !deletedPreset) {
        throw new Error("未在酒馆或预设中找到目标正则「" + target.name + "」");
      }
      if (cleaned) return;
      if (activeRegexModal && activeRegexModal.matchesTarget(target)) {
        closeRegexModal();
      }
      await renderFromPreset({ preserveScroll: true, reposition: false });
      showToast("已删除正则：" + formatRegexLabel(target.name));
    }

    function openRegexDeleteConfirm(target) {
      const label = formatRegexLabel(target.name);
      openConfirmModal({
        title: "确认删除正则",
        message: "确认删除正则「" + label + "」？删除后将同步从酒馆列表与当前预设移除，需重新导入预设才能恢复。",
        confirmLabel: "确认删除",
        cancelLabel: "取消",
        danger: true,
        onConfirm: function () {
          return executeDeleteRegex(target);
        },
      });
    }

    function openRegexModal(rx) {
      closeHelpPopover();
      closeRegexModal();
      const isNew = !rx;
      const target = rx ? { id: rx.id, presetId: rx.presetId || rx.id, name: rx.name } : null;
      const d = rx ? {
        id: rx.id,
        presetId: rx.presetId || rx.id,
        name: rx.name || "",
        enabled: rx.enabled !== false,
        findRegex: rx.findRegex || "",
        replaceString: rx.replaceString || "",
        trimStringsText: (Array.isArray(rx.trimStrings) ? rx.trimStrings : []).join("\n"),
        placement: Array.isArray(rx.placement) ? rx.placement.slice() : [],
        markdownOnly: Boolean(rx.markdownOnly),
        promptOnly: Boolean(rx.promptOnly),
        runOnEdit: typeof rx.runOnEdit === "boolean" ? rx.runOnEdit : true,
        substituteRegex: normalizeSubstituteRegex(rx.substituteRegex),
        minDepth: (typeof rx.minDepth === "number" && isFinite(rx.minDepth)) ? String(rx.minDepth) : "",
        maxDepth: (typeof rx.maxDepth === "number" && isFinite(rx.maxDepth)) ? String(rx.maxDepth) : "",
      } : {
        id: "",
        presetId: "",
        name: "",
        enabled: true,
        findRegex: "",
        replaceString: "",
        trimStringsText: "",
        placement: [2],
        markdownOnly: true,
        promptOnly: false,
        runOnEdit: true,
        substituteRegex: 0,
        minDepth: "",
        maxDepth: "",
      };

      const shell = createModalShell({
        title: isNew ? "新建正则规则" : ("编辑正则：" + formatRegexLabel(target.name)),
        role: "dialog",
        modalKey: "regex-editor",
        onClose: function () {
          if (activeRegexModal === controller) activeRegexModal = null;
        },
      });
      const modalBody = shell.body;

      const errBanner = hd.createElement("div");
      errBanner.className = "yd-error-banner";
      errBanner.setAttribute("data-yd-regex-error", "true");
      errBanner.style.display = "none";
      modalBody.appendChild(errBanner);

      function setModalError(msg) {
        errBanner.textContent = msg || "";
        errBanner.style.display = msg ? "block" : "none";
        if (msg) {
          modalBody.scrollTop = 0;
          showToast(msg, true);
        }
      }

      // Card 1: 基础规则
      const baseCard = hd.createElement("div");
      baseCard.className = "yd-param-card";

      const nameInput = hd.createElement("input");
      nameInput.type = "text";
      nameInput.className = "yd-input";
      nameInput.value = d.name;
      nameInput.placeholder = "例如：[美化] 自定义卡片 或 [历史清洗] 清理规则";
      nameInput.setAttribute("data-yd-rx-field", "name");
      nameInput.addEventListener("input", function () { d.name = nameInput.value; });
      baseCard.appendChild(createEditorField("规则名称", nameInput));

      baseCard.appendChild(createCheckOption({
        label: "启用规则",
        checked: d.enabled,
        attrs: { "data-yd-rx-field": "enabled" },
        onChange: function (checked) { d.enabled = checked; },
      }));

      [
        {
          label: "正则表达式",
          key: "findRegex",
          rows: 3,
          placeholder: "/<example>([\\s\\S]*?)<\\/example>/gi",
          hint: "格式需为 /pattern/flags；保存时自动检查 RegExp 语法。",
        },
        {
          label: "替换为",
          key: "replaceString",
          rows: 2,
          placeholder: "留空则直接剔除命中文本",
          hint: "支持 {{match}} 与捕获组 $1；留空即删除命中内容。",
        },
        {
          label: "修剪排除词",
          key: "trimStringsText",
          attrField: "trimStrings",
          rows: 2,
          placeholder: "每行一条需要从匹配中剥离的片段",
          hint: "每行一条；执行替换前先从匹配结果中剥离这些片段。",
        },
      ].forEach(function (spec) {
        const ta = hd.createElement("textarea");
        ta.className = "yd-textarea";
        ta.rows = spec.rows;
        ta.value = d[spec.key];
        ta.placeholder = spec.placeholder;
        ta.setAttribute("data-yd-rx-field", spec.attrField || spec.key);
        ta.addEventListener("input", function () { d[spec.key] = ta.value; });
        baseCard.appendChild(createEditorField(spec.label, ta, spec.hint));
      });
      modalBody.appendChild(baseCard);

      // Card 2: 适用来源 & 替换方式
      const scopeCard = hd.createElement("div");
      scopeCard.className = "yd-param-card";

      const srcGrid = hd.createElement("div");
      srcGrid.className = "yd-check-grid";
      REGEX_PLACEMENT_OPTIONS.forEach(function (opt) {
        srcGrid.appendChild(createCheckOption({
          label: opt.label,
          checked: d.placement.indexOf(opt.value) !== -1,
          attrs: { "data-yd-rx-placement": opt.value },
          onChange: function (checked) {
            const next = d.placement.filter(function (v) { return v !== opt.value; });
            if (checked) next.push(opt.value);
            d.placement = next;
          },
        }));
      });
      scopeCard.appendChild(createEditorField("适用来源", srcGrid));

      const modeGrid = hd.createElement("div");
      modeGrid.className = "yd-check-grid";
      [
        { key: "markdownOnly", label: "仅影响显示" },
        { key: "promptOnly", label: "仅影响提示词" },
      ].forEach(function (opt) {
        modeGrid.appendChild(createCheckOption({
          label: opt.label,
          checked: d[opt.key],
          attrs: { "data-yd-rx-field": opt.key },
          onChange: function (checked) { d[opt.key] = checked; },
        }));
      });
      scopeCard.appendChild(createEditorField(
        "替换方式",
        modeGrid,
        "都不勾选则直接改写并写入存档；勾选任意项则仅在对应阶段生效、不改存档。"
      ));
      modalBody.appendChild(scopeCard);

      // Card 3: 触发与深度
      const triggerCard = hd.createElement("div");
      triggerCard.className = "yd-param-card";

      triggerCard.appendChild(createCheckOption({
        label: "编辑消息时运行",
        checked: d.runOnEdit,
        attrs: { "data-yd-rx-field": "runOnEdit" },
        onChange: function (checked) { d.runOnEdit = checked; },
      }));

      const subSelect = hd.createElement("select");
      subSelect.className = "yd-select";
      subSelect.setAttribute("data-yd-rx-field", "substituteRegex");
      REGEX_SUBSTITUTE_OPTIONS.forEach(function (opt) {
        const op = hd.createElement("option");
        op.value = String(opt.value);
        op.textContent = opt.label;
        if (normalizeSubstituteRegex(d.substituteRegex) === opt.value) op.selected = true;
        subSelect.appendChild(op);
      });
      subSelect.addEventListener("change", function () {
        d.substituteRegex = normalizeSubstituteRegex(subSelect.value);
      });
      triggerCard.appendChild(createEditorField("正则内宏展开", subSelect, "预设保存为 0 / 1 / 2；酒馆扩展实时列表不含该字段时仅同步至预设。"));

      const depthGrid = hd.createElement("div");
      depthGrid.className = "yd-param-grid2";
      [
        { label: "起始深度 (minDepth)", key: "minDepth" },
        { label: "截止深度 (maxDepth)", key: "maxDepth" },
      ].forEach(function (spec) {
        const cell = hd.createElement("div");
        cell.className = "yd-field";
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = spec.label;
        const inp = hd.createElement("input");
        inp.type = "number";
        inp.min = "0";
        inp.step = "1";
        inp.className = "yd-input";
        inp.placeholder = "不限";
        inp.value = d[spec.key];
        inp.setAttribute("data-yd-rx-field", spec.key);
        inp.setAttribute("aria-label", spec.label);
        inp.addEventListener("input", function () { d[spec.key] = inp.value; });
        cell.appendChild(lbl);
        cell.appendChild(inp);
        depthGrid.appendChild(cell);
      });
      triggerCard.appendChild(depthGrid);
      const depthHint = hd.createElement("div");
      depthHint.className = "yd-field-hint";
      depthHint.textContent = "0 = 最新消息；如起始深度填 8，即保留最近 8 条、从第 8 层起生效。";
      triggerCard.appendChild(depthHint);
      modalBody.appendChild(triggerCard);

      // Footer actions
      if (!isNew) {
        const delRxBtn = hd.createElement("button");
        delRxBtn.type = "button";
        delRxBtn.className = "yd-btn-danger";
        delRxBtn.setAttribute("data-yd-action", "delete-regex");
        delRxBtn.textContent = "删除";
        delRxBtn.addEventListener("click", function () {
          openRegexDeleteConfirm(target);
        });
        shell.foot.appendChild(delRxBtn);
      }

      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";

      const cancelRxBtn = hd.createElement("button");
      cancelRxBtn.type = "button";
      cancelRxBtn.className = "yd-chip";
      cancelRxBtn.setAttribute("data-yd-action", "cancel-regex");
      cancelRxBtn.textContent = "取消";
      cancelRxBtn.addEventListener("click", shell.close);

      const saveRxBtn = hd.createElement("button");
      saveRxBtn.type = "button";
      saveRxBtn.className = "yd-btn-primary";
      saveRxBtn.setAttribute("data-yd-action", "save-regex");
      saveRxBtn.textContent = "保存";
      saveRxBtn.addEventListener("click", async function () {
        if (saveRxBtn.disabled) return;
        const validated = validateAndBuildRegexPayload(d, target);
        if (!validated.ok) {
          setModalError(validated.error);
          return;
        }
        saveRxBtn.disabled = true;
        try {
          await syncRegexChange({
            tavernUpdater: function (list) {
              return upsertRegexInTavernList(list, validated.data, target);
            },
            presetUpdater: function (preset) {
              upsertRegexInPreset(preset, validated.data, target);
            },
          });
          shell.close();
          if (cleaned) return;
          await renderFromPreset({ preserveScroll: true, reposition: false });
          showToast((isNew ? "已新建正则：" : "已保存正则：") + validated.data.name);
        } catch (err) {
          saveRxBtn.disabled = false;
          setModalError("保存正则失败：" + (err && err.message ? err.message : String(err)));
        }
      });

      rightBtns.appendChild(cancelRxBtn);
      rightBtns.appendChild(saveRxBtn);
      shell.foot.appendChild(rightBtns);

      const controller = {
        close: shell.close,
        matchesTarget: function (t) {
          return Boolean(target && t && ((target.id && t.id === target.id) || (target.presetId && t.presetId === target.presetId) || target.name === t.name));
        },
      };
      activeRegexModal = controller;
      shell.focusEl(nameInput);
      return controller;
    }

    function createRegexView() {
      const toolbar = hd.createElement("div");
      toolbar.className = "yd-rx-toolbar";
      const totalMuted = hd.createElement("span");
      totalMuted.className = "yd-muted";
      const newBtn = hd.createElement("button");
      newBtn.type = "button";
      newBtn.className = "yd-btn-sm";
      newBtn.setAttribute("data-yd-action", "new-regex");
      newBtn.textContent = "+ 新建正则";
      newBtn.addEventListener("click", function () {
        openRegexModal(null);
      });
      toolbar.appendChild(totalMuted);
      toolbar.appendChild(newBtn);

      // 历史清洗分层参数条（摘要分层 + 状态栏保留）
      const paramsBar = hd.createElement("div");
      paramsBar.className = "yd-rx-params-bar";
      paramsBar.setAttribute("data-yd-rx-params-bar", "true");

      function createDepthParamField(labelText, attrName, titleText) {
        const item = hd.createElement("label");
        item.className = "yd-rx-param-item";
        item.title = titleText;
        const lbl = hd.createElement("span");
        lbl.className = "yd-rx-param-label";
        lbl.textContent = labelText;
        const inp = hd.createElement("input");
        inp.type = "number";
        inp.min = "0";
        inp.max = "999";
        inp.step = "1";
        inp.className = "yd-rx-param-input";
        inp.setAttribute("data-yd-rx-param", attrName);
        inp.setAttribute("aria-label", labelText + "（层数）");
        const unit = hd.createElement("span");
        unit.className = "yd-rx-param-unit";
        unit.textContent = "层";
        item.appendChild(lbl);
        item.appendChild(inp);
        item.appendChild(unit);
        return { item: item, inp: inp };
      }

      const summaryField = createDepthParamField(
        "摘要分层",
        "summary-depth",
        "设 X 层：0~(X-1) 层只发正文不发 <summary>，X 层以上只发 <summary>/<recap>/未归档 <notes>（设 0 则全楼层不剥离摘要）"
      );
      const sceneField = createDepthParamField(
        "状态栏保留",
        "scene-depth",
        "保留最近 X 层内的 <scene> 场景状态栏，更早楼层在发给模型前清理"
      );
      paramsBar.appendChild(summaryField.item);
      paramsBar.appendChild(sceneField.item);

      const loadErrEl = hd.createElement("div");
      loadErrEl.className = "yd-error-banner";
      loadErrEl.setAttribute("data-yd-regex-load-error", "true");
      loadErrEl.style.display = "none";

      // 禁词清洗（固定尾部持久区块，保留输入框焦点与内层列表滚动位置）
      const bannedSec = hd.createElement("div");
      bannedSec.className = "yd-sec";
      bannedSec.setAttribute("data-yd-section", "banned-words");

      const resetBtn = hd.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "yd-mini-link";
      resetBtn.setAttribute("data-yd-action", "reset-banned-words");
      resetBtn.textContent = "恢复默认词表";
      resetBtn.title = "将禁词列表恢复为内置 52 条默认词表";
      resetBtn.addEventListener("click", function () {
        mutateBannedWords(function () {
          return {
            words: DEFAULT_BANNED_WORDS,
            toastMsg: "已按词表更新禁词清洗正则（" + DEFAULT_BANNED_WORDS.length + " 条）",
          };
        });
      });

      const bannedHeadRow = buildHelpHead(
        bannedSec,
        "禁词清洗",
        "banned",
        "0 / " + MAX_BANNED_WORDS + " 条",
        [resetBtn],
        {
          getContext: function () {
            return {
              kind: "banned",
              title: "禁词清洗",
              wordCount: viewObj.lastWordCount,
            };
          },
        }
      );
      const bannedCountEl = bannedHeadRow ? bannedHeadRow.querySelector(".yd-sec-count") : null;

      const bannedBody = hd.createElement("div");
      bannedBody.className = "yd-banned-body yd-sec-body";

      const warnEl = hd.createElement("div");
      warnEl.className = "yd-error-banner";
      warnEl.setAttribute("data-yd-banned-missing", "true");
      warnEl.style.display = "none";
      const warnText = hd.createElement("span");
      const restoreActWrap = hd.createElement("div");
      restoreActWrap.className = "yd-error-actions";
      const restoreBtn = hd.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "yd-btn-sm";
      restoreBtn.setAttribute("data-yd-action", "restore-banned-regex");
      restoreBtn.textContent = "快速恢复禁词正则";
      restoreBtn.addEventListener("click", function () {
        quickRestoreBannedRegex();
      });
      restoreActWrap.appendChild(restoreBtn);
      warnEl.appendChild(warnText);
      warnEl.appendChild(restoreActWrap);
      bannedBody.appendChild(warnEl);

      const form = hd.createElement("div");
      form.className = "yd-banned-form";
      const input = hd.createElement("input");
      input.type = "text";
      input.className = "yd-input";
      input.maxLength = MAX_BANNED_WORD_LEN;
      input.placeholder = "输入要剔除的词条（最多 " + MAX_BANNED_WORD_LEN + " 字）...";
      input.setAttribute("data-yd-input", "banned-word");
      input.setAttribute("aria-label", "新增历史禁词");
      const addBtn = hd.createElement("button");
      addBtn.type = "button";
      addBtn.className = "yd-btn-sm";
      addBtn.setAttribute("data-yd-action", "add-banned-word");
      addBtn.textContent = "添加";

      function submitNewWord() {
        const candidate = input.value;
        let accepted = false;
        mutateBannedWords(function (liveWords) {
          const res = addBannedWord(liveWords, candidate);
          if (!res.added) {
            const msgMap = {
              empty: "请输入要剔除的词条",
              too_long: "单个词条最多 " + MAX_BANNED_WORD_LEN + " 字",
              duplicate: "该词条已存在",
              limit: "禁词表最多支持 " + MAX_BANNED_WORDS + " 条",
            };
            return { abort: true, toastMsg: msgMap[res.reason] || "无法添加词条" };
          }
          accepted = true;
          return { words: res.words, toastMsg: "已按词表更新禁词清洗正则" };
        }).then(function () {
          if (accepted && input && input.isConnected) input.value = "";
        });
      }

      addBtn.addEventListener("click", submitNewWord);
      input.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitNewWord();
        }
      });
      form.appendChild(input);
      form.appendChild(addBtn);
      bannedBody.appendChild(form);

      const tagsWrap = hd.createElement("div");
      tagsWrap.className = "yd-banned-tags";
      const emptyTagsEl = hd.createElement("div");
      emptyTagsEl.className = "yd-muted";
      emptyTagsEl.textContent = "当前未配置禁词，发送前不做词条清理。";
      bannedBody.appendChild(tagsWrap);
      bannedSec.appendChild(bannedBody);

      body.appendChild(toolbar);
      body.appendChild(paramsBar);
      body.appendChild(loadErrEl);
      body.appendChild(bannedSec);

      const viewObj = {
        toolbar: toolbar,
        totalMuted: totalMuted,
        paramsBar: paramsBar,
        summaryDepthInput: summaryField.inp,
        sceneDepthInput: sceneField.inp,
        prevDepthCfg: null,
        loadErrEl: loadErrEl,
        lastLoadError: "",
        groupSecs: {},
        bannedSec: bannedSec,
        bannedCountEl: bannedCountEl,
        warnEl: warnEl,
        warnText: warnText,
        tagsWrap: tagsWrap,
        emptyTagsEl: emptyTagsEl,
        tagByWord: {},
        lastWordCount: DEFAULT_BANNED_WORDS.length,
      };

      async function commitDepthChange(kind, rawStr) {
        if (cleaned) return;
        const fallbackDepth = kind === "summary"
          ? ((viewObj.prevDepthCfg && typeof viewObj.prevDepthCfg.summaryDepth === "number") ? viewObj.prevDepthCfg.summaryDepth : DEFAULT_SUMMARY_SPLIT_DEPTH)
          : ((viewObj.prevDepthCfg && typeof viewObj.prevDepthCfg.sceneDepth === "number") ? viewObj.prevDepthCfg.sceneDepth : DEFAULT_SCENE_KEEP_DEPTH);
        let nextDepth;
        try {
          nextDepth = parseDepthInt(rawStr, kind === "summary" ? "摘要分层" : "状态栏保留");
        } catch (err) {
          const inpEl = kind === "summary" ? viewObj.summaryDepthInput : viewObj.sceneDepthInput;
          inpEl.value = String(fallbackDepth);
          showToast(err && err.message ? err.message : String(err), true);
          return;
        }
        if (nextDepth === fallbackDepth) return;
        try {
          await syncRegexChange({
            tavernUpdater: function (list) {
              return kind === "summary"
                ? applySummaryDepthToTavernList(list, nextDepth)
                : applySceneDepthToTavernList(list, nextDepth);
            },
            presetUpdater: function (p) {
              if (kind === "summary") {
                applySummaryDepthToPreset(p, nextDepth);
              } else {
                applySceneDepthToPreset(p, nextDepth);
              }
            },
          });
          if (cleaned) return;
          await renderFromPreset({ preserveScroll: true, reposition: false });
          if (kind === "summary") {
            showToast(nextDepth === 0
              ? "已设为 0 层：关闭近层摘要清理，远层从 0 层起生效"
              : ("已设置摘要分层为 " + nextDepth + " 层（近层 0~" + (nextDepth - 1) + " 发正文，远层 " + nextDepth + "+ 发摘要与总结）"));
          } else {
            showToast("已设置状态栏保留最近 " + nextDepth + " 层");
          }
        } catch (err) {
          const inpEl = kind === "summary" ? viewObj.summaryDepthInput : viewObj.sceneDepthInput;
          inpEl.value = String(fallbackDepth);
          showToast("更新分层参数失败：" + (err && err.message ? err.message : String(err)), true);
        }
      }

      summaryField.inp.addEventListener("change", function () {
        commitDepthChange("summary", summaryField.inp.value);
      });
      summaryField.inp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          summaryField.inp.blur();
        }
      });
      sceneField.inp.addEventListener("change", function () {
        commitDepthChange("scene", sceneField.inp.value);
      });
      sceneField.inp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          sceneField.inp.blur();
        }
      });

      return viewObj;
    }

    function createRegexRowRec(rx, rxKey) {
      const row = hd.createElement("div");
      row.className = "yd-rx-row";
      row.setAttribute("data-yd-regex-id", rxKey);

      const toggleBtn = hd.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "yd-switch";
      toggleBtn.setAttribute("role", "switch");
      toggleBtn.setAttribute("data-yd-regex-toggle", rxKey);
      const thumb = hd.createElement("span");
      thumb.className = "yd-switch-thumb";
      toggleBtn.appendChild(thumb);

      const info = hd.createElement("div");
      info.className = "yd-rx-info";
      info.setAttribute("role", "button");
      info.tabIndex = 0;
      const nameEl = hd.createElement("span");
      nameEl.className = "yd-rx-name";
      const metaEl = hd.createElement("span");
      metaEl.className = "yd-rx-meta";
      info.appendChild(nameEl);
      info.appendChild(metaEl);

      const rowActions = hd.createElement("div");
      rowActions.className = "yd-rx-row-actions";

      const editBtn = hd.createElement("button");
      editBtn.type = "button";
      editBtn.className = "yd-icon-action";
      editBtn.title = "编辑正则";
      editBtn.setAttribute("data-yd-regex-edit", rxKey);
      editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
        fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
      }));

      const delBtn = hd.createElement("button");
      delBtn.type = "button";
      delBtn.className = "yd-icon-action is-danger";
      delBtn.title = "删除正则";
      delBtn.setAttribute("data-yd-regex-del", rxKey);
      delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
        fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
      }));

      rowActions.appendChild(editBtn);
      rowActions.appendChild(delBtn);
      row.appendChild(toggleBtn);
      row.appendChild(info);
      row.appendChild(rowActions);

      const rec = {
        row: row,
        toggleBtn: toggleBtn,
        info: info,
        nameEl: nameEl,
        metaEl: metaEl,
        editBtn: editBtn,
        delBtn: delBtn,
        rx: rx,
      };

      toggleBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        toggleRegexItem(rec.rx);
      });
      info.addEventListener("click", function () {
        toggleRegexItem(rec.rx);
      });
      info.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          toggleRegexItem(rec.rx);
        }
      });
      editBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openRegexModal(rec.rx);
      });
      delBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        const curRx = rec.rx;
        openRegexDeleteConfirm({ id: curRx.id, presetId: curRx.presetId || curRx.id, name: curRx.name });
      });

      return rec;
    }

    function syncRegexRowRec(rec, rx) {
      rec.rx = rx;
      const label = formatRegexLabel(rx.name);
      const summary = formatRegexSummary(rx);
      const enabled = Boolean(rx.enabled);

      rec.row.classList.toggle("is-enabled", enabled);
      if (rec.row.title) {
        rec.row.removeAttribute("title");
      }
      rec.toggleBtn.classList.toggle("is-checked", enabled);
      rec.toggleBtn.setAttribute("aria-checked", String(enabled));
      rec.toggleBtn.setAttribute("aria-label", "启用 " + label);
      rec.info.setAttribute("aria-label", "切换启用 " + label);
      if (rec.nameEl.textContent !== label) rec.nameEl.textContent = label;
      if (rec.metaEl.textContent !== summary) rec.metaEl.textContent = summary;
      rec.editBtn.setAttribute("aria-label", "编辑 " + label);
      rec.delBtn.setAttribute("aria-label", "删除 " + label);
    }

    function renderRegexTab(preset) {
      if (!regexView) {
        regexView = createRegexView();
      }
      const view = regexView;
      const regexApi = resolveRegexApi();
      let liveList = [];
      let regexLoadError = "";
      if (regexApi && regexApi.getTavernRegexes) {
        try {
          const rawRes = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
          if (!Array.isArray(rawRes)) {
            throw new Error("getTavernRegexes 返回非数组结果");
          }
          liveList = rawRes;
        } catch (err) {
          regexLoadError = "读取酒馆实时正则失败：" + (err && err.message ? err.message : String(err));
          if (regexLoadError !== view.lastLoadError) showToast(regexLoadError, true);
        }
      }
      view.lastLoadError = regexLoadError;
      const presetScripts = (preset && preset.extensions && preset.extensions.regex_scripts) || [];
      const merged = mergePresetRegexes(liveList, presetScripts);
      const groups = classifyRegexSections(merged);

      view.totalMuted.textContent = "共 " + merged.length + " 条预设正则";
      const depthCfg = resolveSummaryDepthConfig(merged);
      view.prevDepthCfg = depthCfg;
      if (view.summaryDepthInput) {
        view.summaryDepthInput.disabled = !(depthCfg.nearPresent || depthCfg.farPresent);
        if (hd.activeElement !== view.summaryDepthInput && view.summaryDepthInput.value !== String(depthCfg.summaryDepth)) {
          view.summaryDepthInput.value = String(depthCfg.summaryDepth);
        }
      }
      if (view.sceneDepthInput) {
        view.sceneDepthInput.disabled = !depthCfg.scenePresent;
        if (hd.activeElement !== view.sceneDepthInput && view.sceneDepthInput.value !== String(depthCfg.sceneDepth)) {
          view.sceneDepthInput.value = String(depthCfg.sceneDepth);
        }
      }
      if (regexLoadError) {
        view.loadErrEl.textContent = regexLoadError;
        view.loadErrEl.style.display = "";
      } else {
        view.loadErrEl.style.display = "none";
      }

      const nextGroupSecs = {};
      const desiredGroupEls = [];
      if (!groups.length) {
        let emptySec = view.groupSecs.__empty__;
        if (!emptySec) {
          const sec = hd.createElement("div");
          sec.className = "yd-sec";
          buildHelpHead(sec, "正则状态", null, "", null);
          const wrap = hd.createElement("div");
          wrap.className = "yd-chips yd-sec-body";
          const empty = hd.createElement("div");
          empty.className = "yd-muted";
          empty.textContent = "当前预设未检测到可管理的预设正则条目。";
          wrap.appendChild(empty);
          sec.appendChild(wrap);
          emptySec = { el: sec, wrap: wrap, rows: {} };
        }
        nextGroupSecs.__empty__ = emptySec;
        desiredGroupEls.push(emptySec.el);
      } else {
        groups.forEach(function (grp) {
          const gKey = "grp:" + grp.title;
          let secRec = view.groupSecs[gKey];
          if (!secRec) {
            const sec = hd.createElement("div");
            sec.className = "yd-sec";
            secRec = { el: sec, wrap: null, rows: {}, liveGroup: grp };
            buildHelpHead(sec, grp.title, grp.helpKey || null, "", null, {
              getContext: function () {
                return { kind: "regex", title: grp.title, group: secRec.liveGroup };
              },
            });
            const wrap = hd.createElement("div");
            wrap.className = "yd-rx-list yd-sec-body";
            sec.appendChild(wrap);
            secRec.wrap = wrap;
          } else {
            secRec.liveGroup = grp;
          }
          const nextRows = {};
          const desiredRowEls = [];
          grp.items.forEach(function (rx) {
            const rxKey = rx.id || rx.name;
            const rowRec = secRec.rows[rxKey] || createRegexRowRec(rx, rxKey);
            syncRegexRowRec(rowRec, rx);
            nextRows[rxKey] = rowRec;
            desiredRowEls.push(rowRec.row);
          });
          secRec.rows = nextRows;
          syncChildSequence(secRec.wrap, desiredRowEls, null, null);
          nextGroupSecs[gKey] = secRec;
          desiredGroupEls.push(secRec.el);
        });
      }
      view.groupSecs = nextGroupSecs;
      syncChildSequence(body, desiredGroupEls, view.loadErrEl, view.bannedSec);

      syncBannedWordsSection(view, preset, liveList, Boolean(regexApi && regexApi.getTavernRegexes && !regexLoadError));
    }

    async function quickRestoreBannedRegex() {
      if (cleaned) return;
      const api = resolvePresetApi();
      if (!api || !api.getPreset) {
        showToast("未检测到预设接口", true);
        return;
      }
      try {
        const curPreset = api.getPreset("in_use");
        const curWords = readPresetBannedWords(curPreset);
        await syncRegexChange({
          tavernUpdater: function (list) {
            return restoreBannedRegexInTavernList(list, curWords);
          },
          presetUpdater: function (p) {
            restoreBannedRegexInPreset(p, curWords);
          },
        });
        if (cleaned) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast("已快速恢复「" + BANNED_REGEX_NAME + "」正则规则");
      } catch (err) {
        showToast("恢复禁词正则失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }

    function mutateBannedWords(transformFn) {
      bannedQueue = bannedQueue.then(async function () {
        if (cleaned) return;
        const api = resolvePresetApi();
        const regexApi = resolveRegexApi();
        if (!api || !api.updatePresetWith || !api.getPreset) {
          showToast("未检测到预设接口", true);
          return;
        }
        let outcome = null;
        beginSelfUpdate();
        try {
          const curPreset = api.getPreset("in_use");
          const liveWords = readPresetBannedWords(curPreset);
          const previewRes = transformFn(liveWords);
          if (previewRes && previewRes.abort) {
            if (previewRes.toastMsg && !cleaned) showToast(previewRes.toastMsg, true);
            return;
          }
          const nextRaw = previewRes && Array.isArray(previewRes.words) ? previewRes.words : (Array.isArray(previewRes) ? previewRes : liveWords);
          const cleanWords = normalizeBannedWords(nextRaw);
          const compiledFindRegex = compileBannedRegex(cleanWords);

          if (regexApi && regexApi.getTavernRegexes) {
            const liveRegexes = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
            applyBannedRegexToTavernList(liveRegexes, compiledFindRegex);
          }
          applyBannedRegexToPreset(JSON.parse(JSON.stringify(curPreset)), compiledFindRegex);

          await api.updatePresetWith("in_use", function (p) {
            const pWords = readPresetBannedWords(p);
            const res = transformFn(pWords);
            if (res && res.abort) {
              outcome = res;
              return p;
            }
            const nextWords = res && Array.isArray(res.words) ? res.words : (Array.isArray(res) ? res : pWords);
            const written = writePresetBannedWords(p, nextWords);
            outcome = { abort: false, words: written, toastMsg: res && res.toastMsg ? res.toastMsg : "" };
            return p;
          }, { render: "debounced" });
          if (outcome && outcome.abort) {
            if (outcome.toastMsg && !cleaned) showToast(outcome.toastMsg, true);
            return;
          }
          if (regexApi && regexApi.updateTavernRegexesWith) {
            const syncedRegex = compileBannedRegex(outcome ? outcome.words : cleanWords);
            await regexApi.updateTavernRegexesWith(function (list) {
              return applyBannedRegexToTavernList(list, syncedRegex);
            }, { type: "preset", name: "in_use" });
          }
          if (cleaned) return;
          await renderFromPreset({ preserveScroll: true, reposition: false });
          if (outcome && outcome.toastMsg) showToast(outcome.toastMsg);
        } catch (err) {
          if (!cleaned) {
            showToast("禁词表更新失败：" + (err && err.message ? err.message : String(err)), true);
          }
        } finally {
          endSelfUpdate();
        }
      });
      return bannedQueue;
    }

    function syncBannedWordsSection(view, preset, liveList, hasLiveApi) {
      const words = readPresetBannedWords(preset);
      view.lastWordCount = words.length;
      if (view.bannedCountEl) {
        view.bannedCountEl.textContent = words.length + " / " + MAX_BANNED_WORDS + " 条";
      }

      const presetScripts = (preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts))
        ? preset.extensions.regex_scripts
        : [];
      const inPreset = hasBannedRegexEntry(presetScripts);
      const inLive = !hasLiveApi || hasBannedRegexEntry(liveList);
      if (!inPreset || !inLive) {
        view.warnText.textContent = (!inPreset && !inLive)
          ? ("未找到「" + BANNED_REGEX_NAME + "」正则规则，当前无法将词表写入正则；可点击下方按钮按当前词表一键恢复。")
          : ("「" + BANNED_REGEX_NAME + "」在预设或酒馆实时列表中存在缺失，当前词表无法完整写入；可点击下方按钮同步恢复。");
        view.warnEl.style.display = "";
      } else {
        view.warnEl.style.display = "none";
      }

      if (words.length === 0) {
        view.tagByWord = {};
        syncChildSequence(view.tagsWrap, [view.emptyTagsEl], null, null);
        return;
      }

      const nextTagByWord = {};
      const desiredTags = [];
      words.forEach(function (w) {
        let tagEl = view.tagByWord[w];
        if (!tagEl) {
          tagEl = hd.createElement("span");
          tagEl.className = "yd-banned-tag";
          tagEl.setAttribute("data-yd-banned-word", w);
          const txt = hd.createElement("span");
          txt.className = "yd-banned-tag-text";
          txt.textContent = w;
          txt.title = w;
          const del = hd.createElement("button");
          del.type = "button";
          del.className = "yd-tag-del";
          del.textContent = "×";
          del.title = "删除 " + w;
          del.setAttribute("aria-label", "删除 " + w);
          del.addEventListener("click", function () {
            mutateBannedWords(function (liveWords) {
              return { words: removeBannedWord(liveWords, w), toastMsg: "已移除「" + w + "」，并按词表更新禁词清洗正则" };
            });
          });
          tagEl.appendChild(txt);
          tagEl.appendChild(del);
        }
        nextTagByWord[w] = tagEl;
        desiredTags.push(tagEl);
      });
      view.tagByWord = nextTagByWord;
      syncChildSequence(view.tagsWrap, desiredTags, null, null);
    }

    function readLiveSummaryDepth(preset) {
      const regexApi = resolveRegexApi();
      let liveList = [];
      if (regexApi && regexApi.getTavernRegexes) {
        try {
          const res = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
          if (Array.isArray(res)) liveList = res;
        } catch (e) {}
      }
      const presetScripts = (preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts))
        ? preset.extensions.regex_scripts
        : [];
      const merged = mergePresetRegexes(liveList, presetScripts);
      return resolveSummaryDepthConfig(merged);
    }

    function loadAllChatMessagesSafe() {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi) {
        return {
          ok: false,
          error: "未检测到酒馆消息读写接口（需要酒馆助手 getChatMessages / setChatMessages）",
          messages: [],
        };
      }
      try {
        let messages = [];
        if (typeof chatApi.getLastMessageId === "function") {
          const lastId = chatApi.getLastMessageId();
          if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) {
            return { ok: true, error: "", messages: [] };
          }
          messages = chatApi.getChatMessages("0-" + Math.floor(lastId));
        } else {
          messages = chatApi.getChatMessages("0-{{lastMessageId}}");
        }
        if (!Array.isArray(messages)) {
          return { ok: true, error: "", messages: [] };
        }
        return { ok: true, error: "", messages: messages };
      } catch (err) {
        return {
          ok: false,
          error: "读取聊天记录失败：" + (err && err.message ? err.message : String(err)),
          messages: [],
        };
      }
    }

    let memoryQueue = Promise.resolve();

    function applyChatMemoryUpdate(messageId, updaterFn, okToast) {
      memoryQueue = memoryQueue.then(async function () {
        if (cleaned) return;
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.setChatMessages) {
          showToast("未检测到酒馆消息写入接口", true);
          return;
        }
        const loaded = loadAllChatMessagesSafe();
        if (!loaded.ok) {
          showToast(loaded.error || "读取聊天记录失败", true);
          return;
        }
        const targetMsg = loaded.messages.find(function (m, idx) {
          const mid = (m && typeof m.message_id === "number" && isFinite(m.message_id)) ? m.message_id : idx;
          return mid === messageId;
        });
        if (!targetMsg) {
          showToast("未找到第 #" + messageId + " 楼消息，可能已被删除", true);
          await renderFromPreset({ preserveScroll: true, reposition: false });
          return;
        }
        const rawText = targetMsg.message !== undefined ? String(targetMsg.message || "") : String(targetMsg.mes || "");
        const nextText = updaterFn(rawText);
        if (nextText === rawText) return;
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages([{ message_id: messageId, message: nextText }], { refresh: "affected" }));
          if (cleaned) return;
          await renderFromPreset({ preserveScroll: true, reposition: false });
          if (okToast) showToast(okToast);
        } catch (err) {
          if (!cleaned) showToast("更新楼层记忆失败：" + (err && err.message ? err.message : String(err)), true);
        } finally {
          endSelfUpdate();
        }
      });
      return memoryQueue;
    }

    function openMemoryModal(opts) {
      closeHelpPopover();
      closeMemoryModal();
      const mode = (opts && opts.mode) || "create";
      const isCreate = mode === "create";
      const isItemEdit = mode === "edit-item";
      const messages = (opts && Array.isArray(opts.messages)) ? opts.messages : [];

      let currentKind = (opts && opts.kind) || "notes";
      let selectedFloorId = (opts && typeof opts.messageId === "number") ? opts.messageId : -1;
      if (selectedFloorId < 0 && messages.length > 0) {
        for (let i = messages.length - 1; i >= 0; i--) {
          const msg = messages[i];
          const isUsr = Boolean(msg && (msg.is_user || String(msg.role || "").toLowerCase() === "user"));
          if (!isUsr) {
            selectedFloorId = (typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
            break;
          }
        }
        if (selectedFloorId < 0) {
          const lastMsg = messages[messages.length - 1];
          selectedFloorId = (lastMsg && typeof lastMsg.message_id === "number" && isFinite(lastMsg.message_id)) ? lastMsg.message_id : (messages.length - 1);
        }
      }

      const initItem = (opts && opts.item) || { category: MEMORY_NOTE_CATEGORIES[0], archived: false, text: "" };
      let currentCat = String(initItem.category || MEMORY_NOTE_CATEGORIES[0]);
      let currentArchived = Boolean(initItem.archived);

      const titleMap = {
        create: "新增楼层记忆",
        "edit-item": "编辑剧情笔记条目",
        "edit-block": currentKind === "summary" ? "编辑摘要小结" : (currentKind === "recap" ? "编辑全文总结" : "编辑整块剧情笔记"),
      };

      const shell = createModalShell({
        title: titleMap[mode] || "编辑记忆",
        role: "dialog",
        modalKey: "memory-editor",
        onClose: function () {
          if (activeMemoryModal === controller) activeMemoryModal = null;
        },
      });
      const modalBody = shell.body;

      const errBanner = hd.createElement("div");
      errBanner.className = "yd-error-banner";
      errBanner.setAttribute("data-yd-memory-error", "true");
      errBanner.style.display = "none";
      modalBody.appendChild(errBanner);

      function setModalError(msg) {
        errBanner.textContent = msg || "";
        errBanner.style.display = msg ? "block" : "none";
        if (msg) {
          modalBody.scrollTop = 0;
          showToast(msg, true);
        }
      }

      let floorSelect = null;
      if (isCreate) {
        const metaCard = hd.createElement("div");
        metaCard.className = "yd-param-card";

        const kindChips = hd.createElement("div");
        kindChips.className = "yd-chips";
        const kindBtns = {};
        const kindDefs = [
          { key: "notes", label: "笔记 <notes>" },
          { key: "summary", label: "摘要 <summary>" },
          { key: "recap", label: "总结 <recap>" },
        ];
        kindDefs.forEach(function (kd) {
          const btn = hd.createElement("button");
          btn.type = "button";
          btn.className = "yd-chip" + (currentKind === kd.key ? " is-active" : "");
          btn.setAttribute("data-yd-mem-kind-opt", kd.key);
          btn.textContent = kd.label;
          btn.addEventListener("click", function () {
            currentKind = kd.key;
            kindDefs.forEach(function (other) {
              kindBtns[other.key].classList.toggle("is-active", currentKind === other.key);
            });
            syncKindVisibility();
          });
          kindBtns[kd.key] = btn;
          kindChips.appendChild(btn);
        });
        metaCard.appendChild(createEditorField("记忆类型", kindChips));

        floorSelect = hd.createElement("select");
        floorSelect.className = "yd-select";
        floorSelect.setAttribute("data-yd-mem-field", "floor");
        for (let i = messages.length - 1; i >= 0; i--) {
          const msg = messages[i];
          const mid = (msg && typeof msg.message_id === "number" && isFinite(msg.message_id)) ? msg.message_id : i;
          const depth = messages.length - 1 - i;
          const isUsr = Boolean(msg && (msg.is_user || String(msg.role || "").toLowerCase() === "user"));
          const preview = String((msg && (msg.message !== undefined ? msg.message : msg.mes)) || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 26);
          const optEl = hd.createElement("option");
          optEl.value = String(mid);
          optEl.textContent = "#" + mid + " (" + (isUsr ? "用户" : "AI") + " · D" + depth + (depth === 0 ? " 最新" : "") + ")" + (preview ? " — " + preview : "");
          if (mid === selectedFloorId) optEl.selected = true;
          floorSelect.appendChild(optEl);
        }
        floorSelect.addEventListener("change", function () {
          selectedFloorId = Number(floorSelect.value);
        });
        metaCard.appendChild(createEditorField("写入目标楼层", floorSelect));
        modalBody.appendChild(metaCard);
      }

      const contentCard = hd.createElement("div");
      contentCard.className = "yd-param-card";

      const noteControlsWrap = hd.createElement("div");
      noteControlsWrap.className = "yd-sec-stack";

      const catChipsWrap = hd.createElement("div");
      catChipsWrap.className = "yd-chips";
      const catInput = hd.createElement("input");
      catInput.type = "text";
      catInput.className = "yd-input";
      catInput.value = currentCat;
      catInput.placeholder = "自定义类别（默认 备忘）";
      catInput.setAttribute("data-yd-mem-field", "category");

      const catBtns = {};
      function refreshCatButtons() {
        const trimmed = catInput.value.trim();
        MEMORY_NOTE_CATEGORIES.forEach(function (c) {
          if (catBtns[c]) catBtns[c].classList.toggle("is-active", trimmed === c);
        });
      }
      MEMORY_NOTE_CATEGORIES.forEach(function (c) {
        const cBtn = hd.createElement("button");
        cBtn.type = "button";
        cBtn.className = "yd-chip" + (currentCat === c ? " is-active" : "");
        cBtn.setAttribute("data-yd-mem-cat", c);
        cBtn.textContent = c;
        cBtn.addEventListener("click", function () {
          currentCat = c;
          catInput.value = c;
          refreshCatButtons();
        });
        catBtns[c] = cBtn;
        catChipsWrap.appendChild(cBtn);
      });
      catInput.addEventListener("input", function () {
        currentCat = catInput.value.trim() || "备忘";
        refreshCatButtons();
      });

      const archLabel = hd.createElement("label");
      archLabel.className = "yd-check-item";
      const archChk = hd.createElement("input");
      archChk.type = "checkbox";
      archChk.checked = currentArchived;
      archChk.setAttribute("data-yd-mem-field", "archived");
      archChk.addEventListener("change", function () {
        currentArchived = Boolean(archChk.checked);
      });
      archLabel.appendChild(archChk);
      archLabel.appendChild(hd.createTextNode("标为已归档（不随后续对话发送给模型，仍保留在存档中）"));

      noteControlsWrap.appendChild(createEditorField("笔记类别", catChipsWrap));
      noteControlsWrap.appendChild(createEditorField("类别名称", catInput));
      noteControlsWrap.appendChild(archLabel);
      contentCard.appendChild(noteControlsWrap);

      const textArea = hd.createElement("textarea");
      textArea.className = "yd-textarea";
      textArea.rows = mode === "edit-block" ? 7 : 4;
      textArea.value = isItemEdit
        ? String(initItem.text || "")
        : (mode === "edit-block" ? String((opts && opts.rawInner) || "") : "");
      textArea.placeholder = mode === "edit-block"
        ? "编辑内容（留空保存将从该楼层移除整块标签）"
        : "请输入记忆内容...";
      textArea.setAttribute("data-yd-mem-field", "content");
      const contentField = createEditorField("记忆正文", textArea);
      contentCard.appendChild(contentField);
      modalBody.appendChild(contentCard);

      function syncKindVisibility() {
        const showNoteFields = isItemEdit || (isCreate && currentKind === "notes");
        noteControlsWrap.style.display = showNoteFields ? "" : "none";
      }
      syncKindVisibility();

      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-chip";
      cancelBtn.setAttribute("data-yd-action", "memory-cancel");
      cancelBtn.textContent = "取消";
      cancelBtn.addEventListener("click", shell.close);

      const saveMemBtn = hd.createElement("button");
      saveMemBtn.type = "button";
      saveMemBtn.className = "yd-btn-primary";
      saveMemBtn.setAttribute("data-yd-action", "memory-save");
      saveMemBtn.textContent = isCreate ? "写入楼层" : "保存修改";
      let saving = false;

      saveMemBtn.addEventListener("click", async function () {
        if (saving) return;
        const bodyVal = textArea.value.trim();
        if ((isCreate || isItemEdit) && !bodyVal) {
          setModalError("请填写记忆内容");
          return;
        }
        if (isCreate && (typeof selectedFloorId !== "number" || selectedFloorId < 0)) {
          setModalError("当前没有可写入的聊天楼层");
          return;
        }
        saving = true;
        saveMemBtn.disabled = true;
        try {
          if (isCreate) {
            const payloadText = currentKind === "notes"
              ? serializeNoteItemLine({ archived: currentArchived, category: currentCat, text: bodyVal })
              : bodyVal;
            await applyChatMemoryUpdate(selectedFloorId, function (raw) {
              return upsertMemoryBlockInText(raw, currentKind, payloadText, -1);
            }, "已将新记忆写入第 #" + selectedFloorId + " 楼");
          } else if (isItemEdit) {
            const nextNote = { archived: currentArchived, category: currentCat, text: bodyVal };
            await applyChatMemoryUpdate(opts.messageId, function (raw) {
              return updateNoteItemInText(raw, opts.blockIndex, opts.itemIndex, nextNote);
            }, "已保存剧情笔记修改");
          } else {
            await applyChatMemoryUpdate(opts.messageId, function (raw) {
              return upsertMemoryBlockInText(raw, currentKind, bodyVal, opts.blockIndex);
            }, bodyVal ? "已更新楼层记忆" : "已移除空白记忆标签");
          }
          shell.close();
        } catch (err) {
          setModalError(err && err.message ? err.message : String(err));
        } finally {
          saving = false;
          saveMemBtn.disabled = false;
        }
      });

      rightBtns.appendChild(cancelBtn);
      rightBtns.appendChild(saveMemBtn);
      shell.foot.appendChild(rightBtns);

      const controller = { close: shell.close };
      activeMemoryModal = controller;
      shell.focusEl(textArea);
      return controller;
    }

    function createMemoryView() {
      const wrap = hd.createElement("div");
      wrap.className = "yd-sec";
      wrap.setAttribute("data-yd-section", "memory-manager");

      const head = buildHelpHead(wrap, "楼层记忆总览", "memory_panel", "", null, {
        getContext: function () {
          return { kind: "memory", title: "楼层记忆总览" };
        },
      });
      const headCountEl = head ? head.querySelector(".yd-sec-count") : null;

      const toolbar = hd.createElement("div");
      toolbar.className = "yd-mem-toolbar";

      const filterWrap = hd.createElement("div");
      filterWrap.className = "yd-mem-filters";
      const filterDefs = [
        { key: "all", label: "全部" },
        { key: "notes", label: "笔记" },
        { key: "summary", label: "摘要" },
        { key: "recap", label: "总结" },
      ];
      const filterBtns = {};
      filterDefs.forEach(function (fd) {
        const fbtn = hd.createElement("button");
        fbtn.type = "button";
        fbtn.className = "yd-mem-filter-btn" + (memoryFilterKind === fd.key ? " is-active" : "");
        fbtn.setAttribute("data-yd-mem-filter", fd.key);
        fbtn.textContent = fd.label;
        fbtn.addEventListener("click", function () {
          memoryFilterKind = fd.key;
          renderMemoryTab(resolveCurrentPresetSafe());
        });
        filterBtns[fd.key] = fbtn;
        filterWrap.appendChild(fbtn);
      });

      const addMemBtn = hd.createElement("button");
      addMemBtn.type = "button";
      addMemBtn.className = "yd-btn-sm";
      addMemBtn.setAttribute("data-yd-action", "new-memory");
      addMemBtn.textContent = "+ 新增";
      toolbar.appendChild(filterWrap);
      toolbar.appendChild(addMemBtn);

      const subbar = hd.createElement("div");
      subbar.className = "yd-mem-subbar";
      const statsEl = hd.createElement("span");
      const unarchLabel = hd.createElement("label");
      unarchLabel.className = "yd-mem-arch-toggle";
      const unarchChk = hd.createElement("input");
      unarchChk.type = "checkbox";
      unarchChk.checked = memoryOnlyUnarchived;
      unarchChk.setAttribute("data-yd-mem-only-unarchived", "true");
      unarchChk.addEventListener("change", function () {
        memoryOnlyUnarchived = Boolean(unarchChk.checked);
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      unarchLabel.appendChild(unarchChk);
      unarchLabel.appendChild(hd.createTextNode("仅看未归档"));
      subbar.appendChild(statsEl);
      subbar.appendChild(unarchLabel);

      const errEl = hd.createElement("div");
      errEl.className = "yd-error-banner";
      errEl.setAttribute("data-yd-memory-load-error", "true");
      errEl.style.display = "none";

      const feed = hd.createElement("div");
      feed.className = "yd-mem-feed";
      feed.setAttribute("data-yd-mem-feed", "true");

      wrap.appendChild(toolbar);
      wrap.appendChild(subbar);
      wrap.appendChild(errEl);
      wrap.appendChild(feed);
      body.appendChild(wrap);

      const viewObj = {
        wrap: wrap,
        headCountEl: headCountEl,
        filterBtns: filterBtns,
        addMemBtn: addMemBtn,
        statsEl: statsEl,
        unarchLabel: unarchLabel,
        unarchChk: unarchChk,
        errEl: errEl,
        feed: feed,
        latestMessages: [],
      };

      addMemBtn.addEventListener("click", function () {
        const msgs = viewObj.latestMessages;
        if (!msgs.length) {
          showToast("当前聊天没有可用楼层，无法写入记忆", true);
          return;
        }
        openMemoryModal({
          mode: "create",
          kind: (memoryFilterKind === "summary" || memoryFilterKind === "recap") ? memoryFilterKind : "notes",
          messages: msgs,
        });
      });

      return viewObj;
    }

    function resolveCurrentPresetSafe() {
      const api = resolvePresetApi();
      if (!api || !api.getPreset) return null;
      try {
        return api.getPreset("in_use");
      } catch (e) {
        return null;
      }
    }

    function renderMemoryTab(preset) {
      if (!memoryView) {
        memoryView = createMemoryView();
      }
      const view = memoryView;
      const savedScrollTop = body.scrollTop;
      const depthCfg = readLiveSummaryDepth(preset);
      const summaryDepth = depthCfg.summaryDepth;

      Object.keys(view.filterBtns).forEach(function (k) {
        view.filterBtns[k].classList.toggle("is-active", memoryFilterKind === k);
      });
      view.unarchChk.checked = memoryOnlyUnarchived;
      view.unarchLabel.style.display = (memoryFilterKind === "all" || memoryFilterKind === "notes") ? "" : "none";

      const loaded = loadAllChatMessagesSafe();
      view.latestMessages = loaded.messages || [];
      view.addMemBtn.disabled = !loaded.ok || view.latestMessages.length === 0;

      if (!loaded.ok) {
        view.errEl.textContent = loaded.error;
        view.errEl.style.display = "";
        view.statsEl.textContent = "无法读取聊天楼层";
        if (view.headCountEl) view.headCountEl.textContent = "";
        view.feed.innerHTML = "";
        return;
      }
      view.errEl.style.display = "none";

      const timeline = buildMemoryTimeline(view.latestMessages, summaryDepth);
      const visibleCards = [];
      timeline.forEach(function (floor) {
        floor.blocks.forEach(function (blk) {
          if (memoryFilterKind !== "all" && blk.kind !== memoryFilterKind) return;
          if (blk.kind === "notes") {
            const rawItems = Array.isArray(blk.items) ? blk.items : [];
            const shownItems = rawItems
              .map(function (it, idx) { return { item: it, itemIndex: idx }; })
              .filter(function (entry) { return !memoryOnlyUnarchived || !entry.item.archived; });
            if (memoryOnlyUnarchived && shownItems.length === 0) return;
            visibleCards.push({ floor: floor, blk: blk, shownItems: shownItems });
          } else {
            visibleCards.push({ floor: floor, blk: blk, shownItems: null });
          }
        });
      });

      const statsText = "共 " + visibleCards.length + " 块 · 分层线 " + (summaryDepth > 0 ? (summaryDepth + " 层") : "关闭");
      view.statsEl.textContent = statsText;
      if (view.headCountEl) view.headCountEl.textContent = visibleCards.length + " 块";

      view.feed.innerHTML = "";
      if (!visibleCards.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = view.latestMessages.length === 0
          ? "当前尚未开始对话，开启对话后可在此浏览与管理各楼层记忆。"
          : "当前筛选条件下暂无 <notes> / <summary> / <recap> 记忆记录；可点击右上角「+ 新增」手动添加。";
        view.feed.appendChild(emptyEl);
        body.scrollTop = savedScrollTop;
        return;
      }

      let dividerInserted = false;
      visibleCards.forEach(function (entry) {
        const floor = entry.floor;
        const blk = entry.blk;
        if (summaryDepth > 0 && !dividerInserted && floor.depth >= summaryDepth) {
          dividerInserted = true;
          const divEl = hd.createElement("div");
          divEl.className = "yd-mem-divider";
          divEl.setAttribute("data-yd-mem-divider", "true");
          divEl.textContent = "以下进入 " + summaryDepth + " 层外远层区域（开启分层后仅发摘要/总结）";
          view.feed.appendChild(divEl);
        }

        const card = hd.createElement("div");
        card.className = "yd-mem-card" + (floor.isFarLayer ? " is-far" : "");
        card.setAttribute("data-yd-mem-kind", blk.kind);
        card.setAttribute("data-yd-mem-floor", String(floor.floorNumber));

        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";

        const badge = hd.createElement("span");
        badge.className = "yd-mem-badge" + (blk.kind === "summary" ? " is-summary" : (blk.kind === "recap" ? " is-recap" : ""));
        badge.textContent = blk.kind === "notes" ? "笔记" : (blk.kind === "summary" ? "摘要" : "总结");

        const floorSpan = hd.createElement("span");
        floorSpan.className = "yd-mem-floor";
        const depthTag = floor.depth === 0 ? "最新" : ("D" + floor.depth);
        floorSpan.textContent = "#" + floor.floorNumber + " · " + depthTag + (floor.isFarLayer ? " · 远层" : "");

        metaLeft.appendChild(badge);
        metaLeft.appendChild(floorSpan);

        const acts = hd.createElement("div");
        acts.className = "yd-rx-row-actions";

        if (blk.kind === "notes") {
          const addNoteBtn = hd.createElement("button");
          addNoteBtn.type = "button";
          addNoteBtn.className = "yd-mini-link";
          addNoteBtn.textContent = "+ 条目";
          addNoteBtn.title = "在该楼层 <notes> 中追加一条笔记";
          addNoteBtn.setAttribute("data-yd-mem-add-item", String(floor.floorNumber));
          addNoteBtn.addEventListener("click", function () {
            openMemoryModal({
              mode: "create",
              kind: "notes",
              messageId: floor.messageId,
              messages: view.latestMessages,
            });
          });
          acts.appendChild(addNoteBtn);
        }

        const editBlkBtn = hd.createElement("button");
        editBlkBtn.type = "button";
        editBlkBtn.className = "yd-icon-action";
        editBlkBtn.title = blk.kind === "notes" ? "编辑整块笔记原文" : ("编辑" + badge.textContent);
        editBlkBtn.setAttribute("data-yd-mem-edit-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
        editBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        editBlkBtn.addEventListener("click", function () {
          openMemoryModal({
            mode: "edit-block",
            kind: blk.kind,
            messageId: floor.messageId,
            blockIndex: blk.blockIndex,
            rawInner: blk.inner,
          });
        });

        const delBlkBtn = hd.createElement("button");
        delBlkBtn.type = "button";
        delBlkBtn.className = "yd-icon-action is-danger";
        delBlkBtn.title = "删除整块" + badge.textContent;
        delBlkBtn.setAttribute("data-yd-mem-del-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
        delBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        delBlkBtn.addEventListener("click", function () {
          openConfirmModal({
            title: "确认删除记忆块",
            message: "确认从第 #" + floor.floorNumber + " 楼删除该「" + badge.textContent + "」块？正文叙述将保留，该操作会同步改写聊天消息。",
            confirmLabel: "确认删除",
            cancelLabel: "取消",
            danger: true,
            onConfirm: function () {
              return applyChatMemoryUpdate(floor.messageId, function (raw) {
                return deleteMemoryBlockInText(raw, blk.kind, blk.blockIndex);
              }, "已从第 #" + floor.floorNumber + " 楼移除「" + badge.textContent + "」");
            },
          });
        });

        acts.appendChild(editBlkBtn);
        acts.appendChild(delBlkBtn);
        cardHead.appendChild(metaLeft);
        cardHead.appendChild(acts);
        card.appendChild(cardHead);

        if (blk.kind === "notes") {
          const notesList = hd.createElement("div");
          notesList.className = "yd-mem-note-list";
          if (!entry.shownItems.length) {
            const emptyNotes = hd.createElement("div");
            emptyNotes.className = "yd-muted";
            emptyNotes.textContent = "（空白 <notes> 块）";
            notesList.appendChild(emptyNotes);
          } else {
            entry.shownItems.forEach(function (itRec) {
              const it = itRec.item;
              const row = hd.createElement("div");
              row.className = "yd-mem-note-row" + (it.archived ? " is-archived" : "");
              row.setAttribute("data-yd-mem-note-idx", String(itRec.itemIndex));

              const noteBody = hd.createElement("div");
              noteBody.className = "yd-mem-note-body";
              const tagsRow = hd.createElement("div");
              tagsRow.className = "yd-mem-note-tags";
              const catPill = hd.createElement("span");
              catPill.className = "yd-mem-cat-pill";
              catPill.textContent = it.category;
              tagsRow.appendChild(catPill);
              if (it.archived) {
                const archPill = hd.createElement("span");
                archPill.className = "yd-mem-arch-pill";
                archPill.textContent = "已归档";
                tagsRow.appendChild(archPill);
              }
              const txtEl = hd.createElement("div");
              txtEl.className = "yd-mem-note-text";
              txtEl.textContent = it.text;
              noteBody.appendChild(tagsRow);
              noteBody.appendChild(txtEl);

              const itemActs = hd.createElement("div");
              itemActs.className = "yd-mem-note-actions";

              const archBtn = hd.createElement("button");
              archBtn.type = "button";
              archBtn.className = "yd-mini-link" + (it.archived ? " is-active" : "");
              archBtn.textContent = it.archived ? "取消归档" : "归档";
              archBtn.setAttribute("data-yd-mem-archive", String(floor.floorNumber) + ":" + itRec.itemIndex);
              archBtn.addEventListener("click", function () {
                applyChatMemoryUpdate(floor.messageId, function (raw) {
                  return toggleNoteItemArchivedInText(raw, blk.blockIndex, itRec.itemIndex);
                }, it.archived ? "已恢复该笔记发送状态" : "已归档该笔记（后续不再发给模型）");
              });

              const editItemBtn = hd.createElement("button");
              editItemBtn.type = "button";
              editItemBtn.className = "yd-icon-action";
              editItemBtn.title = "编辑该条笔记";
              editItemBtn.setAttribute("data-yd-mem-edit-item", String(floor.floorNumber) + ":" + itRec.itemIndex);
              editItemBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
                fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
              }));
              editItemBtn.addEventListener("click", function () {
                openMemoryModal({
                  mode: "edit-item",
                  kind: "notes",
                  messageId: floor.messageId,
                  blockIndex: blk.blockIndex,
                  itemIndex: itRec.itemIndex,
                  item: it,
                });
              });

              const delItemBtn = hd.createElement("button");
              delItemBtn.type = "button";
              delItemBtn.className = "yd-icon-action is-danger";
              delItemBtn.title = "删除该条笔记";
              delItemBtn.setAttribute("data-yd-mem-del-item", String(floor.floorNumber) + ":" + itRec.itemIndex);
              delItemBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
                fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
              }));
              delItemBtn.addEventListener("click", function () {
                openConfirmModal({
                  title: "确认删除笔记条目",
                  message: "确认删除第 #" + floor.floorNumber + " 楼笔记「[" + it.category + "] " + it.text.slice(0, 36) + (it.text.length > 36 ? "…" : "") + "」？",
                  confirmLabel: "确认删除",
                  cancelLabel: "取消",
                  danger: true,
                  onConfirm: function () {
                    return applyChatMemoryUpdate(floor.messageId, function (raw) {
                      return deleteNoteItemInText(raw, blk.blockIndex, itRec.itemIndex);
                    }, "已删除笔记条目");
                  },
                });
              });

              itemActs.appendChild(archBtn);
              itemActs.appendChild(editItemBtn);
              itemActs.appendChild(delItemBtn);
              row.appendChild(noteBody);
              row.appendChild(itemActs);
              notesList.appendChild(row);
            });
          }
          card.appendChild(notesList);
        } else {
          const textDiv = hd.createElement("div");
          textDiv.className = "yd-mem-text";
          textDiv.textContent = blk.inner || "（空内容）";
          card.appendChild(textDiv);
        }

        view.feed.appendChild(card);
      });

      body.scrollTop = savedScrollTop;
    }

    function createAssistantView() {
      const view = {
        state: { activePersona: null, theme: null, mergedThemes: null, baseVerLabel: "", store: null },
        swatches: {},
      };

      function saveAndApplyColor(chosenHex) {
        const st = view.state;
        if (!st.activePersona) return;
        const nextThemes = Object.assign({}, st.mergedThemes);
        nextThemes[st.activePersona.key] = chosenHex;
        saveLocalThemes(nextThemes);
        mutatePreset(function (p) {
          writePresetThemeBinding(p, st.activePersona.key, chosenHex);
        });
      }

      renderSection("主题配色", function (wrap) {
        COLOR_SWATCHES.forEach(function (sw) {
          const dotBtn = hd.createElement("button");
          dotBtn.type = "button";
          dotBtn.className = "yd-swatch";
          dotBtn.style.background = sw.hex;
          dotBtn.title = sw.name;
          dotBtn.setAttribute("data-yd-swatch", sw.hex);
          dotBtn.addEventListener("click", function () {
            saveAndApplyColor(sw.hex);
          });
          wrap.appendChild(dotBtn);
          view.swatches[sw.hex] = dotBtn;
        });

        const customWrap = hd.createElement("label");
        customWrap.className = "yd-color-wrap";
        customWrap.title = "自定义颜色";
        const colorInput = hd.createElement("input");
        colorInput.type = "color";
        colorInput.className = "yd-color-input";
        colorInput.addEventListener("change", function () {
          const chosen = normalizeHex(colorInput.value);
          if (chosen) saveAndApplyColor(chosen);
        });
        customWrap.appendChild(colorInput);
        wrap.appendChild(customWrap);
        view.customWrap = customWrap;
        view.colorInput = colorInput;
      }, "yd-swatches");

      renderSection("悬浮球位置", function (wrap) {
        const row = hd.createElement("div");
        row.className = "yd-card-row";
        const coord = hd.createElement("span");
        coord.className = "yd-muted";
        const resetBtn = hd.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "yd-chip";
        resetBtn.setAttribute("data-yd-action", "reset-pill-pos");
        resetBtn.textContent = "重置默认位置";
        resetBtn.addEventListener("click", function () {
          state.xRatio = 0.92;
          state.yRatio = 0.24;
          savePanelState(state);
          applyRelativePosition();
          renderFromPreset({ preserveScroll: true, reposition: false });
          showToast("已恢复默认悬浮球位置");
        });
        row.appendChild(coord);
        row.appendChild(resetBtn);
        wrap.appendChild(row);
        view.coordEl = coord;
      }, "yd-sec-stack");

      renderSection("版本与更新", function (wrap) {
        const row = hd.createElement("div");
        row.className = "yd-card-row";
        const statusEl = hd.createElement("div");
        statusEl.className = "yd-muted";

        const link = hd.createElement("a");
        link.className = "yd-link-btn";
        link.href = GITHUB_CHANGELOG_URL;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "查看更新日志";

        row.appendChild(statusEl);
        row.appendChild(link);
        wrap.appendChild(row);

        const ctrlRow = hd.createElement("div");
        ctrlRow.className = "yd-chips";
        const autoBtn = hd.createElement("button");
        autoBtn.type = "button";
        autoBtn.className = "yd-chip";
        autoBtn.setAttribute("data-yd-action", "toggle-auto-update");
        autoBtn.textContent = "启动时自动检查更新";
        autoBtn.title = "关闭后不再主动请求 GitHub/CDN，仅通过右侧按钮手动检查";
        autoBtn.addEventListener("click", function () {
          const next = !isAutoUpdateEnabled();
          setAutoUpdateEnabled(next);
          renderFromPreset({ preserveScroll: true, reposition: false });
          showToast(next ? "已开启启动时自动检查更新" : "已关闭自动检查更新");
        });

        const checkBtn = hd.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "yd-chip";
        checkBtn.setAttribute("data-yd-action", "check-update-now");
        checkBtn.textContent = "立即检查";
        checkBtn.title = "立即连接更新源检查是否有新版本";
        checkBtn.addEventListener("click", function () {
          runInitialUpdateCheck(true);
        });

        ctrlRow.appendChild(autoBtn);
        ctrlRow.appendChild(checkBtn);
        wrap.appendChild(ctrlRow);
        view.statusEl = statusEl;
        view.autoBtn = autoBtn;
      }, "yd-sec-stack");

      renderSection("默认设置", function (wrap) {
        const row = hd.createElement("div");
        row.className = "yd-card-row";
        const desc = hd.createElement("span");
        desc.className = "yd-muted";

        const resetProfilesBtn = hd.createElement("button");
        resetProfilesBtn.type = "button";
        resetProfilesBtn.className = "yd-chip";
        resetProfilesBtn.setAttribute("data-yd-action", "reset-default-profiles");
        resetProfilesBtn.textContent = "恢复默认方案";
        resetProfilesBtn.title = "将酒馆全局存储中的模型方案列表重置为出厂默认 7 套";
        resetProfilesBtn.addEventListener("click", function () {
          const store = view.state.store;
          if (!store || !store.ok) {
            showToast((store && store.error) || "方案存储未就绪", true);
            return;
          }
          openConfirmModal({
            title: "恢复默认模型方案",
            message: "确认将酒馆存储中的模型方案重置为出厂默认 7 套？该操作会清除个人新增、重命名或修改过的方案（不影响当前已选的参数数值）。",
            confirmLabel: "确认恢复",
            cancelLabel: "取消",
            danger: true,
            onConfirm: async function () {
              await mutateGlobalProfileStore(function () {
                return { profiles: getDefaultParamProfiles(), activeId: "" };
              });
              profileOpMode = "none";
              if (cleaned) return;
              await renderFromPreset({ preserveScroll: true, reposition: false });
              showToast("已恢复默认 7 套模型方案");
            },
          });
        });

        row.appendChild(desc);
        row.appendChild(resetProfilesBtn);
        wrap.appendChild(row);
        view.defaultDescEl = desc;
      }, "yd-sec-stack");

      return view;
    }

    function renderAssistantTab(activePersona, theme, mergedThemes, baseVerLabel) {
      if (!assistantView) {
        assistantView = createAssistantView();
      }
      const view = assistantView;
      const store = readGlobalProfileStore();
      view.state = {
        activePersona: activePersona,
        theme: theme,
        mergedThemes: mergedThemes,
        baseVerLabel: baseVerLabel,
        store: store,
      };

      const isPresetColor = COLOR_SWATCHES.some(function (sw) { return sw.hex === theme.accent; });
      COLOR_SWATCHES.forEach(function (sw) {
        const btn = view.swatches[sw.hex];
        if (btn) btn.classList.toggle("is-active", theme.accent === sw.hex);
      });
      view.customWrap.classList.toggle("is-active", !isPresetColor);
      if (view.colorInput.value !== theme.accent) {
        view.colorInput.value = theme.accent;
      }

      view.coordEl.textContent = formatPillPosition(state.xRatio, state.yRatio);

      let statusText = "当前版本：" + baseVerLabel;
      if (updateCheckResult && updateCheckResult.hasUpdate && updateCheckResult.remoteVersion) {
        statusText += " · 发现新版本 " + formatVerTag(updateCheckResult.remoteVersion);
      } else if (updateCheckResult && updateCheckResult.checked) {
        statusText += " · 已是最新";
      } else if (updateCheckResult && !updateCheckResult.checked) {
        statusText += " · 暂未连接更新源";
      }
      view.statusEl.textContent = statusText;
      view.autoBtn.classList.toggle("is-active", isAutoUpdateEnabled());

      view.defaultDescEl.textContent = store.ok
        ? ("酒馆存储中共有 " + store.profiles.length + " 套模型方案")
        : store.error;
    }

    async function renderFromPreset(opts) {
      if (cleaned) return;
      const options = opts || {};
      const preserveScroll = options.preserveScroll !== false;
      const shouldReposition = Boolean(options.reposition);
      syncHostColors();
      const api = resolvePresetApi();
      if (!api) return;
      let preset;
      try {
        preset = api.getPreset("in_use");
      } catch (e) {
        return;
      }
      const prompts = (preset && preset.prompts) || [];
      const loadedName = api.getLoadedPresetName ? api.getLoadedPresetName() : "";
      const baseVerLabel = resolveVersionLabel(preset);
      if (!updateCheckResult || !updateCheckResult.hasUpdate) {
        verBadge.textContent = baseVerLabel;
      }
      headTitle.title = loadedName ? ("当前酒馆预设：" + loadedName) : "ST-PresetAssistant";

      const personas = discoverPersonas(prompts);
      const activePersona = resolveActivePersona(prompts, personas);
      const mergedThemes = Object.assign({}, loadLocalThemes(), readPresetThemes(preset));
      const theme = getPersonaTheme(activePersona, mergedThemes);
      applyThemeColors(theme);
      const recapActive = prompts.some(function (p) {
        return p && getPromptId(p) === "yd_task_full_summary" && p.enabled;
      });
      pill.classList.toggle("has-recap", recapActive);
      const pillPersonaDesc = activePersona.label ? ("ST-PresetAssistant · " + activePersona.label) : "ST-PresetAssistant";
      pill.title = pillPersonaDesc + (recapActive ? " · 全文总结已开启" : "") + (updateCheckResult && updateCheckResult.hasUpdate ? " · 发现新版本" : "") + "（点击展开，按住拖动）";
      pill.setAttribute("aria-label", pillPersonaDesc);

      syncTabButtons();
      closeHelpPopover();
      if (!recapActive && isRecapToastActive) {
        hideToast();
      }

      const tabKey = (state.activeTab === "params" || state.activeTab === "regex" || state.activeTab === "memory" || state.activeTab === "assistant")
        ? state.activeTab
        : "preset";
      const isTabSwitch = activeRenderedTab !== tabKey;
      if (isTabSwitch) {
        resetTabViews();
        body.innerHTML = "";
        activeRenderedTab = tabKey;
      }
      body.classList.toggle("is-entering", isTabSwitch || !preserveScroll);

      if (tabKey === "params") {
        renderParamsTab(preset);
      } else if (tabKey === "regex") {
        renderRegexTab(preset);
      } else if (tabKey === "memory") {
        renderMemoryTab(preset);
      } else if (tabKey === "assistant") {
        renderAssistantTab(activePersona, theme, mergedThemes, baseVerLabel);
      } else {
        renderPresetTab(prompts);
      }

      if (!preserveScroll) {
        body.scrollTop = 0;
      }
      if (shouldReposition) {
        applyRelativePosition();
      }
    }

    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let startLeft = 0;
    let startTop = 0;
    let moved = false;

    pill.addEventListener("pointerdown", function (ev) {
      isDragging = true;
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      const rect = rootEl.getBoundingClientRect();
      startLeft = parseFloat(rootEl.style.left) || rect.left || 0;
      startTop = parseFloat(rootEl.style.top) || rect.top || 0;
      moved = false;
      try { pill.setPointerCapture(ev.pointerId); } catch (e) {}
    });

    pill.addEventListener("pointermove", function (ev) {
      if (!isDragging) return;
      const dx = ev.clientX - dragStartX;
      const dy = ev.clientY - dragStartY;
      const dragThreshold = ev.pointerType === "touch" ? 8 : 5;
      if (Math.abs(dx) > dragThreshold || Math.abs(dy) > dragThreshold) {
        moved = true;
        pill.classList.add("is-dragging");
      }
      if (moved) {
        const vp = getViewportSize();
        const vw = vp.vw;
        const vh = vp.vh;
        const pm = getPillMetrics();
        const margin = 8;
        const nextLeft = Math.round(clampNumber(startLeft + dx, margin, Math.max(margin, vw - pm.w - margin)));
        const nextTop = Math.round(clampNumber(startTop + dy, margin, Math.max(margin, vh - pm.h - margin)));
        rootEl.style.left = nextLeft + "px";
        rootEl.style.top = nextTop + "px";
        const ratios = posToRatio(nextLeft, nextTop, vw, vh, pm.w, pm.h);
        state.xRatio = ratios.xRatio;
        state.yRatio = ratios.yRatio;
      }
    });

    function endDrag(ev) {
      if (!isDragging) return;
      isDragging = false;
      pill.classList.remove("is-dragging");
      if (moved) {
        savePanelState(state);
      } else {
        state.open = true;
        rootEl.classList.add("is-open");
        savePanelState(state);
        renderFromPreset({ preserveScroll: false, reposition: true });
      }
      try { pill.releasePointerCapture(ev.pointerId); } catch (e) {}
    }

    pill.addEventListener("pointerup", endDrag);
    pill.addEventListener("pointercancel", function () {
      isDragging = false;
      pill.classList.remove("is-dragging");
    });

    closeBtn.addEventListener("click", function () {
      closeConfirmModal();
      closeMemoryModal();
      closeParamProfileModal();
      closeRegexModal();
      closeHelpPopover();
      state.open = false;
      rootEl.classList.remove("is-open");
      savePanelState(state);
      applyRelativePosition();
    });

    function handleOutsideHelpClick(ev) {
      if (!activeHelpTopic) return;
      const target = ev && ev.target;
      if (target && (helpPopover.contains(target) || (target.closest && target.closest(".yd-help-btn")))) {
        return;
      }
      closeHelpPopover();
    }
    function handlePanelEsc(ev) {
      if (!ev || ev.key !== "Escape") return;
      if (activeConfirmModal) {
        ev.preventDefault();
        ev.stopPropagation();
        closeConfirmModal();
        return;
      }
      if (activeMemoryModal) {
        ev.preventDefault();
        ev.stopPropagation();
        closeMemoryModal();
        return;
      }
      if (activeParamProfileModal) {
        ev.preventDefault();
        ev.stopPropagation();
        closeParamProfileModal();
        return;
      }
      if (activeRegexModal) {
        ev.preventDefault();
        ev.stopPropagation();
        closeRegexModal();
        return;
      }
      if (activeHelpTopic) {
        ev.preventDefault();
        ev.stopPropagation();
        closeHelpPopover();
      }
    }
    function handleBodyScroll() {
      if (activeHelpTopic) closeHelpPopover();
    }
    hd.addEventListener("click", handleOutsideHelpClick);
    hw.addEventListener("keydown", handlePanelEsc);
    body.addEventListener("scroll", handleBodyScroll, { passive: true });

    saveBtn.addEventListener("click", async function () {
      const api = resolvePresetApi();
      if (!api || !api.replacePreset || !api.getLoadedPresetName) {
        showToast("当前环境不支持保存预设");
        return;
      }
      const name = api.getLoadedPresetName();
      if (!name) {
        showToast("未获取到当前预设名");
        return;
      }
      try {
        const cur = api.getPreset("in_use");
        await api.replacePreset(name, cur);
        showToast("已保存至预设：" + name);
      } catch (err) {
        showToast("保存失败：" + (err && err.message ? err.message : String(err)));
      }
    });

    function handleResize() {
      applyRelativePosition();
    }
    hw.addEventListener("resize", handleResize);
    if (hw.visualViewport) {
      hw.visualViewport.addEventListener("resize", handleResize);
    }

    const themeObs = typeof MutationObserver !== "undefined"
      ? new MutationObserver(syncHostColors)
      : null;
    if (themeObs) {
      themeObs.observe(hd.body, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
      themeObs.observe(hd.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    }

    function cleanupPanel() {
      if (cleaned) return;
      cleaned = true;
      closeConfirmModal();
      closeMemoryModal();
      closeParamProfileModal();
      closeRegexModal();
      closeHelpPopover();
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      resetTabViews();
      activeToastAction = null;
      isRecapToastActive = false;
      if (presetChangedSub && typeof presetChangedSub.stop === "function") {
        try { presetChangedSub.stop(); } catch (e) {}
      }
      if (recapAutoOffSub && typeof recapAutoOffSub.stop === "function") {
        try { recapAutoOffSub.stop(); } catch (e) {}
      }
      chatEventSubs.forEach(function (sub) {
        if (sub && typeof sub.stop === "function") {
          try { sub.stop(); } catch (e) {}
        }
      });
      chatEventSubs = [];
      hw.removeEventListener("resize", handleResize);
      if (hw.visualViewport) {
        hw.visualViewport.removeEventListener("resize", handleResize);
      }
      hd.removeEventListener("click", handleOutsideHelpClick);
      hw.removeEventListener("keydown", handlePanelEsc);
      body.removeEventListener("scroll", handleBodyScroll);
      if (themeObs) themeObs.disconnect();
      const el = hd.getElementById(ROOT_EL_ID);
      if (el) el.remove();
      const st = hd.getElementById(STYLE_EL_ID);
      if (st) st.remove();
    }

    const hwEvents = window.eventOn || (window.TavernHelper && window.TavernHelper.eventOn);
    const tev = window.tavern_events || (hw && hw.tavern_events);
    if (hwEvents && tev && tev.PRESET_CHANGED) {
      presetChangedSub = hwEvents(tev.PRESET_CHANGED, function () {
        if (!cleaned && selfUpdateCount === 0) renderFromPreset({ preserveScroll: true, reposition: false });
      });
    }
    if (hwEvents && tev) {
      [
        "CHAT_CHANGED",
        "MESSAGE_RECEIVED",
        "MESSAGE_UPDATED",
        "MESSAGE_EDITED",
        "MESSAGE_DELETED",
        "MESSAGE_SWIPED",
      ].forEach(function (evName) {
        if (!tev[evName]) return;
        const sub = hwEvents(tev[evName], function () {
          if (!cleaned && selfUpdateCount === 0 && state.open && state.activeTab === "memory") {
            renderFromPreset({ preserveScroll: true, reposition: false });
          }
        });
        if (sub) chatEventSubs.push(sub);
      });
    }
    if (hwEvents && tev && tev.GENERATION_ENDED) {
      recapAutoOffSub = hwEvents(tev.GENERATION_ENDED, function () {
        if (cleaned) return;
        const api = resolvePresetApi();
        if (!api) return;
        try {
          const cur = api.getPreset("in_use");
          const recapItem = cur && Array.isArray(cur.prompts)
            ? cur.prompts.find(function (x) { return x && getPromptId(x) === "yd_task_full_summary" && x.enabled; })
            : null;
          if (recapItem) {
            switchBackFromFullSummary("已自动切回「续写故事」，恢复正常续写");
          }
        } catch (e) {}
      });
    }

    window.addEventListener("pagehide", cleanupPanel);
    if (typeof window.$ === "function") {
      try { window.$(window).on("pagehide", cleanupPanel); } catch (e) {}
    }

    renderFromPreset({ preserveScroll: false, reposition: true });
    runInitialUpdateCheck();
    return { refresh: renderFromPreset, cleanup: cleanupPanel };
  }

  const start = function () {
    mountPanel();
  };

  if (typeof window.$ === "function") {
    window.$(start);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
