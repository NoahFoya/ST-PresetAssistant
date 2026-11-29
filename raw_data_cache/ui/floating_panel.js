/**
 * ST-PresetAssistant (Starlight · 星光预设) · 酒馆助手 (JS-Slash-Runner) 悬浮控制面板
 * 单源脚本：经 scripts/sync_ui.py 同步版本号并注入 preset_manifest.json -> extensions.tavern_helper.scripts[0].content
 */
(function (root) {
  "use strict";

  const PRESET_VERSION = "1.3.0";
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
    { key: "preset", label: "预设设置" },
    { key: "params", label: "参数设置" },
    { key: "regex", label: "正则设置" },
    { key: "assistant", label: "助手设置" },
  ];

  const REASONING_EFFORT_OPTIONS = [
    { value: "auto", label: "auto" },
    { value: "low", label: "low" },
    { value: "medium", label: "medium" },
    { value: "high", label: "high" },
    { value: "max", label: "max" },
  ];

  const HELP_TOPICS = {
    ai_persona: [
      { k: "默认与切换", v: "默认全关，由干净中立的默认助手承接；开启任一人设会改变搭档口吻与写法倾向。" },
      { k: "四款风格", v: "「泠音」重日常烟火人情；「莉莉丝」坦率热辣擅长肉文爽点；「Ark」冷静重规则因果；「大肥鱼」憨直高投入不挑题材。" },
    ],
    core_rules: [
      { k: "模式区别", v: "「角色扮演」下你控制主角与 AI 对戏；「故事模式」下你不固定接管角色，全部角色均由 AI 扮演推演。" },
      { k: "联动说明", v: "切到「故事模式」会自动收起「代写边界」，并将「输入处理 / 主思考」同步切至故事模式版本。" },
    ],
    nsfw_bias: [
      { k: "开关语义", v: "「中性双向」即为默认平衡规范；再点一次已选项将完全关闭整块性描写专项规范（仅开 NSFW增强 时才会带出对应倾向）。" },
      { k: "五档差异", v: "「男性向 / 女性向」面向男女亲密关系，分别偏重感官冲击或情绪暗涌与贴身细节；「BL向 / GL向」分别面向男男与女女亲密交互及对应词汇。" },
    ],
    add_settings: [
      { k: "搭配提醒", v: "支持自由多选，但「全员无邪」与「全员病娇 / 全员恶堕 / 全员发情」等相悖倾向同开容易互相抵消，按需要选 1–2 项效果更稳。" },
    ],
    input_mode: [
      { k: "直接承接", v: "把你已写出的行动与台词视作已经落地，正文直接接写结果与反应（仅发“继续”或无新输入时顺接续写）。" },
      { k: "演绎展开", v: "把你写出的动作、对白或设想当作本轮开场提纲写活，再顺势接写后续反应。" },
    ],
    player_control: [
      { k: "三档边界", v: "「禁止代写」绝不替主角补言行；「有限延伸」仅顺手补无风险过场动作与直接感受；「自由代写」允许全面代写双向互动（仍严守你的拒绝底线）。" },
    ],
    think_main: [
      { k: "重度 / 轻量", v: "均按时空与输入边界、局部变动、已知因果与写作切入点先理顺构思；「轻量」篇幅更精简，适合原生思考模型或追求提速时切换。" },
    ],
    think_addon: [
      { k: "按需选开", v: "日常选开 1–2 项即可：「多角色同场」排定三人以上主次；「心理潜台词」铺垫口是心非；「伏笔与暗线」关联旧线索时顺手呼应；「防谄媚读心」严卡亲见亲闻；「防复读套话」深度换路数去重。" },
    ],
    format_spec: [
      { k: "卡片联动", v: "状态栏、批注、小结与剧情选项需配合「正则设置」中的对应美化开关才会显示为交互卡片；「正文批注」支持直接在卡片内修改与删除。" },
      { k: "格式兼容", v: "「外部格式兼容」会保留并顺应角色卡或前文另行约定的状态栏、数值与标签格式。" },
    ],
    core_task: [
      { k: "续写 / 总结", v: "平时保持「续写故事」；需要梳理长对话前情时切到「全文总结」，生成 <recap> 档案后会自动切回续写。" },
    ],
    profiles: [
      { k: "生效范围", v: "一键方案仅调整思考深度、回复上限、采样与惩罚参数，不改动最大上下文、流式输出或任何预设开关。" },
      { k: "HTTP 400 排错", v: "接口不支持惩罚或次级采样参数时点「清零惩罚项」；Claude 报参数互斥时在酒馆连接「排除请求体参数」填入 top_p。" },
    ],
    budget: [
      { k: "两套思考开关", v: "「返回思考内容」控制 API 原生推理，「输出思考面板」控制正文前 <draft> 块，两者彼此独立。" },
      { k: "回复长度配额", v: "「最大回复长度」会同时计入原生思考耗时与字数消耗，高思考建议保留 16384–32768。" },
    ],
    banned: [
      { k: "作用范围", v: "仅在发送给模型前清理旧 AI 正文叙述中的命中词条，自动跳过人物对白、代码块、摘要及外部扩展标签，界面与本地存档不变。" },
      { k: "加词注意", v: "建议添加整词套话或副词短语，避免加入常见实词；纯英文词条自动按完整单词匹配。" },
    ],
    regex_beautify: [
      { k: "仅影响显示", v: "美化正则仅在前端渲染阶段将标签转为折叠卡或交互卡，不改动聊天存档与发给模型的文本；其中「选择 / 批注」需开启酒馆助手渲染。" },
    ],
    regex_cleaner: [
      { k: "仅发前清理", v: "历史清洗仅在组装请求发给模型前生效，不影响屏幕展示与聊天存档；支持按最近对话深度保留状态栏、小结与总结。" },
    ],
    regex_other: [
      { k: "双端与扩展", v: "「清洗完结标记」在所有楼层同时清理界面显示与发送内容中的 </ToBeContinue>；其余第三方或自定义正则均归入本组统一管理。" },
    ],
  };

  const ITEM_TOOLTIPS = {
    yd_persona_lingyin: "温厚平易、重市井烟火与寻常人情的写手风格。",
    yd_persona_lilith: "坦率热辣、擅长直白肉文与感官张力的写手风格。",
    yd_persona_ark: "冷静严谨、注重规则边界与条件盘点的写手风格。",
    yd_persona_dafeiyu: "热情憨直、高投入且剧情与亲密戏皆全力接戏的写手风格。",
    yd_core_rules_roleplay: "玩家扮演主角与 AI 对戏，守住因果知情与代写边界。",
    yd_core_rules_story: "玩家不控制特定角色，由 AI 统一扮演全员并推进剧情。",
    yd_pov_1st: "默认以“我”亲见亲闻和贴身感受展开，支持按需切视角。",
    yd_pov_2nd: "默认以“你”贴身视角展开叙述，支持按剧情需要切换。",
    yd_pov_3rd_limited: "默认第三人称限知跟随当前主角，支持切视角并严防隔空读心。",
    yd_pov_omniscient: "自由切换多方场所与众人内心活动，适合群像或故事模式。",
    yd_style_light_novel: "明快灵动的轻小说对话节奏、鲜活画面感与人物交互氛围。",
    yd_style_light_literature: "清冷透明的青春物语氛围与留白余韵，克制少闹腾。",
    yd_style_delicate: "擅写心理试探、动作错位与微末物感，质感偏沉静克制。",
    yd_style_erotica: "日常自然推进，进入暧昧与欢爱时直白饱满刻画感官热度。",
    yd_style_pulp_smut: "日常干净利落，一入亲密即泼辣直写体液声响与露骨对白。",
    yd_style_web_brisk: "直切矛盾与筹码交锋，短句推进利落有爽感。",
    yd_style_slice_of_life: "平实白描生活细节与口语停顿，不下概括性情感标签。",
    yd_style_classical: "清朗古典雅正语感，使用古风对白腔调与传统尺度计量。",
    yd_style_literary_formal: "沉稳厚重、重器物分量与现实逻辑，适合正剧史诗或科幻。",
    yd_pace_slow: "将时间定格在眼下数分钟细写当下互动，禁止跳跃切景。",
    yd_pace_auto: "逢冲突情感转折写深，平淡赶路过场利落收短带过。",
    yd_pace_fast: "略去静态铺景与客套寒暄，直推意图交锋与结果落定。",
    yd_pace_jump: "简略跳过漫长等待与赶路空窗期，直接切往新时间地点。",
    yd_length_short: "正文锚定 400–800 字，写实聚焦核心对话或动作往来。",
    yd_length_medium: "正文锚定 800–1200 字，写实展开互动与局势变化。",
    yd_length_long: "正文锚定 1200–1800 字，充分铺展群戏层次与细节。",
    yd_writing_spec_general: "规范双引号分段，禁用报告腔、陈旧模板句与跨轮复述。",
    yd_writing_spec_relaxed: "放开句式修辞限制，保留双引号直出台词、分段与防复述。",
    yd_focus_balance: "顺着本轮最有戏眼的切面自然分配笔墨，不机械平均。",
    yd_focus_dialogue: "突出连续台词追问与话中藏锋，动作神态仅作轻描辅助。",
    yd_focus_action: "聚焦近身招架、躲闪发力、受力碰触等连续肢体动态。",
    yd_focus_appearance: "在光线与移动间顺带勾勒眉眼衣着风韵，不列外貌档案清单。",
    yd_focus_psychology: "深挖视角内人物的内心权衡与情绪暗流，其余人借言行带出。",
    yd_focus_environment: "借光线明暗、冷热空气与空间氛围烘托当下处境心境。",
    yd_desc_attire: "细化衣着材质纹理、剪裁褶皱及穿脱弄乱弄湿后的照应。",
    yd_desc_sensory: "贴近冷暖触感、气味声响、呼吸吐息与受力沉坠感。",
    yd_desc_action: "写清动作发力轻重、步法换步与格挡碰触时的吃劲反应。",
    yd_desc_expression: "刻画眼神游移、眉眼收放与开口换气嗓音的细微神态。",
    yd_desc_subtext: "借对话分寸、目光停驻与停顿演出弦外之意，不另点破。",
    yd_desc_atmosphere: "随场所切换融入光影冷暖、声息与局促空旷感来衬托心境。",
    yd_desc_climax: "在剧情冲突、情绪爆发或转折顶点放慢镜头聚焦冲击特写。",
    yd_nsfw_bias_neutral: "不限性别组合与强弱站位，均衡写实双方反应与感官实感。",
    yd_nsfw_bias_male: "面向男女亲密关系，侧重视觉美感、感官冲击与直接热词。",
    yd_nsfw_bias_female: "面向男女亲密关系，侧重情绪暗流与贴身温热细腻的感官实感。",
    yd_nsfw_bias_bl: "面向男男亲密互动，突出各自性格张力、身形触感与对应直白词。",
    yd_nsfw_bias_gl: "面向女女亲密互动，突出柔韧贴合、细腻探寻与对应直白词。",
    yd_nsfw_detail_diversity: "按性格经历区分敏感点、喜好节奏、体能与事后温存差异。",
    yd_nsfw_detail_onomatopoeia: "依湿滑度与节奏变化在贴靠抽送间融入多样声响拟声词。",
    yd_nsfw_detail_dirty_talk: "保留贴合性格的床上露骨撩拨、直白追问或粗口调情对白。",
    yd_nsfw_detail_fluids: "写实刻画汗水唾津爱液精液湿痕及压迫发红痕迹并照应。",
    yd_add_self_romance: "在非死仇关系下，角色易把寻常互动或冷淡误解为在意好感。",
    yd_add_dihua: "各人习惯把主角随口一言一行脑补成高人布局并敬畏配合。",
    yd_add_shura: "关联角色暗中争宠较劲，同场吃味试探但仍保住各自性格。",
    yd_add_coincidence: "仅破局时适度触发一次合情理巧合，防止剧情陷入僵持死结。",
    yd_add_comedy: "以正经姿态演荒诞错位，在日常设定下制造反差喜剧感。",
    yd_add_lust: "设定全员处于发情高欲主导状态，直白露骨地主动交缠索欢。",
    yd_add_corruption: "角色底线与羞耻心理在欲念刺激下崩塌，渐从抗拒滑向沉溺。",
    yd_add_innocent: "设定全部角色心性单纯天真、言行坦荡，少城府与阴暗揣测。",
    yd_add_yandere: "角色对亲近对象抱有强烈排他独占欲，细微疏离即警觉偏执。",
    yd_add_tsundere: "角色惯于口是心非、好面子别扭挑刺，私下关照暗藏偏心。",
    yd_input_continue: "跳过已写出的主角言行复述，纯发继续或无输入时直接顺接。",
    yd_input_continue_story: "视玩家写定的事件台词为已发生画面，直接续写后续发展。",
    yd_input_expand: "将你的输入写成正文开场画面再接写，纯催更时直接续写。",
    yd_input_expand_story: "把玩家提供的梗概设想写活成开场正文，再顺势向下推演。",
    yd_player_control_strict: "最严控：绝不替主角补说台词、做动作或作任何态度定论。",
    yd_player_control_extend: "仅代写无风险走动与简短日常应答，抉择与表态留给你。",
    yd_player_control_free: "允许代写双向互动至阶段节点，仍严守你已明确表达的拒绝。",
    yd_cot_heavy: "完整推理时空输入、必要状态变动、信息盲区与核心戏份。",
    yd_cot_heavy_story: "故事模式完整推演时空前提、必要状态变动、盲区与核心戏份。",
    yd_cot_light: "保留核心推理检查并大幅精简推演篇幅，响应速度更快。",
    yd_cot_light_story: "精简故事模式推演并直切角色布局，兼顾连贯与出字速度。",
    yd_cot_multi_char: "三人以上同场时先排定发言行动次序，防止群戏混乱插话。",
    yd_cot_subtext: "提前理顺心理盘算与嘴上应付的错位，铺垫未挑明的情绪。",
    yd_cot_foreshadowing: "开写前扫一眼未了约定与场外动向，恰巧搭上便顺手呼应。",
    yd_cot_anti_sycophancy: "严卡各人亲见亲闻边界，防止无端读心让步或迎合妥协。",
    yd_cot_anti_repeat: "动笔前先避开近几轮用腻的情绪动作及感官套路，仅写新变化。",
    yd_cot_output_draft: "正文前输出可折叠 <draft> 构思步骤，方便追踪推演思路。",
    yd_feat_scene_status: "正文前附加 <scene> 时间地点人物状态，配合美化卡片。",
    yd_feat_inline_comment: "仅在剧情转折、伏笔或关键状态变动处附 1 条 ※ 批注。",
    yd_feat_scene_summary: "文末附带 2–4 句客观事件变化小结，帮助长对话回忆对齐。",
    yd_feat_action_options: "文末固定给出 4 项不同走向的后续剧情建议，不剧透暗线。",
    yd_feat_format_compat: "自动核查并兼容角色卡或前文另行约定的面板与变量标签格式。",
    yd_task_continue: "紧接历史最新对话，按当前全部启用规则正常推演续写本轮。",
    yd_task_full_summary: "下轮暂停续写与常规格式，整理 <recap> 总结后自动切回。",
  };

  const PARAM_TOOLTIPS = {
    profiles: {
      gemini4_low: "Gemini 4 轻量档：思考 low、回复 16384、惩罚清零。",
      gemini4_high: "Gemini 4 深度档（默认）：思考 high、回复 32768、惩罚清零。",
      claude: "Claude 推荐档：思考 medium、回复 16384、惩罚清零。",
      deepseek: "DeepSeek 档：思考 auto、回复 16384、温度 1.3、惩罚清零。",
    },
    effort: {
      auto: "交由接口或模型自适应分配原生思考深度。",
      min: "最低思考投入，首字最快但复杂推演偏浅。",
      low: "轻量思考投入，日常互动快且省回复额度。",
      medium: "中等思考深度，在响应速度与逻辑间均衡。",
      high: "高深度思考推演，长线与群像连贯最稳定。",
      max: "最高档思考配额，耗时最长，仅供极限推演。",
    },
    switches: {
      request_thoughts: "向接口请求返回原生思考内容（与输出 <draft> 面板独立）。",
      should_stream: "逐字实时流式显示，关闭则整段生成完成后再一并呈现。",
    },
    inputs: {
      max_completion_tokens: "单次回复最大 Token 上限（与原生思考共享额度）。",
      max_context: "随请求发送给模型的历史上下文窗口上限。",
      temperature: "采样随机度，越小越稳保守、越大越灵动（常用 1.0）。",
      top_p: "累计概率采样截断范围，通常保持默认 1.0 即可。",
      top_k: "每步仅从前 K 个高概率候选中采样，0 表示禁用。",
      min_p: "过滤低于最高概率指定比例的极冷门词，0 表示禁用。",
      top_a: "依最高候选概率动态收窄采样范围，0 表示禁用。",
      frequency_penalty: "按出现频次降低同词复用倾向，0 表示禁用。",
      presence_penalty: "抑制上文已出现过的话题与词汇重复，0 表示禁用。",
      repetition_penalty: "按比例压低重复片段的惩罚系数，1.0 表示禁用。",
    },
  };

  const REGEX_TOOLTIPS = {
    "[美化] 状态栏": "仅影响显示：把正文前 <scene> 渲染为顶部场景卡。",
    "[美化] 小结": "仅影响显示：把文末 <summary> 渲染为简洁摘要卡。",
    "[美化] 总结": "仅影响显示：把 <recap> 排版为四分区回顾档案卡。",
    "[美化] 选择": "仅影响显示（需酒馆助手）：把 <options> 渲染为建议卡。",
    "[美化] 批注": "仅影响显示（需酒馆助手）：把 ※ 批注转为可编辑笔记卡。",
    "[美化] 思考": "仅影响显示：把 <draft> 折叠收起并隔离各类思考。",
    "清洗完结标记": "显示与发前全层清理：在所有楼层清理 </ToBeContinue>。",
    "[历史清洗] 标签过滤": "仅发前清理：发送前剔除历史中的 <draft> 与 <options>。",
    "[历史清洗] 状态栏": "仅发前清理：发送时仅保留近 6 层 <scene> 并跳过更早栏位。",
    "[历史清洗] 小结": "仅发前清理：发送时仅保留近 20 层 <summary> 场景小结。",
    "[历史清洗] 总结": "仅发前清理：发送时仅保留近 30 层 <recap> 全文总结。",
    "[历史清洗] 禁词": "仅发前清理：发前清理叙述命中词，保留对白、标签与显示。",
  };

  const LEGACY_REGEX_TOOLTIP_MAP = {
    "隐藏完结标记": "清洗完结标记",
    "历史标签过滤": "[历史清洗] 标签过滤",
    "历史状态栏清理": "[历史清洗] 状态栏",
    "历史小结清理": "[历史清洗] 小结",
    "历史总结清理": "[历史清洗] 总结",
    "历史禁词清洗": "[历史清洗] 禁词",
  };

  function resolveItemTooltip(sec, item) {
    if (!item) return "";
    if (ITEM_TOOLTIPS[item.id]) return ITEM_TOOLTIPS[item.id];
    if (sec && sec.key === "AI人设") {
      return "切换为该自定义写手风格与对应主题配色。";
    }
    return "";
  }

  function resolveRegexTooltip(rx) {
    if (!rx) return "";
    const name = String(rx.name || "").trim();
    const mapped = LEGACY_REGEX_TOOLTIP_MAP[name] || name;
    return REGEX_TOOLTIPS[mapped] || "控制该预设正则条目在当前预设中的启用状态。";
  }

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

  // 模型方案仅管理推理/回复上限/采样/惩罚/思维链开关，绝不修改 max_context、should_stream 或任何提示词条目
  const PARAM_PROFILES = [
    {
      id: "gemini4_low",
      label: "Gemini4-low",
      settings: {
        reasoning_effort: "low",
        max_completion_tokens: 16384,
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
      id: "gemini4_high",
      label: "Gemini4-high",
      settings: {
        reasoning_effort: "high",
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
      settings: {
        reasoning_effort: "medium",
        max_completion_tokens: 16384,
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
      id: "deepseek",
      label: "DeepSeek",
      settings: {
        reasoning_effort: "auto",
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
  ];

  const REGEX_BEAUTIFY_PREFIX = "[美化]";
  const REGEX_CLEANER_PREFIX = "[历史清洗]";
  const LEGACY_CLEANER_NAMES = {
    "历史标签过滤": true,
    "历史状态栏清理": true,
    "历史小结清理": true,
    "历史总结清理": true,
    "历史禁词清洗": true,
  };
  const BANNED_REGEX_ID = "b2c3d4e5-2106-4e8a-9b10-111122220006";
  const BANNED_REGEX_NAME = "[历史清洗] 禁词";
  const LEGACY_BANNED_REGEX_NAME = "历史禁词清洗";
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

  function normalizeRegexEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.id || "").trim();
    const name = String(raw.script_name || raw.scriptName || id).trim();
    const enabled = typeof raw.enabled === "boolean" ? raw.enabled : !Boolean(raw.disabled);
    return { id: id, name: name, enabled: enabled };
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
      if (norm.id && !liveById[norm.id]) liveById[norm.id] = norm;
      if (norm.name && !liveByName[norm.name]) liveByName[norm.name] = norm;
      order.push(norm);
    });

    if (presetArr.length > 0) {
      const result = [];
      const used = [];
      presetArr.forEach(function (item) {
        const norm = normalizeRegexEntry(item);
        if (!norm) return;
        const match = (norm.id && liveById[norm.id]) || (norm.name && liveByName[norm.name]) || null;
        const merged = {
          id: (match && match.id) || norm.id,
          presetId: norm.id || "",
          name: (match && match.name) || norm.name,
          enabled: match ? match.enabled : norm.enabled,
        };
        if (match && used.indexOf(match) === -1) used.push(match);
        result.push(merged);
      });
      order.forEach(function (item) {
        if (used.indexOf(item) === -1) result.push(item);
      });
      return result;
    }

    return order;
  }

  function classifyRegexSections(regexList) {
    const safeList = Array.isArray(regexList) ? regexList : [];
    const beautifyItems = [];
    const cleanerItems = [];
    const otherItems = [];

    safeList.forEach(function (rx) {
      const name = String(rx.name || "").trim();
      const id = String(rx.id || "").trim();
      if (name.indexOf(REGEX_BEAUTIFY_PREFIX) === 0) {
        beautifyItems.push(rx);
      } else if (name.indexOf(REGEX_CLEANER_PREFIX) === 0 || LEGACY_CLEANER_NAMES[name] || id === BANNED_REGEX_ID) {
        cleanerItems.push(rx);
      } else {
        otherItems.push(rx);
      }
    });

    const groups = [];
    if (beautifyItems.length > 0) {
      groups.push({ key: "beautify", title: "美化", helpKey: "regex_beautify", items: beautifyItems });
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
      const itemName = String(item.script_name || item.scriptName || "").trim();
      if (itemId && spec.ids.indexOf(itemId) !== -1) {
        byId.push(idx);
      } else if (spec.name && itemName === spec.name) {
        byName.push(idx);
      }
    });
    return byId.length > 0 ? byId : byName;
  }

  function applyRegexToggleToTavernList(list, target, nextEnabled) {
    const arr = Array.isArray(list) ? list : [];
    const hitIndices = findRegexTargetIndices(arr, target);
    if (!hitIndices.length) return arr.slice();
    return arr.map(function (item, idx) {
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

  const BANNED_EXEMPTION_GUARD = (function buildBannedExemptionGuard() {
    const tick = String.fromCharCode(96);
    const tilde = String.fromCharCode(126);
    const tick3 = tick + tick + tick;
    const tilde3 = tilde + tilde + tilde;
    const nativeJoined = "think(?:ing)?|thought|reasoning|scratchpad|antThinking";
    const wrapTags = ["scene", "summary", "recap", "options"];
    const wrapsJoined = wrapTags.join("|");
    const safeInline = "em|strong|i|b|u|s|del|ins|sub|sup|mark|small|ruby|rt|rp|span|a|font|p|blockquote|br|hr|q|cite";
    const nestedGroups = ["(?:UpdateVariable|VariableEdit|Variables)", "(?:details|aside)", "(?:div|table)"];
    const flatExt = "Variable|status|statusbar|status_bar|status_block|panel|hud|memory|attribute|inventory|quest|info|character|log|thinking_process|cot|pre|code|script|style|html|head|body|form|textarea|select|svg|math";

    const tagCloseLeaders = nativeJoined + "|style|details|aside|" + wrapsJoined;
    const draftAnchorLb = "(?<=^|\\n|<\\/(?:" + tagCloseLeaders + ")>)[ \\t]*";
    const tagStartAnchor = "(?<=^|\\n|<\\/(?:draft|" + tagCloseLeaders + ")>)[ \\t]*";

    const realDraftClose = "(?:(?<=^|\\n)[ \\t]*|(?<=<draft\\b[^<>\\r\\n]*>[^\\r\\n]*))(?<!" + tick + ")<\\/draft\\b[ \\t]*>[ \\t]*(?=\\r?\\n|$|<)";
    const draftLbBody = "(?:[^<]|(?!" + realDraftClose + ")<)*";
    const renderedCardStop = "<\\/(?:details|aside)>\\s*<style\\b";
    const outerLeakStop = "<\\/(?:draft|" + nativeJoined + ")\\b|" + renderedCardStop;

    const openNativeBase = "(?<!" + tick + "[^" + tick + "\\r\\n]*)<(?:" + nativeJoined + ")(?=[\\s>])[^<>]*>(?:[^<]|(?!(?<!" + tick + ")<\\/(?:" + nativeJoined + ")\\b[^<>]*>|" + renderedCardStop + ")<)*";
    const openDraftLb = "(?<!" + openNativeBase + ")" + draftAnchorLb + "<draft(?=[\\s>])[^<>]*>" + draftLbBody;
    const openNativeLb = "(?<!" + draftAnchorLb + "<draft(?=[\\s>])[^<>]*>" + draftLbBody + ")" + openNativeBase;

    const closedDraftSkip = "(?<=(?:^|\\n|<\\/(?:" + tagCloseLeaders + ")>)[ \\t]*)<draft(?=[\\s>])[^<>]*>" + draftLbBody + "<\\/draft\\b[^<>]*>";
    const closedNativeSkip = "(?<!" + tick + "[^" + tick + "\\r\\n]*)<(?:" + nativeJoined + ")(?=[\\s>])[^<>]*>(?:[^<]|(?!(?<!" + tick + ")<\\/(?:" + nativeJoined + ")\\b)<)*<\\/(?:" + nativeJoined + ")\\b[^<>]*>";

    const noBtRaw = "(?:[^" + tick + "]|" + tick + "(?!" + tick + tick + ")|(?<!(?:^|\\n)[ \\t]*)" + tick3 + ")*";
    const noTdRaw = "(?:[^" + tilde + "]|" + tilde + "(?!" + tilde + tilde + ")|(?<!(?:^|\\n)[ \\t]*)" + tilde3 + ")*";
    const noBtOpen = "(?:[^" + tick + "<]|" + tick + "(?!" + tick + tick + ")|(?<!(?:^|\\n)[ \\t]*)" + tick3 + "|(?!" + outerLeakStop + ")<)*";
    const noTdOpen = "(?:[^" + tilde + "<]|" + tilde + "(?!" + tilde + tilde + ")|(?<!(?:^|\\n)[ \\t]*)" + tilde3 + "|(?!" + outerLeakStop + ")<)*";
    const renderedHtmlBt = tick3 + "html\\r?\\n<!doctype html>(?:[^<]|(?!<\\/html\\b[^>]*>\\r?\\n" + tick3 + ")<)*<\\/html\\b[^>]*>\\r?\\n" + tick3;
    const fencePrefixBt = "(?:[^" + tick + "<]|" + tick + "(?!" + tick + tick + ")|(?<!(?:^|\\n)[ \\t]*)" + tick3 + "(?!html\\r?\\n<!doctype html>)|" + renderedHtmlBt + "|" + closedDraftSkip + "|" + closedNativeSkip + "|(?<=^|\\n)[ \\t]*" + tick3 + "(?!html\\r?\\n<!doctype html>)[^\\r\\n]*\\r?\\n" + noBtRaw + "(?<=^|\\n)[ \\t]*" + tick3 + "[ \\t]*(?=\\r?\\n|$)|<)*";
    const openFenceLb = "^" + fencePrefixBt + "(?<=^|\\n)[ \\t]*" + tick3 + "[^\\r\\n]*(?:\\r?\\n" + noBtOpen + ")?";
    const fencePrefixTd = "(?:[^" + tilde + "<]|" + tilde + "(?!" + tilde + tilde + ")|(?<!(?:^|\\n)[ \\t]*)" + tilde3 + "|" + closedDraftSkip + "|(?<=^|\\n)[ \\t]*" + tilde3 + "[^\\r\\n]*\\r?\\n" + noTdRaw + "(?<=^|\\n)[ \\t]*" + tilde3 + "[ \\t]*(?=\\r?\\n|$)|<)*";
    const openTildeLb = "^" + fencePrefixTd + "(?<=^|\\n)[ \\t]*" + tilde3 + "[^\\r\\n]*(?:\\r?\\n" + noTdOpen + ")?";

    const dblSpan = "(?<!" + tick + ")" + tick + tick + "(?!" + tick + ")(?:[^" + tick + "\\r\\n]|(?<!" + tick + ")" + tick + "(?!" + tick + "))*?(?<!" + tick + ")" + tick + tick + "(?!" + tick + ")";
    const sglSpan = "(?<!" + tick + ")" + tick + "(?!" + tick + ")[^" + tick + "\\r\\n]*(?<!" + tick + ")" + tick + "(?!" + tick + ")";
    const openDbl = "(?<!" + tick + ")" + tick + tick + "(?!" + tick + ")(?:[^" + tick + "\\r\\n]|(?<!" + tick + ")" + tick + "(?!" + tick + "))*";
    const openSgl = "(?<!" + tick + ")" + tick + "(?!" + tick + ")[^" + tick + "\\r\\n]*";
    const openInlineTickLb = "(?:^|\\n)(?:[^" + tick + "\\r\\n]|" + dblSpan + "|" + sglSpan + ")*(?:" + openDbl + "|" + openSgl + ")";

    const openRenderedBoxLb = '<details\\b[^<>]*class="yd-(?:think|summary|recap)-box"[^<>]*>(?:[^<]|(?!<\\/details>\\s*<style>)<)*|<aside\\b[^<>]*class="yd-scene-card"[^<>]*>(?:[^<]|(?!<\\/aside>\\s*<style>)<)*';
    const openStyleBody = "<style\\b[^<>]*>(?:[^<]|(?!<\\/style>)<)*";
    const openCommentBody = "<!--(?:[^-<]|-(?!->)|(?!" + outerLeakStop + ")<)*";
    const openNestedBodies = nestedGroups.map(function (grp) {
      return "<" + grp + "\\b(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!<\\/" + grp + "\\b[^<>]*>|" + outerLeakStop + ")<)*";
    });
    const openFlatBody = "<(?:" + flatExt + ")\\b(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!<\\/(?:" + flatExt + ")\\b[^<>]*>|" + outerLeakStop + ")<)*";
    const nestedNames = nestedGroups.join("|");
    const knownNonFlat = safeInline + "|ToBeContinue|draft|" + wrapsJoined + "|" + nativeJoined + "|" + nestedNames;
    const nonInlineClose = "<\\/(?!(?:" + safeInline + "|" + nestedNames + ")\\b)[a-zA-Z_][\\w:-]*\\b[^<>]*>";
    const customLineXmlBody = "(?<=(?:^|\\n)[ \\t]*)<(?!(?:" + knownNonFlat + ")\\b)[a-zA-Z_][\\w:-]*(?=[\\s>])(?![^<>]*\\/>)[^<>]*>(?:[^<]|(?!" + nonInlineClose + "|" + outerLeakStop + ")<)*";
    const wrapGroup = tagStartAnchor + "(?:" + wrapTags.map(function (t) {
      return "<" + t + "(?=[ \\t>])[^<>]*>(?:[^<]|(?!<\\/" + t + "\\b[^<>]*>|<\\/(?:draft|" + nativeJoined + ")\\b)<)*";
    }).join("|") + ")";

    const branches = ["“[^”\\r\\n]*", "「[^」\\r\\n]*", "『[^』\\r\\n]*", "(?:^|\\n)[ \\t]*※[^\\r\\n]*", "<[a-zA-Z\\/!?][^<>\\r\\n]*"]
      .concat([openInlineTickLb, openRenderedBoxLb, openStyleBody, openFenceLb, openTildeLb, openDraftLb, openNativeLb, openCommentBody])
      .concat(openNestedBodies)
      .concat([openFlatBody, customLineXmlBody, wrapGroup]);
    return "(?<!" + branches.join("|") + ")";
  })();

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

  function applyBannedRegexToTavernList(list, nextFindRegex) {
    const arr = Array.isArray(list) ? list : [];
    let found = false;
    let sampleScope = null;
    const mapped = arr.map(function (item) {
      if (!item) return item;
      if (!sampleScope && typeof item.scope === "string" && item.scope) {
        sampleScope = item.scope;
      }
      const itemId = String(item.id || "");
      const itemName = String(item.script_name || item.scriptName || "");
      if (itemId === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME || itemName === LEGACY_BANNED_REGEX_NAME) {
        found = true;
        const next = Object.assign({}, item);
        if ("find_regex" in next || !("findRegex" in next)) next.find_regex = nextFindRegex;
        if ("findRegex" in next) next.findRegex = nextFindRegex;
        if ("replace_string" in next || !("replaceString" in next)) next.replace_string = "";
        if ("replaceString" in next) next.replaceString = "";
        return next;
      }
      return item;
    });
    if (!found) {
      const fallbackEntry = {
        id: BANNED_REGEX_ID,
        script_name: BANNED_REGEX_NAME,
        enabled: true,
        find_regex: nextFindRegex,
        replace_string: "",
        trim_strings: [],
        source: {
          user_input: false,
          ai_output: true,
          slash_command: false,
          world_info: false,
          reasoning: false,
        },
        destination: {
          display: false,
          prompt: true,
        },
        run_on_edit: true,
        min_depth: null,
        max_depth: null,
      };
      if (sampleScope) fallbackEntry.scope = sampleScope;
      mapped.push(fallbackEntry);
    }
    return mapped;
  }

  function applyBannedRegexToPreset(preset, nextFindRegex) {
    if (!preset) return false;
    if (!preset.extensions) preset.extensions = {};
    if (!Array.isArray(preset.extensions.regex_scripts)) preset.extensions.regex_scripts = [];
    let found = false;
    preset.extensions.regex_scripts.forEach(function (item) {
      if (!item) return;
      const itemName = String(item.scriptName || "");
      if (String(item.id || "") === BANNED_REGEX_ID || itemName === BANNED_REGEX_NAME || itemName === LEGACY_BANNED_REGEX_NAME) {
        item.findRegex = nextFindRegex;
        item.replaceString = "";
        found = true;
      }
    });
    if (!found) {
      preset.extensions.regex_scripts.push({
        id: BANNED_REGEX_ID,
        scriptName: BANNED_REGEX_NAME,
        disabled: false,
        placement: [2],
        findRegex: nextFindRegex,
        replaceString: "",
        trimStrings: [],
        runOnEdit: true,
        markdownOnly: false,
        promptOnly: true,
      });
    }
    return true;
  }

  function writePresetBannedWords(preset, words) {
    if (!preset) return [];
    const clean = normalizeBannedWords(words);
    if (!preset.extensions) preset.extensions = {};
    if (!preset.extensions.tavern_helper) preset.extensions.tavern_helper = { scripts: [], variables: {} };
    if (!preset.extensions.tavern_helper.variables) preset.extensions.tavern_helper.variables = {};
    preset.extensions.tavern_helper.variables.yd_banned_words = clean;
    applyBannedRegexToPreset(preset, compileBannedRegex(clean));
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
    return nextState;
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

  function matchParamProfile(settings) {
    const s = settings && typeof settings === "object" ? settings : DEFAULT_PARAM_SETTINGS;
    for (let i = 0; i < PARAM_PROFILES.length; i++) {
      const prof = PARAM_PROFILES[i];
      const spec = prof.settings;
      const keys = Object.keys(spec);
      let matched = true;
      for (let j = 0; j < keys.length; j++) {
        const k = keys[j];
        const a = s[k];
        const b = spec[k];
        if (typeof b === "number") {
          if (Math.abs(Number(a) - b) > 1e-4) {
            matched = false;
            break;
          }
        } else if (a !== b) {
          matched = false;
          break;
        }
      }
      if (matched) return prof;
    }
    return null;
  }

  function applyParamProfile(preset, profileId) {
    const prof = PARAM_PROFILES.find(function (p) { return p.id === profileId; });
    if (!prof) return null;
    writePresetSettings(preset, prof.settings);
    return prof;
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

  function resetDefaultParamSettings(preset) {
    return writePresetSettings(preset, DEFAULT_PARAM_SETTINGS);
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
    const effW = Math.min(drawerW || 344, safeVW - margin * 2);
    const effH = Math.min(drawerH || 480, safeVH - margin * 2);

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
    const cw = Math.max((containerRect && containerRect.width) || 344, m * 2 + 120);
    const ch = Math.max((containerRect && containerRect.height) || 460, m * 2 + 80);
    const maxW = Math.max(120, cw - m * 2);
    const effW = Math.min(popW || maxW, maxW);
    const effH = Math.min(popH || 140, ch - m * 2);

    const cLeft = (containerRect && containerRect.left) || 0;
    const cTop = (containerRect && containerRect.top) || 0;
    const aLeft = ((anchorRect && anchorRect.left) || cLeft) - cLeft;
    const aTop = ((anchorRect && anchorRect.top) || cTop) - cTop;
    const aBottom = ((anchorRect && anchorRect.bottom) || (cTop + aTop + 18)) - cTop;

    const spaceBelow = ch - aBottom - m;
    const spaceAbove = aTop - m;
    const placeAbove = spaceBelow < effH + 6 && spaceAbove > spaceBelow;
    const rawTop = placeAbove ? (aTop - effH - 6) : (aBottom + 6);
    const top = Math.round(clampNumber(rawTop, m, Math.max(m, ch - effH - m)));
    const left = Math.round(clampNumber(aLeft - 8, m, Math.max(m, cw - effW - m)));

    return { left: left, top: top, width: Math.round(effW), placement: placeAbove ? "top" : "bottom" };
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
    HELP_TOPICS: HELP_TOPICS,
    ITEM_TOOLTIPS: ITEM_TOOLTIPS,
    PARAM_TOOLTIPS: PARAM_TOOLTIPS,
    REGEX_TOOLTIPS: REGEX_TOOLTIPS,
    resolveItemTooltip: resolveItemTooltip,
    resolveRegexTooltip: resolveRegexTooltip,
    DEFAULT_PARAM_SETTINGS: DEFAULT_PARAM_SETTINGS,
    PARAM_PROFILES: PARAM_PROFILES,
    PARAM_BOUNDS: PARAM_BOUNDS,
    REGEX_BEAUTIFY_PREFIX: REGEX_BEAUTIFY_PREFIX,
    REGEX_CLEANER_PREFIX: REGEX_CLEANER_PREFIX,
    REQUIRED_SINGLE_GROUPS: REQUIRED_SINGLE_GROUPS,
    BANNED_REGEX_ID: BANNED_REGEX_ID,
    BANNED_REGEX_NAME: BANNED_REGEX_NAME,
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
    formatRegexLabel: formatRegexLabel,
    normalizeRegexEntry: normalizeRegexEntry,
    mergePresetRegexes: mergePresetRegexes,
    classifyRegexSections: classifyRegexSections,
    applyRegexToggleToTavernList: applyRegexToggleToTavernList,
    applyRegexToggleToPreset: applyRegexToggleToPreset,
    normalizeBannedWords: normalizeBannedWords,
    compileBannedRegex: compileBannedRegex,
    readPresetBannedWords: readPresetBannedWords,
    writePresetBannedWords: writePresetBannedWords,
    applyBannedRegexToTavernList: applyBannedRegexToTavernList,
    applyBannedRegexToPreset: applyBannedRegexToPreset,
    addBannedWord: addBannedWord,
    removeBannedWord: removeBannedWord,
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
    matchParamProfile: matchParamProfile,
    applyParamProfile: applyParamProfile,
    zeroSamplingPenalties: zeroSamplingPenalties,
    resetDefaultParamSettings: resetDefaultParamSettings,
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

  function loadPanelState() {
    try {
      const raw = getHostWin().localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const tab = parsed.activeTab;
        return {
          open: Boolean(parsed.open),
          activeTab: (tab === "params" || tab === "regex" || tab === "assistant") ? tab : "preset",
          xRatio: typeof parsed.xRatio === "number" ? clampNumber(parsed.xRatio, 0, 1) : 0.92,
          yRatio: typeof parsed.yRatio === "number" ? clampNumber(parsed.yRatio, 0, 1) : 0.24,
        };
      }
    } catch (e) {}
    return { open: false, activeTab: "preset", xRatio: 0.92, yRatio: 0.24 };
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
      `  --yd-accent-border: rgba(212, 107, 148, 0.48);`,
      `  --yd-glow: rgba(212, 107, 148, 0.28);`,
      `  --yd-fg: var(--SmartThemeBodyColor, #ece4ea);`,
      `  --yd-bg: var(--SmartThemeBlurTintColor, rgba(28, 24, 31, 0.94));`,
      `  --yd-surface: color-mix(in srgb, var(--yd-fg) 6%, transparent);`,
      `  --yd-border: color-mix(in srgb, var(--yd-fg) 15%, transparent);`,
      `  position: fixed; z-index: 9998;`,
      `  font-family: var(--mainFontFamily, "PingFang SC", "Microsoft YaHei", sans-serif);`,
      `  color: var(--yd-fg); font-size: 13px; line-height: 1.45;`,
      `}`,
      `#${ROOT_EL_ID} * { box-sizing: border-box; }`,
      `#${ROOT_EL_ID} .yd-pill.has-recap { border-color: #d99b43; box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.24), 0 0 12px rgba(217, 155, 67, 0.48); }`,
      `#${ROOT_EL_ID} .yd-recap-banner { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; margin-bottom: 10px; border-radius: 8px; border: 1px solid rgba(217, 155, 67, 0.55); background: rgba(217, 155, 67, 0.14); color: var(--yd-fg); font-size: 12px; }`,
      `#${ROOT_EL_ID} .yd-recap-banner button { flex-shrink: 0; border: 1px solid rgba(217, 155, 67, 0.65); background: rgba(217, 155, 67, 0.22); color: inherit; border-radius: 5px; padding: 2px 8px; font-size: 11.5px; cursor: pointer; font-family: inherit; }`,
      `#${ROOT_EL_ID} .yd-recap-banner button:hover { background: rgba(217, 155, 67, 0.34); }`,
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
      `  background: radial-gradient(circle at 30% 28%, color-mix(in srgb, var(--yd-accent) 16%, transparent), color-mix(in srgb, var(--yd-bg) 70%, transparent));`,
      `  color: var(--yd-accent); opacity: 0.86;`,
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
      `  position: fixed; width: min(344px, calc(100vw - 16px)); height: min(460px, calc(100dvh - 24px));`,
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
      `  border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);`,
      `  border-radius: 6px; padding: 3px 8px; font-size: 11.5px; cursor: pointer; font-family: inherit;`,
      `  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease, color 0.18s ease, background 0.18s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-icon-btn:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }`,
      `#${ROOT_EL_ID} .yd-icon-btn:active { transform: scale(0.97); }`,
      `#${ROOT_EL_ID} .yd-tabs { display: flex; gap: 4px; padding: 6px 11px; border-bottom: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 3%, transparent); flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-tab { flex: 1; min-width: 0; white-space: nowrap; border: 1px solid transparent; background: transparent; color: color-mix(in srgb, var(--yd-fg) 72%, transparent); border-radius: 7px; padding: 5px 4px; font-size: 11.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: color 0.18s ease, background 0.2s ease, border-color 0.2s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease; text-align: center; }`,
      `#${ROOT_EL_ID} .yd-tab:hover { color: var(--yd-fg); background: var(--yd-surface); }`,
      `#${ROOT_EL_ID} .yd-tab:active { transform: scale(0.98); }`,
      `#${ROOT_EL_ID} .yd-tab.is-active { background: linear-gradient(135deg, color-mix(in srgb, var(--yd-accent) 20%, transparent), color-mix(in srgb, var(--yd-accent) 10%, transparent)); border-color: var(--yd-accent-border); color: var(--yd-accent); box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 2px 6px rgba(0,0,0,0.1); }`,
      `#${ROOT_EL_ID} .yd-card-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); flex-wrap: wrap; transition: border-color 0.18s ease; }`,
      `#${ROOT_EL_ID} .yd-muted { font-size: 11.5px; opacity: 0.78; line-height: 1.45; }`,
      `#${ROOT_EL_ID} .yd-link-btn { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); border-radius: 6px; padding: 4px 9px; font-size: 11.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, color 0.18s ease; }`,
      `#${ROOT_EL_ID} .yd-link-btn:hover { background: var(--yd-accent); color: #fff; border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-link-btn:active { transform: scale(0.97); }`,
      `#${ROOT_EL_ID} .yd-body { flex: 1; min-height: 0; padding: 10px 11px; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 10px; scrollbar-gutter: stable; }`,
      `#${ROOT_EL_ID} .yd-body.is-entering > .yd-sec { animation: yd-sec-enter 0.2s cubic-bezier(0.22, 1, 0.36, 1) both; }`,
      `@supports (-moz-appearance: none) { #${ROOT_EL_ID} .yd-body { scrollbar-width: thin; scrollbar-color: var(--yd-accent-border) transparent; } }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar { width: 5px; }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-track { background: transparent; margin: 6px 0; }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-thumb { background: var(--yd-accent-border); border-radius: 999px; }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-thumb:hover { background: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-body::-webkit-scrollbar-button { display: none; height: 0; width: 0; }`,
      `#${ROOT_EL_ID} .yd-sec { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-sec-title { font-size: 11.5px; font-weight: 700; color: var(--yd-accent); letter-spacing: 0.03em; }`,
      `#${ROOT_EL_ID} .yd-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }`,
      `#${ROOT_EL_ID} .yd-sec-head-left { display: flex; align-items: center; gap: 5px; min-width: 0; }`,
      `#${ROOT_EL_ID} .yd-sec-head-right { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }`,
      `#${ROOT_EL_ID} .yd-sec-count { font-size: 10.5px; opacity: 0.72; font-variant-numeric: tabular-nums; }`,
      `#${ROOT_EL_ID} .yd-help-btn { width: 17px; height: 17px; padding: 0; border-radius: 50%; border: 1px solid var(--yd-accent-border); background: var(--yd-surface); color: var(--yd-accent); font-size: 10.5px; font-weight: 700; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-family: inherit; transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-help-btn:hover, #${ROOT_EL_ID} .yd-help-btn.is-active { background: var(--yd-accent-soft); border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-mini-link { border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); border-radius: 5px; padding: 2px 7px; font-size: 11px; cursor: pointer; font-family: inherit; opacity: 0.86; transition: border-color 0.16s ease, color 0.16s ease, opacity 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-mini-link:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); opacity: 1; }`,
      `#${ROOT_EL_ID} .yd-help-popover {`,
      `  position: absolute; z-index: 30; display: none; flex-direction: column; gap: 4px;`,
      `  padding: 9px 11px; border-radius: 9px;`,
      `  border: 1px solid var(--yd-accent-border);`,
      `  background: color-mix(in srgb, var(--yd-bg) 96%, transparent);`,
      `  color: color-mix(in srgb, var(--yd-fg) 94%, transparent);`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 10px 26px rgba(0,0,0,0.36), 0 0 14px var(--yd-glow);`,
      `  backdrop-filter: blur(16px) saturate(140%); -webkit-backdrop-filter: blur(16px) saturate(140%);`,
      `  font-size: 11.5px; line-height: 1.52; max-height: calc(100% - 20px); overflow-y: auto;`,
      `  animation: yd-sec-enter 0.15s ease-out;`,
      `}`,
      `#${ROOT_EL_ID} .yd-help-popover.is-open { display: flex; }`,
      `#${ROOT_EL_ID} .yd-help-popover strong { color: var(--yd-accent); font-weight: 600; }`,
      `#${ROOT_EL_ID} .yd-banned-form { display: flex; gap: 5px; align-items: center; }`,
      `#${ROOT_EL_ID} .yd-input { flex: 1; min-width: 0; height: 28px; padding: 3px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); font-family: inherit; font-size: 12px; outline: none; transition: border-color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-input:focus { border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-btn-sm { height: 28px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; flex-shrink: 0; transition: background 0.16s ease, color 0.16s ease; }`,
      `#${ROOT_EL_ID} .yd-btn-sm:hover { background: var(--yd-accent); color: #fff; }`,
      `#${ROOT_EL_ID} .yd-banned-tags { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }`,
      `#${ROOT_EL_ID} .yd-banned-tag { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); border-radius: 6px; padding: 2px 4px 2px 7px; font-size: 11.5px; max-width: 100%; }`,
      `#${ROOT_EL_ID} .yd-banned-tag-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 220px; }`,
      `#${ROOT_EL_ID} .yd-tag-del { border: none; background: transparent; color: color-mix(in srgb, var(--yd-fg) 62%, transparent); cursor: pointer; font-size: 13px; line-height: 1; padding: 1px 4px; border-radius: 4px; font-family: inherit; transition: color 0.14s ease, background 0.14s ease; }`,
      `#${ROOT_EL_ID} .yd-tag-del:hover { color: #e06c75; background: rgba(224, 108, 117, 0.14); }`,
      `#${ROOT_EL_ID} .yd-chips { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }`,
      `#${ROOT_EL_ID} .yd-chip {`,
      `  border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);`,
      `  border-radius: 7px; padding: 4px 8px; font-size: 12px; cursor: pointer; font-family: inherit;`,
      `  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, color 0.18s ease;`,
      `}`,
      `#${ROOT_EL_ID} .yd-chip:hover { border-color: var(--yd-accent-border); }`,
      `#${ROOT_EL_ID} .yd-chip:active { transform: scale(0.97); }`,
      `#${ROOT_EL_ID} .yd-chip.is-active {`,
      `  background: linear-gradient(135deg, color-mix(in srgb, var(--yd-accent) 20%, transparent), color-mix(in srgb, var(--yd-accent) 10%, transparent));`,
      `  border-color: var(--yd-accent); color: var(--yd-accent); font-weight: 600;`,
      `  box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 0 8px var(--yd-glow);`,
      `}`,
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
      `#${ROOT_EL_ID} .yd-range { flex: 1; min-width: 0; accent-color: var(--yd-accent); cursor: pointer; height: 4px; margin: 0; }`,
      `#${ROOT_EL_ID} .yd-num-input {`,
      `  width: 78px; height: 26px; padding: 2px 6px; border-radius: 6px;`,
      `  border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg);`,
      `  font-family: inherit; font-size: 11.5px; text-align: right; outline: none; font-variant-numeric: tabular-nums;`,
      `}`,
      `#${ROOT_EL_ID} .yd-num-input:focus { border-color: var(--yd-accent); }`,
      `#${ROOT_EL_ID} .yd-param-inline-num { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }`,
      `#${ROOT_EL_ID} .yd-param-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 8px; }`,
      `#${ROOT_EL_ID} .yd-param-field { display: flex; align-items: center; justify-content: space-between; gap: 5px; }`,
      `#${ROOT_EL_ID} .yd-param-field .yd-param-label { font-size: 11px; font-weight: 500; opacity: 0.82; }`,
      `#${ROOT_EL_ID} .yd-param-field .yd-num-input { width: 64px; }`,
      `#${ROOT_EL_ID} .yd-toast {`,
      `  display: none; font-size: 11.5px; padding: 6px 10px;`,
      `  border-top: 1px solid var(--yd-border); background: var(--yd-accent-soft); color: var(--yd-accent);`,
      `}`,
      `#${ROOT_EL_ID} .yd-toast.show { display: block; animation: yd-sec-enter 0.18s ease-out; }`,
      `@media (max-width: 600px) {`,
      `  #${ROOT_EL_ID} .yd-drawer { width: calc(100vw - 16px); }`,
      `  #${ROOT_EL_ID} .yd-chip { min-height: 32px; padding: 6px 10px; }`,
      `  #${ROOT_EL_ID} .yd-tab { min-height: 32px; padding: 6px 3px; font-size: 11px; }`,
      `  #${ROOT_EL_ID} .yd-icon-btn { min-height: 28px; padding: 4px 10px; }`,
      `  #${ROOT_EL_ID} .yd-input { height: 32px; font-size: 16px; }`,
      `  #${ROOT_EL_ID} .yd-num-input { height: 30px; font-size: 14px; }`,
      `  #${ROOT_EL_ID} .yd-btn-sm { height: 32px; padding: 0 12px; }`,
      `  #${ROOT_EL_ID} .yd-help-btn { width: 22px; height: 22px; font-size: 12px; }`,
      `  #${ROOT_EL_ID} .yd-tag-del { padding: 2px 6px; font-size: 15px; }`,
      `}`,
      `@media (prefers-reduced-motion: reduce) {`,
      `  #${ROOT_EL_ID} .yd-pill, #${ROOT_EL_ID} .yd-pill-orbit, #${ROOT_EL_ID} .yd-pill-sparkle path, #${ROOT_EL_ID} .yd-pill-update-dot, #${ROOT_EL_ID} .yd-body.is-entering > .yd-sec, #${ROOT_EL_ID} .yd-toast.show { animation: none !important; }`,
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

    const pill = hd.createElement("button");
    pill.type = "button";
    pill.className = "yd-pill";
    pill.title = "ST-PresetAssistant（点击展开，按住拖动）";
    pill.setAttribute("aria-label", "打开 ST-PresetAssistant 面板");

    const svgNS = "http://www.w3.org/2000/svg";
    const orbitSvg = hd.createElementNS(svgNS, "svg");
    orbitSvg.setAttribute("class", "yd-pill-orbit");
    orbitSvg.setAttribute("viewBox", "0 0 56 56");
    orbitSvg.setAttribute("aria-hidden", "true");
    const orbitCircle = hd.createElementNS(svgNS, "circle");
    orbitCircle.setAttribute("cx", "28");
    orbitCircle.setAttribute("cy", "28");
    orbitCircle.setAttribute("r", "24");
    orbitCircle.setAttribute("fill", "none");
    orbitCircle.setAttribute("stroke", "currentColor");
    orbitCircle.setAttribute("stroke-width", "0.9");
    orbitCircle.setAttribute("stroke-dasharray", "16 14 7 18");
    orbitCircle.setAttribute("stroke-linecap", "round");
    orbitCircle.setAttribute("opacity", "0.45");
    orbitSvg.appendChild(orbitCircle);
    [
      "M45 7.5L45.7 9.8L48 10.5L45.7 11.2L45 13.5L44.3 11.2L42 10.5L44.3 9.8Z",
      "M7.5 16L8 17.6L9.6 18.1L8 18.6L7.5 20.2L7 18.6L5.4 18.1L7 17.6Z",
    ].forEach(function (d) {
      const star = hd.createElementNS(svgNS, "path");
      star.setAttribute("d", d);
      star.setAttribute("fill", "currentColor");
      star.setAttribute("opacity", "0.88");
      orbitSvg.appendChild(star);
    });
    const orbitDot = hd.createElementNS(svgNS, "circle");
    orbitDot.setAttribute("cx", "25");
    orbitDot.setAttribute("cy", "51.8");
    orbitDot.setAttribute("r", "1.35");
    orbitDot.setAttribute("fill", "currentColor");
    orbitDot.setAttribute("opacity", "0.78");
    orbitSvg.appendChild(orbitDot);

    const sparkleSvg = hd.createElementNS(svgNS, "svg");
    sparkleSvg.setAttribute("class", "yd-pill-sparkle");
    sparkleSvg.setAttribute("viewBox", "0 0 24 24");
    sparkleSvg.setAttribute("fill", "currentColor");
    sparkleSvg.setAttribute("aria-hidden", "true");
    [
      "M10 2.5L11.75 8.25L17.5 10L11.75 11.75L10 17.5L8.25 11.75L2.5 10L8.25 8.25Z",
      "M18.5 3L19.35 5.45L21.8 6.3L19.35 7.15L18.5 9.6L17.65 7.15L15.2 6.3L17.65 5.45Z",
      "M18 15.2L18.7 17.3L20.8 18L18.7 18.7L18 20.8L17.3 18.7L15.2 18L17.3 17.3Z",
    ].forEach(function (d) {
      const pEl = hd.createElementNS(svgNS, "path");
      pEl.setAttribute("d", d);
      sparkleSvg.appendChild(pEl);
    });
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
    closeBtn.className = "yd-icon-btn";
    closeBtn.textContent = "✕";
    closeBtn.title = "收起";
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
        const dw = Math.min(344, vw - 16);
        const dh = Math.min(460, vh - 24);
        const dpos = computeDrawerPosition(pos.left, pos.top, pm.w, pm.h, vw, vh, dw, dh);
        drawer.style.left = dpos.left + "px";
        drawer.style.top = dpos.top + "px";
      }
    }

    applyRelativePosition();

    let toastTimer = null;
    let selfUpdateCount = 0;
    let bannedQueue = Promise.resolve();
    let updateCheckResult = null;
    let hasCheckedUpdateOnLoad = false;
    let activeHelpTopic = null;
    const PARAM_ADV_KEY = "yd_assistant_param_adv_open_v1";
    let paramAdvOpen = false;
    try {
      const savedAdv = hw.localStorage && hw.localStorage.getItem(PARAM_ADV_KEY);
      if (savedAdv === "1" || savedAdv === "true") paramAdvOpen = true;
    } catch (e) {}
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

    function openHelpPopover(topicKey, anchorBtn) {
      if (activeHelpTopic === topicKey) {
        closeHelpPopover();
        return;
      }
      const items = topicKey && HELP_TOPICS[topicKey];
      if (!items) return;
      activeHelpTopic = topicKey;
      helpPopover.innerHTML = "";
      helpPopover.setAttribute("data-yd-help-topic", topicKey);
      items.forEach(function (item) {
        const line = hd.createElement("div");
        const strong = hd.createElement("strong");
        strong.textContent = item.k + "：";
        line.appendChild(strong);
        line.appendChild(hd.createTextNode(item.v));
        helpPopover.appendChild(line);
      });

      helpPopover.style.visibility = "hidden";
      helpPopover.classList.add("is-open");
      const dRect = drawer.getBoundingClientRect();
      const bRect = anchorBtn.getBoundingClientRect();
      const maxPopW = Math.min(312, Math.max(180, (dRect.width || 344) - 20));
      helpPopover.style.width = maxPopW + "px";
      const popH = helpPopover.offsetHeight || 120;
      const pos = computePopoverPosition(bRect, dRect, maxPopW, popH, 10);
      helpPopover.style.left = pos.left + "px";
      helpPopover.style.top = pos.top + "px";
      helpPopover.style.width = pos.width + "px";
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
      }, 160);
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

    function showToast(msg) {
      if (cleaned) return;
      toast.textContent = msg;
      toast.classList.add("show");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toast.classList.remove("show");
      }, 2200);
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
        if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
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

    function buildHelpHead(secEl, titleText, topicKey, badgeText, extraRightNodes) {
      const items = topicKey && HELP_TOPICS[topicKey];
      const hasRight = Boolean(extraRightNodes && extraRightNodes.length);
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

      if (badgeText) {
        const countEl = hd.createElement("span");
        countEl.className = "yd-sec-count";
        countEl.textContent = badgeText;
        headLeft.appendChild(countEl);
      }

      if (items) {
        const isOpen = activeHelpTopic === topicKey;
        const helpBtn = hd.createElement("button");
        helpBtn.type = "button";
        helpBtn.className = "yd-help-btn" + (isOpen ? " is-active" : "");
        helpBtn.textContent = "?";
        helpBtn.title = "查看" + titleText + "说明";
        helpBtn.setAttribute("aria-label", titleText + "说明");
        helpBtn.setAttribute("aria-expanded", String(isOpen));
        helpBtn.setAttribute("data-yd-help-toggle", topicKey);
        headLeft.appendChild(helpBtn);

        helpBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openHelpPopover(topicKey, helpBtn);
        });
      }

      headRow.appendChild(headLeft);
      if (hasRight) {
        const headRight = hd.createElement("div");
        headRight.className = "yd-sec-head-right";
        extraRightNodes.forEach(function (node) {
          headRight.appendChild(node);
        });
        headRow.appendChild(headRight);
      }
      secEl.appendChild(headRow);
      return headRow;
    }

    function renderSection(titleText, buildFn, containerClass, helpTopicKey) {
      const sec = hd.createElement("div");
      sec.className = "yd-sec";
      buildHelpHead(sec, titleText, helpTopicKey || null, "", null);
      const wrap = hd.createElement("div");
      wrap.className = containerClass || "yd-chips";
      sec.appendChild(wrap);
      buildFn(wrap, sec);
      body.appendChild(sec);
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

    async function toggleRegexItem(rxItem) {
      if (cleaned) return;
      const api = resolvePresetApi();
      const regexApi = resolveRegexApi();
      const nextEnabled = !rxItem.enabled;
      beginSelfUpdate();
      try {
        if (regexApi && regexApi.updateTavernRegexesWith) {
          await regexApi.updateTavernRegexesWith(function (list) {
            return applyRegexToggleToTavernList(list, rxItem, nextEnabled);
          }, { type: "preset", name: "in_use" });
        }
        if (api && api.updatePresetWith) {
          await api.updatePresetWith("in_use", function (preset) {
            applyRegexToggleToPreset(preset, rxItem, nextEnabled);
            return preset;
          }, { render: "debounced" });
        }
        if (cleaned) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
      } catch (err) {
        showToast("正则切换失败：" + (err && err.message ? err.message : String(err)));
      } finally {
        endSelfUpdate();
      }
    }

    function renderPresetTab(prompts) {
      const sections = buildVisiblePresetSections(prompts);
      if (!sections.length) {
        renderSection("预设条目", function (wrap) {
          const empty = hd.createElement("div");
          empty.className = "yd-muted";
          empty.textContent = "当前预设未检测到可管理的条目。";
          wrap.appendChild(empty);
        });
        return;
      }

      const presetHelpMap = {
        "AI人设": "ai_persona",
        "核心规则": "core_rules",
        "NSFW倾向": "nsfw_bias",
        "附加设定": "add_settings",
        "输入处理": "input_mode",
        "代写边界": "player_control",
        "主思考": "think_main",
        "思考增强": "think_addon",
        "格式要求": "format_spec",
        "核心任务": "core_task",
      };
      sections.forEach(function (sec) {
        const helpKey = presetHelpMap[sec.key] || null;
        renderSection(sec.title, function (wrap) {
          sec.items.forEach(function (item) {
            const btn = hd.createElement("button");
            btn.type = "button";
            btn.className = "yd-chip" + (item.prompt.enabled ? " is-active" : "");
            btn.setAttribute("data-yd-item-id", item.id);
            btn.textContent = item.label;
            const tip = resolveItemTooltip(sec, item);
            if (tip) btn.title = tip;
            btn.addEventListener("click", function () {
              if (item.selectType === "single" && item.prompt.enabled && REQUIRED_SINGLE_GROUPS[sec.key]) {
                showToast("「" + sec.title + "」至少需保留一项开启");
                return;
              }
              mutatePreset(function (p) {
                const liveSec = buildPresetSections(p.prompts || []).find(function (s) { return s.key === sec.key; }) || sec;
                applyDynamicToggle(p.prompts || [], liveSec, item.id);
              });
            });
            wrap.appendChild(btn);
          });
        }, null, helpKey);
      });
    }

    function renderParamsTab(preset) {
      const cur = readPresetSettings(preset);
      const matched = matchParamProfile(cur);

      function commitPatch(patch, toastMsg) {
        mutatePreset(function (p) {
          writePresetSettings(p, patch);
        }, toastMsg);
      }

      // 1. 模型方案
      const profSec = hd.createElement("div");
      profSec.className = "yd-sec";
      profSec.setAttribute("data-yd-section", "param-profiles");

      const zeroBtn = hd.createElement("button");
      zeroBtn.type = "button";
      zeroBtn.className = "yd-mini-link";
      zeroBtn.setAttribute("data-yd-action", "zero-penalties");
      zeroBtn.textContent = "清零惩罚项";
      zeroBtn.title = "清空惩罚与采样过滤参数（保留温度/Top-P）";
      zeroBtn.addEventListener("click", function () {
        mutatePreset(function (p) {
          zeroSamplingPenalties(p);
        }, "已清零惩罚与次级采样参数");
      });

      const resetBtn = hd.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "yd-mini-link";
      resetBtn.setAttribute("data-yd-action", "reset-params");
      resetBtn.textContent = "恢复默认参数";
      resetBtn.title = "恢复全部生成参数至预设默认值";
      resetBtn.addEventListener("click", function () {
        mutatePreset(function (p) {
          resetDefaultParamSettings(p);
        }, "已恢复默认生成参数");
      });

      const profHeadRow = buildHelpHead(
        profSec,
        "模型方案",
        "profiles",
        matched ? "" : "自定义参数",
        [zeroBtn, resetBtn]
      );
      const profBadgeEl = profHeadRow ? profHeadRow.querySelector(".yd-sec-count") : null;
      if (profBadgeEl) profBadgeEl.setAttribute("data-yd-param-badge", "true");

      const chips = hd.createElement("div");
      chips.className = "yd-chips";
      PARAM_PROFILES.forEach(function (prof) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-chip" + (matched && matched.id === prof.id ? " is-active" : "");
        btn.setAttribute("data-yd-profile", prof.id);
        btn.textContent = prof.label;
        if (PARAM_TOOLTIPS.profiles[prof.id]) btn.title = PARAM_TOOLTIPS.profiles[prof.id];
        btn.addEventListener("click", function () {
          mutatePreset(function (p) {
            applyParamProfile(p, prof.id);
          }, "已应用「" + prof.label + "」参数方案");
        });
        chips.appendChild(btn);
      });
      profSec.appendChild(chips);
      body.appendChild(profSec);

      // 2. 思考与长度
      renderSection("思考与长度", function (card) {
        const effortRow = hd.createElement("div");
        effortRow.className = "yd-param-row";
        const effortTop = hd.createElement("div");
        effortTop.className = "yd-param-top";
        const effortLabel = hd.createElement("span");
        effortLabel.className = "yd-param-label";
        effortLabel.textContent = "思考深度";
        effortTop.appendChild(effortLabel);
        effortRow.appendChild(effortTop);

        const effortChips = hd.createElement("div");
        effortChips.className = "yd-chips";
        const effortOpts = cur.reasoning_effort === "min"
          ? [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS)
          : REASONING_EFFORT_OPTIONS;
        effortOpts.forEach(function (opt) {
          const btn = hd.createElement("button");
          btn.type = "button";
          btn.className = "yd-chip" + (cur.reasoning_effort === opt.value ? " is-active" : "");
          btn.setAttribute("data-yd-effort", opt.value);
          btn.textContent = opt.label;
          if (PARAM_TOOLTIPS.effort[opt.value]) btn.title = PARAM_TOOLTIPS.effort[opt.value];
          btn.addEventListener("click", function () {
            if (cur.reasoning_effort === opt.value) return;
            commitPatch({ reasoning_effort: opt.value }, "思考深度已设为 " + opt.value);
          });
          effortChips.appendChild(btn);
        });
        effortRow.appendChild(effortChips);
        card.appendChild(effortRow);

        function buildBudgetRow(labelText, key, quickList) {
          const row = hd.createElement("div");
          row.className = "yd-param-row";
          if (PARAM_TOOLTIPS.inputs[key]) row.title = PARAM_TOOLTIPS.inputs[key];
          const top = hd.createElement("div");
          top.className = "yd-param-inline-num";
          const lbl = hd.createElement("span");
          lbl.className = "yd-param-label";
          lbl.textContent = labelText;
          const numInput = hd.createElement("input");
          numInput.type = "number";
          numInput.className = "yd-num-input";
          numInput.min = String(PARAM_BOUNDS[key].min);
          numInput.max = String(PARAM_BOUNDS[key].max);
          numInput.step = String(PARAM_BOUNDS[key].step);
          numInput.value = String(cur[key]);
          numInput.setAttribute("data-yd-param", key);
          numInput.setAttribute("aria-label", labelText);

          function applyInputVal() {
            const nextVal = normalizeParamValue(key, numInput.value, cur[key]);
            numInput.value = String(nextVal);
            if (nextVal !== cur[key]) {
              const patch = {};
              patch[key] = nextVal;
              commitPatch(patch);
            }
          }
          numInput.addEventListener("change", applyInputVal);
          numInput.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter") {
              ev.preventDefault();
              applyInputVal();
            }
          });
          top.appendChild(lbl);
          top.appendChild(numInput);
          row.appendChild(top);

          const chips = hd.createElement("div");
          chips.className = "yd-chips";
          quickList.forEach(function (q) {
            const btn = hd.createElement("button");
            btn.type = "button";
            btn.className = "yd-chip" + (cur[key] === q.value ? " is-active" : "");
            btn.setAttribute("data-yd-param-quick", key + ":" + q.value);
            btn.textContent = q.label;
            if (PARAM_TOOLTIPS.inputs[key]) btn.title = PARAM_TOOLTIPS.inputs[key];
            btn.addEventListener("click", function () {
              if (cur[key] === q.value) return;
              const patch = {};
              patch[key] = q.value;
              commitPatch(patch);
            });
            chips.appendChild(btn);
          });
          row.appendChild(chips);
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

        const switchRow = hd.createElement("div");
        switchRow.className = "yd-chips";
        [
          { key: "request_thoughts", label: "返回思考内容" },
          { key: "should_stream", label: "流式输出" },
        ].forEach(function (sw) {
          const btn = hd.createElement("button");
          btn.type = "button";
          btn.className = "yd-chip" + (cur[sw.key] ? " is-active" : "");
          btn.setAttribute("data-yd-param", sw.key);
          btn.textContent = sw.label;
          if (PARAM_TOOLTIPS.switches[sw.key]) btn.title = PARAM_TOOLTIPS.switches[sw.key];
          btn.addEventListener("click", function () {
            const patch = {};
            patch[sw.key] = !cur[sw.key];
            commitPatch(patch);
          });
          switchRow.appendChild(btn);
        });
        card.appendChild(switchRow);
      }, "yd-param-card", "budget");

      // 3. 核心采样
      renderSection("核心采样", function (card) {
        function buildSliderRow(labelText, key, sliderStep) {
          const bounds = PARAM_BOUNDS[key];
          const row = hd.createElement("div");
          row.className = "yd-param-row";
          if (PARAM_TOOLTIPS.inputs[key]) row.title = PARAM_TOOLTIPS.inputs[key];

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
          slider.value = String(cur[key]);
          slider.setAttribute("data-yd-slider", key);
          slider.setAttribute("aria-label", labelText);

          const numInput = hd.createElement("input");
          numInput.type = "number";
          numInput.className = "yd-num-input";
          numInput.min = String(bounds.min);
          numInput.max = String(bounds.max);
          numInput.step = String(bounds.step);
          numInput.value = String(cur[key]);
          numInput.setAttribute("data-yd-param", key);
          numInput.setAttribute("aria-label", labelText + " 数值");

          slider.addEventListener("input", function () {
            numInput.value = slider.value;
          });
          slider.addEventListener("change", function () {
            const nextVal = normalizeParamValue(key, slider.value, cur[key]);
            slider.value = String(nextVal);
            numInput.value = String(nextVal);
            if (Math.abs(nextVal - cur[key]) > 1e-4) {
              const patch = {};
              patch[key] = nextVal;
              commitPatch(patch);
            }
          });

          function commitNum() {
            const nextVal = normalizeParamValue(key, numInput.value, cur[key]);
            numInput.value = String(nextVal);
            slider.value = String(nextVal);
            if (Math.abs(nextVal - cur[key]) > 1e-4) {
              const patch = {};
              patch[key] = nextVal;
              commitPatch(patch);
            }
          }
          numInput.addEventListener("change", commitNum);
          numInput.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter") {
              ev.preventDefault();
              commitNum();
            }
          });

          wrap.appendChild(slider);
          wrap.appendChild(numInput);
          row.appendChild(wrap);
          card.appendChild(row);
        }

        buildSliderRow("温度 (Temperature)", "temperature", 0.05);
        buildSliderRow("Top-P", "top_p", 0.01);
      }, "yd-param-card", null);

      // 4. 高级采样与惩罚
      const advSec = hd.createElement("div");
      advSec.className = "yd-sec";
      advSec.setAttribute("data-yd-section", "param-advanced");

      const advToggleBtn = hd.createElement("button");
      advToggleBtn.type = "button";
      advToggleBtn.className = "yd-mini-link";
      advToggleBtn.setAttribute("data-yd-action", "toggle-advanced-params");
      advToggleBtn.textContent = paramAdvOpen ? "收起" : "展开";
      advToggleBtn.title = "展开或收起高级采样与惩罚参数";
      advToggleBtn.setAttribute("aria-expanded", String(paramAdvOpen));

      buildHelpHead(advSec, "高级采样与惩罚", null, "", [advToggleBtn]);

      const advCard = hd.createElement("div");
      advCard.className = "yd-param-card";
      advCard.style.display = paramAdvOpen ? "flex" : "none";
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
        if (PARAM_TOOLTIPS.inputs[field.key]) cell.title = PARAM_TOOLTIPS.inputs[field.key];
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = field.label;
        const inp = hd.createElement("input");
        inp.type = "number";
        inp.className = "yd-num-input";
        inp.min = String(PARAM_BOUNDS[field.key].min);
        inp.max = String(PARAM_BOUNDS[field.key].max);
        inp.step = String(PARAM_BOUNDS[field.key].step);
        inp.value = String(cur[field.key]);
        inp.setAttribute("data-yd-param", field.key);
        inp.setAttribute("aria-label", field.label);

        function commitField() {
          const nextVal = normalizeParamValue(field.key, inp.value, cur[field.key]);
          inp.value = String(nextVal);
          if (Math.abs(nextVal - cur[field.key]) > 1e-4) {
            const patch = {};
            patch[field.key] = nextVal;
            commitPatch(patch);
          }
        }
        inp.addEventListener("change", commitField);
        inp.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter") {
            ev.preventDefault();
            commitField();
          }
        });

        cell.appendChild(lbl);
        cell.appendChild(inp);
        advGrid.appendChild(cell);
      });
      advCard.appendChild(advGrid);
      advSec.appendChild(advCard);
      body.appendChild(advSec);

      advToggleBtn.addEventListener("click", function () {
        paramAdvOpen = !paramAdvOpen;
        try {
          if (hw.localStorage) hw.localStorage.setItem(PARAM_ADV_KEY, paramAdvOpen ? "1" : "0");
        } catch (e) {}
        advToggleBtn.textContent = paramAdvOpen ? "收起" : "展开";
        advToggleBtn.setAttribute("aria-expanded", String(paramAdvOpen));
        advCard.style.display = paramAdvOpen ? "flex" : "none";
      });
    }

    function renderRegexTab(preset) {
      const regexApi = resolveRegexApi();
      let liveList = [];
      if (regexApi && regexApi.getTavernRegexes) {
        try {
          liveList = regexApi.getTavernRegexes({ type: "preset", name: "in_use" }) || [];
        } catch (e) {}
      }
      const presetScripts = (preset && preset.extensions && preset.extensions.regex_scripts) || [];
      const merged = mergePresetRegexes(liveList, presetScripts);
      const groups = classifyRegexSections(merged);

      if (!groups.length) {
        renderSection("正则状态", function (wrap) {
          const empty = hd.createElement("div");
          empty.className = "yd-muted";
          empty.textContent = "当前预设未检测到可管理的预设正则条目。";
          wrap.appendChild(empty);
        });
      } else {
        groups.forEach(function (grp) {
          renderSection(grp.title, function (wrap) {
            grp.items.forEach(function (rx) {
              const btn = hd.createElement("button");
              btn.type = "button";
              btn.className = "yd-chip" + (rx.enabled ? " is-active" : "");
              btn.setAttribute("data-yd-regex-id", rx.id || rx.name);
              btn.textContent = formatRegexLabel(rx.name);
              const tip = resolveRegexTooltip(rx);
              if (tip) btn.title = tip;
              btn.addEventListener("click", function () {
                toggleRegexItem(rx);
              });
              wrap.appendChild(btn);
            });
          }, null, grp.helpKey || null);
        });
      }

      renderBannedWordsSection(preset);
    }

    function mutateBannedWords(transformFn) {
      bannedQueue = bannedQueue.then(async function () {
        if (cleaned) return;
        const api = resolvePresetApi();
        const regexApi = resolveRegexApi();
        if (!api || !api.updatePresetWith) {
          showToast("未检测到预设接口");
          return;
        }
        let outcome = null;
        beginSelfUpdate();
        try {
          let compiledFindRegex = null;
          await api.updatePresetWith("in_use", function (p) {
            const liveWords = readPresetBannedWords(p);
            const res = transformFn(liveWords);
            if (res && res.abort) {
              outcome = res;
              return p;
            }
            const nextRaw = res && Array.isArray(res.words) ? res.words : (Array.isArray(res) ? res : liveWords);
            const written = writePresetBannedWords(p, nextRaw);
            compiledFindRegex = compileBannedRegex(written);
            outcome = { abort: false, words: written, toastMsg: res && res.toastMsg ? res.toastMsg : "" };
            return p;
          }, { render: "debounced" });
          if (outcome && outcome.abort) {
            if (outcome.toastMsg && !cleaned) showToast(outcome.toastMsg);
            return;
          }
          if (regexApi && regexApi.updateTavernRegexesWith && compiledFindRegex !== null) {
            await regexApi.updateTavernRegexesWith(function (list) {
              return applyBannedRegexToTavernList(list, compiledFindRegex);
            }, { type: "preset", name: "in_use" });
          }
          if (cleaned) return;
          await renderFromPreset({ preserveScroll: true, reposition: false });
          if (outcome && outcome.toastMsg) showToast(outcome.toastMsg);
        } catch (err) {
          if (!cleaned) {
            showToast("禁词表更新失败：" + (err && err.message ? err.message : String(err)));
          }
        } finally {
          endSelfUpdate();
        }
      });
      return bannedQueue;
    }

    function renderBannedWordsSection(preset) {
      const words = readPresetBannedWords(preset);
      const sec = hd.createElement("div");
      sec.className = "yd-sec";
      sec.setAttribute("data-yd-section", "banned-words");

      const resetBtn = hd.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "yd-mini-link";
      resetBtn.setAttribute("data-yd-action", "reset-banned-words");
      resetBtn.textContent = "恢复默认";
      resetBtn.title = "恢复内置默认禁词表";
      resetBtn.addEventListener("click", function () {
        mutateBannedWords(function () {
          return {
            words: DEFAULT_BANNED_WORDS,
            toastMsg: "已恢复默认禁词表（" + DEFAULT_BANNED_WORDS.length + " 条）",
          };
        });
      });

      buildHelpHead(
        sec,
        "禁词清洗",
        "banned",
        words.length + " / " + MAX_BANNED_WORDS + " 条",
        [resetBtn]
      );

      const form = hd.createElement("div");
      form.className = "yd-banned-form";
      const input = hd.createElement("input");
      input.type = "text";
      input.className = "yd-input";
      input.maxLength = MAX_BANNED_WORD_LEN;
      input.placeholder = "输入要剔除的词条（最多 " + MAX_BANNED_WORD_LEN + " 字）...";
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
          return { words: res.words, toastMsg: "已添加禁词并更新清洗正则" };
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
      sec.appendChild(form);

      const tagsWrap = hd.createElement("div");
      tagsWrap.className = "yd-banned-tags";
      if (words.length === 0) {
        const empty = hd.createElement("div");
        empty.className = "yd-muted";
        empty.textContent = "当前未配置禁词，发送前不做词条清理。";
        tagsWrap.appendChild(empty);
      } else {
        words.forEach(function (w) {
          const tag = hd.createElement("span");
          tag.className = "yd-banned-tag";
          tag.setAttribute("data-yd-banned-word", w);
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
              return { words: removeBannedWord(liveWords, w), toastMsg: "已移除禁词：" + w };
            });
          });
          tag.appendChild(txt);
          tag.appendChild(del);
          tagsWrap.appendChild(tag);
        });
      }
      sec.appendChild(tagsWrap);
      body.appendChild(sec);
    }

    function renderAssistantTab(activePersona, theme, mergedThemes, baseVerLabel) {
      renderSection("主题配色", function (wrap) {
        const isPresetColor = COLOR_SWATCHES.some(function (sw) { return sw.hex === theme.accent; });
        function saveAndApplyColor(chosenHex) {
          const nextThemes = Object.assign({}, mergedThemes);
          nextThemes[activePersona.key] = chosenHex;
          saveLocalThemes(nextThemes);
          mutatePreset(function (p) {
            writePresetThemeBinding(p, activePersona.key, chosenHex);
          });
        }

        COLOR_SWATCHES.forEach(function (sw) {
          const dotBtn = hd.createElement("button");
          dotBtn.type = "button";
          dotBtn.className = "yd-swatch" + (theme.accent === sw.hex ? " is-active" : "");
          dotBtn.style.background = sw.hex;
          dotBtn.title = sw.name;
          dotBtn.setAttribute("data-yd-swatch", sw.hex);
          dotBtn.addEventListener("click", function () {
            saveAndApplyColor(sw.hex);
          });
          wrap.appendChild(dotBtn);
        });

        const customWrap = hd.createElement("label");
        customWrap.className = "yd-color-wrap" + (!isPresetColor ? " is-active" : "");
        customWrap.title = "自定义颜色";
        const colorInput = hd.createElement("input");
        colorInput.type = "color";
        colorInput.className = "yd-color-input";
        colorInput.value = theme.accent;
        colorInput.addEventListener("change", function () {
          const chosen = normalizeHex(colorInput.value);
          if (chosen) saveAndApplyColor(chosen);
        });
        customWrap.appendChild(colorInput);
        wrap.appendChild(customWrap);
      }, "yd-swatches");

      renderSection("悬浮球位置", function (wrap) {
        const row = hd.createElement("div");
        row.className = "yd-card-row";
        const coord = hd.createElement("span");
        coord.className = "yd-muted";
        coord.textContent = formatPillPosition(state.xRatio, state.yRatio);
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
      }, "yd-sec");

      renderSection("版本与更新", function (wrap) {
        const row = hd.createElement("div");
        row.className = "yd-card-row";
        const statusEl = hd.createElement("div");
        statusEl.className = "yd-muted";
        let statusText = "当前版本：" + baseVerLabel;
        if (updateCheckResult && updateCheckResult.hasUpdate && updateCheckResult.remoteVersion) {
          statusText += " · 发现新版本 " + formatVerTag(updateCheckResult.remoteVersion);
        } else if (updateCheckResult && updateCheckResult.checked) {
          statusText += " · 已是最新";
        } else if (updateCheckResult && !updateCheckResult.checked) {
          statusText += " · 暂未连接更新源";
        }
        statusEl.textContent = statusText;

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
        const autoOn = isAutoUpdateEnabled();
        const autoBtn = hd.createElement("button");
        autoBtn.type = "button";
        autoBtn.className = "yd-chip" + (autoOn ? " is-active" : "");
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
      }, "yd-sec");
    }

    async function renderFromPreset(opts) {
      if (cleaned) return;
      const options = opts || {};
      const preserveScroll = options.preserveScroll !== false;
      const shouldReposition = options.reposition !== false;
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
      const prevScrollTop = preserveScroll ? body.scrollTop : 0;
      body.classList.toggle("is-entering", !preserveScroll);
      body.innerHTML = "";

      if (recapActive) {
        const recapBanner = hd.createElement("div");
        recapBanner.className = "yd-recap-banner";
        recapBanner.setAttribute("data-yd-recap-banner", "true");
        const msgSpan = hd.createElement("span");
        msgSpan.textContent = "全文总结已开启（本轮生成后自动切回续写故事）";
        const closeRecapBtn = hd.createElement("button");
        closeRecapBtn.type = "button";
        closeRecapBtn.textContent = "立即切回";
        closeRecapBtn.addEventListener("click", function () {
          mutatePreset(function (p) {
            const list = p.prompts || [];
            const summaryTarget = list.find(function (x) { return x && getPromptId(x) === "yd_task_full_summary"; });
            if (summaryTarget) summaryTarget.enabled = false;
            const contTarget = list.find(function (x) { return x && getPromptId(x) === "yd_task_continue"; });
            if (contTarget) contTarget.enabled = true;
          }, "已切回「续写故事」，恢复正常续写");
        });
        recapBanner.appendChild(msgSpan);
        recapBanner.appendChild(closeRecapBtn);
        body.appendChild(recapBanner);
      }

      if (state.activeTab === "params") {
        renderParamsTab(preset);
      } else if (state.activeTab === "regex") {
        renderRegexTab(preset);
      } else if (state.activeTab === "assistant") {
        renderAssistantTab(activePersona, theme, mergedThemes, baseVerLabel);
      } else {
        renderPresetTab(prompts);
      }

      if (preserveScroll) {
        body.scrollTop = prevScrollTop;
      } else {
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
    function handleHelpEsc(ev) {
      if (ev && ev.key === "Escape" && activeHelpTopic) {
        closeHelpPopover();
      }
    }
    function handleBodyScroll() {
      if (activeHelpTopic) closeHelpPopover();
    }
    hd.addEventListener("click", handleOutsideHelpClick);
    hw.addEventListener("keydown", handleHelpEsc);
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
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      if (presetChangedSub && typeof presetChangedSub.stop === "function") {
        try { presetChangedSub.stop(); } catch (e) {}
      }
      if (recapAutoOffSub && typeof recapAutoOffSub.stop === "function") {
        try { recapAutoOffSub.stop(); } catch (e) {}
      }
      hw.removeEventListener("resize", handleResize);
      if (hw.visualViewport) {
        hw.visualViewport.removeEventListener("resize", handleResize);
      }
      hd.removeEventListener("click", handleOutsideHelpClick);
      hw.removeEventListener("keydown", handleHelpEsc);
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
        if (!cleaned && selfUpdateCount === 0) renderFromPreset();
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
            mutatePreset(function (p) {
              const list = p.prompts || [];
              const summaryTarget = list.find(function (x) { return x && getPromptId(x) === "yd_task_full_summary"; });
              if (summaryTarget) summaryTarget.enabled = false;
              const contTarget = list.find(function (x) { return x && getPromptId(x) === "yd_task_continue"; });
              if (contTarget) contTarget.enabled = true;
            }, "已自动切回「续写故事」，恢复正常续写");
          }
        } catch (e) {}
      });
    }

    window.addEventListener("pagehide", cleanupPanel);
    if (typeof window.$ === "function") {
      try { window.$(window).on("pagehide", cleanupPanel); } catch (e) {}
    }

    renderFromPreset();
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
