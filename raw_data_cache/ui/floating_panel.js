/**
 * ST-PresetAssistant (Starlight · 星光预设) · 酒馆助手 (JS-Slash-Runner) 悬浮控制面板
 * 自动生成产物：由 scripts/sync_ui.py 调用 scripts/build_panel.mjs (esbuild) 打包生成，请勿直接手改
 */
var __YD_PANEL_BUNDLE__ = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // raw_data_cache/ui/panel/app/main.js
  var main_exports = {};
  __export(main_exports, {
    CoreEngine: () => CoreEngine
  });

  // raw_data_cache/ui/panel/app/store.js
  function createPanelStore(initialState) {
    const runtime = {
      cleaned: false,
      selfUpdateCount: 0,
      autoVolumeRunning: false,
      pendingNotesGen: null,
      pendingAutoVolumeAfterGen: false,
      lastSettledNoteMsgKey: ""
    };
    const ui = initialState && typeof initialState === "object" ? initialState : {};
    return {
      ui,
      runtime,
      isCleaned: function() {
        return runtime.cleaned;
      },
      markCleaned: function() {
        runtime.cleaned = true;
      },
      beginSelfUpdate: function() {
        runtime.selfUpdateCount += 1;
      },
      endSelfUpdate: function() {
        runtime.selfUpdateCount = Math.max(0, runtime.selfUpdateCount - 1);
      },
      isSelfUpdating: function() {
        return runtime.selfUpdateCount > 0;
      },
      setAutoVolumeRunning: function(flag) {
        runtime.autoVolumeRunning = Boolean(flag);
      },
      isAutoVolumeRunning: function() {
        return runtime.autoVolumeRunning;
      }
    };
  }

  // raw_data_cache/ui/panel/app/queues.js
  function createBackgroundQueues(store) {
    function createSerialQueue(onCleaned) {
      let tail = Promise.resolve();
      return function enqueue(taskFn) {
        const run = tail.then(async function() {
          if (store.isCleaned()) return onCleaned ? onCleaned() : void 0;
          return taskFn();
        });
        tail = run.catch(function() {
        });
        return run;
      };
    }
    const runVolumeOp = createSerialQueue(function() {
      return { ok: false, error: "面板已关闭，操作已取消" };
    });
    const enqueueNotes = createSerialQueue();
    const enqueueProfile = createSerialQueue();
    async function runAutoVolume(taskFn) {
      if (store.isCleaned() || store.isAutoVolumeRunning()) return;
      store.setAutoVolumeRunning(true);
      try {
        await taskFn();
      } finally {
        store.setAutoVolumeRunning(false);
      }
    }
    return {
      runVolumeOp,
      enqueueNotes,
      enqueueProfile,
      runAutoVolume
    };
  }

  // raw_data_cache/ui/panel/core/constants.js
  var PRESET_VERSION = "2.0.1";
  var GITHUB_REPO = "NoahFoya/ST-PresetAssistant";
  var GITHUB_REPO_URL = "https://github.com/" + GITHUB_REPO;
  var GITHUB_CHANGELOG_URL = "https://github.com/" + GITHUB_REPO + "/blob/main/CHANGELOG.md";
  var CONTACT_EMAIL = "noahfoya@gmail.com";
  var CONTACT_DISCORD = "noahfoya";
  var LICENSE_NAME = "CC BY-NC-ND 4.0";
  var GITHUB_PACKAGE_URLS = [
    "https://raw.githubusercontent.com/" + GITHUB_REPO + "/main/package.json",
    "https://cdn.jsdelivr.net/gh/" + GITHUB_REPO + "@main/package.json"
  ];
  var ROOT_EL_ID = "yd-floating-root";
  var STYLE_EL_ID = "yd-floating-style";
  var CARD_STYLE_EL_ID = "yd-card-style";
  var PREFS_STORAGE_KEY = "yd_assistant_prefs";
  var PREFS_SCHEMA_VERSION = 2;
  var GLOBAL_PROFILES_VAR = "yd_assistant_profiles";
  var PROFILES_SCHEMA_VERSION = 4;
  var RELEASE_NOTICE = {
    version: PRESET_VERSION,
    title: "更新说明 · v" + PRESET_VERSION,
    highlights: [
      "提示词精修与反模板优化：精简设定头与主思考重复表述；调整 NSFW 增强（夸张生理反应 / 非写实演绎 / 漫画式拟声词）、4 档成人向文风、理想化体质与主动索取，按人物实际设定与处境展开而不再用单一强壮模板覆盖；顺畅小说规范、动作神态、轻小说与大肥鱼 / 莉莉丝人设表述并同步面板提示。",
      "默认模式与内置方案精简：出厂默认互动模式切换为「故事模式」（稳步推进 / 常规剧情阻力 / 适度穿插内心独白 / 深度推演），切回故事模式自动恢复默认内心独白；内置功能方案精简为 5 套（默认 / 日轻 / 暧昧拉扯 / 肉文 / 本子风），非默认方案改为局部覆盖、保留用户自选视角、篇幅、NSFW 倾向与附加设定；内置参数方案去重精简为 4 套（通用默认 / 深度思考 / DeepSeek / Grok），一键对齐出厂默认 high 档位。",
      "桌面端面板支持自定义分辨率：「助手设置 -> 外观」新增面板尺寸设置，内置小（360×490）/ 标准（420×620，默认）/ 大（500×720）三档预设与宽×高自定义输入，超视口自动收缩贴边，移动端保持紧凑布局。"
    ]
  };
  var CARD_TOKEN_NAMES = [
    "--yd-card-bg",
    "--yd-card-surface",
    "--yd-card-fg",
    "--yd-card-muted",
    "--yd-card-border",
    "--yd-card-accent",
    "--yd-card-accent-fg",
    "--yd-card-accent-soft"
  ];
  var CARD_BG_SWATCHES = [
    { hex: "#17171c", name: "曜石黑" },
    { hex: "#1d2f45", name: "普鲁士蓝" },
    { hex: "#2e241f", name: "咖啡棕" },
    { hex: "#2c2538", name: "烟灰紫" },
    { hex: "#efe4d2", name: "羊皮米" },
    { hex: "#e3ece7", name: "冰雾青" },
    { hex: "#faf8fb", name: "云白纸" }
  ];
  var DEFAULT_CARD_THEME_CONFIG = {
    bgHex: "#17171c",
    syncAccent: true,
    customAccentHex: "#c69352"
  };
  var DEFAULT_CARD_FOLD_CONFIG = {
    think: false,
    notes: true,
    summary: true,
    recap: true,
    options: true
  };
  var PANEL_SIZE_PRESETS = [
    { id: "small", label: "小", width: 360, height: 490 },
    { id: "standard", label: "标准", width: 420, height: 620 },
    { id: "large", label: "大", width: 500, height: 720 }
  ];
  var DEFAULT_PANEL_SIZE = { width: 420, height: 620 };
  var PANEL_SIZE_BOUNDS = {
    width: { min: 320, max: 800 },
    height: { min: 380, max: 1e3 }
  };
  var DEFAULT_FLOOR_DISPLAY_MODE = "floor";
  var RENDER_MODULE_IDS = ["yd_writing_spec_render", "yd_add_settings_render", "yd_exec_rules_render"];
  var DEFAULT_EXPANDED_PRESET_CATEGORY = "core_settings";
  var DEFAULT_CORE_TASK_ID = "yd_task_continue";
  var DEFAULT_CORE_TASK_SPEC = {
    enableRenders: true,
    oneShot: false,
    pillTone: "default",
    pillHint: "",
    warn: false,
    toastMsg: ""
  };
  var CORE_TASK_SPECS = {
    yd_task_continue: Object.assign({}, DEFAULT_CORE_TASK_SPEC),
    yd_task_discuss: {
      enableRenders: false,
      oneShot: false,
      pillTone: "warn",
      pillHint: "剧情讨论中",
      warn: true,
      toastMsg: "已开启「剧情讨论」（暂停剧情推进与格式汇总，保留聊天历史与已有总结）"
    },
    yd_task_idle: {
      enableRenders: false,
      oneShot: false,
      pillTone: "warn",
      pillHint: "空载模式中",
      warn: true,
      toastMsg: "已开启「空载模式」（暂缓常规汇总、笔记注入与自动总结，可随时切回）"
    }
  };
  var PRESET_CATEGORIES = [
    {
      key: "core_settings",
      title: "核心设置",
      groups: ["AI人设", "核心规则", "核心任务"]
    },
    {
      key: "narrative",
      title: "叙事要求",
      groups: ["视角", "文风", "节奏", "篇幅", "写作规范", "描写侧重", "描写增强", "内心独白", "NSFW倾向", "NSFW增强"]
    },
    {
      key: "additional",
      title: "附加设定",
      groups: ["剧情倾向", "性格倾向", "NSFW设定"]
    },
    {
      key: "execution",
      title: "执行规则",
      groups: ["输入处理", "代写边界", "剧情控制", "游玩难度", "剧情阻力", "前置思考", "主思考", "格式要求"]
    }
  ];
  var COLOR_SWATCHES = [
    { hex: "#d46b94", name: "绯红" },
    { hex: "#3b9eff", name: "科技蓝" },
    { hex: "#18a4e0", name: "海盐鲸蓝" },
    { hex: "#c69352", name: "琥珀" },
    { hex: "#59a985", name: "翠玉" },
    { hex: "#9575d8", name: "紫藤" },
    { hex: "#828c9c", name: "石板" }
  ];
  var DEFAULT_PANEL_ACCENT = "#c69352";
  var PANEL_TABS = [
    { key: "preset", label: "功能列表" },
    { key: "params", label: "模型参数" },
    { key: "regex", label: "正则" },
    { key: "memory", label: "记忆" },
    { key: "assistant", label: "助手设置" }
  ];
  var REASONING_EFFORT_OPTIONS = [
    { value: "auto", label: "auto" },
    { value: "low", label: "low" },
    { value: "medium", label: "medium" },
    { value: "high", label: "high" },
    { value: "max", label: "max" }
  ];
  var PRESET_HELP_MAP = {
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
    "核心任务": "core_task"
  };
  var HELP_TOPICS = {
    ai_persona: [
      { k: "本组功能", v: "可选的协作搭档语气，默认关闭，不影响其余叙事与规则模块生效。" },
      { k: "使用规则", v: "单选且可关闭；全部关闭时不附加额外人设语气。" }
    ],
    core_rules: [
      { k: "本组功能", v: "设定互动模式，决定由玩家固定扮演主角，还是由 AI 统筹扮演故事中的全部角色。" },
      { k: "跨组联动", v: "单选且必选一项；切至「故事模式」隐藏「代写边界」「游玩难度」、显示「内心独白」「剧情控制」「剧情阻力」，并同步切换「主思考」对应条目。" }
    ],
    pov: [
      { k: "本组功能", v: "设定正文默认采用的人称视角，以及叙述可覆盖的见闻与心理范围。" },
      { k: "使用提醒", v: "单选且可关闭；若角色卡或开场白已约定特定人称，切换前需留意是否一致。" }
    ],
    style: [
      { k: "本组功能", v: "决定正文的语言质感、句式节奏、表达审美与对白风格，适配日常、冲突与NSFW场景。" },
      { k: "适用范围", v: "单选且可关闭；仅调整文字表达方式，不改变原有世界观与人物设定。" }
    ],
    pace: [
      { k: "本组功能", v: "控制本轮剧情的时间流速与事件推进速度，决定细写当前片刻或略过过渡直入下一节点。" },
      { k: "搭配说明", v: "单选且可关闭；本组控制剧情推进快慢，可与下方「篇幅」分别独立配置。" }
    ],
    length: [
      { k: "本组功能", v: "设定单次回复的正文参考字数，或设为「内容优先」随场景内容自适应。" },
      { k: "使用规则", v: "单选且可关闭；默认「内容优先」，仅控制正文体量，不干涉剧情节奏与描写重心。" }
    ],
    writing_spec: [
      { k: "本组功能", v: "按阅读体裁设定正文组织方式：小说偏完整叙事，视觉小说偏对白与即刻反应，RPG模拟偏条件与行动结果。" },
      { k: "使用说明", v: "单选且可关闭；默认「小说」，关闭时不注入体裁规范。" }
    ],
    focus: [
      { k: "本组功能", v: "设定本轮正文的主要描写重心（均衡、对话、动作、外貌、心理或环境）。" },
      { k: "与描写增强区别", v: "单选且可关闭；本组决定整段主笔墨分配，局部补充细节由下方「描写增强」控制。" }
    ],
    desc_addon: [
      { k: "本组功能", v: "针对服饰、感官、潜台词或关键瞬间增加具体描写比重。" },
      { k: "使用规则", v: "支持多选或全部关闭；按当前阅读偏好勾选，可与文风及描写侧重自由搭配。" }
    ],
    monologue: [
      { k: "本组功能", v: "仅在「故事模式」下可用，为角色提供不同程度的内心独白演绎，化入叙述段落与对白自然区分。" },
      { k: "跨组联动", v: "单选且可关闭；切回「角色扮演」时自动隐藏并停用。" }
    ],
    nsfw_bias: [
      { k: "本组功能", v: "决定写NSFW场景时笔墨优先落在哪类细节上：中性向均衡呈现，男性向偏重体态神情与动作张力，女性向偏重切肤体感与心绪起伏。" },
      { k: "设定优先", v: "单选且可关闭；只调整描写重心，不预设主被动关系。" }
    ],
    nsfw_addon: [
      { k: "本组功能", v: "为NSFW场景叠加专项表现：拟声词与喘息台词、夸张生理反应，或放开体力、次数与尺寸限制。" },
      { k: "独立生效", v: "支持多选或全部关闭；即使关闭上方「NSFW倾向」，已勾选条目仍照常生效。" }
    ],
    plot_tendency: [
      { k: "本组功能", v: "为剧情附加额外的故事走向倾向（如自我攻略、迪化脑补、修罗场、巧合或喜剧反差）。" },
      { k: "使用规则", v: "支持多选或全部关闭；作为外在剧情倾向叠加，仍保留各角色原有身份与性格。" }
    ],
    personality_tendency: [
      { k: "本组功能", v: "为在场角色叠加共有的相处性格倾向（无邪、病娇或傲娇）。" },
      { k: "组合提醒", v: "支持多选或全部关闭；方向相反的倾向同时开启会互相抵消。" }
    ],
    nsfw_settings: [
      { k: "本组功能", v: "收纳偏成人向的世界观与体质设定（无论日常互动还是NSFW场景皆作为故事前提持续成立，仅在相关人物或气氛触及时自然体现）。" },
      { k: "生效方式", v: "支持多选或全部关闭；在无关日常场景不强求显露，开启后仍保留各角色原有性格差异。" }
    ],
    input_mode: [
      { k: "本组功能", v: "决定模型如何处理玩家本轮输入——直接承接其结果往下写，或先将其扩写为本轮开场再续写。" },
      { k: "使用规则", v: "单选且可关闭；在角色扮演与故事模式下通用，配合当前控制边界生效。" }
    ],
    player_control: [
      { k: "本组功能", v: "限定模型在角色扮演模式下可代写玩家主角（{{user}}）言行与反应的边界。" },
      { k: "显示条件", v: "单选且可关闭；仅在「角色扮演」模式下显示，切至「故事模式」自动隐藏；各档位均保留玩家明确给出的拒绝与底线。" }
    ],
    story_control: [
      { k: "本组功能", v: "控制故事模式下 AI 单轮的推进范围与关键节点停驻边界（严控关键节点 / 仅控NSFW节点 / 稳步推进 / 自由推进）。" },
      { k: "显示条件", v: "单选且可关闭；仅在「故事模式」下显示，切回「角色扮演」自动隐藏并停用，内置功能方案默认保持预设设置。" }
    ],
    difficulty: [
      { k: "本组功能", v: "调节角色扮演中的事态条件、行动成败与在场角色防备门槛（轻松 / 标准 / 困难），各档均守住人物性格与基本立场。" },
      { k: "显示条件", v: "单选且可关闭；仅在「角色扮演」模式下显示，切至「故事模式」自动隐藏并停用，内置功能方案默认保持预设设置。" }
    ],
    story_resistance: [
      { k: "本组功能", v: "调节故事模式中事态顺逆、冲突代价与各方角色的防备和让步门槛（宽松 / 常规 / 严格），防止剧情或角色无故让步。" },
      { k: "显示条件", v: "单选且可关闭；仅在「故事模式」下显示，切回「角色扮演」自动隐藏并停用，内置功能方案默认保持预设设置。" }
    ],
    think_pre: [
      { k: "本组功能", v: "按需附加三类构思约束：角色知情与立场核对、多人同场互动协调、同人原作与已改写设定校准。" },
      { k: "使用规则", v: "支持多选或全部关闭；即使关闭「主思考」，本组仍独立生效。" }
    ],
    think_main: [
      { k: "本组功能", v: "设定动笔前的构思方式：轻量梳理、深入推演、初案复核或按主要角色视角代入推演。" },
      { k: "显示开关", v: "单选且可关闭；仅控制推理方法，是否在正文前输出思考过程由「输出思考面板」控制。" }
    ],
    format_spec: [
      { k: "本组功能", v: "控制正文前后附带输出的结构化格式块（<draft> 思考草稿、<scene> 场景状态栏、<options> 剧情选项）及兼容外部格式规则。" },
      { k: "联动与方案", v: "支持多选或全部关闭；生成的标签可在「正则」页美化或隐藏，功能方案中可单独配置。" }
    ],
    core_task: [
      { k: "本组功能", v: "决定发送后本轮执行的核心指令：正常续写故事、暂停剧情商讨大纲与设定，或进入空载模式。" },
      { k: "切换机制", v: "单选且必选；切至非续写任务时暂缓写作与格式汇总并保留原开关；剧情讨论保留历史与总结，空载模式同时暂停笔记注入与自动总结。" }
    ],
    profiles: [
      { k: "存储位置", v: "方案跨预设通用，与当前预设解耦；切换下拉框仅加载到编辑器，点击「应用」才会写入当前预设。" },
      { k: "完整覆盖", v: "参数方案保存全部 13 项模型参数，点击「应用」时完整写入当前预设。" }
    ],
    feature_profiles: [
      { k: "存储位置", v: "方案跨预设通用，与当前预设解耦；切换下拉框仅加载到编辑器，点击「应用」才会写入当前预设。" },
      { k: "局部覆盖", v: "单选组支持「保持预设设置 / 不启用（非必选组）/ 具体选项」，多选组支持「保持预设设置 / 不启用 / 使用勾选项」；「主思考」按档位自动匹配当前模式，「代写边界」「游玩难度」仅在角色扮演生效，「内心独白」「剧情控制」「剧情阻力」仅在故事模式生效。" }
    ],
    budget: [
      { k: "本组功能", v: "配置 API 层的模型原生思考深度、最大回复长度（Token）、最大上下文长度（Token），以及原生思考与流式输出开关。" },
      { k: "额度说明", v: "原生思考过程会消耗最大回复长度（Token）额度；调高思考深度时需相应预留足够上限。" }
    ],
    sampling: [
      { k: "本组功能", v: "调节模型采样的随机发散度（Temperature）与候选词概率截断范围（Top-P）。" },
      { k: "使用说明", v: "一般可直接使用参数方案卡片中的预设值，按实际输出表现再做微调。" }
    ],
    advanced: [
      { k: "本组功能", v: "配置次级采样截断（Top-K / Min-P / Top-A）与重复词惩罚参数（频率 / 存在 / 重复惩罚）。" },
      { k: "报错处理", v: "部分 API 不支持惩罚或次级采样参数并报 400 错误时，点击标题右侧可一键清零惩罚项。" }
    ],
    regex_beautify: [
      { k: "本组功能", v: "将正文中的结构化标签在聊天界面渲染为折叠面板、信息卡片或交互选项。" },
      { k: "作用边界", v: "仅影响界面显示，不改聊天记录；剧情选项仅在最近 2 层渲染，其余卡片全楼层生效，均先于隐藏规则执行。" }
    ],
    regex_hide: [
      { k: "本组功能", v: "在界面中隐藏未被美化规则处理的原始结构化标签区块。" },
      { k: "数据保留", v: "全楼层生效：仅隐藏显示，原始标签内容仍完整保留在聊天记录中。" }
    ],
    regex_cleaner: [
      { k: "本组功能", v: "发送历史消息前自动清理过期标签、原生思考标签，并控制近远层摘要/正文切换。" },
      { k: "作用边界", v: "只在发送前清理历史消息，不改界面显示与聊天记录。" }
    ],
    regex_other: [
      { k: "本组功能", v: "存放思考块内标签写入净化、双端完结标记清理，以及第三方扩展或用户新建正则。" },
      { k: "维护操作", v: "支持逐条开关、编辑参数或删除。" }
    ],
    memory_panel: [
      { k: "笔记", v: "保存在当前会话变量中，按编号（#1、#2…）管理，支持可选「关键词：」首行、锁定与玩家侧归档（归档内容对 AI 不可见）；开启后仅在「续写故事」时附带发送。" },
      { k: "摘要", v: "随 AI 回复写在楼层末尾（<summary>），支持可选「关键词：」首行；与总结彼此独立，配合「保留正文层数」决定发给 AI 时是「仅发正文」「仅发摘要」还是「正文+摘要」。" },
      { k: "总结", v: "将选定区间整理为独立总结楼层（<recap>）并隐藏原楼层，支持可选「关键词：」首行与手动取消生成；生成过程不改动当前对话状态。" },
      { k: "存储归属", v: "功能开关与「保留正文层数」随预设保存；自动总结、编号显示、卡片折叠偏好、总结 API、上下文勾选与自定义提示词仅存本机浏览器（重置时保留 API 配置）。" }
    ]
  };
  var ITEM_TOOLTIPS = {
    yd_persona_lingyin: "温和沉稳的协作搭档，侧重生活细节、人情往来与人物细微反应。",
    yd_persona_lilith: "魅魔气质的直爽搭档，聊天讨论时口无遮拦爱讲荤段子，偏爱成人肉戏、情欲纠葛与不同性格下的真实反差。",
    yd_persona_ark: "冷静理性的协作搭档，侧重条件、阻力与处境对行动结果和代价的实际影响。",
    yd_persona_dafeiyu: "蓝鲸看板娘干饭搭档，性格憨直热忱、不挑题材，兼顾日常互动、脑洞展开与成人剧情。",
    yd_core_rules_roleplay: "玩家固定扮演主角 {{user}}，AI 负责环境局势推演与其余在场角色的扮演。",
    yd_core_rules_story: "不设玩家固定主角，玩家从故事外提供前提或走向，AI 统筹扮演故事中的全部角色。",
    yd_pov_1st: "以 {{user}} 的第一人称“我”叙述，只写“我”的当下见闻，不直写他人未表露心理。",
    yd_pov_2nd: "以第二人称“你”指代 {{user}} 叙述，只写“你”的当下见闻，他人心理通过外在言行侧面呈现。",
    yd_pov_3rd_limited: "以 {{user}} 的姓名为主、“他/她”为辅展开第三人称限知叙述，仅写其亲见亲闻，不透视他人心理。",
    yd_pov_omniscient: "采用第三人称全知视角，可在不同地点、势力与人物间切换聚焦并展现各角色私下行动与心理。",
    yd_style_natural: "平实自然的现代白话，从容平视讲故事，用寻常鲜活的细节带出现场实感，对白像真人平时搭腔。",
    yd_style_light_novel: "轻快顺畅、明快好读的现代轻小说笔调，短段落与口语往来鲜明，兼顾日常趣味与紧张转折。",
    yd_style_delicate: "细腻敏锐的心理叙事笔调，从具体由头一层层写出念头转折与情绪起伏，长短句配比衬托心境变化。",
    yd_style_web_brisk: "明快爽利的中文网文笔调，直切焦点、短句轻段因果直推，同时把交手阻碍与互动实感写扎实。",
    yd_style_light_literature: "清朗顺畅、富有文学美感的现代小说笔调，画面层次细腻、景物自然照应人物，情绪与冲突照样写足。",
    yd_style_classical: "以清朗白话为骨、融入古典白话语感与章法，句拍顿挫分明，讲究身份称谓、礼数分寸与举止神态。",
    yd_style_western_trans: "经典外国文学译本语感，重视空间光影与器物质感，长短句层次从容，对白带西式礼节与机锋。",
    yd_style_slice_of_life: "冷静实在的白描路子，短句顺叙、动词准确，重现场实感与平实口语，不由旁白抒情点题。",
    yd_style_erotica: "中文现当代文学情色笔调，用语讲究、画面清楚，日常与亲密性爱均以现代书面语直白写清。",
    yd_style_sensual: "现代情感小说笔调，重吸引试探、距离进退与感情变化，亲密性爱把生理反应与情感拉扯揉在一处。",
    yd_style_pulp_smut: "地道中文通俗成人大白话，直来直去不端文艺架子，直白写清体态观感、性爱动作、体液声响与口语对白。",
    yd_style_fervor: "日系 Galgame 与成人轻小说官能笔调，重贴身情绪沉浸、直白体感与日轻式细腻对白。",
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
    yd_focus_action: "以连贯肢体动态为主体，写清起手、距离进退、发力轻重、触碰受阻、重心变化与伴随的眼神脸色。",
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
    yd_nsfw_detail_manga_sfx: "NSFW场景里按现场实际接触、摩擦、撞击、水声或喘息穿插漫画风拟声词，台词配漫画式直白口吻与停顿。",
    yd_nsfw_detail_exaggerated: "用漫画、本子式夸张笔法放大互动中实际发生的生理反应，具体表现与强弱随各人身体条件、动作深浅与唤起程度展开。",
    yd_nsfw_detail_nonrealistic: "NSFW场景中放开体力、恢复间隔、连续次数、尺寸与承受的现实限制，设定或场景需要超常发挥时按漫画幻想尺度展开，空间与知情照常连贯。",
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
    yd_add_ideal_body: "作为未另作体质说明角色的默认生理前提：体态匀称、身体敏感、体力恢复与承受力高于常人；原设定已写明的体格、尺寸与强弱特征按原设定保留。",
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
    yd_cot_light: "轻度推演：抓住当下场合、已改写前提与 {{user}} 已定言行，再按关键人物的性格、见识、所知信息与交情定出自然应对或自处。",
    yd_cot_light_story: "故事模式轻度推演：抓住当下场合、已写定情节与各人主次，再按关键人物的性格、见识、所知信息与交情定出自然应对或自处。",
    yd_cot_heavy: "深入推演：理清场合与 {{user}} 已定言行，再按人物性格、见识与已知情况想清其看法、顾忌与应对，顺势判断展开或推进。",
    yd_cot_heavy_story: "故事模式深入推演：理清场合与全员主次，再按人物性格、见识与已知情况想清其看法、顾忌与应对，顺势判断展开或推进。",
    yd_cot_review: "初案复核：先拟初步走向，再核对见闻范围、决定是否符合各人性格、交情与当下场合，以及成败代价与互动衔接。",
    yd_cot_review_story: "故事模式初案复核：先拟初步走向，再核对见闻范围、决定是否符合各人性格、交情与当下场合，以及成败代价与互动衔接。",
    yd_cot_role_immersion: "代入推演：挑关键人物按本人经历、性子与已知情况想清如何看待眼前事、有何顾忌及应对，再汇总主次。",
    yd_cot_role_immersion_story: "故事模式代入推演：挑推动场景的关键人物按本人经历、性子与已知情况想清如何看待眼前事、有何顾忌及应对，再汇总主次。",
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
    yd_task_idle: "本轮暂停故事续写以及叙事、附加设定、格式规范、笔记注入与自动总结，按玩家当前指令直接执行。"
  };
  var PARAM_TOOLTIPS = {
    effort: {
      auto: "由 API 或模型自行决定 API 原生思考投入深度。",
      low: "启用低档 API 原生思考投入，耗时与输出 Token 消耗较低。",
      medium: "启用中档 API 原生思考投入，在响应耗时与推理深度间取中间值。",
      high: "启用高档 API 原生思考投入，分配更多推理步骤与 Token 额度。",
      max: "启用最高档 API 原生思考投入，分配上限级推理额度，响应耗时最长。"
    },
    switches: {
      request_thoughts: "控制是否请求 API 返回模型原生思考过程，与预设正文前的 draft 思考面板相互独立。",
      should_stream: "开启时流式逐段输出回复，关闭时等待整条回复生成完毕后一次性返回。"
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
      repetition_penalty: "对重复词句按倍率降低生成概率，默认 1.0 表示不施加额外惩罚。"
    }
  };
  var REGEX_TOOLTIPS = {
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
    "清理 </ToBeContinue> 标记": "双端清理：移除 AI 楼层结尾的 ToBeContinue 完结标记"
  };
  var DEFAULT_PARAM_SETTINGS = {
    reasoning_effort: "high",
    max_completion_tokens: 32768,
    max_context: 2e6,
    temperature: 1,
    top_p: 1,
    top_k: 0,
    min_p: 0,
    top_a: 0,
    frequency_penalty: 0,
    presence_penalty: 0,
    repetition_penalty: 1,
    request_thoughts: true,
    should_stream: true
  };
  var PARAM_PROFILES = [
    {
      id: "default",
      label: "通用默认",
      badge: "high",
      settings: {
        reasoning_effort: "high",
        max_completion_tokens: 32768,
        max_context: 2e6,
        temperature: 1,
        top_p: 1,
        top_k: 0,
        min_p: 0,
        top_a: 0,
        frequency_penalty: 0,
        presence_penalty: 0,
        repetition_penalty: 1,
        request_thoughts: true,
        should_stream: true
      }
    },
    {
      id: "deep_thinking",
      label: "深度思考",
      badge: "max",
      settings: {
        reasoning_effort: "max",
        max_completion_tokens: 32768,
        max_context: 2e6,
        temperature: 1,
        top_p: 1,
        top_k: 0,
        min_p: 0,
        top_a: 0,
        frequency_penalty: 0,
        presence_penalty: 0,
        repetition_penalty: 1,
        request_thoughts: true,
        should_stream: true
      }
    },
    {
      id: "deepseek",
      label: "DeepSeek",
      badge: "auto",
      settings: {
        reasoning_effort: "auto",
        max_completion_tokens: 32768,
        max_context: 2e6,
        temperature: 1.3,
        top_p: 0.95,
        top_k: 0,
        min_p: 0,
        top_a: 0,
        frequency_penalty: 0,
        presence_penalty: 0,
        repetition_penalty: 1,
        request_thoughts: true,
        should_stream: true
      }
    },
    {
      id: "grok",
      label: "Grok",
      badge: "high",
      settings: {
        reasoning_effort: "high",
        max_completion_tokens: 32768,
        max_context: 2e6,
        temperature: 0.75,
        top_p: 0.95,
        top_k: 0,
        min_p: 0,
        top_a: 0,
        frequency_penalty: 0,
        presence_penalty: 0,
        repetition_penalty: 1,
        request_thoughts: true,
        should_stream: true
      }
    }
  ];
  var FEATURE_PROFILES = [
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
        "主思考": ["yd_cot_heavy"]
      }
    },
    {
      id: "light_novel",
      label: "日轻",
      snapshot: {
        "文风": ["yd_style_light_novel"],
        "节奏": ["yd_pace_auto"],
        "写作规范": ["yd_writing_spec_vn"],
        "描写侧重": ["yd_focus_dialogue"],
        "描写增强": [],
        "NSFW增强": [],
        "前置思考": [],
        "主思考": ["yd_cot_light"]
      }
    },
    {
      id: "romance",
      label: "暧昧拉扯",
      snapshot: {
        "文风": ["yd_style_sensual"],
        "节奏": ["yd_pace_slow"],
        "写作规范": ["yd_writing_spec_novel"],
        "描写侧重": ["yd_focus_balance"],
        "描写增强": ["yd_desc_subtext"],
        "NSFW增强": [],
        "前置思考": ["yd_cot_knowledge"],
        "主思考": ["yd_cot_heavy"]
      }
    },
    {
      id: "smut",
      label: "肉文",
      snapshot: {
        "文风": ["yd_style_pulp_smut"],
        "节奏": ["yd_pace_slow"],
        "写作规范": ["yd_writing_spec_novel"],
        "描写侧重": ["yd_focus_balance"],
        "描写增强": ["yd_desc_sensory"],
        "NSFW增强": [],
        "前置思考": [],
        "主思考": ["yd_cot_light"]
      }
    },
    {
      id: "doujin",
      label: "本子风",
      snapshot: {
        "文风": ["yd_style_fervor"],
        "节奏": ["yd_pace_slow"],
        "写作规范": ["yd_writing_spec_vn"],
        "描写侧重": ["yd_focus_balance"],
        "描写增强": ["yd_desc_sensory"],
        "NSFW增强": ["yd_nsfw_detail_manga_sfx", "yd_nsfw_detail_exaggerated", "yd_nsfw_detail_nonrealistic"],
        "前置思考": [],
        "主思考": ["yd_cot_light"]
      }
    }
  ];
  var REGEX_HIDE_PREFIX = "[隐藏]";
  var REGEX_BEAUTIFY_PREFIX = "[美化]";
  var REGEX_CLEANER_PREFIX = "[历史清洗]";
  var NEAR_SUMMARY_REGEX_ID = "b2c3d4e5-2114-4e8a-9b10-111122220014";
  var NEAR_SUMMARY_REGEX_NAME = "[历史清洗] 近层不发摘要";
  var FAR_PROSE_REGEX_ID = "b2c3d4e5-2129-4e8a-9b10-111122220029";
  var FAR_PROSE_REGEX_NAME = "[历史清洗] 远层不发正文";
  var DEFAULT_MEMORY_DEPTH = 10;
  var NOTES_MODULE_ID = "yd_mem_notes";
  var NOTES_STORE_VAR = "yd_notes_v1";
  var NOTES_PROMPT_VAR = "yd_notes_prompt";
  var NOTES_STORE_SCHEMA_VERSION = 2;
  var MAX_NOTES_HISTORY = 30;
  var VOLUMES_MODULE_ID = "yd_mem_volumes";
  var SUMMARY_MODULE_ID = "yd_mem_summary";
  var MEMORY_MANAGED_GROUP_KEY = "记忆";
  var DEFAULT_AUTO_VOLUME_ENABLED = false;
  var DEFAULT_VOLUME_BATCH_SIZE = 20;
  var MIN_VOLUME_BATCH_SIZE = 1;
  var MAX_VOLUME_BATCH_SIZE = 500;
  var VOLUME_MSG_NAME = "总结";
  var VOLUME_EXTRA_KEY = "yd_volume";
  var VOLUME_COVER_EXTRA_KEY = "yd_volume_id";
  var DEFAULT_VOLUME_SUMMARY_PROMPT = [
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
    "- 采用中立、直白的记事叙事口吻，随本卷体量详略得当，不列状态清单或表格，不加总标题前缀、评论感言或 XML 标签。"
  ].join("\n");
  var MEMORY_NOTE_CATEGORIES = ["主线", "关系", "伏笔", "线索", "约定", "状态"];
  var DEFAULT_MEMORY_NOTE_CATEGORY = "备忘";
  var REGEX_PLACEMENT_OPTIONS = [
    { value: 1, key: "user_input", label: "用户输入 [1]" },
    { value: 2, key: "ai_output", label: "AI 输出 [2]" },
    { value: 3, key: "slash_command", label: "快捷命令 [3]" },
    { value: 5, key: "world_info", label: "世界书 [5]" },
    { value: 6, key: "reasoning", label: "推理内容 [6]" }
  ];
  var REGEX_PLACEMENT_SHORT = {
    1: "用户输入",
    2: "AI输出",
    3: "快捷命令",
    5: "世界书",
    6: "推理"
  };
  var REQUIRED_SINGLE_GROUPS = {
    "核心规则": true,
    "核心任务": true
  };
  var FACTORY_BASELINE = {"prompts":[["main",1],["yd_vars_init",1],["yd_persona_lingyin",0],["yd_persona_lilith",0],["yd_persona_ark",0],["yd_persona_dafeiyu",0],["yd_core_rules_roleplay",0],["yd_core_rules_story",1],["story_setting_open",1],["worldInfoBefore",1],["personaDescription",1],["charDescription",1],["charPersonality",1],["scenario",1],["worldInfoAfter",1],["dialogueExamples",1],["story_setting_close",1],["chat_history_open",1],["chatHistory",1],["chat_history_close",1],["yd_pov_1st",0],["yd_pov_2nd",0],["yd_pov_3rd_limited",1],["yd_pov_omniscient",0],["yd_style_natural",1],["yd_style_light_novel",0],["yd_style_delicate",0],["yd_style_web_brisk",0],["yd_style_light_literature",0],["yd_style_classical",0],["yd_style_western_trans",0],["yd_style_slice_of_life",0],["yd_style_sensual",0],["yd_style_erotica",0],["yd_style_pulp_smut",0],["yd_style_fervor",0],["yd_pace_slow",0],["yd_pace_auto",1],["yd_pace_fast",0],["yd_pace_jump",0],["yd_length_adaptive",1],["yd_length_short",0],["yd_length_medium",0],["yd_length_long",0],["yd_length_very_long",0],["yd_length_chapter",0],["yd_writing_spec_novel",1],["yd_writing_spec_vn",0],["yd_writing_spec_rpg",0],["yd_focus_balance",1],["yd_focus_dialogue",0],["yd_focus_action",0],["yd_focus_appearance",0],["yd_focus_psychology",0],["yd_focus_environment",0],["yd_desc_attire",0],["yd_desc_sensory",0],["yd_desc_subtext",0],["yd_desc_climax",0],["yd_monologue_subtle",0],["yd_monologue_balanced",1],["yd_monologue_rich",0],["yd_nsfw_bias_neutral",1],["yd_nsfw_bias_male",0],["yd_nsfw_bias_female",0],["yd_nsfw_detail_manga_sfx",0],["yd_nsfw_detail_exaggerated",0],["yd_nsfw_detail_nonrealistic",0],["yd_writing_spec_render",1],["yd_add_self_romance",0],["yd_add_dihua",0],["yd_add_shura",0],["yd_add_coincidence",0],["yd_add_comedy",0],["yd_add_innocent",0],["yd_add_yandere",0],["yd_add_tsundere",0],["yd_add_lust",0],["yd_add_corruption",0],["yd_add_ideal_body",0],["yd_add_dirty_talk",0],["yd_add_sex_proactive",0],["yd_add_settings_render",1],["yd_input_continue",1],["yd_input_expand",0],["yd_player_control_strict",0],["yd_player_control_extend",0],["yd_player_control_free",0],["yd_story_control_strict",0],["yd_story_control_nsfw",0],["yd_story_control_steady",1],["yd_story_control_free",0],["yd_difficulty_easy",0],["yd_difficulty_normal",0],["yd_difficulty_hard",0],["yd_story_resistance_loose",0],["yd_story_resistance_normal",1],["yd_story_resistance_strict",0],["yd_cot_fanfic_check",0],["yd_cot_knowledge",0],["yd_cot_multi_char",0],["yd_cot_light",0],["yd_cot_light_story",0],["yd_cot_heavy",0],["yd_cot_heavy_story",1],["yd_cot_review",0],["yd_cot_review_story",0],["yd_cot_role_immersion",0],["yd_cot_role_immersion_story",0],["yd_feat_output_draft",1],["yd_feat_scene_status",0],["yd_feat_action_options",1],["yd_feat_format_compat",1],["yd_mem_volumes",1],["yd_mem_notes",1],["yd_mem_summary",1],["yd_exec_rules_render",1],["yd_task_continue",1],["yd_task_discuss",0],["yd_task_idle",0]],"settings":{"reasoning_effort":"high","max_completion_tokens":32768,"max_context":2000000,"temperature":1.0,"top_p":1.0,"top_k":0,"min_p":0,"top_a":0,"frequency_penalty":0,"presence_penalty":0,"repetition_penalty":1.0,"request_thoughts":true,"should_stream":true},"regexScripts":[{"id":"b2c3d4e5-2100-4e8a-9b10-111122220000","scriptName":"净化思考内标签","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/\u003c(?=[\\s\\S]*?\u003c\\/(?:draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\s*>)(?:(?=[\\s\\S]*?\u003c\\/draft\\s*>)(?\u003c=\u003cdraft\\s*>(?:(?!\u003c\\/draft\\s*>)[\\s\\S])*\u003c)(\\/?(?!\\/?(?:draft|br|hr)\\b)[a-zA-Z_\\u4e00-\\u9fff][^\u003c>\\r\\n]*|!--[\\s\\S]*?--)|(?=[\\s\\S]*?\u003c\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\s*>)(?\u003c=\u003c(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\s*>(?:(?!\u003c\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\s*>)[\\s\\S])*\u003c)(\\/?(?!\\/?(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking|br|hr)\\b)[a-zA-Z_\\u4e00-\\u9fff][^\u003c>\\r\\n]*|!--[\\s\\S]*?--))>/gi","replaceString":"`$1$2`","trimStrings":[]},{"id":"b2c3d4e5-2101-4e8a-9b10-111122220001","scriptName":"[美化] 折叠思考面板","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cdraft\\s*>\\s*([\\s\\S]*?)\\s*\u003c\\/draft\\s*>[ \\t]*(?=\\r?\\n|$|\u003c)/gi","replaceString":"\u003cdetails class=\"yd-card yd-fold-box yd-think-box\">\u003csummary class=\"yd-fold-bar\">\u003cspan class=\"yd-fold-dot\" aria-hidden=\"true\">\u003c/span>\u003cspan class=\"yd-fold-title\">思考过程\u003c/span>\u003cspan class=\"yd-fold-arrow\" style=\"display:none\" aria-hidden=\"true\">\u003csvg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\u003cpath d=\"m6 9 6 6 6-6\"/>\u003c/svg>\u003c/span>\u003c/summary>\u003cdiv class=\"yd-fold-body yd-think-body\">\n\n$1\n\n\u003c/div>\u003c/details>","trimStrings":[]},{"id":"b2c3d4e5-2122-4e8a-9b10-111122220022","scriptName":"[隐藏] 隐藏思考面板","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cdraft\\s*>[^\u003c]*(?:(?!\u003c\\/draft\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/draft\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2107-4e8a-9b10-111122220007","scriptName":"[美化] 渲染场景状态栏","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cscene\\s*>\\s*([\\s\\S]*?)\\s*\u003c\\/scene\\s*>[ \\t]*(?=\\r?\\n|$|\u003c)/gi","replaceString":"\u003caside class=\"yd-card yd-scene-card\" aria-label=\"状态栏\">\u003cspan class=\"yd-scene-badge\">场景\u003c/span>\u003cspan class=\"yd-scene-text\">$1\u003c/span>\u003c/aside>","trimStrings":[]},{"id":"b2c3d4e5-2102-4e8a-9b10-111122220002","scriptName":"[美化] 渲染笔记更新","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cupdate_notes\\s*>\\s*([\\s\\S]*?)\\s*\u003c\\/update_notes\\s*>[ \\t]*(?=\\r?\\n|$|\u003c)/gi","replaceString":"\u003cdetails class=\"yd-card yd-fold-box yd-notes-box\" open>\u003csummary class=\"yd-fold-bar\">\u003cspan class=\"yd-fold-dot\" aria-hidden=\"true\">\u003c/span>\u003cspan class=\"yd-fold-title\">笔记更新\u003c/span>\u003cspan class=\"yd-fold-arrow\" style=\"display:none\" aria-hidden=\"true\">\u003csvg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\u003cpath d=\"m6 9 6 6 6-6\"/>\u003c/svg>\u003c/span>\u003c/summary>\u003cdiv class=\"yd-fold-body yd-notes-body\">\n\n$1\n\n\u003c/div>\u003c/details>","trimStrings":[]},{"id":"b2c3d4e5-2108-4e8a-9b10-111122220008","scriptName":"[美化] 渲染摘要","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003csummary\\s*>\\s*([\\s\\S]*?)\\s*\u003c\\/summary\\s*>[ \\t]*(?=\\r?\\n|$|\u003c)/gi","replaceString":"\u003cdetails class=\"yd-card yd-fold-box yd-summary-box\" open>\u003csummary class=\"yd-fold-bar\">\u003cspan class=\"yd-fold-dot\" aria-hidden=\"true\">\u003c/span>\u003cspan class=\"yd-fold-title\">摘要\u003c/span>\u003cspan class=\"yd-fold-arrow\" style=\"display:none\" aria-hidden=\"true\">\u003csvg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\u003cpath d=\"m6 9 6 6 6-6\"/>\u003c/svg>\u003c/span>\u003c/summary>\u003cdiv class=\"yd-fold-body yd-summary-body\">\n\n$1\n\n\u003c/div>\u003c/details>","trimStrings":[]},{"id":"b2c3d4e5-2109-4e8a-9b10-111122220009","scriptName":"[美化] 渲染总结","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003crecap\\s*>\\s*([\\s\\S]*?)\\s*\u003c\\/recap\\s*>[ \\t]*(?=\\r?\\n|$|\u003c)/gi","replaceString":"\u003cdetails class=\"yd-card yd-fold-box yd-recap-box\" open>\u003csummary class=\"yd-fold-bar\">\u003cspan class=\"yd-fold-dot\" aria-hidden=\"true\">\u003c/span>\u003cspan class=\"yd-fold-title\">总结\u003c/span>\u003cspan class=\"yd-fold-arrow\" style=\"display:none\" aria-hidden=\"true\">\u003csvg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\u003cpath d=\"m6 9 6 6 6-6\"/>\u003c/svg>\u003c/span>\u003c/summary>\u003cdiv class=\"yd-fold-body yd-recap-body\">\n\n$1\n\n\u003c/div>\u003c/details>","trimStrings":[]},{"id":"b2c3d4e5-2103-4e8a-9b10-111122220003","scriptName":"[美化] 渲染剧情选项","disabled":false,"minDepth":null,"maxDepth":1,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003coptions\\s*>\\s*([\\s\\S]*?)\\s*\u003c\\/options\\s*>[ \\t]*(?=\\r?\\n|$|\u003c)/gi","replaceString":"\u003cdetails class=\"yd-card yd-fold-box yd-opt-box\" open>\u003csummary class=\"yd-fold-bar\">\u003cspan class=\"yd-fold-dot\" aria-hidden=\"true\">\u003c/span>\u003cspan class=\"yd-fold-title\">剧情选项\u003c/span>\u003cspan class=\"yd-fold-arrow\" style=\"display:none\" aria-hidden=\"true\">\u003csvg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\u003cpath d=\"m6 9 6 6 6-6\"/>\u003c/svg>\u003c/span>\u003c/summary>\u003cdiv class=\"yd-fold-body yd-opt-body\">\n\n$1\n\n\u003c/div>\u003c/details>","trimStrings":[]},{"id":"b2c3d4e5-2121-4e8a-9b10-111122220021","scriptName":"[隐藏] 隐藏剧情选项","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003coptions\\s*>[^\u003c]*(?:(?!\u003c\\/options\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/options\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2123-4e8a-9b10-111122220023","scriptName":"[隐藏] 隐藏场景状态栏","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cscene\\s*>[^\u003c]*(?:(?!\u003c\\/scene\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/scene\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2124-4e8a-9b10-111122220024","scriptName":"[隐藏] 隐藏笔记更新","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cupdate_notes\\s*>[^\u003c]*(?:(?!\u003c\\/update_notes\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/update_notes\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2125-4e8a-9b10-111122220025","scriptName":"[隐藏] 隐藏摘要","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003csummary\\s*>[^\u003c]*(?:(?!\u003c\\/summary\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/summary\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2126-4e8a-9b10-111122220026","scriptName":"[隐藏] 隐藏总结","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003crecap\\s*>[^\u003c]*(?:(?!\u003c\\/recap\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/recap\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2113-4e8a-9b10-111122220013","scriptName":"清理 \u003c/ToBeContinue> 标记","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":true,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?:(?\u003c=\\S)|(?\u003c=^))(?:\\s*(?:\u003c\\/?ToBeContinue(?:\\s*\\/)?>))+\\s*$/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2105-4e8a-9b10-111122220005","scriptName":"[历史清洗] 过滤思考面板与选项","disabled":false,"minDepth":null,"maxDepth":null,"placement":[1,2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*(?:\u003cdraft\\s*>[^\u003c]*(?:(?!\u003c\\/draft\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/draft\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)|\u003coptions\\s*>[^\u003c]*(?:(?!\u003c\\/options\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/options\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$))/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2127-4e8a-9b10-111122220027","scriptName":"[历史清洗] 清理原生思考标签","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\s*>[^\u003c]*(?:(?!\u003c\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2110-4e8a-9b10-111122220010","scriptName":"[历史清洗] 清理场景状态栏","disabled":false,"minDepth":4,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cscene\\s*>[^\u003c]*(?:(?!\u003c\\/scene\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/scene\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2128-4e8a-9b10-111122220028","scriptName":"[历史清洗] 清理笔记更新","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003cupdate_notes\\s*>[^\u003c]*(?:(?!\u003c\\/update_notes\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/update_notes\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2114-4e8a-9b10-111122220014","scriptName":"[历史清洗] 近层不发摘要","disabled":false,"minDepth":0,"maxDepth":9,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003csummary\\s*>[^\u003c]*(?:(?!\u003c\\/summary\\s*>)\u003c[^\u003c]*)*(?:\u003c\\/summary\\s*>[ \\t]*(?:\\r?\\n[ \\t]*)*|$)/gi","replaceString":"","trimStrings":[]},{"id":"b2c3d4e5-2129-4e8a-9b10-111122220029","scriptName":"[历史清洗] 远层不发正文","disabled":false,"minDepth":10,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0,"findRegex":"/(?:^(?=[\\s\\S]*?(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>)(?!(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>)[\\s\\S]+?(?=(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>)|(?\u003c=(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>(?:\\r?\\n\\r?\\n|\\r?\\n(?!\\r?\\n)))(?!\\s*(?:\u003c(?:summary|recap)\\s*>|$))(?:(?!(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>)[\\s\\S])+?(?=(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>)|(?\u003c=(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>)(?:(?!(?\u003c=^|\\n|\u003c\\/[a-zA-Z_]+>)[ \\t]*\u003c(?:summary|recap)\\s*>[\\s\\S]*?\u003c\\/(?:summary|recap)\\s*>)[\\s\\S])+$)/gi","replaceString":"","trimStrings":[]}]};
  var PARAM_BOUNDS = {
    max_completion_tokens: { min: 256, max: 131072, step: 1, integer: true },
    max_context: { min: 4096, max: 2e6, step: 1, integer: true },
    temperature: { min: 0, max: 2, step: 0.01, integer: false },
    top_p: { min: 0, max: 1, step: 0.01, integer: false },
    top_k: { min: 0, max: 500, step: 1, integer: true },
    min_p: { min: 0, max: 1, step: 0.01, integer: false },
    top_a: { min: 0, max: 1, step: 0.01, integer: false },
    frequency_penalty: { min: -2, max: 2, step: 0.05, integer: false },
    presence_penalty: { min: -2, max: 2, step: 0.05, integer: false },
    repetition_penalty: { min: 1, max: 2, step: 0.05, integer: false }
  };
  var VALID_REASONING_EFFORTS = {
    auto: true,
    low: true,
    medium: true,
    high: true,
    max: true
  };
  var PROFILE_SETTING_KEYS = [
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
    "should_stream"
  ];
  var MAX_PARAM_PROFILES = 30;
  var MAX_PARAM_PROFILE_NAME_LEN = 24;

  // raw_data_cache/ui/panel/core/profiles.js
  function generateSchemeProfileId(prefix) {
    const rand = Math.random().toString(36).slice(2, 7);
    return (prefix || "prof_") + Date.now().toString(36) + "_" + rand;
  }
  function createProfileOps(spec) {
    const noun = spec.noun || "方案";
    const idPrefix = spec.idPrefix || "prof_";
    const dataKey = spec.dataKey || "settings";
    const normalizeData = spec.normalizeData;
    const buildExtraFields = spec.buildExtraFields || null;
    function buildRecord(id, label, rawData) {
      const cleanData = normalizeData(rawData);
      const rec = {
        id,
        label
      };
      rec[dataKey] = cleanData;
      if (buildExtraFields) {
        const extra = buildExtraFields(cleanData);
        if (extra && typeof extra === "object") {
          Object.keys(extra).forEach(function(k) {
            rec[k] = extra[k];
          });
        }
      }
      return rec;
    }
    function normalizeRecord(raw) {
      if (!raw || typeof raw !== "object") return null;
      const label = String(raw.label || "").trim().slice(0, MAX_PARAM_PROFILE_NAME_LEN);
      const id = String(raw.id || "").trim();
      if (!label || !id) return null;
      return buildRecord(id, label, raw[dataKey]);
    }
    function normalizeList(list) {
      if (!Array.isArray(list)) return [];
      const seenIds = {};
      const out = [];
      for (let i = 0; i < list.length; i++) {
        const norm = normalizeRecord(list[i]);
        if (!norm || seenIds[norm.id]) continue;
        seenIds[norm.id] = true;
        out.push(norm);
        if (out.length >= MAX_PARAM_PROFILES) break;
      }
      return out;
    }
    function create(profileList, rawLabel, rawData) {
      const list = normalizeList(profileList);
      const label = String(rawLabel || "").trim();
      if (!label) return { ok: false, error: "方案名称不能为空", profiles: list };
      if (label.length > MAX_PARAM_PROFILE_NAME_LEN) {
        return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
      }
      if (list.length >= MAX_PARAM_PROFILES) {
        return { ok: false, error: noun + "最多支持 " + MAX_PARAM_PROFILES + " 个", profiles: list };
      }
      const duplicate = list.some(function(p) {
        return p.label.toLowerCase() === label.toLowerCase();
      });
      if (duplicate) {
        return { ok: false, error: "已存在同名方案「" + label + "」", profiles: list };
      }
      const profile = buildRecord(generateSchemeProfileId(idPrefix), label, rawData);
      return { ok: true, profile, profiles: list.concat([profile]) };
    }
    function update(profileList, profileId, patch) {
      const list = normalizeList(profileList);
      const idx = list.findIndex(function(p) {
        return p.id === profileId;
      });
      if (idx === -1) return { ok: false, error: "未找到目标" + noun, profiles: list };
      const pObj = patch && typeof patch === "object" ? patch : {};
      let nextLabel = list[idx].label;
      if ("label" in pObj) {
        const trimmed = String(pObj.label || "").trim();
        if (!trimmed) return { ok: false, error: "方案名称不能为空", profiles: list };
        if (trimmed.length > MAX_PARAM_PROFILE_NAME_LEN) {
          return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
        }
        const conflict = list.some(function(p) {
          return p.id !== profileId && p.label.toLowerCase() === trimmed.toLowerCase();
        });
        if (conflict) {
          return { ok: false, error: "已存在同名方案「" + trimmed + "」", profiles: list };
        }
        nextLabel = trimmed;
      }
      const nextData = dataKey in pObj ? pObj[dataKey] : list[idx][dataKey];
      const updated = buildRecord(list[idx].id, nextLabel, nextData);
      const nextList = list.slice();
      nextList[idx] = updated;
      return { ok: true, profile: updated, profiles: nextList };
    }
    function remove(profileList, profileId) {
      const list = normalizeList(profileList);
      const next = list.filter(function(p) {
        return p.id !== profileId;
      });
      return { ok: next.length !== list.length, profiles: next };
    }
    return {
      noun,
      dataKey,
      normalizeRecord,
      normalizeList,
      create,
      update,
      remove
    };
  }
  var PARAM_PROFILE_OPS = createProfileOps({
    noun: "参数方案",
    idPrefix: "prof_",
    dataKey: "settings",
    normalizeData: function(raw) {
      return extractProfileSettings(raw);
    },
    buildExtraFields: function(settings) {
      return { badge: settings.reasoning_effort || "" };
    }
  });
  var FEATURE_PROFILE_OPS = createProfileOps({
    noun: "功能方案",
    idPrefix: "feat_",
    dataKey: "snapshot",
    normalizeData: function(raw) {
      return normalizeFeatureSnapshot(raw);
    }
  });
  function getDefaultFeatureProfiles() {
    return FEATURE_PROFILES.map(function(p) {
      return {
        id: p.id,
        label: p.label,
        snapshot: normalizeFeatureSnapshot(p.snapshot)
      };
    });
  }
  function findMissingDefaultProfiles(existingList, defaultList) {
    const existing = Array.isArray(existingList) ? existingList : [];
    const defaults = Array.isArray(defaultList) ? defaultList : [];
    const idSet = {};
    const labelSet = {};
    existing.forEach(function(p) {
      if (!p) return;
      if (p.id) idSet[p.id] = true;
      if (p.label) labelSet[String(p.label).trim().toLowerCase()] = true;
    });
    return defaults.filter(function(d) {
      if (!d || !d.id || !d.label) return false;
      return !idSet[d.id] && !labelSet[String(d.label).trim().toLowerCase()];
    });
  }
  function mergeMissingDefaultProfiles(existingList, defaultList, ops) {
    const norm = ops && typeof ops.normalizeList === "function" ? ops.normalizeList(existingList) : Array.isArray(existingList) ? existingList.slice() : [];
    const missing = findMissingDefaultProfiles(norm, defaultList);
    const avail = Math.max(0, MAX_PARAM_PROFILES - norm.length);
    const toAdd = missing.slice(0, avail);
    return {
      added: toAdd.length,
      skipped: missing.length - toAdd.length,
      profiles: norm.concat(toAdd)
    };
  }
  function getDefaultGlobalProfilesState() {
    return {
      schemaVersion: PROFILES_SCHEMA_VERSION,
      params: { list: getDefaultParamProfiles() },
      features: { list: getDefaultFeatureProfiles() }
    };
  }
  function normalizeGlobalProfilesState(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
    if (!src || src.schemaVersion !== PROFILES_SCHEMA_VERSION) {
      return getDefaultGlobalProfilesState();
    }
    const pRaw = src.params && typeof src.params === "object" && !Array.isArray(src.params) ? src.params : {};
    const fRaw = src.features && typeof src.features === "object" && !Array.isArray(src.features) ? src.features : {};
    const hasParamsList = Array.isArray(pRaw.list);
    const pList = hasParamsList ? PARAM_PROFILE_OPS.normalizeList(pRaw.list) : getDefaultParamProfiles();
    const hasFeaturesList = Array.isArray(fRaw.list);
    const fList = hasFeaturesList ? FEATURE_PROFILE_OPS.normalizeList(fRaw.list) : getDefaultFeatureProfiles();
    return {
      schemaVersion: PROFILES_SCHEMA_VERSION,
      params: { list: pList },
      features: { list: fList }
    };
  }
  function resolveDomainSelectionState(domainList, activeId, matchFn) {
    const list = Array.isArray(domainList) ? domainList : [];
    if (!activeId) {
      return { activeProfile: null, isActive: false, isDirty: false };
    }
    const hit = list.find(function(p) {
      return p && p.id === activeId;
    }) || null;
    if (!hit) {
      return { activeProfile: null, isActive: false, isDirty: false };
    }
    const matched = typeof matchFn === "function" ? Boolean(matchFn(hit)) : true;
    return {
      activeProfile: hit,
      isActive: true,
      isDirty: !matched
    };
  }

  // raw_data_cache/ui/panel/core/regex.js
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
      return arr.map(function(v) {
        return REGEX_PLACEMENT_SHORT[v] || String(v);
      }).join("+");
    }
    return arr.length + " 来源";
  }
  function formatRegexSummary(rx) {
    const effect = formatRegexEffectLabel(rx, true);
    const depth = formatRegexDepthText(rx && rx.minDepth, rx && rx.maxDepth);
    const src = formatRegexPlacementSummary(rx && rx.placement);
    return effect + " · " + depth + " · " + src;
  }
  function formatRegexScopeClause(minDepth, maxDepth) {
    const hasMin = typeof minDepth === "number" && isFinite(minDepth);
    const hasMax = typeof maxDepth === "number" && isFinite(maxDepth);
    if (!hasMin && !hasMax) return "全部楼层";
    if (hasMin && hasMax) return "第 " + minDepth + "~" + maxDepth + " 层";
    if (hasMin) return "第 " + minDepth + " 层及更早";
    return "第 0~" + maxDepth + " 层（最近 " + (maxDepth + 1) + " 层）";
  }
  function resolveRegexTooltip(rx) {
    if (!rx) return "";
    const name = String(rx.name || "").trim();
    const minD = typeof rx.minDepth === "number" && isFinite(rx.minDepth) ? rx.minDepth : null;
    const maxD = typeof rx.maxDepth === "number" && isFinite(rx.maxDepth) ? rx.maxDepth : null;
    const scope = formatRegexScopeClause(minD, maxD);
    const baseDesc = REGEX_TOOLTIPS[name] || formatRegexEffectLabel(rx, false);
    return String(baseDesc).replace(/[。.]\s*$/, "") + "；当前作用域：" + scope + "。";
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
  function normalizeOptionalDepth(val, minAllowed) {
    if (val === null || val === void 0 || String(val).trim() === "") return null;
    const n = Number(val);
    const floor = typeof minAllowed === "number" ? minAllowed : 0;
    return isFinite(n) && n >= floor ? Math.round(n) : null;
  }
  function normalizePlacement(val) {
    const allowed = { 1: true, 2: true, 3: true, 5: true, 6: true };
    const seen = {};
    const out = [];
    if (Array.isArray(val)) {
      val.forEach(function(v) {
        const n = Number(v);
        if (allowed[n] && !seen[n]) {
          seen[n] = true;
          out.push(n);
        }
      });
    } else if (val && typeof val === "object") {
      REGEX_PLACEMENT_OPTIONS.forEach(function(opt) {
        if (val[opt.key]) {
          seen[opt.value] = true;
          out.push(opt.value);
        }
      });
    }
    return out.sort(function(a, b) {
      return a - b;
    });
  }
  function normalizeTrimStrings(val) {
    if (!Array.isArray(val)) return [];
    return val.map(function(s) {
      return String(s === null || s === void 0 ? "" : s);
    }).filter(function(s) {
      return s.length > 0;
    });
  }
  function isTavernRegexShape(raw) {
    if (!raw || typeof raw !== "object") return false;
    return "script_name" in raw || "source" in raw || "destination" in raw;
  }
  function isNormalizedRegexShape(raw) {
    if (!raw || typeof raw !== "object") return false;
    return "name" in raw && "enabled" in raw && !isTavernRegexShape(raw) && !("scriptName" in raw) && !("disabled" in raw);
  }
  function normalizeRegexEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.id || "").trim();
    if (isNormalizedRegexShape(raw)) {
      return {
        id,
        name: String(raw.name || id).trim(),
        enabled: Boolean(raw.enabled),
        findRegex: String(raw.findRegex || ""),
        replaceString: String(raw.replaceString || ""),
        trimStrings: normalizeTrimStrings(raw.trimStrings),
        placement: normalizePlacement(raw.placement),
        markdownOnly: Boolean(raw.markdownOnly),
        promptOnly: Boolean(raw.promptOnly),
        runOnEdit: typeof raw.runOnEdit === "boolean" ? raw.runOnEdit : true,
        minDepth: normalizeOptionalDepth(raw.minDepth, -1),
        maxDepth: normalizeOptionalDepth(raw.maxDepth, 0)
      };
    }
    if (isTavernRegexShape(raw)) {
      const dest = raw.destination && typeof raw.destination === "object" ? raw.destination : {};
      return {
        id,
        name: String(raw.script_name || id).trim(),
        enabled: Boolean(raw.enabled),
        findRegex: String(raw.find_regex || ""),
        replaceString: String(raw.replace_string || ""),
        trimStrings: normalizeTrimStrings(raw.trim_strings),
        placement: normalizePlacement(raw.source),
        markdownOnly: Boolean(dest.display),
        promptOnly: Boolean(dest.prompt),
        runOnEdit: typeof raw.run_on_edit === "boolean" ? raw.run_on_edit : true,
        minDepth: normalizeOptionalDepth(raw.min_depth, -1),
        maxDepth: normalizeOptionalDepth(raw.max_depth, 0)
      };
    }
    return {
      id,
      name: String(raw.scriptName || id).trim(),
      enabled: !Boolean(raw.disabled),
      findRegex: String(raw.findRegex || ""),
      replaceString: String(raw.replaceString || ""),
      trimStrings: normalizeTrimStrings(raw.trimStrings),
      placement: normalizePlacement(raw.placement),
      markdownOnly: Boolean(raw.markdownOnly),
      promptOnly: Boolean(raw.promptOnly),
      runOnEdit: typeof raw.runOnEdit === "boolean" ? raw.runOnEdit : true,
      minDepth: normalizeOptionalDepth(raw.minDepth, -1),
      maxDepth: normalizeOptionalDepth(raw.maxDepth, 0)
    };
  }
  function normalizeRegexList(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    list.forEach(function(item) {
      const norm = normalizeRegexEntry(item);
      if (norm) out.push(norm);
    });
    return out;
  }
  function classifyRegexSections(regexList) {
    const safeList = Array.isArray(regexList) ? regexList : [];
    const beautifyItems = [];
    const hideItems = [];
    const cleanerItems = [];
    const otherItems = [];
    safeList.forEach(function(rx) {
      const name = String(rx.name || "").trim();
      if (name.indexOf(REGEX_BEAUTIFY_PREFIX) === 0) {
        beautifyItems.push(rx);
      } else if (name.indexOf(REGEX_HIDE_PREFIX) === 0) {
        hideItems.push(rx);
      } else if (name.indexOf(REGEX_CLEANER_PREFIX) === 0) {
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
      const id = String(target.id || "").trim();
      return { id, name: String(target.name || "").trim() };
    }
    const sid = String(target || "").trim();
    return { id: sid, name: "" };
  }
  function findRegexTargetIndices(list, target) {
    const spec = resolveRegexTarget(target);
    const arr = Array.isArray(list) ? list : [];
    const byId = [];
    const byName = [];
    arr.forEach(function(item, idx) {
      if (!item) return;
      const itemId = String(item.id || "").trim();
      const itemName = String((isTavernRegexShape(item) ? item.script_name : item.scriptName || item.name) || "").trim();
      if (itemId && spec.id && itemId === spec.id) {
        byId.push(idx);
      } else if (spec.name && itemName === spec.name) {
        byName.push(idx);
      }
    });
    return byId.length > 0 ? byId : byName;
  }
  function ensureTavernList(list) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    return list;
  }
  function getPresetRegexScripts(preset, createIfMissing) {
    if (!preset || typeof preset !== "object") return null;
    if (!preset.extensions) {
      if (!createIfMissing) return null;
      preset.extensions = {};
    }
    if (!Array.isArray(preset.extensions.regex_scripts)) {
      if (!createIfMissing) return null;
      preset.extensions.regex_scripts = [];
    }
    return preset.extensions.regex_scripts;
  }
  function applyRegexToggleToTavernList(list, target, nextEnabled, matchOut) {
    const safeList = ensureTavernList(list);
    const hitIndices = findRegexTargetIndices(safeList, target);
    if (matchOut) matchOut.matched = hitIndices.length > 0;
    if (!hitIndices.length) return safeList.slice();
    const enableFlag = Boolean(nextEnabled);
    return safeList.map(function(item, idx) {
      return hitIndices.indexOf(idx) !== -1 ? Object.assign({}, item, { enabled: enableFlag }) : item;
    });
  }
  function hasUnescapedSlash(body) {
    let escaped = false;
    let inClass = false;
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        escaped = true;
      } else if (ch === "[" && !inClass) {
        inClass = true;
      } else if (ch === "]" && inClass) {
        inClass = false;
      } else if (ch === "/" && !inClass) {
        return true;
      }
    }
    return false;
  }
  function parseRegexLiteral(text) {
    const raw = String(text === null || text === void 0 ? "" : text).trim();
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
    } catch (e) {
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c) {
      const r = Math.floor(Math.random() * 16);
      const v = c === "x" ? r : r & 3 | 8;
      return v.toString(16);
    });
  }
  function parseOptionalDepthField(raw, labelText, minAllowed) {
    const s = raw === null || raw === void 0 ? "" : String(raw).trim();
    if (!s) return { ok: true, value: null };
    const n = Number(s);
    const floor = typeof minAllowed === "number" ? minAllowed : 0;
    if (!isFinite(n) || n < floor || Math.floor(n) !== n) {
      return { ok: false, error: labelText + "须为不小于 " + floor + " 的整数（留空表示不限）" };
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
    const minRes = parseOptionalDepthField(d.minDepth, "起始深度 (minDepth)", -1);
    if (!minRes.ok) return minRes;
    const maxRes = parseOptionalDepthField(d.maxDepth, "截止深度 (maxDepth)", 0);
    if (!maxRes.ok) return maxRes;
    if (minRes.value !== null && maxRes.value !== null && maxRes.value < minRes.value) {
      return { ok: false, error: "截止深度 (maxDepth) 不能小于起始深度 (minDepth)" };
    }
    const trimStrings = Array.isArray(d.trimStrings) ? normalizeTrimStrings(d.trimStrings) : normalizeTrimStrings(String(d.trimStringsText || "").split(/\r?\n/));
    const id = String(existingRx && existingRx.id || d.id || "").trim() || generateRegexUuid();
    return {
      ok: true,
      data: {
        id,
        name,
        enabled: typeof d.enabled === "boolean" ? d.enabled : true,
        findRegex: parsedRe.normalized,
        replaceString: String(d.replaceString === null || d.replaceString === void 0 ? "" : d.replaceString),
        trimStrings,
        placement,
        markdownOnly,
        promptOnly,
        runOnEdit: typeof d.runOnEdit === "boolean" ? d.runOnEdit : true,
        minDepth: minRes.value,
        maxDepth: maxRes.value
      }
    };
  }
  function toTavernRegexRecord(data, existingRaw) {
    const base = existingRaw && typeof existingRaw === "object" && isTavernRegexShape(existingRaw) ? Object.assign({}, existingRaw) : {};
    const p = Array.isArray(data.placement) ? data.placement : normalizePlacement(data.placement);
    base.id = String(existingRaw && existingRaw.id || data.id || "").trim() || generateRegexUuid();
    base.script_name = data.name;
    base.enabled = Boolean(data.enabled);
    base.find_regex = data.findRegex;
    base.replace_string = data.replaceString;
    base.trim_strings = Array.isArray(data.trimStrings) ? data.trimStrings.slice() : normalizeTrimStrings(data.trimStrings);
    base.source = {
      user_input: p.indexOf(1) !== -1,
      ai_output: p.indexOf(2) !== -1,
      slash_command: p.indexOf(3) !== -1,
      world_info: p.indexOf(5) !== -1,
      reasoning: p.indexOf(6) !== -1
    };
    base.destination = {
      display: Boolean(data.markdownOnly),
      prompt: Boolean(data.promptOnly)
    };
    base.run_on_edit = Boolean(data.runOnEdit);
    base.min_depth = data.minDepth === null || typeof data.minDepth === "number" ? data.minDepth : normalizeOptionalDepth(data.minDepth, -1);
    base.max_depth = data.maxDepth === null || typeof data.maxDepth === "number" ? data.maxDepth : normalizeOptionalDepth(data.maxDepth, 0);
    return base;
  }
  function upsertRegexInList(list, data, target, toRecordFn) {
    const hitIndices = findRegexTargetIndices(list, target);
    if (!hitIndices.length) {
      return list.concat([toRecordFn(data, null)]);
    }
    const primary = hitIndices[0];
    const out = [];
    list.forEach(function(item, idx) {
      if (idx === primary) {
        out.push(toRecordFn(data, item));
      } else if (hitIndices.indexOf(idx) === -1) {
        out.push(item);
      }
    });
    return out;
  }
  function upsertRegexInTavernList(list, data, matchTarget) {
    const safeList = ensureTavernList(list);
    const target = matchTarget || { id: data.id, name: data.name };
    return upsertRegexInList(safeList, data, target, toTavernRegexRecord);
  }
  function deleteRegexFromTavernList(list, target, matchOut) {
    const safeList = ensureTavernList(list);
    const hitIndices = findRegexTargetIndices(safeList, target);
    if (matchOut) matchOut.matched = hitIndices.length > 0;
    if (!hitIndices.length) return safeList.slice();
    return safeList.filter(function(_item, idx) {
      return hitIndices.indexOf(idx) === -1;
    });
  }
  function buildFactoryMetaSpecs(baseline) {
    const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
    const rawList = b && Array.isArray(b.regexScripts) ? b.regexScripts : [];
    const specs = [];
    const seen = {};
    rawList.forEach(function(raw) {
      if (!raw || typeof raw !== "object") return;
      const norm = normalizeRegexEntry(raw);
      if (!norm) return;
      const key = norm.id || norm.name;
      if (!key || seen[key]) return;
      seen[key] = true;
      specs.push({
        id: norm.id,
        name: norm.name,
        enabled: norm.enabled,
        findRegex: norm.findRegex,
        replaceString: norm.replaceString,
        trimStrings: norm.trimStrings.slice(),
        placement: norm.placement.slice(),
        markdownOnly: norm.markdownOnly,
        promptOnly: norm.promptOnly,
        runOnEdit: norm.runOnEdit,
        minDepth: norm.minDepth,
        maxDepth: norm.maxDepth
      });
    });
    return specs;
  }
  function restoreFactoryRegexRecords(curList, baseline, fallbackList) {
    const safeCur = Array.isArray(curList) ? curList : [];
    const safeFallback = Array.isArray(fallbackList) ? fallbackList : [];
    const specs = buildFactoryMetaSpecs(baseline);
    const consumed = {};
    const restored = [];
    specs.forEach(function(meta) {
      const target = { id: meta.id, name: meta.name };
      const hitIndices = findRegexTargetIndices(safeCur, target);
      hitIndices.forEach(function(idx) {
        consumed[idx] = true;
      });
      const curRaw = hitIndices.length ? safeCur[hitIndices[0]] : null;
      let findRegex = meta.findRegex;
      let replaceString = meta.replaceString;
      let trimStrings = meta.trimStrings.slice();
      if (!findRegex) {
        const fbIndices = !curRaw && safeFallback.length ? findRegexTargetIndices(safeFallback, target) : [];
        const srcRaw = curRaw || (fbIndices.length ? safeFallback[fbIndices[0]] : null);
        const srcNorm = srcRaw ? normalizeRegexEntry(srcRaw) : null;
        if (!srcNorm || !srcNorm.findRegex) return;
        findRegex = srcNorm.findRegex;
        replaceString = srcNorm.replaceString;
        trimStrings = srcNorm.trimStrings.slice();
      }
      const mergedData = {
        id: curRaw && curRaw.id ? String(curRaw.id).trim() : meta.id,
        name: meta.name,
        enabled: meta.enabled,
        findRegex,
        replaceString,
        trimStrings,
        placement: meta.placement.slice(),
        markdownOnly: meta.markdownOnly,
        promptOnly: meta.promptOnly,
        runOnEdit: meta.runOnEdit,
        minDepth: meta.minDepth,
        maxDepth: meta.maxDepth
      };
      restored.push(toTavernRegexRecord(mergedData, curRaw));
    });
    safeCur.forEach(function(item, idx) {
      if (consumed[idx]) return;
      const norm = normalizeRegexEntry(item);
      if (norm) restored.push(toTavernRegexRecord(norm, item));
    });
    return restored;
  }
  function restoreFactoryRegexesInTavernList(list, baseline, fallbackList) {
    return restoreFactoryRegexRecords(list, baseline, fallbackList);
  }
  function restoreFactoryRegexesInPreset(preset, baseline) {
    const cur = getPresetRegexScripts(preset, true);
    if (!cur) throw new Error("预设对象无效");
    preset.extensions.regex_scripts = restoreFactoryRegexRecords(cur, baseline, null);
    return true;
  }
  function parseDepthInt(rawDepth, label, minAllowed) {
    const str = String(rawDepth === null || rawDepth === void 0 ? "" : rawDepth).trim();
    if (!str) throw new Error((label || "深度") + "不能为空");
    const n = Number(str);
    const floor = typeof minAllowed === "number" ? minAllowed : 0;
    if (!isFinite(n) || Math.floor(n) !== n || n < floor || n > 999) {
      throw new Error((label || "深度") + "须为 " + floor + "~999 的整数");
    }
    return n;
  }
  function resolveSummaryDepthConfig(regexList) {
    const safeList = Array.isArray(regexList) ? regexList : [];
    let nearRx = null;
    let farRx = null;
    safeList.forEach(function(rx) {
      if (!rx) return;
      const n = isNormalizedRegexShape(rx) ? rx : normalizeRegexEntry(rx);
      if (n.id === NEAR_SUMMARY_REGEX_ID || n.name === NEAR_SUMMARY_REGEX_NAME) {
        nearRx = n;
      } else if (n.id === FAR_PROSE_REGEX_ID || n.name === FAR_PROSE_REGEX_NAME) {
        farRx = n;
      }
    });
    let memoryDepth = DEFAULT_MEMORY_DEPTH;
    if (farRx && typeof farRx.minDepth === "number" && isFinite(farRx.minDepth)) {
      memoryDepth = Math.max(0, Math.floor(farRx.minDepth));
    } else if (nearRx && typeof nearRx.maxDepth === "number" && isFinite(nearRx.maxDepth)) {
      memoryDepth = Math.max(1, Math.floor(nearRx.maxDepth) + 1);
    }
    return {
      memoryDepth,
      nearPresent: Boolean(nearRx),
      farPresent: Boolean(farRx),
      nearEnabled: Boolean(nearRx && nearRx.enabled),
      nearMaxDepth: nearRx && typeof nearRx.maxDepth === "number" && isFinite(nearRx.maxDepth) ? Math.floor(nearRx.maxDepth) : memoryDepth > 0 ? memoryDepth - 1 : 0,
      farEnabled: Boolean(farRx && farRx.enabled),
      farMinDepth: farRx && typeof farRx.minDepth === "number" && isFinite(farRx.minDepth) ? Math.floor(farRx.minDepth) : memoryDepth
    };
  }
  var NEAR_SUMMARY_TARGET = { id: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
  var FAR_PROSE_TARGET = { id: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };
  function resolveMemoryDepthPlan(list, rawDepth, isEnabledFn) {
    const depth = parseDepthInt(rawDepth, "保留正文层数");
    const nearIdx = findRegexTargetIndices(list, NEAR_SUMMARY_TARGET);
    const farIdx = findRegexTargetIndices(list, FAR_PROSE_TARGET);
    const farWasEnabled = farIdx.some(function(i) {
      return Boolean(list[i] && isEnabledFn(list[i]));
    });
    return {
      depth,
      nearIdx,
      farIdx,
      farWasEnabled,
      nearMaxDepth: depth === 0 ? 0 : depth - 1
    };
  }
  function applyMemoryDepthToTavernList(list, rawDepth) {
    const safeList = ensureTavernList(list);
    const plan = resolveMemoryDepthPlan(safeList, rawDepth, function(it) {
      return it.enabled;
    });
    return safeList.map(function(item, idx) {
      if (!item) return item;
      if (plan.nearIdx.indexOf(idx) !== -1) {
        const nextEnabled = plan.depth === 0 ? false : plan.farWasEnabled ? true : Boolean(item.enabled);
        return Object.assign({}, item, {
          enabled: nextEnabled,
          min_depth: 0,
          max_depth: plan.nearMaxDepth
        });
      }
      if (plan.farIdx.indexOf(idx) !== -1) {
        return Object.assign({}, item, {
          min_depth: plan.depth,
          max_depth: null
        });
      }
      return item;
    });
  }
  function applyTrimStrings(text, trimList) {
    let out = String(text === null || text === void 0 ? "" : text);
    if (!out || !trimList || !trimList.length) return out;
    for (let i = 0; i < trimList.length; i++) {
      const t = trimList[i];
      if (t) out = out.split(t).join("");
    }
    return out;
  }
  function simulateRegexDraft(draft, sampleText) {
    const d = draft && typeof draft === "object" ? draft : {};
    const parsed = parseRegexLiteral(d.findRegex);
    if (!parsed.valid) {
      return { ok: false, error: parsed.error, output: "", matchCount: 0 };
    }
    const src = String(sampleText === null || sampleText === void 0 ? "" : sampleText);
    const replaceTpl = String(d.replaceString === null || d.replaceString === void 0 ? "" : d.replaceString);
    const trimList = Array.isArray(d.trimStrings) ? normalizeTrimStrings(d.trimStrings) : normalizeTrimStrings(String(d.trimStringsText || "").split(/\r?\n/));
    let re;
    try {
      re = new RegExp(parsed.pattern, parsed.flags);
    } catch (err) {
      return {
        ok: false,
        error: "正则表达式语法错误：" + (err && err.message ? err.message : String(err)),
        output: "",
        matchCount: 0
      };
    }
    function buildReplacement(matchArr) {
      const rawMatch = matchArr[0] || "";
      const trimmedMatch = applyTrimStrings(rawMatch, trimList);
      const namedGroups = matchArr.groups && typeof matchArr.groups === "object" ? matchArr.groups : null;
      return replaceTpl.replace(/\{\{match\}\}|\$\$|\$&|\$<([^>]+)>|\$(\d{1,2})/gi, function(tok, namedKey, numKey) {
        if (tok.toLowerCase() === "{{match}}") return trimmedMatch;
        if (tok === "$$") return "$";
        if (tok === "$&") return trimmedMatch;
        if (namedKey !== void 0) {
          if (!namedGroups || !Object.prototype.hasOwnProperty.call(namedGroups, namedKey)) return "";
          return applyTrimStrings(namedGroups[namedKey] || "", trimList);
        }
        if (numKey !== void 0) {
          const idx = Number(numKey);
          if (idx === 0) return trimmedMatch;
          if (idx >= 1 && idx < matchArr.length) {
            return applyTrimStrings(matchArr[idx] || "", trimList);
          }
          return "";
        }
        return tok;
      });
    }
    if (!re.global) {
      const m2 = re.exec(src);
      if (!m2) {
        return { ok: true, error: "", output: src, matchCount: 0 };
      }
      const out2 = src.slice(0, m2.index) + buildReplacement(m2) + src.slice(m2.index + m2[0].length);
      return { ok: true, error: "", output: out2, matchCount: 1 };
    }
    const MAX_MATCHES = 1e3;
    let out = "";
    let cursor = 0;
    let count = 0;
    let m;
    while (count < MAX_MATCHES && (m = re.exec(src)) !== null) {
      out += src.slice(cursor, m.index) + buildReplacement(m);
      cursor = m.index + m[0].length;
      count += 1;
      if (m[0].length === 0) {
        if (re.lastIndex >= src.length) break;
        re.lastIndex += 1;
      }
    }
    out += src.slice(cursor);
    return { ok: true, error: "", output: out, matchCount: count, truncated: count >= MAX_MATCHES };
  }

  // raw_data_cache/ui/panel/core/theme.js
  var CSS_RGBA_RE = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,\/]\s*([\d.]+%?))?\s*\)$/i;
  function normalizeHex(hex) {
    const raw = String(hex || "").trim();
    if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
    if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
      return ("#" + raw[1] + raw[1] + raw[2] + raw[2] + raw[3] + raw[3]).toLowerCase();
    }
    return null;
  }
  function rgbToHex(r, g, b) {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function hexToRgbInt(hex, fallbackHex) {
    const clean = normalizeHex(hex) || fallbackHex;
    return parseInt(clean.slice(1), 16);
  }
  function rgbRelativeLuminance(r, g, b) {
    const sr = r / 255;
    const sg = g / 255;
    const sb = b / 255;
    const lr = sr <= 0.03928 ? sr / 12.92 : Math.pow((sr + 0.055) / 1.055, 2.4);
    const lg = sg <= 0.03928 ? sg / 12.92 : Math.pow((sg + 0.055) / 1.055, 2.4);
    const lb = sb <= 0.03928 ? sb / 12.92 : Math.pow((sb + 0.055) / 1.055, 2.4);
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  }
  function contrastFromLuminance(la, lb) {
    return la >= lb ? (la + 0.05) / (lb + 0.05) : (lb + 0.05) / (la + 0.05);
  }
  function hexToRgba(hex, alpha) {
    const n = hexToRgbInt(hex, DEFAULT_PANEL_ACCENT);
    return "rgba(" + (n >> 16 & 255) + ", " + (n >> 8 & 255) + ", " + (n & 255) + ", " + alpha + ")";
  }
  function computeHexRelativeLuminance(hex) {
    const n = hexToRgbInt(hex, DEFAULT_PANEL_ACCENT);
    return rgbRelativeLuminance(n >> 16 & 255, n >> 8 & 255, n & 255);
  }
  function buildThemeFromHex(hex, key) {
    const clean = normalizeHex(hex) || DEFAULT_PANEL_ACCENT;
    return {
      key: key || "custom",
      accent: clean,
      accentFg: pickHigherContrastForeground(clean),
      accentSoft: hexToRgba(clean, 0.16),
      accentBorder: hexToRgba(clean, 0.48),
      glow: hexToRgba(clean, 0.28)
    };
  }
  function parseRgbaColor(colorStr) {
    const raw = String(colorStr || "").trim();
    const m = raw.match(CSS_RGBA_RE);
    if (m) {
      const r = Math.round(Math.min(Math.max(Number(m[1]) || 0, 0), 255));
      const g = Math.round(Math.min(Math.max(Number(m[2]) || 0, 0), 255));
      const b = Math.round(Math.min(Math.max(Number(m[3]) || 0, 0), 255));
      let a = 1;
      if (m[4] !== void 0) {
        a = m[4].endsWith("%") ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
      }
      if (!isFinite(a)) a = 1;
      return { r, g, b, a: Math.min(Math.max(a, 0), 1) };
    }
    const hex = normalizeHex(raw);
    if (hex) {
      const n = parseInt(hex.slice(1), 16);
      return { r: n >> 16 & 255, g: n >> 8 & 255, b: n & 255, a: 1 };
    }
    return null;
  }
  function resolveHostPanelPalette(accentHex, hostBgHex) {
    const rawAccent = normalizeHex(accentHex) || DEFAULT_PANEL_ACCENT;
    const bgHex = normalizeHex(hostBgHex) || "";
    const bgLum = bgHex ? computeHexRelativeLuminance(bgHex) : -1;
    const isLightHost = bgLum > 0.45;
    const refFg = isLightHost ? "#16131a" : "#eee9f2";
    const effAccent = bgHex ? ensureAccentLegible(rawAccent, bgHex, refFg, bgLum) : rawAccent;
    const effWarn = bgHex ? ensureAccentLegible("#c9862c", bgHex, refFg, bgLum) : "#c9862c";
    const effDanger = bgHex ? ensureAccentLegible("#d9535f", bgHex, refFg, bgLum) : "#d9535f";
    return {
      isLightHost,
      accent: effAccent,
      accentFg: pickHigherContrastForeground(effAccent),
      accentSoft: hexToRgba(effAccent, isLightHost ? 0.14 : 0.16),
      accentBorder: hexToRgba(effAccent, isLightHost ? 0.42 : 0.48),
      glow: hexToRgba(effAccent, isLightHost ? 0.18 : 0.28),
      warn: effWarn,
      warnFg: pickHigherContrastForeground(effWarn),
      warnSoft: hexToRgba(effWarn, isLightHost ? 0.14 : 0.16),
      warnBorder: hexToRgba(effWarn, isLightHost ? 0.48 : 0.56),
      danger: effDanger,
      dangerSoft: hexToRgba(effDanger, isLightHost ? 0.12 : 0.14),
      dangerBorder: hexToRgba(effDanger, isLightHost ? 0.48 : 0.56)
    };
  }
  function computeContrastRatio(hexA, hexB) {
    return contrastFromLuminance(computeHexRelativeLuminance(hexA), computeHexRelativeLuminance(hexB));
  }
  var LUM_WHITE = 1;
  var LUM_BLACK = 0;
  var LUM_DARK_FG = computeHexRelativeLuminance("#16131a");
  function pickHigherContrastForeground(bgHex) {
    const bgLum = computeHexRelativeLuminance(bgHex);
    const cLight = contrastFromLuminance(bgLum, LUM_WHITE);
    const cDark = contrastFromLuminance(bgLum, LUM_DARK_FG);
    if (Math.max(cLight, cDark) >= 4.5) return cDark > cLight ? "#16131a" : "#ffffff";
    return contrastFromLuminance(bgLum, LUM_BLACK) > cLight ? "#000000" : "#ffffff";
  }
  function ensureAccentLegible(rawAccentHex, bgHex, fgHex, precomputedBgLum) {
    const clean = normalizeHex(rawAccentHex) || DEFAULT_CARD_THEME_CONFIG.customAccentHex;
    const bgLum = typeof precomputedBgLum === "number" ? precomputedBgLum : computeHexRelativeLuminance(bgHex);
    const na = parseInt(clean.slice(1), 16);
    const ar = na >> 16 & 255;
    const ag = na >> 8 & 255;
    const ab = na & 255;
    if (contrastFromLuminance(rgbRelativeLuminance(ar, ag, ab), bgLum) >= 4.5) return clean;
    const cleanFg = normalizeHex(fgHex) || "#ffffff";
    const nf = parseInt(cleanFg.slice(1), 16);
    const fr = nf >> 16 & 255;
    const fg = nf >> 8 & 255;
    const fb = nf & 255;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) / 2;
      const r = Math.round(ar + (fr - ar) * mid);
      const g = Math.round(ag + (fg - ag) * mid);
      const b = Math.round(ab + (fb - ab) * mid);
      if (contrastFromLuminance(rgbRelativeLuminance(r, g, b), bgLum) >= 4.55) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    const rr = Math.round(ar + (fr - ar) * hi);
    const rg = Math.round(ag + (fg - ag) * hi);
    const rb = Math.round(ab + (fb - ab) * hi);
    return contrastFromLuminance(rgbRelativeLuminance(rr, rg, rb), bgLum) >= 4.5 ? rgbToHex(rr, rg, rb) : cleanFg;
  }
  var LUM_CARD_LIGHT_PREF = computeHexRelativeLuminance("#eee9f2");
  var LUM_CARD_DARK_PREF = computeHexRelativeLuminance("#221b28");
  function resolveCardTextColors(bgHex, precomputedBgLum) {
    const cleanBg = normalizeHex(bgHex) || DEFAULT_CARD_THEME_CONFIG.bgHex;
    const nb = parseInt(cleanBg.slice(1), 16);
    const br = nb >> 16 & 255;
    const bg = nb >> 8 & 255;
    const bb = nb & 255;
    const bgLum = typeof precomputedBgLum === "number" ? precomputedBgLum : rgbRelativeLuminance(br, bg, bb);
    const cLight = contrastFromLuminance(bgLum, LUM_CARD_LIGHT_PREF);
    const cDark = contrastFromLuminance(bgLum, LUM_CARD_DARK_PREF);
    let fgHex;
    let isLightBg;
    if (Math.max(cLight, cDark) >= 4.6) {
      isLightBg = cDark >= cLight;
      fgHex = isLightBg ? "#221b28" : "#eee9f2";
    } else {
      const cWhite = contrastFromLuminance(bgLum, LUM_WHITE);
      const cBlack = contrastFromLuminance(bgLum, LUM_BLACK);
      isLightBg = cBlack >= cWhite;
      fgHex = isLightBg ? "#000000" : "#ffffff";
    }
    const nf = parseInt(fgHex.slice(1), 16);
    const fr = nf >> 16 & 255;
    const fg = nf >> 8 & 255;
    const fb = nf & 255;
    let mr = Math.round(fr + (br - fr) * 0.28);
    let mg = Math.round(fg + (bg - fg) * 0.28);
    let mb = Math.round(fb + (bb - fb) * 0.28);
    if (contrastFromLuminance(bgLum, rgbRelativeLuminance(mr, mg, mb)) < 4.5) {
      let lo = 0;
      let hi = 0.28;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        const cr = Math.round(fr + (br - fr) * mid);
        const cg = Math.round(fg + (bg - fg) * mid);
        const cb = Math.round(fb + (bb - fb) * mid);
        if (contrastFromLuminance(bgLum, rgbRelativeLuminance(cr, cg, cb)) >= 4.55) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      mr = Math.round(fr + (br - fr) * lo);
      mg = Math.round(fg + (bg - fg) * lo);
      mb = Math.round(fb + (bb - fb) * lo);
    }
    return { fgHex, mutedHex: rgbToHex(mr, mg, mb), isLightBg };
  }
  function normalizeCardThemeConfig(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const bgHex = normalizeHex(src.bgHex) || DEFAULT_CARD_THEME_CONFIG.bgHex;
    const syncAccent = typeof src.syncAccent === "boolean" ? src.syncAccent : DEFAULT_CARD_THEME_CONFIG.syncAccent;
    const customAccentHex = normalizeHex(src.customAccentHex) || DEFAULT_CARD_THEME_CONFIG.customAccentHex;
    return {
      bgHex,
      syncAccent,
      customAccentHex
    };
  }
  function resolveCardThemeTokens(rawConfig, panelAccentHex) {
    const cfg = normalizeCardThemeConfig(rawConfig);
    const bgHex = cfg.bgHex;
    const bgLum = computeHexRelativeLuminance(bgHex);
    const textPair = resolveCardTextColors(bgHex, bgLum);
    const fgHex = textPair.fgHex;
    const mutedHex = textPair.mutedHex;
    const isLightBg = textPair.isLightBg;
    const bgCss = hexToRgba(bgHex, isLightBg ? 0.97 : 0.95);
    const surfaceCss = hexToRgba(fgHex, isLightBg ? 0.04 : 0.055);
    const borderCss = hexToRgba(fgHex, isLightBg ? 0.14 : 0.16);
    const rawAccent = cfg.syncAccent ? normalizeHex(panelAccentHex) || DEFAULT_PANEL_ACCENT : cfg.customAccentHex;
    const effectiveAccent = ensureAccentLegible(rawAccent, bgHex, fgHex, bgLum);
    const accentFg = pickHigherContrastForeground(effectiveAccent);
    return {
      config: cfg,
      effectiveBgHex: bgHex,
      effectiveAccentHex: effectiveAccent,
      tokens: {
        "--yd-card-bg": bgCss,
        "--yd-card-surface": surfaceCss,
        "--yd-card-fg": fgHex,
        "--yd-card-muted": mutedHex,
        "--yd-card-border": borderCss,
        "--yd-card-accent": effectiveAccent,
        "--yd-card-accent-fg": accentFg,
        "--yd-card-accent-soft": hexToRgba(effectiveAccent, 0.14)
      }
    };
  }
  function resolvePanelTheme(accentHex) {
    const clean = normalizeHex(accentHex) || DEFAULT_PANEL_ACCENT;
    return buildThemeFromHex(clean, "unified");
  }

  // raw_data_cache/ui/panel/core/updater.js
  function formatVerTag(rawVer) {
    const cleaned = String(rawVer || PRESET_VERSION).trim().replace(/^[vV]/, "");
    return "v" + (cleaned || PRESET_VERSION);
  }
  function resolveVersionLabel(preset) {
    const ext = preset && preset.extensions;
    const thVars = ext && ext.tavern_helper && ext.tavern_helper.variables;
    const rawVer = thVars && thVars.st_preset_version || PRESET_VERSION;
    return formatVerTag(rawVer);
  }
  function compareSemver(a, b) {
    const parse = function(v) {
      return String(v || "").trim().replace(/^[vV]/, "").split("-")[0].split(".").map(function(part) {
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
  function normalizeRemotePresetFile(presetFile) {
    if (typeof presetFile !== "string") return null;
    let rel = presetFile.trim().replace(/\\/g, "/");
    if (!rel || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rel) || rel.indexOf("//") === 0) {
      return null;
    }
    rel = rel.replace(/^(?:\.\/)+/, "").replace(/^\/+/, "").replace(/\/+/g, "/");
    if (!rel || /\/$/.test(rel) || !/\.json$/i.test(rel) || /(?:^|\/)\.\.(?:\/|$)/.test(rel)) {
      return null;
    }
    return rel;
  }
  function resolveRemotePresetFilename(remoteVersion, presetFile) {
    const cleanVer = String(remoteVersion || PRESET_VERSION).trim().replace(/^[vV]/, "") || PRESET_VERSION;
    const rel = normalizeRemotePresetFile(presetFile);
    if (rel) {
      const tail = rel.split("/").pop();
      if (tail && /\.json$/i.test(tail)) return tail;
    }
    return "ST-PresetAssistant_V" + cleanVer + ".json";
  }
  function resolveRemotePresetImportName(remoteVersion, presetFile) {
    return resolveRemotePresetFilename(remoteVersion, presetFile).replace(/\.json$/i, "");
  }
  function buildRemotePresetUrls(remoteVersion, presetFile, preferredSource) {
    const rel = normalizeRemotePresetFile(presetFile);
    if (!rel) {
      throw new Error("缺少有效的远程 presetFile 路径");
    }
    const encodedRel = rel.split("/").map(function(seg) {
      return encodeURIComponent(seg);
    }).join("/");
    const rawUrl = "https://raw.githubusercontent.com/" + GITHUB_REPO + "/main/" + encodedRel;
    const jsdelivrUrl = "https://cdn.jsdelivr.net/gh/" + GITHUB_REPO + "@main/" + encodedRel;
    if (preferredSource === "jsdelivr") {
      return [jsdelivrUrl, rawUrl];
    }
    return [rawUrl, jsdelivrUrl];
  }
  async function checkRemoteUpdateOnce(currentVer, customFetch) {
    const fetcher = customFetch || (typeof fetch === "function" ? fetch : null);
    if (!fetcher) {
      return {
        checked: false,
        hasUpdate: false,
        remoteVersion: null,
        remotePresetFile: null,
        preferredSource: null,
        error: "当前运行环境不支持网络请求 (fetch)"
      };
    }
    let lastError = "";
    for (let i = 0; i < GITHUB_PACKAGE_URLS.length; i++) {
      const url = GITHUB_PACKAGE_URLS[i];
      let timer = null;
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        if (ctrl) {
          timer = setTimeout(function() {
            ctrl.abort();
          }, 6e3);
        }
        const resp = await fetcher(url, {
          method: "GET",
          signal: ctrl ? ctrl.signal : void 0
        });
        if (!resp || !resp.ok) {
          lastError = resp && resp.status ? "HTTP " + resp.status : "远端响应异常";
          continue;
        }
        const data = await resp.json();
        const remoteVer = data && typeof data.version === "string" ? data.version.trim() : "";
        const remotePresetFile = normalizeRemotePresetFile(data && data.presetFile);
        if (!remoteVer) {
          lastError = "远程 package.json 缺少 version 字段";
          continue;
        }
        if (!remotePresetFile) {
          lastError = "远程 package.json 缺少有效 presetFile 字段";
          continue;
        }
        const preferredSource = url.indexOf("cdn.jsdelivr.net") !== -1 ? "jsdelivr" : "raw";
        return {
          checked: true,
          hasUpdate: compareSemver(remoteVer, currentVer) > 0,
          remoteVersion: remoteVer,
          remotePresetFile,
          preferredSource,
          sourceUrl: url
        };
      } catch (e) {
        lastError = e && e.name === "AbortError" ? "检查更新超时" : e && e.message ? String(e.message) : "网络连接失败";
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    return {
      checked: false,
      hasUpdate: false,
      remoteVersion: null,
      remotePresetFile: null,
      preferredSource: null,
      error: lastError || "暂未连接到更新源"
    };
  }
  async function downloadRemotePresetOnce(remoteVersion, presetFile, preferredSource, customFetch) {
    const fetcher = customFetch || (typeof fetch === "function" ? fetch : null);
    if (!fetcher) {
      return { ok: false, error: "当前运行环境不支持网络请求 (fetch)" };
    }
    let urls;
    try {
      urls = buildRemotePresetUrls(remoteVersion, presetFile, preferredSource);
    } catch (pathErr) {
      return {
        ok: false,
        error: pathErr && pathErr.message ? String(pathErr.message) : "无效的 presetFile 路径"
      };
    }
    const filename = resolveRemotePresetFilename(remoteVersion, presetFile);
    let lastError = "";
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      let timer = null;
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        if (ctrl) {
          timer = setTimeout(function() {
            ctrl.abort();
          }, 15e3);
        }
        const resp = await fetcher(url, {
          method: "GET",
          signal: ctrl ? ctrl.signal : void 0
        });
        if (!resp || !resp.ok) {
          lastError = resp && resp.status ? "HTTP " + resp.status : "远程文件响应异常";
          continue;
        }
        let text = "";
        if (typeof resp.text === "function") {
          text = await resp.text();
        } else if (typeof resp.json === "function") {
          text = JSON.stringify(await resp.json(), null, 2);
        }
        if (!text || !String(text).trim()) {
          lastError = "下载响应内容为空";
          continue;
        }
        let parsed = null;
        try {
          parsed = JSON.parse(text);
        } catch (parseErr) {
          lastError = "返回内容不是有效的 JSON";
          continue;
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !Array.isArray(parsed.prompts) || parsed.prompts.length === 0) {
          lastError = "预设 JSON 缺少有效的 prompts 数组";
          continue;
        }
        return {
          ok: true,
          filename,
          text,
          sourceUrl: url
        };
      } catch (e) {
        lastError = e && e.name === "AbortError" ? "请求超时 (15s)" : e && e.message ? String(e.message) : "网络连接失败";
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    return {
      ok: false,
      error: lastError || "双源下载均失败"
    };
  }
  function resolveUpdateButtonState(updateResult, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    const isChecking = Boolean(options.isCheckingUpdate || options.isChecking);
    const isDownloading = Boolean(options.isDownloadingUpdate || options.isDownloading);
    const baseVer = options.baseVerLabel ? formatVerTag(options.baseVerLabel) : formatVerTag(PRESET_VERSION);
    const res = updateResult && typeof updateResult === "object" ? updateResult : null;
    if (isDownloading) {
      const nextVer = res && res.remoteVersion ? formatVerTag(res.remoteVersion) : "";
      const dlName = resolveRemotePresetFilename(res && res.remoteVersion, res && res.remotePresetFile);
      return {
        phase: "downloading",
        action: "busy",
        label: "下载中...",
        disabled: true,
        highlighted: true,
        title: "正在下载 " + dlName,
        statusText: "当前版本：" + baseVer + " · 正在下载 " + (nextVer || "新版预设") + "..."
      };
    }
    if (isChecking) {
      return {
        phase: "checking",
        action: "busy",
        label: "检查中...",
        disabled: true,
        highlighted: false,
        title: "正在连接更新源检查更新...",
        statusText: "当前版本：" + baseVer + " · 正在检查更新..."
      };
    }
    if (res && res.hasUpdate && res.remoteVersion) {
      const nextVer = formatVerTag(res.remoteVersion);
      const filename = resolveRemotePresetFilename(res.remoteVersion, res.remotePresetFile);
      const canImport = Boolean(options.canImportPreset);
      return {
        phase: "update",
        action: "download",
        label: canImport ? "获取更新" : "下载更新",
        disabled: false,
        highlighted: true,
        title: (canImport ? "获取并导入 " : "下载 ") + filename,
        statusText: "当前版本：" + baseVer + " · 发现新版本 " + nextVer
      };
    }
    if (res && res.checked && !res.hasUpdate) {
      return {
        phase: "latest",
        action: "check",
        label: "重新检查",
        disabled: false,
        highlighted: false,
        title: "点击重新检查更新",
        statusText: "当前版本：" + baseVer + " · 已是最新"
      };
    }
    const errMsg = res && typeof res.error === "string" ? res.error : "";
    const statusSuffix = res ? errMsg.indexOf("presetFile") !== -1 ? " · 更新信息不完整" : " · 暂未连接更新源" : "";
    return {
      phase: res ? "error" : "idle",
      action: "check",
      label: "检查更新",
      disabled: false,
      highlighted: false,
      title: "立即连接更新源检查是否有新版本",
      statusText: "当前版本：" + baseVer + statusSuffix
    };
  }

  // raw_data_cache/ui/panel/core/params.js
  function clampNumber(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }
  function normalizePanelSize(rawWidth, rawHeight) {
    const wNum = Number(rawWidth);
    const hNum = Number(rawHeight);
    const width = rawWidth !== null && rawWidth !== "" && isFinite(wNum) ? Math.round(clampNumber(wNum, PANEL_SIZE_BOUNDS.width.min, PANEL_SIZE_BOUNDS.width.max)) : DEFAULT_PANEL_SIZE.width;
    const height = rawHeight !== null && rawHeight !== "" && isFinite(hNum) ? Math.round(clampNumber(hNum, PANEL_SIZE_BOUNDS.height.min, PANEL_SIZE_BOUNDS.height.max)) : DEFAULT_PANEL_SIZE.height;
    return { width, height };
  }
  function findPanelSizePreset(width, height) {
    const norm = normalizePanelSize(width, height);
    for (let i = 0; i < PANEL_SIZE_PRESETS.length; i++) {
      if (PANEL_SIZE_PRESETS[i].width === norm.width && PANEL_SIZE_PRESETS[i].height === norm.height) {
        return PANEL_SIZE_PRESETS[i];
      }
    }
    return null;
  }
  function normalizeParamValue(key, rawVal, fallbackVal) {
    if (key === "reasoning_effort") {
      const low = String(rawVal || "").trim().toLowerCase();
      return VALID_REASONING_EFFORTS[low] ? low : fallbackVal || DEFAULT_PARAM_SETTINGS.reasoning_effort;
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
    return spec.integer ? Math.round(clamped) : Math.round(clamped * 1e3) / 1e3;
  }
  function pickDefined(obj, keys) {
    if (!obj || typeof obj !== "object") return void 0;
    for (let i = 0; i < keys.length; i++) {
      if (obj[keys[i]] !== void 0 && obj[keys[i]] !== null) {
        return obj[keys[i]];
      }
    }
    return void 0;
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
      should_stream: normalizeParamValue("should_stream", pickDefined(raw, ["should_stream", "stream_openai"]), DEFAULT_PARAM_SETTINGS.should_stream)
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
      should_stream: ["should_stream", "stream_openai"]
    };
    Object.keys(patch).forEach(function(k) {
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
  function extractProfileSettings(rawSettings) {
    const s = rawSettings && typeof rawSettings === "object" && !Array.isArray(rawSettings) ? rawSettings : {};
    const out = {};
    PROFILE_SETTING_KEYS.forEach(function(k) {
      const raw = Object.prototype.hasOwnProperty.call(s, k) && s[k] !== void 0 && s[k] !== null ? s[k] : DEFAULT_PARAM_SETTINGS[k];
      out[k] = normalizeParamValue(k, raw, DEFAULT_PARAM_SETTINGS[k]);
    });
    return out;
  }
  function getDefaultParamProfiles() {
    return PARAM_PROFILES.map(function(p) {
      return {
        id: p.id,
        label: p.label,
        badge: p.badge,
        settings: extractProfileSettings(p.settings)
      };
    });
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
  function applyParamProfile(preset, profileId, profileList) {
    const list = profileList === void 0 ? getDefaultParamProfiles() : PARAM_PROFILE_OPS.normalizeList(profileList);
    const prof = list.find(function(p) {
      return p.id === profileId;
    });
    if (!prof) return null;
    writePresetSettings(preset, prof.settings);
    return prof;
  }
  function resolveParamProfileTooltip(prof) {
    if (!prof) return "";
    return "参数方案「" + prof.label + "」：当前配置 " + formatParamProfileSummary(prof) + "。";
  }
  function formatParamDisplayValue(key, val) {
    if (key === "request_thoughts" || key === "should_stream") return val ? "开" : "关";
    if (key === "max_completion_tokens" || key === "max_context") {
      const n = Number(val) || 0;
      if (n >= 1048576 && n % 1048576 === 0) return n / 1048576 + "M";
      if (n >= 1e6 && n % 1e6 === 0) return n / 1e6 + "M";
      if (n >= 1024 && n % 1024 === 0) return n / 1024 + "K";
      if (n >= 1e3 && n % 1e3 === 0) return n / 1e3 + "K";
      return String(n);
    }
    return String(val);
  }
  var PARAM_DETAIL_LABELS = {
    reasoning_effort: "思考深度",
    max_completion_tokens: "最大回复长度",
    max_context: "最大上下文",
    temperature: "温度",
    top_p: "Top-P",
    top_k: "Top-K",
    min_p: "Min-P",
    top_a: "Top-A",
    frequency_penalty: "频率惩罚",
    presence_penalty: "存在惩罚",
    repetition_penalty: "重复惩罚",
    request_thoughts: "返回思考内容",
    should_stream: "流式输出"
  };
  function buildParamProfileDetails(prof, curSettings) {
    const hasProfile = Boolean(prof && prof.settings && typeof prof.settings === "object");
    const spec = hasProfile ? prof.settings : {};
    const cur = curSettings && typeof curSettings === "object" ? curSettings : DEFAULT_PARAM_SETTINGS;
    return PROFILE_SETTING_KEYS.map(function(k) {
      const controlled = hasProfile && Object.prototype.hasOwnProperty.call(spec, k) && spec[k] !== void 0 && spec[k] !== null;
      const curVal = cur[k];
      const targetVal = controlled ? spec[k] : curVal;
      const isDiff = controlled ? typeof targetVal === "number" ? Math.abs(Number(curVal) - targetVal) > 1e-4 : curVal !== targetVal : false;
      return {
        key: k,
        label: PARAM_DETAIL_LABELS[k] || k,
        controlled,
        currentValue: formatParamDisplayValue(k, curVal),
        schemeValue: controlled ? formatParamDisplayValue(k, targetVal) : "保持预设设置",
        diff: isDiff
      };
    });
  }
  function formatParamProfileSummary(prof) {
    const s = prof && prof.settings || {};
    const parts = [];
    if (Object.prototype.hasOwnProperty.call(s, "reasoning_effort")) parts.push(s.reasoning_effort);
    if (Object.prototype.hasOwnProperty.call(s, "max_completion_tokens")) {
      const tokNum = Number(s.max_completion_tokens) || 0;
      parts.push(tokNum >= 1024 && tokNum % 1024 === 0 ? tokNum / 1024 + "K" : String(tokNum));
    }
    if (Object.prototype.hasOwnProperty.call(s, "temperature")) parts.push("T" + s.temperature);
    if (Object.prototype.hasOwnProperty.call(s, "top_p")) parts.push("P" + s.top_p);
    if (parts.length) return parts.join(" · ");
    const cnt = Object.keys(s).length;
    return cnt > 0 ? "已控制 " + cnt + " 项" : "全部保持预设设置";
  }
  function zeroSamplingPenalties(preset) {
    return writePresetSettings(preset, {
      top_k: 0,
      min_p: 0,
      top_a: 0,
      frequency_penalty: 0,
      presence_penalty: 0,
      repetition_penalty: 1
    });
  }
  function applyFactoryPromptsReset(prompts, baseline) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
    const rows = b && Array.isArray(b.prompts) ? b.prompts : [];
    const factoryEnabledById = {};
    rows.forEach(function(pair) {
      if (!Array.isArray(pair) || !pair[0]) return;
      factoryEnabledById[String(pair[0])] = Boolean(pair[1]);
    });
    safePrompts.forEach(function(p) {
      if (!p) return;
      const pid = getPromptId(p);
      if (pid && Object.prototype.hasOwnProperty.call(factoryEnabledById, pid)) {
        p.enabled = factoryEnabledById[pid];
        return;
      }
      const meta = parsePromptEntry(p);
      if (meta && meta.selectType === "single") {
        p.enabled = false;
      }
    });
    syncBoundVisibility(safePrompts);
    syncCoreTaskRenderModules(safePrompts);
    return safePrompts;
  }
  function applyFactorySettingsReset(preset, baseline) {
    const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
    const baseSettings = b && b.settings && typeof b.settings === "object" ? b.settings : DEFAULT_PARAM_SETTINGS;
    return writePresetSettings(preset, baseSettings);
  }
  function applyFactoryResetToPreset(preset, baseline) {
    if (!preset || typeof preset !== "object") throw new Error("预设对象无效");
    const b = baseline && typeof baseline === "object" ? baseline : FACTORY_BASELINE;
    applyFactoryPromptsReset(preset.prompts || [], b);
    applyFactorySettingsReset(preset, b);
    restoreFactoryRegexesInPreset(preset, b);
    if (!preset.extensions) preset.extensions = {};
    if (!preset.extensions.tavern_helper || typeof preset.extensions.tavern_helper !== "object") {
      preset.extensions.tavern_helper = {};
    }
    if (!preset.extensions.tavern_helper.variables || typeof preset.extensions.tavern_helper.variables !== "object") {
      preset.extensions.tavern_helper.variables = {};
    }
    if (typeof PRESET_VERSION === "string" && PRESET_VERSION && !/^__/.test(PRESET_VERSION)) {
      preset.extensions.tavern_helper.variables.st_preset_version = PRESET_VERSION;
    }
    return preset;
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
      yRatio: ry
    };
  }
  function posToRatio(left, top, vw, vh, pillW, pillH) {
    const margin = 8;
    const availW = Math.max(1, (vw || 1280) - pillW - margin * 2);
    const availH = Math.max(1, (vh || 720) - pillH - margin * 2);
    return {
      xRatio: clampNumber((left - margin) / availW, 0, 1),
      yRatio: clampNumber((top - margin) / availH, 0, 1)
    };
  }
  function computeDrawerPosition(pillLeft, pillTop, pillW, pillH, vw, vh, drawerW, drawerH) {
    const margin = 8;
    const safeVW = vw || 1280;
    const safeVH = vh || 720;
    const effW = Math.min(drawerW || 360, safeVW - margin * 2);
    const effH = Math.min(drawerH || 490, safeVH - margin * 2);
    const alignRight = pillLeft + (pillW || 42) / 2 > safeVW / 2;
    const rawLeft = alignRight ? pillLeft + (pillW || 42) - effW : pillLeft;
    const left = Math.round(clampNumber(rawLeft, margin, Math.max(margin, safeVW - effW - margin)));
    const maxTop = Math.max(margin, safeVH - effH - margin);
    const top = Math.round(clampNumber(pillTop, margin, maxTop));
    return { left, top };
  }
  function computeSchemeHandlePosition(side, yRatio, stageW, stageH, btnW, btnH, margin) {
    const m = typeof margin === "number" ? margin : 4;
    const bw = Math.max(btnW || 30, 16);
    const bh = Math.max(btnH || 30, 16);
    const sw = Math.max(stageW || 360, bw + m * 2);
    const sh = Math.max(stageH || 400, bh + m * 2);
    const normSide = side === "left" ? "left" : "right";
    const ry = typeof yRatio === "number" && isFinite(yRatio) ? clampNumber(yRatio, 0, 1) : 0.2;
    const availH = Math.max(1, sh - bh - m * 2);
    return {
      side: normSide,
      yRatio: ry,
      left: normSide === "right" ? Math.round(Math.max(m, sw - bw - m)) : m,
      top: Math.round(m + ry * availH)
    };
  }
  function snapSchemeHandlePosition(nextLeft, nextTop, stageW, stageH, btnW, btnH, margin) {
    const m = typeof margin === "number" ? margin : 4;
    const bw = Math.max(btnW || 30, 16);
    const bh = Math.max(btnH || 30, 16);
    const sw = Math.max(stageW || 360, bw + m * 2);
    const sh = Math.max(stageH || 400, bh + m * 2);
    const availH = Math.max(1, sh - bh - m * 2);
    const side = Number(nextLeft || 0) + bw / 2 > sw / 2 ? "right" : "left";
    const clampedTop = clampNumber(Number(nextTop || 0), m, Math.max(m, sh - bh - m));
    const yRatio = clampNumber((clampedTop - m) / availH, 0, 1);
    return computeSchemeHandlePosition(side, yRatio, sw, sh, bw, bh, m);
  }
  function computePopoverPosition(anchorRect, containerRect, popW, popH, margin) {
    const m = typeof margin === "number" ? margin : 10;
    const cw = Math.max(containerRect && containerRect.width || 360, m * 2 + 120);
    const ch = Math.max(containerRect && containerRect.height || 490, m * 2 + 80);
    const maxW = Math.max(120, cw - m * 2);
    const effW = Math.min(popW || maxW, maxW);
    const fullMaxH = Math.max(120, ch - m * 2);
    const cLeft = containerRect && containerRect.left || 0;
    const cTop = containerRect && containerRect.top || 0;
    const aLeft = (anchorRect && anchorRect.left || cLeft) - cLeft;
    const aTop = (anchorRect && anchorRect.top || cTop) - cTop;
    const aBottom = (anchorRect && anchorRect.bottom || cTop + aTop + 18) - cTop;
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
      top = placeAbove ? aTop - effH - 6 : aBottom + 6;
    } else {
      maxHeight = fullMaxH;
      effH = Math.min(rawH, fullMaxH);
      const rawTop = placeAbove ? aTop - effH - 6 : aBottom + 6;
      top = clampNumber(rawTop, m, Math.max(m, ch - effH - m));
    }
    top = Math.round(clampNumber(top, m, Math.max(m, ch - effH - m)));
    const left = Math.round(clampNumber(aLeft - 8, m, Math.max(m, cw - effW - m)));
    return {
      left,
      top,
      width: Math.round(effW),
      maxHeight: Math.round(maxHeight),
      placement: placeAbove ? "top" : "bottom"
    };
  }
  var CoreEngine = {
    COLOR_SWATCHES,
    DEFAULT_PANEL_ACCENT,
    PRESET_VERSION,
    GITHUB_REPO,
    GITHUB_REPO_URL,
    GITHUB_CHANGELOG_URL,
    GITHUB_PACKAGE_URLS,
    CONTACT_EMAIL,
    CONTACT_DISCORD,
    LICENSE_NAME,
    PANEL_TABS,
    REASONING_EFFORT_OPTIONS,
    PRESET_HELP_MAP,
    HELP_TOPICS,
    ITEM_TOOLTIPS,
    PARAM_TOOLTIPS,
    REGEX_TOOLTIPS,
    REGEX_PLACEMENT_OPTIONS,
    REGEX_PLACEMENT_SHORT,
    resolveItemTooltip,
    resolvePresetSectionRule,
    buildHelpPopoverModel,
    formatRegexDepthText,
    formatRegexEffectLabel,
    formatRegexPlacementSummary,
    formatRegexSummary,
    resolveRegexTooltip,
    restoreFactoryRegexesInTavernList,
    restoreFactoryRegexesInPreset,
    applyFactoryResetToPreset,
    DEFAULT_PARAM_SETTINGS,
    PARAM_PROFILES,
    FEATURE_PROFILES,
    PARAM_BOUNDS,
    PRESET_CATEGORIES,
    DEFAULT_EXPANDED_PRESET_CATEGORY,
    RENDER_MODULE_IDS,
    DEFAULT_CORE_TASK_ID,
    CORE_TASK_SPECS,
    PROFILE_SETTING_KEYS,
    PREFS_STORAGE_KEY,
    GLOBAL_PROFILES_VAR,
    RELEASE_NOTICE,
    FACTORY_BASELINE,
    PROFILES_SCHEMA_VERSION,
    MAX_PARAM_PROFILES,
    MAX_PARAM_PROFILE_NAME_LEN,
    REGEX_HIDE_PREFIX,
    REGEX_BEAUTIFY_PREFIX,
    REGEX_CLEANER_PREFIX,
    REQUIRED_SINGLE_GROUPS,
    NEAR_SUMMARY_REGEX_ID,
    NEAR_SUMMARY_REGEX_NAME,
    FAR_PROSE_REGEX_ID,
    FAR_PROSE_REGEX_NAME,
    DEFAULT_MEMORY_DEPTH,
    NOTES_MODULE_ID,
    VOLUMES_MODULE_ID,
    SUMMARY_MODULE_ID,
    MEMORY_MANAGED_GROUP_KEY,
    NOTES_STORE_VAR,
    NOTES_PROMPT_VAR,
    NOTES_STORE_SCHEMA_VERSION,
    MAX_NOTES_HISTORY,
    DEFAULT_AUTO_VOLUME_ENABLED,
    DEFAULT_VOLUME_BATCH_SIZE,
    MIN_VOLUME_BATCH_SIZE,
    MAX_VOLUME_BATCH_SIZE,
    VOLUME_MSG_NAME,
    VOLUME_EXTRA_KEY,
    VOLUME_COVER_EXTRA_KEY,
    MEMORY_NOTE_CATEGORIES,
    DEFAULT_MEMORY_NOTE_CATEGORY,
    ROOT_EL_ID,
    CARD_STYLE_EL_ID,
    CARD_TOKEN_NAMES,
    CARD_BG_SWATCHES,
    DEFAULT_CARD_THEME_CONFIG,
    normalizeHex,
    buildThemeFromHex,
    computeHexRelativeLuminance,
    computeContrastRatio,
    ensureAccentLegible,
    normalizeCardThemeConfig,
    resolveCardThemeTokens,
    getPromptId,
    parsePromptEntry,
    isPromptVisible,
    syncBoundVisibility,
    buildPresetSections,
    buildVisiblePresetSections,
    categorizePresetSections,
    resolveActiveCoreTask,
    setRenderModulesEnabled,
    syncCoreTaskRenderModules,
    switchCoreTask,
    formatRegexLabel,
    formatRegexScopeClause,
    normalizeRegexEntry,
    normalizeRegexList,
    classifyRegexSections,
    applyRegexToggleToTavernList,
    parseRegexLiteral,
    simulateRegexDraft,
    validateAndBuildRegexPayload,
    upsertRegexInTavernList,
    deleteRegexFromTavernList,
    createDefaultCollapsedSections,
    toggleCollapsedSection,
    resolveSummaryDepthConfig,
    parseDepthInt,
    applyMemoryDepthToTavernList,
    cloneNoteFloors,
    createEmptyNotesStore,
    normalizeNoteText,
    normalizeNotesStore,
    getActiveNoteFloors,
    getArchivedNoteFloors,
    isNotesModuleEnabled,
    renderNotesModuleBlock,
    parseUpdateNotesOps,
    applyUpdateNotesToStore,
    addManualNoteFloor,
    updateManualNoteFloor,
    toggleManualNoteLocked,
    setManualNotesLockedBatch,
    archiveManualNoteFloor,
    archiveManualNotesBatch,
    restoreArchivedNoteFloor,
    restoreArchivedNotesBatch,
    deleteNoteFloor,
    deleteNoteFloorsBatch,
    restoreNotesToBeforeHistory,
    isVolumesModuleToggleOn,
    isVolumesModuleEnabled,
    isSummaryModuleToggleOn,
    normalizeVolumeBatchSize,
    isVolumeMessage,
    getMessageVolumeCoverId,
    extractRecapInnerText,
    formatVolumeRecapMessage,
    generateVolumeId,
    scanChatVolumes,
    computeAutoVolumeBatch,
    suggestNextVolumeRangeFromMessages,
    buildSwipeExtraUpdatePayload,
    extractVolumeSourceMessages,
    buildVolumeSummaryPrompt,
    buildVolumeRangeCandidates,
    summarizeVolumeRangeSelection,
    resolveAnchoredVolumeTargets,
    VOLUME_API_SOURCES,
    DEFAULT_VOLUME_API_CONFIG,
    DEFAULT_VOLUME_CONTEXT_CONFIG,
    DEFAULT_VOLUME_SUMMARY_PROMPT,
    DEFAULT_CARD_FOLD_CONFIG,
    DEFAULT_FLOOR_DISPLAY_MODE,
    formatFloorDisplayTag,
    normalizeVolumeSummaryPrompt,
    resolveEffectiveVolumeSummaryPrompt,
    formatVolumePromptPreview,
    normalizeVolumeApiConfig,
    normalizeVolumeContextConfig,
    buildVolumeCustomApiConfig,
    buildVolumeProfileRequest,
    formatVolumeApiSummary,
    maskProtectedRegions,
    normalizeKeywordsList,
    parseKeywordsHeader,
    parseOptionLines,
    formatKeywordsHeader,
    composeTextWithKeywords,
    parseNoteItemLine,
    serializeNoteItemLine,
    parseNotesItems,
    serializeNotesItems,
    parseMessageMemoryBlocks,
    extractFloorPreviewText,
    buildMessageFingerprint,
    resolveAnchoredMessageId,
    buildFloorPickerEntries,
    filterFloorPickerEntries,
    buildMemoryTimeline,
    buildSummaryFloorTimeline,
    toggleNoteItemArchivedInText,
    updateNoteItemInText,
    deleteNoteItemInText,
    upsertMemoryBlockInText,
    deleteMemoryBlockInText,
    resolveVersionLabel,
    compareSemver,
    normalizeRemotePresetFile,
    resolveRemotePresetImportName,
    buildRemotePresetUrls,
    checkRemoteUpdateOnce,
    downloadRemotePresetOnce,
    resolveUpdateButtonState,
    resolvePanelTheme,
    applyDynamicToggle,
    clampNumber,
    DEFAULT_PANEL_SIZE,
    PANEL_SIZE_BOUNDS,
    PANEL_SIZE_PRESETS,
    normalizePanelSize,
    findPanelSizePreset,
    normalizeParamValue,
    readPresetSettings,
    writePresetSettings,
    extractProfileSettings,
    PARAM_PROFILE_OPS,
    FEATURE_PROFILE_OPS,
    getDefaultParamProfiles,
    getDefaultFeatureProfiles,
    findMissingDefaultProfiles,
    mergeMissingDefaultProfiles,
    profileMatchesSettings,
    applyParamProfile,
    formatParamProfileSummary,
    buildParamProfileDetails,
    resolveParamProfileTooltip,
    normalizeFeatureSnapshot,
    captureFeatureSnapshot,
    featureSnapshotMatches,
    applyFeatureProfile,
    formatFeatureProfileSummary,
    buildFeatureProfileDetails,
    resolveFeatureProfileTooltip,
    getDefaultGlobalProfilesState,
    normalizeGlobalProfilesState,
    resolveDomainSelectionState,
    zeroSamplingPenalties,
    computePillPosition,
    posToRatio,
    computeDrawerPosition,
    computePopoverPosition,
    computeSchemeHandlePosition,
    snapSchemeHandlePosition
  };

  // raw_data_cache/ui/panel/core/prompts_tasks.js
  function resolveItemTooltip(sec, item) {
    if (!item) return "";
    if (ITEM_TOOLTIPS[item.id]) return ITEM_TOOLTIPS[item.id];
    if (sec && sec.key === "AI人设") {
      return "用户自建的写手搭档预设，开启后以该角色设定的口吻与风格承接写作。";
    }
    return "开启或切换当前条目对应的自定义提示词规则。";
  }
  function getPromptId(p) {
    return String(p && (p.id || p.identifier) || "").trim();
  }
  function parsePromptEntry(p) {
    if (!p || p.marker) return null;
    const rawName = String(p && p.name || "").trim();
    const match = rawName.match(/^\[([^\]]+)\]\s*(.+?)\s*\[(单选|多选)\]((?:\s*&\s*[^&\s][^&]*)*)\s*$/);
    if (!match) return null;
    const bindRaw = match[4] || "";
    const bindNames = bindRaw ? bindRaw.split("&").map(function(s) {
      return s.trim();
    }).filter(Boolean) : [];
    return {
      group: match[1].trim(),
      label: match[2].trim(),
      selectType: match[3] === "单选" ? "single" : "multi",
      bindNames
    };
  }
  function isPromptVisible(entry, prompts) {
    const bindNames = entry && Array.isArray(entry.bindNames) ? entry.bindNames : [];
    if (!bindNames.length) return true;
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const matched = [];
    safePrompts.forEach(function(p) {
      if (!p) return;
      const pName = String(p.name || "").trim();
      const pParsed = parsePromptEntry(p);
      const hit = bindNames.some(function(t) {
        return pName === t || pParsed && pParsed.label === t;
      });
      if (hit) matched.push(p);
    });
    if (!matched.length) return true;
    return matched.some(function(p) {
      return Boolean(p.enabled);
    });
  }
  function syncBoundVisibility(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    for (let pass = 0; pass <= safePrompts.length; pass++) {
      let changed = false;
      safePrompts.forEach(function(p) {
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
  function buildPresetSections(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const groupMap = {};
    const groupOrder = [];
    safePrompts.forEach(function(p) {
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
        bindNames: parsed.bindNames
      });
    });
    return groupOrder;
  }
  function buildVisiblePresetSections(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    return buildPresetSections(safePrompts).filter(function(sec) {
      return sec.key !== MEMORY_MANAGED_GROUP_KEY;
    }).map(function(sec) {
      return {
        key: sec.key,
        title: sec.title,
        items: sec.items.filter(function(item) {
          return isPromptVisible(item, safePrompts);
        })
      };
    }).filter(function(sec) {
      return sec.items.length > 0;
    });
  }
  function categorizePresetSections(sections) {
    const safeSections = Array.isArray(sections) ? sections : [];
    const byKey = {};
    safeSections.forEach(function(sec) {
      if (sec && sec.key) byKey[sec.key] = sec;
    });
    const used = {};
    const out = [];
    PRESET_CATEGORIES.forEach(function(cat) {
      const catSecs = [];
      cat.groups.forEach(function(gKey) {
        if (byKey[gKey] && !used[gKey]) {
          used[gKey] = true;
          catSecs.push(byKey[gKey]);
        }
      });
      if (catSecs.length > 0) {
        out.push({ key: cat.key, title: cat.title, sections: catSecs });
      }
    });
    const extraSecs = safeSections.filter(function(sec) {
      return sec && sec.key && !used[sec.key];
    });
    if (extraSecs.length > 0) {
      out.push({ key: "other_groups", title: "其他分组", sections: extraSecs });
    }
    return out;
  }
  function applyDynamicToggle(prompts, sec, targetId) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const target = safePrompts.find(function(p) {
      return getPromptId(p) === targetId;
    });
    if (!target) return false;
    const targetMeta = parsePromptEntry(target);
    if (!targetMeta) return false;
    const nextState = !target.enabled;
    if (!nextState && targetMeta.selectType === "single" && REQUIRED_SINGLE_GROUPS[targetMeta.group]) {
      return false;
    }
    const hadCoreOnBefore = safePrompts.some(function(p) {
      if (!p || !p.enabled) return false;
      const pid = getPromptId(p);
      return pid === "yd_core_rules_roleplay" || pid === "yd_core_rules_story";
    });
    const beforeVisibleEnabled = {};
    safePrompts.forEach(function(p) {
      if (!p || !p.enabled) return;
      const meta = parsePromptEntry(p);
      if (!meta || !meta.bindNames.length) return;
      if (isPromptVisible(meta, safePrompts)) {
        beforeVisibleEnabled[meta.group + "::" + meta.label] = true;
      }
    });
    if (targetMeta.selectType === "single" && sec && Array.isArray(sec.items)) {
      const singleIds = {};
      sec.items.forEach(function(item) {
        if (item.selectType === "single") singleIds[item.id] = true;
      });
      safePrompts.forEach(function(p) {
        const pid = getPromptId(p);
        if (singleIds[pid]) {
          p.enabled = pid === targetId ? nextState : false;
        }
      });
    } else {
      target.enabled = nextState;
    }
    const becameHiddenKeys = {};
    safePrompts.forEach(function(p) {
      if (!p || !p.enabled) return;
      const meta = parsePromptEntry(p);
      if (!meta || !meta.bindNames.length) return;
      const key = meta.group + "::" + meta.label;
      if (beforeVisibleEnabled[key] && !isPromptVisible(meta, safePrompts)) {
        becameHiddenKeys[key] = true;
      }
    });
    syncBoundVisibility(safePrompts);
    safePrompts.forEach(function(p) {
      if (!p || p.enabled) return;
      const meta = parsePromptEntry(p);
      if (!meta || !meta.bindNames.length) return;
      const key = meta.group + "::" + meta.label;
      if (becameHiddenKeys[key] && isPromptVisible(meta, safePrompts)) {
        p.enabled = true;
      }
    });
    if ((targetId === "yd_core_rules_roleplay" || targetId === "yd_core_rules_story") && nextState) {
      const ensureVisibleGroupDefault = function(groupKey, fallbackId) {
        const groupVisible = safePrompts.filter(function(p) {
          const meta = parsePromptEntry(p);
          return meta && meta.group === groupKey && isPromptVisible(meta, safePrompts);
        });
        if (groupVisible.length && !groupVisible.some(function(p) {
          return Boolean(p.enabled);
        })) {
          const fallback = groupVisible.find(function(p) {
            return getPromptId(p) === fallbackId;
          }) || groupVisible[0];
          if (fallback) fallback.enabled = true;
        }
      };
      if (targetId === "yd_core_rules_roleplay") {
        ensureVisibleGroupDefault("代写边界", "yd_player_control_extend");
        ensureVisibleGroupDefault("游玩难度", "yd_difficulty_normal");
      } else if (targetId === "yd_core_rules_story") {
        ensureVisibleGroupDefault("剧情控制", "yd_story_control_steady");
        ensureVisibleGroupDefault("剧情阻力", "yd_story_resistance_normal");
        ensureVisibleGroupDefault("内心独白", "yd_monologue_balanced");
      }
      if (!hadCoreOnBefore) {
        ensureVisibleGroupDefault("输入处理", "yd_input_continue");
        if (targetId === "yd_core_rules_roleplay") {
          ensureVisibleGroupDefault("主思考", "yd_cot_heavy");
        } else {
          ensureVisibleGroupDefault("主思考", "yd_cot_heavy_story");
        }
      }
    }
    if (nextState && targetMeta.group === "核心任务") {
      syncCoreTaskRenderModules(safePrompts);
    }
    return nextState;
  }
  function isCoreTaskPrompt(p) {
    if (!p) return false;
    const meta = parsePromptEntry(p);
    if (meta) return meta.group === "核心任务";
    const pid = getPromptId(p);
    return Boolean(pid && Object.prototype.hasOwnProperty.call(CORE_TASK_SPECS, pid));
  }
  function getCoreTaskSpec(taskId) {
    return taskId && Object.prototype.hasOwnProperty.call(CORE_TASK_SPECS, taskId) ? CORE_TASK_SPECS[taskId] : Object.assign({}, DEFAULT_CORE_TASK_SPEC);
  }
  function resolveActiveCoreTask(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const activePrompt = safePrompts.find(function(p) {
      return isCoreTaskPrompt(p) && Boolean(p.enabled);
    }) || null;
    if (!activePrompt) {
      return {
        id: DEFAULT_CORE_TASK_ID,
        prompt: null,
        spec: Object.assign({}, DEFAULT_CORE_TASK_SPEC)
      };
    }
    const activeId = getPromptId(activePrompt) || DEFAULT_CORE_TASK_ID;
    return {
      id: activeId,
      prompt: activePrompt,
      spec: Object.assign({}, getCoreTaskSpec(activeId))
    };
  }
  function setRenderModulesEnabled(prompts, enabled) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const targetState = Boolean(enabled);
    let changed = false;
    safePrompts.forEach(function(p) {
      const pid = getPromptId(p);
      if (RENDER_MODULE_IDS.indexOf(pid) !== -1 && Boolean(p.enabled) !== targetState) {
        p.enabled = targetState;
        changed = true;
      }
    });
    return changed;
  }
  function syncCoreTaskRenderModules(prompts) {
    const active = resolveActiveCoreTask(prompts);
    return setRenderModulesEnabled(prompts, active.spec.enableRenders);
  }
  function switchCoreTask(prompts, targetTaskId) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const targetId = targetTaskId || DEFAULT_CORE_TASK_ID;
    const taskItems = safePrompts.filter(isCoreTaskPrompt);
    const hasTarget = taskItems.some(function(p) {
      return getPromptId(p) === targetId;
    });
    if (!hasTarget) return false;
    let taskChanged = false;
    taskItems.forEach(function(p) {
      const shouldEnable = getPromptId(p) === targetId;
      if (Boolean(p.enabled) !== shouldEnable) {
        p.enabled = shouldEnable;
        taskChanged = true;
      }
    });
    const renderChanged = syncCoreTaskRenderModules(safePrompts);
    return taskChanged || renderChanged;
  }
  function resolvePresetSectionRule(sec) {
    if (!sec) return { key: "multi", label: "多选" };
    if (REQUIRED_SINGLE_GROUPS[sec.key]) {
      return { key: "required", label: "单选·必选" };
    }
    const hasSingle = Array.isArray(sec.items) && sec.items.some(function(it) {
      return it && it.selectType === "single";
    });
    if (hasSingle) {
      return { key: "single", label: "单选·可关" };
    }
    return { key: "multi", label: "多选" };
  }
  function createDefaultCollapsedSections() {
    const out = {};
    PRESET_CATEGORIES.forEach(function(cat) {
      if (cat && cat.key && cat.key !== DEFAULT_EXPANDED_PRESET_CATEGORY) {
        out["cat:" + cat.key] = true;
      }
    });
    return out;
  }
  function toggleCollapsedSection(collapsedMap, sectionKey) {
    const next = Object.assign({}, collapsedMap && typeof collapsedMap === "object" ? collapsedMap : {});
    if (!sectionKey) return next;
    next[sectionKey] = !Boolean(next[sectionKey]);
    return next;
  }
  function buildHelpPopoverModel(topicKey, context) {
    const overview = topicKey && HELP_TOPICS[topicKey] ? HELP_TOPICS[topicKey] : [];
    const ctx = context || {};
    let title = ctx.title || "";
    const entries = [];
    if (ctx.kind === "preset" && ctx.sec) {
      title = title || ctx.sec.title || "";
      (ctx.sec.items || []).forEach(function(item) {
        entries.push({
          name: item.label,
          desc: resolveItemTooltip(ctx.sec, item),
          active: Boolean(item.prompt && item.prompt.enabled)
        });
      });
    } else if (ctx.kind === "feature_profiles") {
      title = title || "功能方案";
      const list = Array.isArray(ctx.profiles) ? ctx.profiles : ctx.store && Array.isArray(ctx.store.profiles) ? ctx.store.profiles : [];
      list.forEach(function(prof) {
        entries.push({
          name: prof.label,
          desc: resolveFeatureProfileTooltip(prof, ctx.prompts),
          active: Boolean(ctx.activeProfile && ctx.activeProfile.id === prof.id)
        });
      });
    } else if (ctx.kind === "profiles") {
      title = title || "参数方案";
      const list = Array.isArray(ctx.profiles) ? ctx.profiles : ctx.store && Array.isArray(ctx.store.profiles) ? ctx.store.profiles : PARAM_PROFILES;
      list.forEach(function(prof) {
        entries.push({
          name: prof.label,
          desc: resolveParamProfileTooltip(prof),
          active: Boolean(ctx.activeProfile && ctx.activeProfile.id === prof.id)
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
        max: "（最高）"
      };
      const effortList = cur.reasoning_effort === "min" ? [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS) : REASONING_EFFORT_OPTIONS;
      effortList.forEach(function(opt) {
        entries.push({
          name: "思考深度：" + opt.label + (effortHints[opt.value] || ""),
          desc: PARAM_TOOLTIPS.effort[opt.value] || "",
          active: cur.reasoning_effort === opt.value
        });
      });
      entries.push({
        name: "最大回复长度（tokens）",
        desc: PARAM_TOOLTIPS.inputs.max_completion_tokens,
        active: false
      });
      entries.push({
        name: "最大上下文长度（tokens）",
        desc: PARAM_TOOLTIPS.inputs.max_context,
        active: false
      });
      entries.push({
        name: "返回思考内容",
        desc: PARAM_TOOLTIPS.switches.request_thoughts,
        active: Boolean(cur.request_thoughts)
      });
      entries.push({
        name: "流式输出",
        desc: PARAM_TOOLTIPS.switches.should_stream,
        active: Boolean(cur.should_stream)
      });
    } else if (ctx.kind === "sampling") {
      title = title || "核心采样";
      [
        { key: "temperature", label: "温度 (Temperature)" },
        { key: "top_p", label: "Top-P" }
      ].forEach(function(f) {
        entries.push({
          name: f.label,
          desc: PARAM_TOOLTIPS.inputs[f.key] || "",
          active: false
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
        { key: "repetition_penalty", label: "重复惩罚" }
      ].forEach(function(f) {
        entries.push({
          name: f.label,
          desc: PARAM_TOOLTIPS.inputs[f.key] || "",
          active: false
        });
      });
    } else if (ctx.kind === "regex" && ctx.group) {
      title = title || ctx.group.title || "";
      (ctx.group.items || []).forEach(function(rx) {
        entries.push({
          name: formatRegexLabel(rx.name),
          desc: resolveRegexTooltip(rx),
          active: Boolean(rx.enabled)
        });
      });
    } else if (ctx.kind === "memory") {
      title = title || "记忆管理";
      entries.push({
        name: "笔记（会话存储）",
        desc: "独立保存当前会话的笔记（待续事项与创作方向）；开启「启用笔记」后仅在「续写故事」时附带发送，支持锁定、归档恢复与最近 30 条回退。",
        active: false
      });
      entries.push({
        name: "摘要（随回复写入 <summary>）",
        desc: "随 AI 回复写入消息末尾，记录当轮客观事件；列表仅显示未总结楼层，配合「保留正文层数」切换「仅发正文」与「仅发摘要」（设为 0 时全部有摘要楼层均仅发摘要）。",
        active: false
      });
      entries.push({
        name: "总结（插入独立楼层 <recap>）",
        desc: "将选定区间整理为独立总结楼层并隐藏对应原楼层，生成过程不改动当前对话状态；关闭「启用总结」仅停用新增与自动总结，已有总结不变。",
        active: false
      });
      entries.push({
        name: "自动总结间隔（仅存本机）",
        desc: "开启「启用自动总结」后，待总结楼层达到设定间隔时，在回复结束后自动总结最前一批。",
        active: false
      });
    }
    return {
      title,
      overview,
      entries
    };
  }
  function canonicalizeFeatureGroupId(groupKey, rawId) {
    const s = String(rawId || "").trim();
    if (groupKey === "主思考" && /_story$/.test(s)) {
      return s.replace(/_story$/, "");
    }
    return s;
  }
  function resolveActiveModeName(prompts) {
    const list = Array.isArray(prompts) ? prompts : [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p || !p.enabled) continue;
      const pid = getPromptId(p);
      if (pid === "yd_core_rules_story") return "story";
      if (pid === "yd_core_rules_roleplay") return "roleplay";
    }
    return "";
  }
  function normalizeFeatureSnapshot(rawSnapshot) {
    const src = rawSnapshot && typeof rawSnapshot === "object" && !Array.isArray(rawSnapshot) ? rawSnapshot : {};
    const out = {};
    Object.keys(src).forEach(function(rawKey) {
      const groupKey = String(rawKey || "").trim();
      if (!groupKey || groupKey === MEMORY_MANAGED_GROUP_KEY) return;
      if (!Array.isArray(src[rawKey])) return;
      const seen = {};
      const clean = [];
      src[rawKey].forEach(function(val) {
        const s = canonicalizeFeatureGroupId(groupKey, val);
        if (!s || seen[s]) return;
        seen[s] = true;
        clean.push(s);
      });
      out[groupKey] = clean;
    });
    return out;
  }
  function captureFeatureSnapshot(prompts) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    const sections = buildPresetSections(safePrompts);
    const out = {};
    sections.forEach(function(sec) {
      if (sec.key === MEMORY_MANAGED_GROUP_KEY) return;
      const picked = [];
      const seen = {};
      sec.items.forEach(function(item) {
        if (!item || !item.prompt || !item.prompt.enabled) return;
        const cid = canonicalizeFeatureGroupId(sec.key, item.id);
        if (!cid || seen[cid]) return;
        seen[cid] = true;
        picked.push(cid);
      });
      out[sec.key] = picked;
    });
    return out;
  }
  function sameStringSet(aList, bList) {
    const a = Array.isArray(aList) ? aList : [];
    const b = Array.isArray(bList) ? bList : [];
    if (a.length !== b.length) return false;
    const mapA = {};
    for (let i = 0; i < a.length; i++) mapA[a[i]] = true;
    for (let j = 0; j < b.length; j++) {
      if (!mapA[b[j]]) return false;
    }
    return true;
  }
  function featureSnapshotMatches(snapshot, prompts) {
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return false;
    const cleanSnap = normalizeFeatureSnapshot(snapshot);
    const snapKeys = Object.keys(cleanSnap);
    if (!snapKeys.length) return true;
    const current = captureFeatureSnapshot(prompts);
    const modeName = resolveActiveModeName(prompts);
    for (let i = 0; i < snapKeys.length; i++) {
      const k = snapKeys[i];
      if (k === MEMORY_MANAGED_GROUP_KEY) continue;
      if ((k === "代写边界" || k === "游玩难度") && modeName === "story") continue;
      if ((k === "内心独白" || k === "剧情控制" || k === "剧情阻力") && modeName === "roleplay") continue;
      const targetVals = cleanSnap[k];
      const curVals = Array.isArray(current[k]) ? current[k] : [];
      if (!sameStringSet(targetVals, curVals)) return false;
    }
    return true;
  }
  function applyFeatureProfile(prompts, profileOrId, profileList) {
    const safePrompts = Array.isArray(prompts) ? prompts : [];
    let prof = null;
    if (profileOrId && typeof profileOrId === "object") {
      prof = profileOrId;
    } else if (typeof profileOrId === "string" && Array.isArray(profileList)) {
      prof = profileList.find(function(p) {
        return p && p.id === profileOrId;
      }) || null;
    }
    if (!prof || !prof.snapshot || typeof prof.snapshot !== "object") return null;
    const snapshot = normalizeFeatureSnapshot(prof.snapshot);
    const sections = buildPresetSections(safePrompts);
    const secByKey = {};
    sections.forEach(function(sec) {
      secByKey[sec.key] = sec;
    });
    function resolveEffectiveItemIds(sec, wantList, modeName) {
      const out = [];
      const seen = {};
      const wantMap = {};
      wantList.forEach(function(id) {
        wantMap[canonicalizeFeatureGroupId(sec.key, id)] = true;
      });
      sec.items.forEach(function(it) {
        const cid = canonicalizeFeatureGroupId(sec.key, it.id);
        if (!wantMap[cid]) return;
        if (sec.key === "主思考") {
          const isStoryItem = /_story$/.test(it.id);
          if (modeName === "story" && !isStoryItem) return;
          if (modeName !== "story" && isStoryItem) return;
        }
        if (!seen[it.id]) {
          seen[it.id] = true;
          out.push(it.id);
        }
      });
      return out;
    }
    function applyGroup(groupKey, modeName) {
      if (groupKey === MEMORY_MANAGED_GROUP_KEY) return;
      const sec = secByKey[groupKey];
      if (!sec || !sec.items.length || !Object.prototype.hasOwnProperty.call(snapshot, groupKey)) return;
      if ((groupKey === "代写边界" || groupKey === "游玩难度") && modeName === "story") return;
      if ((groupKey === "内心独白" || groupKey === "剧情控制" || groupKey === "剧情阻力") && modeName === "roleplay") return;
      const want = snapshot[groupKey];
      if (want.length === 0) {
        if (!REQUIRED_SINGLE_GROUPS[groupKey]) {
          sec.items.forEach(function(it) {
            it.prompt.enabled = false;
          });
        }
        return;
      }
      const isSingle = sec.items.some(function(it) {
        return it.selectType === "single";
      });
      let matchedIds = resolveEffectiveItemIds(sec, want, modeName);
      if (!matchedIds.length && sec.key === "主思考") {
        const rawMap = {};
        want.forEach(function(id) {
          rawMap[id] = true;
        });
        matchedIds = sec.items.filter(function(it) {
          return Boolean(rawMap[it.id]);
        }).map(function(it) {
          return it.id;
        });
      }
      if (!matchedIds.length) return;
      const enableSet = {};
      if (isSingle) {
        enableSet[matchedIds[0]] = true;
      } else {
        matchedIds.forEach(function(id) {
          enableSet[id] = true;
        });
      }
      sec.items.forEach(function(it) {
        it.prompt.enabled = Boolean(enableSet[it.id]);
      });
    }
    applyGroup("核心规则", resolveActiveModeName(safePrompts));
    applyGroup("核心任务", resolveActiveModeName(safePrompts));
    const effMode = resolveActiveModeName(safePrompts);
    Object.keys(snapshot).forEach(function(groupKey) {
      if (groupKey === "核心规则" || groupKey === "核心任务") return;
      applyGroup(groupKey, effMode);
    });
    syncBoundVisibility(safePrompts);
    syncCoreTaskRenderModules(safePrompts);
    return prof;
  }
  function buildFeatureLabelMap(prompts) {
    const labelById = {};
    buildPresetSections(Array.isArray(prompts) ? prompts : []).forEach(function(sec) {
      sec.items.forEach(function(it) {
        const cleanLabel = String(it.label || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
        labelById[it.id] = cleanLabel;
        const cid = canonicalizeFeatureGroupId(sec.key, it.id);
        if (cid && !labelById[cid]) labelById[cid] = cleanLabel;
      });
    });
    return labelById;
  }
  function formatFeatureProfileSummary(prof, prompts) {
    const snap = normalizeFeatureSnapshot(prof && prof.snapshot);
    const labelById = buildFeatureLabelMap(prompts);
    const parts = [];
    ["文风", "篇幅", "节奏"].forEach(function(gKey) {
      if (!Object.prototype.hasOwnProperty.call(snap, gKey)) return;
      const firstId = (snap[gKey] || [])[0];
      if (firstId && labelById[firstId]) parts.push(labelById[firstId]);
    });
    if (parts.length) {
      return parts.slice(0, 3).join(" · ");
    }
    const controlledGroups = Object.keys(snap).length;
    return controlledGroups > 0 ? "已控制 " + controlledGroups + " 组" : "全部保持预设设置";
  }
  function buildFeatureProfileDetails(prof, prompts) {
    const hasProfile = Boolean(prof && prof.snapshot && typeof prof.snapshot === "object");
    const snap = hasProfile ? normalizeFeatureSnapshot(prof.snapshot) : {};
    const current = captureFeatureSnapshot(prompts);
    const labelById = buildFeatureLabelMap(prompts);
    const sections = buildPresetSections(Array.isArray(prompts) ? prompts : []);
    const secSet = {};
    sections.forEach(function(sec) {
      secSet[sec.key] = true;
    });
    const modeName = resolveActiveModeName(prompts);
    const orderedGroups = [];
    const seen = {};
    function pushGroup(gKey) {
      if (!gKey || gKey === MEMORY_MANAGED_GROUP_KEY || seen[gKey]) return;
      seen[gKey] = true;
      orderedGroups.push(gKey);
    }
    PRESET_CATEGORIES.forEach(function(cat) {
      cat.groups.forEach(pushGroup);
    });
    sections.forEach(function(sec) {
      pushGroup(sec.key);
    });
    if (hasProfile) {
      Object.keys(snap).forEach(pushGroup);
    }
    function idsToText(ids) {
      if (!ids.length) return "不启用";
      return ids.map(function(id) {
        return labelById[id] || id;
      }).join("、");
    }
    return orderedGroups.map(function(gKey) {
      const controlled = hasProfile && Object.prototype.hasOwnProperty.call(snap, gKey);
      const curIds = Array.isArray(current[gKey]) ? current[gKey] : [];
      const wantIds = controlled ? snap[gKey] : [];
      const hasDiff = controlled && !((gKey === "代写边界" || gKey === "游玩难度") && modeName === "story") && !((gKey === "内心独白" || gKey === "剧情控制" || gKey === "剧情阻力") && modeName === "roleplay") ? !sameStringSet(curIds, wantIds) : false;
      return {
        group: gKey,
        controlled,
        currentText: idsToText(curIds),
        schemeText: controlled ? idsToText(wantIds) : "保持预设设置",
        hasDiff,
        exists: Boolean(secSet[gKey] || curIds.length || controlled)
      };
    }).filter(function(row) {
      return row.exists;
    });
  }
  function buildFeatureEditorGroups(prompts) {
    const sections = buildPresetSections(Array.isArray(prompts) ? prompts : []);
    const secByKey = {};
    sections.forEach(function(sec) {
      secByKey[sec.key] = sec;
    });
    const orderedEntries = [];
    const seen = {};
    function pushKey(gKey, catKey, catTitle) {
      if (!gKey || gKey === MEMORY_MANAGED_GROUP_KEY || seen[gKey]) return;
      if (!secByKey[gKey] || !secByKey[gKey].items.length) return;
      seen[gKey] = true;
      orderedEntries.push({ key: gKey, catKey, catTitle });
    }
    PRESET_CATEGORIES.forEach(function(cat) {
      cat.groups.forEach(function(gKey) {
        pushKey(gKey, cat.key, cat.title);
      });
    });
    sections.forEach(function(sec) {
      pushKey(sec.key, "other_groups", "其他分组");
    });
    return orderedEntries.map(function(entry) {
      const gKey = entry.key;
      const sec = secByKey[gKey];
      const isSingle = sec.items.some(function(it) {
        return it.selectType === "single";
      });
      const opts = [];
      const optSeen = {};
      sec.items.forEach(function(it) {
        const cid = canonicalizeFeatureGroupId(gKey, it.id);
        if (!cid || optSeen[cid]) return;
        optSeen[cid] = true;
        opts.push({
          id: cid,
          label: String(it.label || "").replace(/\s*\([^)]*\)\s*$/, "").trim()
        });
      });
      const note = gKey === "代写边界" || gKey === "游玩难度" ? "仅角色扮演生效" : gKey === "内心独白" || gKey === "剧情控制" || gKey === "剧情阻力" ? "仅故事模式生效" : gKey === "主思考" ? "随模式自动匹配" : "";
      return {
        key: gKey,
        title: sec.title || gKey,
        categoryKey: entry.catKey,
        categoryTitle: entry.catTitle,
        isSingle,
        required: Boolean(REQUIRED_SINGLE_GROUPS[gKey]),
        note,
        options: opts
      };
    });
  }
  function resolveFeatureProfileTooltip(prof, prompts) {
    if (!prof) return "";
    return "功能方案「" + prof.label + "」：" + formatFeatureProfileSummary(prof, prompts) + "。";
  }

  // raw_data_cache/ui/panel/core/memory/blocks.js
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
      /<(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\s>])[^>]*>[\s\S]*?(?:<\/(?:think(?:ing)?|thought|reasoning|scratchpad|antThinking)\b[^>]*>|$)/gi
    ];
    skipPatterns.forEach(function(re) {
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(src)) !== null) {
        if (m[0].length === 0) {
          re.lastIndex += 1;
          continue;
        }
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
          category: String(archMatch[1] || "").trim() || DEFAULT_MEMORY_NOTE_CATEGORY,
          text: bodyText
        };
      }
      return {
        archived: false,
        category: tagRaw || DEFAULT_MEMORY_NOTE_CATEGORY,
        text: bodyText
      };
    }
    const plain = line.replace(/^[-*•·]\s*/, "").trim();
    if (!plain) return null;
    return { archived: false, category: DEFAULT_MEMORY_NOTE_CATEGORY, text: plain };
  }
  function serializeNoteItemLine(item) {
    const it = item && typeof item === "object" ? item : {};
    const cat = String(it.category || "").trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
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
    lines.forEach(function(ln) {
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
        kind,
        blockIndex,
        start,
        end,
        innerStart,
        innerEnd,
        inner,
        items: kind === "notes" ? parseNotesItems(inner) : null
      });
    }
    return blocks;
  }
  function maskCodeRegionsForTagScan(rawText) {
    const src = String(rawText || "");
    const chars = src.split("");
    function maskSpan(start, end) {
      for (let i = start; i < end; i++) {
        if (chars[i] !== "\r" && chars[i] !== "\n") chars[i] = " ";
      }
    }
    const blockPatterns = [
      /(?:^|\n)[ \t]*```[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*```[ \t]*(?=\r?\n|$)|$)/g,
      /(?:^|\n)[ \t]*~~~[^\r\n]*\r?\n[\s\S]*?(?:\r?\n[ \t]*~~~[ \t]*(?=\r?\n|$)|$)/g,
      /<!--[\s\S]*?(?:-->|$)/g
    ];
    blockPatterns.forEach(function(re) {
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(src)) !== null) {
        if (m[0].length === 0) {
          re.lastIndex += 1;
          continue;
        }
        maskSpan(m.index, m.index + m[0].length);
      }
    });
    const afterBlocks = chars.join("");
    const inlineCodeRe = /``[^\r\n]*?``|`[^`\r\n]*?`/g;
    let im;
    while ((im = inlineCodeRe.exec(afterBlocks)) !== null) {
      if (im[0].length === 0) {
        inlineCodeRe.lastIndex += 1;
        continue;
      }
      maskSpan(im.index, im.index + im[0].length);
    }
    return chars.join("");
  }
  function stripMaskedTagBlocks(rawText, tagPatternSrc) {
    const src = String(rawText || "");
    if (!src) return "";
    const masked = maskCodeRegionsForTagScan(src);
    const re = new RegExp(
      "<(" + tagPatternSrc + ")(?=[\\s>])[^>]*>[\\s\\S]*?(?:<\\/\\1\\b[^>]*>|$)",
      "gi"
    );
    const out = [];
    let cursor = 0;
    let m;
    while ((m = re.exec(masked)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex += 1;
        continue;
      }
      if (m.index > cursor) out.push(src.slice(cursor, m.index));
      out.push(" ");
      cursor = m.index + m[0].length;
    }
    if (cursor < src.length) out.push(src.slice(cursor));
    return out.join("");
  }
  function extractFloorPreviewText(rawText, maxLen) {
    const limit = typeof maxLen === "number" && isFinite(maxLen) && maxLen >= 0 ? Math.floor(maxLen) : 28;
    const src = String(rawText || "");
    if (!src || limit === 0) return "";
    const withoutThinking = stripMaskedTagBlocks(
      src,
      "draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking"
    );
    const withoutBlocks = stripMaskedTagBlocks(
      withoutThinking,
      "scene|notes|summary|recap|options"
    );
    const cleaned = withoutBlocks.replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ").replace(/\s+/g, " ").trim();
    if (cleaned) return cleaned.slice(0, limit);
    const fallbackWithoutThinking = withoutThinking.replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (fallbackWithoutThinking) return fallbackWithoutThinking.slice(0, limit);
    return src.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, limit);
  }
  function computeVisibleDepths(messages) {
    const list = Array.isArray(messages) ? messages : [];
    const depths = new Array(list.length);
    let visDepth = 0;
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      if (!m || typeof m !== "object" || m.is_hidden || m.is_system) {
        depths[i] = -1;
      } else {
        depths[i] = visDepth++;
      }
    }
    return depths;
  }
  function readVolumeLikeMeta(msg) {
    if (!msg || typeof msg !== "object") return null;
    const pick = function(obj) {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return void 0;
      if (obj[VOLUME_EXTRA_KEY] !== void 0) return obj[VOLUME_EXTRA_KEY];
      if (obj.extra && typeof obj.extra === "object" && !Array.isArray(obj.extra) && obj.extra[VOLUME_EXTRA_KEY] !== void 0) {
        return obj.extra[VOLUME_EXTRA_KEY];
      }
      return void 0;
    };
    let meta = pick(msg.extra);
    if (meta === void 0) {
      const infos = Array.isArray(msg.swipes_info) ? msg.swipes_info : Array.isArray(msg.swipe_info) ? msg.swipe_info : null;
      if (infos && infos.length > 0) {
        const sid = typeof msg.swipe_id === "number" && isFinite(msg.swipe_id) ? Math.max(0, Math.min(infos.length - 1, Math.floor(msg.swipe_id))) : 0;
        meta = pick(infos[sid]);
      }
    }
    return meta && typeof meta === "object" && !Array.isArray(meta) && meta.isVolume === true ? meta : null;
  }
  function isVolumeLikeMessage(msg) {
    return Boolean(readVolumeLikeMeta(msg));
  }
  var FINGERPRINT_STRIP_TAGS = "draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking|scene|notes|update_notes|summary|recap|options";
  function fnv1aHex32(str) {
    const s = String(str || "");
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }
  function normalizeFingerprintText(rawText) {
    const src = String(rawText || "");
    if (!src) return "";
    const stripped = stripMaskedTagBlocks(src, FINGERPRINT_STRIP_TAGS).replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ").replace(/\s+/g, " ").trim();
    if (stripped) return stripped;
    return src.replace(/\s+/g, " ").trim();
  }
  function buildMessageFingerprint(msg, fallbackIdx) {
    const m = msg && typeof msg === "object" ? msg : {};
    const rawContent = m.message !== void 0 ? String(m.message || "") : m.mes !== void 0 ? String(m.mes || "") : "";
    const messageId = typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : typeof fallbackIdx === "number" ? fallbackIdx : -1;
    const isUser = Boolean(m.is_user) || String(m.role || "").toLowerCase() === "user";
    return {
      messageId,
      isUser,
      name: String(m.name || "").trim(),
      sendDate: String(m.send_date || "").trim(),
      preview: extractFloorPreviewText(rawContent, 28),
      textHash: fnv1aHex32(normalizeFingerprintText(rawContent))
    };
  }
  function resolveAnchoredMessageId(liveMessages, fingerprint) {
    if (!fingerprint || typeof fingerprint !== "object" || !fingerprint.textHash) return -1;
    const list = Array.isArray(liveMessages) ? liveMessages : [];
    const targetId = typeof fingerprint.messageId === "number" && isFinite(fingerprint.messageId) ? Math.floor(fingerprint.messageId) : -1;
    const targetIsUser = Boolean(fingerprint.isUser);
    const targetName = String(fingerprint.name || "").trim();
    const targetDate = String(fingerprint.sendDate || "").trim();
    const targetHash = String(fingerprint.textHash);
    const exactMatches = [];
    for (let i = 0; i < list.length; i++) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      const fp = buildMessageFingerprint(msg, i);
      if (fp.isUser !== targetIsUser || fp.name !== targetName || fp.textHash !== targetHash) continue;
      if (targetDate && fp.sendDate && fp.sendDate !== targetDate) continue;
      if (fp.messageId === targetId) return fp.messageId;
      exactMatches.push(fp);
    }
    if (!exactMatches.length) return -1;
    const sameDate = targetDate ? exactMatches.filter(function(fp) {
      return fp.sendDate === targetDate;
    }) : [];
    const pool = sameDate.length > 0 ? sameDate : exactMatches;
    if (targetId < 0) return pool[0].messageId;
    pool.sort(function(a, b) {
      return Math.abs(a.messageId - targetId) - Math.abs(b.messageId - targetId);
    });
    return pool[0].messageId;
  }
  function formatFloorDisplayTag(floorNumber, depth, isHidden, displayMode, opts) {
    const mode = displayMode === "depth" ? "depth" : "floor";
    const o = opts && typeof opts === "object" ? opts : {};
    const showLatest = Boolean(o.showLatest);
    const hiddenLabel = o.hiddenLabel !== void 0 ? String(o.hiddenLabel) : "已隐藏";
    if (mode === "depth") {
      if (isHidden || typeof depth !== "number" || !isFinite(depth) || depth < 0) {
        return hiddenLabel;
      }
      return depth === 0 && showLatest ? "D0 最新" : "D" + depth;
    }
    const base = "#" + floorNumber;
    return !isHidden && depth === 0 && showLatest ? base + " 最新" : base;
  }
  function buildFloorPickerEntries(messages, options) {
    const list = Array.isArray(messages) ? messages : [];
    const opts = options && typeof options === "object" ? options : {};
    const includeVolumes = opts.includeVolumes === true;
    const floorDisplayMode = opts.floorDisplayMode === "depth" ? "depth" : "floor";
    const depthByIndex = computeVisibleDepths(list);
    const total = list.length;
    const entries = [];
    for (let i = total - 1; i >= 0; i--) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      if (!includeVolumes && isVolumeLikeMessage(msg)) continue;
      const rawContent = msg.message !== void 0 ? msg.message : msg.mes !== void 0 ? msg.mes : "";
      const messageId = typeof msg.message_id === "number" && isFinite(msg.message_id) ? Math.floor(msg.message_id) : i;
      const depth = depthByIndex[i];
      const isHidden = depth < 0;
      const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
      const roleLabel = isUser ? "用户" : "AI";
      const senderName = String(msg.name || roleLabel).trim() || roleLabel;
      const idTag = formatFloorDisplayTag(messageId, depth, isHidden, floorDisplayMode, {
        showLatest: true,
        hiddenLabel: "未计深度"
      });
      const label = isHidden ? floorDisplayMode === "depth" ? roleLabel + " · 已隐藏" : "#" + messageId + " (" + roleLabel + " · 已隐藏)" : idTag + " (" + roleLabel + ")";
      const preview = extractFloorPreviewText(rawContent, 28);
      const searchBody = extractFloorPreviewText(rawContent, 200);
      const searchText = [
        "#" + messageId,
        String(messageId),
        isHidden ? "已隐藏" : "d" + depth,
        isUser ? "用户" : "ai",
        senderName,
        !isHidden && depth === 0 ? "最新" : "",
        searchBody
      ].filter(Boolean).join(" ").toLowerCase();
      entries.push({
        messageId,
        depth,
        isHidden,
        isUser,
        senderName,
        label,
        badge: isHidden ? "已隐藏" : "",
        badgeTone: "",
        preview,
        fingerprint: buildMessageFingerprint(msg, i),
        searchText
      });
    }
    return entries;
  }
  function filterFloorPickerEntries(entries, rawQuery) {
    const list = Array.isArray(entries) ? entries : [];
    const q = String(rawQuery || "").trim().toLowerCase();
    if (!q) return list.slice();
    const tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.length) return list.slice();
    const matched = list.filter(function(entry) {
      const hay = String(entry && entry.searchText || "").toLowerCase();
      return tokens.every(function(tok) {
        return hay.indexOf(tok) !== -1;
      });
    });
    const hasIdOrDepthToken = tokens.some(function(tok) {
      return /^#?\d+$/.test(tok) || /^d\d+$/.test(tok);
    });
    if (!hasIdOrDepthToken || matched.length <= 1) return matched;
    function exactScore(entry) {
      if (!entry || typeof entry !== "object") return 0;
      const idStr = typeof entry.messageId === "number" ? String(entry.messageId) : "";
      const hashIdStr = idStr ? "#" + idStr : "";
      const depthStr = typeof entry.depth === "number" ? "d" + entry.depth : "";
      let score = 0;
      tokens.forEach(function(tok) {
        if (hashIdStr && tok === hashIdStr || idStr && tok === idStr || depthStr && tok === depthStr) {
          score += 1;
        }
      });
      return score;
    }
    return matched.map(function(entry, idx) {
      return { entry, idx, score: exactScore(entry) };
    }).sort(function(a, b) {
      return b.score - a.score || a.idx - b.idx;
    }).map(function(item) {
      return item.entry;
    });
  }
  var KEYWORDS_HEADER_RE = /^关键词\s*[:：]\s*(.*)$/;
  function normalizeKeywordsList(raw) {
    let parts = [];
    if (Array.isArray(raw)) {
      raw.forEach(function(item) {
        if (item === null || item === void 0) return;
        String(item).split(/[、,，;；]+/).forEach(function(seg) {
          parts.push(seg);
        });
      });
    } else if (typeof raw === "string") {
      parts = raw.split(/[、,，;；]+/);
    }
    const seen = {};
    const out = [];
    parts.forEach(function(seg) {
      const clean = String(seg || "").trim();
      if (!clean || seen[clean]) return;
      seen[clean] = true;
      out.push(clean);
    });
    return out;
  }
  function parseKeywordsHeader(rawText) {
    const src = String(rawText || "").replace(/\r\n?/g, "\n");
    const lines = src.split("\n");
    let firstIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim()) {
        firstIdx = i;
        break;
      }
    }
    if (firstIdx === -1) {
      return { hasHeader: false, keywords: [], body: "" };
    }
    const firstTrimmed = lines[firstIdx].trim();
    const m = firstTrimmed.match(KEYWORDS_HEADER_RE);
    if (!m) {
      return { hasHeader: false, keywords: [], body: src.trim() };
    }
    const bodyLines = lines.slice(firstIdx + 1);
    while (bodyLines.length && !bodyLines[0].trim()) bodyLines.shift();
    while (bodyLines.length && !bodyLines[bodyLines.length - 1].trim()) bodyLines.pop();
    return {
      hasHeader: true,
      keywords: normalizeKeywordsList(m[1]),
      body: bodyLines.join("\n")
    };
  }
  function formatKeywordsHeader(keywords) {
    const list = normalizeKeywordsList(keywords);
    return list.length ? "关键词：" + list.join("、") : "";
  }
  function composeTextWithKeywords(keywords, bodyText) {
    const header = formatKeywordsHeader(keywords);
    const body = String(bodyText || "").replace(/\r\n?/g, "\n").trim();
    if (header && body) return header + "\n" + body;
    if (header) return header;
    return body;
  }
  function resolveLayerRules(summaryDepth, layerRules) {
    const split = typeof summaryDepth === "number" && isFinite(summaryDepth) ? Math.max(0, Math.floor(summaryDepth)) : DEFAULT_MEMORY_DEPTH;
    if (layerRules && typeof layerRules === "object") {
      return {
        nearEnabled: Boolean(layerRules.nearEnabled),
        nearMaxDepth: typeof layerRules.nearMaxDepth === "number" && isFinite(layerRules.nearMaxDepth) ? Math.floor(layerRules.nearMaxDepth) : split > 0 ? split - 1 : 0,
        farEnabled: Boolean(layerRules.farEnabled),
        farMinDepth: typeof layerRules.farMinDepth === "number" && isFinite(layerRules.farMinDepth) ? Math.floor(layerRules.farMinDepth) : split
      };
    }
    return {
      nearEnabled: split > 0,
      nearMaxDepth: split > 0 ? split - 1 : 0,
      farEnabled: true,
      farMinDepth: split
    };
  }
  function resolveFloorSendMode(depth, isHidden, rules) {
    if (isHidden) return "hidden";
    if (rules.farEnabled && depth >= rules.farMinDepth) return "summary_only";
    if (rules.nearEnabled && depth <= rules.nearMaxDepth) return "prose_only";
    return "both";
  }
  function buildMemoryTimeline(messages, summaryDepth, layerRules) {
    const list = Array.isArray(messages) ? messages : [];
    const total = list.length;
    const rules = resolveLayerRules(summaryDepth, layerRules);
    const depthByIndex = computeVisibleDepths(list);
    const floors = [];
    for (let i = total - 1; i >= 0; i--) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      const rawContent = msg.message !== void 0 ? msg.message : "";
      const blocks = parseMessageMemoryBlocks(rawContent);
      if (!blocks.length) continue;
      blocks.forEach(function(blk) {
        if (blk.kind === "summary" || blk.kind === "recap") {
          const parsedKw = parseKeywordsHeader(blk.inner);
          blk.keywords = parsedKw.keywords;
          blk.body = parsedKw.body;
        }
      });
      const floorId = typeof msg.message_id === "number" && isFinite(msg.message_id) ? msg.message_id : i;
      const depth = depthByIndex[i];
      const isHidden = depth < 0;
      const sendMode = resolveFloorSendMode(depth, isHidden, rules);
      floors.push({
        messageId: floorId,
        floorNumber: floorId,
        depth,
        isHidden,
        sendMode,
        isFarLayer: sendMode === "summary_only",
        isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
        senderName: String(msg.name || (msg.is_user ? "User" : "AI") || "AI"),
        rawMessage: String(rawContent || ""),
        blocks
      });
    }
    return floors;
  }
  function buildSummaryFloorTimeline(messages, summaryDepth, layerRules) {
    const list = Array.isArray(messages) ? messages : [];
    const total = list.length;
    const rules = resolveLayerRules(summaryDepth, layerRules);
    const depthByIndex = computeVisibleDepths(list);
    const rows = [];
    for (let i = total - 1; i >= 0; i--) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      const rawContent = msg.message !== void 0 ? String(msg.message || "") : msg.mes !== void 0 ? String(msg.mes || "") : "";
      const floorId = typeof msg.message_id === "number" && isFinite(msg.message_id) ? Math.floor(msg.message_id) : i;
      const depth = depthByIndex[i];
      const isHidden = depth < 0;
      const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
      const senderName = String(msg.name || (isUser ? "用户" : "AI")).trim() || (isUser ? "用户" : "AI");
      const volMeta = readVolumeLikeMeta(msg);
      if (volMeta) {
        const blocks = parseMessageMemoryBlocks(rawContent);
        const recapBlk = blocks.filter(function(b) {
          return b.kind === "recap";
        })[0];
        const volTitle = String(volMeta.title || "总结").replace(/[\r\n]+/g, " ").trim();
        const afterTitle = recapBlk ? String(recapBlk.inner || "").trim().replace(new RegExp("^【" + volTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "】\\s*"), "") : "";
        const parsedKw = parseKeywordsHeader(afterTitle);
        rows.push({
          rowKind: "volume",
          key: "volume:" + floorId,
          messageId: floorId,
          floorNumber: floorId,
          depth,
          isHidden,
          sendMode: isHidden ? "hidden" : "recap",
          isFarLayer: false,
          isUser: false,
          senderName,
          volumeId: String(volMeta.id || "vol_msg_" + floorId).trim(),
          volumeTitle: volTitle,
          keywords: parsedKw.keywords,
          preview: extractFloorPreviewText(parsedKw.body || rawContent, 44)
        });
        continue;
      }
      const fingerprint = buildMessageFingerprint(msg, i);
      const summaryBlocks = parseMessageMemoryBlocks(rawContent).filter(function(b) {
        return b.kind === "summary";
      });
      if (summaryBlocks.length > 0) {
        const sendMode = resolveFloorSendMode(depth, isHidden, rules);
        summaryBlocks.forEach(function(blk) {
          const parsedKw = parseKeywordsHeader(blk.inner);
          blk.keywords = parsedKw.keywords;
          blk.body = parsedKw.body;
          rows.push({
            rowKind: "summary",
            key: "summary:" + floorId + ":" + blk.blockIndex,
            messageId: floorId,
            floorNumber: floorId,
            depth,
            isHidden,
            sendMode,
            isFarLayer: sendMode === "summary_only",
            isUser,
            senderName,
            block: blk,
            fingerprint
          });
        });
      } else {
        const isFarLayer = !isHidden && rules.farEnabled && depth >= rules.farMinDepth;
        rows.push({
          rowKind: "empty",
          key: "empty:" + floorId,
          messageId: floorId,
          floorNumber: floorId,
          depth,
          isHidden,
          sendMode: isHidden ? "hidden" : "prose_only",
          isFarLayer,
          isUser,
          senderName,
          preview: extractFloorPreviewText(rawContent, 48),
          fingerprint
        });
      }
    }
    return rows;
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
    const blocks = parseMessageMemoryBlocks(src).filter(function(b) {
      return b.kind === targetKind;
    });
    const blk = blocks[targetIdx];
    if (!blk) return src;
    return collapseRemovedBlockGap(src, blk.start, blk.end);
  }
  function toggleNoteItemArchivedInText(rawText, blockIndex, itemIndex) {
    const src = String(rawText || "");
    const noteBlocks = parseMessageMemoryBlocks(src).filter(function(b) {
      return b.kind === "notes";
    });
    const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
    if (!blk || !Array.isArray(blk.items) || !blk.items[itemIndex]) return src;
    const nextItems = blk.items.map(function(it, idx) {
      if (idx === itemIndex) return Object.assign({}, it, { archived: !it.archived });
      return it;
    });
    const nextInner = serializeNotesItems(nextItems);
    return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
  }
  function updateNoteItemInText(rawText, blockIndex, itemIndex, nextItem) {
    const src = String(rawText || "");
    const noteBlocks = parseMessageMemoryBlocks(src).filter(function(b) {
      return b.kind === "notes";
    });
    const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
    if (!blk || !Array.isArray(blk.items)) return src;
    const normalized = parseNoteItemLine(serializeNoteItemLine(nextItem));
    if (!normalized) return deleteNoteItemInText(src, blockIndex, itemIndex);
    const nextItems = blk.items.slice();
    if (itemIndex < 0 || itemIndex >= nextItems.length) {
      return src;
    }
    nextItems[itemIndex] = normalized;
    const nextInner = serializeNotesItems(nextItems);
    return src.slice(0, blk.start) + "<notes>\n" + nextInner + "\n</notes>" + src.slice(blk.end);
  }
  function deleteNoteItemInText(rawText, blockIndex, itemIndex) {
    const src = String(rawText || "");
    const noteBlocks = parseMessageMemoryBlocks(src).filter(function(b) {
      return b.kind === "notes";
    });
    const blk = noteBlocks[typeof blockIndex === "number" ? blockIndex : 0];
    if (!blk || !Array.isArray(blk.items) || !blk.items[itemIndex]) return src;
    const nextItems = blk.items.filter(function(_it, idx) {
      return idx !== itemIndex;
    });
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
    const existing = parseMessageMemoryBlocks(src).filter(function(b) {
      return b.kind === targetKind;
    });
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
    return tailTrim ? tailTrim + "\n\n" + formatted : formatted;
  }

  // raw_data_cache/ui/panel/core/memory/notes.js
  function normalizeNoteText(rawText) {
    return String(rawText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").map(function(line) {
      return line.replace(/[ \t]+$/g, "");
    }).join("\n").replace(/^\n+|\n+$/g, "");
  }
  function cloneNoteFloors(floors) {
    return (Array.isArray(floors) ? floors : []).filter(function(f) {
      return f && typeof f === "object" && normalizeNoteText(f.text);
    }).map(function(f) {
      return {
        id: Math.max(1, Math.floor(Number(f.id) || 1)),
        text: normalizeNoteText(f.text),
        keywords: normalizeKeywordsList(f.keywords),
        locked: Boolean(f.locked),
        archived: Boolean(f.archived),
        archivedAt: typeof f.archivedAt === "number" && isFinite(f.archivedAt) ? f.archivedAt : 0,
        archivedBy: f.archivedBy === "ai" ? "ai" : f.archivedBy === "manual" ? "manual" : ""
      };
    });
  }
  function createEmptyNotesStore() {
    return {
      schemaVersion: NOTES_STORE_SCHEMA_VERSION,
      floors: [],
      history: [],
      nextSeq: 1,
      nextFloorId: 1
    };
  }
  function normalizeNotesStore(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return createEmptyNotesStore();
    }
    if (raw.schemaVersion !== NOTES_STORE_SCHEMA_VERSION) {
      return createEmptyNotesStore();
    }
    let maxFloorId = typeof raw.nextFloorId === "number" && isFinite(raw.nextFloorId) && raw.nextFloorId >= 1 ? Math.floor(raw.nextFloorId) : 1;
    const seenIds = {};
    const floors = [];
    (Array.isArray(raw.floors) ? raw.floors : []).forEach(function(it) {
      if (!it || typeof it !== "object") return;
      const text = normalizeNoteText(it.text);
      if (!text) return;
      let fid = typeof it.id === "number" && isFinite(it.id) && it.id >= 1 ? Math.floor(it.id) : 0;
      if (!fid || seenIds[fid]) {
        fid = maxFloorId++;
      }
      if (fid >= maxFloorId) maxFloorId = fid + 1;
      seenIds[fid] = true;
      const isArchived = Boolean(it.archived);
      floors.push({
        id: fid,
        text,
        keywords: normalizeKeywordsList(it.keywords),
        locked: Boolean(it.locked),
        archived: isArchived,
        archivedAt: isArchived && typeof it.archivedAt === "number" && isFinite(it.archivedAt) ? it.archivedAt : 0,
        archivedBy: isArchived ? it.archivedBy === "ai" ? "ai" : "manual" : ""
      });
    });
    floors.sort(function(a, b) {
      return a.id - b.id;
    });
    let maxSeq = typeof raw.nextSeq === "number" && isFinite(raw.nextSeq) && raw.nextSeq >= 1 ? Math.floor(raw.nextSeq) : 1;
    const normHistory = (Array.isArray(raw.history) ? raw.history : []).filter(function(h) {
      return h && typeof h === "object" && Array.isArray(h.beforeFloors);
    }).map(function(h) {
      const seq = typeof h.seq === "number" && isFinite(h.seq) && h.seq >= 1 ? Math.floor(h.seq) : maxSeq++;
      if (seq >= maxSeq) maxSeq = seq + 1;
      const source = h.source === "manual" || h.source === "restore" ? h.source : "ai";
      return {
        seq,
        at: typeof h.at === "number" && isFinite(h.at) ? h.at : 0,
        source,
        beforeFloors: cloneNoteFloors(h.beforeFloors),
        ops: Array.isArray(h.ops) ? h.ops.map(function(op) {
          return Object.assign({}, op);
        }) : []
      };
    });
    const trimmedHistory = normHistory.length > MAX_NOTES_HISTORY ? normHistory.slice(normHistory.length - MAX_NOTES_HISTORY) : normHistory;
    return {
      schemaVersion: NOTES_STORE_SCHEMA_VERSION,
      floors,
      history: trimmedHistory,
      nextSeq: maxSeq,
      nextFloorId: maxFloorId
    };
  }
  function getActiveNoteFloors(storeOrFloors) {
    const arr = Array.isArray(storeOrFloors) ? storeOrFloors : storeOrFloors && Array.isArray(storeOrFloors.floors) ? storeOrFloors.floors : [];
    return arr.filter(function(f) {
      return f && !f.archived && normalizeNoteText(f.text);
    }).slice().sort(function(a, b) {
      return a.id - b.id;
    });
  }
  function getArchivedNoteFloors(storeOrFloors) {
    const arr = Array.isArray(storeOrFloors) ? storeOrFloors : storeOrFloors && Array.isArray(storeOrFloors.floors) ? storeOrFloors.floors : [];
    return arr.filter(function(f) {
      return f && f.archived && normalizeNoteText(f.text);
    }).slice().sort(function(a, b) {
      if ((b.archivedAt || 0) !== (a.archivedAt || 0)) return (b.archivedAt || 0) - (a.archivedAt || 0);
      return b.id - a.id;
    });
  }
  function isNotesModuleEnabled(prompts) {
    const list = Array.isArray(prompts) ? prompts : [];
    let toggleOn = false;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p && getPromptId(p) === NOTES_MODULE_ID) {
        toggleOn = Boolean(p.enabled);
        break;
      }
    }
    if (!toggleOn) return false;
    const activeTask = resolveActiveCoreTask(list);
    return Boolean(!activeTask || !activeTask.spec || activeTask.spec.enableRenders);
  }
  function renderNotesModuleBlock(storeOrFloors) {
    const activeFloors = getActiveNoteFloors(storeOrFloors);
    const sentFloorIds = activeFloors.map(function(f) {
      return f.id;
    });
    if (!activeFloors.length) {
      const emptyText = [
        "## 笔记",
        "当前暂无笔记条目。当剧情出现值得长期留存的关键事实、约定、线索、状态变动或备忘信息时，可在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>` 按需新建笔记（无重要新信息时不必输出）；内容请写清具体人名、事件与人物知情范围，区分既定事实与个人猜测：",
        "<update_notes>",
        "[新增]",
        "关键词：可选关键词1、可选关键词2",
        "任意自由笔记内容（支持单行或多行；无关键词时可省略关键词行）",
        "</update_notes>"
      ].join("\n");
      return { text: emptyText, sentFloorIds };
    }
    const blocks = activeFloors.map(function(f) {
      const kwLine = formatKeywordsHeader(f.keywords);
      return "#" + f.id + "\n" + (kwLine ? kwLine + "\n" : "") + normalizeNoteText(f.text);
    });
    const fullText = [
      "## 笔记",
      "以下是此前记录的笔记条目，供把握前情与状态参考；若与最新要求或已发生事实有出入，以后者为准。落笔到具体角色时，以该角色自身见闻为准。",
      "",
      "<notes>",
      blocks.join("\n\n"),
      "</notes>",
      "",
      "### 笔记更新规则",
      "- 当本轮出现值得长期留存的新信息、原有状态发生变化或事项已了结时，可在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>` 按编号直接新增、修改或删除（无变动时不必输出）：",
      "  - `[新增]`：新增一条笔记，下方写完整内容（首行可选附 `关键词：词1、词2`，支持多行）；写清具体人名、事件与知情范围，区分既定事实与猜测。",
      "  - `[修改|#N]`：当对应 `#N` 笔记的状态或内容更新时，改写完整新内容覆盖旧状态；省略 `关键词：` 行时保留原关键词，写空 `关键词：` 行可清空。",
      "  - `[删除|#N]`：当对应 `#N` 笔记的事项已了结或不再有效时，直接删除该条，无需附带正文。",
      "- 每个指令行独立起行，编号照抄上方 `<notes>` 中的整数。",
      "<update_notes>",
      "[新增]",
      "关键词：词1、词2",
      "新的笔记内容",
      "[修改|#1]",
      "改写后的完整内容",
      "[删除|#2]",
      "</update_notes>"
    ].join("\n");
    return { text: fullText, sentFloorIds };
  }
  function parseUpdateNotesOps(rawMessage) {
    const src = String(rawMessage || "");
    if (!/<update_notes(?=[\s>])/i.test(src)) {
      return { hasBlock: false, rawBlock: "", ops: [], skipped: 0 };
    }
    const masked = maskProtectedRegions(src);
    const re = /<update_notes(?![^>]*\bclass=["']?yd-)(?=[\s>])[^>]*>([\s\S]*?)<\/update_notes\b[^>]*>/gi;
    const headerRe = /^(?:[-*•·]\s*)?\[(新增|修改|删除)(?:\s*[|｜]\s*#?(\d+))?\]\s*(.*)$/;
    const rawBodies = [];
    const ops = [];
    let skipped = 0;
    let m;
    while ((m = re.exec(masked)) !== null) {
      let flushCurrent = function() {
        if (!current) return;
        const parsedKw = parseKeywordsHeader(current.lines.join("\n"));
        const body = normalizeNoteText(parsedKw.body);
        if (current.op === "add") {
          if (!body) {
            skipped += 1;
          } else {
            ops.push({
              op: "add",
              text: body,
              hasKeywords: parsedKw.hasHeader,
              keywords: parsedKw.keywords
            });
          }
        } else if (current.op === "modify") {
          if (!body && !parsedKw.hasHeader) {
            skipped += 1;
          } else {
            ops.push({
              op: "modify",
              floorId: current.floorId,
              text: body,
              hasKeywords: parsedKw.hasHeader,
              keywords: parsedKw.keywords
            });
          }
        }
        current = null;
      };
      const closeBracket = m[0].indexOf(">");
      const lastOpen = m[0].lastIndexOf("<");
      if (closeBracket === -1 || lastOpen <= closeBracket) continue;
      const inner = src.slice(m.index + closeBracket + 1, m.index + lastOpen);
      rawBodies.push(inner.trim());
      let current = null;
      inner.split(/\r?\n/).forEach(function(rawLine) {
        const trimmed = String(rawLine || "").trim();
        const hm = trimmed.match(headerRe);
        if (hm) {
          flushCurrent();
          const action = hm[1];
          const rawNum = hm[2];
          const rest = hm[3] || "";
          if (action === "新增" && !rawNum) {
            current = { op: "add", lines: rest ? [rest] : [] };
            return;
          }
          if (action === "修改" && rawNum) {
            current = { op: "modify", floorId: Math.floor(Number(rawNum)), lines: rest ? [rest] : [] };
            return;
          }
          if (action === "删除" && rawNum) {
            ops.push({ op: "delete", floorId: Math.floor(Number(rawNum)) });
            return;
          }
          skipped += 1;
          return;
        }
        if (current) {
          current.lines.push(rawLine);
        } else if (trimmed) {
          skipped += 1;
        }
      });
      flushCurrent();
    }
    if (!rawBodies.length) {
      return { hasBlock: false, rawBlock: "", ops: [], skipped: 0 };
    }
    return { hasBlock: true, rawBlock: rawBodies.join("\n"), ops, skipped };
  }
  function pushNotesHistoryEntry(store, beforeFloors, ops, source, nowMs) {
    if (!Array.isArray(ops) || !ops.length) return;
    const seq = store.nextSeq;
    store.nextSeq = seq + 1;
    store.history.push({
      seq,
      at: typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now(),
      source: source === "manual" || source === "restore" ? source : "ai",
      beforeFloors: cloneNoteFloors(beforeFloors),
      ops
    });
    if (store.history.length > MAX_NOTES_HISTORY) {
      store.history = store.history.slice(store.history.length - MAX_NOTES_HISTORY);
    }
  }
  function findNoteFloor(store, floorId) {
    const target = Math.floor(Number(floorId) || 0);
    if (!target) return null;
    for (let i = 0; i < store.floors.length; i++) {
      if (store.floors[i].id === target) return store.floors[i];
    }
    return null;
  }
  function applyUpdateNotesToStore(rawStore, sentFloorIds, ops, opts) {
    const store = normalizeNotesStore(rawStore);
    const options = opts && typeof opts === "object" ? opts : {};
    const nowMs = typeof options.now === "number" && isFinite(options.now) ? options.now : Date.now();
    const source = options.source || "ai";
    const allowedIds = {};
    (Array.isArray(sentFloorIds) ? sentFloorIds : []).forEach(function(id) {
      const n = Math.floor(Number(id) || 0);
      if (n >= 1) allowedIds[n] = true;
    });
    const beforeFloors = cloneNoteFloors(store.floors);
    const safeOps = Array.isArray(ops) ? ops : [];
    const appliedOps = [];
    let blockedCount = 0;
    function areKeywordsEqual(a, b) {
      const la = normalizeKeywordsList(a);
      const lb = normalizeKeywordsList(b);
      if (la.length !== lb.length) return false;
      for (let i = 0; i < la.length; i++) {
        if (la[i] !== lb[i]) return false;
      }
      return true;
    }
    safeOps.forEach(function(op) {
      if (!op || op.op !== "modify") return;
      const fid = Math.floor(Number(op.floorId) || 0);
      if (!allowedIds[fid]) return;
      const floor = findNoteFloor(store, fid);
      if (!floor || floor.archived) return;
      const rawNextText = normalizeNoteText(op.text);
      const nextText = rawNextText || floor.text;
      const nextKeywords = op.hasKeywords ? normalizeKeywordsList(op.keywords) : normalizeKeywordsList(floor.keywords);
      const textChanged = nextText !== floor.text;
      const kwChanged = !areKeywordsEqual(floor.keywords, nextKeywords);
      if (!textChanged && !kwChanged) return;
      if (floor.locked) {
        blockedCount += 1;
        appliedOps.push({ op: "blocked", floorId: fid, attemptedOp: "modify", text: floor.text, after: nextText });
        return;
      }
      const prevText = floor.text;
      const prevKeywords = normalizeKeywordsList(floor.keywords);
      floor.text = nextText;
      floor.keywords = nextKeywords;
      const rec = { op: "modify", floorId: fid, before: prevText, after: nextText };
      if (kwChanged) {
        rec.beforeKeywords = prevKeywords;
        rec.afterKeywords = nextKeywords;
      }
      appliedOps.push(rec);
    });
    const deletedSet = {};
    safeOps.forEach(function(op) {
      if (!op || op.op !== "delete") return;
      const fid = Math.floor(Number(op.floorId) || 0);
      if (!allowedIds[fid] || deletedSet[fid]) return;
      const floor = findNoteFloor(store, fid);
      if (!floor || floor.archived) return;
      deletedSet[fid] = true;
      if (floor.locked) {
        blockedCount += 1;
        appliedOps.push({ op: "blocked", floorId: fid, attemptedOp: "delete", text: floor.text });
        return;
      }
      floor.archived = true;
      floor.archivedAt = nowMs;
      floor.archivedBy = "ai";
      appliedOps.push({ op: "delete", floorId: fid, before: floor.text });
    });
    safeOps.forEach(function(op) {
      if (!op || op.op !== "add") return;
      const nextText = normalizeNoteText(op.text);
      if (!nextText) return;
      const nextKeywords = normalizeKeywordsList(op.keywords);
      const newId = store.nextFloorId++;
      store.floors.push({
        id: newId,
        text: nextText,
        keywords: nextKeywords,
        locked: false,
        archived: false,
        archivedAt: 0,
        archivedBy: ""
      });
      const rec = { op: "add", floorId: newId, after: nextText };
      if (nextKeywords.length) rec.afterKeywords = nextKeywords;
      appliedOps.push(rec);
    });
    const changed = appliedOps.some(function(a) {
      return a.op !== "blocked";
    });
    if (appliedOps.length > 0) {
      pushNotesHistoryEntry(store, beforeFloors, appliedOps, source, nowMs);
    }
    return { store, changed, ops: appliedOps, blockedCount };
  }
  function addManualNoteFloor(rawStore, rawText, locked, nowMs, rawKeywords) {
    const store = normalizeNotesStore(rawStore);
    const text = normalizeNoteText(rawText);
    if (!text) return { store, ok: false, error: "请输入笔记内容" };
    const keywords = normalizeKeywordsList(rawKeywords);
    const beforeFloors = cloneNoteFloors(store.floors);
    const newId = store.nextFloorId++;
    store.floors.push({
      id: newId,
      text,
      keywords,
      locked: Boolean(locked),
      archived: false,
      archivedAt: 0,
      archivedBy: ""
    });
    const rec = { op: "add", floorId: newId, after: text };
    if (keywords.length) rec.afterKeywords = keywords;
    pushNotesHistoryEntry(store, beforeFloors, [rec], "manual", nowMs);
    return { store, ok: true, id: newId };
  }
  function updateManualNoteFloor(rawStore, floorId, rawText, nextLocked, nowMs, rawKeywords) {
    const store = normalizeNotesStore(rawStore);
    const floor = findNoteFloor(store, floorId);
    if (!floor) return { store, ok: false, error: "未找到该笔记条目" };
    const text = normalizeNoteText(rawText);
    if (!text) return { store, ok: false, error: "笔记内容不能为空" };
    const lockedVal = typeof nextLocked === "boolean" ? nextLocked : floor.locked;
    const prevKeywords = normalizeKeywordsList(floor.keywords);
    const nextKeywords = rawKeywords !== void 0 ? normalizeKeywordsList(rawKeywords) : prevKeywords;
    const kwChanged = JSON.stringify(prevKeywords) !== JSON.stringify(nextKeywords);
    if (text === floor.text && lockedVal === floor.locked && !kwChanged) {
      return { store, ok: true, unchanged: true };
    }
    const textChanged = text !== floor.text;
    const beforeFloors = cloneNoteFloors(store.floors);
    const prevText = floor.text;
    floor.text = text;
    floor.keywords = nextKeywords;
    floor.locked = lockedVal;
    if (textChanged || kwChanged) {
      const rec = { op: "modify", floorId: floor.id, before: prevText, after: text };
      if (kwChanged) {
        rec.beforeKeywords = prevKeywords;
        rec.afterKeywords = nextKeywords;
      }
      pushNotesHistoryEntry(store, beforeFloors, [rec], "manual", nowMs);
    }
    return { store, ok: true };
  }
  function toggleManualNoteLocked(rawStore, floorId) {
    const store = normalizeNotesStore(rawStore);
    const floor = findNoteFloor(store, floorId);
    if (!floor || floor.archived) return { store, ok: false };
    floor.locked = !floor.locked;
    return { store, ok: true, locked: floor.locked };
  }
  function setManualNotesLockedBatch(rawStore, floorIds, lockedFlag) {
    const store = normalizeNotesStore(rawStore);
    const targetSet = {};
    (Array.isArray(floorIds) ? floorIds : []).forEach(function(id) {
      const n = Math.floor(Number(id) || 0);
      if (n >= 1) targetSet[n] = true;
    });
    const nextLocked = Boolean(lockedFlag);
    let count = 0;
    store.floors.forEach(function(f) {
      if (!targetSet[f.id] || f.archived) return;
      if (f.locked !== nextLocked) {
        f.locked = nextLocked;
        count += 1;
      }
    });
    return { store, ok: count > 0, count };
  }
  function archiveManualNoteFloor(rawStore, floorId, nowMs) {
    return archiveManualNotesBatch(rawStore, [floorId], nowMs);
  }
  function archiveManualNotesBatch(rawStore, floorIds, nowMs) {
    const store = normalizeNotesStore(rawStore);
    const targetSet = {};
    (Array.isArray(floorIds) ? floorIds : []).forEach(function(id) {
      const n = Math.floor(Number(id) || 0);
      if (n >= 1) targetSet[n] = true;
    });
    const ts = typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now();
    const beforeFloors = cloneNoteFloors(store.floors);
    const ops = [];
    store.floors.forEach(function(f) {
      if (!targetSet[f.id] || f.archived) return;
      f.archived = true;
      f.archivedAt = ts;
      f.archivedBy = "manual";
      ops.push({ op: "archive", floorId: f.id, before: f.text });
    });
    if (!ops.length) return { store, ok: false, error: "未选中可归档楼层", count: 0 };
    pushNotesHistoryEntry(store, beforeFloors, ops, "manual", ts);
    return { store, ok: true, count: ops.length };
  }
  function restoreArchivedNoteFloor(rawStore, floorId, nowMs) {
    return restoreArchivedNotesBatch(rawStore, [floorId], nowMs);
  }
  function restoreArchivedNotesBatch(rawStore, floorIds, nowMs) {
    const store = normalizeNotesStore(rawStore);
    const targetSet = {};
    (Array.isArray(floorIds) ? floorIds : []).forEach(function(id) {
      const n = Math.floor(Number(id) || 0);
      if (n >= 1) targetSet[n] = true;
    });
    const ts = typeof nowMs === "number" && isFinite(nowMs) ? nowMs : Date.now();
    const beforeFloors = cloneNoteFloors(store.floors);
    const ops = [];
    store.floors.forEach(function(f) {
      if (!targetSet[f.id] || !f.archived) return;
      f.archived = false;
      f.archivedAt = 0;
      f.archivedBy = "";
      f.locked = false;
      ops.push({ op: "restore", floorId: f.id, after: f.text });
    });
    if (!ops.length) return { store, ok: false, error: "未选中可恢复楼层", count: 0 };
    pushNotesHistoryEntry(store, beforeFloors, ops, "restore", ts);
    return { store, ok: true, count: ops.length };
  }
  function deleteNoteFloor(rawStore, floorId, nowMs) {
    return deleteNoteFloorsBatch(rawStore, [floorId], nowMs);
  }
  function deleteNoteFloorsBatch(rawStore, floorIds, nowMs) {
    const store = normalizeNotesStore(rawStore);
    const targetSet = {};
    (Array.isArray(floorIds) ? floorIds : []).forEach(function(id) {
      const n = Math.floor(Number(id) || 0);
      if (n >= 1) targetSet[n] = true;
    });
    const beforeFloors = cloneNoteFloors(store.floors);
    const ops = [];
    let removed = 0;
    store.floors = store.floors.filter(function(f) {
      if (!targetSet[f.id]) return true;
      removed += 1;
      if (!f.archived) {
        ops.push({ op: "delete", floorId: f.id, before: f.text });
      }
      return false;
    });
    if (!removed) return { store, ok: false, error: "未找到目标楼层", count: 0 };
    if (ops.length > 0) {
      pushNotesHistoryEntry(store, beforeFloors, ops, "manual", nowMs);
    }
    return { store, ok: true, count: removed };
  }
  function restoreNotesToBeforeHistory(rawStore, targetSeq, nowMs) {
    const store = normalizeNotesStore(rawStore);
    const hit = store.history.find(function(h) {
      return h.seq === targetSeq;
    });
    if (!hit) return { store, ok: false, error: "未找到对应的变更记录" };
    const beforeFloors = cloneNoteFloors(store.floors);
    let maxId = store.nextFloorId;
    const restored = cloneNoteFloors(hit.beforeFloors);
    restored.forEach(function(f) {
      if (f.id >= maxId) maxId = f.id + 1;
    });
    store.floors = restored;
    store.nextFloorId = maxId;
    pushNotesHistoryEntry(
      store,
      beforeFloors,
      [{ op: "restore", targetSeq, after: "恢复至变更 #" + targetSeq + " 之前的状态" }],
      "restore",
      nowMs
    );
    return { store, ok: true };
  }

  // raw_data_cache/ui/panel/core/memory/volumes.js
  function isVolumesModuleToggleOn(prompts) {
    const list = Array.isArray(prompts) ? prompts : [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p && getPromptId(p) === VOLUMES_MODULE_ID) {
        return Boolean(p.enabled);
      }
    }
    return true;
  }
  function isVolumesModuleEnabled(prompts) {
    if (!isVolumesModuleToggleOn(prompts)) return false;
    const activeTask = resolveActiveCoreTask(Array.isArray(prompts) ? prompts : []);
    return !activeTask || activeTask.id !== "yd_task_idle";
  }
  function isSummaryModuleToggleOn(prompts) {
    const list = Array.isArray(prompts) ? prompts : [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p && getPromptId(p) === SUMMARY_MODULE_ID) {
        return Boolean(p.enabled);
      }
    }
    return false;
  }
  function parseNonNegFloorInt(rawVal, label) {
    const n = Number(rawVal);
    if (!isFinite(n) || n < 0 || Math.floor(n) !== n) {
      throw new Error((label || "楼层号") + "必须是非负整数");
    }
    return n;
  }
  function normalizeVolumeBatchSize(rawVal) {
    if (rawVal === null || rawVal === void 0 || String(rawVal).trim() === "") {
      return DEFAULT_VOLUME_BATCH_SIZE;
    }
    const n = Number(rawVal);
    if (!isFinite(n)) return DEFAULT_VOLUME_BATCH_SIZE;
    return Math.max(MIN_VOLUME_BATCH_SIZE, Math.min(MAX_VOLUME_BATCH_SIZE, Math.floor(n)));
  }
  function getMsgFloorId(msg, fallbackIdx) {
    return msg && typeof msg.message_id === "number" && isFinite(msg.message_id) ? Math.floor(msg.message_id) : fallbackIdx;
  }
  function getMsgRawText(msg) {
    if (!msg || typeof msg !== "object") return "";
    if (msg.message !== void 0) return String(msg.message || "");
    if (msg.mes !== void 0) return String(msg.mes || "");
    return "";
  }
  function isMessageHiddenFlag(msg) {
    return Boolean(msg && (msg.is_hidden || msg.is_system));
  }
  function readMessageMetaField(msg, key) {
    if (!msg || typeof msg !== "object" || !key) return void 0;
    const check = function(obj) {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return void 0;
      if (obj[key] !== void 0) return obj[key];
      if (obj.extra && typeof obj.extra === "object" && !Array.isArray(obj.extra) && obj.extra[key] !== void 0) {
        return obj.extra[key];
      }
      return void 0;
    };
    const direct = check(msg.extra);
    if (direct !== void 0) return direct;
    const infos = Array.isArray(msg.swipes_info) ? msg.swipes_info : Array.isArray(msg.swipe_info) ? msg.swipe_info : null;
    if (infos && infos.length > 0) {
      const sid = typeof msg.swipe_id === "number" && isFinite(msg.swipe_id) ? Math.max(0, Math.min(infos.length - 1, Math.floor(msg.swipe_id))) : 0;
      const fromSwipe = check(infos[sid]);
      if (fromSwipe !== void 0) return fromSwipe;
    }
    return void 0;
  }
  function getVolumeMeta(msg) {
    const meta = readMessageMetaField(msg, VOLUME_EXTRA_KEY);
    return meta && typeof meta === "object" && !Array.isArray(meta) && meta.isVolume === true ? meta : null;
  }
  function isVolumeMessage(msg) {
    return Boolean(getVolumeMeta(msg));
  }
  function getMessageVolumeCoverId(msg) {
    const val = readMessageMetaField(msg, VOLUME_COVER_EXTRA_KEY);
    return val ? String(val).trim() : "";
  }
  function extractRecapInnerText(rawText) {
    const src = String(rawText || "").trim();
    if (!src) return "";
    const recapBlocks = parseMessageMemoryBlocks(src).filter(function(b) {
      return b.kind === "recap";
    });
    if (recapBlocks.length > 0) {
      return recapBlocks.map(function(b) {
        return String(b.inner || "").trim();
      }).filter(Boolean).join("\n\n");
    }
    return src.replace(/^<recap>\s*/i, "").replace(/\s*<\/recap>$/i, "").trim();
  }
  function stripVolumeTitleHeader(innerText, title) {
    const cleanTitle = String(title || "").replace(/[\r\n]+/g, " ").trim();
    let body = String(innerText || "").trim();
    if (cleanTitle) {
      const prefix = "【" + cleanTitle + "】";
      if (body.indexOf(prefix) === 0) {
        body = body.slice(prefix.length).replace(/^\s+/, "");
      }
    }
    return body.trim();
  }
  function formatVolumeRecapMessage(title, bodyText, rawKeywords) {
    const cleanTitle = String(title || "").replace(/[\r\n]+/g, " ").trim();
    const unwrapped = extractRecapInnerText(bodyText);
    const afterTitle = stripVolumeTitleHeader(unwrapped, cleanTitle);
    const parsedKw = parseKeywordsHeader(afterTitle);
    const keywords = rawKeywords !== void 0 ? normalizeKeywordsList(rawKeywords) : parsedKw.keywords;
    const cleanBody = composeTextWithKeywords(keywords, parsedKw.body);
    const lines = [];
    lines.push("<recap>");
    if (cleanTitle) lines.push("【" + cleanTitle + "】");
    if (cleanBody) lines.push(cleanBody);
    lines.push("</recap>");
    return lines.join("\n");
  }
  function generateVolumeId(existingVolumes) {
    const used = {};
    let maxSeq = 0;
    (Array.isArray(existingVolumes) ? existingVolumes : []).forEach(function(v) {
      const id = String(v && v.id || "").trim();
      if (!id) return;
      used[id] = true;
      const m = id.match(/^vol_(\d+)$/);
      if (m) {
        const n = Number(m[1]);
        if (isFinite(n) && n > maxSeq) maxSeq = n;
      }
    });
    let seq = maxSeq + 1;
    while (used["vol_" + seq]) seq += 1;
    return "vol_" + seq;
  }
  function scanChatVolumes(messages) {
    const list = Array.isArray(messages) ? messages : [];
    const depthByIndex = new Array(list.length);
    let visDepth = 0;
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      if (!m || typeof m !== "object" || isMessageHiddenFlag(m)) {
        depthByIndex[i] = -1;
      } else {
        depthByIndex[i] = visDepth++;
      }
    }
    const volumes = [];
    const coveredMap = {};
    const unrolledFloors = [];
    const allRecapTexts = [];
    for (let i = 0; i < list.length; i++) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      const messageId = getMsgFloorId(msg, i);
      const hidden = isMessageHiddenFlag(msg);
      const rawMessage = getMsgRawText(msg);
      if (isVolumeMessage(msg)) {
        const meta = getVolumeMeta(msg);
        const volId = String(meta.id || "vol_msg_" + messageId).trim();
        const title = String(meta.title || "第 " + (volumes.length + 1) + " 卷").replace(/[\r\n]+/g, " ").trim();
        const inner = extractRecapInnerText(rawMessage);
        const afterTitle = stripVolumeTitleHeader(inner, title);
        const parsedKw = parseKeywordsHeader(afterTitle);
        const bodyText = parsedKw.body;
        volumes.push({
          id: volId,
          title,
          messageId,
          depth: depthByIndex[i],
          isHidden: hidden,
          rawMessage,
          keywords: parsedKw.keywords,
          text: bodyText,
          coveredMessageIds: [],
          coveredCount: 0,
          hiddenCoveredCount: 0
        });
        if (!hidden && bodyText) {
          allRecapTexts.push({ id: volId, title, keywords: parsedKw.keywords, text: bodyText, messageId });
        }
        continue;
      }
      const coverId = getMessageVolumeCoverId(msg);
      if (coverId) {
        if (!coveredMap[coverId]) coveredMap[coverId] = [];
        coveredMap[coverId].push({ messageId, isHidden: hidden });
      }
      if (!hidden && !coverId) {
        unrolledFloors.push({
          messageId,
          isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
          name: String(msg.name || "").trim(),
          rawMessage
        });
      }
    }
    volumes.forEach(function(v) {
      const cov = coveredMap[v.id] || [];
      v.coveredMessageIds = cov.map(function(c) {
        return c.messageId;
      });
      v.coveredCount = cov.length;
      v.hiddenCoveredCount = cov.filter(function(c) {
        return c.isHidden;
      }).length;
    });
    return {
      volumes,
      unrolledFloors,
      allRecapTexts,
      nextVolumeSeq: volumes.length + 1
    };
  }
  function computeAutoVolumeBatch(messages, keepRawFloors, batchSize) {
    const scan = scanChatVolumes(messages);
    const keepRaw = Math.max(0, Math.floor(Number(keepRawFloors) || 0));
    const batch = normalizeVolumeBatchSize(batchSize);
    const unrolledCount = scan.unrolledFloors.length;
    const eligibleCount = Math.max(0, unrolledCount - keepRaw);
    if (eligibleCount < batch) {
      return {
        shouldTrigger: false,
        unrolledCount,
        keepRawFloors: keepRaw,
        eligibleCount,
        batchSize: batch,
        targetFloors: [],
        startFloor: -1,
        endFloor: -1,
        title: "第 " + scan.nextVolumeSeq + " 卷",
        historyVolumes: []
      };
    }
    const targetFloors = scan.unrolledFloors.slice(0, batch);
    const startFloor = targetFloors[0].messageId;
    const endFloor = targetFloors[targetFloors.length - 1].messageId;
    const historyVolumes = scan.allRecapTexts.filter(function(r) {
      return r.messageId < startFloor;
    });
    return {
      shouldTrigger: true,
      unrolledCount,
      keepRawFloors: keepRaw,
      eligibleCount,
      batchSize: batch,
      targetFloors,
      startFloor,
      endFloor,
      title: "第 " + scan.nextVolumeSeq + " 卷",
      historyVolumes
    };
  }
  function suggestNextVolumeRangeFromMessages(messages, keepRawFloors, batchSize) {
    const scan = scanChatVolumes(messages);
    const keepRaw = Math.max(0, Math.floor(Number(keepRawFloors) || 0));
    const batch = normalizeVolumeBatchSize(batchSize);
    const eligibleCount = Math.max(0, scan.unrolledFloors.length - keepRaw);
    const title = "第 " + scan.nextVolumeSeq + " 卷";
    if (eligibleCount <= 0) {
      return {
        available: false,
        startFloor: -1,
        endFloor: -1,
        title,
        unrolledCount: scan.unrolledFloors.length,
        eligibleCount: 0,
        reason: "当前可总结楼层不足。"
      };
    }
    const takeCount = Math.min(eligibleCount, batch);
    const slice = scan.unrolledFloors.slice(0, takeCount);
    return {
      available: true,
      startFloor: slice[0].messageId,
      endFloor: slice[slice.length - 1].messageId,
      title,
      unrolledCount: scan.unrolledFloors.length,
      eligibleCount,
      reason: ""
    };
  }
  function buildVolumeRangeCandidates(messages, keepRawFloors, options) {
    const list = Array.isArray(messages) ? messages : [];
    const opts = options && typeof options === "object" ? options : {};
    const floorDisplayMode = opts.floorDisplayMode === "depth" ? "depth" : "floor";
    const keepRaw = Math.max(0, Math.floor(Number(keepRawFloors) || 0));
    const depthByIndex = new Array(list.length);
    let visDepth = 0;
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      if (!m || typeof m !== "object" || isMessageHiddenFlag(m)) {
        depthByIndex[i] = -1;
      } else {
        depthByIndex[i] = visDepth++;
      }
    }
    const rawEntries = [];
    for (let i = 0; i < list.length; i++) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      if (isVolumeMessage(msg) || isMessageHiddenFlag(msg) || getMessageVolumeCoverId(msg)) continue;
      const messageId = getMsgFloorId(msg, i);
      const depth = depthByIndex[i];
      const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
      const roleLabel = isUser ? "用户" : "AI";
      const senderName = String(msg.name || roleLabel).trim() || roleLabel;
      const rawContent = getMsgRawText(msg);
      const preview = extractFloorPreviewText(rawContent, 36);
      const searchBody = extractFloorPreviewText(rawContent, 200);
      rawEntries.push({
        origIdx: i,
        messageId,
        depth,
        isUser,
        roleLabel,
        senderName,
        rawContent,
        preview,
        searchBody,
        fingerprint: buildMessageFingerprint(msg, i)
      });
    }
    const totalUnrolled = rawEntries.length;
    const eligibleCount = Math.max(0, totalUnrolled - keepRaw);
    const candidates = rawEntries.map(function(item, idx) {
      const inKeepWindow = idx >= eligibleCount;
      const idTag = floorDisplayMode === "depth" ? item.depth === 0 ? "D0 最新" : "D" + item.depth : "#" + item.messageId + (item.depth === 0 ? " 最新" : "");
      const label = idTag + " (" + item.senderName + (inKeepWindow ? " · 保留层" : "") + ")";
      const searchText = [
        "#" + item.messageId,
        String(item.messageId),
        "d" + item.depth,
        item.isUser ? "用户" : "ai",
        item.senderName,
        inKeepWindow ? "保留层" : "",
        item.depth === 0 ? "最新" : "",
        item.searchBody
      ].filter(Boolean).join(" ").toLowerCase();
      return {
        messageId: item.messageId,
        depth: item.depth,
        isUser: item.isUser,
        roleLabel: item.roleLabel,
        senderName: item.senderName,
        label,
        badge: inKeepWindow ? "保留层" : "",
        badgeTone: inKeepWindow ? "warn" : "",
        inKeepWindow,
        preview: item.preview,
        fingerprint: item.fingerprint,
        searchText
      };
    });
    return {
      candidates,
      eligibleCount,
      keepRawFloors: keepRaw,
      totalUnrolled
    };
  }
  function summarizeVolumeRangeSelection(messages, candidates, startId, endId) {
    const list = Array.isArray(messages) ? messages : [];
    const pool = Array.isArray(candidates) ? candidates : [];
    if (typeof startId !== "number" || typeof endId !== "number" || startId < 0 || endId < 0) {
      return {
        valid: false,
        startId,
        endId,
        startEntry: null,
        endEntry: null,
        includedCount: 0,
        skippedCount: 0,
        keepWindowOverlapCount: 0,
        selectedTargets: [],
        targetFingerprints: []
      };
    }
    const sEntryRaw = pool.find(function(c) {
      return c.messageId === startId;
    }) || null;
    const eEntryRaw = pool.find(function(c) {
      return c.messageId === endId;
    }) || null;
    if (!sEntryRaw || !eEntryRaw) {
      return {
        valid: false,
        startId,
        endId,
        startEntry: sEntryRaw,
        endEntry: eEntryRaw,
        includedCount: 0,
        skippedCount: 0,
        keepWindowOverlapCount: 0,
        selectedTargets: [],
        targetFingerprints: []
      };
    }
    const lo = Math.min(startId, endId);
    const hi = Math.max(startId, endId);
    const selectedTargets = pool.filter(function(c) {
      return c.messageId >= lo && c.messageId <= hi;
    });
    const targetIdSet = {};
    let keepWindowOverlapCount = 0;
    selectedTargets.forEach(function(c) {
      targetIdSet[c.messageId] = true;
      if (c.inKeepWindow) keepWindowOverlapCount += 1;
    });
    let skippedCount = 0;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || typeof m !== "object") continue;
      const mid = getMsgFloorId(m, i);
      if (mid > lo && mid < hi && !targetIdSet[mid]) skippedCount += 1;
    }
    return {
      valid: selectedTargets.length > 0,
      startId: lo,
      endId: hi,
      startEntry: lo === startId ? sEntryRaw : eEntryRaw,
      endEntry: hi === endId ? eEntryRaw : sEntryRaw,
      includedCount: selectedTargets.length,
      skippedCount,
      keepWindowOverlapCount,
      selectedTargets,
      targetFingerprints: selectedTargets.map(function(c) {
        return c.fingerprint;
      })
    };
  }
  function resolveAnchoredVolumeTargets(liveMessages, targetFingerprints) {
    const list = Array.isArray(liveMessages) ? liveMessages : [];
    const fps = Array.isArray(targetFingerprints) ? targetFingerprints : [];
    if (!fps.length) {
      return { ok: false, error: "未指定目标总结楼层", targetIds: [] };
    }
    const resolvedIds = [];
    const seen = {};
    for (let i = 0; i < fps.length; i++) {
      const id = resolveAnchoredMessageId(list, fps[i]);
      if (id < 0) {
        return {
          ok: false,
          error: "所选楼层在生成期间已变动或被删除，为防止误藏已中止操作，请重新打开弹窗确认范围",
          targetIds: []
        };
      }
      const targetMsg = list.find(function(m, idx) {
        return getMsgFloorId(m, idx) === id;
      });
      if (!targetMsg || isVolumeMessage(targetMsg) || isMessageHiddenFlag(targetMsg)) {
        return {
          ok: false,
          error: "所选楼层在生成期间已变动或被删除，为防止误藏已中止操作，请重新打开弹窗确认范围",
          targetIds: []
        };
      }
      if (!seen[id]) {
        seen[id] = true;
        resolvedIds.push(id);
      }
    }
    resolvedIds.sort(function(a, b) {
      return a - b;
    });
    return { ok: true, targetIds: resolvedIds };
  }
  function buildSwipeExtraUpdatePayload(msg, patchExtraFn, isHiddenOpt) {
    const messageId = getMsgFloorId(msg, -1);
    if (messageId < 0) return null;
    const swipes = Array.isArray(msg.swipes) && msg.swipes.length > 0 ? msg.swipes : [getMsgRawText(msg)];
    const swipeId = typeof msg.swipe_id === "number" && isFinite(msg.swipe_id) ? Math.max(0, Math.min(swipes.length - 1, Math.floor(msg.swipe_id))) : 0;
    const srcInfos = Array.isArray(msg.swipes_info) ? msg.swipes_info : Array.isArray(msg.swipe_info) ? msg.swipe_info : [];
    const nextInfos = [];
    for (let i = 0; i < swipes.length; i++) {
      const baseInfo = srcInfos[i] && typeof srcInfos[i] === "object" && !Array.isArray(srcInfos[i]) ? Object.assign({}, srcInfos[i]) : i === swipeId && msg.extra && typeof msg.extra === "object" && !Array.isArray(msg.extra) ? Object.assign({}, msg.extra) : {};
      nextInfos.push(baseInfo);
    }
    const targetInfo = nextInfos[swipeId] ? Object.assign({}, nextInfos[swipeId]) : {};
    patchExtraFn(targetInfo);
    if (targetInfo.extra && typeof targetInfo.extra === "object" && !Array.isArray(targetInfo.extra)) {
      const nestedExtra = Object.assign({}, targetInfo.extra);
      patchExtraFn(nestedExtra);
      targetInfo.extra = nestedExtra;
    }
    nextInfos[swipeId] = targetInfo;
    const payload = {
      message_id: messageId,
      swipes_info: nextInfos
    };
    if (typeof isHiddenOpt === "boolean") {
      payload.is_hidden = isHiddenOpt;
    }
    return payload;
  }
  function extractVolumeSourceMessages(messages, startFloor, endFloor, opts) {
    const list = Array.isArray(messages) ? messages : [];
    const options = opts && typeof opts === "object" ? opts : {};
    const includeHidden = options.includeHidden === true;
    const start = parseNonNegFloorInt(startFloor, "起始楼层");
    const end = parseNonNegFloorInt(endFloor, "截止楼层");
    if (end < start) {
      throw new Error("截止楼层不能小于起始楼层");
    }
    const stripTags = "draft|think(?:ing)?|thought|reasoning|scratchpad|antThinking|scene|notes|update_notes|summary|recap|options";
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      if (isVolumeMessage(msg)) continue;
      if (!includeHidden && isMessageHiddenFlag(msg)) continue;
      const messageId = getMsgFloorId(msg, i);
      if (messageId < start || messageId > end) continue;
      const rawContent = getMsgRawText(msg);
      const cleaned = stripMaskedTagBlocks(rawContent, stripTags).replace(/<\/?ToBeContinue(?:\s*\/)?>/gi, " ").replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      if (!cleaned) continue;
      const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
      const senderName = String(msg.name || (isUser ? "用户" : "故事叙述")).trim() || (isUser ? "用户" : "故事叙述");
      out.push({
        messageId,
        isUser,
        roleLabel: senderName,
        text: cleaned
      });
    }
    return out;
  }
  var VOLUME_API_SOURCES = [
    "openai",
    "claude",
    "makersuite",
    "vertexai",
    "openrouter",
    "deepseek",
    "custom"
  ];
  var DEFAULT_VOLUME_API_CONFIG = {
    mode: "current",
    profileId: "",
    profileName: "",
    legacyProxyName: "",
    apiurl: "",
    key: "",
    model: "",
    source: "openai",
    temperature: "",
    maxTokens: ""
  };
  var DEFAULT_VOLUME_CONTEXT_CONFIG = {
    charInfo: true,
    persona: true,
    worldInfo: true,
    examples: false,
    authorNote: false,
    historyVolumes: true
  };
  function normalizeVolumeSummaryPrompt(raw) {
    if (typeof raw !== "string") return "";
    return raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/^\n+|\n+$/g, "");
  }
  function resolveEffectiveVolumeSummaryPrompt(customPrompt) {
    const norm = normalizeVolumeSummaryPrompt(customPrompt);
    return norm.trim() ? norm : DEFAULT_VOLUME_SUMMARY_PROMPT;
  }
  function normalizeOptionalParamStr(rawVal, minVal, maxVal, isInt) {
    if (rawVal === null || rawVal === void 0) return "";
    const s = String(rawVal).trim();
    if (!s) return "";
    const n = Number(s);
    if (!isFinite(n)) return "";
    const clamped = Math.max(minVal, Math.min(maxVal, isInt ? Math.floor(n) : n));
    return String(clamped);
  }
  function normalizeVolumeApiConfig(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const isLegacyProxy = src.mode === "proxy";
    const mode = src.mode === "profile" || isLegacyProxy ? "profile" : src.mode === "custom" ? "custom" : "current";
    const profileId = isLegacyProxy ? "" : typeof src.profileId === "string" ? src.profileId.trim() : "";
    const profileName = isLegacyProxy ? "" : typeof src.profileName === "string" ? src.profileName.trim() : "";
    const rawLegacyProxy = isLegacyProxy ? src.proxyPreset || src.legacyProxyName || "" : src.legacyProxyName || "";
    const legacyProxyName = mode === "profile" && !profileId ? String(rawLegacyProxy || "").trim() : "";
    const rawSource = typeof src.source === "string" ? src.source.trim().toLowerCase() : "openai";
    const source = VOLUME_API_SOURCES.indexOf(rawSource) !== -1 ? rawSource : "openai";
    return {
      mode,
      profileId,
      profileName,
      legacyProxyName,
      apiurl: typeof src.apiurl === "string" ? src.apiurl.trim() : "",
      key: typeof src.key === "string" ? src.key.trim() : "",
      model: typeof src.model === "string" ? src.model.trim() : "",
      source,
      temperature: normalizeOptionalParamStr(src.temperature, 0, 2, false),
      maxTokens: normalizeOptionalParamStr(src.maxTokens, 1, 1e6, true)
    };
  }
  function normalizeVolumeContextConfig(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return {
      charInfo: typeof src.charInfo === "boolean" ? src.charInfo : DEFAULT_VOLUME_CONTEXT_CONFIG.charInfo,
      persona: typeof src.persona === "boolean" ? src.persona : DEFAULT_VOLUME_CONTEXT_CONFIG.persona,
      worldInfo: typeof src.worldInfo === "boolean" ? src.worldInfo : DEFAULT_VOLUME_CONTEXT_CONFIG.worldInfo,
      examples: typeof src.examples === "boolean" ? src.examples : DEFAULT_VOLUME_CONTEXT_CONFIG.examples,
      authorNote: typeof src.authorNote === "boolean" ? src.authorNote : DEFAULT_VOLUME_CONTEXT_CONFIG.authorNote,
      historyVolumes: typeof src.historyVolumes === "boolean" ? src.historyVolumes : DEFAULT_VOLUME_CONTEXT_CONFIG.historyVolumes
    };
  }
  function buildVolumeCustomApiConfig(apiCfg) {
    const cfg = normalizeVolumeApiConfig(apiCfg);
    if (cfg.mode === "profile") {
      return void 0;
    }
    const out = {};
    if (cfg.mode === "custom") {
      if (!cfg.apiurl) {
        throw new Error("请先在「记忆 → 设置」填写自定义 API URL");
      }
      out.apiurl = cfg.apiurl;
      if (cfg.key) out.key = cfg.key;
      out.source = cfg.source || "openai";
    }
    if (cfg.model) out.model = cfg.model;
    if (cfg.temperature !== "") {
      const t = Number(cfg.temperature);
      if (isFinite(t) && t >= 0 && t <= 2) out.temperature = t;
    }
    if (cfg.maxTokens !== "") {
      const mt = Math.floor(Number(cfg.maxTokens));
      if (isFinite(mt) && mt >= 1) out.max_tokens = mt;
    }
    return Object.keys(out).length > 0 ? out : void 0;
  }
  function buildVolumeProfileRequest(apiCfg, reqPayload) {
    const cfg = normalizeVolumeApiConfig(apiCfg);
    if (!cfg.profileId) {
      throw new Error("请先在「记忆 → 设置」选择酒馆 API 预设");
    }
    const payload = reqPayload && typeof reqPayload === "object" ? reqPayload : {};
    const messages = [];
    if (Array.isArray(payload.ordered_prompts)) {
      payload.ordered_prompts.forEach(function(item) {
        if (!item || typeof item !== "object") return;
        const content = String(item.content || "");
        if (!content.trim()) return;
        messages.push({ role: String(item.role || "system"), content });
      });
    }
    if (typeof payload.user_input === "string" && payload.user_input.trim()) {
      messages.push({ role: "user", content: payload.user_input.trim() });
    }
    if (!messages.length) {
      throw new Error("所选范围内没有可用于总结的对话正文");
    }
    const overridePayload = {};
    if (cfg.model) overridePayload.model = cfg.model;
    if (cfg.temperature !== "") {
      const t = Number(cfg.temperature);
      if (isFinite(t) && t >= 0 && t <= 2) overridePayload.temperature = t;
    }
    if (cfg.maxTokens !== "") {
      const mt = Math.floor(Number(cfg.maxTokens));
      if (isFinite(mt) && mt >= 1) overridePayload.max_tokens = mt;
    }
    return {
      profileId: cfg.profileId,
      messages,
      maxTokens: overridePayload.max_tokens,
      overridePayload
    };
  }
  function formatVolumeApiSummary(apiCfg) {
    const cfg = normalizeVolumeApiConfig(apiCfg);
    if (cfg.mode === "profile") {
      if (!cfg.profileId) return "酒馆API预设（未选择）";
      return "API预设：" + (cfg.profileName || cfg.profileId) + (cfg.model ? " · " + cfg.model : "");
    }
    if (cfg.mode === "custom") {
      if (!cfg.apiurl) return "自定义 API（未配置）";
      return "自定义" + (cfg.model ? " · " + cfg.model : "");
    }
    return cfg.model ? "跟随酒馆主API · " + cfg.model : "跟随酒馆主API";
  }
  function joinContextLines(raw) {
    if (typeof raw === "string") return raw.trim();
    if (!Array.isArray(raw)) return "";
    return raw.map(function(it) {
      return String(it || "").trim();
    }).filter(Boolean).join("\n\n");
  }
  function buildVolumeSummaryPrompt(sourceMessages, options) {
    const list = Array.isArray(sourceMessages) ? sourceMessages.filter(function(m) {
      return m && typeof m === "object" && String(m.text || "").trim().length > 0;
    }) : [];
    if (!list.length) {
      throw new Error("所选范围内没有可用于总结的对话正文");
    }
    const opts = options && typeof options === "object" ? options : {};
    const ctxCfg = opts.contextConfig ? normalizeVolumeContextConfig(opts.contextConfig) : {
      charInfo: false,
      persona: false,
      worldInfo: false,
      examples: false,
      authorNote: false,
      historyVolumes: true
    };
    const hc = opts.hostContext && typeof opts.hostContext === "object" ? opts.hostContext : {};
    const historyList = [];
    if (ctxCfg.historyVolumes && Array.isArray(opts.historyVolumes)) {
      opts.historyVolumes.forEach(function(hv) {
        if (!hv || typeof hv !== "object") return;
        const t = String(hv.text || "").trim();
        if (!t) return;
        historyList.push({
          title: String(hv.title || "").replace(/[\r\n]+/g, " ").trim(),
          keywords: normalizeKeywordsList(hv.keywords),
          text: t
        });
      });
    }
    const instruction = resolveEffectiveVolumeSummaryPrompt(opts.summaryPrompt);
    const histBlockText = historyList.length > 0 ? "【历史前情纲要（仅用于对齐称谓、背景与因果承接，勿重写旧卷情节）】\n" + historyList.map(function(hv, idx) {
      const head = hv.title ? "【" + hv.title + "】" : "【历史前情 " + (idx + 1) + "】";
      const kwLine = formatKeywordsHeader(hv.keywords);
      return head + "\n" + (kwLine ? kwLine + "\n" : "") + hv.text;
    }).join("\n\n") : "";
    const settingBlocks = [];
    if (ctxCfg.worldInfo) {
      const wiBefore = joinContextLines(hc.worldInfoBefore);
      if (wiBefore) settingBlocks.push(wiBefore);
    }
    if (ctxCfg.charInfo) {
      const cDesc = joinContextLines(hc.charDescription);
      const cPers = joinContextLines(hc.charPersonality);
      const cScen = joinContextLines(hc.scenario);
      if (cDesc) settingBlocks.push("【角色描述】\n" + cDesc);
      if (cPers) settingBlocks.push("【角色性格】\n" + cPers);
      if (cScen) settingBlocks.push("【场景设定】\n" + cScen);
    }
    if (ctxCfg.persona) {
      const persona = joinContextLines(hc.persona);
      if (persona) settingBlocks.push("【用户设定】\n" + persona);
    }
    if (ctxCfg.worldInfo) {
      const wiAfter = joinContextLines(hc.worldInfoAfter);
      const wiDepth = joinContextLines(hc.worldInfoDepth);
      const wiAnBefore = joinContextLines(hc.worldInfoAnBefore);
      const wiAnAfter = joinContextLines(hc.worldInfoAnAfter);
      if (wiAfter) settingBlocks.push(wiAfter);
      if (wiDepth) settingBlocks.push(wiDepth);
      if (wiAnBefore) settingBlocks.push(wiAnBefore);
      if (wiAnAfter) settingBlocks.push(wiAnAfter);
    }
    if (ctxCfg.examples) {
      const examples = joinContextLines(hc.examples);
      if (examples) settingBlocks.push("【对话示例】\n" + examples);
    }
    if (ctxCfg.authorNote) {
      const anText = joinContextLines(hc.authorNote);
      if (anText) settingBlocks.push("【作者注释】\n" + anText);
    }
    const transcript = list.map(function(m) {
      return "[" + (m.roleLabel || (m.isUser ? "用户" : "故事叙述")) + "]\n" + m.text;
    }).join("\n\n");
    const orderedPrompts = [{ role: "system", content: instruction }];
    if (settingBlocks.length > 0) {
      orderedPrompts.push({
        role: "system",
        content: "<story_setting>\n" + settingBlocks.join("\n\n") + "\n</story_setting>"
      });
    }
    if (histBlockText) {
      orderedPrompts.push({ role: "system", content: histBlockText });
    }
    orderedPrompts.push({
      role: "user",
      content: "【本卷待整理原文】\n" + transcript
    });
    const payload = {
      ordered_prompts: orderedPrompts,
      overrides: {
        world_info_before: "",
        world_info_after: "",
        persona_description: "",
        char_description: "",
        char_personality: "",
        scenario: "",
        dialogue_examples: "",
        chat_history: { with_depth_entries: false, author_note: "", prompts: [] }
      },
      user_input: "请根据上方本卷待整理原文，按整理要点与输出格式直接输出连贯清晰的分卷前情概要。",
      should_stream: false
    };
    const customApi = opts.apiConfig !== void 0 ? buildVolumeCustomApiConfig(opts.apiConfig) : void 0;
    if (customApi) {
      payload.custom_api = customApi;
    }
    return payload;
  }
  function formatVolumePromptPreview(reqPayload) {
    const payload = reqPayload && typeof reqPayload === "object" ? reqPayload : {};
    const messages = [];
    if (Array.isArray(payload.ordered_prompts)) {
      payload.ordered_prompts.forEach(function(item) {
        if (!item || typeof item !== "object") return;
        const role = String(item.role || "system");
        const content = String(item.content || "");
        if (!content.trim()) return;
        messages.push({ role, content });
      });
    }
    if (typeof payload.user_input === "string" && payload.user_input.trim()) {
      messages.push({ role: "user", content: payload.user_input.trim() });
    }
    const text = messages.map(function(m, idx) {
      return "[#" + (idx + 1) + " · " + m.role + "]\n" + m.content;
    }).join("\n\n");
    return {
      text,
      messageCount: messages.length,
      charCount: text.length
    };
  }

  // raw_data_cache/ui/panel/app/scene_enhancers.js
  var SCENE_TEXT_SELECTOR = '.yd-scene-card .yd-scene-text:not([data-yd-scene-enhanced="1"]), .custom-yd-scene-card .custom-yd-scene-text:not([data-yd-scene-enhanced="1"])';
  var NOTES_BODY_SELECTOR = '.yd-notes-box .yd-notes-body:not([data-yd-note-op-enhanced="1"]), .custom-yd-notes-box .custom-yd-notes-body:not([data-yd-note-op-enhanced="1"])';
  var MEMORY_BODY_SELECTOR = '.yd-summary-box .yd-summary-body:not([data-yd-mem-kw-enhanced="1"]), .custom-yd-summary-box .custom-yd-summary-body:not([data-yd-mem-kw-enhanced="1"]), .yd-recap-box .yd-recap-body:not([data-yd-mem-kw-enhanced="1"]), .custom-yd-recap-box .custom-yd-recap-body:not([data-yd-mem-kw-enhanced="1"])';
  var FOLD_CARD_SPECS = [
    { type: "think", label: "思考过程", selector: ".yd-think-box, .custom-yd-think-box" },
    { type: "notes", label: "笔记更新", selector: ".yd-notes-box, .custom-yd-notes-box" },
    { type: "summary", label: "摘要", selector: ".yd-summary-box, .custom-yd-summary-box" },
    { type: "recap", label: "总结", selector: ".yd-recap-box, .custom-yd-recap-box" },
    { type: "options", label: "剧情选项", selector: ".yd-opt-box, .custom-yd-opt-box" }
  ];
  var FOLD_CARD_SELECTOR_ALL = FOLD_CARD_SPECS.map(function(s) {
    return s.selector;
  }).join(", ");
  var OPT_CARD_SELECTOR = '.yd-opt-box:not([data-yd-opt-enhanced="1"]), .custom-yd-opt-box:not([data-yd-opt-enhanced="1"])';
  var OPT_CARD_SELECTOR_ALL = ".yd-opt-box, .custom-yd-opt-box";
  var OPTION_PREFIX_RE = /^(?:([A-Za-z0-9]+)\s*[.、:：)\]]|[-*•·])\s*(.+)$/;
  var OPTION_TITLE_RE = /^(?:\[([^\]\n]+)\]|【([^】\n]+)】)\s*[：:.\-—]*\s*(.*)$/;
  var OPTION_COLON_TITLE_RE = /^([^：:\n，。！？“"‘']{1,16})(?:：\s*|:(?!\d|\/\/)\s*)(.+)$/;
  var NOTE_OP_HEADER_RE = /^(?:[-*•·]\s*)?\[(新增|修改|删除)(?:\s*[|｜]\s*(#?\d+))?\]\s*(.*)$/;
  var BLOCK_TAGS = { P: 1, DIV: 1, LI: 1, BLOCKQUOTE: 1, PRE: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1 };
  var LIST_CONTAINER_TAGS = { UL: 1, OL: 1 };
  var lastOptionSendAt = 0;
  function resolveEnhanceScope(hd, rootEl) {
    if (rootEl) return rootEl;
    return hd ? hd.getElementById("chat") : null;
  }
  function enhanceSceneCards(hd, rootEl) {
    const scope = resolveEnhanceScope(hd, rootEl);
    if (!scope) return;
    const nodes = scope.querySelectorAll(SCENE_TEXT_SELECTOR);
    if (!nodes.length) return;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.getAttribute("data-yd-scene-enhanced") === "1") continue;
      el.setAttribute("data-yd-scene-enhanced", "1");
      const raw = String(el.textContent || "").trim();
      const parts = raw.split("｜").map(function(s) {
        return s.trim();
      });
      if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) continue;
      el.classList.add("is-segmented");
      el.innerHTML = "";
      for (let j = 0; j < parts.length; j++) {
        if (j > 0) {
          const sep = hd.createElement("span");
          sep.className = "yd-scene-sep";
          sep.setAttribute("aria-hidden", "true");
          el.appendChild(sep);
        }
        const seg = hd.createElement("span");
        seg.className = "yd-scene-seg";
        seg.textContent = parts[j];
        el.appendChild(seg);
      }
    }
  }
  function extractLogicalLines(rootNode) {
    const lines = [];
    let cur = "";
    let justFlushedBr = false;
    function flush(fromBr) {
      lines.push(cur);
      cur = "";
      justFlushedBr = Boolean(fromBr);
    }
    function hasBlockChild(el) {
      const kids = el.childNodes || [];
      for (let i = 0; i < kids.length; i++) {
        if (kids[i].nodeType === 1) {
          const t = String(kids[i].tagName || "").toUpperCase();
          if (BLOCK_TAGS[t] || LIST_CONTAINER_TAGS[t]) return true;
        }
      }
      return false;
    }
    function walk(node, skipWhitespaceText) {
      if (!node) return;
      if (node.nodeType === 3) {
        let text = String(node.nodeValue || "").replace(/\r\n?/g, "\n");
        if (skipWhitespaceText && !text.trim()) return;
        if (justFlushedBr && text.charAt(0) === "\n") {
          text = text.slice(1);
        }
        if (!text) return;
        justFlushedBr = false;
        const parts = text.split("\n");
        cur += parts[0];
        for (let i = 1; i < parts.length; i++) {
          flush(false);
          cur += parts[i];
        }
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = String(node.tagName || "").toUpperCase();
      if (tag === "BR") {
        flush(true);
        return;
      }
      const isBlock = Boolean(BLOCK_TAGS[tag]);
      const isList = Boolean(LIST_CONTAINER_TAGS[tag]);
      if ((isBlock || isList) && cur) flush(false);
      justFlushedBr = false;
      const skipChildWs = isList || hasBlockChild(node);
      const children2 = node.childNodes || [];
      for (let i = 0; i < children2.length; i++) {
        walk(children2[i], skipChildWs);
      }
      if ((isBlock || isList) && cur) flush(false);
      if (isBlock || isList) justFlushedBr = false;
    }
    const skipTopWs = hasBlockChild(rootNode);
    const children = rootNode.childNodes || [];
    for (let i = 0; i < children.length; i++) {
      walk(children[i], skipTopWs);
    }
    if (cur) flush(false);
    return lines;
  }
  function parseNoteOpBlocks(lines) {
    const ops = [];
    let current = null;
    function finalizeCurrent() {
      if (!current) return;
      const bodyLines = current.lines.map(function(ln) {
        return ln.replace(/[ \t]+$/g, "");
      });
      while (bodyLines.length && !bodyLines[0].trim()) bodyLines.shift();
      while (bodyLines.length && !bodyLines[bodyLines.length - 1].trim()) bodyLines.pop();
      current.body = bodyLines.join("\n");
      ops.push(current);
      current = null;
    }
    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();
      const m = trimmed.match(NOTE_OP_HEADER_RE);
      if (m) {
        finalizeCurrent();
        const action = m[1];
        const rawRef = m[2] || "";
        const ref = rawRef ? rawRef.charAt(0) === "#" ? rawRef : "#" + rawRef : "";
        const inlineRest = m[3] ? m[3].trim() : "";
        current = {
          action,
          ref,
          lines: inlineRest ? [inlineRest] : [],
          body: ""
        };
      } else if (current) {
        current.lines.push(rawLine);
      }
    }
    finalizeCurrent();
    return ops;
  }
  function createKeywordRowEl(hd, keywords) {
    if (!Array.isArray(keywords) || !keywords.length) return null;
    const row = hd.createElement("div");
    row.className = "yd-note-kw-row";
    for (let i = 0; i < keywords.length; i++) {
      const pill = hd.createElement("span");
      pill.className = "yd-note-kw-pill";
      pill.textContent = keywords[i];
      row.appendChild(pill);
    }
    return row;
  }
  function enhanceNotesCards(hd, rootEl) {
    const scope = resolveEnhanceScope(hd, rootEl);
    if (!scope) return;
    const bodies = scope.querySelectorAll(NOTES_BODY_SELECTOR);
    if (!bodies.length) return;
    for (let i = 0; i < bodies.length; i++) {
      const bodyEl = bodies[i];
      if (bodyEl.getAttribute("data-yd-note-op-enhanced") === "1") continue;
      bodyEl.setAttribute("data-yd-note-op-enhanced", "1");
      const ops = parseNoteOpBlocks(extractLogicalLines(bodyEl));
      if (!ops.length) continue;
      const listEl = hd.createElement("div");
      listEl.className = "yd-note-op-list";
      for (let j = 0; j < ops.length; j++) {
        const op = ops[j];
        const itemEl = hd.createElement("div");
        itemEl.className = "yd-note-op-item";
        const tagEl = hd.createElement("span");
        const modCls = op.action === "删除" ? " is-delete" : op.action === "修改" ? " is-edit" : "";
        tagEl.className = "yd-note-op-tag" + modCls;
        tagEl.textContent = op.ref ? op.action + " · " + op.ref : op.action;
        itemEl.appendChild(tagEl);
        if (op.body) {
          const parsedKw = parseKeywordsHeader(op.body);
          const kwRow = createKeywordRowEl(hd, parsedKw.keywords);
          if (kwRow) itemEl.appendChild(kwRow);
          if (parsedKw.body) {
            const textEl = hd.createElement("div");
            textEl.className = "yd-note-op-text";
            textEl.textContent = parsedKw.body;
            itemEl.appendChild(textEl);
          }
        }
        listEl.appendChild(itemEl);
      }
      bodyEl.innerHTML = "";
      bodyEl.appendChild(listEl);
    }
  }
  function isWhitespaceOnlyText(node) {
    return node && node.nodeType === 3 && !/\S/.test(String(node.nodeValue || ""));
  }
  function isEmptyContainerNode(el) {
    if (!el || el.nodeType !== 1) return false;
    const kids = el.childNodes || [];
    for (let i = 0; i < kids.length; i++) {
      const child = kids[i];
      if (child.nodeType === 3) {
        if (/\S/.test(String(child.nodeValue || ""))) return false;
      } else if (child.nodeType === 1) {
        const tag = String(child.tagName || "").toUpperCase();
        if (tag === "BR") continue;
        if ((BLOCK_TAGS[tag] || LIST_CONTAINER_TAGS[tag]) && isEmptyContainerNode(child)) continue;
        return false;
      }
    }
    return true;
  }
  function trimLeadingNewlinesAfterBreak(node) {
    if (!node || node.nodeType !== 3) return;
    const norm = String(node.nodeValue || "").replace(/\r\n?/g, "\n");
    const stripped = norm.replace(/^\n+/, "");
    if (!stripped) {
      if (node.parentNode) node.parentNode.removeChild(node);
    } else if (stripped !== norm) {
      node.nodeValue = stripped;
    }
  }
  function cleanupLeadingBreaks(container) {
    while (container && container.firstChild) {
      const first = container.firstChild;
      if (isWhitespaceOnlyText(first)) {
        const next = first.nextSibling;
        if (next && next.nodeType === 1 && String(next.tagName || "").toUpperCase() === "BR") {
          container.removeChild(first);
          continue;
        }
        if (!next) {
          container.removeChild(first);
          continue;
        }
        break;
      }
      if (first.nodeType === 1 && String(first.tagName || "").toUpperCase() === "BR") {
        container.removeChild(first);
        trimLeadingNewlinesAfterBreak(container.firstChild);
        continue;
      }
      break;
    }
  }
  function stripLeadingLogicalLine(container) {
    while (container && container.firstChild) {
      const first = container.firstChild;
      if (isWhitespaceOnlyText(first)) {
        container.removeChild(first);
        continue;
      }
      if (first.nodeType === 1) {
        const tag = String(first.tagName || "").toUpperCase();
        if (tag === "BR") {
          container.removeChild(first);
          continue;
        }
        if (BLOCK_TAGS[tag] || LIST_CONTAINER_TAGS[tag]) {
          if (isEmptyContainerNode(first)) {
            container.removeChild(first);
            continue;
          }
          const innerRemoved = stripLeadingLogicalLine(first);
          if (first.parentNode === container && isEmptyContainerNode(first)) {
            container.removeChild(first);
          }
          if (innerRemoved) {
            cleanupLeadingBreaks(container);
            return true;
          }
          continue;
        }
      }
      break;
    }
    let removedAny = false;
    while (container && container.firstChild) {
      const cur = container.firstChild;
      if (cur.nodeType === 3) {
        const val = String(cur.nodeValue || "").replace(/\r\n?/g, "\n");
        const nlIdx = val.indexOf("\n");
        if (nlIdx >= 0) {
          const rest = val.slice(nlIdx + 1).replace(/^\n+/, "");
          if (rest) cur.nodeValue = rest;
          else container.removeChild(cur);
          removedAny = true;
          break;
        }
        if (/\S/.test(val)) removedAny = true;
        container.removeChild(cur);
        continue;
      }
      if (cur.nodeType === 1) {
        const tag = String(cur.tagName || "").toUpperCase();
        if (tag === "BR") {
          container.removeChild(cur);
          trimLeadingNewlinesAfterBreak(container.firstChild);
          removedAny = true;
          break;
        }
        if (BLOCK_TAGS[tag] || LIST_CONTAINER_TAGS[tag]) {
          break;
        }
        const innerText = String(cur.textContent || "");
        const hasInlineBreak = cur.querySelector && Boolean(cur.querySelector("br"));
        if (innerText.indexOf("\n") >= 0 || hasInlineBreak) {
          const innerDone = stripLeadingLogicalLine(cur);
          if (cur.parentNode === container && isEmptyContainerNode(cur)) container.removeChild(cur);
          if (innerDone) {
            removedAny = true;
            break;
          }
          continue;
        }
        if (/\S/.test(innerText)) removedAny = true;
        container.removeChild(cur);
        continue;
      }
      container.removeChild(cur);
    }
    cleanupLeadingBreaks(container);
    return removedAny;
  }
  function enhanceMemoryCards(hd, rootEl) {
    const scope = resolveEnhanceScope(hd, rootEl);
    if (!scope) return;
    const bodies = scope.querySelectorAll(MEMORY_BODY_SELECTOR);
    if (!bodies.length) return;
    for (let i = 0; i < bodies.length; i++) {
      const bodyEl = bodies[i];
      if (bodyEl.getAttribute("data-yd-mem-kw-enhanced") === "1") continue;
      bodyEl.setAttribute("data-yd-mem-kw-enhanced", "1");
      const rawLines = extractLogicalLines(bodyEl);
      let idx = 0;
      while (idx < rawLines.length && !rawLines[idx].trim()) idx += 1;
      if (idx >= rawLines.length) continue;
      let titleLine = "";
      if (/^【[^】\r\n]+】$/.test(rawLines[idx].trim())) {
        titleLine = rawLines[idx].trim();
        idx += 1;
        while (idx < rawLines.length && !rawLines[idx].trim()) idx += 1;
        if (idx >= rawLines.length) continue;
      }
      const parsedKw = parseKeywordsHeader(rawLines.slice(idx).join("\n"));
      if (!parsedKw.hasHeader || !parsedKw.keywords.length) continue;
      const kwRow = createKeywordRowEl(hd, parsedKw.keywords);
      if (titleLine) {
        stripLeadingLogicalLine(bodyEl);
      }
      stripLeadingLogicalLine(bodyEl);
      cleanupLeadingBreaks(bodyEl);
      const anchor = bodyEl.firstChild;
      if (titleLine) {
        const tEl = hd.createElement("p");
        tEl.textContent = titleLine;
        bodyEl.insertBefore(tEl, anchor);
      }
      if (kwRow) {
        bodyEl.insertBefore(kwRow, anchor);
      }
    }
  }
  function resolveFoldCardSpec(detailsEl) {
    if (!detailsEl || !detailsEl.classList) return null;
    for (let i = 0; i < FOLD_CARD_SPECS.length; i++) {
      const spec = FOLD_CARD_SPECS[i];
      const clsKey = spec.type === "options" ? "opt" : spec.type;
      const clsA = "yd-" + clsKey + "-box";
      const clsB = "custom-yd-" + clsKey + "-box";
      if (detailsEl.classList.contains(clsA) || detailsEl.classList.contains(clsB)) {
        return spec;
      }
    }
    return null;
  }
  function findDirectFoldBar(detailsEl) {
    const kids = detailsEl ? detailsEl.children : null;
    if (kids && kids.length) {
      for (let i = 0; i < kids.length; i++) {
        const ch = kids[i];
        if (ch && ch.classList && (ch.classList.contains("yd-fold-bar") || ch.classList.contains("custom-yd-fold-bar"))) {
          return ch;
        }
      }
    }
    return detailsEl && detailsEl.querySelector ? detailsEl.querySelector(".yd-fold-bar, .custom-yd-fold-bar") : null;
  }
  function applyFoldDefaultBtnVisual(btn, label, isOpen) {
    if (!btn) return;
    const openFlag = Boolean(isOpen);
    btn.textContent = openFlag ? "默认展开" : "默认折叠";
    btn.classList.toggle("is-open", openFlag);
    btn.setAttribute("aria-pressed", String(openFlag));
    btn.title = "切换「" + label + "」默认状态（当前：" + (openFlag ? "默认展开" : "默认折叠") + "）";
  }
  function syncFoldableCardsState(hd, cardType, isOpen, rootEl) {
    const scope = resolveEnhanceScope(hd, rootEl);
    if (!scope || !scope.querySelectorAll) return;
    const targetSpecs = cardType ? FOLD_CARD_SPECS.filter(function(s) {
      return s.type === cardType;
    }) : FOLD_CARD_SPECS;
    targetSpecs.forEach(function(spec) {
      const nodes = scope.querySelectorAll(spec.selector);
      const openFlag = Boolean(isOpen && typeof isOpen === "object" ? isOpen[spec.type] : isOpen);
      for (let i = 0; i < nodes.length; i++) {
        const detailsEl = nodes[i];
        if (!detailsEl) continue;
        detailsEl.open = openFlag;
        if (openFlag) detailsEl.setAttribute("open", "");
        else detailsEl.removeAttribute("open");
        const btn = detailsEl.querySelector ? detailsEl.querySelector('[data-yd-fold-default-btn="' + spec.type + '"]') : null;
        applyFoldDefaultBtnVisual(btn, spec.label, openFlag);
      }
    });
  }
  function enhanceFoldableCards(hd, rootEl, opts) {
    const scope = resolveEnhanceScope(hd, rootEl);
    if (!scope || !scope.querySelectorAll) return;
    const o = opts && typeof opts === "object" ? opts : {};
    const getFoldPrefs = typeof o.getFoldPrefs === "function" ? o.getFoldPrefs : function() {
      return {};
    };
    const onToggleFoldDefault = typeof o.onToggleFoldDefault === "function" ? o.onToggleFoldDefault : null;
    const nodes = scope.querySelectorAll(FOLD_CARD_SELECTOR_ALL);
    if (!nodes.length) return;
    const prefs = getFoldPrefs() || {};
    for (let i = 0; i < nodes.length; i++) {
      const detailsEl = nodes[i];
      if (!detailsEl || detailsEl.getAttribute("data-yd-fold-enhanced") === "1") continue;
      const spec = resolveFoldCardSpec(detailsEl);
      if (!spec) continue;
      detailsEl.setAttribute("data-yd-fold-enhanced", "1");
      detailsEl.setAttribute("data-yd-fold-type", spec.type);
      const defaultOpen = typeof prefs[spec.type] === "boolean" ? prefs[spec.type] : spec.type !== "think";
      detailsEl.open = defaultOpen;
      if (defaultOpen) detailsEl.setAttribute("open", "");
      else detailsEl.removeAttribute("open");
      const barEl = findDirectFoldBar(detailsEl);
      if (!barEl) continue;
      let btn = barEl.querySelector ? barEl.querySelector('[data-yd-fold-default-btn="' + spec.type + '"]') : null;
      if (!btn) {
        btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-fold-default-btn";
        btn.setAttribute("data-yd-fold-default-btn", spec.type);
        btn.addEventListener("click", function(ev) {
          if (ev) {
            if (typeof ev.preventDefault === "function") ev.preventDefault();
            if (typeof ev.stopPropagation === "function") ev.stopPropagation();
          }
          const curPrefs = getFoldPrefs() || {};
          const curOpen = typeof curPrefs[spec.type] === "boolean" ? curPrefs[spec.type] : spec.type !== "think";
          const nextOpen = !curOpen;
          if (onToggleFoldDefault) {
            onToggleFoldDefault(spec.type, nextOpen, spec.label);
          } else {
            syncFoldableCardsState(hd, spec.type, nextOpen, null);
          }
        });
        const arrowEl = barEl.querySelector ? barEl.querySelector(".yd-fold-arrow, .custom-yd-fold-arrow") : null;
        if (arrowEl && arrowEl.parentNode === barEl && typeof barEl.insertBefore === "function") {
          barEl.insertBefore(btn, arrowEl);
        } else {
          barEl.appendChild(btn);
        }
      }
      applyFoldDefaultBtnVisual(btn, spec.label, defaultOpen);
    }
  }
  function parseOptionLines(text) {
    const safeText = String(text || "").replace(/<br\s*\/?>/gi, "\n").trim();
    if (!safeText) return [];
    const rawLines = safeText.split(/\r?\n/).map(function(l) {
      return l.trim();
    }).filter(Boolean);
    const items = [];
    const stripTitleBold = function(s) {
      return String(s || "").trim().replace(/^(?:\*\*|__)(.+?)(?:\*\*|__)$/, function(_, inner) {
        return inner;
      }).trim();
    };
    rawLines.forEach(function(line) {
      const pm = line.match(OPTION_PREFIX_RE);
      if (pm || items.length === 0) {
        const badge = pm && pm[1] ? pm[1].toUpperCase() : String.fromCharCode(65 + items.length);
        const body = pm ? pm[2].trim() : line;
        let title = "";
        let desc = body;
        const tm = body.match(OPTION_TITLE_RE);
        if (tm) {
          title = stripTitleBold(tm[1] || tm[2] || "");
          desc = (tm[3] || "").trim();
        } else {
          const cm = body.match(OPTION_COLON_TITLE_RE);
          if (cm) {
            const cleanCandidate = stripTitleBold(cm[1]);
            if (cleanCandidate && !/^\d+$/.test(cleanCandidate)) {
              title = cleanCandidate;
              desc = cm[2].trim();
            }
          }
        }
        items.push({ badge, title, desc: desc || title || body });
      } else {
        items[items.length - 1].desc += "\n" + line;
      }
    });
    return items;
  }
  function extractOptionLinesFromBody(bodyEl) {
    if (!bodyEl) return [];
    const outLines = [];
    function pushLines(lines) {
      for (let i = 0; i < lines.length; i++) {
        const trimmed = String(lines[i] || "").trim();
        if (trimmed) outLines.push(trimmed);
      }
    }
    function walkContainer(container) {
      const kids = container.childNodes || [];
      let inlineBuf = "";
      function flushInline() {
        if (inlineBuf) {
          pushLines(inlineBuf.split(/\r?\n/));
          inlineBuf = "";
        }
      }
      for (let i = 0; i < kids.length; i++) {
        const node = kids[i];
        if (!node) continue;
        if (node.nodeType === 3) {
          inlineBuf += String(node.nodeValue || "");
          continue;
        }
        if (node.nodeType !== 1) continue;
        const tag = String(node.tagName || "").toUpperCase();
        if (tag === "BR") {
          inlineBuf += "\n";
          continue;
        }
        if (LIST_CONTAINER_TAGS[tag]) {
          flushInline();
          const startAttr = tag === "OL" ? Number(node.getAttribute && node.getAttribute("start")) : NaN;
          const startNum = isFinite(startAttr) && startAttr > 0 ? Math.floor(startAttr) : 1;
          const liNodes = node.children || node.childNodes || [];
          let liIdx = 0;
          for (let j = 0; j < liNodes.length; j++) {
            const ch = liNodes[j];
            if (!ch || ch.nodeType !== 1 || String(ch.tagName || "").toUpperCase() !== "LI") continue;
            const liLines = extractLogicalLines(ch).map(function(ln) {
              return ln.trim();
            }).filter(Boolean);
            if (liLines.length) {
              if (!OPTION_PREFIX_RE.test(liLines[0])) {
                liLines[0] = (tag === "OL" ? startNum + liIdx + ". " : "- ") + liLines[0];
              }
              pushLines(liLines);
            }
            liIdx += 1;
          }
          continue;
        }
        if (BLOCK_TAGS[tag]) {
          flushInline();
          const hasChildList = Boolean(node.querySelector && node.querySelector("ol, ul"));
          if (hasChildList) {
            walkContainer(node);
          } else {
            pushLines(extractLogicalLines(node));
          }
          continue;
        }
        inlineBuf += String(node.textContent || "");
      }
      flushInline();
    }
    walkContainer(bodyEl);
    return outLines;
  }
  function findDirectOptionsBody(cardEl) {
    const kids = cardEl ? cardEl.children : null;
    if (kids && kids.length) {
      for (let i = 0; i < kids.length; i++) {
        const ch = kids[i];
        if (ch && ch.classList && (ch.classList.contains("yd-opt-body") || ch.classList.contains("custom-yd-opt-body"))) {
          return ch;
        }
      }
    }
    return cardEl && cardEl.querySelector ? cardEl.querySelector(".yd-opt-body, .custom-yd-opt-body") : null;
  }
  function applyModeButtonsInCard(cardEl, mode) {
    const safeMode = mode === "send" ? "send" : "fill";
    const btns = cardEl && cardEl.querySelectorAll ? cardEl.querySelectorAll(".yd-mode-btn") : [];
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i];
      const active = (b.getAttribute("data-mode") || "fill") === safeMode;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    }
  }
  function syncOptionsModeState(hd, nextMode, rootEl) {
    const scope = resolveEnhanceScope(hd, rootEl);
    if (!scope || !scope.querySelectorAll) return;
    const safeMode = nextMode === "send" ? "send" : "fill";
    const cards = scope.querySelectorAll(OPT_CARD_SELECTOR_ALL);
    for (let i = 0; i < cards.length; i++) {
      applyModeButtonsInCard(cards[i], safeMode);
    }
  }
  function isHistoricalOptionCard(cardEl, hd) {
    if (!cardEl || !hd) return false;
    const mesEl = typeof cardEl.closest === "function" ? cardEl.closest(".mes[mesid]") : null;
    if (!mesEl) return false;
    const chatEl = hd.getElementById ? hd.getElementById("chat") : hd.querySelector ? hd.querySelector("#chat") : null;
    if (!chatEl) return false;
    let cur = chatEl.lastElementChild;
    while (cur && !(cur.classList && cur.classList.contains("mes") && cur.hasAttribute && cur.hasAttribute("mesid"))) {
      cur = cur.previousElementSibling;
    }
    return Boolean(cur && cur !== mesEl);
  }
  function writeComposer(hd, ta, value) {
    const EventCtor = hd && hd.defaultView && hd.defaultView.Event || (typeof Event !== "undefined" ? Event : null);
    ta.value = value;
    if (EventCtor && typeof ta.dispatchEvent === "function") {
      ta.dispatchEvent(new EventCtor("input", { bubbles: true }));
      ta.dispatchEvent(new EventCtor("change", { bubbles: true }));
    }
    if (typeof ta.focus === "function") ta.focus();
  }
  function stopSummaryToggle(ev) {
    if (!ev) return;
    if (typeof ev.preventDefault === "function") ev.preventDefault();
    if (typeof ev.stopPropagation === "function") ev.stopPropagation();
  }
  function enhanceOptionsCards(hd, rootEl, opts) {
    const scope = resolveEnhanceScope(hd, rootEl);
    if (!scope || !scope.querySelectorAll) return;
    const o = opts && typeof opts === "object" ? opts : {};
    const getMode = typeof o.getMode === "function" ? o.getMode : function() {
      return "fill";
    };
    const onModeChange = typeof o.onModeChange === "function" ? o.onModeChange : null;
    const cards = scope.querySelectorAll(OPT_CARD_SELECTOR);
    if (!cards.length) return;
    const initialMode = getMode() === "send" ? "send" : "fill";
    const hostWin = hd && hd.defaultView || (typeof window !== "undefined" ? window : null);
    const hostNav = hostWin && hostWin.navigator || (typeof navigator !== "undefined" ? navigator : null);
    for (let i = 0; i < cards.length; i++) {
      let showCardToast = function(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add("show");
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function() {
          toastEl.classList.remove("show");
        }, 2400);
      };
      const cardEl = cards[i];
      if (!cardEl || cardEl.getAttribute("data-yd-opt-enhanced") === "1") continue;
      cardEl.setAttribute("data-yd-opt-enhanced", "1");
      const bodyEl = findDirectOptionsBody(cardEl);
      if (!bodyEl) continue;
      const rawLines = extractOptionLinesFromBody(bodyEl);
      const parsedItems = parseOptionLines(rawLines.join("\n"));
      let toastTimer = null;
      const toastEl = hd.createElement("div");
      toastEl.className = "yd-opt-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      const barEl = findDirectFoldBar(cardEl);
      if (barEl) {
        let modesEl = barEl.querySelector ? barEl.querySelector(".yd-opt-modes") : null;
        if (!modesEl) {
          modesEl = hd.createElement("div");
          modesEl.className = "yd-opt-modes";
          modesEl.setAttribute("role", "group");
          modesEl.setAttribute("aria-label", "输入模式");
          modesEl.addEventListener("click", stopSummaryToggle);
          [
            { mode: "fill", label: "填入", title: "填入输入框（已有草稿时换行追加）" },
            { mode: "send", label: "发送", title: "清空输入框后立即填入并发送" }
          ].forEach(function(spec) {
            const mBtn = hd.createElement("button");
            mBtn.type = "button";
            mBtn.className = "yd-mode-btn";
            mBtn.setAttribute("data-mode", spec.mode);
            mBtn.title = spec.title;
            mBtn.textContent = spec.label;
            mBtn.addEventListener("click", function(ev) {
              stopSummaryToggle(ev);
              if (onModeChange) {
                onModeChange(spec.mode);
              } else {
                syncOptionsModeState(hd, spec.mode, null);
              }
            });
            modesEl.appendChild(mBtn);
          });
          const titleEl = barEl.querySelector ? barEl.querySelector(".yd-fold-title, .custom-yd-fold-title") : null;
          if (titleEl && titleEl.parentNode === barEl && typeof barEl.insertBefore === "function") {
            barEl.insertBefore(modesEl, titleEl.nextSibling);
          } else {
            barEl.appendChild(modesEl);
          }
          let controlsEl = barEl.querySelector ? barEl.querySelector(".yd-opt-controls") : null;
          if (!controlsEl) {
            controlsEl = hd.createElement("span");
            controlsEl.className = "yd-opt-controls";
            barEl.appendChild(controlsEl);
          }
          const foldDefaultEl = barEl.querySelector ? barEl.querySelector(".yd-fold-default-btn") : null;
          if (foldDefaultEl) controlsEl.appendChild(foldDefaultEl);
          const foldArrowEl = barEl.querySelector ? barEl.querySelector(".yd-fold-arrow, .custom-yd-fold-arrow") : null;
          if (foldArrowEl) controlsEl.appendChild(foldArrowEl);
        }
        applyModeButtonsInCard(cardEl, initialMode);
      }
      const listEl = hd.createElement("div");
      listEl.className = "yd-opt-list";
      let pickedBtn = null;
      if (parsedItems.length > 0) {
        parsedItems.forEach(function(item) {
          const fillText = item.desc;
          const btn = hd.createElement("button");
          btn.type = "button";
          btn.className = "yd-opt-item";
          const topRow = hd.createElement("div");
          topRow.className = "yd-opt-item-top";
          const badgeEl = hd.createElement("span");
          badgeEl.className = "yd-opt-badge";
          badgeEl.textContent = item.badge;
          topRow.appendChild(badgeEl);
          if (item.title) {
            const labelEl = hd.createElement("span");
            labelEl.className = "yd-opt-label";
            labelEl.textContent = item.title;
            topRow.appendChild(labelEl);
          }
          const descEl = hd.createElement("div");
          descEl.className = "yd-opt-desc";
          descEl.textContent = item.desc;
          btn.appendChild(topRow);
          btn.appendChild(descEl);
          btn.addEventListener("click", function() {
            if (pickedBtn && pickedBtn !== btn) pickedBtn.classList.remove("is-picked");
            pickedBtn = btn;
            btn.classList.add("is-picked");
            const ta = hd.querySelector ? hd.querySelector("#send_textarea") : null;
            const sendBtn = hd.querySelector ? hd.querySelector("#send_but") : null;
            const curMode = getMode() === "send" ? "send" : "fill";
            if (ta) {
              const histBlocked = curMode === "send" && isHistoricalOptionCard(cardEl, hd);
              if (curMode === "send" && !histBlocked) {
                const now = Date.now();
                if (now - lastOptionSendAt < 800) {
                  showCardToast("操作过快，请稍候再试");
                  return;
                }
                writeComposer(hd, ta, fillText);
                const sendReady = sendBtn && !sendBtn.disabled && sendBtn.offsetParent !== null && sendBtn.getAttribute("aria-disabled") !== "true";
                if (sendReady) {
                  lastOptionSendAt = now;
                  sendBtn.click();
                  showCardToast("已直接发送");
                } else {
                  showCardToast("发送按钮不可用，已填入输入框");
                }
              } else {
                const rawDraft = String(ta.value || "");
                const existingDraft = rawDraft.trim();
                const appended = existingDraft.length > 0;
                if (appended && existingDraft.charAt(0) === "/") {
                  showCardToast("输入框内已有酒馆命令，请先处理后再填入");
                  return;
                }
                writeComposer(hd, ta, appended ? rawDraft.replace(/\s+$/, "") + "\n" + fillText : fillText);
                showCardToast(histBlocked ? appended ? "历史楼层仅追加至输入框" : "历史楼层仅填入输入框" : appended ? "已追加至输入框" : "已填入输入框");
              }
            } else if (hostNav && hostNav.clipboard && typeof hostNav.clipboard.writeText === "function") {
              hostNav.clipboard.writeText(fillText).then(function() {
                showCardToast("已复制选项内容");
              }).catch(function() {
                showCardToast("未检测到输入框，请手动复制文本");
              });
            } else {
              showCardToast("未检测到输入框，请手动复制文本");
            }
          });
          listEl.appendChild(btn);
        });
      } else {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-opt-empty";
        emptyEl.textContent = "未识别到选项内容。";
        listEl.appendChild(emptyEl);
      }
      bodyEl.innerHTML = "";
      bodyEl.appendChild(listEl);
      cardEl.appendChild(toastEl);
    }
  }

  // raw_data_cache/ui/panel/host/adapters.js
  var PANEL_CSS_TEXT = "#yd-floating-root {\n  --yd-accent: #c69352;\n  --yd-accent-fg: #16131a;\n  --yd-accent-soft: rgba(198, 147, 82, 0.16);\n  --yd-accent-border: rgba(198, 147, 82, 0.46);\n  --yd-glow: rgba(198, 147, 82, 0.26);\n  --yd-warn: #c9862c;\n  --yd-warn-fg: #16131a;\n  --yd-warn-soft: rgba(201, 134, 44, 0.16);\n  --yd-warn-border: rgba(201, 134, 44, 0.56);\n  --yd-danger: #d9535f;\n  --yd-danger-soft: rgba(217, 83, 95, 0.14);\n  --yd-danger-border: rgba(217, 83, 95, 0.56);\n  --yd-fg: var(--SmartThemeBodyColor, #ece4ea);\n  --yd-bg: var(--SmartThemeBlurTintColor, rgba(28, 24, 31, 0.94));\n  --yd-bg-solid: #1c181f;\n  --yd-canvas-bg: var(--yd-bg);\n  color-scheme: dark;\n  --yd-surface: color-mix(in srgb, var(--yd-fg) 4.5%, transparent);\n  --yd-border: color-mix(in srgb, var(--yd-fg) 13%, transparent);\n  --yd-glass-bg: var(--yd-bg);\n  --yd-glass-blur: blur(18px) saturate(145%);\n  --yd-glass-border: color-mix(in srgb, var(--yd-fg) 22%, transparent);\n  --yd-glass-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 10px 28px rgba(0,0,0,0.16);\n  --yd-modal-backdrop: rgba(8, 7, 11, 0.56);\n  --yd-modal-bg: var(--yd-bg);\n  --yd-muted: color-mix(in srgb, var(--yd-fg) 72%, transparent);\n  --yd-radius-sm: 6px;\n  --yd-radius-md: 8px;\n  --yd-radius-lg: 12px;\n  --yd-ease: cubic-bezier(0.22, 1, 0.36, 1);\n  position: fixed; z-index: 9998;\n  font-family: var(--mainFontFamily, \"PingFang SC\", \"Microsoft YaHei\", sans-serif);\n  color: var(--yd-fg); font-size: 13px; line-height: 1.45;\n}\n#yd-floating-root.is-open { z-index: 10080; }\n#yd-floating-root * { box-sizing: border-box; }\n@keyframes yd-star-orbit { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }\n@keyframes yd-twinkle { 0%, 100% { opacity: 0.96; transform: scale(1); } 50% { opacity: 0.56; transform: scale(0.9); } }\n@keyframes yd-update-pulse {\n  0% { transform: scale(1); opacity: 0.85; }\n  70% { transform: scale(2.1); opacity: 0; }\n  100% { transform: scale(2.1); opacity: 0; }\n}\n@keyframes yd-sec-enter { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }\n@keyframes yd-modal-pop { from { opacity: 0; transform: translateY(6px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }\n#yd-floating-root .yd-pill {\n  position: relative; display: inline-flex; align-items: center; justify-content: center; overflow: visible;\n  width: 42px; height: 42px; padding: 0; border-radius: 50%; cursor: grab; user-select: none; touch-action: none;\n  background: radial-gradient(circle at 30% 28%, color-mix(in srgb, var(--yd-accent) 16%, transparent), color-mix(in srgb, var(--yd-bg) 78%, transparent));\n  color: var(--yd-accent); opacity: 0.88;\n  border: 1.5px solid var(--yd-accent-border);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.22), 0 0 12px var(--yd-glow);\n  backdrop-filter: blur(12px) saturate(135%); -webkit-backdrop-filter: blur(12px) saturate(135%);\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), border-color 200ms var(--yd-ease), box-shadow 200ms var(--yd-ease), visibility 0s linear 0s;\n}\n#yd-floating-root .yd-pill.is-task-warn { border-color: var(--yd-warn); box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.24), 0 0 12px var(--yd-warn-border); }\n#yd-floating-root .yd-pill.is-tucked { opacity: 0.56; }\n#yd-floating-root .yd-pill.is-tucked:hover { opacity: 0.88; }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-left { transform: translateX(var(--yd-tuck-x, -58%)); }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-right { transform: translateX(var(--yd-tuck-x, 58%)); }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-left:hover { transform: translateX(calc(var(--yd-tuck-x, -58%) * 0.72)); }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-right:hover { transform: translateX(calc(var(--yd-tuck-x, 58%) * 0.72)); }\n#yd-floating-root .yd-pill:hover {\n  opacity: 1; transform: scale(1.04); border-color: var(--yd-accent);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 7px 20px rgba(0,0,0,0.26), 0 0 16px var(--yd-accent-border);\n}\n#yd-floating-root .yd-pill:active, #yd-floating-root .yd-pill.is-dragging {\n  cursor: grabbing; opacity: 1; transform: scale(1.06);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.3), 0 10px 24px rgba(0,0,0,0.32), 0 0 20px var(--yd-accent-border);\n}\n#yd-floating-root .yd-pill-orbit {\n  position: absolute; inset: -7px; width: calc(100% + 14px); height: calc(100% + 14px);\n  color: var(--yd-accent); opacity: 0.64; pointer-events: none;\n  filter: drop-shadow(0 0 4px var(--yd-glow));\n  animation: yd-star-orbit 14s linear infinite; transition: opacity 200ms var(--yd-ease);\n}\n#yd-floating-root .yd-pill:hover .yd-pill-orbit, #yd-floating-root .yd-pill.is-dragging .yd-pill-orbit { opacity: 0.94; }\n#yd-floating-root .yd-pill-sparkle {\n  width: 21px; height: 21px; display: block; flex-shrink: 0; position: relative; z-index: 1;\n  color: var(--yd-accent); filter: drop-shadow(0 0 5px var(--yd-glow)); pointer-events: none;\n  transition: opacity 200ms var(--yd-ease);\n}\n#yd-floating-root .yd-pill-sparkle path:nth-child(2) { transform-box: fill-box; transform-origin: center; animation: yd-twinkle 4.2s ease-in-out infinite; }\n#yd-floating-root .yd-pill-sparkle path:nth-child(3) { transform-box: fill-box; transform-origin: center; animation: yd-twinkle 4.2s ease-in-out 1.8s infinite; }\n#yd-floating-root .yd-pill-update-dot {\n  display: none; position: absolute; top: 1px; right: 1px; z-index: 2;\n  width: 8px; height: 8px; border-radius: 50%; background: var(--yd-accent);\n  box-shadow: 0 0 0 2px var(--yd-bg), 0 0 8px var(--yd-accent); pointer-events: none;\n}\n#yd-floating-root .yd-pill-update-dot::after {\n  content: \"\"; position: absolute; inset: -2px; border-radius: 50%;\n  border: 1.5px solid var(--yd-accent); opacity: 0; pointer-events: none;\n}\n#yd-floating-root .yd-pill.has-update .yd-pill-update-dot { display: block; }\n#yd-floating-root .yd-pill.has-update .yd-pill-update-dot::after { animation: yd-update-pulse 2.6s ease-out infinite; }\n#yd-floating-root .yd-drawer {\n  position: fixed; width: min(360px, calc(100vw - 16px)); height: min(490px, calc(100dvh - 24px));\n  display: flex; flex-direction: column; border-radius: var(--yd-radius-lg); overflow: hidden;\n  background: var(--yd-canvas-bg); color: var(--yd-fg); border: 1px solid var(--yd-accent-border);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 36px rgba(0,0,0,0.34), 0 0 20px var(--yd-glow);\n  backdrop-filter: var(--yd-glass-blur); -webkit-backdrop-filter: var(--yd-glass-blur);\n  opacity: 0; visibility: hidden; pointer-events: none; transform: translateY(-4px) scale(0.97);\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 200ms;\n}\n#yd-floating-root.is-open .yd-drawer {\n  opacity: 1; visibility: visible; pointer-events: auto; transform: translateY(0) scale(1);\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 0s;\n}\n#yd-floating-root.is-open .yd-pill { opacity: 0; visibility: hidden; pointer-events: none; transform: scale(0.86); transition: opacity 160ms var(--yd-ease), transform 160ms var(--yd-ease), visibility 0s linear 160ms; }\n#yd-floating-root.is-open .yd-pill-orbit { animation: none; }\n#yd-floating-root .yd-head {\n  position: relative; z-index: 2; flex-shrink: 0;\n  display: flex; align-items: center; justify-content: space-between; gap: 6px;\n  padding: 6px 12px; background: linear-gradient(180deg, color-mix(in srgb, var(--yd-accent) 14%, transparent), color-mix(in srgb, var(--yd-accent) 5%, transparent));\n  border-bottom: 1px solid color-mix(in srgb, var(--yd-border) 68%, transparent);\n}\n#yd-floating-root .yd-head-title { font-weight: 700; font-size: 13px; color: var(--yd-accent); display: flex; align-items: center; gap: 5px; min-width: 0; }\n#yd-floating-root .yd-ver-badge { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; cursor: pointer; font-size: 10.5px; font-weight: 500; padding: 0 2px; border-radius: 999px; background: transparent; border: 1px solid transparent; color: var(--yd-muted); opacity: 0.78; letter-spacing: 0.02em; flex-shrink: 0; transition: background 160ms var(--yd-ease), color 160ms var(--yd-ease), border-color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-ver-badge:hover { opacity: 1; color: var(--yd-accent); }\n#yd-floating-root .yd-ver-badge.is-update { opacity: 1; font-weight: 600; padding: 1px 6px; background: var(--yd-accent-soft); border-color: var(--yd-accent); color: var(--yd-fg); box-shadow: 0 0 8px var(--yd-glow); }\n#yd-floating-root .yd-head-btns, #yd-floating-root .yd-rx-row-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }\n#yd-floating-root .yd-icon-btn {\n  display: inline-flex; align-items: center; justify-content: center; height: 25px; padding: 0 9px;\n  border: 1px solid color-mix(in srgb, var(--yd-fg) 11%, transparent); background: var(--yd-surface); color: var(--yd-muted);\n  border-radius: var(--yd-radius-sm); font-size: 11.5px; cursor: pointer; font-family: inherit;\n  white-space: nowrap; flex-shrink: 0;\n  transition: transform 160ms var(--yd-ease), border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-icon-btn.is-icon-only { width: 25px; height: 25px; padding: 0; }\n#yd-floating-root .yd-icon-btn.is-unsaved { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 600; }\n#yd-floating-root .yd-icon-btn.is-unsaved:hover { background: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); }\n#yd-floating-root .yd-icon-btn svg, #yd-floating-root .yd-icon-action svg { width: 13px; height: 13px; display: block; pointer-events: none; }\n#yd-floating-root .yd-icon-btn:hover, #yd-floating-root .yd-icon-action:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }\n#yd-floating-root .yd-icon-btn:active, #yd-floating-root .yd-chip:active { transform: scale(0.97); }\n#yd-floating-root .yd-icon-btn:disabled, #yd-floating-root .yd-chip:disabled { opacity: 0.58; cursor: not-allowed; }\n#yd-floating-root .yd-tabs { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px; padding: 0 10px; border-bottom: 1px solid var(--yd-border); background: transparent; flex-shrink: 0; }\n#yd-floating-root .yd-tab { position: relative; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border: none; background: transparent; color: var(--yd-muted); border-radius: 0; padding: 7px 2px 6px; font-size: 11.5px; font-weight: 500; cursor: pointer; font-family: inherit; transition: color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); text-align: center; }\n#yd-floating-root .yd-tab:hover { color: var(--yd-fg); }\n#yd-floating-root .yd-tab.is-active { color: var(--yd-accent); font-weight: 700; }\n#yd-floating-root .yd-tab.is-active::after { content: \"\"; position: absolute; left: 8px; right: 8px; bottom: 0; height: 2px; border-radius: 2px 2px 0 0; background: var(--yd-accent); }\n#yd-floating-root .yd-content-stage { position: relative; z-index: 1; flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }\n#yd-floating-root .yd-scheme-handle {\n  position: absolute; z-index: 26; width: 30px; height: 30px; padding: 0;\n  display: inline-flex; align-items: center; justify-content: center;\n  border: 1px solid color-mix(in srgb, var(--yd-fg) 18%, transparent); border-radius: 999px;\n  background: color-mix(in srgb, var(--yd-bg) 38%, transparent); color: var(--yd-muted); opacity: 0.48;\n  cursor: grab; user-select: none; touch-action: none;\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 12px rgba(0,0,0,0.12);\n  backdrop-filter: blur(10px) saturate(130%); -webkit-backdrop-filter: blur(10px) saturate(130%);\n  transition: left 200ms var(--yd-ease), top 200ms var(--yd-ease), opacity 160ms var(--yd-ease), transform 160ms var(--yd-ease), border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease), visibility 0s linear 0s;\n}\n#yd-floating-root .yd-scheme-handle:hover, #yd-floating-root .yd-scheme-handle:focus-visible {\n  opacity: 0.96; border-color: var(--yd-accent-border); color: var(--yd-accent); transform: scale(1.05);\n  background: color-mix(in srgb, var(--yd-accent) 14%, var(--yd-glass-bg));\n  box-shadow: var(--yd-glass-shadow);\n}\n#yd-floating-root .yd-scheme-handle:active, #yd-floating-root .yd-scheme-handle.is-dragging {\n  opacity: 0.98; cursor: grabbing; color: var(--yd-accent); border-color: var(--yd-accent); transform: scale(1.08);\n  background: var(--yd-glass-bg); transition: none; box-shadow: var(--yd-glass-shadow), 0 0 14px var(--yd-glow);\n}\n#yd-floating-root .yd-drawer.is-scheme-open .yd-scheme-handle {\n  opacity: 0; visibility: hidden; pointer-events: none; transform: scale(0.84);\n  transition: opacity 160ms var(--yd-ease), transform 160ms var(--yd-ease), visibility 0s linear 160ms;\n}\n#yd-floating-root .yd-fab {\n  position: absolute; right: 12px; bottom: 12px; z-index: 20;\n  width: 34px; height: 34px; padding: 0; border-radius: 999px;\n  border: 1px solid color-mix(in srgb, var(--yd-accent) 62%, rgba(255,255,255,0.45));\n  background: color-mix(in srgb, var(--yd-accent) 76%, transparent); color: var(--yd-accent-fg, #ffffff); opacity: 0.84;\n  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;\n  backdrop-filter: blur(8px) saturate(130%); -webkit-backdrop-filter: blur(8px) saturate(130%);\n  box-shadow: 0 5px 14px rgba(0,0,0,0.22), 0 0 10px var(--yd-glow);\n  transition: transform 160ms var(--yd-ease), opacity 160ms var(--yd-ease), background 160ms var(--yd-ease), border-color 160ms var(--yd-ease), box-shadow 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-fab svg { width: 16px; height: 16px; display: block; pointer-events: none; }\n#yd-floating-root .yd-fab:hover:not(.is-disabled) { opacity: 1; background: var(--yd-accent); border-color: color-mix(in srgb, var(--yd-accent) 82%, #fff); transform: scale(1.06); }\n#yd-floating-root .yd-fab:active:not(.is-disabled) { opacity: 1; transform: scale(0.96); }\n#yd-floating-root .yd-fab:focus-visible { outline: 2px solid var(--yd-accent); outline-offset: 2px; }\n#yd-floating-root .yd-fab.is-disabled { opacity: 0.35; cursor: not-allowed; box-shadow: 0 2px 6px rgba(0,0,0,0.14); }\n#yd-floating-root .yd-content-stage.has-fab .yd-body { padding-bottom: 56px; }\n#yd-floating-root .yd-scheme-handle-icon { width: 15px; height: 15px; display: block; pointer-events: none; }\n#yd-floating-root .yd-scheme-layer {\n  position: absolute; inset: 0; z-index: 25; overflow: hidden;\n  opacity: 0; visibility: hidden; pointer-events: none;\n  transition: opacity 180ms var(--yd-ease), visibility 0s linear 180ms;\n}\n#yd-floating-root .yd-scheme-layer.is-open { opacity: 1; visibility: visible; pointer-events: auto; transition: opacity 180ms var(--yd-ease), visibility 0s linear 0s; }\n#yd-floating-root .yd-scheme-mask { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.28); }\n#yd-floating-root .yd-scheme-sheet {\n  position: absolute; top: 50%; left: 50%; width: calc(100% - 20px); max-width: 340px; max-height: calc(100% - 16px);\n  display: flex; flex-direction: column; overflow: hidden;\n  border-radius: var(--yd-radius-lg); border: 1px solid var(--yd-accent-border);\n  background: var(--yd-modal-bg); color: var(--yd-fg);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 36px rgba(0,0,0,0.42), 0 0 18px var(--yd-glow);\n  transform: translate(-50%, -50%) scale(0.97);\n  transition: transform 180ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-layer.is-open .yd-scheme-sheet { transform: translate(-50%, -50%) scale(1); }\n#yd-floating-root .yd-scheme-head {\n  display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px 7px 12px;\n  border-bottom: 1px solid var(--yd-border);\n  background: linear-gradient(180deg, color-mix(in srgb, var(--yd-accent) 10%, transparent), color-mix(in srgb, var(--yd-accent) 3%, transparent));\n  flex-shrink: 0;\n}\n#yd-floating-root .yd-scheme-title-wrap { display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1; }\n#yd-floating-root .yd-scheme-title { font-size: 12.5px; font-weight: 700; color: var(--yd-accent); white-space: nowrap; }\n#yd-floating-root .yd-scheme-controls { display: flex; flex-direction: column; gap: 7px; padding: 9px 12px; border-bottom: 1px solid var(--yd-border); flex-shrink: 0; }\n#yd-floating-root .yd-scheme-select-row { display: flex; align-items: center; gap: 6px; min-width: 0; }\n#yd-floating-root .yd-select.yd-scheme-select { flex: 1; width: auto; min-width: 0; height: 28px; font-size: 12px; font-weight: 600; transition: border-color 150ms var(--yd-ease), background-color 150ms var(--yd-ease); }\n#yd-floating-root .yd-select.yd-scheme-select.is-dirty { border-color: var(--yd-warn); background-color: var(--yd-warn-soft); }\n#yd-floating-root .yd-btn-primary.yd-scheme-apply-btn { height: 28px; padding: 0 11px; font-size: 12px; }\n#yd-floating-root .yd-scheme-toolbar { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; }\n#yd-floating-root .yd-scheme-icon-btn {\n  height: 28px; padding: 0; display: inline-flex; align-items: center; justify-content: center;\n  border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);\n  cursor: pointer; transition: background 150ms var(--yd-ease), border-color 150ms var(--yd-ease), color 150ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-icon-btn svg { width: 14px; height: 14px; display: block; pointer-events: none; }\n#yd-floating-root .yd-scheme-icon-btn:hover:not(:disabled) { border-color: var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-scheme-icon-btn.is-primary:not(:disabled) { border-color: var(--yd-warn); background: var(--yd-warn-soft); color: var(--yd-warn); }\n#yd-floating-root .yd-scheme-icon-btn.is-primary:hover:not(:disabled) { background: var(--yd-warn); border-color: var(--yd-warn); color: var(--yd-warn-fg, #16131a); }\n#yd-floating-root .yd-scheme-icon-btn.is-danger:hover:not(:disabled) { border-color: var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); }\n#yd-floating-root .yd-scheme-icon-btn:disabled { opacity: 0.34; cursor: not-allowed; }\n#yd-floating-root .yd-scheme-err { margin: 8px 12px 0; flex-shrink: 0; }\n#yd-floating-root .yd-scheme-empty { padding: 14px 12px; font-size: 11px; color: var(--yd-muted); text-align: center; flex-shrink: 0; }\n#yd-floating-root .yd-scheme-config-box { display: flex; flex-direction: column; min-height: 0; flex: 1 1 auto; overflow: hidden; }\n#yd-floating-root .yd-scheme-config-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 12px 4px; font-size: 10.5px; font-weight: 700; color: var(--yd-muted); flex-shrink: 0; }\n#yd-floating-root .yd-scheme-status-text { font-size: 10px; font-weight: 500; color: var(--yd-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }\n#yd-floating-root .yd-scheme-status-text.is-dirty { color: var(--yd-warn); font-weight: 600; }\n#yd-floating-root .yd-scheme-editor-body {\n  flex: 1 1 auto; min-height: 0; min-width: 0; padding: 2px 8px 10px;\n  overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;\n  display: flex; flex-direction: column; gap: 2px;\n}\n#yd-floating-root .yd-scheme-cat { display: flex; flex-direction: column; flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-scheme-cat + .yd-scheme-cat { margin-top: 3px; border-top: 1px solid color-mix(in srgb, var(--yd-border) 52%, transparent); padding-top: 3px; }\n#yd-floating-root .yd-scheme-cat-head {\n  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px;\n  padding: 5px 6px 3px; border: none; border-radius: var(--yd-radius-sm); background: transparent;\n  cursor: pointer; font-family: inherit; text-align: left; min-width: 0;\n  transition: background 140ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-cat-head:hover { background: color-mix(in srgb, var(--yd-fg) 4%, transparent); }\n#yd-floating-root .yd-scheme-cat-title { font-size: 10.5px; font-weight: 700; color: var(--yd-accent); opacity: 0.9; letter-spacing: 0.03em; }\n#yd-floating-root .yd-scheme-cat-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n#yd-floating-root .yd-scheme-cat.is-collapsed .yd-scheme-chev { transform: rotate(-90deg); opacity: 0.6; }\n#yd-floating-root .yd-scheme-kv-row {\n  padding: 3px 6px; border-radius: var(--yd-radius-sm); min-width: 0; flex-shrink: 0;\n  transition: background 140ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-kv-row:hover { background: color-mix(in srgb, var(--yd-fg) 3.5%, transparent); }\n#yd-floating-root .yd-scheme-single-row { display: grid; grid-template-columns: 76px minmax(0, 1fr); align-items: center; gap: 8px; }\n#yd-floating-root .yd-scheme-param-row { display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; }\n#yd-floating-root .yd-scheme-kv-row.is-keep .yd-scheme-field-label,\n#yd-floating-root .yd-scheme-multi-item.is-keep .yd-scheme-field-label { color: var(--yd-muted); font-weight: 500; }\n#yd-floating-root .yd-scheme-field-meta { display: flex; flex-direction: column; gap: 1px; min-width: 0; }\n#yd-floating-root .yd-scheme-field-label { font-size: 11.5px; font-weight: 500; color: var(--yd-fg); line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-scheme-field-note { font-size: 10px; color: var(--yd-muted); line-height: 1.25; }\n#yd-floating-root .yd-select.yd-scheme-field-select { width: 100%; max-width: 100%; min-width: 0; height: 24px; padding: 0 22px 0 7px; font-size: 11.5px; line-height: 22px; background-position: right 6px center; }\n#yd-floating-root .yd-scheme-multi-item { display: flex; flex-direction: column; border-radius: var(--yd-radius-sm); flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-scheme-chev { width: 12px; height: 12px; display: inline-flex; align-items: center; justify-content: center; color: var(--yd-muted); flex-shrink: 0; transition: transform 160ms var(--yd-ease), color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-scheme-chev svg { width: 12px; height: 12px; display: block; pointer-events: none; }\n#yd-floating-root .yd-scheme-multi-grid { padding: 4px 6px 6px 90px; gap: 5px 10px; }\n#yd-floating-root .yd-select.yd-scheme-param-select { width: 108px; height: 24px; padding: 0 22px 0 7px; font-size: 11.5px; line-height: 22px; background-position: right 6px center; }\n#yd-floating-root .yd-num-input.yd-scheme-param-num { width: 92px; height: 24px; }\n#yd-floating-root .yd-notice-list { margin: 0; padding: 0 0 0 18px; display: flex; flex-direction: column; gap: 6px; font-size: 12px; line-height: 1.55; color: var(--yd-fg); opacity: 0.94; }\n#yd-floating-root .yd-notice-import-box { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 11px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); }\n#yd-floating-root .yd-notice-import-text { font-size: 11.5px; line-height: 1.45; color: var(--yd-muted); min-width: 0; flex: 1; }\n#yd-floating-root .yd-notice-changelog-link { font-size: 11.5px; font-weight: 600; color: var(--yd-accent); text-decoration: none; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; flex-shrink: 0; }\n#yd-floating-root .yd-notice-changelog-link svg { width: 13px; height: 13px; flex-shrink: 0; display: block; pointer-events: none; }\n#yd-floating-root .yd-notice-changelog-link:hover { text-decoration: underline; }\n#yd-floating-root .yd-pref-item-icon.is-right-chevron svg { transform: rotate(-90deg); }\n#yd-floating-root .yd-pref-list { display: flex; flex-direction: column; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); overflow: hidden; min-width: 0; }\n#yd-floating-root .yd-pref-row { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; min-width: 0; }\n#yd-floating-root .yd-pref-row + .yd-pref-row { border-top: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); }\n#yd-floating-root .yd-pref-row-inline, #yd-floating-root .yd-pref-row-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-width: 0; }\n#yd-floating-root .yd-pref-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }\n#yd-floating-root .yd-pref-title { font-size: 12px; font-weight: 600; color: var(--yd-fg); line-height: 1.35; }\n#yd-floating-root .yd-pref-desc { font-size: 10.5px; color: var(--yd-muted); line-height: 1.4; word-break: break-word; }\n#yd-floating-root .yd-pref-value { font-size: 11px; font-weight: 500; color: var(--yd-muted); font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }\n#yd-floating-root .yd-pref-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px; background: color-mix(in srgb, var(--yd-fg) 6%, transparent); color: var(--yd-muted); white-space: nowrap; }\n#yd-floating-root .yd-pref-badge.is-update { background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); }\n#yd-floating-root .yd-pref-subrow { padding-top: 2px; }\n#yd-floating-root .yd-pref-item {\n  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;\n  padding: 9px 12px; border: none; background: transparent; color: var(--yd-fg);\n  text-decoration: none; text-align: left; font-family: inherit; font-size: 12px;\n  cursor: pointer; min-width: 0; transition: background 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-pref-item + .yd-pref-item { border-top: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); }\n#yd-floating-root .yd-pref-item:hover { background: color-mix(in srgb, var(--yd-fg) 5%, transparent); }\n#yd-floating-root .yd-pref-item:active { background: color-mix(in srgb, var(--yd-fg) 8%, transparent); }\n#yd-floating-root .yd-pref-item-label { font-size: 12px; font-weight: 500; color: var(--yd-fg); flex-shrink: 0; }\n#yd-floating-root .yd-pref-item-right { display: inline-flex; align-items: center; gap: 5px; min-width: 0; max-width: 68%; font-size: 11px; color: var(--yd-muted); }\n#yd-floating-root .yd-pref-item-val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }\n#yd-floating-root .yd-pref-item-icon { width: 13px; height: 13px; flex-shrink: 0; color: var(--yd-muted); opacity: 0.78; display: inline-flex; align-items: center; justify-content: center; transition: color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-pref-item-icon svg { width: 12.5px; height: 12.5px; display: block; pointer-events: none; }\n#yd-floating-root .yd-pref-item:hover .yd-pref-item-icon, #yd-floating-root .yd-pref-item.is-copied .yd-pref-item-icon { color: var(--yd-accent); opacity: 1; }\n#yd-floating-root .yd-pref-danger-card {\n  display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px;\n  border-radius: var(--yd-radius-md); border: 1px solid color-mix(in srgb, var(--yd-danger) 28%, var(--yd-border));\n  background: color-mix(in srgb, var(--yd-danger) 4.5%, var(--yd-surface)); min-width: 0;\n}\n#yd-floating-root .yd-pref-footer {\n  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px;\n  padding: 2px 8px; font-size: 10.5px; line-height: 1.5; color: var(--yd-muted); opacity: 0.84;\n}\n#yd-floating-root .yd-pref-footer strong { font-size: 11px; font-weight: 600; color: color-mix(in srgb, var(--yd-fg) 84%, transparent); }\n#yd-floating-root .yd-sec-stack, #yd-floating-root .yd-mem-feed { display: flex; flex-direction: column; gap: 7px; }\n#yd-floating-root .yd-muted { font-size: 11.5px; color: var(--yd-muted); line-height: 1.45; }\n#yd-floating-root .yd-body { flex: 1; min-width: 0; min-height: 0; padding: 10px 9px 16px 12px; overflow-x: clip; overflow-y: auto; overflow-anchor: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 9px; }\n#yd-floating-root .yd-body.is-entering > .yd-sec, #yd-floating-root .yd-body.is-entering > .yd-cat-group { animation: yd-sec-enter 200ms var(--yd-ease) both; }\n#yd-floating-root .yd-body::-webkit-scrollbar, #yd-floating-root .yd-modal-body::-webkit-scrollbar, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar, #yd-floating-root .yd-help-popover::-webkit-scrollbar, #yd-floating-root .yd-floor-list::-webkit-scrollbar, #yd-floating-root .yd-mem-preview-pre::-webkit-scrollbar, #yd-floating-root .yd-rx-test-output::-webkit-scrollbar { width: 3px; }\n#yd-floating-root .yd-body::-webkit-scrollbar-track, #yd-floating-root .yd-modal-body::-webkit-scrollbar-track, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-track, #yd-floating-root .yd-help-popover::-webkit-scrollbar-track, #yd-floating-root .yd-floor-list::-webkit-scrollbar-track, #yd-floating-root .yd-mem-preview-pre::-webkit-scrollbar-track, #yd-floating-root .yd-rx-test-output::-webkit-scrollbar-track { background: transparent; margin: 5px 0; }\n#yd-floating-root .yd-body::-webkit-scrollbar-thumb, #yd-floating-root .yd-modal-body::-webkit-scrollbar-thumb, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-thumb, #yd-floating-root .yd-help-popover::-webkit-scrollbar-thumb, #yd-floating-root .yd-floor-list::-webkit-scrollbar-thumb, #yd-floating-root .yd-mem-preview-pre::-webkit-scrollbar-thumb, #yd-floating-root .yd-rx-test-output::-webkit-scrollbar-thumb { background: transparent; border-radius: 999px; }\n#yd-floating-root .yd-body.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-modal-body.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-scheme-editor-body.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-help-popover.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-floor-list.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-mem-preview-pre.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-rx-test-output.is-scrolling::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--yd-accent) 48%, transparent); }\n#yd-floating-root .yd-body::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-modal-body::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-help-popover::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-floor-list::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-mem-preview-pre::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-rx-test-output::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-body::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-modal-body::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-help-popover::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-floor-list::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-mem-preview-pre::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-rx-test-output::-webkit-scrollbar-thumb:active { background: var(--yd-accent); }\n#yd-floating-root .yd-body::-webkit-scrollbar-button, #yd-floating-root .yd-modal-body::-webkit-scrollbar-button, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-button, #yd-floating-root .yd-help-popover::-webkit-scrollbar-button, #yd-floating-root .yd-floor-list::-webkit-scrollbar-button, #yd-floating-root .yd-mem-preview-pre::-webkit-scrollbar-button, #yd-floating-root .yd-rx-test-output::-webkit-scrollbar-button { display: none; height: 0; width: 0; }\n#yd-floating-root .yd-cat-group { display: flex; flex-direction: column; gap: 0; flex-shrink: 0; min-width: 0; border: 1px solid var(--yd-border); border-radius: var(--yd-radius-md); background: var(--yd-surface); overflow: hidden; }\n#yd-floating-root .yd-cat-group.is-collapsed > .yd-sec { display: none; }\n#yd-floating-root .yd-cat-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 8px 11px; margin: 0; border: none; border-radius: 0; background: transparent; cursor: pointer; user-select: none; transition: background 160ms var(--yd-ease); }\n#yd-floating-root .yd-cat-head:hover { background: color-mix(in srgb, var(--yd-fg) 4.5%, transparent); }\n#yd-floating-root .yd-cat-group:not(.is-collapsed) > .yd-cat-head { border-bottom: 1px solid color-mix(in srgb, var(--yd-border) 72%, transparent); background: color-mix(in srgb, var(--yd-fg) 2.5%, transparent); }\n#yd-floating-root .yd-cat-group > .yd-sec { padding: 9px 11px; }\n#yd-floating-root .yd-cat-group > .yd-sec + .yd-sec { border-top: 1px solid color-mix(in srgb, var(--yd-border) 48%, transparent); }\n#yd-floating-root .yd-cat-head:focus-visible, #yd-floating-root .yd-icon-action:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 1px; }\n#yd-floating-root .yd-cat-title { font-size: 11.5px; font-weight: 700; color: color-mix(in srgb, var(--yd-fg) 88%, transparent); letter-spacing: 0.03em; flex-shrink: 0; transition: color 160ms var(--yd-ease); }\n#yd-floating-root .yd-cat-right { display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1; justify-content: flex-end; }\n#yd-floating-root .yd-cat-chevron { display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; color: var(--yd-muted); opacity: 0.85; flex-shrink: 0; transition: transform 180ms ease, color 160ms ease, opacity 160ms ease; }\n#yd-floating-root .yd-cat-chevron svg { width: 12px; height: 12px; display: block; pointer-events: none; }\n#yd-floating-root .yd-cat-head:hover .yd-cat-title, #yd-floating-root .yd-cat-head:hover .yd-cat-chevron { color: var(--yd-accent); opacity: 1; }\n#yd-floating-root .yd-cat-group.is-collapsed .yd-cat-chevron { transform: rotate(-90deg); opacity: 0.62; }\n#yd-floating-root .yd-sec { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-sec-title { font-size: 11.5px; font-weight: 700; color: var(--yd-accent); letter-spacing: 0.03em; }\n#yd-floating-root .yd-sec-head, #yd-floating-root .yd-mem-card-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }\n#yd-floating-root .yd-sec-head-left { display: flex; align-items: center; gap: 5px; min-width: 0; }\n#yd-floating-root .yd-sec-head-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; min-width: 0; flex-wrap: wrap; justify-content: flex-end; }\n#yd-floating-root .yd-sec-count { font-size: 10.5px; color: var(--yd-muted); font-variant-numeric: tabular-nums; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-sec-rule { font-size: 10.5px; line-height: 1.3; color: var(--yd-muted); white-space: nowrap; opacity: 0.82; }\n#yd-floating-root .yd-sec-rule.is-required { color: var(--yd-accent); font-weight: 600; opacity: 0.96; }\n#yd-floating-root .yd-help-btn { width: 16px; height: 16px; padding: 0; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--yd-fg) 22%, transparent); background: transparent; color: var(--yd-muted); font-size: 10px; font-weight: 700; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-family: inherit; transition: background 160ms ease, color 160ms ease, border-color 160ms ease; }\n#yd-floating-root .yd-help-btn:hover, #yd-floating-root .yd-help-btn.is-active { background: var(--yd-accent-soft); color: var(--yd-accent); border-color: var(--yd-accent-border); }\n#yd-floating-root .yd-help-close:hover { background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-mini-link { display: inline-flex; align-items: center; justify-content: center; height: 24px; line-height: 1; border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); border-radius: var(--yd-radius-sm); padding: 0 8px; font-size: 11px; cursor: pointer; font-family: inherit; opacity: 0.88; white-space: nowrap; transition: border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-mini-link:hover:not(:disabled) { border-color: var(--yd-accent-border); color: var(--yd-accent); opacity: 1; }\n#yd-floating-root .yd-mini-link.is-active { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 600; opacity: 1; }\n#yd-floating-root .yd-mini-link.is-danger { border-color: var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); opacity: 0.96; }\n#yd-floating-root .yd-mini-link.is-danger:hover:not(:disabled) { background: var(--yd-danger); border-color: var(--yd-danger); color: #fff; opacity: 1; }\n#yd-floating-root .yd-mini-link:disabled { opacity: 0.42; cursor: not-allowed; }\n#yd-floating-root .yd-help-popover {\n  position: absolute; z-index: 30; display: none; flex-direction: column; gap: 6px;\n  padding: 9px 11px; border-radius: var(--yd-radius-lg); border: 1px solid var(--yd-glass-border); background: var(--yd-glass-bg);\n  color: color-mix(in srgb, var(--yd-fg) 94%, transparent); box-shadow: var(--yd-glass-shadow);\n  font-size: 11.5px; line-height: 1.5; max-height: calc(100% - 20px); overflow-y: auto; overscroll-behavior: contain;\n  animation: yd-sec-enter 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-help-popover.is-open, #yd-floating-root .yd-floor-dropdown.is-open { display: flex; }\n#yd-floating-root .yd-help-popover strong { color: var(--yd-accent); font-weight: 600; }\n#yd-floating-root .yd-help-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-shrink: 0; }\n#yd-floating-root .yd-help-title { font-size: 12px; font-weight: 700; color: var(--yd-accent); }\n#yd-floating-root .yd-help-close { border: none; background: transparent; color: var(--yd-muted); width: 18px; height: 18px; border-radius: 4px; cursor: pointer; font-size: 14px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; padding: 0; font-family: inherit; transition: background 160ms ease, color 160ms ease; }\n#yd-floating-root .yd-help-overview { display: flex; flex-direction: column; gap: 4px; font-size: 11px; line-height: 1.48; flex-shrink: 0; }\n#yd-floating-root .yd-help-divider { height: 1px; background: var(--yd-border); flex-shrink: 0; }\n#yd-floating-root .yd-help-subhead { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 10.5px; font-weight: 700; color: var(--yd-muted); flex-shrink: 0; }\n#yd-floating-root .yd-help-opts, #yd-floating-root .yd-rx-list, #yd-floating-root .yd-mem-note-list, #yd-floating-root .yd-param-row { display: flex; flex-direction: column; gap: 5px; }\n#yd-floating-root .yd-help-opt { padding: 5px 7px; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); background: color-mix(in srgb, var(--yd-fg) 4%, transparent); display: flex; flex-direction: column; gap: 2px; }\n#yd-floating-root .yd-help-opt.is-active { border-color: var(--yd-accent-border); background: color-mix(in srgb, var(--yd-accent) 10%, transparent); }\n#yd-floating-root .yd-help-opt-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }\n#yd-floating-root .yd-help-opt-name { font-size: 11px; font-weight: 600; color: var(--yd-fg); min-width: 0; word-break: break-word; }\n#yd-floating-root .yd-help-opt.is-active .yd-help-opt-name, #yd-floating-root .yd-floor-picker.is-open .yd-floor-chevron, #yd-floating-root .yd-floor-option.is-selected .yd-floor-opt-head { color: var(--yd-accent); }\n#yd-floating-root .yd-help-opt-badge { font-size: 9.5px; font-weight: 600; padding: 0 5px; border-radius: 999px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); flex-shrink: 0; }\n#yd-floating-root .yd-help-opt-desc { font-size: 11px; line-height: 1.44; color: color-mix(in srgb, var(--yd-fg) 88%, transparent); word-break: break-word; }\n#yd-floating-root .yd-error-banner { display: flex; flex-direction: column; gap: 6px; padding: 7px 9px; border-radius: 7px; border: 1px solid var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); font-size: 11.5px; line-height: 1.45; }\n#yd-floating-root .yd-warn-banner { display: flex; flex-direction: column; gap: 4px; padding: 7px 9px; border-radius: 7px; border: 1px solid var(--yd-warn-border); background: color-mix(in srgb, var(--yd-warn) 12%, var(--yd-surface)); color: var(--yd-fg); font-size: 11.5px; line-height: 1.45; }\n#yd-floating-root .yd-rx-test-box { border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); overflow: hidden; min-width: 0; }\n#yd-floating-root .yd-rx-test-summary { padding: 8px 11px; font-size: 11.5px; font-weight: 600; color: var(--yd-accent); cursor: pointer; user-select: none; list-style: none; }\n#yd-floating-root .yd-rx-test-summary::-webkit-details-marker { display: none; }\n#yd-floating-root .yd-rx-test-summary::before { content: \"▸ \"; opacity: 0.78; }\n#yd-floating-root .yd-rx-test-box[open] > .yd-rx-test-summary::before { content: \"▾ \"; }\n#yd-floating-root .yd-rx-test-body { display: flex; flex-direction: column; gap: 7px; padding: 0 11px 10px; min-width: 0; }\n#yd-floating-root .yd-rx-test-controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n#yd-floating-root .yd-rx-test-controls .yd-select { flex: 1; min-width: 140px; height: 26px; font-size: 11.5px; line-height: 24px; }\n#yd-floating-root .yd-rx-test-sub { display: flex; align-items: center; gap: 6px; width: 100%; }\n#yd-floating-root .yd-rx-test-sub .yd-select { flex: 1; min-width: 90px; }\n#yd-floating-root .yd-rx-test-sub .yd-num-input { width: 64px; height: 26px; text-align: center; }\n#yd-floating-root .yd-rx-test-output { margin: 0; min-height: 44px; max-height: 140px; overflow: auto; padding: 7px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 52%, transparent); color: var(--yd-fg); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; white-space: pre-wrap; word-break: break-word; }\n#yd-floating-root .yd-rx-test-output.is-error { border-color: var(--yd-danger-border); color: var(--yd-danger); }\n#yd-floating-root .yd-mem-api-row { display: flex; align-items: center; gap: 6px; min-width: 0; }\n#yd-floating-root .yd-mem-api-row .yd-input, #yd-floating-root .yd-mem-api-row .yd-select { flex: 1; min-width: 0; }\n#yd-floating-root .yd-mem-ctx-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 10px; }\n#yd-floating-root .yd-mem-search-bar { display: flex; align-items: center; gap: 6px; min-width: 0; flex-shrink: 0; }\n#yd-floating-root .yd-mem-search-wrap { position: relative; flex: 1; min-width: 0; display: flex; align-items: center; }\n#yd-floating-root .yd-mem-search-input { width: 100%; padding-right: 24px; height: 28px; font-size: 11.5px; }\n#yd-floating-root .yd-mem-search-clear { position: absolute; right: 4px; width: 18px; height: 18px; padding: 0; border: none; border-radius: 50%; background: transparent; color: var(--yd-muted); font-size: 13px; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }\n#yd-floating-root .yd-mem-search-clear:hover { color: var(--yd-fg); background: color-mix(in srgb, var(--yd-fg) 10%, transparent); }\n#yd-floating-root .yd-mem-filter-select { flex: 0 0 108px; width: 108px; height: 28px; font-size: 11.5px; }\n#yd-floating-root .yd-mem-kw-row, #yd-floating-root .yd-mem-kw-suggest { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }\n#yd-floating-root .yd-mem-kw-pill { border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); border-radius: 999px; padding: 1px 7px; font-size: 10.5px; font-weight: 500; line-height: 1.45; cursor: pointer; font-family: inherit; transition: background 140ms ease, color 140ms ease, border-color 140ms ease; }\n#yd-floating-root .yd-mem-kw-pill:hover { border-color: var(--yd-accent); }\n#yd-floating-root .yd-mem-kw-pill.is-active { background: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); border-color: var(--yd-accent); font-weight: 600; }\n#yd-floating-root .yd-mem-adv-box { border-top: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); }\n#yd-floating-root .yd-mem-adv-summary { padding: 9px 12px; font-size: 11.5px; font-weight: 600; color: var(--yd-muted); cursor: pointer; user-select: none; list-style: none; }\n#yd-floating-root .yd-mem-adv-summary::-webkit-details-marker { display: none; }\n#yd-floating-root .yd-mem-adv-summary::before { content: \"▸ \"; opacity: 0.78; }\n#yd-floating-root .yd-mem-adv-box[open] > .yd-mem-adv-summary::before { content: \"▾ \"; }\n#yd-floating-root .yd-mem-adv-body { display: flex; flex-direction: column; border-top: 1px solid color-mix(in srgb, var(--yd-border) 48%, transparent); }\n#yd-floating-root .yd-confirm-msg { white-space: pre-line; }\n#yd-floating-root .yd-rx-toolbar, #yd-floating-root .yd-param-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n#yd-floating-root .yd-rx-param-ctrl { display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; }\n#yd-floating-root .yd-rx-param-input { width: 52px; height: 24px; margin: 0; padding: 1px 5px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 11.5px; text-align: center; font-variant-numeric: tabular-nums; outline: none; transition: border-color 160ms ease; }\n#yd-floating-root .yd-rx-param-unit { font-size: 11px; color: var(--yd-muted); white-space: nowrap; }\n#yd-floating-root .yd-rx-row { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); transition: border-color 160ms ease, background 160ms ease; }\n#yd-floating-root .yd-rx-row.is-enabled { border-color: color-mix(in srgb, var(--yd-accent) 36%, var(--yd-border)); background: color-mix(in srgb, var(--yd-accent) 7%, var(--yd-surface)); }\n#yd-floating-root .yd-switch { position: relative; display: inline-flex; align-items: center; width: 32px; height: 18px; padding: 2px; border-radius: 999px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 14%, transparent); cursor: pointer; flex-shrink: 0; transition: background 180ms ease, border-color 180ms ease, box-shadow 180ms ease; }\n#yd-floating-root .yd-switch:focus-visible, #yd-floating-root .yd-rx-info:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 2px; }\n#yd-floating-root .yd-switch-thumb { width: 12px; height: 12px; border-radius: 50%; background: color-mix(in srgb, var(--yd-fg) 76%, transparent); transform: translateX(0); transition: transform 200ms var(--yd-ease), background 180ms ease; pointer-events: none; }\n#yd-floating-root .yd-switch.is-checked { border-color: var(--yd-accent); background: var(--yd-accent); box-shadow: 0 0 8px var(--yd-glow); }\n#yd-floating-root .yd-switch.is-checked .yd-switch-thumb { background: var(--yd-accent-fg, #ffffff); transform: translateX(14px); }\n#yd-floating-root .yd-rx-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; cursor: pointer; border-radius: 4px; }\n#yd-floating-root .yd-rx-name { font-size: 12px; font-weight: 600; color: var(--yd-fg); line-height: 1.38; white-space: normal; word-break: break-word; }\n#yd-floating-root .yd-rx-meta { font-size: 10.5px; color: var(--yd-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-mem-toolbar, #yd-floating-root .yd-param-inline-num { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }\n#yd-floating-root .yd-mem-toolbar-actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }\n#yd-floating-root .yd-mem-settings-pane { display: flex; flex-direction: column; gap: 9px; flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-mem-filters { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 0; }\n#yd-floating-root .yd-mem-filter-btn { border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-muted); border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 600; cursor: pointer; font-family: inherit; transition: border-color 150ms ease, color 150ms ease, background 150ms ease; }\n#yd-floating-root .yd-mem-filter-btn:hover { border-color: var(--yd-accent-border); color: var(--yd-fg); }\n#yd-floating-root .yd-mem-filter-btn.is-active { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-check-item input[type=\"checkbox\"], #yd-floating-root .yd-mem-check { -webkit-appearance: none; appearance: none; outline: none; box-shadow: none; transform: none; filter: none; width: 15px; height: 15px; min-width: 15px; min-height: 15px; margin: 0; padding: 0; border-radius: 4px; border: 1.5px solid color-mix(in srgb, var(--yd-fg) 32%, transparent); background: color-mix(in srgb, var(--yd-bg) 56%, transparent); display: inline-grid; place-content: center; flex-shrink: 0; cursor: pointer; vertical-align: middle; transition: background 140ms var(--yd-ease), border-color 140ms var(--yd-ease); }\n#yd-floating-root .yd-check-item input[type=\"checkbox\"]::before, #yd-floating-root .yd-mem-check::before { content: \"\"; box-shadow: none; clip-path: none; transform-origin: center; width: 4px; height: 8px; border: solid var(--yd-accent-fg, #ffffff); border-width: 0 2px 2px 0; margin-top: -1.5px; transform: rotate(45deg) scale(0); transition: transform 120ms var(--yd-ease); }\n#yd-floating-root .yd-check-item input[type=\"checkbox\"]:hover:not(:disabled), #yd-floating-root .yd-mem-check:hover:not(:disabled) { border-color: var(--yd-accent-border); }\n#yd-floating-root .yd-check-item input[type=\"checkbox\"]:checked, #yd-floating-root .yd-mem-check:checked { background: var(--yd-accent); border-color: var(--yd-accent); }\n#yd-floating-root .yd-check-item input[type=\"checkbox\"]:checked::before, #yd-floating-root .yd-mem-check:checked::before { transform: rotate(45deg) scale(1); }\n#yd-floating-root .yd-check-item input[type=\"checkbox\"]:disabled, #yd-floating-root .yd-mem-check:disabled { opacity: 0.45; cursor: not-allowed; }\n#yd-floating-root .yd-mem-divider { display: flex; align-items: center; gap: 6px; margin: 3px 0; font-size: 10.5px; font-weight: 600; color: var(--yd-danger); }\n#yd-floating-root .yd-mem-divider::before, #yd-floating-root .yd-mem-divider::after { content: \"\"; flex: 1; height: 0; border-top: 1px dashed var(--yd-danger-border); }\n#yd-floating-root .yd-mem-card { display: flex; flex-direction: column; gap: 6px; padding: 9px 10px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); transition: border-color 160ms ease, background 160ms ease; }\n#yd-floating-root .yd-mem-card.is-far { border-style: dashed; opacity: 0.86; }\n#yd-floating-root .yd-mem-card.is-archived { opacity: 0.68; }\n#yd-floating-root .yd-mem-card.is-archived .yd-mem-text { text-decoration: line-through; }\n#yd-floating-root .yd-mem-card.is-selectable { cursor: pointer; }\n#yd-floating-root .yd-mem-card.is-selected { border-color: var(--yd-accent); background: color-mix(in srgb, var(--yd-accent) 8%, var(--yd-surface)); opacity: 1; }\n#yd-floating-root .yd-mem-card-meta { display: flex; align-items: center; gap: 6px; min-width: 0; flex-wrap: wrap; flex: 1; }\n#yd-floating-root .yd-mem-card-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }\n#yd-floating-root .yd-mem-card-foot { display: flex; align-items: center; justify-content: flex-end; gap: 6px; flex-wrap: wrap; padding-top: 5px; border-top: 1px solid color-mix(in srgb, var(--yd-border) 56%, transparent); }\n#yd-floating-root .yd-mem-floor-title, #yd-floating-root .yd-mem-vol-title { font-size: 12px; font-weight: 700; color: var(--yd-fg); font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-mem-badge { font-size: 10.5px; font-weight: 700; padding: 1px 6px; border-radius: 5px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); flex-shrink: 0; }\n#yd-floating-root .yd-mem-badge.is-summary { background: color-mix(in srgb, var(--yd-fg) 8%, transparent); color: var(--yd-fg); border-color: var(--yd-border); }\n#yd-floating-root .yd-mem-badge.is-recap { background: color-mix(in srgb, var(--yd-accent) 18%, transparent); color: var(--yd-accent); border-color: var(--yd-accent); }\n#yd-floating-root .yd-mem-floor { font-size: 10.5px; color: var(--yd-muted); font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-mem-cat-pill { font-size: 10px; font-weight: 600; padding: 0 5px; border-radius: 4px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); }\n#yd-floating-root .yd-mem-cat-pill.is-warn { background: var(--yd-warn-soft); color: var(--yd-warn); border-color: var(--yd-warn-border); }\n#yd-floating-root .yd-mem-arch-pill { font-size: 10px; padding: 0 5px; border-radius: 4px; background: color-mix(in srgb, var(--yd-fg) 10%, transparent); color: var(--yd-muted); }\n#yd-floating-root .yd-mem-floor-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 5px 8px; border-radius: var(--yd-radius-sm); border: 1px solid color-mix(in srgb, var(--yd-border) 72%, transparent); background: color-mix(in srgb, var(--yd-surface) 78%, transparent); min-width: 0; }\n#yd-floating-root .yd-mem-floor-row.is-far { border-style: dashed; border-color: var(--yd-warn-border); }\n#yd-floating-root .yd-mem-floor-row.is-volume { background: color-mix(in srgb, var(--yd-fg) 4.5%, transparent); border-style: dashed; opacity: 0.66; }\n#yd-floating-root .yd-mem-floor-row.is-hidden { opacity: 0.56; }\n#yd-floating-root .yd-mem-floor-row-main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 5px; overflow: hidden; }\n#yd-floating-root .yd-mem-floor-row-id { font-size: 10.5px; font-weight: 600; color: var(--yd-muted); white-space: nowrap; flex-shrink: 0; font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-mem-floor-row-preview { flex: 1; min-width: 0; font-size: 11px; color: color-mix(in srgb, var(--yd-fg) 76%, transparent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-mem-floor-row-add { width: 22px; height: 22px; padding: 0; border-radius: 5px; border: 1px solid var(--yd-border); background: transparent; color: var(--yd-muted); font-size: 14px; line-height: 1; font-family: inherit; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: border-color 140ms var(--yd-ease), color 140ms var(--yd-ease), background 140ms var(--yd-ease); }\n#yd-floating-root .yd-mem-floor-row-add:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }\n#yd-floating-root .yd-mem-floor-row-add:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 1px; }\n#yd-floating-root .yd-mem-load-more { width: 100%; margin-top: 2px; }\n#yd-floating-root .yd-mem-text { font-size: 11.5px; line-height: 1.5; color: var(--yd-fg); opacity: 0.92; white-space: pre-wrap; word-break: break-word; }\n#yd-floating-root .yd-mem-empty { padding: 16px 12px; text-align: center; font-size: 11.5px; line-height: 1.55; color: var(--yd-muted); border: 1px dashed var(--yd-border); border-radius: var(--yd-radius-md); }\n#yd-floating-root .yd-mem-mode-tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; padding: 3px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); flex-shrink: 0; }\n#yd-floating-root .yd-mem-mode-btn { min-width: 0; border: 0; background: transparent; color: var(--yd-muted); font-size: 11.5px; font-weight: 600; padding: 5px 6px; border-radius: var(--yd-radius-sm); cursor: pointer; font-family: inherit; transition: background 150ms ease, color 150ms ease; }\n#yd-floating-root .yd-mem-mode-btn:hover { color: var(--yd-fg); }\n#yd-floating-root .yd-mem-mode-btn.is-active { background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 700; }\n#yd-floating-root .yd-mem-op-row { display: flex; align-items: flex-start; gap: 6px; font-size: 11px; line-height: 1.45; color: var(--yd-fg); opacity: 0.92; padding: 3px 5px; border-radius: 5px; background: color-mix(in srgb, var(--yd-bg) 30%, transparent); }\n#yd-floating-root .yd-mem-op-tag { font-size: 10px; font-weight: 700; padding: 0 5px; border-radius: 4px; flex-shrink: 0; border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-mem-op-tag.is-archive { background: color-mix(in srgb, var(--yd-fg) 10%, transparent); color: var(--yd-muted); border-color: var(--yd-border); }\n#yd-floating-root .yd-mem-op-tag.is-blocked { background: var(--yd-danger-soft); color: var(--yd-danger); border-color: var(--yd-danger-border); }\n#yd-floating-root .yd-mem-op-body { flex: 1; min-width: 0; white-space: pre-wrap; word-break: break-word; }\n#yd-floating-root .yd-mem-preview-pre { margin: 0; padding: 9px 10px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 42%, transparent); font-size: 11px; line-height: 1.55; color: var(--yd-fg); white-space: pre-wrap; word-break: break-word; font-family: inherit; }\n#yd-floating-root .yd-mem-banner-muted { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; border-radius: var(--yd-radius-sm); border: 1px dashed var(--yd-border); font-size: 11px; line-height: 1.45; color: var(--yd-muted); }\n#yd-floating-root .yd-mem-banner-link { flex-shrink: 0; border: none; background: transparent; padding: 0 2px; font-size: 11px; font-weight: 600; color: var(--yd-accent); cursor: pointer; font-family: inherit; white-space: nowrap; }\n#yd-floating-root .yd-mem-banner-link:hover { text-decoration: underline; }\n#yd-floating-root .yd-mem-batch-bar { display: flex; flex-direction: column; gap: 6px; padding: 8px 10px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); flex-shrink: 0; }\n#yd-floating-root .yd-mem-batch-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n#yd-floating-root .yd-mem-batch-count { font-size: 11px; font-weight: 600; color: var(--yd-fg); font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-mem-batch-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }\n#yd-floating-root .yd-mem-vol-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; padding-top: 2px; }\n#yd-floating-root .yd-mem-range-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }\n#yd-floating-root .yd-mem-range-stack { display: flex; flex-direction: column; gap: 7px; min-width: 0; }\n#yd-floating-root .yd-mem-vol-quick { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }\n#yd-floating-root .yd-icon-action.is-locked { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }\n#yd-floating-root .yd-icon-action { width: 26px; height: 26px; padding: 0; border-radius: 6px; border: 1px solid var(--yd-border); background: var(--yd-surface); color: color-mix(in srgb, var(--yd-fg) 78%, transparent); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease), transform 140ms var(--yd-ease); }\n#yd-floating-root .yd-icon-action.is-danger:hover { border-color: var(--yd-danger-border); color: var(--yd-danger); background: var(--yd-danger-soft); }\n#yd-floating-root .yd-icon-action:active { transform: scale(0.94); }\n#yd-floating-root .yd-modal-backdrop { position: fixed; top: 0; left: 0; right: 0; bottom: 0; width: 100vw; height: 100vh; height: 100dvh; z-index: 10090; display: flex; align-items: center; justify-content: center; padding: 12px; background: var(--yd-modal-backdrop); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }\n#yd-floating-root .yd-modal-backdrop.is-confirm { z-index: 10095; background: rgba(8, 7, 11, 0.62); }\n#yd-floating-root .yd-modal { width: min(440px, 100%); max-height: min(86dvh, 680px); display: flex; flex-direction: column; border-radius: var(--yd-radius-lg); overflow: hidden; background: var(--yd-modal-bg); color: var(--yd-fg); border: 1px solid var(--yd-accent-border); box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 18px 46px rgba(0,0,0,0.44), 0 0 22px var(--yd-glow); animation: yd-modal-pop 160ms var(--yd-ease); }\n#yd-floating-root .yd-modal.is-confirm { width: min(360px, 100%); }\n#yd-floating-root .yd-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; background: color-mix(in srgb, var(--yd-accent) 8%, transparent); border-bottom: 1px solid var(--yd-border); flex-shrink: 0; }\n#yd-floating-root .yd-modal-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 700; color: var(--yd-accent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-modal-body { flex: 1; min-width: 0; min-height: 0; padding: 12px 13px; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 10px; }\n#yd-floating-root .yd-modal-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; border-top: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 3%, transparent); flex-shrink: 0; }\n#yd-floating-root .yd-modal-foot-right { display: flex; align-items: center; gap: 7px; margin-left: auto; }\n#yd-floating-root .yd-confirm-msg { font-size: 12.5px; line-height: 1.58; color: var(--yd-fg); opacity: 0.92; word-break: break-word; }\n#yd-floating-root .yd-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n#yd-floating-root .yd-field > .yd-input { flex: 0 0 auto; width: 100%; }\n#yd-floating-root .yd-field-label, #yd-floating-root .yd-param-label { font-size: 11.5px; font-weight: 600; color: var(--yd-fg); opacity: 0.9; }\n#yd-floating-root .yd-field-hint { font-size: 10.5px; color: var(--yd-muted); line-height: 1.4; }\n#yd-floating-root .yd-textarea { width: 100%; margin: 0; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; resize: vertical; outline: none; transition: border-color 160ms ease; }\n#yd-floating-root .yd-textarea::placeholder, #yd-floating-root .yd-input::placeholder { color: var(--yd-muted) !important; opacity: 0.72; }\n#yd-floating-root .yd-select { width: 100%; max-width: 100%; min-width: 0; height: 28px; margin: 0; vertical-align: middle; -moz-appearance: none !important; -webkit-appearance: none !important; appearance: none !important; text-align: left; text-align-last: left; padding: 0 24px 0 8px; border-radius: 6px; border: 1px solid var(--yd-border); background-color: color-mix(in srgb, var(--yd-bg) 75%, transparent); background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238c8c94' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\"); background-repeat: no-repeat; background-position: right 7px center; background-size: 12px 12px; color: var(--yd-fg); font-family: inherit; font-size: 12px; line-height: 26px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; outline: none; cursor: pointer; transition: border-color 160ms var(--yd-ease), background-color 160ms var(--yd-ease); }\n#yd-floating-root .yd-select::-ms-expand { display: none; }\n#yd-floating-root .yd-select::picker-icon { display: none; }\n#yd-floating-root .yd-select:hover:not(:disabled) { border-color: var(--yd-accent-border); }\n#yd-floating-root .yd-select:disabled { opacity: 0.56; cursor: not-allowed; }\n#yd-floating-root .yd-select option, #yd-floating-root .yd-select option:not(:checked) { background-color: var(--yd-bg-solid, #1c181f); color: var(--yd-fg); }\n#yd-floating-root .yd-select option:checked { background-color: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); }\n#yd-floating-root .yd-pref-row-inline > .yd-select, #yd-floating-root .yd-select.yd-pref-inline-select { width: auto; min-width: 112px; max-width: 48%; flex: 0 0 auto; }\n#yd-floating-root .yd-floor-picker { display: flex; flex-direction: column; gap: 6px; min-width: 0; width: 100%; }\n#yd-floating-root .yd-floor-trigger { width: 100%; min-width: 0; height: 28px; padding: 3px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 75%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 12px; line-height: 1.25; display: flex; align-items: center; justify-content: space-between; gap: 6px; cursor: pointer; text-align: left; transition: border-color 160ms ease, background 160ms ease; }\n#yd-floating-root .yd-floor-picker.is-open .yd-floor-trigger { border-color: var(--yd-accent); background: color-mix(in srgb, var(--yd-bg) 85%, var(--yd-surface)); }\n#yd-floating-root .yd-floor-trigger-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-floor-chevron { display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; color: var(--yd-muted); flex-shrink: 0; transition: color 160ms ease; }\n#yd-floating-root .yd-floor-chevron svg { width: 13px; height: 13px; display: block; pointer-events: none; transition: transform 180ms ease; }\n#yd-floating-root .yd-floor-picker.is-open .yd-floor-chevron svg { transform: rotate(180deg); }\n#yd-floating-root .yd-floor-dropdown { display: none; flex-direction: column; gap: 6px; padding: 7px; border-radius: 8px; border: 1px solid var(--yd-accent-border); background: color-mix(in srgb, var(--yd-bg) 82%, transparent); min-width: 0; }\n#yd-floating-root .yd-input.yd-floor-search { flex: 0 0 auto; width: 100%; background: color-mix(in srgb, var(--yd-bg) 60%, transparent); }\n#yd-floating-root .yd-floor-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 10.5px; color: var(--yd-muted); padding: 0 2px; font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-floor-list { display: flex; flex-direction: column; gap: 3px; max-height: 200px; overflow-y: auto; overscroll-behavior: contain; padding: 2px; }\n#yd-floating-root .yd-floor-option { width: 100%; min-width: 0; flex-shrink: 0; display: flex; flex-direction: column; align-items: stretch; gap: 2px; padding: 5px 8px; border-radius: 6px; border: 1px solid transparent; background: transparent; color: var(--yd-fg); font-family: inherit; text-align: left; cursor: pointer; transition: background 140ms ease, border-color 140ms ease, color 140ms ease; }\n#yd-floating-root .yd-floor-option:hover, #yd-floating-root .yd-floor-option.is-active { background: var(--yd-surface); border-color: var(--yd-border); }\n#yd-floating-root .yd-floor-option.is-selected { background: var(--yd-accent-soft); border-color: var(--yd-accent-border); }\n#yd-floating-root .yd-floor-opt-head-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }\n#yd-floating-root .yd-floor-opt-head { font-size: 11px; font-weight: 600; color: var(--yd-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }\n#yd-floating-root .yd-floor-opt-badge { font-size: 9.5px; font-weight: 600; padding: 0 5px; border-radius: 4px; background: color-mix(in srgb, var(--yd-fg) 10%, transparent); color: var(--yd-muted); border: 1px solid var(--yd-border); flex-shrink: 0; white-space: nowrap; }\n#yd-floating-root .yd-floor-opt-badge.is-warn { background: var(--yd-warn-soft); color: var(--yd-warn); border-color: var(--yd-warn-border); }\n#yd-floating-root .yd-floor-locked-box { padding: 6px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 52%, transparent); font-size: 11.5px; line-height: 1.4; color: var(--yd-fg); word-break: break-word; }\n#yd-floating-root .yd-floor-opt-preview { font-size: 11px; line-height: 1.35; color: var(--yd-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }\n#yd-floating-root .yd-floor-empty { padding: 12px 8px; text-align: center; font-size: 11px; color: var(--yd-muted); }\n#yd-floating-root .yd-check-grid { display: flex; flex-wrap: wrap; gap: 6px 10px; }\n#yd-floating-root .yd-check-item { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; cursor: pointer; user-select: none; }\n#yd-floating-root .yd-btn-primary { height: 28px; padding: 0 12px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-accent); background: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; white-space: nowrap; flex-shrink: 0; transition: opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-primary:hover { opacity: 0.9; }\n#yd-floating-root .yd-btn-danger { height: 28px; padding: 0 10px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 160ms var(--yd-ease), color 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-danger:hover { background: var(--yd-danger); color: #fff; }\n#yd-floating-root .yd-btn-primary:disabled, #yd-floating-root .yd-btn-danger:disabled { opacity: 0.55; cursor: not-allowed; }\n#yd-floating-root .yd-btn-secondary { display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 28px; padding: 0 10px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); font-size: 12px; font-weight: 500; cursor: pointer; font-family: inherit; white-space: nowrap; flex-shrink: 0; transition: border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease), transform 140ms var(--yd-ease); }\n#yd-floating-root .yd-btn-secondary:hover:not(:disabled) { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }\n#yd-floating-root .yd-btn-secondary:active:not(:disabled) { transform: scale(0.97); }\n#yd-floating-root .yd-btn-secondary.is-active { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 600; }\n#yd-floating-root .yd-btn-secondary:disabled { opacity: 0.55; cursor: not-allowed; }\n#yd-floating-root .yd-input { flex: 1; min-width: 0; height: 28px; margin: 0; padding: 3px 8px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); font-family: inherit; font-size: 12px; outline: none; transition: border-color 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-sm { height: 28px; padding: 0 10px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; flex-shrink: 0; transition: background 160ms var(--yd-ease), color 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-sm:hover { background: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); }\n#yd-floating-root .yd-btn-sm.is-disabled { opacity: 0.52; cursor: not-allowed; }\n#yd-floating-root .yd-btn-sm.is-disabled:hover { background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-chips { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }\n#yd-floating-root .yd-effort-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }\n#yd-floating-root .yd-quick-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }\n#yd-floating-root .yd-param-switch-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 2px; }\n#yd-floating-root .yd-chip {\n  display: inline-flex; align-items: center; justify-content: center; gap: 4px;\n  border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);\n  border-radius: var(--yd-radius-md); padding: 4px 9px; font-size: 12px; cursor: pointer; font-family: inherit;\n  transition: transform 160ms var(--yd-ease), background 160ms var(--yd-ease), border-color 160ms var(--yd-ease), box-shadow 160ms var(--yd-ease), color 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-switch:hover, #yd-floating-root .yd-floor-trigger:hover, #yd-floating-root .yd-chip:hover { border-color: var(--yd-accent-border); }\n#yd-floating-root .yd-chip:disabled:hover { border-color: var(--yd-border); }\n#yd-floating-root .yd-chip:disabled:active { transform: none; }\n#yd-floating-root .yd-chip.is-active {\n  background: linear-gradient(135deg, color-mix(in srgb, var(--yd-accent) 20%, transparent), color-mix(in srgb, var(--yd-accent) 10%, transparent));\n  border-color: var(--yd-accent); color: var(--yd-accent); font-weight: 600;\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 0 8px var(--yd-glow);\n}\n#yd-floating-root .yd-effort-grid .yd-chip, #yd-floating-root .yd-quick-grid .yd-chip { width: 100%; min-width: 0; text-align: center; padding: 4px; font-size: 11.5px; }\n#yd-floating-root .yd-size-presets { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }\n#yd-floating-root .yd-size-presets .yd-chip { width: 100%; min-width: 0; padding: 4px 6px; font-size: 11.5px; }\n#yd-floating-root .yd-size-custom-row { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }\n#yd-floating-root .yd-size-field { display: inline-flex; align-items: center; gap: 4px; flex: 1; min-width: 0; }\n#yd-floating-root .yd-size-field-lbl { font-size: 11px; color: var(--yd-muted); white-space: nowrap; flex-shrink: 0; }\n#yd-floating-root .yd-size-field .yd-num-input { flex: 1; min-width: 0; width: 100%; text-align: center; }\n#yd-floating-root .yd-size-sep, #yd-floating-root .yd-size-unit { font-size: 11px; color: var(--yd-muted); flex-shrink: 0; }\n#yd-floating-root .yd-swatches { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n#yd-floating-root .yd-swatch { width: 22px; height: 22px; border-radius: 50%; padding: 0; cursor: pointer; border: 1.5px solid color-mix(in srgb, var(--yd-fg) 24%, transparent); transition: transform 180ms var(--yd-ease), border-color 180ms ease, box-shadow 180ms ease; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12), 0 1px 3px rgba(0,0,0,0.24); }\n#yd-floating-root .yd-swatch:hover, #yd-floating-root .yd-color-wrap:hover { transform: scale(1.08); }\n#yd-floating-root .yd-swatch:active { transform: scale(0.95); }\n#yd-floating-root .yd-swatch.is-active { border: 2px solid var(--yd-fg); transform: scale(1.06); box-shadow: 0 0 8px var(--yd-glow); }\n#yd-floating-root .yd-color-wrap { position: relative; width: 22px; height: 22px; border-radius: 50%; overflow: hidden; border: 1.5px solid var(--yd-border); display: inline-flex; align-items: center; justify-content: center; background: conic-gradient(#d46b94, #c69352, #59a985, #3b9eff, #9575d8, #d46b94); cursor: pointer; transition: transform 180ms var(--yd-ease); }\n#yd-floating-root .yd-color-wrap.is-active { border: 2px solid var(--yd-fg); transform: scale(1.06); }\n#yd-floating-root .yd-color-input { position: absolute; inset: -4px; width: 34px; height: 34px; opacity: 0; cursor: pointer; border: none; padding: 0; }\n#yd-floating-root .yd-param-card { display: flex; flex-direction: column; gap: 7px; padding: 9px 11px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); min-width: 0; }\n#yd-floating-root .yd-param-slider-wrap { display: flex; align-items: center; gap: 8px; }\n#yd-floating-root .yd-range {\n  flex: 1; min-width: 0; height: 4px; margin: 0; cursor: pointer; border-radius: 999px; -webkit-appearance: none; appearance: none; accent-color: var(--yd-accent); filter: none;\n  background: linear-gradient(to right, var(--yd-accent) var(--yd-pct, 50%), color-mix(in srgb, var(--yd-fg) 14%, transparent) var(--yd-pct, 50%));\n}\n#yd-floating-root .yd-range:hover { filter: none; }\n#yd-floating-root .yd-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 13px; height: 13px; border-radius: 50%; background: var(--yd-accent); border: 2px solid var(--yd-bg); box-shadow: 0 1px 4px rgba(0,0,0,0.34); cursor: pointer; transition: transform 140ms ease; }\n#yd-floating-root .yd-range::-webkit-slider-thumb:hover { transform: scale(1.12); }\n#yd-floating-root .yd-range::-moz-range-thumb { width: 13px; height: 13px; border-radius: 50%; background: var(--yd-accent); border: 2px solid var(--yd-bg); box-shadow: 0 1px 4px rgba(0,0,0,0.34); cursor: pointer; }\n#yd-floating-root .yd-num-input { width: 78px; height: 26px; margin: 0; padding: 2px 6px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 11.5px; text-align: right; outline: none; font-variant-numeric: tabular-nums; transition: border-color 160ms ease; }\n#yd-floating-root .yd-input:focus, #yd-floating-root .yd-textarea:focus, #yd-floating-root .yd-select:focus, #yd-floating-root .yd-num-input:focus, #yd-floating-root .yd-rx-param-input:focus, #yd-floating-root .yd-floor-option.is-selected.is-active, #yd-floating-root .yd-chip.is-active:disabled:hover { border-color: var(--yd-accent); }\n#yd-floating-root .yd-param-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 8px; }\n#yd-floating-root .yd-param-field { display: flex; align-items: center; justify-content: space-between; gap: 5px; }\n#yd-floating-root .yd-param-field .yd-param-label { font-size: 11px; font-weight: 500; opacity: 0.84; }\n#yd-floating-root .yd-param-field .yd-num-input { width: 64px; }\n#yd-floating-root .yd-toast {\n  position: fixed; left: 50vw; top: calc(100vh - 20px); top: calc(100dvh - 20px); z-index: 10099; width: max-content; max-width: calc(100vw - 24px);\n  display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; font-size: 11.5px; line-height: 1.4;\n  padding: 7px 12px; border-radius: var(--yd-radius-lg); border: 1px solid var(--yd-glass-border);\n  background: var(--yd-modal-bg); color: var(--yd-fg); box-shadow: var(--yd-glass-shadow), 0 0 14px var(--yd-glow);\n  backdrop-filter: var(--yd-glass-blur); -webkit-backdrop-filter: var(--yd-glass-blur);\n  opacity: 0; visibility: hidden; pointer-events: none; transform: translate(-50%, calc(-100% + 8px)) scale(0.97);\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 200ms;\n}\n#yd-floating-root .yd-toast.is-error { border-color: var(--yd-danger-border); background: color-mix(in srgb, var(--yd-bg) 92%, var(--yd-danger)); color: var(--yd-danger); }\n#yd-floating-root .yd-toast.is-warn { border-color: var(--yd-warn-border); background: color-mix(in srgb, var(--yd-bg) 92%, var(--yd-warn)); color: var(--yd-fg); }\n#yd-floating-root .yd-toast.show { opacity: 1; visibility: visible; transform: translate(-50%, -100%) scale(1); transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 0s; }\n#yd-floating-root .yd-toast.show.has-action { pointer-events: auto; }\n#yd-floating-root .yd-toast-msg { min-width: 0; word-break: break-word; }\n#yd-floating-root .yd-toast-action { flex-shrink: 0; border: 1px solid currentColor; background: color-mix(in srgb, currentColor 14%, transparent); color: inherit; border-radius: var(--yd-radius-sm); padding: 2px 8px; font-size: 11px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 160ms var(--yd-ease); }\n#yd-floating-root .yd-toast-action:hover { background: color-mix(in srgb, currentColor 24%, transparent); }\n#yd-floating-root .yd-pill:focus-visible,\n#yd-floating-root .yd-ver-badge:focus-visible,\n#yd-floating-root .yd-tab:focus-visible,\n#yd-floating-root .yd-chip:focus-visible,\n#yd-floating-root .yd-icon-btn:focus-visible,\n#yd-floating-root .yd-help-btn:focus-visible,\n#yd-floating-root .yd-help-close:focus-visible,\n#yd-floating-root .yd-mini-link:focus-visible,\n#yd-floating-root .yd-pref-item:focus-visible,\n#yd-floating-root .yd-btn-sm:focus-visible,\n#yd-floating-root .yd-btn-secondary:focus-visible,\n#yd-floating-root .yd-btn-primary:focus-visible,\n#yd-floating-root .yd-btn-danger:focus-visible,\n#yd-floating-root .yd-check-item input[type=\"checkbox\"]:focus-visible,\n#yd-floating-root .yd-swatch:focus-visible,\n#yd-floating-root .yd-color-wrap:focus-within,\n#yd-floating-root .yd-mem-filter-btn:focus-visible,\n#yd-floating-root .yd-mem-mode-btn:focus-visible,\n#yd-floating-root .yd-mem-banner-link:focus-visible,\n#yd-floating-root .yd-mem-check:focus-visible,\n#yd-floating-root .yd-toast-action:focus-visible,\n#yd-floating-root .yd-floor-trigger:focus-visible,\n#yd-floating-root .yd-floor-option:focus-visible,\n#yd-floating-root .yd-scheme-handle:focus-visible,\n#yd-floating-root .yd-scheme-select:focus-visible,\n#yd-floating-root .yd-scheme-icon-btn:focus-visible,\n#yd-floating-root .yd-scheme-cat-head:focus-visible,\n#yd-floating-root .yd-scheme-field-select:focus-visible,\n#yd-floating-root .yd-scheme-param-select:focus-visible,\n#yd-floating-root .yd-range:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 2px; }\n@media (min-width: 768px) {\n  #yd-floating-root .yd-drawer { width: min(var(--yd-drawer-w, 420px), calc(100vw - 24px)); height: min(var(--yd-drawer-h, 620px), calc(100dvh - 32px)); }\n  #yd-floating-root .yd-scheme-sheet { max-width: min(calc(100% - 24px), 520px); }\n}\n@media (max-width: 600px) {\n  #yd-floating-root .yd-drawer { width: calc(100vw - 16px); }\n  #yd-floating-root .yd-toast { top: calc(100vh - 14px); top: calc(100dvh - 14px); max-width: calc(100vw - 20px); }\n  #yd-floating-root .yd-modal-backdrop { padding: 10px; }\n  #yd-floating-root .yd-modal { max-height: calc(100dvh - 20px); }\n  #yd-floating-root .yd-icon-action { width: 32px; height: 32px; }\n  #yd-floating-root .yd-rx-row-actions, #yd-floating-root .yd-mem-card-actions { gap: 6px; }\n  #yd-floating-root .yd-switch { width: 36px; height: 22px; }\n  #yd-floating-root .yd-switch-thumb { width: 14px; height: 14px; }\n  #yd-floating-root .yd-switch.is-checked .yd-switch-thumb { transform: translateX(16px); }\n  #yd-floating-root .yd-swatch, #yd-floating-root .yd-color-wrap { width: 26px; height: 26px; }\n  #yd-floating-root .yd-chip { min-height: 32px; padding: 6px 10px; }\n  #yd-floating-root .yd-tab { min-height: 32px; padding: 7px 2px; font-size: 11px; }\n  #yd-floating-root .yd-icon-btn { min-height: 28px; padding: 0 10px; }\n  #yd-floating-root .yd-icon-btn.is-icon-only { width: 28px; height: 28px; padding: 0; }\n  #yd-floating-root .yd-input { height: 32px; font-size: 16px; }\n  #yd-floating-root .yd-textarea { font-size: 16px; }\n  #yd-floating-root .yd-select { height: 32px; font-size: 16px; line-height: 30px; }\n  #yd-floating-root .yd-pref-row-inline > .yd-select, #yd-floating-root .yd-select.yd-pref-inline-select { width: auto; min-width: 124px; max-width: 48%; height: 32px; font-size: 16px; line-height: 30px; }\n  #yd-floating-root .yd-floor-trigger { height: auto; min-height: 32px; }\n  #yd-floating-root .yd-floor-search { height: 34px; font-size: 16px; }\n  #yd-floating-root .yd-floor-option { min-height: 36px; padding: 6px 8px; }\n  #yd-floating-root .yd-floor-list { max-height: 180px; }\n  #yd-floating-root .yd-num-input { width: 98px; height: 30px; font-size: 16px; }\n  #yd-floating-root .yd-size-field .yd-num-input { height: 30px; font-size: 16px; }\n  #yd-floating-root .yd-param-field .yd-num-input { width: 72px; }\n  #yd-floating-root .yd-rx-param-input { width: 68px; height: 30px; font-size: 16px; }\n  #yd-floating-root .yd-mem-filter-btn { min-height: 28px; padding: 4px 10px; }\n  #yd-floating-root .yd-mem-mode-btn { min-height: 30px; }\n  #yd-floating-root .yd-mem-search-input { height: 32px; font-size: 16px; }\n  #yd-floating-root .yd-mem-filter-select { flex-basis: 116px; width: 116px; height: 32px; font-size: 16px; line-height: 30px; }\n  #yd-floating-root .yd-mem-kw-pill { min-height: 24px; padding: 2px 8px; }\n  #yd-floating-root .yd-mem-banner-link { min-height: 28px; display: inline-flex; align-items: center; }\n  #yd-floating-root .yd-mem-floor-row-add { width: 28px; height: 28px; font-size: 15px; }\n  #yd-floating-root .yd-mem-check { width: 17px; height: 17px; min-width: 17px; min-height: 17px; }\n  #yd-floating-root .yd-check-item input[type=\"checkbox\"] { width: 17px; height: 17px; min-width: 17px; min-height: 17px; }\n  #yd-floating-root .yd-mini-link { min-height: 28px; padding: 3px 9px; display: inline-flex; align-items: center; }\n  #yd-floating-root .yd-ver-badge { min-height: 24px; padding: 2px 4px; }\n  #yd-floating-root .yd-btn-sm, #yd-floating-root .yd-btn-secondary, #yd-floating-root .yd-btn-primary, #yd-floating-root .yd-btn-danger { height: 32px; padding: 0 12px; }\n  #yd-floating-root .yd-body { padding: 10px 12px 18px; }\n  #yd-floating-root .yd-content-stage.has-fab .yd-body { padding-bottom: 58px; }\n  #yd-floating-root .yd-scheme-handle { width: 36px; height: 36px; }\n  #yd-floating-root .yd-scheme-icon-btn { height: 32px; }\n  #yd-floating-root .yd-btn-primary.yd-scheme-apply-btn { height: 32px; padding: 0 12px; }\n  #yd-floating-root .yd-select.yd-scheme-select { height: 32px; font-size: 16px; line-height: 30px; }\n  #yd-floating-root .yd-select.yd-scheme-field-select { height: 30px; font-size: 16px; line-height: 28px; }\n  #yd-floating-root .yd-select.yd-scheme-param-select { height: 30px; font-size: 16px; width: 108px; line-height: 28px; }\n  #yd-floating-root .yd-num-input.yd-scheme-param-num { height: 30px; width: 88px; font-size: 16px; }\n  #yd-floating-root .yd-scheme-single-row { grid-template-columns: 74px minmax(0, 1fr); }\n  #yd-floating-root .yd-scheme-multi-grid { padding-left: 88px; }\n  #yd-floating-root .yd-pref-item { min-height: 38px; padding: 10px 12px; }\n  #yd-floating-root .yd-help-btn { width: 26px; height: 26px; font-size: 12px; }\n  #yd-floating-root .yd-help-close { width: 26px; height: 26px; font-size: 16px; }\n}\n@media (max-width: 390px) {\n  #yd-floating-root .yd-tabs { padding: 0 6px; gap: 1px; }\n  #yd-floating-root .yd-param-grid2 { grid-template-columns: 1fr; }\n  #yd-floating-root .yd-param-field .yd-num-input { width: 88px; }\n  #yd-floating-root .yd-pref-row-inline.yd-pref-select-row { flex-wrap: wrap; }\n  #yd-floating-root .yd-pref-row-inline.yd-pref-select-row > .yd-select, #yd-floating-root .yd-select.yd-pref-inline-select { width: 100%; max-width: 100%; }\n}\n@media (prefers-reduced-motion: reduce) {\n  #yd-floating-root .yd-pill-orbit, #yd-floating-root .yd-pill-sparkle path, #yd-floating-root .yd-pill-update-dot::after, #yd-floating-root .yd-body.is-entering > .yd-sec, #yd-floating-root .yd-body.is-entering > .yd-cat-group, #yd-floating-root .yd-modal, #yd-floating-root .yd-help-popover { animation: none !important; }\n  #yd-floating-root * { transition-duration: 0.01ms !important; }\n  #yd-floating-root .yd-drawer, #yd-floating-root.is-open .yd-pill, #yd-floating-root .yd-drawer.is-scheme-open .yd-scheme-handle, #yd-floating-root .yd-scheme-handle:hover, #yd-floating-root .yd-scheme-handle:active, #yd-floating-root .yd-scheme-handle.is-dragging, #yd-floating-root .yd-pill:hover, #yd-floating-root .yd-pill:active, #yd-floating-root .yd-pill.is-dragging, #yd-floating-root .yd-icon-btn:active, #yd-floating-root .yd-btn-secondary:active:not(:disabled), #yd-floating-root .yd-chip:active, #yd-floating-root .yd-icon-action:active, #yd-floating-root .yd-swatch, #yd-floating-root .yd-swatch:hover, #yd-floating-root .yd-swatch:active, #yd-floating-root .yd-swatch.is-active, #yd-floating-root .yd-color-wrap:hover, #yd-floating-root .yd-color-wrap.is-active, #yd-floating-root .yd-range::-webkit-slider-thumb:hover { transform: none !important; }\n  #yd-floating-root .yd-scheme-sheet { transform: translate(-50%, -50%) !important; }\n  #yd-floating-root .yd-toast { transform: translate(-50%, -100%) !important; }\n}";
  var CARD_CSS_TEXT = ":root {\n  --yd-card-bg: rgba(23, 23, 28, 0.95);\n  --yd-card-surface: rgba(238, 233, 242, 0.055);\n  --yd-card-fg: #eee9f2;\n  --yd-card-muted: #b2aeb6;\n  --yd-card-border: rgba(238, 233, 242, 0.16);\n  --yd-card-accent: #c69352;\n  --yd-card-accent-fg: #16131a;\n  --yd-card-accent-soft: rgba(198, 147, 82, 0.14);\n}\n\n.yd-card,\n.custom-yd-card {\n  margin: 0.65em 0 0.85em 0;\n  border: 1px solid var(--yd-card-border);\n  border-radius: 12px;\n  background: var(--yd-card-bg);\n  color: var(--yd-card-fg);\n  overflow: hidden;\n  font-family: var(--mainFontFamily, \"PingFang SC\", \"Microsoft YaHei\", sans-serif);\n  font-size: 0.92em;\n  line-height: 1.7;\n  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.16);\n}\n.yd-card,\n.custom-yd-card,\n.yd-fold-bar,\n.custom-yd-fold-bar,\n.yd-fold-body,\n.custom-yd-fold-body,\n.yd-scene-card,\n.custom-yd-scene-card,\n.yd-scene-badge,\n.custom-yd-scene-badge,\n.yd-scene-text,\n.custom-yd-scene-text,\n.yd-note-op-list,\n.yd-note-op-item,\n.yd-note-op-tag,\n.yd-note-op-text,\n.yd-note-kw-row,\n.yd-note-kw-pill,\n.yd-opt-controls,\n.yd-opt-modes,\n.yd-mode-btn,\n.yd-opt-list,\n.yd-opt-item,\n.yd-opt-item-top,\n.yd-opt-badge,\n.yd-opt-label,\n.yd-opt-desc,\n.yd-opt-empty,\n.yd-opt-toast {\n  box-sizing: border-box;\n}\n.yd-card ::selection,\n.custom-yd-card ::selection {\n  background: var(--yd-card-accent);\n  color: var(--yd-card-accent-fg);\n}\n\n.yd-think-box,\n.custom-yd-think-box { margin: 0.65em 0 0.95em 0; }\n.yd-recap-box,\n.custom-yd-recap-box { margin: 0.65em 0 0.9em 0; font-size: 0.93em; line-height: 1.72; }\n.yd-opt-box,\n.custom-yd-opt-box { position: relative; }\n.yd-opt-box .yd-fold-bar,\n.custom-yd-opt-box .custom-yd-fold-bar { flex-wrap: wrap; }\n\n.yd-fold-bar,\n.custom-yd-fold-bar {\n  list-style: none;\n  cursor: pointer;\n  padding: 9px 13px;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  background: linear-gradient(180deg, var(--yd-card-accent-soft), var(--yd-card-surface));\n  user-select: none;\n  transition: background 0.2s ease;\n}\n.yd-fold-bar::-webkit-details-marker,\n.custom-yd-fold-bar::-webkit-details-marker,\n.yd-fold-bar::marker,\n.custom-yd-fold-bar::marker {\n  display: none;\n  content: \"\";\n}\n.yd-fold-bar:hover,\n.custom-yd-fold-bar:hover {\n  background: linear-gradient(180deg, color-mix(in srgb, var(--yd-card-accent) 22%, transparent), var(--yd-card-surface));\n}\n\n.yd-fold-dot,\n.custom-yd-fold-dot {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  flex-shrink: 0;\n  background: var(--yd-card-accent);\n}\n\n.yd-fold-title,\n.custom-yd-fold-title {\n  font-weight: 600;\n  color: var(--yd-card-accent);\n  letter-spacing: 0.03em;\n  font-size: 0.93em;\n}\n\n.yd-fold-arrow,\n.custom-yd-fold-arrow {\n  margin-left: auto;\n  display: inline-flex !important;\n  align-items: center;\n  justify-content: center;\n  color: var(--yd-card-muted);\n  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), color 0.2s ease;\n}\n.yd-fold-default-btn {\n  margin-left: auto;\n  padding: 2px 7px;\n  border-radius: 6px;\n  font-size: 0.75em;\n  line-height: 1.4;\n  font-family: inherit;\n  cursor: pointer;\n  border: 1px solid var(--yd-card-border);\n  background: transparent;\n  color: var(--yd-card-muted);\n  opacity: 0.72;\n  flex-shrink: 0;\n  transition: opacity 0.16s ease, color 0.16s ease, border-color 0.16s ease, background 0.16s ease;\n}\n.yd-fold-bar:hover .yd-fold-default-btn,\n.custom-yd-fold-bar:hover .yd-fold-default-btn,\n.yd-fold-default-btn:hover,\n.yd-fold-default-btn:focus-visible {\n  opacity: 1;\n}\n.yd-fold-default-btn:hover {\n  color: var(--yd-card-fg);\n  border-color: color-mix(in srgb, var(--yd-card-accent) 44%, transparent);\n  background: var(--yd-card-accent-soft);\n}\n.yd-fold-default-btn.is-open {\n  color: var(--yd-card-accent);\n  border-color: color-mix(in srgb, var(--yd-card-accent) 36%, transparent);\n  background: var(--yd-card-accent-soft);\n}\n.yd-fold-default-btn:focus-visible {\n  outline: 1.5px solid var(--yd-card-accent);\n  outline-offset: 2px;\n}\n.yd-fold-default-btn + .yd-fold-arrow,\n.yd-fold-default-btn + .custom-yd-fold-arrow {\n  margin-left: 0;\n}\n.yd-fold-box[open] .yd-fold-arrow,\n.custom-yd-fold-box[open] .custom-yd-fold-arrow {\n  transform: rotate(180deg);\n  color: var(--yd-card-accent);\n}\nhtml[data-yd-fold-notes=\"0\"] .yd-notes-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-body,\nhtml[data-yd-fold-notes=\"0\"] .custom-yd-notes-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-body,\nhtml[data-yd-fold-summary=\"0\"] .yd-summary-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-body,\nhtml[data-yd-fold-summary=\"0\"] .custom-yd-summary-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-body,\nhtml[data-yd-fold-recap=\"0\"] .yd-recap-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-body,\nhtml[data-yd-fold-recap=\"0\"] .custom-yd-recap-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-body,\nhtml[data-yd-fold-options=\"0\"] .yd-opt-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-body,\nhtml[data-yd-fold-options=\"0\"] .custom-yd-opt-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-body {\n  display: none;\n}\nhtml[data-yd-fold-notes=\"0\"] .yd-notes-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-arrow,\nhtml[data-yd-fold-notes=\"0\"] .custom-yd-notes-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-arrow,\nhtml[data-yd-fold-summary=\"0\"] .yd-summary-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-arrow,\nhtml[data-yd-fold-summary=\"0\"] .custom-yd-summary-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-arrow,\nhtml[data-yd-fold-recap=\"0\"] .yd-recap-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-arrow,\nhtml[data-yd-fold-recap=\"0\"] .custom-yd-recap-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-arrow,\nhtml[data-yd-fold-options=\"0\"] .yd-opt-box:not([data-yd-fold-enhanced=\"1\"]) .yd-fold-arrow,\nhtml[data-yd-fold-options=\"0\"] .custom-yd-opt-box:not([data-yd-fold-enhanced=\"1\"]) .custom-yd-fold-arrow {\n  transform: none;\n  color: var(--yd-card-muted);\n}\n\n.yd-fold-body,\n.custom-yd-fold-body {\n  padding: 11px 14px 13px 14px;\n  border-top: 1px solid var(--yd-card-border);\n  white-space: normal;\n  word-break: break-word;\n  line-height: 1.72;\n}\n.yd-think-body,\n.custom-yd-think-body,\n.yd-recap-body,\n.custom-yd-recap-body {\n  overflow-y: auto;\n  overscroll-behavior: contain;\n}\n.yd-think-body,\n.custom-yd-think-body {\n  max-height: 360px;\n}\n.yd-recap-body,\n.custom-yd-recap-body {\n  max-height: 520px;\n}\n.yd-think-body::-webkit-scrollbar,\n.custom-yd-think-body::-webkit-scrollbar,\n.yd-recap-body::-webkit-scrollbar,\n.custom-yd-recap-body::-webkit-scrollbar {\n  width: 3px;\n}\n.yd-think-body::-webkit-scrollbar-track,\n.custom-yd-think-body::-webkit-scrollbar-track,\n.yd-recap-body::-webkit-scrollbar-track,\n.custom-yd-recap-body::-webkit-scrollbar-track {\n  background: transparent;\n  margin: 5px 0;\n}\n.yd-think-body::-webkit-scrollbar-thumb,\n.custom-yd-think-body::-webkit-scrollbar-thumb,\n.yd-recap-body::-webkit-scrollbar-thumb,\n.custom-yd-recap-body::-webkit-scrollbar-thumb {\n  background: transparent;\n  border-radius: 999px;\n}\n.yd-think-body.is-scrolling::-webkit-scrollbar-thumb,\n.custom-yd-think-body.is-scrolling::-webkit-scrollbar-thumb,\n.yd-recap-body.is-scrolling::-webkit-scrollbar-thumb,\n.custom-yd-recap-body.is-scrolling::-webkit-scrollbar-thumb {\n  background: color-mix(in srgb, var(--yd-card-accent) 48%, transparent);\n}\n.yd-think-body::-webkit-scrollbar-thumb:hover,\n.custom-yd-think-body::-webkit-scrollbar-thumb:hover,\n.yd-recap-body::-webkit-scrollbar-thumb:hover,\n.custom-yd-recap-body::-webkit-scrollbar-thumb:hover,\n.yd-think-body::-webkit-scrollbar-thumb:active,\n.custom-yd-think-body::-webkit-scrollbar-thumb:active,\n.yd-recap-body::-webkit-scrollbar-thumb:active,\n.custom-yd-recap-body::-webkit-scrollbar-thumb:active {\n  background: var(--yd-card-accent);\n}\n.yd-think-body::-webkit-scrollbar-button,\n.custom-yd-think-body::-webkit-scrollbar-button,\n.yd-recap-body::-webkit-scrollbar-button,\n.custom-yd-recap-body::-webkit-scrollbar-button {\n  display: none;\n  height: 0;\n  width: 0;\n}\n\n.yd-fold-body p,\n.custom-yd-fold-body p {\n  margin: 0.34em 0;\n}\n.yd-fold-body p:empty,\n.custom-yd-fold-body p:empty,\n.yd-fold-body br + br,\n.custom-yd-fold-body br + br,\n.yd-fold-body > br:first-child,\n.custom-yd-fold-body > br:first-child,\n.yd-fold-body > br:last-child,\n.custom-yd-fold-body > br:last-child {\n  display: none;\n}\n.yd-fold-body ul,\n.custom-yd-fold-body ul,\n.yd-fold-body ol,\n.custom-yd-fold-body ol {\n  margin: 0.3em 0;\n  padding-left: 1.35em;\n}\n.yd-fold-body li,\n.custom-yd-fold-body li {\n  margin: 0.17em 0;\n}\n.yd-fold-body li p,\n.custom-yd-fold-body li p {\n  margin: 0;\n}\n.yd-fold-body h1,\n.custom-yd-fold-body h1,\n.yd-fold-body h2,\n.custom-yd-fold-body h2,\n.yd-fold-body h3,\n.custom-yd-fold-body h3,\n.yd-fold-body h4,\n.custom-yd-fold-body h4 {\n  margin: 0.45em 0 0.22em 0;\n  font-size: 0.98em;\n  font-weight: 600;\n  line-height: 1.45;\n}\n.yd-fold-body blockquote,\n.custom-yd-fold-body blockquote {\n  margin: 0.35em 0;\n  padding-left: 0.75em;\n  border-left: 2px solid color-mix(in srgb, var(--yd-card-accent) 48%, transparent);\n  color: var(--yd-card-muted);\n}\n.yd-fold-body hr,\n.custom-yd-fold-body hr {\n  margin: 0.5em 0;\n  border: none;\n  border-top: 1px solid var(--yd-card-border);\n}\n.yd-fold-body > :first-child,\n.custom-yd-fold-body > :first-child {\n  margin-top: 0;\n}\n.yd-fold-body > :last-child,\n.custom-yd-fold-body > :last-child {\n  margin-bottom: 0;\n}\n\n.yd-scene-card,\n.custom-yd-scene-card {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  margin: 0.45em 0 0.85em 0;\n  padding: 7px 12px;\n  background: linear-gradient(90deg, var(--yd-card-accent-soft), transparent 70%), var(--yd-card-bg);\n  font-size: 0.86em;\n  line-height: 1.5;\n}\n.yd-scene-badge,\n.custom-yd-scene-badge {\n  flex-shrink: 0;\n  font-size: 0.78em;\n  font-weight: 600;\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--yd-card-accent-soft);\n  color: var(--yd-card-accent);\n  border: 1px solid color-mix(in srgb, var(--yd-card-accent) 34%, transparent);\n  letter-spacing: 0.03em;\n}\n.yd-scene-text,\n.custom-yd-scene-text {\n  min-width: 0;\n  word-break: break-word;\n}\n.yd-scene-text.is-segmented,\n.custom-yd-scene-text.is-segmented {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 0 7px;\n}\n.yd-scene-seg {\n  min-width: 0;\n  word-break: break-word;\n}\n.yd-scene-sep {\n  display: inline-block;\n  width: 1px;\n  height: 0.85em;\n  background: var(--yd-card-border);\n  flex-shrink: 0;\n}\n\n.yd-note-op-list {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n}\n.yd-note-op-item {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n  padding: 6px 9px;\n  border-radius: 8px;\n  border: 1px solid var(--yd-card-border);\n  background: var(--yd-card-surface);\n}\n.yd-note-op-tag {\n  display: inline-block;\n  padding: 0.05em 0.45em;\n  border-radius: 4px;\n  font-size: 0.8em;\n  font-weight: 700;\n  line-height: 1.4;\n  background: var(--yd-card-accent-soft);\n  color: var(--yd-card-accent);\n  border: 1px solid color-mix(in srgb, var(--yd-card-accent) 42%, transparent);\n}\n.yd-note-op-tag.is-edit {\n  background: transparent;\n  color: var(--yd-card-accent);\n  border-color: color-mix(in srgb, var(--yd-card-accent) 48%, transparent);\n}\n.yd-note-op-tag.is-delete,\n.yd-note-op-tag.is-archive {\n  background: transparent;\n  color: var(--yd-card-muted);\n  border-color: var(--yd-card-border);\n}\n.yd-note-op-text {\n  width: 100%;\n  white-space: pre-line;\n  word-break: break-word;\n}\n.yd-note-kw-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  margin-bottom: 5px;\n}\n.yd-note-op-item .yd-note-kw-row {\n  margin-bottom: 0;\n}\n.yd-note-kw-pill {\n  display: inline-block;\n  padding: 0.04em 0.48em;\n  border-radius: 999px;\n  font-size: 0.78em;\n  font-weight: 500;\n  line-height: 1.45;\n  color: var(--yd-card-accent);\n  background: var(--yd-card-accent-soft);\n  border: 1px solid color-mix(in srgb, var(--yd-card-accent) 30%, transparent);\n}\n\n.yd-opt-controls {\n  margin-left: auto;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex-shrink: 0;\n}\n.yd-opt-controls .yd-fold-default-btn,\n.yd-opt-controls .yd-fold-arrow,\n.yd-opt-controls .custom-yd-fold-arrow {\n  margin-left: 0;\n}\n.yd-opt-modes {\n  margin-left: 2px;\n  display: inline-flex;\n  padding: 2px;\n  border-radius: 8px;\n  background: var(--yd-card-surface);\n  border: 1px solid var(--yd-card-border);\n  gap: 2px;\n  flex-shrink: 0;\n}\n.yd-mode-btn {\n  background: transparent;\n  border: none;\n  color: var(--yd-card-muted);\n  font-size: 0.78em;\n  line-height: 1.35;\n  padding: 3px 9px;\n  border-radius: 6px;\n  cursor: pointer;\n  font-family: inherit;\n  transition: color 0.16s ease, background 0.16s ease;\n}\n.yd-mode-btn:hover {\n  color: var(--yd-card-fg);\n  background: var(--yd-card-accent-soft);\n}\n.yd-mode-btn.active {\n  background: var(--yd-card-accent);\n  color: var(--yd-card-accent-fg);\n  font-weight: 600;\n}\n.yd-mode-btn:active {\n  transform: scale(0.97);\n}\n.yd-opt-body,\n.custom-yd-opt-body {\n  padding: 11px 13px 12px 13px;\n}\n.yd-opt-list {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));\n  gap: 8px;\n}\n.yd-opt-item {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 5px;\n  width: 100%;\n  text-align: left;\n  background: var(--yd-card-surface);\n  border: 1px solid var(--yd-card-border);\n  border-radius: 9px;\n  padding: 9px 11px;\n  color: var(--yd-card-fg);\n  font-size: 0.91em;\n  line-height: 1.56;\n  cursor: pointer;\n  transition: transform 0.14s ease, background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;\n  font-family: inherit;\n}\n.yd-opt-item:focus-visible,\n.yd-mode-btn:focus-visible {\n  outline: 1.5px solid var(--yd-card-accent);\n  outline-offset: 2px;\n}\n.yd-opt-item:hover {\n  background: var(--yd-card-accent-soft);\n  border-color: color-mix(in srgb, var(--yd-card-accent) 48%, transparent);\n  box-shadow: 0 2px 8px var(--yd-card-accent-soft);\n}\n.yd-opt-item:active {\n  transform: scale(0.988);\n}\n.yd-opt-item.is-picked {\n  border-color: var(--yd-card-accent);\n  background: var(--yd-card-accent-soft);\n}\n.yd-opt-item-top {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  width: 100%;\n  flex-wrap: wrap;\n}\n.yd-opt-badge {\n  flex-shrink: 0;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 20px;\n  height: 20px;\n  padding: 0 6px;\n  border-radius: 6px;\n  background: var(--yd-card-accent-soft);\n  color: var(--yd-card-accent);\n  font-size: 0.8em;\n  font-weight: 700;\n}\n.yd-opt-label {\n  font-weight: 600;\n  font-size: 0.9em;\n  color: var(--yd-card-accent);\n  word-break: break-word;\n}\n.yd-opt-desc {\n  width: 100%;\n  white-space: pre-line;\n  word-break: break-word;\n  color: var(--yd-card-fg);\n}\n.yd-opt-empty {\n  grid-column: 1 / -1;\n  padding: 8px 10px;\n  border-radius: 6px;\n  border: 1px dashed var(--yd-card-border);\n  font-size: 0.91em;\n  color: var(--yd-card-muted);\n}\n.yd-opt-toast {\n  position: absolute;\n  left: 50%;\n  bottom: 10px;\n  z-index: 20;\n  width: max-content;\n  max-width: calc(100% - 20px);\n  padding: 6px 12px;\n  border-radius: 9px;\n  border: 1px solid color-mix(in srgb, var(--yd-card-accent) 48%, transparent);\n  background: var(--yd-card-bg);\n  color: var(--yd-card-fg);\n  font-size: 0.8em;\n  line-height: 1.4;\n  word-break: break-word;\n  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);\n  opacity: 0;\n  visibility: hidden;\n  pointer-events: none;\n  transform: translate(-50%, 6px) scale(0.97);\n  transition: opacity 0.18s cubic-bezier(0.22, 1, 0.36, 1), transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0.2s;\n}\n.yd-opt-toast.show {\n  opacity: 1;\n  visibility: visible;\n  transform: translate(-50%, 0) scale(1);\n  transition-delay: 0s;\n}\n\n@media (max-width: 600px) {\n  .yd-fold-bar,\n.custom-yd-fold-bar {\n    padding: 8px 11px;\n    gap: 7px;\n  }\n  .yd-fold-default-btn {\n    opacity: 0.92;\n    padding: 2px 6px;\n    font-size: 0.73em;\n  }\n  .yd-fold-body,\n.custom-yd-fold-body {\n    padding: 10px 12px 11px 12px;\n  }\n  .yd-opt-body,\n.custom-yd-opt-body {\n    padding: 9px 10px 10px 10px;\n  }\n  .yd-opt-list {\n    grid-template-columns: 1fr;\n  }\n  .yd-mode-btn {\n    padding: 4px 9px;\n  }\n  .yd-think-body,\n.custom-yd-think-body { max-height: 280px; }\n  .yd-recap-body,\n.custom-yd-recap-body { max-height: 360px; }\n  .yd-scene-card,\n.custom-yd-scene-card {\n    padding: 6px 10px;\n    gap: 7px;\n    font-size: 0.84em;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .yd-fold-arrow,\n.custom-yd-fold-arrow,\n.yd-fold-bar,\n.custom-yd-fold-bar,\n.yd-fold-default-btn,\n.yd-mode-btn,\n.yd-opt-item,\n.yd-opt-toast {\n    transition: none;\n  }\n}";
  var OPTIONS_MODE_STORAGE_KEY = "yd_assistant_options_mode_v1";
  var OPTIONS_FOLD_STORAGE_KEY = "yd_assistant_options_fold_v1";
  var cachedPrefsRaw = null;
  var cachedPrefsObj = null;
  function getHostWin() {
    try {
      if (window.parent && window.parent !== window && window.parent.document) {
        return window.parent;
      }
    } catch (e) {
    }
    return window;
  }
  function getHostDoc() {
    const hw = getHostWin();
    return hw && hw.document ? hw.document : document;
  }
  function resolveHostGlobal(name) {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    return window[name] || th && th[name] || hw && hw[name] || null;
  }
  function resolvePresetApi() {
    const getPreset = resolveHostGlobal("getPreset");
    const updatePresetWith = resolveHostGlobal("updatePresetWith");
    if (!getPreset || !updatePresetWith) return null;
    return {
      getPreset,
      updatePresetWith,
      replacePreset: resolveHostGlobal("replacePreset"),
      getLoadedPresetName: resolveHostGlobal("getLoadedPresetName")
    };
  }
  function resolveRegexApi() {
    const getTavernRegexes = resolveHostGlobal("getTavernRegexes");
    const updateTavernRegexesWith = resolveHostGlobal("updateTavernRegexesWith");
    if (!getTavernRegexes || !updateTavernRegexesWith) return null;
    return {
      getTavernRegexes,
      updateTavernRegexesWith
    };
  }
  function resolveGlobalVarsApi() {
    const getVariables = resolveHostGlobal("getVariables");
    const updateVariablesWith = resolveHostGlobal("updateVariablesWith");
    if (!getVariables || !updateVariablesWith) return null;
    const insertOrAssignVariables = resolveHostGlobal("insertOrAssignVariables");
    return {
      getVariables,
      updateVariablesWith,
      insertOrAssignVariables: typeof insertOrAssignVariables === "function" ? insertOrAssignVariables : null
    };
  }
  function resolveChatVarsApi() {
    return resolveGlobalVarsApi();
  }
  async function patchChatVariables(chatVarsApi, patchFn) {
    await Promise.resolve(chatVarsApi.updateVariablesWith(function(vars) {
      const next = vars && typeof vars === "object" && !Array.isArray(vars) ? vars : {};
      patchFn(next);
      return next;
    }, { type: "chat" }));
  }
  async function patchChatVariablesObject(chatVarsApi, patchObj) {
    if (typeof chatVarsApi.insertOrAssignVariables === "function") {
      await Promise.resolve(chatVarsApi.insertOrAssignVariables(patchObj, { type: "chat" }));
      return;
    }
    await patchChatVariables(chatVarsApi, function(vars) {
      Object.assign(vars, patchObj);
    });
  }
  function readChatNotesStoreSafe() {
    const chatVarsApi = resolveChatVarsApi();
    if (!chatVarsApi) {
      return {
        ok: false,
        sessionOpen: false,
        chatId: null,
        error: "未检测到会话变量接口，请确认已启用酒馆助手",
        store: createEmptyNotesStore()
      };
    }
    const chatState = resolveActiveChatId();
    if (chatState.known && !chatState.chatId) {
      return {
        ok: true,
        sessionOpen: false,
        chatId: null,
        error: "",
        store: createEmptyNotesStore()
      };
    }
    try {
      const vars = chatVarsApi.getVariables({ type: "chat" });
      const raw = vars && typeof vars === "object" && !Array.isArray(vars) ? vars[NOTES_STORE_VAR] : null;
      return {
        ok: true,
        sessionOpen: true,
        chatId: chatState.chatId,
        error: "",
        store: normalizeNotesStore(raw)
      };
    } catch (err) {
      return {
        ok: false,
        sessionOpen: chatState.known,
        chatId: chatState.chatId,
        error: "读取笔记失败：" + (err && err.message ? err.message : String(err)),
        store: createEmptyNotesStore()
      };
    }
  }
  async function writeChatNotesStoreAndPrompt(nextStore, notesEnabled) {
    const chatVarsApi = resolveChatVarsApi();
    if (!chatVarsApi) throw new Error("未检测到会话变量接口，请确认已启用酒馆助手");
    const cleanStore = normalizeNotesStore(nextStore);
    const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore).text : "";
    const patchObj = {};
    patchObj[NOTES_STORE_VAR] = cleanStore;
    patchObj[NOTES_PROMPT_VAR] = promptText;
    await patchChatVariablesObject(chatVarsApi, patchObj);
    return { store: cleanStore, promptText };
  }
  async function syncChatNotesPromptVar(store, notesEnabled) {
    const chatVarsApi = resolveChatVarsApi();
    if (!chatVarsApi) return "";
    const cleanStore = normalizeNotesStore(store);
    const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore).text : "";
    const patchObj = {};
    patchObj[NOTES_PROMPT_VAR] = promptText;
    await patchChatVariablesObject(chatVarsApi, patchObj);
    return promptText;
  }
  function resolveGenerateRawApi() {
    const generateRaw = resolveHostGlobal("generateRaw");
    return typeof generateRaw === "function" ? generateRaw : null;
  }
  function resolveScriptButtonsApi() {
    const getButtonEvent = resolveHostGlobal("getButtonEvent");
    const appendInexistentScriptButtons = resolveHostGlobal("appendInexistentScriptButtons");
    const eventOn = resolveHostGlobal("eventOn");
    return {
      getButtonEvent: typeof getButtonEvent === "function" ? getButtonEvent : null,
      appendInexistentScriptButtons: typeof appendInexistentScriptButtons === "function" ? appendInexistentScriptButtons : null,
      eventOn: typeof eventOn === "function" ? eventOn : null
    };
  }
  function resolveActiveChatId() {
    const st = resolveHostGlobal("SillyTavern");
    if (st && typeof st.getContext === "function") {
      try {
        const stCtx = st.getContext();
        if (stCtx && typeof stCtx === "object" && "chatId" in stCtx) {
          const val = stCtx.chatId;
          const trimmed = typeof val === "string" ? val.trim() : val === null || val === void 0 ? "" : String(val).trim();
          return { known: true, chatId: trimmed || null };
        }
      } catch (e) {
      }
    }
    return { known: false, chatId: null };
  }
  function resolveBuiltinCopyText() {
    try {
      const b = resolveHostGlobal("builtin");
      return b && typeof b.copyText === "function" ? b.copyText : null;
    } catch (e) {
      return null;
    }
  }
  function readHostVersions() {
    let stVersion = "";
    let thVersion = "";
    try {
      const fn = resolveHostGlobal("getTavernVersion");
      if (typeof fn === "function") {
        const v = fn();
        if (v !== null && v !== void 0) stVersion = String(v).trim();
      }
    } catch (e) {
    }
    try {
      const fn = resolveHostGlobal("getTavernHelperVersion");
      if (typeof fn === "function") {
        const v = fn();
        if (v !== null && v !== void 0) thVersion = String(v).trim();
      }
    } catch (e) {
    }
    return { stVersion, thVersion };
  }
  function readPresetRegexPermissionState(loadedPresetName) {
    const presetName = String(loadedPresetName || "").trim();
    let charRegexEnabled = null;
    try {
      const charFn = resolveHostGlobal("isCharacterTavernRegexesEnabled");
      if (typeof charFn === "function") charRegexEnabled = Boolean(charFn());
    } catch (e) {
    }
    if (!presetName) {
      return { known: false, presetName: "", allowed: true, charRegexEnabled };
    }
    try {
      const st = resolveHostGlobal("SillyTavern");
      const stCtx = st && typeof st.getContext === "function" ? st.getContext() : null;
      const allowedMap = stCtx && stCtx.extensionSettings && stCtx.extensionSettings.preset_allowed_regex;
      const openaiAllowed = allowedMap && allowedMap.openai;
      if (Array.isArray(openaiAllowed)) {
        return {
          known: true,
          presetName,
          allowed: openaiAllowed.indexOf(presetName) !== -1,
          charRegexEnabled
        };
      }
    } catch (e) {
    }
    return { known: false, presetName, allowed: true, charRegexEnabled };
  }
  function resolveFormatRegexStringApi() {
    const fn = resolveHostGlobal("formatAsTavernRegexedString");
    return typeof fn === "function" ? fn : null;
  }
  function resolvePresetImportApi() {
    const importRawPreset = resolveHostGlobal("importRawPreset");
    const loadPreset = resolveHostGlobal("loadPreset");
    return {
      importRawPreset: typeof importRawPreset === "function" ? importRawPreset : null,
      loadPreset: typeof loadPreset === "function" ? loadPreset : null
    };
  }
  function resolveConnectionManagerContext() {
    try {
      const hw = getHostWin();
      const st = hw && hw.SillyTavern || window.SillyTavern || null;
      const stCtx = st && typeof st.getContext === "function" ? st.getContext() : null;
      if (!stCtx || typeof stCtx !== "object") {
        return { stCtx: null, service: null, disabled: false, reason: "未检测到 SillyTavern 上下文" };
      }
      const ext = stCtx.extensionSettings && typeof stCtx.extensionSettings === "object" ? stCtx.extensionSettings : null;
      const disabledList = ext && Array.isArray(ext.disabledExtensions) ? ext.disabledExtensions : [];
      const disabled = disabledList.indexOf("connection-manager") !== -1;
      const service = stCtx.ConnectionManagerRequestService || null;
      if (disabled) {
        return { stCtx, service: null, disabled: true, reason: "连接管理器扩展已禁用" };
      }
      if (!service || typeof service !== "object") {
        return { stCtx, service: null, disabled: false, reason: "未检测到 ConnectionManagerRequestService" };
      }
      return { stCtx, service, disabled: false, reason: "" };
    } catch (e) {
      return { stCtx: null, service: null, disabled: false, reason: e && e.message ? e.message : String(e) };
    }
  }
  function resolveVolumeGenHelpers() {
    const getModelList = resolveHostGlobal("getModelList");
    const stopGenerationById = resolveHostGlobal("stopGenerationById");
    return {
      getConnectionProfiles: function() {
        const cm = resolveConnectionManagerContext();
        if (!cm.stCtx || cm.disabled) {
          return { available: false, reason: cm.reason, profiles: [] };
        }
        let list = [];
        let usedSupportedApi = false;
        if (cm.service && typeof cm.service.getSupportedProfiles === "function") {
          try {
            const res = cm.service.getSupportedProfiles();
            if (Array.isArray(res)) {
              list = res;
              usedSupportedApi = true;
            }
          } catch (e) {
            usedSupportedApi = false;
          }
        }
        if (!usedSupportedApi) {
          try {
            const ext = cm.stCtx.extensionSettings;
            const rawProfiles = ext && ext.connectionManager && Array.isArray(ext.connectionManager.profiles) ? ext.connectionManager.profiles : [];
            list = rawProfiles.filter(function(p) {
              return p && typeof p === "object" && String(p.id || "").trim() && String(p.name || "").trim() && String(p.api || "").trim();
            });
          } catch (e) {
          }
        }
        const mapped = list.map(function(p) {
          return {
            id: String(p && p.id || "").trim(),
            name: String(p && p.name || "").trim(),
            api: String(p && p.api || "").trim(),
            model: String(p && p.model || "").trim(),
            preset: String(p && p.preset || "").trim()
          };
        }).filter(function(p) {
          return Boolean(p.id && p.name);
        }).sort(function(a, b) {
          return a.name.localeCompare(b.name);
        });
        const canSend = Boolean(cm.service && typeof cm.service.sendRequest === "function");
        return {
          available: canSend,
          reason: canSend ? "" : cm.reason || "未检测到 ConnectionManagerRequestService",
          profiles: mapped
        };
      },
      hasProfileService: function() {
        const cm = resolveConnectionManagerContext();
        return Boolean(cm.service && typeof cm.service.sendRequest === "function");
      },
      getModelList: typeof getModelList === "function" ? getModelList : null,
      stopGenerationById: typeof stopGenerationById === "function" ? stopGenerationById : null
    };
  }
  async function executeVolumeSummaryGeneration(reqPayload, apiCfg, options) {
    const opts = options && typeof options === "object" ? options : {};
    const cfg = normalizeVolumeApiConfig(apiCfg);
    if (cfg.mode === "profile") {
      const cm = resolveConnectionManagerContext();
      if (!cm.service || typeof cm.service.sendRequest !== "function") {
        throw new Error("当前环境未检测到酒馆连接管理器（ConnectionManagerRequestService），请确认已启用 Connection Manager 扩展");
      }
      const profReq = buildVolumeProfileRequest(cfg, reqPayload);
      let effectiveMaxTokens = profReq.maxTokens;
      if (effectiveMaxTokens === void 0) {
        let profileObj = null;
        if (typeof cm.service.getProfile === "function") {
          try {
            profileObj = cm.service.getProfile(profReq.profileId);
          } catch (e) {
          }
        }
        if (!(profileObj && profileObj.preset)) {
          const ccMax = cm.stCtx && cm.stCtx.chatCompletionSettings && Number(cm.stCtx.chatCompletionSettings.openai_max_tokens);
          effectiveMaxTokens = isFinite(ccMax) && ccMax >= 1 ? Math.floor(ccMax) : 4096;
        }
      }
      const hw = getHostWin();
      const AbortCtor = typeof AbortController === "function" ? AbortController : hw && hw.AbortController;
      const abortCtrl = typeof AbortCtor === "function" ? new AbortCtor() : null;
      if (abortCtrl && typeof opts.onRegisterCancel === "function") {
        opts.onRegisterCancel(function() {
          try {
            abortCtrl.abort();
          } catch (e) {
          }
        });
      }
      const res = await cm.service.sendRequest(
        profReq.profileId,
        profReq.messages,
        effectiveMaxTokens,
        {
          stream: false,
          signal: abortCtrl ? abortCtrl.signal : null,
          extractData: true,
          includePreset: true
        },
        profReq.overridePayload
      );
      const text = typeof res === "string" ? res : res && typeof res.content === "string" ? res.content : "";
      return String(text || "").trim();
    }
    const genApi = resolveGenerateRawApi();
    if (!genApi) {
      throw new Error("当前环境未检测到 TavernHelper.generateRaw API");
    }
    const payload = Object.assign({}, reqPayload);
    if (opts.generationId) {
      payload.generation_id = opts.generationId;
      if (typeof opts.onRegisterCancel === "function") {
        opts.onRegisterCancel(function() {
          const helpers = resolveVolumeGenHelpers();
          if (helpers.stopGenerationById) {
            try {
              helpers.stopGenerationById(opts.generationId);
            } catch (e) {
            }
          }
        });
      }
    }
    const rawRes = await Promise.resolve(genApi(payload));
    return (typeof rawRes === "string" ? rawRes : String(rawRes || "")).trim();
  }
  function resolveChatMessagesApi() {
    const getChatMessages = resolveHostGlobal("getChatMessages");
    const setChatMessages = resolveHostGlobal("setChatMessages");
    if (!getChatMessages || !setChatMessages) return null;
    const createChatMessages = resolveHostGlobal("createChatMessages");
    const deleteChatMessages = resolveHostGlobal("deleteChatMessages");
    return {
      getLastMessageId: resolveHostGlobal("getLastMessageId"),
      getChatMessages,
      setChatMessages,
      createChatMessages: typeof createChatMessages === "function" ? createChatMessages : null,
      deleteChatMessages: typeof deleteChatMessages === "function" ? deleteChatMessages : null
    };
  }
  function resolveHostEventsApi() {
    const eventOn = resolveHostGlobal("eventOn");
    const tavernEvents = resolveHostGlobal("tavern_events");
    if (typeof eventOn !== "function" || !tavernEvents || typeof tavernEvents !== "object") {
      return null;
    }
    const eventEmit = resolveHostGlobal("eventEmit");
    const eventRemoveListener = resolveHostGlobal("eventRemoveListener");
    const eventClearAll = resolveHostGlobal("eventClearAll");
    const iframeEvents = resolveHostGlobal("iframe_events");
    return {
      eventOn,
      eventEmit: typeof eventEmit === "function" ? eventEmit : null,
      eventRemoveListener: typeof eventRemoveListener === "function" ? eventRemoveListener : null,
      eventClearAll: typeof eventClearAll === "function" ? eventClearAll : null,
      tavernEvents,
      iframeEvents: iframeEvents && typeof iframeEvents === "object" ? iframeEvents : null
    };
  }
  function isHostGenerating() {
    try {
      const b = resolveHostGlobal("builtin");
      return Boolean(b && typeof b.duringGenerating === "function" && b.duringGenerating());
    } catch (e) {
      return false;
    }
  }
  function readLatestAssistantMessage(chatApi, targetIdHint) {
    if (!chatApi || typeof chatApi.getChatMessages !== "function") return null;
    try {
      let targetId = typeof targetIdHint === "number" && isFinite(targetIdHint) && targetIdHint >= 0 ? Math.floor(targetIdHint) : null;
      if (targetId === null && typeof chatApi.getLastMessageId === "function") {
        const lastId = chatApi.getLastMessageId();
        if (typeof lastId === "number" && isFinite(lastId) && lastId >= 0) {
          targetId = Math.floor(lastId);
        }
      }
      if (targetId === null) return null;
      const list = chatApi.getChatMessages(targetId + "-" + targetId);
      const msg = Array.isArray(list) ? list[0] : null;
      if (!msg || typeof msg !== "object") return null;
      const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
      if (isUser) return null;
      const msgId = typeof msg.message_id === "number" && isFinite(msg.message_id) ? msg.message_id : targetId;
      const rawText = msg.message !== void 0 ? msg.message : "";
      return {
        messageId: msgId,
        text: typeof rawText === "string" ? rawText : String(rawText || "")
      };
    } catch (e) {
      return null;
    }
  }
  function createDefaultPanelState() {
    return {
      open: false,
      activeTab: "preset",
      xRatio: 0.92,
      yRatio: 0.24,
      schemeSide: "right",
      schemeYRatio: 0.88,
      width: DEFAULT_PANEL_SIZE.width,
      height: DEFAULT_PANEL_SIZE.height,
      collapsedSections: createDefaultCollapsedSections()
    };
  }
  function normalizePanelStateSlice(raw) {
    const parsed = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const collapsed = parsed.collapsedSections && typeof parsed.collapsedSections === "object" && !Array.isArray(parsed.collapsedSections) ? Object.assign({}, parsed.collapsedSections) : createDefaultCollapsedSections();
    const tab = parsed.activeTab;
    const size = normalizePanelSize(parsed.width, parsed.height);
    return {
      open: Boolean(parsed.open),
      activeTab: tab === "params" || tab === "regex" || tab === "memory" || tab === "assistant" ? tab : "preset",
      xRatio: typeof parsed.xRatio === "number" ? clampNumber(parsed.xRatio, 0, 1) : 0.92,
      yRatio: typeof parsed.yRatio === "number" ? clampNumber(parsed.yRatio, 0, 1) : 0.24,
      schemeSide: parsed.schemeSide === "left" ? "left" : "right",
      schemeYRatio: typeof parsed.schemeYRatio === "number" ? clampNumber(parsed.schemeYRatio, 0, 1) : 0.88,
      width: size.width,
      height: size.height,
      collapsedSections: collapsed
    };
  }
  function normalizeCardFoldSlice(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return {
      think: typeof src.think === "boolean" ? src.think : DEFAULT_CARD_FOLD_CONFIG.think,
      notes: typeof src.notes === "boolean" ? src.notes : DEFAULT_CARD_FOLD_CONFIG.notes,
      summary: typeof src.summary === "boolean" ? src.summary : DEFAULT_CARD_FOLD_CONFIG.summary,
      recap: typeof src.recap === "boolean" ? src.recap : DEFAULT_CARD_FOLD_CONFIG.recap,
      options: typeof src.options === "boolean" ? src.options : DEFAULT_CARD_FOLD_CONFIG.options
    };
  }
  function normalizeMemoryPrefsSlice(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return {
      autoVolumeEnabled: typeof src.autoVolumeEnabled === "boolean" ? src.autoVolumeEnabled : DEFAULT_AUTO_VOLUME_ENABLED,
      volumeBatchSize: normalizeVolumeBatchSize(src.volumeBatchSize),
      floorDisplayMode: src.floorDisplayMode === "depth" ? "depth" : DEFAULT_FLOOR_DISPLAY_MODE,
      summaryApi: normalizeVolumeApiConfig(src.summaryApi),
      summaryContext: normalizeVolumeContextConfig(src.summaryContext),
      summaryPrompt: normalizeVolumeSummaryPrompt(src.summaryPrompt)
    };
  }
  function normalizePrefsObject(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const panelAccent = normalizeHex(src.panelAccent) || DEFAULT_PANEL_ACCENT;
    const cardCfg = normalizeCardThemeConfig(src.cardTheme);
    const resolvedTokens = src.cardTheme && src.cardTheme.resolvedTokens && typeof src.cardTheme.resolvedTokens === "object" ? Object.assign({}, src.cardTheme.resolvedTokens) : null;
    const cardTheme = resolvedTokens ? Object.assign({}, cardCfg, { resolvedTokens }) : cardCfg;
    return {
      schemaVersion: PREFS_SCHEMA_VERSION,
      panel: normalizePanelStateSlice(src.panel),
      panelAccent,
      cardTheme,
      cardFold: normalizeCardFoldSlice(src.cardFold),
      autoUpdate: typeof src.autoUpdate === "boolean" ? src.autoUpdate : true,
      pillEdgeTuck: typeof src.pillEdgeTuck === "boolean" ? src.pillEdgeTuck : false,
      lastSeenVersion: typeof src.lastSeenVersion === "string" ? src.lastSeenVersion.trim() : "",
      memory: normalizeMemoryPrefsSlice(src.memory)
    };
  }
  function clonePrefs(p) {
    return {
      schemaVersion: p.schemaVersion,
      panel: Object.assign({}, p.panel, { collapsedSections: Object.assign({}, p.panel.collapsedSections) }),
      panelAccent: p.panelAccent,
      cardTheme: p.cardTheme.resolvedTokens ? Object.assign({}, p.cardTheme, { resolvedTokens: Object.assign({}, p.cardTheme.resolvedTokens) }) : Object.assign({}, p.cardTheme),
      cardFold: normalizeCardFoldSlice(p.cardFold),
      autoUpdate: p.autoUpdate,
      pillEdgeTuck: p.pillEdgeTuck,
      lastSeenVersion: p.lastSeenVersion,
      memory: Object.assign({}, p.memory, {
        summaryApi: Object.assign({}, p.memory.summaryApi),
        summaryContext: Object.assign({}, p.memory.summaryContext),
        summaryPrompt: p.memory.summaryPrompt || ""
      })
    };
  }
  function loadAssistantPrefs() {
    try {
      const raw = getHostWin().localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        if (raw === cachedPrefsRaw && cachedPrefsObj) {
          return clonePrefs(cachedPrefsObj);
        }
        const parsed = JSON.parse(raw);
        const norm = parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.schemaVersion === PREFS_SCHEMA_VERSION ? normalizePrefsObject(parsed) : normalizePrefsObject({});
        cachedPrefsRaw = raw;
        cachedPrefsObj = norm;
        return clonePrefs(norm);
      }
    } catch (e) {
    }
    cachedPrefsRaw = null;
    cachedPrefsObj = null;
    return normalizePrefsObject({});
  }
  function saveAssistantPrefs(prefs) {
    const norm = normalizePrefsObject(prefs);
    const serialized = JSON.stringify(norm);
    try {
      getHostWin().localStorage.setItem(PREFS_STORAGE_KEY, serialized);
      cachedPrefsRaw = serialized;
      cachedPrefsObj = norm;
    } catch (e) {
    }
  }
  function resetAssistantPrefs(keepOpenTab) {
    const prevPrefs = loadAssistantPrefs();
    const preservedSummaryApi = prevPrefs && prevPrefs.memory && prevPrefs.memory.summaryApi ? Object.assign({}, prevPrefs.memory.summaryApi) : void 0;
    const keep = keepOpenTab && typeof keepOpenTab === "object" ? keepOpenTab : {};
    const basePanel = createDefaultPanelState();
    if ("open" in keep) basePanel.open = Boolean(keep.open);
    if (keep.activeTab) basePanel.activeTab = normalizePanelStateSlice({ activeTab: keep.activeTab }).activeTab;
    const resolved = resolveCardThemeTokens(DEFAULT_CARD_THEME_CONFIG, DEFAULT_PANEL_ACCENT);
    const nextPrefs = {
      panel: basePanel,
      panelAccent: DEFAULT_PANEL_ACCENT,
      cardTheme: Object.assign({}, resolved.config, { resolvedTokens: resolved.tokens }),
      cardFold: normalizeCardFoldSlice(DEFAULT_CARD_FOLD_CONFIG),
      autoUpdate: true,
      pillEdgeTuck: false,
      lastSeenVersion: typeof PRESET_VERSION === "string" && !/^__/.test(PRESET_VERSION) ? PRESET_VERSION : "",
      memory: normalizeMemoryPrefsSlice(preservedSummaryApi ? { summaryApi: preservedSummaryApi } : {})
    };
    saveAssistantPrefs(nextPrefs);
    try {
      getHostWin().localStorage.removeItem(OPTIONS_MODE_STORAGE_KEY);
      getHostWin().localStorage.removeItem(OPTIONS_FOLD_STORAGE_KEY);
    } catch (e) {
    }
    return nextPrefs;
  }
  function loadPanelState() {
    return loadAssistantPrefs().panel;
  }
  function savePanelState(state) {
    const prefs = loadAssistantPrefs();
    prefs.panel = state;
    saveAssistantPrefs(prefs);
  }
  function loadPanelAccent() {
    return loadAssistantPrefs().panelAccent || DEFAULT_PANEL_ACCENT;
  }
  function savePanelAccent(hex) {
    const prefs = loadAssistantPrefs();
    const clean = normalizeHex(hex) || DEFAULT_PANEL_ACCENT;
    prefs.panelAccent = clean;
    saveAssistantPrefs(prefs);
    return clean;
  }
  function loadCardTheme() {
    const ct = loadAssistantPrefs().cardTheme;
    return {
      bgHex: ct.bgHex,
      syncAccent: ct.syncAccent,
      customAccentHex: ct.customAccentHex
    };
  }
  function saveCardTheme(cfg, resolvedTokens) {
    const prefs = loadAssistantPrefs();
    const norm = normalizeCardThemeConfig(cfg);
    prefs.cardTheme = resolvedTokens && typeof resolvedTokens === "object" ? Object.assign({}, norm, { resolvedTokens }) : norm;
    saveAssistantPrefs(prefs);
  }
  function loadCardFoldPrefs() {
    return normalizeCardFoldSlice(loadAssistantPrefs().cardFold);
  }
  function saveCardFoldPrefs(patch) {
    const prefs = loadAssistantPrefs();
    prefs.cardFold = normalizeCardFoldSlice(Object.assign({}, prefs.cardFold, patch && typeof patch === "object" ? patch : {}));
    saveAssistantPrefs(prefs);
    return prefs.cardFold;
  }
  function loadOptionsModePref() {
    try {
      const saved = getHostWin().localStorage.getItem(OPTIONS_MODE_STORAGE_KEY);
      if (saved === "send" || saved === "fill") return saved;
    } catch (e) {
    }
    return "fill";
  }
  function saveOptionsModePref(mode) {
    const next = mode === "send" ? "send" : "fill";
    try {
      getHostWin().localStorage.setItem(OPTIONS_MODE_STORAGE_KEY, next);
    } catch (e) {
    }
    return next;
  }
  function loadAutoUpdatePref() {
    return Boolean(loadAssistantPrefs().autoUpdate);
  }
  function saveAutoUpdatePref(enabled) {
    const prefs = loadAssistantPrefs();
    prefs.autoUpdate = Boolean(enabled);
    saveAssistantPrefs(prefs);
  }
  function loadPillEdgeTuckPref() {
    return Boolean(loadAssistantPrefs().pillEdgeTuck);
  }
  function savePillEdgeTuckPref(enabled) {
    const prefs = loadAssistantPrefs();
    prefs.pillEdgeTuck = Boolean(enabled);
    saveAssistantPrefs(prefs);
  }
  function loadLastSeenVersion() {
    return String(loadAssistantPrefs().lastSeenVersion || "").trim();
  }
  function saveLastSeenVersion(ver) {
    const prefs = loadAssistantPrefs();
    prefs.lastSeenVersion = String(ver || "").trim();
    saveAssistantPrefs(prefs);
  }
  function loadMemoryPrefs() {
    return loadAssistantPrefs().memory;
  }
  function flattenWiEntryList(raw) {
    if (typeof raw === "string") {
      const s = raw.trim();
      return s ? [s] : [];
    }
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach(function(entry) {
      if (typeof entry === "string") {
        const s = entry.trim();
        if (s) out.push(s);
      } else if (entry && typeof entry === "object") {
        if (Array.isArray(entry.entries)) {
          const joined = entry.entries.map(function(x) {
            return String(x || "").trim();
          }).filter(Boolean).join("\n");
          if (joined) out.push(joined);
        } else if (typeof entry.content === "string" && entry.content.trim()) {
          out.push(entry.content.trim());
        }
      }
    });
    return out;
  }
  async function collectVolumeHostContext(sourceMessages, contextConfig) {
    const st = resolveHostGlobal("SillyTavern");
    const stCtx = st && typeof st.getContext === "function" ? st.getContext() : null;
    if (!stCtx || typeof stCtx !== "object") {
      throw new Error("未检测到 SillyTavern.getContext() 接口，无法采集总结上下文");
    }
    const ctxCfg = normalizeVolumeContextConfig(contextConfig);
    const out = {
      charDescription: "",
      charPersonality: "",
      scenario: "",
      persona: "",
      examples: "",
      worldInfoBefore: "",
      worldInfoAfter: "",
      worldInfoDepth: [],
      worldInfoAnBefore: [],
      worldInfoAnAfter: [],
      authorNote: ""
    };
    let rawFields = null;
    if ((ctxCfg.charInfo || ctxCfg.persona || ctxCfg.examples || ctxCfg.worldInfo) && typeof stCtx.getCharacterCardFields === "function") {
      try {
        rawFields = stCtx.getCharacterCardFields() || {};
      } catch (e) {
        rawFields = {};
      }
    }
    const safeFields = rawFields || {};
    if (ctxCfg.charInfo) {
      out.charDescription = String(safeFields.description || "").trim();
      out.charPersonality = String(safeFields.personality || "").trim();
      out.scenario = String(safeFields.scenario || "").trim();
    }
    if (ctxCfg.persona) {
      out.persona = String(safeFields.persona || "").trim();
    }
    if (ctxCfg.examples) {
      out.examples = String(safeFields.mesExamples || "").trim();
    }
    if (ctxCfg.authorNote) {
      const rawAn = stCtx.chatMetadata && typeof stCtx.chatMetadata.note_prompt === "string" ? stCtx.chatMetadata.note_prompt : "";
      const expandedAn = rawAn && typeof stCtx.substituteParams === "function" ? stCtx.substituteParams(rawAn) : rawAn;
      out.authorNote = String(expandedAn || "").trim();
    }
    if (ctxCfg.worldInfo && typeof stCtx.getWorldInfoPrompt === "function") {
      const fullTranscript = (Array.isArray(sourceMessages) ? sourceMessages : []).filter(function(m) {
        return m && String(m.text || "").trim();
      }).map(function(m) {
        return "[" + (m.roleLabel || (m.isUser ? "用户" : "故事叙述")) + "]: " + String(m.text || "").trim();
      }).join("\n\n");
      const chatForWI = fullTranscript ? [fullTranscript] : [];
      const rawMaxCtx = Number(stCtx.maxContext || stCtx.chatCompletionSettings && stCtx.chatCompletionSettings.openai_max_context || 0);
      const maxContext = isFinite(rawMaxCtx) && rawMaxCtx > 0 ? Math.floor(rawMaxCtx) : 32768;
      const globalScanData = {
        personaDescription: ctxCfg.persona ? out.persona : "",
        characterDescription: ctxCfg.charInfo ? out.charDescription : "",
        characterPersonality: ctxCfg.charInfo ? out.charPersonality : "",
        characterDepthPrompt: "",
        scenario: ctxCfg.charInfo ? out.scenario : "",
        creatorNotes: ""
      };
      const wiRes = await Promise.resolve(stCtx.getWorldInfoPrompt(chatForWI, maxContext, true, globalScanData));
      if (wiRes && typeof wiRes === "object") {
        out.worldInfoBefore = String(wiRes.worldInfoBefore || "").trim();
        out.worldInfoAfter = String(wiRes.worldInfoAfter || "").trim();
        out.worldInfoDepth = flattenWiEntryList(wiRes.worldInfoDepth);
        out.worldInfoAnBefore = flattenWiEntryList(wiRes.anBefore);
        out.worldInfoAnAfter = flattenWiEntryList(wiRes.anAfter);
      }
    }
    return out;
  }
  function saveMemoryPrefs(patch) {
    const prefs = loadAssistantPrefs();
    prefs.memory = normalizeMemoryPrefsSlice(Object.assign({}, prefs.memory, patch && typeof patch === "object" ? patch : {}));
    saveAssistantPrefs(prefs);
    return prefs.memory;
  }
  function injectStyleElement(hd, elId, cssText) {
    const old = hd.getElementById(elId);
    if (old) old.remove();
    const style = hd.createElement("style");
    style.id = elId;
    style.textContent = cssText;
    (hd.head || hd.documentElement).appendChild(style);
  }
  function ensureStyles(hd) {
    injectStyleElement(hd, STYLE_EL_ID, PANEL_CSS_TEXT);
  }
  function ensureCardStyles(hd) {
    injectStyleElement(hd, CARD_STYLE_EL_ID, CARD_CSS_TEXT);
  }

  // raw_data_cache/ui/panel/app/notes_ops.js
  function createNotesOps(deps) {
    const { store, queues, getUi, onMemoryRefresh } = deps;
    let lastSyncedNotesEnabled = null;
    function isLiveNotesEnabled() {
      const api = resolvePresetApi();
      if (!api || !api.getPreset) return false;
      try {
        const cur = api.getPreset("in_use");
        return isNotesModuleEnabled(cur && cur.prompts);
      } catch (e) {
        return false;
      }
    }
    function getLastSyncedEnabled() {
      return lastSyncedNotesEnabled;
    }
    function syncNotesPromptForActiveChat(presetHint) {
      return queues.enqueueNotes(async function() {
        const loaded = readChatNotesStoreSafe();
        if (!loaded.ok || !loaded.sessionOpen) return;
        const enabled = presetHint ? isNotesModuleEnabled(presetHint.prompts) : isLiveNotesEnabled();
        lastSyncedNotesEnabled = enabled;
        try {
          await syncChatNotesPromptVar(loaded.store, enabled);
        } catch (e) {
        }
      });
    }
    function mutateSessionNotes(updaterFn, opts) {
      const options = opts && typeof opts === "object" ? opts : {};
      let outcome = { ok: false, error: "" };
      return queues.enqueueNotes(async function() {
        const ui = getUi();
        const loaded = readChatNotesStoreSafe();
        if (!loaded.ok) {
          outcome = { ok: false, error: loaded.error || "读取笔记失败" };
          if (ui && ui.showToast) ui.showToast(outcome.error, true);
          return;
        }
        if (!loaded.sessionOpen) {
          outcome = { ok: false, error: "当前未打开聊天会话，操作已取消" };
          if (ui && ui.showToast) ui.showToast(outcome.error, true);
          return;
        }
        if (options.expectedChatId !== void 0 && options.expectedChatId !== null && loaded.chatId !== options.expectedChatId) {
          outcome = { ok: false, error: "聊天会话已切换，操作已取消" };
          if (ui && ui.showToast) ui.showToast(outcome.error, true);
          return;
        }
        const res = updaterFn(loaded.store);
        if (!res || res.ok === false) {
          outcome = res || { ok: false, error: "操作未执行" };
          return;
        }
        const nextStore = res.store || res;
        if (res.unchanged) {
          outcome = res;
          return;
        }
        try {
          const enabled = isLiveNotesEnabled();
          lastSyncedNotesEnabled = enabled;
          await writeChatNotesStoreAndPrompt(nextStore, enabled);
          outcome = res;
          if (onMemoryRefresh) onMemoryRefresh();
          if (options.okToast && ui && ui.showToast) ui.showToast(options.okToast);
        } catch (err) {
          outcome = { ok: false, error: "保存笔记失败：" + (err && err.message ? err.message : String(err)) };
          if (ui && ui.showToast) ui.showToast(outcome.error, true);
        }
      }).then(function() {
        return outcome;
      });
    }
    function queueNotesSettlement(hintId) {
      return queues.enqueueNotes(async function() {
        const enabled = isLiveNotesEnabled();
        if (!enabled) {
          store.runtime.pendingNotesGen = null;
          return;
        }
        const chatApi = resolveChatMessagesApi();
        const target = readLatestAssistantMessage(chatApi, hintId);
        if (!target || !target.text) return;
        const parsed = parseUpdateNotesOps(target.text);
        if (!parsed.hasBlock) return;
        const loaded = readChatNotesStoreSafe();
        if (!loaded.ok || !loaded.sessionOpen) return;
        const settleKey = (loaded.chatId || "") + "::" + target.messageId + "::" + parsed.rawBlock;
        if (settleKey === store.runtime.lastSettledNoteMsgKey) return;
        const pending = store.runtime.pendingNotesGen;
        const snapFloorIds = pending && pending.chatId === loaded.chatId && Array.isArray(pending.sentFloorIds) ? pending.sentFloorIds : renderNotesModuleBlock(loaded.store).sentFloorIds;
        store.runtime.pendingNotesGen = null;
        store.runtime.lastSettledNoteMsgKey = settleKey;
        const res = applyUpdateNotesToStore(loaded.store, snapFloorIds, parsed.ops, { source: "ai" });
        if (!res.changed && res.blockedCount === 0) return;
        try {
          await writeChatNotesStoreAndPrompt(res.store, enabled);
          if (onMemoryRefresh) onMemoryRefresh();
          const ui = getUi();
          if (res.blockedCount > 0 && ui && ui.showToast) {
            ui.showToast("已拦截 " + res.blockedCount + " 条对锁定笔记的改动");
          }
        } catch (e) {
        }
      });
    }
    return {
      isLiveNotesEnabled,
      getLastSyncedEnabled,
      syncNotesPromptForActiveChat,
      mutateSessionNotes,
      queueNotesSettlement
    };
  }

  // raw_data_cache/ui/panel/app/volume_ops.js
  function createVolumeOps(deps) {
    const { store, queues, getUi, onMemoryRefresh } = deps;
    function readPresetMemoryDepth(preset) {
      const regexApi = resolveRegexApi();
      let liveList = [];
      if (regexApi && regexApi.getTavernRegexes) {
        try {
          const res = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
          if (Array.isArray(res)) liveList = res;
        } catch (e) {
        }
      }
      const presetScripts = preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts) ? preset.extensions.regex_scripts : [];
      const normalized = normalizeRegexList(liveList.length ? liveList : presetScripts);
      return resolveSummaryDepthConfig(normalized).memoryDepth;
    }
    function loadAllChatMessagesWithSwipesSafe(chatApi) {
      if (!chatApi || !chatApi.getChatMessages) return null;
      try {
        const lastId = chatApi.getLastMessageId ? chatApi.getLastMessageId() : -1;
        if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) return [];
        const res = chatApi.getChatMessages("0-" + lastId, { include_swipes: true });
        return Array.isArray(res) ? res : [];
      } catch (e) {
        return null;
      }
    }
    function loadAllChatMessagesPlainSafe(chatApi) {
      if (!chatApi || !chatApi.getChatMessages) return null;
      try {
        const lastId = chatApi.getLastMessageId ? chatApi.getLastMessageId() : -1;
        if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) return [];
        const res = chatApi.getChatMessages("0-" + lastId);
        return Array.isArray(res) ? res : [];
      } catch (e) {
        return null;
      }
    }
    function commitVolumeOperation(taskFn) {
      return queues.runVolumeOp(async function() {
        let outcome;
        try {
          outcome = await taskFn();
        } catch (err) {
          outcome = { ok: false, error: "总结操作失败：" + (err && err.message ? err.message : String(err)) };
        }
        const ui = getUi();
        if (outcome && outcome.ok === false && outcome.error && !store.isCleaned() && ui && ui.showToast) {
          ui.showToast(outcome.error, true);
        }
        return outcome || { ok: false, error: "操作未执行" };
      });
    }
    function commitNewVolumeFloor(params) {
      const p = params && typeof params === "object" ? params : {};
      return commitVolumeOperation(async function() {
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.createChatMessages) {
          return { ok: false, error: "未检测到酒馆助手 createChatMessages 接口，请确认版本" };
        }
        const chatState = resolveActiveChatId();
        if (chatState.known && !chatState.chatId) {
          return { ok: false, error: "当前未打开聊天会话，操作已取消" };
        }
        if (p.expectedChatId !== void 0 && p.expectedChatId !== null && chatState.known && chatState.chatId !== p.expectedChatId) {
          return { ok: false, error: "聊天会话已切换，操作已取消" };
        }
        const plainMsgs = loadAllChatMessagesPlainSafe(chatApi);
        if (!Array.isArray(plainMsgs) || !plainMsgs.length) {
          return { ok: false, error: "读取聊天记录失败或当前无消息" };
        }
        const scan = scanChatVolumes(plainMsgs);
        const volId = generateVolumeId(scan.volumes);
        const cleanTitle = String(p.title || "").replace(/[\r\n]+/g, " ").trim() || "第 " + scan.nextVolumeSeq + " 卷";
        const formattedMsg = formatVolumeRecapMessage(cleanTitle, p.text, p.keywords);
        let targetIds;
        if (Array.isArray(p.targetFingerprints) && p.targetFingerprints.length > 0) {
          const resolved = resolveAnchoredVolumeTargets(plainMsgs, p.targetFingerprints);
          if (!resolved.ok) {
            return { ok: false, error: resolved.error };
          }
          targetIds = resolved.targetIds;
        } else if (Array.isArray(p.targetMessageIds) && p.targetMessageIds.length > 0) {
          targetIds = p.targetMessageIds.slice().sort(function(a, b) {
            return a - b;
          });
        } else {
          targetIds = plainMsgs.filter(function(m, idx) {
            if (!m || isVolumeMessage(m) || isMessageHiddenFlag(m)) return false;
            const mid = typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : idx;
            return mid >= p.startFloor && mid <= p.endFloor;
          }).map(function(m, idx) {
            return typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : idx;
          });
        }
        const insertBefore = targetIds.length > 0 ? targetIds[targetIds.length - 1] + 1 : Math.floor(Number(p.endFloor) || 0) + 1;
        const shouldHide = p.hideFloors !== false;
        const hiddenRollback = [];
        const markUpdates = [];
        if (targetIds.length > 0) {
          const swipeMsgs = loadAllChatMessagesWithSwipesSafe(chatApi) || [];
          const swipeById = {};
          swipeMsgs.forEach(function(sm, idx) {
            const mid = sm && typeof sm.message_id === "number" && isFinite(sm.message_id) ? Math.floor(sm.message_id) : idx;
            swipeById[mid] = sm;
          });
          const plainById = {};
          plainMsgs.forEach(function(pm, idx) {
            const mid = pm && typeof pm.message_id === "number" && isFinite(pm.message_id) ? Math.floor(pm.message_id) : idx;
            plainById[mid] = pm;
          });
          targetIds.forEach(function(tid) {
            const srcMsg = swipeById[tid] || plainById[tid];
            if (!srcMsg || isVolumeMessage(srcMsg)) return;
            const prevHidden = Boolean(plainById[tid] && (plainById[tid].is_hidden || plainById[tid].is_system));
            if (prevHidden) return;
            const prevCoverId = getMessageVolumeCoverId(srcMsg);
            const upd = buildSwipeExtraUpdatePayload(srcMsg, function(info) {
              info[VOLUME_COVER_EXTRA_KEY] = volId;
            }, shouldHide ? true : prevHidden);
            if (upd) {
              markUpdates.push(upd);
              const revert = buildSwipeExtraUpdatePayload(srcMsg, function(info) {
                if (prevCoverId) {
                  info[VOLUME_COVER_EXTRA_KEY] = prevCoverId;
                } else {
                  delete info[VOLUME_COVER_EXTRA_KEY];
                }
              }, prevHidden);
              if (revert) hiddenRollback.push(revert);
            }
          });
        }
        store.beginSelfUpdate();
        try {
          if (markUpdates.length > 0) {
            await Promise.resolve(chatApi.setChatMessages(markUpdates, { refresh: "none" }));
          }
          const extraObj = {};
          extraObj[VOLUME_EXTRA_KEY] = { id: volId, title: cleanTitle, isVolume: true };
          try {
            await Promise.resolve(chatApi.createChatMessages([{
              role: "assistant",
              name: VOLUME_MSG_NAME,
              message: formattedMsg,
              is_hidden: false,
              extra: extraObj
            }], { insert_before: insertBefore, refresh: "all" }));
          } catch (insertErr) {
            if (hiddenRollback.length > 0) {
              try {
                await Promise.resolve(chatApi.setChatMessages(hiddenRollback, { refresh: "none" }));
              } catch (e) {
              }
            }
            throw insertErr;
          }
        } finally {
          store.endSelfUpdate();
        }
        if (onMemoryRefresh) onMemoryRefresh();
        const ui = getUi();
        if (!store.isCleaned() && ui && ui.showToast) {
          ui.showToast(p.okToast || "已插入「" + cleanTitle + "」总结楼层" + (shouldHide && markUpdates.length > 0 ? "，并隐藏 " + markUpdates.length + " 条原楼层" : ""));
        }
        return { ok: true, id: volId, title: cleanTitle, hiddenCount: shouldHide ? markUpdates.length : 0 };
      });
    }
    function queueAutoVolumeCheck() {
      if (isHostGenerating()) return Promise.resolve();
      return queues.runAutoVolume(async function() {
        if (isHostGenerating()) return;
        const api = resolvePresetApi();
        let curPreset = null;
        try {
          curPreset = api && api.getPreset ? api.getPreset("in_use") : null;
        } catch (e) {
        }
        if (!isVolumesModuleEnabled(curPreset && curPreset.prompts)) return;
        const memPrefs = loadMemoryPrefs();
        if (!memPrefs.autoVolumeEnabled) return;
        const chatApi = resolveChatMessagesApi();
        const apiCfg = normalizeVolumeApiConfig(memPrefs.summaryApi);
        const canGenerate = apiCfg.mode === "profile" ? resolveVolumeGenHelpers().hasProfileService() : Boolean(resolveGenerateRawApi());
        if (!chatApi || !chatApi.createChatMessages || !canGenerate) return;
        const chatState = resolveActiveChatId();
        if (chatState.known && !chatState.chatId) return;
        const plainMsgs = loadAllChatMessagesPlainSafe(chatApi);
        if (!Array.isArray(plainMsgs) || !plainMsgs.length) return;
        const keepRawFloors = readPresetMemoryDepth(curPreset);
        const plan = computeAutoVolumeBatch(plainMsgs, keepRawFloors, memPrefs.volumeBatchSize);
        if (!plan.shouldTrigger) return;
        const targetIds = plan.targetFloors.map(function(f) {
          return f.messageId;
        });
        const targetSet = {};
        targetIds.forEach(function(id) {
          targetSet[id] = true;
        });
        const pickedMsgs = plainMsgs.filter(function(m, idx) {
          const mid = m && typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : idx;
          return Boolean(targetSet[mid]);
        });
        const targetFingerprints = pickedMsgs.map(function(m, idx) {
          return buildMessageFingerprint(m, idx);
        });
        let srcMsgs = [];
        try {
          srcMsgs = extractVolumeSourceMessages(pickedMsgs, plan.startFloor, plan.endFloor);
        } catch (e) {
          return;
        }
        if (!srcMsgs.length) return;
        const snapChatId = chatState.chatId;
        const ui = getUi();
        if (ui && ui.showToast) ui.showToast("正在后台自动总结「" + plan.title + "」（" + targetIds.length + " 层）…");
        try {
          if (isHostGenerating()) return;
          const hostContext = await collectVolumeHostContext(srcMsgs, memPrefs.summaryContext);
          if (store.isCleaned() || isHostGenerating()) return;
          const reqPayload = Object.assign({}, buildVolumeSummaryPrompt(srcMsgs, {
            historyVolumes: plan.historyVolumes,
            contextConfig: memPrefs.summaryContext,
            hostContext,
            summaryPrompt: memPrefs.summaryPrompt,
            apiConfig: memPrefs.summaryApi
          }), {
            should_silence: true
          });
          const outText = await executeVolumeSummaryGeneration(reqPayload, memPrefs.summaryApi);
          if (store.isCleaned()) return;
          const curChat = resolveActiveChatId();
          if (snapChatId !== null && curChat.known && curChat.chatId !== snapChatId) {
            if (ui && ui.showToast) ui.showToast("聊天已切换，自动总结结果已丢弃");
            return;
          }
          if (!outText) {
            if (ui && ui.showToast) ui.showToast("自动总结返回为空，未隐藏原楼层", true);
            return;
          }
          const latestApi = resolvePresetApi();
          const latestPreset = latestApi && latestApi.getPreset ? latestApi.getPreset("in_use") : curPreset;
          if (!isVolumesModuleEnabled(latestPreset && latestPreset.prompts) || !loadMemoryPrefs().autoVolumeEnabled) {
            return;
          }
          const verifyMsgs = loadAllChatMessagesPlainSafe(chatApi) || [];
          const verifyScan = scanChatVolumes(verifyMsgs);
          const stillEligible = {};
          verifyScan.unrolledFloors.forEach(function(f) {
            stillEligible[f.messageId] = true;
          });
          const safeTargetIds = targetIds.filter(function(id) {
            return Boolean(stillEligible[id]);
          });
          if (!safeTargetIds.length) return;
          await commitNewVolumeFloor({
            title: plan.title,
            startFloor: safeTargetIds[0],
            endFloor: safeTargetIds[safeTargetIds.length - 1],
            targetMessageIds: safeTargetIds,
            targetFingerprints: targetFingerprints.filter(function(fp) {
              return safeTargetIds.indexOf(fp.messageId) !== -1;
            }),
            text: extractRecapInnerText(outText),
            hideFloors: true,
            expectedChatId: snapChatId,
            okToast: "已自动总结「" + plan.title + "」，隐藏 " + safeTargetIds.length + " 条原楼层"
          });
        } catch (err) {
          const uiErr = getUi();
          if (!store.isCleaned() && uiErr && uiErr.showToast) {
            uiErr.showToast("自动总结失败：" + (err && err.message ? err.message : String(err)), true);
          }
        }
      });
    }
    return {
      readPresetMemoryDepth,
      commitVolumeOperation,
      commitNewVolumeFloor,
      queueAutoVolumeCheck
    };
  }

  // raw_data_cache/ui/panel/tabs/assistant.js
  function createAssistantTab(ctx) {
    const { hd, body } = ctx;
    const { ICON_SPECS, createStrokeIcon, showToast, renderSection, openConfirmModal, copyTextToClipboard } = ctx.ui;
    const { applyFactoryReset, applyPanelAccent, getPanelSize, applyPanelSize, isAutoUpdateEnabled, setAutoUpdateEnabled, isPillEdgeTuckEnabled, setPillEdgeTuckEnabled, refreshCardTheme, getCurrentBaseVerTag, getUpdateState, runInitialUpdateCheck, runDownloadPresetUpdate, openReleaseNotice } = ctx;
    let assistantView = null;
    function findSwatchName(items, hex) {
      const clean = normalizeHex(hex);
      if (!clean) return "";
      const match = (items || []).find(function(sw) {
        return sw.hex === clean;
      });
      return match ? match.name : "";
    }
    function formatColorValue(items, hex) {
      const clean = normalizeHex(hex) || "";
      const name = findSwatchName(items, clean);
      return name ? name + " · " + clean : "自定义 · " + clean;
    }
    function resolveCompactUpdateDesc(btnState, baseVerLabel) {
      const baseTag = formatVerTag(baseVerLabel || PRESET_VERSION);
      if (!btnState) return "";
      if (btnState.phase === "latest") return "已是最新版本";
      if (btnState.phase === "checking") return "正在连接更新源...";
      if (btnState.phase === "downloading") return "正在获取新版预设...";
      if (btnState.phase === "update") {
        const txt = String(btnState.statusText || "");
        const prefix = "当前版本：" + baseTag + " · ";
        return txt.indexOf(prefix) === 0 ? txt.slice(prefix.length) : txt;
      }
      if (btnState.phase === "error") return "暂未连接更新源，可点击右侧重新检查";
      return "可点击右侧检查是否有新版本";
    }
    function syncPanelAccentControls(view, accentHex) {
      if (!view) return;
      const accent = normalizeHex(accentHex) || "";
      const isPresetColor = COLOR_SWATCHES.some(function(sw) {
        return sw.hex === accent;
      });
      COLOR_SWATCHES.forEach(function(sw) {
        view.swatches[sw.hex].classList.toggle("is-active", accent === sw.hex);
      });
      view.customWrap.classList.toggle("is-active", !isPresetColor);
      if (view.colorInput.value !== accent) {
        view.colorInput.value = accent;
      }
      view.panelHexEl.textContent = formatColorValue(COLOR_SWATCHES, accent);
    }
    function syncPillTuckSwitch(view) {
      if (!view) return;
      const tuckOn = isPillEdgeTuckEnabled();
      view.pillTuckSwitch.classList.toggle("is-checked", tuckOn);
      view.pillTuckSwitch.setAttribute("aria-checked", String(tuckOn));
    }
    function syncPanelSizeControls(view, size) {
      if (!view || !view.sizeValEl) return;
      const norm = size ? normalizePanelSize(size.width, size.height) : getPanelSize();
      const hit = findPanelSizePreset(norm.width, norm.height);
      view.sizeValEl.textContent = (hit ? hit.label : "自定义") + " · " + norm.width + " × " + norm.height;
      PANEL_SIZE_PRESETS.forEach(function(preset) {
        const btn = view.sizePresetBtns[preset.id];
        if (!btn) return;
        const active = Boolean(hit && hit.id === preset.id);
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      const wStr = String(norm.width);
      const hStr = String(norm.height);
      if (view.sizeWidthInput && hd.activeElement !== view.sizeWidthInput && view.sizeWidthInput.value !== wStr) {
        view.sizeWidthInput.value = wStr;
      }
      if (view.sizeHeightInput && hd.activeElement !== view.sizeHeightInput && view.sizeHeightInput.value !== hStr) {
        view.sizeHeightInput.value = hStr;
      }
    }
    function syncCardAppearanceControls(view, resolved) {
      if (!view || !resolved) return;
      const cfg = resolved.config || loadCardTheme();
      const isPresetBg = CARD_BG_SWATCHES.some(function(sw) {
        return sw.hex === cfg.bgHex;
      });
      Object.keys(view.cardBgSwatches).forEach(function(hex) {
        view.cardBgSwatches[hex].classList.toggle("is-active", cfg.bgHex === hex);
      });
      view.cardBgCustomWrap.classList.toggle("is-active", !isPresetBg);
      if (view.cardBgInput.value !== cfg.bgHex) {
        view.cardBgInput.value = cfg.bgHex;
      }
      view.cardBgValueEl.textContent = formatColorValue(CARD_BG_SWATCHES, cfg.bgHex);
      const syncOn = Boolean(cfg.syncAccent);
      view.cardSyncSwitch.classList.toggle("is-checked", syncOn);
      view.cardSyncSwitch.setAttribute("aria-checked", String(syncOn));
      view.cardAccentRow.style.display = syncOn ? "none" : "";
      if (!syncOn) {
        const isPresetAccent = COLOR_SWATCHES.some(function(sw) {
          return sw.hex === cfg.customAccentHex;
        });
        Object.keys(view.cardAccentSwatches).forEach(function(hex) {
          view.cardAccentSwatches[hex].classList.toggle("is-active", cfg.customAccentHex === hex);
        });
        view.cardAccentCustomWrap.classList.toggle("is-active", !isPresetAccent);
        if (view.cardAccentInput.value !== cfg.customAccentHex) {
          view.cardAccentInput.value = cfg.customAccentHex;
        }
      }
    }
    function syncAssistantUpdateControls(view, baseVerLabel) {
      if (!view) return;
      const upd = getUpdateState();
      const btnState = resolveUpdateButtonState(upd.updateCheckResult, {
        isCheckingUpdate: upd.isCheckingUpdate,
        isDownloadingUpdate: upd.isDownloadingUpdate,
        baseVerLabel,
        canImportPreset: Boolean(resolvePresetImportApi().importRawPreset)
      });
      const baseTag = formatVerTag(baseVerLabel || PRESET_VERSION);
      view.verTitleEl.textContent = "当前版本 " + baseTag;
      const hasNew = btnState.phase === "update";
      view.verBadgeEl.style.display = hasNew ? "" : "none";
      if (hasNew) {
        view.verBadgeEl.textContent = formatVerTag(upd.updateCheckResult && upd.updateCheckResult.remoteVersion) + " 可用";
      }
      view.statusEl.textContent = resolveCompactUpdateDesc(btnState, baseVerLabel);
      const autoOn = isAutoUpdateEnabled();
      view.autoSwitch.classList.toggle("is-checked", autoOn);
      view.autoSwitch.setAttribute("aria-checked", String(autoOn));
      view.updateActionBtn.textContent = btnState.label;
      view.updateActionBtn.disabled = btnState.disabled;
      view.updateActionBtn.classList.toggle("is-active", btnState.highlighted);
      view.updateActionBtn.title = btnState.title;
      view.updateActionBtn.setAttribute("data-yd-update-phase", btnState.phase);
    }
    function createSwatchRow(items, onPickHex, pickerTitle) {
      const swatchesWrap = hd.createElement("div");
      swatchesWrap.className = "yd-swatches";
      const swatches = {};
      items.forEach(function(sw) {
        const dotBtn = hd.createElement("button");
        dotBtn.type = "button";
        dotBtn.className = "yd-swatch";
        dotBtn.style.background = sw.hex;
        dotBtn.title = sw.name + " (" + sw.hex + ")";
        dotBtn.setAttribute("aria-label", sw.name);
        dotBtn.addEventListener("click", function() {
          onPickHex(sw.hex);
        });
        swatchesWrap.appendChild(dotBtn);
        swatches[sw.hex] = dotBtn;
      });
      const customWrap = hd.createElement("label");
      customWrap.className = "yd-color-wrap";
      customWrap.title = pickerTitle || "自定义颜色";
      const colorInput = hd.createElement("input");
      colorInput.type = "color";
      colorInput.className = "yd-color-input";
      colorInput.addEventListener("change", function() {
        const chosen = normalizeHex(colorInput.value);
        if (chosen) onPickHex(chosen);
      });
      customWrap.appendChild(colorInput);
      swatchesWrap.appendChild(customWrap);
      return { wrap: swatchesWrap, swatches, customWrap, colorInput };
    }
    function createKeyValueRow(opts) {
      const isLink = Boolean(opts.href);
      const rowEl = hd.createElement(isLink ? "a" : "button");
      rowEl.className = "yd-pref-item";
      if (isLink) {
        rowEl.href = opts.href;
        rowEl.target = "_blank";
        rowEl.rel = "noopener noreferrer";
      } else {
        rowEl.type = "button";
      }
      if (opts.action) {
        rowEl.setAttribute("data-yd-action", opts.action);
      }
      if (opts.title) {
        rowEl.title = opts.title;
      }
      const leftLbl = hd.createElement("span");
      leftLbl.className = "yd-pref-item-label";
      leftLbl.textContent = opts.label;
      const rightBox = hd.createElement("span");
      rightBox.className = "yd-pref-item-right";
      if (opts.value) {
        const valEl = hd.createElement("span");
        valEl.className = "yd-pref-item-val";
        valEl.textContent = opts.value;
        rightBox.appendChild(valEl);
      }
      const iconWrap = hd.createElement("span");
      iconWrap.className = "yd-pref-item-icon";
      const baseSpec = opts.iconSpec || ICON_SPECS.externalLink;
      iconWrap.appendChild(createStrokeIcon(baseSpec));
      rightBox.appendChild(iconWrap);
      rowEl.appendChild(leftLbl);
      rowEl.appendChild(rightBox);
      return { el: rowEl, iconWrap, baseSpec };
    }
    function createAssistantView() {
      const view = {
        swatches: {},
        cardBgSwatches: {},
        cardAccentSwatches: {},
        copyTimers: [],
        extraNodes: []
      };
      function clearCopyTimers() {
        view.copyTimers.forEach(function(t) {
          clearTimeout(t);
        });
        view.copyTimers = [];
      }
      function updateCardTheme(patch) {
        const nextCfg = normalizeCardThemeConfig(Object.assign({}, loadCardTheme(), patch || {}));
        refreshCardTheme(nextCfg);
      }
      function saveAndApplyPanelColor(chosenHex) {
        applyPanelAccent(chosenHex);
      }
      function setRowIcon(rowObj, spec) {
        if (!rowObj || !rowObj.iconWrap) return;
        rowObj.iconWrap.innerHTML = "";
        rowObj.iconWrap.appendChild(createStrokeIcon(spec));
      }
      async function handleCopyRow(rowObj, text, label) {
        const copied = await copyTextToClipboard(text);
        showToast(copied ? "已复制" + label + "：" + text : label + "：" + text);
        if (copied && rowObj && rowObj.el) {
          rowObj.el.classList.add("is-copied");
          setRowIcon(rowObj, ICON_SPECS.check);
          const timer = setTimeout(function() {
            rowObj.el.classList.remove("is-copied");
            setRowIcon(rowObj, rowObj.baseSpec);
          }, 1400);
          view.copyTimers.push(timer);
        }
      }
      renderSection("外观", function(list) {
        const panelRow = hd.createElement("div");
        panelRow.className = "yd-pref-row";
        panelRow.setAttribute("data-yd-theme-scope", "panel");
        const panelHead = hd.createElement("div");
        panelHead.className = "yd-pref-row-head";
        const panelTitle = hd.createElement("span");
        panelTitle.className = "yd-pref-title";
        panelTitle.textContent = "面板主题色";
        const panelHexEl = hd.createElement("span");
        panelHexEl.className = "yd-pref-value";
        panelHexEl.setAttribute("data-yd-panel-hex", "true");
        panelHead.appendChild(panelTitle);
        panelHead.appendChild(panelHexEl);
        const panelPalette = createSwatchRow(COLOR_SWATCHES, saveAndApplyPanelColor, "自定义悬浮面板配色");
        Object.keys(panelPalette.swatches).forEach(function(hex) {
          panelPalette.swatches[hex].setAttribute("data-yd-swatch", hex);
        });
        panelPalette.colorInput.setAttribute("data-yd-panel-accent-picker", "true");
        panelPalette.colorInput.setAttribute("aria-label", "自定义悬浮面板配色");
        panelRow.appendChild(panelHead);
        panelRow.appendChild(panelPalette.wrap);
        list.appendChild(panelRow);
        const sizeRow = hd.createElement("div");
        sizeRow.className = "yd-pref-row";
        sizeRow.setAttribute("data-yd-pref-row", "panel-size");
        const sizeHead = hd.createElement("div");
        sizeHead.className = "yd-pref-row-head";
        const sizeTitle = hd.createElement("span");
        sizeTitle.className = "yd-pref-title";
        sizeTitle.textContent = "面板尺寸";
        const sizeValEl = hd.createElement("span");
        sizeValEl.className = "yd-pref-value";
        sizeValEl.setAttribute("data-yd-panel-size-label", "true");
        sizeHead.appendChild(sizeTitle);
        sizeHead.appendChild(sizeValEl);
        const sizeDesc = hd.createElement("span");
        sizeDesc.className = "yd-pref-desc";
        sizeDesc.textContent = "桌面端生效，超视口时自动贴边缩放";
        const sizePresetGrid = hd.createElement("div");
        sizePresetGrid.className = "yd-size-presets";
        const sizePresetBtns = {};
        PANEL_SIZE_PRESETS.forEach(function(preset) {
          const btn = hd.createElement("button");
          btn.type = "button";
          btn.className = "yd-chip";
          btn.textContent = preset.label;
          btn.title = preset.label + " · " + preset.width + " × " + preset.height;
          btn.setAttribute("data-yd-size-preset", preset.id);
          btn.setAttribute("aria-pressed", "false");
          btn.addEventListener("click", function() {
            applyPanelSize({ width: preset.width, height: preset.height });
          });
          sizePresetGrid.appendChild(btn);
          sizePresetBtns[preset.id] = btn;
        });
        const sizeCustomRow = hd.createElement("div");
        sizeCustomRow.className = "yd-size-custom-row";
        function buildSizeNumField(axis, labelText, ariaLabel) {
          const bounds = PANEL_SIZE_BOUNDS[axis];
          const field = hd.createElement("label");
          field.className = "yd-size-field";
          const lbl = hd.createElement("span");
          lbl.className = "yd-size-field-lbl";
          lbl.textContent = labelText;
          const inp = hd.createElement("input");
          inp.type = "number";
          inp.className = "yd-num-input";
          inp.min = String(bounds.min);
          inp.max = String(bounds.max);
          inp.step = "10";
          inp.setAttribute("data-yd-panel-size", axis);
          inp.setAttribute("aria-label", ariaLabel);
          field.appendChild(lbl);
          field.appendChild(inp);
          return { field, inp };
        }
        const wField = buildSizeNumField("width", "宽", "面板宽度");
        const sepEl = hd.createElement("span");
        sepEl.className = "yd-size-sep";
        sepEl.textContent = "×";
        const hField = buildSizeNumField("height", "高", "面板高度");
        const unitEl = hd.createElement("span");
        unitEl.className = "yd-size-unit";
        unitEl.textContent = "px";
        function commitCustomSize() {
          const applied = applyPanelSize({
            width: wField.inp.value,
            height: hField.inp.value
          });
          wField.inp.value = String(applied.width);
          hField.inp.value = String(applied.height);
        }
        wField.inp.addEventListener("change", commitCustomSize);
        hField.inp.addEventListener("change", commitCustomSize);
        sizeCustomRow.appendChild(wField.field);
        sizeCustomRow.appendChild(sepEl);
        sizeCustomRow.appendChild(hField.field);
        sizeCustomRow.appendChild(unitEl);
        sizeRow.appendChild(sizeHead);
        sizeRow.appendChild(sizeDesc);
        sizeRow.appendChild(sizePresetGrid);
        sizeRow.appendChild(sizeCustomRow);
        list.appendChild(sizeRow);
        const bgRow = hd.createElement("div");
        bgRow.className = "yd-pref-row";
        bgRow.setAttribute("data-yd-theme-scope", "regex-card");
        const bgHead = hd.createElement("div");
        bgHead.className = "yd-pref-row-head";
        const bgTitle = hd.createElement("span");
        bgTitle.className = "yd-pref-title";
        bgTitle.textContent = "消息卡片底色";
        const bgValEl = hd.createElement("span");
        bgValEl.className = "yd-pref-value";
        bgValEl.setAttribute("data-yd-card-bg-label", "true");
        bgHead.appendChild(bgTitle);
        bgHead.appendChild(bgValEl);
        const bgPalette = createSwatchRow(CARD_BG_SWATCHES, function(hex) {
          updateCardTheme({ bgHex: hex });
        }, "自定义消息卡片底色");
        Object.keys(bgPalette.swatches).forEach(function(hex) {
          bgPalette.swatches[hex].setAttribute("data-yd-card-bg", hex);
        });
        bgPalette.colorInput.setAttribute("data-yd-card-bg-picker", "true");
        bgPalette.colorInput.setAttribute("aria-label", "自定义消息卡片底色");
        bgRow.appendChild(bgHead);
        bgRow.appendChild(bgPalette.wrap);
        list.appendChild(bgRow);
        const syncRow = hd.createElement("div");
        syncRow.className = "yd-pref-row";
        const syncInline = hd.createElement("div");
        syncInline.className = "yd-pref-row-inline";
        const syncMeta = hd.createElement("div");
        syncMeta.className = "yd-pref-meta";
        const syncTitle = hd.createElement("span");
        syncTitle.className = "yd-pref-title";
        syncTitle.textContent = "卡片强调色";
        const syncDesc = hd.createElement("span");
        syncDesc.className = "yd-pref-desc";
        syncDesc.textContent = "跟随悬浮面板主题色";
        syncMeta.appendChild(syncTitle);
        syncMeta.appendChild(syncDesc);
        const syncSwitch = hd.createElement("button");
        syncSwitch.type = "button";
        syncSwitch.className = "yd-switch";
        syncSwitch.setAttribute("role", "switch");
        syncSwitch.setAttribute("aria-label", "强调色同步悬浮面板");
        syncSwitch.setAttribute("data-yd-action", "toggle-card-sync-accent");
        const syncThumb = hd.createElement("span");
        syncThumb.className = "yd-switch-thumb";
        syncSwitch.appendChild(syncThumb);
        syncSwitch.addEventListener("click", function() {
          const cur = loadCardTheme();
          updateCardTheme({ syncAccent: !cur.syncAccent });
        });
        syncInline.appendChild(syncMeta);
        syncInline.appendChild(syncSwitch);
        syncRow.appendChild(syncInline);
        const accentPalette = createSwatchRow(COLOR_SWATCHES, function(hex) {
          updateCardTheme({ syncAccent: false, customAccentHex: hex });
        }, "自定义卡片强调色");
        accentPalette.wrap.classList.add("yd-pref-subrow");
        accentPalette.wrap.setAttribute("data-yd-card-accent-row", "true");
        accentPalette.wrap.style.display = "none";
        Object.keys(accentPalette.swatches).forEach(function(hex) {
          accentPalette.swatches[hex].setAttribute("data-yd-card-swatch", hex);
        });
        accentPalette.colorInput.setAttribute("data-yd-card-accent-picker", "true");
        accentPalette.colorInput.setAttribute("aria-label", "自定义卡片强调色");
        syncRow.appendChild(accentPalette.wrap);
        list.appendChild(syncRow);
        const tuckRow = hd.createElement("div");
        tuckRow.className = "yd-pref-row";
        const tuckInline = hd.createElement("div");
        tuckInline.className = "yd-pref-row-inline";
        const tuckMeta = hd.createElement("div");
        tuckMeta.className = "yd-pref-meta";
        const tuckTitle = hd.createElement("span");
        tuckTitle.className = "yd-pref-title";
        tuckTitle.textContent = "悬浮球贴边半隐藏";
        const tuckDesc = hd.createElement("span");
        tuckDesc.className = "yd-pref-desc";
        tuckDesc.textContent = "靠边停放片刻后自动半隐藏，轻点恢复";
        tuckMeta.appendChild(tuckTitle);
        tuckMeta.appendChild(tuckDesc);
        const tuckSwitch = hd.createElement("button");
        tuckSwitch.type = "button";
        tuckSwitch.className = "yd-switch";
        tuckSwitch.setAttribute("role", "switch");
        tuckSwitch.setAttribute("aria-label", "悬浮球贴边半隐藏");
        tuckSwitch.setAttribute("data-yd-action", "toggle-pill-edge-tuck");
        const tuckThumb = hd.createElement("span");
        tuckThumb.className = "yd-switch-thumb";
        tuckSwitch.appendChild(tuckThumb);
        tuckSwitch.addEventListener("click", function() {
          const next = !isPillEdgeTuckEnabled();
          setPillEdgeTuckEnabled(next);
          syncPillTuckSwitch(view);
          showToast(next ? "已开启悬浮球贴边半隐藏" : "已关闭悬浮球贴边半隐藏");
        });
        tuckInline.appendChild(tuckMeta);
        tuckInline.appendChild(tuckSwitch);
        tuckRow.appendChild(tuckInline);
        list.appendChild(tuckRow);
        view.swatches = panelPalette.swatches;
        view.customWrap = panelPalette.customWrap;
        view.colorInput = panelPalette.colorInput;
        view.panelHexEl = panelHexEl;
        view.sizeValEl = sizeValEl;
        view.sizePresetBtns = sizePresetBtns;
        view.sizeWidthInput = wField.inp;
        view.sizeHeightInput = hField.inp;
        view.cardBgSwatches = bgPalette.swatches;
        view.cardBgCustomWrap = bgPalette.customWrap;
        view.cardBgInput = bgPalette.colorInput;
        view.cardBgValueEl = bgValEl;
        view.cardSyncSwitch = syncSwitch;
        view.cardAccentRow = accentPalette.wrap;
        view.cardAccentSwatches = accentPalette.swatches;
        view.cardAccentCustomWrap = accentPalette.customWrap;
        view.cardAccentInput = accentPalette.colorInput;
        view.pillTuckSwitch = tuckSwitch;
      }, "yd-pref-list");
      renderSection("更新", function(list) {
        const verRow = hd.createElement("div");
        verRow.className = "yd-pref-row";
        const verInline = hd.createElement("div");
        verInline.className = "yd-pref-row-inline";
        const verMeta = hd.createElement("div");
        verMeta.className = "yd-pref-meta";
        const verTop = hd.createElement("div");
        verTop.className = "yd-pref-row-head";
        const verTitleEl = hd.createElement("span");
        verTitleEl.className = "yd-pref-title";
        verTitleEl.textContent = "当前版本 v" + PRESET_VERSION;
        const verBadgeEl = hd.createElement("span");
        verBadgeEl.className = "yd-pref-badge is-update";
        verBadgeEl.style.display = "none";
        verTop.appendChild(verTitleEl);
        verTop.appendChild(verBadgeEl);
        const statusEl = hd.createElement("span");
        statusEl.className = "yd-pref-desc";
        statusEl.setAttribute("data-yd-update-status", "true");
        verMeta.appendChild(verTop);
        verMeta.appendChild(statusEl);
        const updateActionBtn = hd.createElement("button");
        updateActionBtn.type = "button";
        updateActionBtn.className = "yd-btn-secondary";
        updateActionBtn.setAttribute("data-yd-action", "update-action");
        updateActionBtn.textContent = "检查更新";
        updateActionBtn.title = "立即检查新版本";
        updateActionBtn.addEventListener("click", function() {
          const upd = getUpdateState();
          if (updateActionBtn.disabled || upd.isCheckingUpdate || upd.isDownloadingUpdate) return;
          const btnState = resolveUpdateButtonState(upd.updateCheckResult, {
            isCheckingUpdate: upd.isCheckingUpdate,
            isDownloadingUpdate: upd.isDownloadingUpdate,
            baseVerLabel: getCurrentBaseVerTag(),
            canImportPreset: Boolean(resolvePresetImportApi().importRawPreset)
          });
          if (btnState.action === "download") {
            runDownloadPresetUpdate();
          } else if (btnState.action === "check") {
            runInitialUpdateCheck(true);
          }
        });
        verInline.appendChild(verMeta);
        verInline.appendChild(updateActionBtn);
        verRow.appendChild(verInline);
        list.appendChild(verRow);
        const autoRow = hd.createElement("div");
        autoRow.className = "yd-pref-row";
        const autoInline = hd.createElement("div");
        autoInline.className = "yd-pref-row-inline";
        const autoMeta = hd.createElement("div");
        autoMeta.className = "yd-pref-meta";
        const autoTitle = hd.createElement("span");
        autoTitle.className = "yd-pref-title";
        autoTitle.textContent = "启动时自动检查";
        const autoDesc = hd.createElement("span");
        autoDesc.className = "yd-pref-desc";
        autoDesc.textContent = "打开页面时自动检查新版本";
        autoMeta.appendChild(autoTitle);
        autoMeta.appendChild(autoDesc);
        const autoSwitch = hd.createElement("button");
        autoSwitch.type = "button";
        autoSwitch.className = "yd-switch";
        autoSwitch.setAttribute("role", "switch");
        autoSwitch.setAttribute("aria-label", "启动时自动检查更新");
        autoSwitch.setAttribute("data-yd-action", "toggle-auto-update");
        autoSwitch.title = "关闭后只在手动点击时检查更新";
        const autoThumb = hd.createElement("span");
        autoThumb.className = "yd-switch-thumb";
        autoSwitch.appendChild(autoThumb);
        autoSwitch.addEventListener("click", function() {
          const next = !isAutoUpdateEnabled();
          setAutoUpdateEnabled(next);
          autoSwitch.classList.toggle("is-checked", next);
          autoSwitch.setAttribute("aria-checked", String(next));
          showToast(next ? "已开启启动时自动检查更新" : "已关闭自动检查更新");
        });
        autoInline.appendChild(autoMeta);
        autoInline.appendChild(autoSwitch);
        autoRow.appendChild(autoInline);
        list.appendChild(autoRow);
        const releaseNoticeRow = createKeyValueRow({
          label: "更新说明",
          value: "查看要点与日志",
          action: "open-release-notice",
          title: "查看更新要点、导入默认方案或打开日志",
          iconSpec: ICON_SPECS.chevronDown
        });
        releaseNoticeRow.iconWrap.classList.add("is-right-chevron");
        releaseNoticeRow.el.addEventListener("click", function() {
          if (typeof openReleaseNotice === "function") {
            openReleaseNotice({ markSeenOnClose: false });
          }
        });
        list.appendChild(releaseNoticeRow.el);
        view.verTitleEl = verTitleEl;
        view.verBadgeEl = verBadgeEl;
        view.statusEl = statusEl;
        view.autoSwitch = autoSwitch;
        view.updateActionBtn = updateActionBtn;
      }, "yd-pref-list");
      renderSection("关于", function(list) {
        const repoRow = createKeyValueRow({
          label: "开源仓库",
          value: GITHUB_REPO,
          href: GITHUB_REPO_URL,
          action: "open-git-repo",
          title: "打开 GitHub 项目仓库主页",
          iconSpec: ICON_SPECS.externalLink
        });
        const emailRow = createKeyValueRow({
          label: "联系邮箱",
          value: CONTACT_EMAIL,
          action: "copy-email",
          title: "点击复制联系邮箱 " + CONTACT_EMAIL,
          iconSpec: ICON_SPECS.copy
        });
        emailRow.el.addEventListener("click", function() {
          handleCopyRow(emailRow, CONTACT_EMAIL, "联系邮箱");
        });
        const discordRow = createKeyValueRow({
          label: "Discord",
          value: CONTACT_DISCORD,
          action: "copy-discord",
          title: "点击复制 Discord 账号 " + CONTACT_DISCORD,
          iconSpec: ICON_SPECS.copy
        });
        discordRow.el.addEventListener("click", function() {
          handleCopyRow(discordRow, CONTACT_DISCORD, "Discord");
        });
        const envRow = createKeyValueRow({
          label: "运行环境",
          value: "",
          action: "copy-host-versions",
          title: "点击复制诊断版本信息",
          iconSpec: ICON_SPECS.copy
        });
        envRow.el.setAttribute("data-yd-host-versions", "true");
        envRow.el.style.display = "none";
        const envVal = hd.createElement("span");
        envVal.className = "yd-pref-item-val";
        envRow.iconWrap.parentNode.insertBefore(envVal, envRow.iconWrap);
        envRow.el.addEventListener("click", function() {
          const baseTag = formatVerTag(getCurrentBaseVerTag() || PRESET_VERSION);
          const envText = String(view.envVal.textContent || "").trim();
          if (!envText) return;
          handleCopyRow(envRow, "ST-PresetAssistant " + baseTag + " | " + envText, "运行环境信息");
        });
        list.appendChild(repoRow.el);
        list.appendChild(emailRow.el);
        list.appendChild(discordRow.el);
        list.appendChild(envRow.el);
        view.envRow = envRow.el;
        view.envVal = envVal;
      }, "yd-pref-list");
      const dangerCard = hd.createElement("div");
      dangerCard.className = "yd-pref-danger-card";
      const dangerMeta = hd.createElement("div");
      dangerMeta.className = "yd-pref-meta";
      const dangerTitle = hd.createElement("span");
      dangerTitle.className = "yd-pref-title";
      dangerTitle.textContent = "恢复出厂默认";
      const dangerDesc = hd.createElement("span");
      dangerDesc.className = "yd-pref-desc";
      dangerDesc.textContent = "重置预设、方案与外观，保留自建提示词、第三方正则与总结 API";
      dangerMeta.appendChild(dangerTitle);
      dangerMeta.appendChild(dangerDesc);
      const factoryResetBtn = hd.createElement("button");
      factoryResetBtn.type = "button";
      factoryResetBtn.className = "yd-btn-danger";
      factoryResetBtn.setAttribute("data-yd-action", "factory-reset");
      factoryResetBtn.textContent = "重置";
      factoryResetBtn.title = "将预设、内置正则、方案、外观与常规偏好恢复出厂状态";
      factoryResetBtn.addEventListener("click", function() {
        openConfirmModal({
          title: "恢复出厂默认",
          message: "将会重置：功能开关、模型参数、全部 20 条内置正则、功能/参数方案（含自建方案）、外观与常规记忆偏好。\n将会保留：自建提示词、第三方正则，以及本机总结 API 配置（API 预设 / URL / Key）。\n确认继续？",
          confirmLabel: "确认重置",
          cancelLabel: "取消",
          danger: true,
          onConfirm: async function() {
            await applyFactoryReset();
          }
        });
      });
      dangerCard.appendChild(dangerMeta);
      dangerCard.appendChild(factoryResetBtn);
      body.appendChild(dangerCard);
      const legalFooter = hd.createElement("div");
      legalFooter.className = "yd-pref-footer";
      legalFooter.setAttribute("data-yd-legal-notice", "true");
      const legalHead = hd.createElement("strong");
      legalHead.textContent = LICENSE_NAME + " · Copyright © NoahFoya";
      const legalDesc = hd.createElement("span");
      legalDesc.textContent = "源码公开仅供个人免费使用与学习，严禁商业用途及未授权二次创作、修改或倒卖。";
      legalFooter.appendChild(legalHead);
      legalFooter.appendChild(legalDesc);
      body.appendChild(legalFooter);
      view.clearCopyTimers = clearCopyTimers;
      view.extraNodes.push(dangerCard, legalFooter);
      return view;
    }
    function renderAssistantTab(themeOrAccent, baseVerLabel, cardResolved) {
      if (!assistantView) {
        assistantView = createAssistantView();
      }
      const view = assistantView;
      const accent = typeof themeOrAccent === "string" ? themeOrAccent : themeOrAccent && themeOrAccent.accent || "";
      syncPanelAccentControls(view, accent);
      syncPanelSizeControls(view, getPanelSize());
      syncPillTuckSwitch(view);
      syncAssistantUpdateControls(view, baseVerLabel);
      syncCardAppearanceControls(view, cardResolved || resolveCardThemeTokens(loadCardTheme(), accent));
      if (view.envRow && view.envVal) {
        const vers = readHostVersions();
        const parts = [];
        if (vers.stVersion) parts.push("ST " + vers.stVersion);
        if (vers.thVersion) parts.push("助手 " + vers.thVersion);
        if (parts.length > 0) {
          view.envVal.textContent = parts.join(" · ");
          view.envRow.style.display = "";
        } else {
          view.envRow.style.display = "none";
        }
      }
    }
    return {
      renderAssistantTab,
      syncPanelAccent: function(accentHex) {
        syncPanelAccentControls(assistantView, accentHex);
      },
      syncPanelSize: function(size) {
        syncPanelSizeControls(assistantView, size);
      },
      syncCardAppearance: function(resolved) {
        syncCardAppearanceControls(assistantView, resolved);
      },
      syncUpdateControls: function(baseVerLabel) {
        syncAssistantUpdateControls(assistantView, baseVerLabel);
      },
      resetView: function() {
        if (assistantView && typeof assistantView.clearCopyTimers === "function") {
          assistantView.clearCopyTimers();
        }
        assistantView = null;
      }
    };
  }

  // raw_data_cache/ui/panel/tabs/memory/notes_view.js
  function createNotesViewRenderer(deps) {
    const {
      hd,
      ICON_SPECS,
      createSvgIcon,
      openConfirmModal,
      openNoteItemModal,
      mutateSessionNotes,
      isPresetPromptEnabled,
      syncSectionVisibility,
      getSubView,
      getSearchQuery,
      collectExistingChatKeywords,
      createKeywordPillRow,
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox,
      setFloatingAddButton,
      onCreateNote
    } = deps;
    function matchesNoteQuery(floor, query) {
      const q = String(query || "").trim().toLowerCase();
      if (!q) return true;
      const hay = [
        "#" + floor.id,
        String(floor.id),
        Array.isArray(floor.keywords) ? floor.keywords.join(" ") : "",
        String(floor.text || "")
      ].join(" ").toLowerCase();
      return q.split(/\s+/).filter(Boolean).every(function(tok) {
        return hay.indexOf(tok) !== -1;
      });
    }
    function renderNotesSection(view, preset) {
      const prompts = preset && preset.prompts;
      const toggleOn = isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false);
      const activeTask = resolveActiveCoreTask(prompts);
      const taskAllows = Boolean(!activeTask || !activeTask.spec || activeTask.spec.enableRenders);
      const enabled = toggleOn && taskAllows;
      const subView = getSubView();
      const searchQuery = typeof getSearchQuery === "function" ? String(getSearchQuery() || "") : "";
      syncSectionVisibility(view, "notes");
      if (!enabled) {
        setBannerWithLink(
          view.notesDisabledBanner,
          !toggleOn ? "笔记已关闭，不会发送或自动更新。" : "非「续写故事」模式，暂不发送或更新笔记。",
          !toggleOn
        );
        view.notesDisabledBanner.style.display = "";
      } else {
        view.notesDisabledBanner.style.display = "none";
      }
      const loaded = readChatNotesStoreSafe();
      observeChatId(loaded.chatId);
      view.latestChatId = loaded.chatId;
      view.latestSessionOpen = Boolean(loaded.sessionOpen);
      view.latestNotesStore = loaded.store;
      const canAdd = Boolean(loaded.ok && loaded.sessionOpen);
      function syncNotesFab(hiddenBySelect) {
        if (typeof setFloatingAddButton !== "function") return;
        if (hiddenBySelect) {
          setFloatingAddButton(null);
        } else {
          setFloatingAddButton({
            action: "new-note",
            label: "新增笔记",
            disabled: !canAdd,
            onClick: function() {
              if (typeof onCreateNote === "function") onCreateNote(view);
            }
          });
        }
      }
      if (!loaded.ok) {
        view.errEl.textContent = loaded.error;
        view.errEl.style.display = "";
        view.notesStatsEl.textContent = "无法读取笔记";
        view.notesHistoryBtn.style.display = "none";
        view.notesPreviewBtn.style.display = "none";
        view.notesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        syncNotesFab(false);
        return;
      }
      view.errEl.style.display = "none";
      if (!loaded.sessionOpen) {
        view.notesStatsEl.textContent = "未打开聊天会话";
        view.notesHistoryBtn.style.display = "none";
        view.notesPreviewBtn.style.display = "none";
        view.notesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        const noChatEl = hd.createElement("div");
        noChatEl.className = "yd-mem-empty";
        noChatEl.setAttribute("data-yd-mem-no-chat", "true");
        noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理笔记。";
        view.feed.appendChild(noChatEl);
        syncNotesFab(false);
        return;
      }
      const store = loaded.store;
      view.feed.innerHTML = "";
      if (subView === "active" || subView === "locked" || subView === "unlocked") {
        const allFloors = getActiveNoteFloors(store);
        const floors = allFloors.filter(function(f) {
          if (subView === "locked" && !f.locked) return false;
          if (subView === "unlocked" && f.locked) return false;
          return matchesNoteQuery(f, searchQuery);
        });
        const lockedCount = allFloors.filter(function(f) {
          return f.locked;
        }).length;
        view.notesStatsEl.textContent = searchQuery.trim() || subView !== "active" ? "匹配 " + floors.length + " / " + allFloors.length + " 条" : "共 " + allFloors.length + " 条" + (lockedCount > 0 ? " · 已锁 " + lockedCount : "");
        const selectableKeys2 = floors.map(function(f) {
          return String(f.id);
        });
        selection.pruneToKeys(selectableKeys2);
        const selectMode2 = selectableKeys2.length > 0 && selection.isActive();
        if (selectableKeys2.length === 0) selection.exit();
        view.notesHistoryBtn.style.display = selectMode2 ? "none" : "";
        view.notesPreviewBtn.style.display = selectMode2 ? "none" : "";
        view.notesSelectBtn.style.display = selectableKeys2.length > 0 ? "" : "none";
        view.notesSelectBtn.textContent = selectMode2 ? "完成" : "多选";
        view.notesSelectBtn.classList.toggle("is-active", selectMode2);
        syncNotesFab(selectMode2);
        if (selectMode2) {
          renderBatchBar(view.batchBar, selectableKeys2, [
            {
              label: "锁定",
              key: "lock",
              onClick: function(keys) {
                selection.exit();
                mutateSessionNotes(function(curStore) {
                  return setManualNotesLockedBatch(curStore, keys, true);
                }, { expectedChatId: view.latestChatId, okToast: "已锁定所选楼层" });
              }
            },
            {
              label: "解锁",
              key: "unlock",
              onClick: function(keys) {
                selection.exit();
                mutateSessionNotes(function(curStore) {
                  return setManualNotesLockedBatch(curStore, keys, false);
                }, { expectedChatId: view.latestChatId, okToast: "已解锁所选楼层" });
              }
            },
            {
              label: "归档",
              key: "archive",
              onClick: function(keys) {
                selection.exit();
                mutateSessionNotes(function(curStore) {
                  return archiveManualNotesBatch(curStore, keys);
                }, { expectedChatId: view.latestChatId, okToast: "已归档 " + keys.length + " 条笔记" });
              }
            },
            {
              label: "删除",
              key: "delete",
              danger: true,
              onClick: function(keys) {
                const snapChatId = view.latestChatId;
                openConfirmModal({
                  title: "批量删除笔记",
                  message: "确认永久删除选中的 " + keys.length + " 条笔记？删除后仍可在「记录」中恢复。",
                  confirmLabel: "确认删除",
                  cancelLabel: "取消",
                  danger: true,
                  isMemoryConfirm: true,
                  onConfirm: function() {
                    selection.exit();
                    return mutateSessionNotes(function(curStore) {
                      return deleteNoteFloorsBatch(curStore, keys);
                    }, { expectedChatId: snapChatId, okToast: "已删除 " + keys.length + " 条笔记" });
                  }
                });
              }
            }
          ]);
        } else {
          view.batchBar.style.display = "none";
        }
        if (!floors.length) {
          const emptyEl = hd.createElement("div");
          emptyEl.className = "yd-mem-empty";
          emptyEl.textContent = searchQuery.trim() || subView !== "active" ? "未找到匹配的笔记条目。" : "暂无笔记，开启「启用笔记」后自动维护，或点右下角 + 新增。";
          view.feed.appendChild(emptyEl);
          return;
        }
        floors.forEach(function(floor) {
          const keyStr = String(floor.id);
          const isSelected = selectMode2 && selection.has(keyStr);
          const card = hd.createElement("div");
          card.className = "yd-mem-card" + (isSelected ? " is-selected" : "") + (selectMode2 ? " is-selectable" : "");
          card.setAttribute("data-yd-note-id", keyStr);
          const cardHead = hd.createElement("div");
          cardHead.className = "yd-mem-card-head";
          const metaLeft = hd.createElement("div");
          metaLeft.className = "yd-mem-card-meta";
          if (selectMode2) {
            metaLeft.appendChild(createSelectCheckbox(keyStr, isSelected));
            card.addEventListener("click", function(ev) {
              if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
              selection.toggle(keyStr);
            });
          }
          const idEl = hd.createElement("span");
          idEl.className = "yd-mem-floor-title";
          idEl.textContent = "#" + floor.id;
          metaLeft.appendChild(idEl);
          if (floor.locked) {
            const lkPill = hd.createElement("span");
            lkPill.className = "yd-mem-cat-pill";
            lkPill.textContent = "已锁定";
            metaLeft.appendChild(lkPill);
          }
          cardHead.appendChild(metaLeft);
          if (!selectMode2) {
            const acts = hd.createElement("div");
            acts.className = "yd-mem-card-actions";
            const lockBtn = hd.createElement("button");
            lockBtn.type = "button";
            lockBtn.className = "yd-icon-action" + (floor.locked ? " is-locked" : "");
            lockBtn.title = floor.locked ? "取消锁定" : "锁定（防止 AI 修改或删除）";
            lockBtn.setAttribute("data-yd-note-lock", keyStr);
            lockBtn.appendChild(createSvgIcon("0 0 24 24", floor.locked ? ICON_SPECS.lock : ICON_SPECS.unlock, {
              fill: "none",
              stroke: "currentColor",
              "stroke-width": 2,
              "stroke-linecap": "round",
              "stroke-linejoin": "round"
            }));
            lockBtn.addEventListener("click", function() {
              mutateSessionNotes(function(curStore) {
                return toggleManualNoteLocked(curStore, floor.id);
              }, { expectedChatId: view.latestChatId, okToast: floor.locked ? "已取消锁定" : "已锁定 #" + floor.id });
            });
            const editBtn = hd.createElement("button");
            editBtn.type = "button";
            editBtn.className = "yd-icon-action";
            editBtn.title = "编辑";
            editBtn.setAttribute("data-yd-note-edit", keyStr);
            editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
              fill: "none",
              stroke: "currentColor",
              "stroke-width": 2,
              "stroke-linecap": "round",
              "stroke-linejoin": "round"
            }));
            editBtn.addEventListener("click", function() {
              openNoteItemModal({ mode: "edit", item: floor, chatId: view.latestChatId, existingKeywords: collectExistingChatKeywords() });
            });
            const delBtn = hd.createElement("button");
            delBtn.type = "button";
            delBtn.className = "yd-icon-action is-danger";
            delBtn.title = "删除";
            delBtn.setAttribute("data-yd-note-del", keyStr);
            delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
              fill: "none",
              stroke: "currentColor",
              "stroke-width": 2,
              "stroke-linecap": "round",
              "stroke-linejoin": "round"
            }));
            delBtn.addEventListener("click", function() {
              const snapChatId = view.latestChatId;
              openConfirmModal({
                title: "删除笔记",
                message: "确认删除笔记 #" + floor.id + "？删除后仍可在「记录」中恢复。",
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                isMemoryConfirm: true,
                onConfirm: function() {
                  return mutateSessionNotes(function(curStore) {
                    return deleteNoteFloor(curStore, floor.id);
                  }, { expectedChatId: snapChatId, okToast: "已删除笔记 #" + floor.id });
                }
              });
            });
            acts.appendChild(lockBtn);
            acts.appendChild(editBtn);
            acts.appendChild(delBtn);
            cardHead.appendChild(acts);
          }
          card.appendChild(cardHead);
          const kwRow = typeof createKeywordPillRow === "function" ? createKeywordPillRow(floor.keywords, searchQuery) : null;
          if (kwRow) card.appendChild(kwRow);
          const txtEl = hd.createElement("div");
          txtEl.className = "yd-mem-text";
          txtEl.textContent = floor.text;
          card.appendChild(txtEl);
          if (!selectMode2) {
            const foot = hd.createElement("div");
            foot.className = "yd-mem-card-foot";
            const archBtn = hd.createElement("button");
            archBtn.type = "button";
            archBtn.className = "yd-mini-link";
            archBtn.textContent = "归档";
            archBtn.title = "移入已归档（对 AI 不可见，可随时恢复）";
            archBtn.setAttribute("data-yd-note-archive", keyStr);
            archBtn.addEventListener("click", function() {
              mutateSessionNotes(function(curStore) {
                return archiveManualNoteFloor(curStore, floor.id);
              }, { expectedChatId: view.latestChatId, okToast: "已归档 #" + floor.id + "（对 AI 不可见）" });
            });
            foot.appendChild(archBtn);
            card.appendChild(foot);
          }
          view.feed.appendChild(card);
        });
        return;
      }
      const allList = getArchivedNoteFloors(store);
      const list = allList.filter(function(f) {
        return matchesNoteQuery(f, searchQuery);
      });
      view.notesStatsEl.textContent = searchQuery.trim() ? "匹配 " + list.length + " / " + allList.length + " 条" : "共 " + allList.length + " 条";
      const selectableKeys = list.map(function(f) {
        return String(f.id);
      });
      selection.pruneToKeys(selectableKeys);
      const selectMode = selectableKeys.length > 0 && selection.isActive();
      if (selectableKeys.length === 0) selection.exit();
      view.notesHistoryBtn.style.display = selectMode ? "none" : "";
      view.notesPreviewBtn.style.display = selectMode ? "none" : "";
      view.notesSelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
      view.notesSelectBtn.textContent = selectMode ? "完成" : "多选";
      view.notesSelectBtn.classList.toggle("is-active", selectMode);
      syncNotesFab(selectMode);
      if (selectMode) {
        renderBatchBar(view.batchBar, selectableKeys, [
          {
            label: "恢复",
            key: "restore",
            onClick: function(keys) {
              selection.exit();
              mutateSessionNotes(function(curStore) {
                return restoreArchivedNotesBatch(curStore, keys);
              }, { expectedChatId: view.latestChatId, okToast: "已恢复 " + keys.length + " 条笔记" });
            }
          },
          {
            label: "删除",
            key: "delete",
            danger: true,
            onClick: function(keys) {
              const snapChatId = view.latestChatId;
              openConfirmModal({
                title: "批量删除归档笔记",
                message: "确认永久删除选中的 " + keys.length + " 条已归档笔记？此操作不可撤销。",
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                isMemoryConfirm: true,
                onConfirm: function() {
                  selection.exit();
                  return mutateSessionNotes(function(curStore) {
                    return deleteNoteFloorsBatch(curStore, keys);
                  }, { expectedChatId: snapChatId, okToast: "已删除 " + keys.length + " 条归档笔记" });
                }
              });
            }
          }
        ]);
      } else {
        view.batchBar.style.display = "none";
      }
      if (!list.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = searchQuery.trim() ? "未找到匹配的已归档笔记。" : "暂无已归档笔记，归档或被 AI 删除的笔记会暂存于此（对 AI 不可见）。";
        view.feed.appendChild(emptyEl);
        return;
      }
      list.forEach(function(floor) {
        const keyStr = String(floor.id);
        const isSelected = selectMode && selection.has(keyStr);
        const card = hd.createElement("div");
        card.className = "yd-mem-card is-archived" + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
        card.setAttribute("data-yd-archived-id", keyStr);
        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        if (selectMode) {
          metaLeft.appendChild(createSelectCheckbox(keyStr, isSelected));
          card.addEventListener("click", function(ev) {
            if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
            selection.toggle(keyStr);
          });
        }
        const idEl = hd.createElement("span");
        idEl.className = "yd-mem-floor-title";
        idEl.textContent = "#" + floor.id;
        const srcPill = hd.createElement("span");
        srcPill.className = "yd-mem-arch-pill";
        srcPill.textContent = floor.archivedBy === "ai" ? "AI 已删" : "手动归档";
        metaLeft.appendChild(idEl);
        metaLeft.appendChild(srcPill);
        cardHead.appendChild(metaLeft);
        if (!selectMode) {
          const acts = hd.createElement("div");
          acts.className = "yd-mem-card-actions";
          const delBtn = hd.createElement("button");
          delBtn.type = "button";
          delBtn.className = "yd-icon-action is-danger";
          delBtn.title = "永久删除";
          delBtn.setAttribute("data-yd-archived-del", keyStr);
          delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }));
          delBtn.addEventListener("click", function() {
            const snapChatId = view.latestChatId;
            openConfirmModal({
              title: "永久删除归档笔记",
              message: "确认永久删除已归档笔记 #" + floor.id + "？此操作不可撤销。",
              confirmLabel: "确认删除",
              cancelLabel: "取消",
              danger: true,
              isMemoryConfirm: true,
              onConfirm: function() {
                return mutateSessionNotes(function(curStore) {
                  return deleteNoteFloor(curStore, floor.id);
                }, { expectedChatId: snapChatId, okToast: "已永久删除归档笔记 #" + floor.id });
              }
            });
          });
          acts.appendChild(delBtn);
          cardHead.appendChild(acts);
        }
        card.appendChild(cardHead);
        const kwRow = typeof createKeywordPillRow === "function" ? createKeywordPillRow(floor.keywords, searchQuery) : null;
        if (kwRow) card.appendChild(kwRow);
        const txtEl = hd.createElement("div");
        txtEl.className = "yd-mem-text";
        txtEl.textContent = floor.text;
        card.appendChild(txtEl);
        if (!selectMode) {
          const foot = hd.createElement("div");
          foot.className = "yd-mem-card-foot";
          const restoreBtn = hd.createElement("button");
          restoreBtn.type = "button";
          restoreBtn.className = "yd-mini-link";
          restoreBtn.textContent = "恢复";
          restoreBtn.setAttribute("data-yd-archived-restore", keyStr);
          restoreBtn.addEventListener("click", function() {
            mutateSessionNotes(function(curStore) {
              return restoreArchivedNoteFloor(curStore, floor.id);
            }, { expectedChatId: view.latestChatId, okToast: "已恢复 #" + floor.id + " 到当前笔记" });
          });
          foot.appendChild(restoreBtn);
          card.appendChild(foot);
        }
        view.feed.appendChild(card);
      });
    }
    return renderNotesSection;
  }

  // raw_data_cache/ui/panel/tabs/memory/summary_view.js
  var SUMMARY_FEED_PAGE_SIZE = 60;
  function createSummaryViewRenderer(deps) {
    const {
      hd,
      ICON_SPECS,
      createSvgIcon,
      openConfirmModal,
      openMemoryModal,
      loadAllChatMessagesSafe,
      applyChatMemoryUpdate,
      batchDeleteSummaryBlocks,
      isPresetPromptEnabled,
      setBannerWithLink,
      getFilterValue,
      getSearchQuery,
      collectExistingChatKeywords,
      createKeywordPillRow,
      syncSectionVisibility,
      observeChatId,
      renderBatchBar,
      selection,
      createSelectCheckbox,
      setFloatingAddButton,
      onCreateSummary
    } = deps;
    const SEND_MODE_LABEL = {
      summary_only: "仅发摘要",
      prose_only: "仅发正文",
      both: "正文+摘要",
      hidden: "已隐藏"
    };
    let lastPageKey = "";
    let visibleRowLimit = SUMMARY_FEED_PAGE_SIZE;
    function formatDepthTag(row, displayMode) {
      return formatFloorDisplayTag(row.floorNumber, row.depth, row.isHidden, displayMode, {
        showLatest: true,
        hiddenLabel: "未计深度"
      });
    }
    function countUniqueFloors(rows) {
      const seen = {};
      let total = 0;
      rows.forEach(function(r) {
        if (!seen[r.messageId]) {
          seen[r.messageId] = true;
          total += 1;
        }
      });
      return total;
    }
    function matchesSummaryQuery(row, query) {
      const q = String(query || "").trim().toLowerCase();
      if (!q) return true;
      const parts = [
        "#" + row.floorNumber,
        String(row.floorNumber),
        row.isHidden ? "已隐藏" : "d" + row.depth,
        row.depth === 0 && !row.isHidden ? "最新" : "",
        String(row.senderName || ""),
        row.isUser ? "用户" : "ai"
      ];
      if (row.rowKind === "summary") {
        const blk = row.block;
        parts.push(Array.isArray(blk.keywords) ? blk.keywords.join(" ") : "");
        parts.push(String(blk.body !== void 0 ? blk.body : blk.inner || ""));
      } else if (row.rowKind === "volume") {
        parts.push("总结");
        parts.push(String(row.volumeTitle || ""));
        parts.push(Array.isArray(row.keywords) ? row.keywords.join(" ") : "");
        parts.push(String(row.preview || ""));
      } else {
        parts.push("无摘要");
        parts.push(String(row.preview || ""));
      }
      const hay = parts.join(" ").toLowerCase();
      return q.split(/\s+/).filter(Boolean).every(function(tok) {
        return hay.indexOf(tok) !== -1;
      });
    }
    function matchesSummaryFilter(row, filterVal) {
      if (filterVal === "all") return true;
      if (filterVal === "hidden") return row.isHidden;
      if (filterVal === "has_summary") return !row.isHidden && row.rowKind === "summary";
      if (filterVal === "no_summary") return !row.isHidden && row.rowKind === "empty";
      if (filterVal === "sending") return row.rowKind === "summary" && (row.sendMode === "summary_only" || row.sendMode === "both");
      return !row.isHidden;
    }
    function renderSummarySection(view, preset, depthCfg) {
      syncSectionVisibility(view, "summary");
      const prompts = preset && preset.prompts;
      const toggleOn = typeof isPresetPromptEnabled === "function" ? isPresetPromptEnabled(prompts, SUMMARY_MODULE_ID, false) : true;
      if (!toggleOn && view.summaryDisabledBanner && typeof setBannerWithLink === "function") {
        setBannerWithLink(
          view.summaryDisabledBanner,
          "摘要已关闭，新回复不再生成；已有摘要仍照常生效。",
          true
        );
        view.summaryDisabledBanner.style.display = "";
      } else if (view.summaryDisabledBanner) {
        view.summaryDisabledBanner.style.display = "none";
      }
      const loaded = loadAllChatMessagesSafe(false);
      observeChatId(loaded.chatId);
      view.latestMessages = loaded.messages || [];
      view.latestChatId = loaded.chatId;
      view.latestSessionOpen = Boolean(loaded.sessionOpen);
      const canAdd = Boolean(loaded.ok && loaded.sessionOpen && view.latestMessages.length > 0);
      function syncSummaryFab(hiddenBySelect) {
        if (typeof setFloatingAddButton !== "function") return;
        if (hiddenBySelect) {
          setFloatingAddButton(null);
        } else {
          setFloatingAddButton({
            action: "new-memory",
            label: "新增摘要",
            disabled: !canAdd,
            onClick: function() {
              if (typeof onCreateSummary === "function") onCreateSummary(view);
            }
          });
        }
      }
      if (!loaded.ok) {
        view.errEl.textContent = loaded.error;
        view.errEl.style.display = "";
        view.summaryStatsEl.textContent = "无法读取聊天楼层";
        view.summarySelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        syncSummaryFab(false);
        return;
      }
      view.errEl.style.display = "none";
      if (!loaded.sessionOpen) {
        view.summaryStatsEl.textContent = "未打开聊天会话";
        view.summarySelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        const noChatEl = hd.createElement("div");
        noChatEl.className = "yd-mem-empty";
        noChatEl.setAttribute("data-yd-mem-no-chat", "true");
        noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理摘要。";
        view.feed.appendChild(noChatEl);
        syncSummaryFab(false);
        return;
      }
      const summaryDepth = depthCfg && typeof depthCfg.memoryDepth === "number" ? depthCfg.memoryDepth : 0;
      const floorDisplayMode = loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor";
      const filterVal = typeof getFilterValue === "function" ? getFilterValue() : "visible";
      const searchQuery = typeof getSearchQuery === "function" ? String(getSearchQuery() || "") : "";
      const pageKey = String(view.latestChatId || "") + "|" + filterVal + "|" + searchQuery.trim();
      if (pageKey !== lastPageKey) {
        lastPageKey = pageKey;
        visibleRowLimit = SUMMARY_FEED_PAGE_SIZE;
      }
      const allRows = buildSummaryFloorTimeline(view.latestMessages, summaryDepth, depthCfg);
      const filteredRows = allRows.filter(function(row) {
        return matchesSummaryFilter(row, filterVal) && matchesSummaryQuery(row, searchQuery);
      });
      const totalFloorCount = countUniqueFloors(allRows);
      const visFloorCount = countUniqueFloors(filteredRows);
      const visSummaryCount = filteredRows.filter(function(r) {
        return r.rowKind === "summary";
      }).length;
      const depthLabel = depthCfg && depthCfg.farEnabled ? summaryDepth === 0 ? "全部发摘要" : "近 " + summaryDepth + " 层发正文" : depthCfg && depthCfg.nearEnabled ? "近层仅发正文" : "自定义规则";
      view.summaryStatsEl.textContent = searchQuery.trim() || filterVal !== "visible" ? "匹配 " + visFloorCount + " / " + totalFloorCount + " 层（含摘要 " + visSummaryCount + " 条）· " + depthLabel : "共 " + visFloorCount + " 层（含摘要 " + visSummaryCount + " 条）· " + depthLabel;
      const renderedRows = filteredRows.slice(0, visibleRowLimit);
      const remainingCount = Math.max(0, filteredRows.length - renderedRows.length);
      const selectableSummaryRows = renderedRows.filter(function(r) {
        return r.rowKind === "summary";
      });
      const selectableKeys = selectableSummaryRows.map(function(r) {
        return r.key;
      });
      selection.pruneToKeys(selectableKeys);
      const selectMode = selectableKeys.length > 0 && selection.isActive();
      if (selectableKeys.length === 0) selection.exit();
      view.summarySelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
      view.summarySelectBtn.textContent = selectMode ? "完成" : "多选";
      view.summarySelectBtn.classList.toggle("is-active", selectMode);
      syncSummaryFab(selectMode);
      if (selectMode) {
        const byKey = {};
        selectableSummaryRows.forEach(function(r) {
          byKey[r.key] = r;
        });
        renderBatchBar(view.batchBar, selectableKeys, [
          {
            label: "删除",
            key: "delete",
            danger: true,
            onClick: function(keys) {
              const targets = keys.map(function(k) {
                return byKey[k];
              }).filter(Boolean).map(function(r) {
                return { messageId: r.messageId, kind: r.block.kind, blockIndex: r.block.blockIndex };
              });
              if (!targets.length) return;
              const snapChatId = view.latestChatId;
              openConfirmModal({
                title: "批量删除摘要",
                message: "确认删除选中的 " + targets.length + " 条摘要？对应楼层的正文叙述将保留。",
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                isMemoryConfirm: true,
                onConfirm: function() {
                  selection.exit();
                  return batchDeleteSummaryBlocks(targets, snapChatId);
                }
              });
            }
          }
        ]);
      } else {
        view.batchBar.style.display = "none";
      }
      view.feed.innerHTML = "";
      if (!renderedRows.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = view.latestMessages.length === 0 ? "暂无聊天消息，开始对话后可在此管理摘要。" : searchQuery.trim() || filterVal !== "visible" ? "未找到匹配的楼层或摘要。" : "暂无可显示的楼层。";
        view.feed.appendChild(emptyEl);
        return;
      }
      let dividerInserted = false;
      const showDivider = Boolean(
        summaryDepth > 0 && depthCfg && depthCfg.farEnabled && !searchQuery.trim() && (filterVal === "visible" || filterVal === "all" || filterVal === "has_summary" || filterVal === "no_summary")
      );
      renderedRows.forEach(function(row) {
        if (showDivider && !dividerInserted && !row.isHidden && row.depth >= summaryDepth) {
          dividerInserted = true;
          const divEl = hd.createElement("div");
          divEl.className = "yd-mem-divider";
          divEl.setAttribute("data-yd-mem-divider", "true");
          divEl.textContent = "以下仅发摘要（超出最近 " + summaryDepth + " 层）";
          view.feed.appendChild(divEl);
        }
        if (row.rowKind === "volume") {
          const volRow = hd.createElement("div");
          volRow.className = "yd-mem-floor-row is-volume" + (row.isHidden ? " is-hidden" : "");
          volRow.setAttribute("data-yd-mem-row-kind", "volume");
          volRow.setAttribute("data-yd-mem-floor", String(row.floorNumber));
          const main = hd.createElement("div");
          main.className = "yd-mem-floor-row-main";
          const pill = hd.createElement("span");
          pill.className = "yd-mem-arch-pill";
          pill.textContent = row.isHidden ? "总结·已停用" : "总结";
          const idSpan = hd.createElement("span");
          idSpan.className = "yd-mem-floor-row-id";
          idSpan.textContent = formatDepthTag(row, floorDisplayMode);
          const titleSpan = hd.createElement("span");
          titleSpan.className = "yd-mem-floor-row-preview";
          titleSpan.textContent = row.volumeTitle + (row.preview ? " — " + row.preview : "");
          main.appendChild(pill);
          main.appendChild(idSpan);
          main.appendChild(titleSpan);
          volRow.appendChild(main);
          view.feed.appendChild(volRow);
          return;
        }
        if (row.rowKind === "empty") {
          const emptyRow = hd.createElement("div");
          emptyRow.className = "yd-mem-floor-row" + (row.isHidden ? " is-hidden" : "") + (row.isFarLayer ? " is-far" : "");
          emptyRow.setAttribute("data-yd-mem-row-kind", "empty");
          emptyRow.setAttribute("data-yd-mem-floor", String(row.floorNumber));
          const main = hd.createElement("div");
          main.className = "yd-mem-floor-row-main";
          const idSpan = hd.createElement("span");
          idSpan.className = "yd-mem-floor-row-id";
          idSpan.textContent = formatDepthTag(row, floorDisplayMode) + " · " + row.senderName;
          const prevSpan = hd.createElement("span");
          prevSpan.className = "yd-mem-floor-row-preview";
          prevSpan.textContent = row.preview || "（空白消息）";
          const statusPill = hd.createElement("span");
          statusPill.className = row.isFarLayer ? "yd-mem-cat-pill is-warn" : "yd-mem-arch-pill";
          statusPill.textContent = row.isHidden ? "已隐藏" : row.isFarLayer ? "无摘要·仍发正文" : "无摘要";
          main.appendChild(idSpan);
          main.appendChild(statusPill);
          main.appendChild(prevSpan);
          emptyRow.appendChild(main);
          if (!selectMode) {
            const addBtn = hd.createElement("button");
            addBtn.type = "button";
            addBtn.className = "yd-mem-floor-row-add";
            addBtn.setAttribute("data-yd-action", "quick-add-summary");
            addBtn.setAttribute("data-yd-quick-add-floor", String(row.floorNumber));
            addBtn.title = "在此层补写摘要";
            addBtn.setAttribute("aria-label", "在 #" + row.floorNumber + " 层补写摘要");
            addBtn.textContent = "+";
            addBtn.addEventListener("click", function() {
              openMemoryModal({
                mode: "create",
                lockFloor: true,
                messageId: row.messageId,
                fingerprint: row.fingerprint,
                messages: view.latestMessages,
                chatId: view.latestChatId,
                existingKeywords: typeof collectExistingChatKeywords === "function" ? collectExistingChatKeywords() : []
              });
            });
            emptyRow.appendChild(addBtn);
          }
          view.feed.appendChild(emptyRow);
          return;
        }
        const blk = row.block;
        const isSelected = selectMode && selection.has(row.key);
        const card = hd.createElement("div");
        card.className = "yd-mem-card" + (row.isFarLayer || row.isHidden ? " is-far" : "") + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
        card.setAttribute("data-yd-mem-row-kind", "summary");
        card.setAttribute("data-yd-mem-kind", blk.kind);
        card.setAttribute("data-yd-mem-floor", String(row.floorNumber));
        card.setAttribute("data-yd-mem-send-mode", row.sendMode || "");
        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        if (selectMode) {
          metaLeft.appendChild(createSelectCheckbox(row.key, isSelected));
          card.addEventListener("click", function(ev) {
            if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
            selection.toggle(row.key);
          });
        }
        const floorSpan = hd.createElement("span");
        floorSpan.className = "yd-mem-floor-title";
        floorSpan.textContent = formatDepthTag(row, floorDisplayMode);
        const layerPill = hd.createElement("span");
        layerPill.className = row.sendMode === "summary_only" || row.sendMode === "both" ? "yd-mem-cat-pill" : "yd-mem-arch-pill";
        layerPill.textContent = SEND_MODE_LABEL[row.sendMode] || "正文+摘要";
        metaLeft.appendChild(floorSpan);
        metaLeft.appendChild(layerPill);
        cardHead.appendChild(metaLeft);
        if (!selectMode) {
          const acts = hd.createElement("div");
          acts.className = "yd-mem-card-actions";
          const editBlkBtn = hd.createElement("button");
          editBlkBtn.type = "button";
          editBlkBtn.className = "yd-icon-action";
          editBlkBtn.title = "编辑";
          editBlkBtn.setAttribute("data-yd-mem-edit-block", blk.kind + ":" + row.floorNumber + ":" + blk.blockIndex);
          editBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }));
          editBlkBtn.addEventListener("click", function() {
            openMemoryModal({
              mode: "edit-block",
              messageId: row.messageId,
              floorDisplayLabel: formatDepthTag(row, floorDisplayMode),
              fingerprint: row.fingerprint,
              blockIndex: blk.blockIndex,
              rawInner: blk.inner,
              chatId: view.latestChatId,
              existingKeywords: typeof collectExistingChatKeywords === "function" ? collectExistingChatKeywords() : []
            });
          });
          const delBlkBtn = hd.createElement("button");
          delBlkBtn.type = "button";
          delBlkBtn.className = "yd-icon-action is-danger";
          delBlkBtn.title = "删除";
          delBlkBtn.setAttribute("data-yd-mem-del-block", blk.kind + ":" + row.floorNumber + ":" + blk.blockIndex);
          delBlkBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }));
          delBlkBtn.addEventListener("click", function() {
            const snapChatId = view.latestChatId;
            openConfirmModal({
              title: "确认删除摘要",
              message: "确认从 #" + row.floorNumber + " 层删除该摘要？正文叙述将保留，该操作会同步改写聊天消息。",
              confirmLabel: "确认删除",
              cancelLabel: "取消",
              danger: true,
              isMemoryConfirm: true,
              onConfirm: function() {
                return applyChatMemoryUpdate(row.messageId, function(raw) {
                  return deleteMemoryBlockInText(raw, blk.kind, blk.blockIndex);
                }, "已从 #" + row.floorNumber + " 层移除摘要", snapChatId, row.fingerprint);
              }
            });
          });
          acts.appendChild(editBlkBtn);
          acts.appendChild(delBlkBtn);
          cardHead.appendChild(acts);
        }
        card.appendChild(cardHead);
        const kwRow = typeof createKeywordPillRow === "function" ? createKeywordPillRow(blk.keywords, searchQuery) : null;
        if (kwRow) card.appendChild(kwRow);
        const textDiv = hd.createElement("div");
        textDiv.className = "yd-mem-text";
        const displayBody = blk.body !== void 0 ? blk.body : blk.inner;
        textDiv.textContent = displayBody || "（空内容）";
        card.appendChild(textDiv);
        view.feed.appendChild(card);
      });
      if (remainingCount > 0) {
        const moreBtn = hd.createElement("button");
        moreBtn.type = "button";
        moreBtn.className = "yd-btn-secondary yd-mem-load-more";
        moreBtn.setAttribute("data-yd-action", "summary-load-more");
        moreBtn.textContent = "展开更早楼层（还有 " + remainingCount + " 条）";
        moreBtn.addEventListener("click", function() {
          visibleRowLimit += SUMMARY_FEED_PAGE_SIZE;
          renderSummarySection(view, preset, depthCfg);
        });
        view.feed.appendChild(moreBtn);
      }
    }
    return renderSummarySection;
  }

  // raw_data_cache/ui/panel/tabs/memory/volumes_view.js
  function createVolumesViewRenderer(deps) {
    const {
      hd,
      ICON_SPECS,
      createSvgIcon,
      openConfirmModal,
      loadAllChatMessagesSafe,
      openGenerateVolumeDialog,
      toggleSingleVolumeHidden,
      toggleCoveredFloorsHidden,
      deleteVolumeFloor,
      batchToggleVolumesHidden,
      batchToggleCoveredFloorsHidden,
      batchDeleteVolumeFloors,
      getFilterValue,
      getSearchQuery,
      createKeywordPillRow,
      syncSectionVisibility,
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox,
      setFloatingAddButton,
      onCreateVolume
    } = deps;
    function matchesVolumeQuery(vol, query) {
      const q = String(query || "").trim().toLowerCase();
      if (!q) return true;
      const hay = [
        String(vol.title || ""),
        "#" + vol.messageId,
        String(vol.messageId),
        vol.isHidden ? "已隐藏" : typeof vol.depth === "number" && vol.depth >= 0 ? "d" + vol.depth : "",
        Array.isArray(vol.keywords) ? vol.keywords.join(" ") : "",
        String(vol.text || "")
      ].join(" ").toLowerCase();
      return q.split(/\s+/).filter(Boolean).every(function(tok) {
        return hay.indexOf(tok) !== -1;
      });
    }
    function renderVolumesSection(view, preset, keepRawFloors) {
      syncSectionVisibility(view, "volumes");
      const prompts = preset && preset.prompts;
      const toggleOn = isVolumesModuleToggleOn(prompts);
      const activeTask = resolveActiveCoreTask(prompts);
      const isIdle = Boolean(activeTask && activeTask.id === "yd_task_idle");
      if (!toggleOn || isIdle) {
        setBannerWithLink(
          view.volumesDisabledBanner,
          !toggleOn ? "总结已关闭，已暂停新增与自动总结；已有总结不受影响。" : "空载模式下暂停自动总结；已有总结不受影响。",
          !toggleOn
        );
        view.volumesDisabledBanner.style.display = "";
      } else {
        view.volumesDisabledBanner.style.display = "none";
      }
      const loaded = loadAllChatMessagesSafe(false);
      observeChatId(loaded.chatId);
      view.latestMessages = loaded.messages || [];
      view.latestChatId = loaded.chatId;
      view.latestSessionOpen = Boolean(loaded.sessionOpen);
      const canAdd = Boolean(loaded.ok && loaded.sessionOpen && toggleOn);
      function syncVolumesFab(hiddenBySelect) {
        if (typeof setFloatingAddButton !== "function") return;
        if (hiddenBySelect) {
          setFloatingAddButton(null);
        } else {
          setFloatingAddButton({
            action: "new-volume",
            label: "新增总结",
            disabled: !canAdd,
            onClick: function() {
              if (typeof onCreateVolume === "function") onCreateVolume();
            }
          });
        }
      }
      if (!loaded.ok) {
        view.errEl.textContent = loaded.error;
        view.errEl.style.display = "";
        view.volumesStatsEl.textContent = "无法读取聊天楼层";
        view.volumesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        syncVolumesFab(false);
        return;
      }
      view.errEl.style.display = "none";
      if (!loaded.sessionOpen) {
        view.volumesStatsEl.textContent = "未打开聊天会话";
        view.volumesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        const noChatEl = hd.createElement("div");
        noChatEl.className = "yd-mem-empty";
        noChatEl.setAttribute("data-yd-mem-no-chat", "true");
        noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理总结。";
        view.feed.appendChild(noChatEl);
        syncVolumesFab(false);
        return;
      }
      const scan = scanChatVolumes(view.latestMessages);
      const allVols = scan.volumes;
      const filterVal = typeof getFilterValue === "function" ? getFilterValue() : "all";
      const searchQuery = typeof getSearchQuery === "function" ? String(getSearchQuery() || "") : "";
      const vols = allVols.filter(function(v) {
        if (filterVal === "enabled" && v.isHidden) return false;
        if (filterVal === "disabled" && !v.isHidden) return false;
        return matchesVolumeQuery(v, searchQuery);
      });
      const eligible = Math.max(0, scan.unrolledFloors.length - Math.max(0, keepRawFloors || 0));
      const memPrefs = loadMemoryPrefs();
      const floorDisplayMode = memPrefs.floorDisplayMode === "depth" ? "depth" : "floor";
      view.volumesStatsEl.textContent = searchQuery.trim() || filterVal !== "all" ? "匹配 " + vols.length + " / " + allVols.length + " 条 · 待总结 " + eligible + "/" + memPrefs.volumeBatchSize + " 层" : "共 " + allVols.length + " 条 · 待总结 " + eligible + "/" + memPrefs.volumeBatchSize + " 层";
      const selectableIds = vols.map(function(v) {
        return v.id;
      });
      selection.pruneToKeys(selectableIds);
      const selectMode = selectableIds.length > 0 && selection.isActive();
      if (selectableIds.length === 0) selection.exit();
      view.volumesSelectBtn.style.display = selectableIds.length > 0 ? "" : "none";
      view.volumesSelectBtn.textContent = selectMode ? "完成" : "多选";
      view.volumesSelectBtn.classList.toggle("is-active", selectMode);
      syncVolumesFab(selectMode);
      if (selectMode) {
        const volById = {};
        vols.forEach(function(v) {
          volById[v.id] = v;
        });
        const pick = function(ids) {
          return ids.map(function(id) {
            return volById[id];
          }).filter(Boolean);
        };
        renderBatchBar(view.batchBar, selectableIds, [
          {
            label: "启用",
            key: "enable",
            onClick: function(ids) {
              selection.exit();
              return batchToggleVolumesHidden(pick(ids), false, view.latestChatId);
            }
          },
          {
            label: "停用",
            key: "disable",
            onClick: function(ids) {
              selection.exit();
              return batchToggleVolumesHidden(pick(ids), true, view.latestChatId);
            }
          },
          {
            label: "隐藏原楼层",
            key: "hide-orig",
            onClick: function(ids) {
              selection.exit();
              return batchToggleCoveredFloorsHidden(pick(ids), true, view.latestChatId);
            }
          },
          {
            label: "恢复原楼层",
            key: "show-orig",
            onClick: function(ids) {
              selection.exit();
              return batchToggleCoveredFloorsHidden(pick(ids), false, view.latestChatId);
            }
          },
          {
            label: "删除",
            key: "delete",
            danger: true,
            onClick: function(ids) {
              const targets = pick(ids);
              if (!targets.length) return;
              const totalHidden = targets.reduce(function(sum, v) {
                return sum + (v.hiddenCoveredCount || 0);
              }, 0);
              const snapChatId = view.latestChatId;
              openConfirmModal({
                title: "批量删除总结楼层",
                message: "确认删除选中的 " + targets.length + " 卷总结？" + (totalHidden > 0 ? "删除后将一并恢复这些卷隐藏的 " + totalHidden + " 条原楼层。" : "关联的原聊天存档不受影响。"),
                confirmLabel: "确认删除",
                cancelLabel: "取消",
                danger: true,
                isMemoryConfirm: true,
                onConfirm: function() {
                  selection.exit();
                  return batchDeleteVolumeFloors(targets, snapChatId);
                }
              });
            }
          }
        ]);
      } else {
        view.batchBar.style.display = "none";
      }
      view.feed.innerHTML = "";
      if (!vols.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = searchQuery.trim() || filterVal !== "all" ? "未找到匹配的总结条目。" : "暂无总结，点右下角 + 新增或点击输入栏「生成总结」。";
        view.feed.appendChild(emptyEl);
        return;
      }
      vols.forEach(function(vol) {
        const isSelected = selectMode && selection.has(vol.id);
        const card = hd.createElement("div");
        card.className = "yd-mem-card" + (vol.isHidden ? " is-far" : "") + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
        card.setAttribute("data-yd-volume-id", vol.id);
        card.setAttribute("data-yd-volume-floor", String(vol.messageId));
        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        if (selectMode) {
          metaLeft.appendChild(createSelectCheckbox(vol.id, isSelected));
          card.addEventListener("click", function(ev) {
            if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
            selection.toggle(vol.id);
          });
        } else {
          const sw = hd.createElement("button");
          sw.type = "button";
          sw.className = "yd-switch" + (vol.isHidden ? "" : " is-checked");
          sw.setAttribute("role", "switch");
          sw.setAttribute("aria-checked", String(!vol.isHidden));
          sw.setAttribute("aria-label", "启用 " + vol.title);
          sw.title = vol.isHidden ? "启用本卷（发给 AI）" : "停用本卷（保留楼层，不发给 AI）";
          sw.setAttribute("data-yd-vol-toggle", vol.id);
          const thumb = hd.createElement("span");
          thumb.className = "yd-switch-thumb";
          sw.appendChild(thumb);
          sw.addEventListener("click", function() {
            toggleSingleVolumeHidden(vol, !vol.isHidden, view.latestChatId);
          });
          metaLeft.appendChild(sw);
        }
        const titleEl = hd.createElement("span");
        titleEl.className = "yd-mem-vol-title";
        titleEl.textContent = vol.title;
        const floorSpan = hd.createElement("span");
        floorSpan.className = "yd-mem-floor";
        floorSpan.textContent = formatFloorDisplayTag(vol.messageId, vol.depth, vol.isHidden, floorDisplayMode, {
          showLatest: true,
          hiddenLabel: "未计深度"
        });
        metaLeft.appendChild(titleEl);
        metaLeft.appendChild(floorSpan);
        if (vol.coveredCount > 0) {
          const hidePill = hd.createElement("span");
          hidePill.className = "yd-mem-arch-pill";
          hidePill.textContent = vol.hiddenCoveredCount === vol.coveredCount ? "原楼层已隐藏(" + vol.coveredCount + ")" : vol.hiddenCoveredCount > 0 ? "部分隐藏(" + vol.hiddenCoveredCount + "/" + vol.coveredCount + ")" : "原楼层可见(" + vol.coveredCount + ")";
          metaLeft.appendChild(hidePill);
        }
        cardHead.appendChild(metaLeft);
        if (!selectMode) {
          const acts = hd.createElement("div");
          acts.className = "yd-mem-card-actions";
          const editBtn = hd.createElement("button");
          editBtn.type = "button";
          editBtn.className = "yd-icon-action";
          editBtn.title = "编辑";
          editBtn.setAttribute("data-yd-vol-edit", vol.id);
          editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }));
          editBtn.addEventListener("click", function() {
            openGenerateVolumeDialog(vol);
          });
          const delBtn = hd.createElement("button");
          delBtn.type = "button";
          delBtn.className = "yd-icon-action is-danger";
          delBtn.title = "删除";
          delBtn.setAttribute("data-yd-vol-del", vol.id);
          delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }));
          delBtn.addEventListener("click", function() {
            const snapChatId = view.latestChatId;
            openConfirmModal({
              title: "删除总结楼层",
              message: "确认删除「" + vol.title + "」（#" + vol.messageId + "）？" + (vol.hiddenCoveredCount > 0 ? "删除后将一并恢复该卷隐藏的 " + vol.hiddenCoveredCount + " 条原楼层。" : "关联的原聊天存档不受影响。"),
              confirmLabel: "确认删除",
              cancelLabel: "取消",
              danger: true,
              isMemoryConfirm: true,
              onConfirm: function() {
                return deleteVolumeFloor(vol, snapChatId);
              }
            });
          });
          acts.appendChild(editBtn);
          acts.appendChild(delBtn);
          cardHead.appendChild(acts);
        }
        card.appendChild(cardHead);
        const kwRow = typeof createKeywordPillRow === "function" ? createKeywordPillRow(vol.keywords, searchQuery) : null;
        if (kwRow) card.appendChild(kwRow);
        const textDiv = hd.createElement("div");
        textDiv.className = "yd-mem-text";
        textDiv.textContent = vol.text || "（空内容）";
        card.appendChild(textDiv);
        if (!selectMode && vol.coveredCount > 0) {
          const foot = hd.createElement("div");
          foot.className = "yd-mem-card-foot";
          const allHidden = vol.hiddenCoveredCount === vol.coveredCount;
          const hideBtn = hd.createElement("button");
          hideBtn.type = "button";
          hideBtn.className = "yd-mini-link";
          hideBtn.setAttribute("data-yd-vol-hide-toggle", vol.id);
          hideBtn.textContent = allHidden ? "恢复原楼层" : "隐藏原楼层";
          hideBtn.addEventListener("click", function() {
            toggleCoveredFloorsHidden(vol, !allHidden, view.latestChatId);
          });
          foot.appendChild(hideBtn);
          card.appendChild(foot);
        }
        view.feed.appendChild(card);
      });
    }
    return renderVolumesSection;
  }

  // raw_data_cache/ui/panel/tabs/memory/settings_view.js
  function createMemorySettingsPane(deps) {
    const {
      hd,
      buildHelpHead,
      showToast,
      isCleaned,
      syncRegexChange,
      applyMemoryDepthToTavernList: applyMemoryDepthToTavernList2,
      renderFromPreset,
      togglePresetMemoryModule,
      resolveCurrentPresetSafe,
      renderMemoryTab,
      setSwitchVisual,
      isPresetPromptEnabled,
      readLiveMemoryDepth
    } = deps;
    const pane = hd.createElement("div");
    pane.className = "yd-mem-settings-pane";
    pane.setAttribute("data-yd-mem-settings-pane", "true");
    pane.style.display = "none";
    function createPrefSwitchRow(titleText, descText, attrKey, onToggle) {
      const row = hd.createElement("div");
      row.className = "yd-pref-row";
      row.setAttribute("data-yd-mem-setting-row", attrKey);
      const inline = hd.createElement("div");
      inline.className = "yd-pref-row-inline";
      const meta = hd.createElement("div");
      meta.className = "yd-pref-meta";
      const titleEl = hd.createElement("span");
      titleEl.className = "yd-pref-title";
      titleEl.textContent = titleText;
      const descEl = hd.createElement("span");
      descEl.className = "yd-pref-desc";
      descEl.textContent = descText;
      meta.appendChild(titleEl);
      meta.appendChild(descEl);
      const sw = hd.createElement("button");
      sw.type = "button";
      sw.className = "yd-switch";
      sw.setAttribute("role", "switch");
      sw.setAttribute("data-yd-mem-toggle", attrKey);
      const thumb = hd.createElement("span");
      thumb.className = "yd-switch-thumb";
      sw.appendChild(thumb);
      sw.addEventListener("click", onToggle);
      inline.appendChild(meta);
      inline.appendChild(sw);
      row.appendChild(inline);
      return { row, sw };
    }
    function createPrefNumberRow(titleText, descText, attrKey, ariaLabel, unitText, minVal, maxVal) {
      const row = hd.createElement("label");
      row.className = "yd-pref-row";
      row.setAttribute("data-yd-mem-param-row", attrKey);
      const inline = hd.createElement("div");
      inline.className = "yd-pref-row-inline";
      const meta = hd.createElement("div");
      meta.className = "yd-pref-meta";
      const titleEl = hd.createElement("span");
      titleEl.className = "yd-pref-title";
      titleEl.textContent = titleText;
      const descEl = hd.createElement("span");
      descEl.className = "yd-pref-desc";
      descEl.textContent = descText;
      meta.appendChild(titleEl);
      meta.appendChild(descEl);
      const ctrl = hd.createElement("span");
      ctrl.className = "yd-rx-param-ctrl";
      const input = hd.createElement("input");
      input.type = "number";
      input.min = String(minVal);
      input.max = String(maxVal);
      input.step = "1";
      input.className = "yd-rx-param-input";
      input.setAttribute("data-yd-mem-param", attrKey);
      input.setAttribute("aria-label", ariaLabel);
      const unit = hd.createElement("span");
      unit.className = "yd-rx-param-unit";
      unit.textContent = unitText;
      ctrl.appendChild(input);
      ctrl.appendChild(unit);
      inline.appendChild(meta);
      inline.appendChild(ctrl);
      row.appendChild(inline);
      return { row, input };
    }
    const switchSec = hd.createElement("div");
    switchSec.className = "yd-sec";
    buildHelpHead(switchSec, "功能开关", "memory_panel", "", null, {
      getContext: function() {
        return { kind: "memory", title: "记忆管理" };
      }
    });
    const switchList = hd.createElement("div");
    switchList.className = "yd-pref-list yd-sec-body";
    const notesRow = createPrefSwitchRow(
      "启用笔记",
      "记录待续事项与创作方向，仅在「续写故事」时发给 AI",
      "notes",
      function() {
        togglePresetMemoryModule(NOTES_MODULE_ID, "启用笔记");
      }
    );
    const summaryRow = createPrefSwitchRow(
      "启用摘要",
      "随 AI 回复记录当轮事件，超出保留层数后替代正文发送",
      "summary",
      function() {
        togglePresetMemoryModule(SUMMARY_MODULE_ID, "启用摘要");
      }
    );
    const volumesRow = createPrefSwitchRow(
      "启用总结",
      "将多轮剧情整理为独立总结，并隐藏对应原楼层",
      "volumes",
      function() {
        togglePresetMemoryModule(VOLUMES_MODULE_ID, "启用总结");
      }
    );
    const autoVolRow = createPrefSwitchRow(
      "启用自动总结",
      "待总结楼层达到间隔时自动生成总结，并隐藏原楼层",
      "auto-volume",
      function() {
        const cur = loadMemoryPrefs();
        const nextFlag = !cur.autoVolumeEnabled;
        saveMemoryPrefs({ autoVolumeEnabled: nextFlag });
        renderMemoryTab(resolveCurrentPresetSafe());
        showToast(nextFlag ? "已开启「启用自动总结」" : "已关闭「启用自动总结」");
      }
    );
    switchList.appendChild(notesRow.row);
    switchList.appendChild(summaryRow.row);
    switchList.appendChild(volumesRow.row);
    switchList.appendChild(autoVolRow.row);
    switchSec.appendChild(switchList);
    const paramSec = hd.createElement("div");
    paramSec.className = "yd-sec";
    buildHelpHead(paramSec, "层数设置", null, "", null);
    const paramList = hd.createElement("div");
    paramList.className = "yd-pref-list yd-sec-body";
    const layerRow = createPrefNumberRow(
      "保留正文层数",
      "最近 N 层仅发正文，更早的有摘要楼层改为仅发摘要",
      "memory-depth",
      "保留正文层数（层）",
      "层",
      0,
      999
    );
    const batchRow = createPrefNumberRow(
      "自动总结间隔",
      "待总结楼层达到此数量时自动触发",
      "volume-batch-size",
      "自动总结间隔（层）",
      "层",
      MIN_VOLUME_BATCH_SIZE,
      MAX_VOLUME_BATCH_SIZE
    );
    const floorModeRow = hd.createElement("div");
    floorModeRow.className = "yd-pref-row";
    floorModeRow.setAttribute("data-yd-mem-display-row", "floor-mode");
    const floorModeInline = hd.createElement("div");
    floorModeInline.className = "yd-pref-row-inline yd-pref-select-row";
    const floorModeMeta = hd.createElement("div");
    floorModeMeta.className = "yd-pref-meta";
    const floorModeTitle = hd.createElement("span");
    floorModeTitle.className = "yd-pref-title";
    floorModeTitle.textContent = "楼层编号显示";
    const floorModeDesc = hd.createElement("span");
    floorModeDesc.className = "yd-pref-desc";
    floorModeDesc.textContent = "切换记忆页与选择器中的楼层编号显示；搜索同时支持 #x 与 Dx";
    floorModeMeta.appendChild(floorModeTitle);
    floorModeMeta.appendChild(floorModeDesc);
    const floorModeSelect = hd.createElement("select");
    floorModeSelect.className = "yd-select yd-pref-inline-select";
    floorModeSelect.setAttribute("data-yd-mem-display", "floor-mode");
    floorModeSelect.setAttribute("aria-label", "楼层编号显示");
    [
      { value: "floor", label: "楼层号 (#x)" },
      { value: "depth", label: "倒数深度 (Dx)" }
    ].forEach(function(opt) {
      const o = hd.createElement("option");
      o.value = opt.value;
      o.textContent = opt.label;
      floorModeSelect.appendChild(o);
    });
    floorModeInline.appendChild(floorModeMeta);
    floorModeInline.appendChild(floorModeSelect);
    floorModeRow.appendChild(floorModeInline);
    paramList.appendChild(layerRow.row);
    paramList.appendChild(batchRow.row);
    paramList.appendChild(floorModeRow);
    paramSec.appendChild(paramList);
    const apiSec = hd.createElement("div");
    apiSec.className = "yd-sec";
    buildHelpHead(apiSec, "总结 API 配置", null, "", null, {
      ruleBadge: "仅存本机",
      ruleTone: "multi"
    });
    const apiList = hd.createElement("div");
    apiList.className = "yd-pref-list yd-sec-body";
    const modeRow = hd.createElement("div");
    modeRow.className = "yd-pref-row";
    const modeHead = hd.createElement("div");
    modeHead.className = "yd-pref-row-head";
    const modeTitle = hd.createElement("span");
    modeTitle.className = "yd-pref-title";
    modeTitle.textContent = "API 来源";
    const modeSelect = hd.createElement("select");
    modeSelect.className = "yd-select";
    modeSelect.setAttribute("data-yd-mem-api", "mode");
    modeSelect.setAttribute("aria-label", "总结 API 来源");
    [
      { value: "current", label: "跟随酒馆主API" },
      { value: "profile", label: "酒馆API预设" },
      { value: "custom", label: "自定义" }
    ].forEach(function(opt) {
      const o = hd.createElement("option");
      o.value = opt.value;
      o.textContent = opt.label;
      modeSelect.appendChild(o);
    });
    modeHead.appendChild(modeTitle);
    modeRow.appendChild(modeHead);
    modeRow.appendChild(modeSelect);
    const profileRow = hd.createElement("div");
    profileRow.className = "yd-pref-row";
    profileRow.style.display = "none";
    const profileTitle = hd.createElement("span");
    profileTitle.className = "yd-pref-title";
    profileTitle.textContent = "API 预设";
    const profileCtrl = hd.createElement("div");
    profileCtrl.className = "yd-mem-api-row";
    const profileSelect = hd.createElement("select");
    profileSelect.className = "yd-select";
    profileSelect.setAttribute("data-yd-mem-api", "profileId");
    profileSelect.setAttribute("aria-label", "酒馆 API 预设");
    const profileRefreshBtn = hd.createElement("button");
    profileRefreshBtn.type = "button";
    profileRefreshBtn.className = "yd-mini-link";
    profileRefreshBtn.setAttribute("data-yd-action", "mem-refresh-profiles");
    profileRefreshBtn.textContent = "刷新";
    const legacyProxyHint = hd.createElement("div");
    legacyProxyHint.className = "yd-pref-desc";
    legacyProxyHint.style.display = "none";
    profileCtrl.appendChild(profileSelect);
    profileCtrl.appendChild(profileRefreshBtn);
    profileRow.appendChild(profileTitle);
    profileRow.appendChild(profileCtrl);
    profileRow.appendChild(legacyProxyHint);
    let profileNameById = {};
    const customUrlRow = hd.createElement("div");
    customUrlRow.className = "yd-pref-row";
    customUrlRow.style.display = "none";
    const customUrlTitle = hd.createElement("span");
    customUrlTitle.className = "yd-pref-title";
    customUrlTitle.textContent = "API URL";
    const apiUrlInput = hd.createElement("input");
    apiUrlInput.type = "url";
    apiUrlInput.className = "yd-input";
    apiUrlInput.placeholder = "https://api.example.com/v1";
    apiUrlInput.setAttribute("data-yd-mem-api", "apiurl");
    apiUrlInput.setAttribute("aria-label", "自定义 API URL");
    customUrlRow.appendChild(customUrlTitle);
    customUrlRow.appendChild(apiUrlInput);
    const customKeyRow = hd.createElement("div");
    customKeyRow.className = "yd-pref-row";
    customKeyRow.style.display = "none";
    const customKeyTitle = hd.createElement("span");
    customKeyTitle.className = "yd-pref-title";
    customKeyTitle.textContent = "API Key";
    const apiKeyInput = hd.createElement("input");
    apiKeyInput.type = "password";
    apiKeyInput.autocomplete = "off";
    apiKeyInput.className = "yd-input";
    apiKeyInput.placeholder = "留空表示无需 Key";
    apiKeyInput.setAttribute("data-yd-mem-api", "key");
    apiKeyInput.setAttribute("aria-label", "自定义 API Key");
    customKeyRow.appendChild(customKeyTitle);
    customKeyRow.appendChild(apiKeyInput);
    const customSourceRow = hd.createElement("div");
    customSourceRow.className = "yd-pref-row";
    customSourceRow.style.display = "none";
    const customSourceTitle = hd.createElement("span");
    customSourceTitle.className = "yd-pref-title";
    customSourceTitle.textContent = "API 类型";
    const sourceSelect = hd.createElement("select");
    sourceSelect.className = "yd-select";
    sourceSelect.setAttribute("data-yd-mem-api", "source");
    sourceSelect.setAttribute("aria-label", "自定义 API 类型");
    VOLUME_API_SOURCES.forEach(function(src) {
      const o = hd.createElement("option");
      o.value = src;
      o.textContent = src;
      sourceSelect.appendChild(o);
    });
    customSourceRow.appendChild(customSourceTitle);
    customSourceRow.appendChild(sourceSelect);
    const modelRow = hd.createElement("div");
    modelRow.className = "yd-pref-row";
    const modelTitle = hd.createElement("span");
    modelTitle.className = "yd-pref-title";
    modelTitle.textContent = "模型名称（可选）";
    const modelCtrl = hd.createElement("div");
    modelCtrl.className = "yd-mem-api-row";
    const modelInput = hd.createElement("input");
    modelInput.type = "text";
    modelInput.className = "yd-input";
    modelInput.placeholder = "留空沿用默认模型";
    modelInput.setAttribute("list", "yd-mem-model-list");
    modelInput.setAttribute("data-yd-mem-api", "model");
    modelInput.setAttribute("aria-label", "总结模型名称");
    const modelDatalist = hd.createElement("datalist");
    modelDatalist.id = "yd-mem-model-list";
    const fetchModelsBtn = hd.createElement("button");
    fetchModelsBtn.type = "button";
    fetchModelsBtn.className = "yd-mini-link";
    fetchModelsBtn.setAttribute("data-yd-action", "mem-fetch-models");
    fetchModelsBtn.textContent = "拉取模型";
    fetchModelsBtn.style.display = "none";
    modelCtrl.appendChild(modelInput);
    modelCtrl.appendChild(fetchModelsBtn);
    modelRow.appendChild(modelTitle);
    modelRow.appendChild(modelCtrl);
    modelRow.appendChild(modelDatalist);
    const sampleRow = hd.createElement("div");
    sampleRow.className = "yd-pref-row";
    const sampleGrid = hd.createElement("div");
    sampleGrid.className = "yd-mem-range-grid";
    const tempWrap = hd.createElement("div");
    tempWrap.className = "yd-field";
    const tempLbl = hd.createElement("label");
    tempLbl.className = "yd-field-label";
    tempLbl.textContent = "温度（可选）";
    const tempInput = hd.createElement("input");
    tempInput.type = "number";
    tempInput.min = "0";
    tempInput.max = "2";
    tempInput.step = "0.05";
    tempInput.className = "yd-input";
    tempInput.placeholder = "沿用默认";
    tempInput.setAttribute("data-yd-mem-api", "temperature");
    tempInput.setAttribute("aria-label", "总结温度");
    tempWrap.appendChild(tempLbl);
    tempWrap.appendChild(tempInput);
    const maxTokWrap = hd.createElement("div");
    maxTokWrap.className = "yd-field";
    const maxTokLbl = hd.createElement("label");
    maxTokLbl.className = "yd-field-label";
    maxTokLbl.textContent = "最大回复长度（Token）";
    const maxTokInput = hd.createElement("input");
    maxTokInput.type = "number";
    maxTokInput.min = "1";
    maxTokInput.max = "1000000";
    maxTokInput.step = "1";
    maxTokInput.className = "yd-input";
    maxTokInput.placeholder = "沿用默认";
    maxTokInput.setAttribute("data-yd-mem-api", "maxTokens");
    maxTokInput.setAttribute("aria-label", "最大回复长度（Token）");
    maxTokWrap.appendChild(maxTokLbl);
    maxTokWrap.appendChild(maxTokInput);
    sampleGrid.appendChild(tempWrap);
    sampleGrid.appendChild(maxTokWrap);
    const apiHint = hd.createElement("div");
    apiHint.className = "yd-pref-desc";
    apiHint.textContent = "API 与 Key 仅存本机浏览器，恢复出厂默认时保留。";
    sampleRow.appendChild(sampleGrid);
    const apiAdvBox = hd.createElement("details");
    apiAdvBox.className = "yd-mem-adv-box";
    apiAdvBox.setAttribute("data-yd-mem-api-adv", "true");
    const apiAdvSummary = hd.createElement("summary");
    apiAdvSummary.className = "yd-mem-adv-summary";
    apiAdvSummary.textContent = "自定义模型与参数（可选）";
    const apiAdvBody = hd.createElement("div");
    apiAdvBody.className = "yd-mem-adv-body";
    apiAdvBox.appendChild(apiAdvSummary);
    apiAdvBox.appendChild(apiAdvBody);
    const apiHintRow = hd.createElement("div");
    apiHintRow.className = "yd-pref-row";
    apiHintRow.appendChild(apiHint);
    apiList.appendChild(modeRow);
    apiList.appendChild(profileRow);
    apiList.appendChild(customUrlRow);
    apiList.appendChild(customKeyRow);
    apiList.appendChild(customSourceRow);
    apiList.appendChild(apiAdvBox);
    apiAdvBody.appendChild(modelRow);
    apiAdvBody.appendChild(sampleRow);
    apiList.appendChild(apiHintRow);
    apiSec.appendChild(apiList);
    const ctxSec = hd.createElement("div");
    ctxSec.className = "yd-sec";
    buildHelpHead(ctxSec, "总结上下文内容", null, "", null, {
      ruleBadge: "仅存本机",
      ruleTone: "multi"
    });
    const ctxList = hd.createElement("div");
    ctxList.className = "yd-pref-list yd-sec-body";
    const ctxRow = hd.createElement("div");
    ctxRow.className = "yd-pref-row";
    const ctxGrid = hd.createElement("div");
    ctxGrid.className = "yd-mem-ctx-grid";
    const ctxCheckboxes = {};
    [
      { key: "charInfo", label: "角色设定" },
      { key: "persona", label: "用户设定" },
      { key: "worldInfo", label: "世界书" },
      { key: "examples", label: "对话示例" },
      { key: "authorNote", label: "作者注释" },
      { key: "historyVolumes", label: "已有历史总结" }
    ].forEach(function(spec) {
      const lbl = hd.createElement("label");
      lbl.className = "yd-check-item";
      const chk = hd.createElement("input");
      chk.type = "checkbox";
      chk.setAttribute("data-yd-mem-ctx", spec.key);
      chk.addEventListener("change", function() {
        const curCtx = normalizeVolumeContextConfig(loadMemoryPrefs().summaryContext);
        curCtx[spec.key] = Boolean(chk.checked);
        saveMemoryPrefs({ summaryContext: curCtx });
      });
      const span = hd.createElement("span");
      span.textContent = spec.label;
      lbl.appendChild(chk);
      lbl.appendChild(span);
      ctxGrid.appendChild(lbl);
      ctxCheckboxes[spec.key] = chk;
    });
    const ctxHint = hd.createElement("div");
    ctxHint.className = "yd-pref-desc";
    ctxHint.textContent = "生成总结时附带已勾选项，不改动当前对话。";
    ctxRow.appendChild(ctxGrid);
    ctxRow.appendChild(ctxHint);
    ctxList.appendChild(ctxRow);
    const promptRow = hd.createElement("div");
    promptRow.className = "yd-pref-row";
    const promptHead = hd.createElement("div");
    promptHead.className = "yd-pref-row-inline";
    const promptTitle = hd.createElement("span");
    promptTitle.className = "yd-pref-title";
    promptTitle.textContent = "自定义总结提示词";
    const promptBtns = hd.createElement("div");
    promptBtns.className = "yd-mem-vol-actions";
    const fillDefaultPromptBtn = hd.createElement("button");
    fillDefaultPromptBtn.type = "button";
    fillDefaultPromptBtn.className = "yd-mini-link";
    fillDefaultPromptBtn.setAttribute("data-yd-action", "mem-fill-default-summary-prompt");
    fillDefaultPromptBtn.textContent = "填入默认模板";
    const resetPromptBtn = hd.createElement("button");
    resetPromptBtn.type = "button";
    resetPromptBtn.className = "yd-mini-link";
    resetPromptBtn.setAttribute("data-yd-action", "mem-reset-summary-prompt");
    resetPromptBtn.textContent = "恢复默认";
    promptBtns.appendChild(fillDefaultPromptBtn);
    promptBtns.appendChild(resetPromptBtn);
    promptHead.appendChild(promptTitle);
    promptHead.appendChild(promptBtns);
    const summaryPromptArea = hd.createElement("textarea");
    summaryPromptArea.className = "yd-textarea";
    summaryPromptArea.rows = 5;
    summaryPromptArea.placeholder = "留空使用内置默认提示词";
    summaryPromptArea.setAttribute("data-yd-mem-summary-prompt", "true");
    summaryPromptArea.setAttribute("aria-label", "自定义总结提示词");
    promptRow.appendChild(promptHead);
    promptRow.appendChild(summaryPromptArea);
    ctxList.appendChild(promptRow);
    ctxSec.appendChild(ctxList);
    pane.appendChild(switchSec);
    pane.appendChild(paramSec);
    pane.appendChild(apiSec);
    pane.appendChild(ctxSec);
    const state = {
      prevMemoryDepth: DEFAULT_MEMORY_DEPTH,
      prevBatchSize: DEFAULT_VOLUME_BATCH_SIZE
    };
    async function commitMemoryDepthChange(rawStr) {
      if (isCleaned()) return;
      const fallbackDepth = typeof state.prevMemoryDepth === "number" ? state.prevMemoryDepth : DEFAULT_MEMORY_DEPTH;
      let nextDepth;
      try {
        nextDepth = parseDepthInt(rawStr, "保留正文层数");
      } catch (err) {
        layerRow.input.value = String(fallbackDepth);
        showToast(err && err.message ? err.message : String(err), true);
        return;
      }
      if (nextDepth === fallbackDepth) return;
      try {
        await syncRegexChange({
          updateLive: function(list) {
            return applyMemoryDepthToTavernList2(list, nextDepth);
          }
        });
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast(nextDepth === 0 ? "已设为 0 层（有摘要楼层均仅发摘要）" : "已设保留正文层数为最近 " + nextDepth + " 层");
      } catch (err) {
        layerRow.input.value = String(fallbackDepth);
        showToast("更新保留正文层数失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }
    function commitBatchSizeChange(rawStr) {
      if (isCleaned()) return;
      const fallback = state.prevBatchSize || DEFAULT_VOLUME_BATCH_SIZE;
      const n = Number(String(rawStr || "").trim());
      if (!isFinite(n) || Math.floor(n) !== n || n < MIN_VOLUME_BATCH_SIZE || n > MAX_VOLUME_BATCH_SIZE) {
        batchRow.input.value = String(fallback);
        showToast("自动总结间隔需为 " + MIN_VOLUME_BATCH_SIZE + "–" + MAX_VOLUME_BATCH_SIZE + " 的整数", true);
        return;
      }
      if (n === fallback) return;
      saveMemoryPrefs({ volumeBatchSize: n });
      state.prevBatchSize = n;
      showToast("已设自动总结间隔为 " + n + " 层");
      renderMemoryTab(resolveCurrentPresetSafe());
    }
    layerRow.input.addEventListener("change", function() {
      commitMemoryDepthChange(layerRow.input.value);
    });
    layerRow.input.addEventListener("keydown", function(ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        layerRow.input.blur();
      }
    });
    batchRow.input.addEventListener("change", function() {
      commitBatchSizeChange(batchRow.input.value);
    });
    batchRow.input.addEventListener("keydown", function(ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        batchRow.input.blur();
      }
    });
    floorModeSelect.addEventListener("change", function() {
      const nextMode = floorModeSelect.value === "depth" ? "depth" : "floor";
      saveMemoryPrefs({ floorDisplayMode: nextMode });
      renderMemoryTab(resolveCurrentPresetSafe());
      showToast(nextMode === "depth" ? "已切换为倒数深度 (Dx)" : "已切换为楼层号 (#x)");
    });
    function updateSummaryApiVisibility(mode, apiCfg) {
      profileRow.style.display = mode === "profile" ? "" : "none";
      const isCustom = mode === "custom";
      customUrlRow.style.display = isCustom ? "" : "none";
      customKeyRow.style.display = isCustom ? "" : "none";
      customSourceRow.style.display = isCustom ? "" : "none";
      fetchModelsBtn.style.display = isCustom ? "" : "none";
      modelTitle.textContent = isCustom ? "模型名称" : "模型名称（可选）";
      modelInput.placeholder = isCustom ? "填写目标模型名，或点击右侧拉取" : "留空沿用默认模型";
      if (mode === "current" || mode === "profile") {
        apiAdvSummary.textContent = "自定义模型与参数（可选）";
        if (modelRow.parentNode !== apiAdvBody) {
          apiAdvBody.insertBefore(modelRow, sampleRow);
        }
        if (apiCfg && (apiCfg.model || apiCfg.temperature !== "" || apiCfg.maxTokens !== "")) {
          apiAdvBox.open = true;
        }
      } else {
        apiAdvSummary.textContent = "自定义采样参数（可选）";
        if (modelRow.parentNode !== apiList) {
          apiList.insertBefore(modelRow, apiAdvBox);
        }
        if (apiCfg && (apiCfg.temperature !== "" || apiCfg.maxTokens !== "")) {
          apiAdvBox.open = true;
        }
      }
      if (mode === "profile" && apiCfg && apiCfg.legacyProxyName && !apiCfg.profileId) {
        legacyProxyHint.textContent = "原代理预设「" + apiCfg.legacyProxyName + "」已升级为酒馆 API 预设，请重新选择。";
        legacyProxyHint.style.display = "";
      } else {
        legacyProxyHint.textContent = "";
        legacyProxyHint.style.display = "none";
      }
    }
    function populateProfileOptions(apiCfg) {
      const cfg = normalizeVolumeApiConfig(apiCfg);
      const selectedId = cfg.profileId;
      const helpers = resolveVolumeGenHelpers();
      const res = helpers.getConnectionProfiles ? helpers.getConnectionProfiles() : { available: false, reason: "未检测到连接管理器", profiles: [] };
      const list = Array.isArray(res.profiles) ? res.profiles : [];
      profileNameById = {};
      profileSelect.innerHTML = "";
      const emptyOpt = hd.createElement("option");
      emptyOpt.value = "";
      if (!res.available && !list.length) {
        emptyOpt.textContent = res.reason && res.reason.indexOf("禁用") !== -1 ? "连接管理器未启用" : "未检测到酒馆 API 预设";
      } else {
        emptyOpt.textContent = list.length ? "请选择酒馆 API 预设" : "未检测到酒馆 API 预设";
      }
      profileSelect.appendChild(emptyOpt);
      let found = false;
      list.forEach(function(p) {
        if (!p || !p.id) return;
        profileNameById[p.id] = p.name;
        if (p.id === selectedId) found = true;
        const o = hd.createElement("option");
        o.value = p.id;
        o.textContent = p.model ? p.name + " · " + p.model : p.name;
        o.setAttribute("data-profile-name", p.name);
        profileSelect.appendChild(o);
      });
      if (selectedId && !found) {
        const missingLabel = cfg.profileName || selectedId;
        profileNameById[selectedId] = missingLabel;
        const extra = hd.createElement("option");
        extra.value = selectedId;
        extra.textContent = missingLabel + "（当前列表未找到）";
        extra.setAttribute("data-profile-name", missingLabel);
        profileSelect.appendChild(extra);
      }
      profileSelect.value = selectedId || "";
    }
    function patchSummaryApi(patch) {
      const cur = normalizeVolumeApiConfig(loadMemoryPrefs().summaryApi);
      const next = normalizeVolumeApiConfig(Object.assign({}, cur, patch));
      saveMemoryPrefs({ summaryApi: next });
      return next;
    }
    modeSelect.addEventListener("change", function() {
      const next = patchSummaryApi({ mode: modeSelect.value });
      updateSummaryApiVisibility(next.mode, next);
      if (next.mode === "profile") populateProfileOptions(next);
    });
    profileSelect.addEventListener("change", function() {
      const id = profileSelect.value;
      const name = id ? profileNameById[id] || "" : "";
      const next = patchSummaryApi({
        profileId: id,
        profileName: name,
        legacyProxyName: id ? "" : normalizeVolumeApiConfig(loadMemoryPrefs().summaryApi).legacyProxyName
      });
      updateSummaryApiVisibility(next.mode, next);
    });
    profileRefreshBtn.addEventListener("click", function() {
      const cur = normalizeVolumeApiConfig(loadMemoryPrefs().summaryApi);
      populateProfileOptions(cur);
      showToast("已刷新酒馆 API 预设列表");
    });
    apiUrlInput.addEventListener("change", function() {
      const next = patchSummaryApi({ apiurl: apiUrlInput.value });
      apiUrlInput.value = next.apiurl;
    });
    apiKeyInput.addEventListener("change", function() {
      patchSummaryApi({ key: apiKeyInput.value });
    });
    sourceSelect.addEventListener("change", function() {
      patchSummaryApi({ source: sourceSelect.value });
    });
    modelInput.addEventListener("change", function() {
      const next = patchSummaryApi({ model: modelInput.value });
      modelInput.value = next.model;
    });
    tempInput.addEventListener("change", function() {
      const next = patchSummaryApi({ temperature: tempInput.value });
      tempInput.value = next.temperature;
    });
    maxTokInput.addEventListener("change", function() {
      const next = patchSummaryApi({ maxTokens: maxTokInput.value });
      maxTokInput.value = next.maxTokens;
    });
    fetchModelsBtn.addEventListener("click", async function() {
      if (fetchModelsBtn.disabled) return;
      const helpers = resolveVolumeGenHelpers();
      if (!helpers.getModelList) {
        showToast("当前环境不支持拉取模型列表", true);
        return;
      }
      const curUrl = String(apiUrlInput.value || "").trim();
      if (!curUrl) {
        showToast("请先填写 API URL", true);
        return;
      }
      fetchModelsBtn.disabled = true;
      fetchModelsBtn.textContent = "拉取中…";
      try {
        const models = await Promise.resolve(helpers.getModelList({ apiurl: curUrl, key: String(apiKeyInput.value || "").trim() }));
        modelDatalist.innerHTML = "";
        const list = Array.isArray(models) ? models.filter(Boolean) : [];
        list.forEach(function(m) {
          const opt = hd.createElement("option");
          opt.value = String(m);
          modelDatalist.appendChild(opt);
        });
        showToast(list.length ? "已拉取 " + list.length + " 个模型，可在输入框选择" : "该 API 未返回可用模型");
      } catch (err) {
        showToast("拉取模型失败：" + (err && err.message ? err.message : String(err)), true);
      } finally {
        fetchModelsBtn.disabled = false;
        fetchModelsBtn.textContent = "拉取模型";
      }
    });
    summaryPromptArea.addEventListener("change", function() {
      const next = normalizeVolumeSummaryPrompt(summaryPromptArea.value);
      saveMemoryPrefs({ summaryPrompt: next });
      summaryPromptArea.value = next;
    });
    fillDefaultPromptBtn.addEventListener("click", function() {
      summaryPromptArea.value = DEFAULT_VOLUME_SUMMARY_PROMPT;
      saveMemoryPrefs({ summaryPrompt: DEFAULT_VOLUME_SUMMARY_PROMPT });
      showToast("已填入默认总结提示词");
    });
    resetPromptBtn.addEventListener("click", function() {
      summaryPromptArea.value = "";
      saveMemoryPrefs({ summaryPrompt: "" });
      showToast("已恢复默认总结提示词");
    });
    function syncSettings(preset) {
      const prompts = preset && preset.prompts;
      setSwitchVisual(notesRow.sw, isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false), "启用笔记");
      setSwitchVisual(summaryRow.sw, isPresetPromptEnabled(prompts, SUMMARY_MODULE_ID, false), "启用摘要");
      setSwitchVisual(volumesRow.sw, isPresetPromptEnabled(prompts, VOLUMES_MODULE_ID, true), "启用总结");
      const memPrefs = loadMemoryPrefs();
      setSwitchVisual(autoVolRow.sw, memPrefs.autoVolumeEnabled, "启用自动总结");
      const depthCfg = readLiveMemoryDepth(preset);
      state.prevMemoryDepth = depthCfg.memoryDepth;
      layerRow.input.disabled = !(depthCfg.nearPresent || depthCfg.farPresent);
      if (hd.activeElement !== layerRow.input && layerRow.input.value !== String(depthCfg.memoryDepth)) {
        layerRow.input.value = String(depthCfg.memoryDepth);
      }
      state.prevBatchSize = memPrefs.volumeBatchSize;
      if (hd.activeElement !== batchRow.input && batchRow.input.value !== String(memPrefs.volumeBatchSize)) {
        batchRow.input.value = String(memPrefs.volumeBatchSize);
      }
      const nextFloorMode = memPrefs.floorDisplayMode === "depth" ? "depth" : "floor";
      if (hd.activeElement !== floorModeSelect && floorModeSelect.value !== nextFloorMode) {
        floorModeSelect.value = nextFloorMode;
      }
      const apiCfg = normalizeVolumeApiConfig(memPrefs.summaryApi);
      if (hd.activeElement !== modeSelect) modeSelect.value = apiCfg.mode;
      updateSummaryApiVisibility(apiCfg.mode, apiCfg);
      if (hd.activeElement !== profileSelect) populateProfileOptions(apiCfg);
      if (hd.activeElement !== apiUrlInput) apiUrlInput.value = apiCfg.apiurl;
      if (hd.activeElement !== apiKeyInput) apiKeyInput.value = apiCfg.key;
      if (hd.activeElement !== sourceSelect) sourceSelect.value = apiCfg.source;
      if (hd.activeElement !== modelInput) modelInput.value = apiCfg.model;
      if (hd.activeElement !== tempInput) tempInput.value = apiCfg.temperature;
      if (hd.activeElement !== maxTokInput) maxTokInput.value = apiCfg.maxTokens;
      const ctxCfg = normalizeVolumeContextConfig(memPrefs.summaryContext);
      Object.keys(ctxCheckboxes).forEach(function(k) {
        ctxCheckboxes[k].checked = Boolean(ctxCfg[k]);
      });
      if (hd.activeElement !== summaryPromptArea) {
        summaryPromptArea.value = normalizeVolumeSummaryPrompt(memPrefs.summaryPrompt);
      }
      return depthCfg.memoryDepth;
    }
    return {
      pane,
      syncSettings
    };
  }

  // raw_data_cache/ui/panel/tabs/memory/index.js
  function createMemoryTab(ctx) {
    const { hd, body } = ctx;
    const {
      ICON_SPECS,
      createSvgIcon,
      hideToast,
      isMemoryUndoToastActive,
      showToast,
      buildHelpHead,
      openConfirmModal,
      closeMemoryConfirmModal,
      closeMemoryModal,
      openMemoryModal,
      openNoteItemModal,
      openNotesPreviewModal,
      openNotesHistoryModal,
      openVolumeModal,
      copyTextToClipboard
    } = ctx.ui;
    const {
      isCleaned,
      beginSelfUpdate,
      endSelfUpdate,
      mutatePreset,
      syncRegexChange,
      renderFromPreset,
      mutateSessionNotes,
      commitNewVolumeFloor,
      commitVolumeOperation,
      setFloatingAddButton
    } = ctx;
    let memoryView = null;
    let memoryMode = "notes";
    const tabFilters = { notes: "active", summary: "visible", volumes: "all" };
    const tabSearch = { notes: "", summary: "", volumes: "" };
    const FILTER_OPTIONS_BY_MODE = {
      notes: [
        { value: "active", label: "生效中" },
        { value: "locked", label: "已锁定" },
        { value: "unlocked", label: "未锁定" },
        { value: "archived", label: "已归档" }
      ],
      summary: [
        { value: "visible", label: "未隐藏" },
        { value: "has_summary", label: "仅有摘要" },
        { value: "no_summary", label: "无摘要" },
        { value: "sending", label: "摘要生效中" },
        { value: "hidden", label: "已隐藏" },
        { value: "all", label: "全部" }
      ],
      volumes: [
        { value: "all", label: "全部" },
        { value: "enabled", label: "启用中" },
        { value: "disabled", label: "已停用" }
      ]
    };
    const SEARCH_PLACEHOLDER_BY_MODE = {
      notes: "搜编号、关键词或正文…",
      summary: "搜楼层号、关键词或摘要…",
      volumes: "搜标题、楼层、关键词或正文…"
    };
    let selectMode = false;
    let selectedKeys = {};
    let memoryQueue = Promise.resolve();
    let lastUndoRecord = null;
    let lastObservedChatId = null;
    function collectExistingChatKeywords() {
      const bag = [];
      try {
        const notesLoaded = readChatNotesStoreSafe();
        if (notesLoaded.ok && notesLoaded.store && Array.isArray(notesLoaded.store.floors)) {
          notesLoaded.store.floors.forEach(function(f) {
            if (f && Array.isArray(f.keywords)) {
              f.keywords.forEach(function(k) {
                bag.push(k);
              });
            }
          });
        }
      } catch (e) {
      }
      try {
        const msgLoaded = loadAllChatMessagesSafe(false);
        if (msgLoaded.ok && Array.isArray(msgLoaded.messages)) {
          msgLoaded.messages.forEach(function(m) {
            if (!m) return;
            if (isVolumeMessage(m)) {
              const inner = parseMessageMemoryBlocks(getMsgRawText(m)).filter(function(b) {
                return b.kind === "recap";
              })[0];
              if (inner) {
                const afterTitle = String(inner.inner || "").replace(/^\s*【[^】\r\n]+】\s*/, "");
                parseKeywordsHeader(afterTitle).keywords.forEach(function(k) {
                  bag.push(k);
                });
              }
            } else {
              parseMessageMemoryBlocks(getMsgRawText(m)).forEach(function(blk) {
                if (blk.kind === "summary") {
                  parseKeywordsHeader(blk.inner).keywords.forEach(function(k) {
                    bag.push(k);
                  });
                }
              });
            }
          });
        }
      } catch (e) {
      }
      return normalizeKeywordsList(bag);
    }
    function toggleKeywordSearch(kw) {
      const clean = String(kw || "").trim();
      if (!clean || memoryMode === "settings") return;
      const next = tabSearch[memoryMode] === clean ? "" : clean;
      tabSearch[memoryMode] = next;
      if (memoryView && memoryView.searchInput) {
        memoryView.searchInput.value = next;
        memoryView.searchClearBtn.style.display = next ? "" : "none";
      }
      renderMemoryTab(resolveCurrentPresetSafe());
    }
    function createKeywordPillRow(keywords, activeQuery) {
      const list = normalizeKeywordsList(keywords);
      if (!list.length) return null;
      const q = String(activeQuery || "").trim().toLowerCase();
      const row = hd.createElement("div");
      row.className = "yd-mem-kw-row";
      list.forEach(function(kw) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-mem-kw-pill" + (q && q === kw.toLowerCase() ? " is-active" : "");
        btn.setAttribute("data-yd-kw-pill", kw);
        btn.textContent = kw;
        btn.title = q && q === kw.toLowerCase() ? "点击取消筛选" : "点击按关键词「" + kw + "」筛选";
        btn.addEventListener("click", function(ev) {
          ev.stopPropagation();
          toggleKeywordSearch(kw);
        });
        row.appendChild(btn);
      });
      return row;
    }
    const selection = {
      isActive: function() {
        return selectMode;
      },
      has: function(key) {
        return Boolean(selectedKeys[key]);
      },
      toggle: function(key) {
        if (selectedKeys[key]) delete selectedKeys[key];
        else selectedKeys[key] = true;
        renderMemoryTab(resolveCurrentPresetSafe());
      },
      toggleMode: function() {
        selectMode = !selectMode;
        selectedKeys = {};
        renderMemoryTab(resolveCurrentPresetSafe());
      },
      exit: function() {
        selectMode = false;
        selectedKeys = {};
      },
      pruneToKeys: function(validKeys) {
        const allowed = {};
        (validKeys || []).forEach(function(k) {
          allowed[k] = true;
        });
        Object.keys(selectedKeys).forEach(function(k) {
          if (!allowed[k]) delete selectedKeys[k];
        });
      },
      selectedList: function(orderedKeys) {
        return (orderedKeys || []).filter(function(k) {
          return Boolean(selectedKeys[k]);
        });
      },
      setAll: function(orderedKeys, checked) {
        selectedKeys = {};
        if (checked) {
          (orderedKeys || []).forEach(function(k) {
            selectedKeys[k] = true;
          });
        }
        renderMemoryTab(resolveCurrentPresetSafe());
      }
    };
    function readLiveMemoryDepth(preset) {
      const regexApi = resolveRegexApi();
      let liveList = [];
      if (regexApi && regexApi.getTavernRegexes) {
        try {
          const res = regexApi.getTavernRegexes({ type: "preset", name: "in_use" });
          if (Array.isArray(res)) liveList = res;
        } catch (e) {
        }
      }
      const presetScripts = preset && preset.extensions && Array.isArray(preset.extensions.regex_scripts) ? preset.extensions.regex_scripts : [];
      const normalized = normalizeRegexList(liveList.length ? liveList : presetScripts);
      return resolveSummaryDepthConfig(normalized);
    }
    function isPresetPromptEnabled(prompts, moduleId, fallbackWhenMissing) {
      const list = Array.isArray(prompts) ? prompts : [];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p && getPromptId(p) === moduleId) {
          return Boolean(p.enabled);
        }
      }
      return Boolean(fallbackWhenMissing);
    }
    async function togglePresetMemoryModule(moduleId, labelText) {
      if (isCleaned() || typeof mutatePreset !== "function") return;
      let nextEnabled = false;
      let found = false;
      try {
        await mutatePreset(function(p) {
          const list = p && Array.isArray(p.prompts) ? p.prompts : [];
          for (let i = 0; i < list.length; i++) {
            if (list[i] && getPromptId(list[i]) === moduleId) {
              nextEnabled = !Boolean(list[i].enabled);
              list[i].enabled = nextEnabled;
              found = true;
              break;
            }
          }
        });
        if (!found) {
          showToast("当前预设中未找到「" + labelText + "」开关模块", true);
          return;
        }
        if (!isCleaned()) {
          showToast((nextEnabled ? "已开启" : "已关闭") + "「" + labelText + "」");
        }
      } catch (err) {
        if (!isCleaned()) {
          showToast("切换「" + labelText + "」失败：" + (err && err.message ? err.message : String(err)), true);
        }
      }
    }
    function setSwitchVisual(btn, checked, ariaLabel) {
      if (!btn) return;
      const flag = Boolean(checked);
      btn.classList.toggle("is-checked", flag);
      btn.setAttribute("aria-checked", String(flag));
      if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
    }
    function createSelectCheckbox(itemKey, checked) {
      const chk = hd.createElement("input");
      chk.type = "checkbox";
      chk.className = "yd-mem-check";
      chk.checked = Boolean(checked);
      chk.setAttribute("aria-label", "选中条目");
      chk.setAttribute("data-yd-mem-select-item", itemKey);
      chk.addEventListener("change", function(ev) {
        ev.stopPropagation();
        selection.toggle(itemKey);
      });
      return chk;
    }
    function setBannerWithLink(bannerEl, messageText, showSettingsLink) {
      bannerEl.innerHTML = "";
      const txt = hd.createElement("span");
      txt.textContent = messageText;
      bannerEl.appendChild(txt);
      if (showSettingsLink) {
        const linkBtn = hd.createElement("button");
        linkBtn.type = "button";
        linkBtn.className = "yd-mem-banner-link";
        linkBtn.setAttribute("data-yd-action", "mem-goto-settings");
        linkBtn.textContent = "前往设置";
        linkBtn.addEventListener("click", function() {
          selection.exit();
          memoryMode = "settings";
          renderMemoryTab(resolveCurrentPresetSafe());
        });
        bannerEl.appendChild(linkBtn);
      }
    }
    function renderBatchBar(barEl, orderedKeys, actions) {
      const picked = selection.selectedList(orderedKeys);
      const allSelected = orderedKeys.length > 0 && picked.length === orderedKeys.length;
      barEl.innerHTML = "";
      barEl.style.display = "";
      const topRow = hd.createElement("div");
      topRow.className = "yd-mem-batch-top";
      const toggleAllBtn = hd.createElement("button");
      toggleAllBtn.type = "button";
      toggleAllBtn.className = "yd-mini-link";
      toggleAllBtn.setAttribute("data-yd-action", "mem-batch-toggle-all");
      toggleAllBtn.textContent = allSelected ? "取消全选" : "全选";
      toggleAllBtn.addEventListener("click", function() {
        selection.setAll(orderedKeys, !allSelected);
      });
      const countEl = hd.createElement("span");
      countEl.className = "yd-mem-batch-count";
      countEl.textContent = "已选 " + picked.length + " / " + orderedKeys.length + " 项";
      topRow.appendChild(toggleAllBtn);
      topRow.appendChild(countEl);
      const actRow = hd.createElement("div");
      actRow.className = "yd-mem-batch-actions";
      (actions || []).forEach(function(act) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = act.danger ? "yd-mini-link is-danger" : "yd-mini-link";
        btn.setAttribute("data-yd-mem-batch-action", act.key);
        btn.textContent = act.label;
        btn.disabled = picked.length === 0;
        btn.addEventListener("click", function() {
          if (!picked.length) return;
          act.onClick(picked);
        });
        actRow.appendChild(btn);
      });
      barEl.appendChild(topRow);
      barEl.appendChild(actRow);
    }
    function loadAllChatMessagesSafe(includeSwipes) {
      const chatApi = resolveChatMessagesApi();
      if (!chatApi) {
        return {
          ok: false,
          sessionOpen: false,
          chatId: null,
          error: "未检测到聊天记录接口，请确认已启用酒馆助手",
          messages: []
        };
      }
      const chatState = resolveActiveChatId();
      if (chatState.known && !chatState.chatId) {
        return {
          ok: true,
          sessionOpen: false,
          chatId: null,
          error: "",
          messages: []
        };
      }
      try {
        let messages = [];
        const opts = includeSwipes ? { include_swipes: true } : void 0;
        if (typeof chatApi.getLastMessageId === "function") {
          const lastId = chatApi.getLastMessageId();
          if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) {
            return {
              ok: true,
              sessionOpen: chatState.known,
              chatId: chatState.chatId,
              error: "",
              messages: []
            };
          }
          messages = opts ? chatApi.getChatMessages("0-" + Math.floor(lastId), opts) : chatApi.getChatMessages("0-" + Math.floor(lastId));
        } else {
          return {
            ok: true,
            sessionOpen: chatState.known,
            chatId: chatState.chatId,
            error: "",
            messages: []
          };
        }
        if (!Array.isArray(messages)) {
          return {
            ok: true,
            sessionOpen: chatState.known,
            chatId: chatState.chatId,
            error: "",
            messages: []
          };
        }
        return {
          ok: true,
          sessionOpen: chatState.known ? true : messages.length > 0,
          chatId: chatState.chatId,
          error: "",
          messages
        };
      } catch (err) {
        return {
          ok: false,
          sessionOpen: false,
          chatId: chatState.chatId,
          error: "读取聊天记录失败：" + (err && err.message ? err.message : String(err)),
          messages: []
        };
      }
    }
    function handleChatChanged() {
      lastUndoRecord = null;
      selection.exit();
      if (typeof closeMemoryConfirmModal === "function") closeMemoryConfirmModal();
      if (typeof closeMemoryModal === "function") closeMemoryModal();
      if (typeof isMemoryUndoToastActive === "function" && isMemoryUndoToastActive() && typeof hideToast === "function") {
        hideToast();
      }
    }
    function isChatMismatch(expectedChatId, currentChatId) {
      return expectedChatId !== void 0 && expectedChatId !== null && currentChatId !== expectedChatId;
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
    async function editVolumeFloor(volume, nextTitle, nextBody, expectedChatId, nextKeywords) {
      return commitVolumeOperation(async function() {
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.setChatMessages) {
          return { ok: false, error: "未检测到酒馆消息写入接口" };
        }
        const loadedPlain = loadAllChatMessagesSafe(false);
        if (!loadedPlain.ok || !loadedPlain.sessionOpen) {
          return { ok: false, error: loadedPlain.error || "当前未打开聊天会话，操作已取消" };
        }
        if (isChatMismatch(expectedChatId, loadedPlain.chatId)) {
          return { ok: false, error: "聊天会话已切换，操作已取消" };
        }
        const loadedSwipes = loadAllChatMessagesSafe(true);
        const swipeMsg = loadedSwipes.ok ? loadedSwipes.messages.find(function(m, idx) {
          return getMsgFloorId(m, idx) === volume.messageId;
        }) : null;
        const plainMsg = loadedPlain.messages.find(function(m, idx) {
          return getMsgFloorId(m, idx) === volume.messageId;
        });
        const targetMsg = plainMsg || swipeMsg;
        if (!targetMsg) {
          return { ok: false, error: "未找到该总结楼层，可能已被删除" };
        }
        const cleanTitle = String(nextTitle || "").replace(/[\r\n]+/g, " ").trim() || volume.title;
        const formatted = formatVolumeRecapMessage(cleanTitle, nextBody, nextKeywords);
        const extraMeta = Object.assign({}, targetMsg.extra && typeof targetMsg.extra === "object" ? targetMsg.extra : {});
        const nextVolMeta = { id: volume.id, title: cleanTitle, isVolume: true };
        extraMeta[VOLUME_EXTRA_KEY] = nextVolMeta;
        if (extraMeta.extra && typeof extraMeta.extra === "object" && !Array.isArray(extraMeta.extra)) {
          extraMeta.extra = Object.assign({}, extraMeta.extra);
          extraMeta.extra[VOLUME_EXTRA_KEY] = nextVolMeta;
        }
        const updateMsg = {
          message_id: volume.messageId,
          message: formatted,
          extra: extraMeta
        };
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages([updateMsg], { refresh: "affected" }));
        } finally {
          endSelfUpdate();
        }
        if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        if (!isCleaned()) showToast("已更新「" + cleanTitle + "」总结");
        return { ok: true };
      });
    }
    async function toggleSingleVolumeHidden(volume, hiddenFlag, expectedChatId) {
      return batchToggleVolumesHidden(
        [volume],
        hiddenFlag,
        expectedChatId,
        hiddenFlag ? "已停用「" + volume.title + "」（保留楼层，不发给 AI）" : "已启用「" + volume.title + "」"
      );
    }
    async function batchToggleVolumesHidden(volumes, hiddenFlag, expectedChatId, customToast) {
      return commitVolumeOperation(async function() {
        const list = Array.isArray(volumes) ? volumes.filter(Boolean) : [];
        if (!list.length) return { ok: false, error: "未选中总结楼层" };
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.setChatMessages) {
          return { ok: false, error: "未检测到酒馆消息写入接口" };
        }
        const loaded = loadAllChatMessagesSafe(false);
        if (!loaded.ok || !loaded.sessionOpen) {
          return { ok: false, error: loaded.error || "当前未打开聊天会话" };
        }
        if (isChatMismatch(expectedChatId, loaded.chatId)) {
          return { ok: false, error: "聊天会话已切换，操作已取消" };
        }
        const payload = list.map(function(v) {
          return { message_id: v.messageId, is_hidden: Boolean(hiddenFlag) };
        });
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages(payload, { refresh: "affected" }));
        } finally {
          endSelfUpdate();
        }
        if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        if (!isCleaned()) {
          showToast(customToast || (hiddenFlag ? "已停用 " : "已启用 ") + payload.length + " 卷总结");
        }
        return { ok: true };
      });
    }
    async function toggleCoveredFloorsHidden(volume, hiddenFlag, expectedChatId) {
      return batchToggleCoveredFloorsHidden([volume], hiddenFlag, expectedChatId);
    }
    async function batchToggleCoveredFloorsHidden(volumes, hiddenFlag, expectedChatId) {
      return commitVolumeOperation(async function() {
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.setChatMessages) {
          return { ok: false, error: "未检测到酒馆消息写入接口" };
        }
        const seen = {};
        const ids = [];
        (Array.isArray(volumes) ? volumes : []).forEach(function(v) {
          if (!v || !Array.isArray(v.coveredMessageIds)) return;
          v.coveredMessageIds.forEach(function(mid) {
            if (seen[mid]) return;
            seen[mid] = true;
            ids.push(mid);
          });
        });
        if (!ids.length) {
          return { ok: false, error: "所选总结未关联原楼层" };
        }
        const loaded = loadAllChatMessagesSafe(false);
        if (!loaded.ok || !loaded.sessionOpen) {
          return { ok: false, error: loaded.error || "当前未打开聊天会话" };
        }
        if (isChatMismatch(expectedChatId, loaded.chatId)) {
          return { ok: false, error: "聊天会话已切换，操作已取消" };
        }
        const payload = ids.map(function(mid) {
          return { message_id: mid, is_hidden: Boolean(hiddenFlag) };
        });
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages(payload, { refresh: "affected" }));
        } finally {
          endSelfUpdate();
        }
        if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        if (!isCleaned()) {
          showToast((hiddenFlag ? "已隐藏 " : "已恢复显示 ") + payload.length + " 条原楼层（保留存档）");
        }
        return { ok: true };
      });
    }
    async function deleteVolumeFloor(volume, expectedChatId) {
      return batchDeleteVolumeFloors([volume], expectedChatId, true);
    }
    async function batchDeleteVolumeFloors(volumes, expectedChatId, singleMode) {
      return commitVolumeOperation(async function() {
        const targets = Array.isArray(volumes) ? volumes.filter(Boolean) : [];
        if (!targets.length) return { ok: false, error: "未选中总结楼层" };
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.deleteChatMessages) {
          return { ok: false, error: "未检测到酒馆助手 deleteChatMessages 接口，请确认版本" };
        }
        const loadedPlain = loadAllChatMessagesSafe(false);
        if (!loadedPlain.ok || !loadedPlain.sessionOpen) {
          return { ok: false, error: loadedPlain.error || "当前未打开聊天会话" };
        }
        if (isChatMismatch(expectedChatId, loadedPlain.chatId)) {
          return { ok: false, error: "聊天会话已切换，操作已取消" };
        }
        const loadedSwipes = loadAllChatMessagesSafe(true);
        const swipeById = {};
        if (loadedSwipes.ok) {
          loadedSwipes.messages.forEach(function(sm, idx) {
            swipeById[getMsgFloorId(sm, idx)] = sm;
          });
        }
        const plainById = {};
        loadedPlain.messages.forEach(function(pm, idx) {
          plainById[getMsgFloorId(pm, idx)] = pm;
        });
        const validVolIds = {};
        const deleteMsgIds = [];
        for (let i = 0; i < targets.length; i++) {
          const vol = targets[i];
          const liveVolMsg = plainById[vol.messageId];
          if (!liveVolMsg || !isVolumeMessage(liveVolMsg)) {
            return { ok: false, error: "未找到对应总结楼层，可能已被删除或移动" };
          }
          const liveVolMeta = getVolumeMeta(liveVolMsg);
          const liveVolId = String(liveVolMeta && liveVolMeta.id || vol.id || "").trim();
          if (liveVolId !== String(vol.id || "").trim()) {
            return { ok: false, error: "总结楼层索引已变化，请刷新列表后重试" };
          }
          validVolIds[liveVolId] = true;
          deleteMsgIds.push(vol.messageId);
        }
        deleteMsgIds.sort(function(a, b) {
          return a - b;
        });
        const restoreUpdates = [];
        loadedPlain.messages.forEach(function(pm, idx) {
          if (!pm || isVolumeMessage(pm)) return;
          const cid = getMsgFloorId(pm, idx);
          const src = swipeById[cid] || pm;
          const coverId = getMessageVolumeCoverId(src) || getMessageVolumeCoverId(pm);
          if (!coverId || !validVolIds[coverId]) return;
          const upd = buildSwipeExtraUpdatePayload(src, function(info) {
            delete info[VOLUME_COVER_EXTRA_KEY];
          }, false);
          if (upd) restoreUpdates.push(upd);
        });
        beginSelfUpdate();
        try {
          if (restoreUpdates.length > 0) {
            await Promise.resolve(chatApi.setChatMessages(restoreUpdates, { refresh: "none" }));
          }
          await Promise.resolve(chatApi.deleteChatMessages(deleteMsgIds, { refresh: "all" }));
        } finally {
          endSelfUpdate();
        }
        if (!isCleaned() && memoryView) renderMemoryTab(resolveCurrentPresetSafe());
        if (!isCleaned()) {
          const headText = singleMode ? "已删除「" + targets[0].title + "」" : "已删除 " + targets.length + " 卷总结";
          showToast(headText + (restoreUpdates.length > 0 ? "，并恢复 " + restoreUpdates.length + " 条原楼层" : ""));
        }
        return { ok: true };
      });
    }
    function batchDeleteSummaryBlocks(targets, expectedChatId) {
      memoryQueue = memoryQueue.then(async function() {
        if (isCleaned()) return;
        const list = Array.isArray(targets) ? targets.filter(Boolean) : [];
        if (!list.length) return;
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.setChatMessages) {
          showToast("未检测到酒馆消息写入接口", true);
          return;
        }
        const loaded = loadAllChatMessagesSafe(false);
        if (!loaded.ok || !loaded.sessionOpen) {
          showToast(loaded.error || "当前未打开聊天会话，操作已取消", true);
          return;
        }
        if (isChatMismatch(expectedChatId, loaded.chatId)) {
          showToast("聊天会话已切换，操作已取消", true);
          return;
        }
        const grouped = {};
        list.forEach(function(t) {
          const key = String(t.messageId);
          if (!grouped[key]) grouped[key] = [];
          grouped[key].push(t);
        });
        const updates = [];
        let removedCount = 0;
        Object.keys(grouped).forEach(function(midStr) {
          const messageId = Number(midStr);
          const targetMsg = loaded.messages.find(function(m, idx) {
            return getMsgFloorId(m, idx) === messageId;
          });
          if (!targetMsg) return;
          const rawText = getMsgRawText(targetMsg);
          let nextText = rawText;
          grouped[midStr].slice().sort(function(a, b) {
            return b.blockIndex - a.blockIndex;
          }).forEach(function(item) {
            const updated = deleteMemoryBlockInText(nextText, item.kind, item.blockIndex);
            if (updated !== nextText) {
              nextText = updated;
              removedCount += 1;
            }
          });
          if (nextText !== rawText) {
            updates.push({ message_id: messageId, message: nextText });
          }
        });
        if (!updates.length) return;
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages(updates, { refresh: "affected" }));
          if (isCleaned()) return;
          if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
          showToast("已删除 " + removedCount + " 条摘要");
        } catch (err) {
          if (!isCleaned()) showToast("批量删除摘要失败：" + (err && err.message ? err.message : String(err)), true);
        } finally {
          endSelfUpdate();
        }
      });
      return memoryQueue;
    }
    function openGenerateVolumeDialog(existingVolume) {
      if (isCleaned()) return;
      const preset = resolveCurrentPresetSafe();
      if (!existingVolume && !isVolumesModuleToggleOn(preset && preset.prompts)) {
        showToast("请先在「记忆 → 设置」开启「启用总结」后再新增总结", true);
        return;
      }
      const loadedMsgs = loadAllChatMessagesSafe(false);
      if (!loadedMsgs.ok) {
        showToast(loadedMsgs.error || "读取聊天记录失败", true);
        return;
      }
      if (!loadedMsgs.sessionOpen) {
        showToast("当前未打开聊天会话，请先打开一个对话后再新增总结", true);
        return;
      }
      if (!loadedMsgs.messages.length) {
        showToast("当前会话暂无消息，无法新增总结", true);
        return;
      }
      const depthCfg = readLiveMemoryDepth(preset);
      const memPrefs = loadMemoryPrefs();
      openVolumeModal({
        mode: existingVolume ? "edit" : "create",
        volume: existingVolume || null,
        messages: loadedMsgs.messages,
        keepRawFloors: depthCfg.memoryDepth,
        batchSize: memPrefs.volumeBatchSize,
        existingKeywords: collectExistingChatKeywords(),
        chatId: loadedMsgs.chatId,
        onSave: async function(payload) {
          if (payload.mode === "edit" && payload.existingVolume) {
            return editVolumeFloor(payload.existingVolume, payload.title, payload.text, payload.expectedChatId, payload.keywords);
          }
          return commitNewVolumeFloor({
            title: payload.title,
            startFloor: payload.startFloor,
            endFloor: payload.endFloor,
            targetMessageIds: payload.targetMessageIds,
            targetFingerprints: payload.targetFingerprints,
            keywords: payload.keywords,
            text: payload.text,
            hideFloors: payload.hideFloors,
            expectedChatId: payload.expectedChatId
          });
        }
      });
    }
    function applyChatMemoryUpdate(messageId, updaterFn, okToast, expectedChatId, expectedFingerprint) {
      memoryQueue = memoryQueue.then(async function() {
        if (isCleaned()) return;
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.setChatMessages) {
          showToast("未检测到酒馆消息写入接口", true);
          return;
        }
        const loaded = loadAllChatMessagesSafe(false);
        if (!loaded.ok) {
          showToast(loaded.error || "读取聊天记录失败", true);
          return;
        }
        if (!loaded.sessionOpen) {
          showToast("当前未打开聊天会话，操作已取消", true);
          return;
        }
        if (isChatMismatch(expectedChatId, loaded.chatId)) {
          showToast("聊天会话已切换，操作已取消", true);
          return;
        }
        let targetMsgId = messageId;
        if (expectedFingerprint && typeof expectedFingerprint === "object") {
          targetMsgId = resolveAnchoredMessageId(loaded.messages, expectedFingerprint);
          if (targetMsgId < 0) {
            showToast("目标楼层内容已变动或被删除，操作已取消", true);
            if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
            return;
          }
        }
        const targetMsg = loaded.messages.find(function(m, idx) {
          return getMsgFloorId(m, idx) === targetMsgId;
        });
        if (!targetMsg) {
          showToast("未找到 #" + messageId + " 层消息，可能已被删除", true);
          if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
          return;
        }
        const rawText = getMsgRawText(targetMsg);
        const nextText = updaterFn(rawText);
        if (nextText === rawText) return;
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages([{ message_id: targetMsgId, message: nextText }], { refresh: "affected" }));
          if (isCleaned()) return;
          const undoSnap = { chatId: loaded.chatId, messageId: targetMsgId, prevText: rawText, nextText };
          lastUndoRecord = undoSnap;
          if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
          if (okToast) {
            showToast({
              msg: okToast,
              durationMs: 4800,
              actionLabel: "撤销",
              isMemoryUndoToast: true,
              onAction: function() {
                return undoLastMemoryUpdate(undoSnap);
              }
            });
          }
        } catch (err) {
          if (!isCleaned()) showToast("更新楼层记忆失败：" + (err && err.message ? err.message : String(err)), true);
        } finally {
          endSelfUpdate();
        }
      });
      return memoryQueue;
    }
    function undoLastMemoryUpdate(undoSnap) {
      if (!undoSnap || undoSnap !== lastUndoRecord) return memoryQueue;
      memoryQueue = memoryQueue.then(async function() {
        if (isCleaned() || undoSnap !== lastUndoRecord) return;
        lastUndoRecord = null;
        const chatApi = resolveChatMessagesApi();
        if (!chatApi || !chatApi.setChatMessages) {
          showToast("未检测到酒馆消息写入接口", true);
          return;
        }
        const loaded = loadAllChatMessagesSafe(false);
        if (!loaded.ok) {
          showToast(loaded.error || "读取聊天记录失败", true);
          return;
        }
        if (!loaded.sessionOpen) {
          showToast("当前未打开聊天会话，无法撤销", true);
          return;
        }
        if (isChatMismatch(undoSnap.chatId, loaded.chatId)) {
          showToast("聊天会话已切换，已取消撤销", true);
          return;
        }
        const targetMsg = loaded.messages.find(function(m, idx) {
          return getMsgFloorId(m, idx) === undoSnap.messageId;
        });
        if (!targetMsg) {
          showToast("目标楼层已不存在，无法撤销", true);
          return;
        }
        const curText = getMsgRawText(targetMsg);
        if (curText !== undoSnap.nextText) {
          showToast("该楼层内容已再次改动，已取消撤销", true);
          return;
        }
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages([{ message_id: undoSnap.messageId, message: undoSnap.prevText }], { refresh: "affected" }));
          if (isCleaned()) return;
          if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
          showToast("已撤销刚才的记忆修改");
        } catch (err) {
          if (!isCleaned()) showToast("撤销失败：" + (err && err.message ? err.message : String(err)), true);
        } finally {
          endSelfUpdate();
        }
      });
      return memoryQueue;
    }
    function formatHistoryTime(ts) {
      if (!ts || !isFinite(ts)) return "";
      try {
        const d = new Date(ts);
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        const ss = String(d.getSeconds()).padStart(2, "0");
        return hh + ":" + mm + ":" + ss;
      } catch (e) {
        return "";
      }
    }
    function createMemoryView() {
      const modeTabs = hd.createElement("div");
      modeTabs.className = "yd-mem-mode-tabs";
      const modeBtns = {};
      [
        { key: "notes", label: "笔记" },
        { key: "summary", label: "摘要" },
        { key: "volumes", label: "总结" },
        { key: "settings", label: "设置" }
      ].forEach(function(md) {
        const mBtn = hd.createElement("button");
        mBtn.type = "button";
        mBtn.className = "yd-mem-mode-btn" + (memoryMode === md.key ? " is-active" : "");
        mBtn.setAttribute("data-yd-mem-mode", md.key);
        mBtn.textContent = md.label;
        mBtn.addEventListener("click", function() {
          if (memoryMode === md.key) return;
          selection.exit();
          memoryMode = md.key;
          renderMemoryTab(resolveCurrentPresetSafe());
        });
        modeBtns[md.key] = mBtn;
        modeTabs.appendChild(mBtn);
      });
      const settingsController = createMemorySettingsPane({
        hd,
        buildHelpHead,
        showToast,
        isCleaned,
        syncRegexChange,
        applyMemoryDepthToTavernList,
        renderFromPreset,
        togglePresetMemoryModule,
        resolveCurrentPresetSafe,
        renderMemoryTab,
        setSwitchVisual,
        isPresetPromptEnabled,
        readLiveMemoryDepth
      });
      const searchBar = hd.createElement("div");
      searchBar.className = "yd-mem-search-bar";
      searchBar.setAttribute("data-yd-mem-search-bar", "true");
      const searchWrap = hd.createElement("div");
      searchWrap.className = "yd-mem-search-wrap";
      const searchInput = hd.createElement("input");
      searchInput.type = "search";
      searchInput.className = "yd-input yd-mem-search-input";
      searchInput.setAttribute("data-yd-mem-search", "true");
      searchInput.setAttribute("aria-label", "搜索记忆");
      const searchClearBtn = hd.createElement("button");
      searchClearBtn.type = "button";
      searchClearBtn.className = "yd-mem-search-clear";
      searchClearBtn.setAttribute("data-yd-action", "mem-search-clear");
      searchClearBtn.setAttribute("aria-label", "清空搜索");
      searchClearBtn.textContent = "×";
      searchClearBtn.style.display = "none";
      searchWrap.appendChild(searchInput);
      searchWrap.appendChild(searchClearBtn);
      const filterSelect = hd.createElement("select");
      filterSelect.className = "yd-select yd-mem-filter-select";
      filterSelect.setAttribute("data-yd-mem-filter", "true");
      filterSelect.setAttribute("aria-label", "筛选视图");
      searchBar.appendChild(searchWrap);
      searchBar.appendChild(filterSelect);
      searchInput.addEventListener("input", function() {
        if (memoryMode === "settings") return;
        tabSearch[memoryMode] = searchInput.value;
        searchClearBtn.style.display = searchInput.value ? "" : "none";
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      searchClearBtn.addEventListener("click", function() {
        if (memoryMode === "settings") return;
        tabSearch[memoryMode] = "";
        searchInput.value = "";
        searchClearBtn.style.display = "none";
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      filterSelect.addEventListener("change", function() {
        if (memoryMode === "settings") return;
        selection.exit();
        tabFilters[memoryMode] = filterSelect.value;
        renderMemoryTab(resolveCurrentPresetSafe());
      });
      const notesToolbar = hd.createElement("div");
      notesToolbar.className = "yd-rx-toolbar yd-mem-toolbar";
      const notesStatsEl = hd.createElement("span");
      notesStatsEl.className = "yd-muted";
      const notesToolBtns = hd.createElement("div");
      notesToolBtns.className = "yd-mem-toolbar-actions";
      const notesHistoryBtn = hd.createElement("button");
      notesHistoryBtn.type = "button";
      notesHistoryBtn.className = "yd-mini-link";
      notesHistoryBtn.setAttribute("data-yd-action", "notes-history");
      notesHistoryBtn.textContent = "记录";
      const notesPreviewBtn = hd.createElement("button");
      notesPreviewBtn.type = "button";
      notesPreviewBtn.className = "yd-mini-link";
      notesPreviewBtn.setAttribute("data-yd-action", "notes-preview");
      notesPreviewBtn.textContent = "预览";
      const notesSelectBtn = hd.createElement("button");
      notesSelectBtn.type = "button";
      notesSelectBtn.className = "yd-mini-link";
      notesSelectBtn.setAttribute("data-yd-action", "mem-select-toggle");
      notesSelectBtn.textContent = "多选";
      notesSelectBtn.style.display = "none";
      notesSelectBtn.addEventListener("click", function() {
        selection.toggleMode();
      });
      notesToolBtns.appendChild(notesHistoryBtn);
      notesToolBtns.appendChild(notesPreviewBtn);
      notesToolBtns.appendChild(notesSelectBtn);
      notesToolbar.appendChild(notesStatsEl);
      notesToolbar.appendChild(notesToolBtns);
      const notesDisabledBanner = hd.createElement("div");
      notesDisabledBanner.className = "yd-mem-banner-muted";
      notesDisabledBanner.setAttribute("data-yd-notes-disabled-banner", "true");
      notesDisabledBanner.style.display = "none";
      const summaryDisabledBanner = hd.createElement("div");
      summaryDisabledBanner.className = "yd-mem-banner-muted";
      summaryDisabledBanner.setAttribute("data-yd-summary-disabled-banner", "true");
      summaryDisabledBanner.style.display = "none";
      const summaryToolbar = hd.createElement("div");
      summaryToolbar.className = "yd-rx-toolbar yd-mem-toolbar";
      const summaryStatsEl = hd.createElement("span");
      summaryStatsEl.className = "yd-muted";
      const summaryToolBtns = hd.createElement("div");
      summaryToolBtns.className = "yd-mem-toolbar-actions";
      const summarySelectBtn = hd.createElement("button");
      summarySelectBtn.type = "button";
      summarySelectBtn.className = "yd-mini-link";
      summarySelectBtn.setAttribute("data-yd-action", "mem-select-toggle");
      summarySelectBtn.textContent = "多选";
      summarySelectBtn.style.display = "none";
      summarySelectBtn.addEventListener("click", function() {
        selection.toggleMode();
      });
      summaryToolBtns.appendChild(summarySelectBtn);
      summaryToolbar.appendChild(summaryStatsEl);
      summaryToolbar.appendChild(summaryToolBtns);
      const volumesDisabledBanner = hd.createElement("div");
      volumesDisabledBanner.className = "yd-mem-banner-muted";
      volumesDisabledBanner.setAttribute("data-yd-volumes-disabled-banner", "true");
      volumesDisabledBanner.style.display = "none";
      const volumesToolbar = hd.createElement("div");
      volumesToolbar.className = "yd-rx-toolbar yd-mem-toolbar";
      const volumesStatsEl = hd.createElement("span");
      volumesStatsEl.className = "yd-muted";
      const volumesToolBtns = hd.createElement("div");
      volumesToolBtns.className = "yd-mem-toolbar-actions";
      const volumesSelectBtn = hd.createElement("button");
      volumesSelectBtn.type = "button";
      volumesSelectBtn.className = "yd-mini-link";
      volumesSelectBtn.setAttribute("data-yd-action", "mem-select-toggle");
      volumesSelectBtn.textContent = "多选";
      volumesSelectBtn.style.display = "none";
      volumesSelectBtn.addEventListener("click", function() {
        selection.toggleMode();
      });
      volumesToolBtns.appendChild(volumesSelectBtn);
      volumesToolbar.appendChild(volumesStatsEl);
      volumesToolbar.appendChild(volumesToolBtns);
      const batchBar = hd.createElement("div");
      batchBar.className = "yd-mem-batch-bar";
      batchBar.setAttribute("data-yd-mem-batch-bar", "true");
      batchBar.style.display = "none";
      const errEl = hd.createElement("div");
      errEl.className = "yd-error-banner";
      errEl.setAttribute("data-yd-memory-load-error", "true");
      errEl.style.display = "none";
      const feed = hd.createElement("div");
      feed.className = "yd-mem-feed";
      feed.setAttribute("data-yd-mem-feed", "true");
      body.appendChild(modeTabs);
      body.appendChild(settingsController.pane);
      body.appendChild(searchBar);
      body.appendChild(notesDisabledBanner);
      body.appendChild(notesToolbar);
      body.appendChild(summaryDisabledBanner);
      body.appendChild(summaryToolbar);
      body.appendChild(volumesDisabledBanner);
      body.appendChild(volumesToolbar);
      body.appendChild(batchBar);
      body.appendChild(errEl);
      body.appendChild(feed);
      const viewObj = {
        modeBtns,
        settingsController,
        searchBar,
        searchInput,
        searchClearBtn,
        filterSelect,
        notesToolbar,
        notesStatsEl,
        notesHistoryBtn,
        notesPreviewBtn,
        notesSelectBtn,
        notesDisabledBanner,
        summaryDisabledBanner,
        summaryToolbar,
        summaryStatsEl,
        summarySelectBtn,
        volumesDisabledBanner,
        volumesToolbar,
        volumesStatsEl,
        volumesSelectBtn,
        batchBar,
        errEl,
        feed,
        latestMessages: [],
        latestChatId: null,
        latestSessionOpen: false,
        latestNotesStore: createEmptyNotesStore()
      };
      notesHistoryBtn.addEventListener("click", function() {
        const live = readChatNotesStoreSafe();
        if (!live.ok) {
          showToast(live.error || "读取笔记失败", true);
          return;
        }
        if (!live.sessionOpen) {
          showToast("当前未打开聊天会话，请先打开一个对话后再查看记录", true);
          return;
        }
        viewObj.latestChatId = live.chatId;
        viewObj.latestNotesStore = live.store;
        openNotesHistoryModal({
          getStore: function() {
            return viewObj.latestNotesStore;
          },
          formatHistoryTime,
          onRevert: function(seq) {
            return mutateSessionNotes(function(curStore) {
              return restoreNotesToBeforeHistory(curStore, seq);
            }, { expectedChatId: viewObj.latestChatId, okToast: "已恢复到变更 #" + seq + " 之前的状态" });
          }
        });
      });
      notesPreviewBtn.addEventListener("click", function() {
        const live = readChatNotesStoreSafe();
        if (!live.ok) {
          showToast(live.error || "读取笔记失败", true);
          return;
        }
        if (!live.sessionOpen) {
          showToast("当前未打开聊天会话，请先打开一个对话后再预览发送内容", true);
          return;
        }
        viewObj.latestChatId = live.chatId;
        viewObj.latestNotesStore = live.store;
        openNotesPreviewModal({
          store: viewObj.latestNotesStore
        });
      });
      return viewObj;
    }
    function syncSearchAndFilterControls(view, activeKey) {
      if (activeKey === "settings") {
        view.searchBar.style.display = "none";
        return;
      }
      view.searchBar.style.display = "";
      const opts = FILTER_OPTIONS_BY_MODE[activeKey] || [];
      if (view.filterSelect.__ydMode !== activeKey) {
        view.filterSelect.__ydMode = activeKey;
        view.filterSelect.innerHTML = "";
        opts.forEach(function(opt) {
          const o = hd.createElement("option");
          o.value = opt.value;
          o.textContent = opt.label;
          view.filterSelect.appendChild(o);
        });
      }
      const curFilter = tabFilters[activeKey];
      if (view.filterSelect.value !== curFilter) {
        view.filterSelect.value = curFilter;
      }
      const curSearch = tabSearch[activeKey] || "";
      view.searchInput.placeholder = SEARCH_PLACEHOLDER_BY_MODE[activeKey] || "搜索…";
      view.searchInput.disabled = false;
      if (hd.activeElement !== view.searchInput && view.searchInput.value !== curSearch) {
        view.searchInput.value = curSearch;
      }
      view.searchClearBtn.style.display = curSearch ? "" : "none";
    }
    function syncSectionVisibility(view, activeKey) {
      const isSettings = activeKey === "settings";
      view.settingsController.pane.style.display = isSettings ? "" : "none";
      syncSearchAndFilterControls(view, activeKey);
      view.notesToolbar.style.display = activeKey === "notes" ? "" : "none";
      if (activeKey !== "notes") view.notesDisabledBanner.style.display = "none";
      view.summaryToolbar.style.display = activeKey === "summary" ? "" : "none";
      if (activeKey !== "summary") view.summaryDisabledBanner.style.display = "none";
      view.volumesToolbar.style.display = activeKey === "volumes" ? "" : "none";
      if (activeKey !== "volumes") view.volumesDisabledBanner.style.display = "none";
      if (isSettings) {
        view.batchBar.style.display = "none";
        view.errEl.style.display = "none";
        view.feed.style.display = "none";
      } else {
        view.feed.style.display = "";
      }
    }
    function observeChatId(chatId) {
      if (lastObservedChatId !== null && chatId !== lastObservedChatId) {
        handleChatChanged();
      }
      lastObservedChatId = chatId;
    }
    function openCreateNote(viewObj) {
      const live = readChatNotesStoreSafe();
      viewObj.latestChatId = live.chatId;
      viewObj.latestSessionOpen = Boolean(live.sessionOpen);
      if (!live.ok) {
        showToast(live.error || "读取笔记失败", true);
        return;
      }
      if (!live.sessionOpen) {
        showToast("当前未打开聊天会话，请先打开一个对话后再新增笔记", true);
        return;
      }
      openNoteItemModal({ mode: "create", chatId: live.chatId, existingKeywords: collectExistingChatKeywords() });
    }
    function openCreateSummary(viewObj) {
      const live = loadAllChatMessagesSafe(false);
      viewObj.latestMessages = live.messages || [];
      viewObj.latestChatId = live.chatId;
      viewObj.latestSessionOpen = Boolean(live.sessionOpen);
      if (!live.ok) {
        showToast(live.error || "读取聊天记录失败", true);
        return;
      }
      if (!live.sessionOpen) {
        showToast("当前未打开聊天会话，请先打开一个对话后再新增摘要", true);
        return;
      }
      if (!viewObj.latestMessages.length) {
        showToast("当前会话暂无消息，无法新增摘要", true);
        return;
      }
      openMemoryModal({
        mode: "create",
        messages: viewObj.latestMessages,
        chatId: live.chatId,
        existingKeywords: collectExistingChatKeywords()
      });
    }
    const renderNotesSection = createNotesViewRenderer({
      hd,
      ICON_SPECS,
      createSvgIcon,
      openConfirmModal,
      openNoteItemModal,
      mutateSessionNotes,
      isPresetPromptEnabled,
      syncSectionVisibility,
      getSubView: function() {
        return tabFilters.notes;
      },
      getSearchQuery: function() {
        return tabSearch.notes;
      },
      collectExistingChatKeywords,
      createKeywordPillRow,
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox,
      setFloatingAddButton,
      onCreateNote: openCreateNote
    });
    const renderSummarySection = createSummaryViewRenderer({
      hd,
      ICON_SPECS,
      createSvgIcon,
      openConfirmModal,
      openMemoryModal,
      loadAllChatMessagesSafe,
      applyChatMemoryUpdate,
      batchDeleteSummaryBlocks,
      isPresetPromptEnabled,
      setBannerWithLink,
      getFilterValue: function() {
        return tabFilters.summary;
      },
      getSearchQuery: function() {
        return tabSearch.summary;
      },
      collectExistingChatKeywords,
      createKeywordPillRow,
      syncSectionVisibility,
      observeChatId,
      renderBatchBar,
      selection,
      createSelectCheckbox,
      setFloatingAddButton,
      onCreateSummary: openCreateSummary
    });
    const renderVolumesSection = createVolumesViewRenderer({
      hd,
      ICON_SPECS,
      createSvgIcon,
      openConfirmModal,
      loadAllChatMessagesSafe,
      openGenerateVolumeDialog,
      toggleSingleVolumeHidden,
      toggleCoveredFloorsHidden,
      deleteVolumeFloor,
      batchToggleVolumesHidden,
      batchToggleCoveredFloorsHidden,
      batchDeleteVolumeFloors,
      getFilterValue: function() {
        return tabFilters.volumes;
      },
      getSearchQuery: function() {
        return tabSearch.volumes;
      },
      createKeywordPillRow,
      syncSectionVisibility,
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox,
      setFloatingAddButton,
      onCreateVolume: function() {
        openGenerateVolumeDialog(null);
      }
    });
    function renderMemoryTab(preset) {
      if (!memoryView) {
        memoryView = createMemoryView();
      }
      const view = memoryView;
      const savedScrollTop = body.scrollTop;
      const depthCfg = readLiveMemoryDepth(preset);
      view.settingsController.syncSettings(preset);
      Object.keys(view.modeBtns).forEach(function(k) {
        view.modeBtns[k].classList.toggle("is-active", memoryMode === k);
      });
      if (memoryMode === "settings") {
        syncSectionVisibility(view, "settings");
        if (typeof setFloatingAddButton === "function") setFloatingAddButton(null);
      } else if (memoryMode === "summary") {
        renderSummarySection(view, preset, depthCfg);
      } else if (memoryMode === "volumes") {
        renderVolumesSection(view, preset, depthCfg.memoryDepth);
      } else {
        renderNotesSection(view, preset);
      }
      body.scrollTop = savedScrollTop;
    }
    return {
      renderMemoryTab,
      refreshMemoryTab: function() {
        if (isCleaned()) return;
        renderMemoryTab(resolveCurrentPresetSafe());
      },
      openGenerateVolumeDialog,
      handleChatChanged,
      applyChatMemoryUpdate,
      resetView: function() {
        memoryView = null;
        selection.exit();
      }
    };
  }

  // raw_data_cache/ui/panel/tabs/params.js
  function createParamsTab(ctx) {
    const { hd, body } = ctx;
    const { showToast, buildHelpHead, renderSection, syncChildSequence } = ctx.ui;
    const { mutatePreset } = ctx;
    let paramsView = null;
    function createParamsView() {
      const view = {
        state: { cur: null },
        prevCur: null,
        effortBtns: {},
        numBindings: [],
        sliderBindings: [],
        quickBindings: [],
        switchBindings: []
      };
      function commitPatch(patch, toastMsg) {
        return mutatePreset(function(p) {
          writePresetSettings(p, patch);
        }, toastMsg);
      }
      function syncSliderPct(sliderEl, rawVal, bounds) {
        const span = Math.max(1e-6, bounds.max - bounds.min);
        const pct = clampNumber((Number(rawVal) - bounds.min) / span * 100, 0, 100);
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
        inp.addEventListener("keydown", function(ev) {
          if (ev.key === "Enter") {
            ev.preventDefault();
            onCommit();
          }
        });
        view.numBindings.push({ key, inp });
        return inp;
      }
      const effortChips = hd.createElement("div");
      effortChips.className = "yd-effort-grid";
      REASONING_EFFORT_OPTIONS.forEach(function(opt) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-chip";
        btn.setAttribute("data-yd-effort", opt.value);
        btn.textContent = opt.label;
        btn.addEventListener("click", function() {
          if (view.state.cur && view.state.cur.reasoning_effort === opt.value) return;
          commitPatch({ reasoning_effort: opt.value }, "思考深度已设为 " + opt.value);
        });
        view.effortBtns[opt.value] = btn;
      });
      renderSection("推理参数", function(card) {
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
          const numInput = createNumericInput(key, labelText, function() {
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
          quickList.forEach(function(q) {
            const btn = hd.createElement("button");
            btn.type = "button";
            btn.className = "yd-chip";
            btn.setAttribute("data-yd-param-quick", key + ":" + q.value);
            btn.textContent = q.label;
            btn.addEventListener("click", function() {
              if (view.state.cur && view.state.cur[key] === q.value) return;
              const patch = {};
              patch[key] = q.value;
              commitPatch(patch);
            });
            quickChips.appendChild(btn);
            view.quickBindings.push({ key, value: q.value, btn });
          });
          row.appendChild(quickChips);
          card.appendChild(row);
        }
        buildBudgetRow("最大回复长度（Token）", "max_completion_tokens", [
          { value: 8192, label: "8192" },
          { value: 16384, label: "16384" },
          { value: 32768, label: "32768" },
          { value: 65536, label: "65536" }
        ]);
        buildBudgetRow("最大上下文长度（Token）", "max_context", [
          { value: 2e5, label: "200K" },
          { value: 5e5, label: "500K" },
          { value: 1e6, label: "1M" },
          { value: 2e6, label: "2M" }
        ]);
        [
          { key: "request_thoughts", label: "返回思考内容" },
          { key: "should_stream", label: "流式输出" }
        ].forEach(function(sw) {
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
          swBtn.addEventListener("click", function() {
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
          getContext: function() {
            return { kind: "budget", title: "推理参数", cur: view.state.cur };
          }
        }
      });
      renderSection("核心采样", function(card) {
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
          const numInput = createNumericInput(key, labelText + " 数值", function() {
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
          slider.addEventListener("input", function() {
            numInput.value = slider.value;
            syncSliderPct(slider, slider.value, bounds);
          });
          slider.addEventListener("change", function() {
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
          view.sliderBindings.push({ key, slider, bounds });
          wrap.appendChild(slider);
          wrap.appendChild(numInput);
          row.appendChild(wrap);
          card.appendChild(row);
        }
        buildSliderRow("温度 (Temperature)", "temperature", 0.05);
        buildSliderRow("Top-P", "top_p", 0.01);
      }, "yd-param-card", "sampling", {
        headOpts: {
          getContext: function() {
            return { kind: "sampling", title: "核心采样", cur: view.state.cur };
          }
        }
      });
      const advSec = hd.createElement("div");
      advSec.className = "yd-sec";
      advSec.setAttribute("data-yd-section", "param-advanced");
      const zeroBtn = hd.createElement("button");
      zeroBtn.type = "button";
      zeroBtn.className = "yd-mini-link";
      zeroBtn.setAttribute("data-yd-action", "zero-penalties");
      zeroBtn.textContent = "清零惩罚项";
      zeroBtn.title = "清空惩罚与次级采样参数（保留温度/Top-P）";
      zeroBtn.addEventListener("click", function() {
        mutatePreset(function(p) {
          zeroSamplingPenalties(p);
        }, "已清零惩罚与次级采样参数");
      });
      buildHelpHead(advSec, "高级采样与惩罚", "advanced", "", [zeroBtn], {
        getContext: function() {
          return { kind: "advanced", title: "高级采样与惩罚", cur: view.state.cur };
        }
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
        { key: "repetition_penalty", label: "重复惩罚" }
      ].forEach(function(field) {
        const cell = hd.createElement("div");
        cell.className = "yd-param-field";
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = field.label;
        const inp = createNumericInput(field.key, field.label, function() {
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
      view.effortChips = effortChips;
      view.syncSliderPct = syncSliderPct;
      return view;
    }
    function renderParamsTab(preset) {
      if (!paramsView) {
        paramsView = createParamsView();
      }
      const view = paramsView;
      const cur = readPresetSettings(preset);
      const prevCur = view.prevCur;
      view.state = { cur };
      const desiredEffortBtns = REASONING_EFFORT_OPTIONS.map(function(opt) {
        const btn = view.effortBtns[opt.value];
        btn.classList.toggle("is-active", cur.reasoning_effort === opt.value);
        return btn;
      });
      syncChildSequence(view.effortChips, desiredEffortBtns, null, null);
      view.numBindings.forEach(function(b) {
        const nextStr = String(cur[b.key]);
        const valueChanged = !prevCur || prevCur[b.key] !== cur[b.key];
        if ((valueChanged || hd.activeElement !== b.inp) && b.inp.value !== nextStr) {
          b.inp.value = nextStr;
        }
      });
      view.sliderBindings.forEach(function(b) {
        const nextStr = String(cur[b.key]);
        const valueChanged = !prevCur || prevCur[b.key] !== cur[b.key];
        if (valueChanged || hd.activeElement !== b.slider) {
          if (b.slider.value !== nextStr) b.slider.value = nextStr;
          view.syncSliderPct(b.slider, cur[b.key], b.bounds);
        }
      });
      view.quickBindings.forEach(function(b) {
        b.btn.classList.toggle("is-active", cur[b.key] === b.value);
      });
      view.switchBindings.forEach(function(b) {
        const on = Boolean(cur[b.key]);
        b.btn.classList.toggle("is-checked", on);
        b.btn.setAttribute("aria-checked", String(on));
      });
      view.prevCur = cur;
    }
    return {
      renderParamsTab,
      resetView: function() {
        paramsView = null;
      }
    };
  }

  // raw_data_cache/ui/panel/tabs/preset.js
  function createPresetTab(ctx) {
    const { hd, state, body } = ctx;
    const { ICON_SPECS, createSvgIcon, syncChildSequence, closeHelpPopover, showToast, buildHelpHead } = ctx.ui;
    const { switchBackToContinue, mutatePreset } = ctx;
    let presetView = null;
    let latestPrompts = [];
    function renderPresetTab(prompts) {
      latestPrompts = Array.isArray(prompts) ? prompts : [];
      const sections = buildVisiblePresetSections(latestPrompts);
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
      categories.forEach(function(cat) {
        const matchedSections = cat.sections.map(function(sec) {
          return { sec, items: sec.items };
        });
        if (!matchedSections.length) return;
        const catSecKey = "cat:" + cat.key;
        let catRec = presetView.cats[cat.key];
        if (!catRec) {
          let toggleCat = function() {
            closeHelpPopover();
            state.collapsedSections = toggleCollapsedSection(state.collapsedSections, catSecKey);
            savePanelState(state);
            const collapsedNow = Boolean(state.collapsedSections[catSecKey]);
            catEl.classList.toggle("is-collapsed", collapsedNow);
            catHead.setAttribute("aria-expanded", String(!collapsedNow));
          };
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
          const catChev = hd.createElement("span");
          catChev.className = "yd-cat-chevron";
          catChev.setAttribute("aria-hidden", "true");
          catChev.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.chevronDown, {
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 1.8,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }));
          catRec = {
            el: catEl,
            headEl: catHead,
            titleEl: catTitle,
            secs: {}
          };
          catHead.addEventListener("click", toggleCat);
          catHead.addEventListener("keydown", function(ev) {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              toggleCat();
            }
          });
          catRight.appendChild(catChev);
          catHead.appendChild(catTitle);
          catHead.appendChild(catRight);
          catEl.appendChild(catHead);
        }
        const isCatCollapsed = Boolean(state.collapsedSections && state.collapsedSections[catSecKey]);
        catRec.el.classList.toggle("is-collapsed", isCatCollapsed);
        catRec.headEl.setAttribute("aria-expanded", String(!isCatCollapsed));
        catRec.headEl.setAttribute("aria-label", "展开或收起「" + cat.title + "」");
        if (catRec.headEl.title) {
          catRec.headEl.removeAttribute("title");
        }
        if (catRec.titleEl.textContent !== cat.title) {
          catRec.titleEl.textContent = cat.title;
        }
        const nextSecs = {};
        const desiredSecEls = [];
        matchedSections.forEach(function(ms) {
          const sec = ms.sec;
          const visibleItems = ms.items;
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
              getContext: function() {
                return { kind: "preset", title: secRec.liveSec.title, sec: secRec.liveSec };
              }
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
          visibleItems.forEach(function(item) {
            let itemRec = secRec.items[item.id];
            if (!itemRec) {
              const btn = hd.createElement("button");
              btn.type = "button";
              btn.className = "yd-chip";
              btn.setAttribute("data-yd-item-id", item.id);
              itemRec = { btn, item };
              btn.addEventListener("click", function() {
                const liveItem = itemRec.item;
                const liveGroupSec = secRec.liveSec;
                if (liveItem.selectType === "single" && liveItem.prompt.enabled && REQUIRED_SINGLE_GROUPS[liveGroupSec.key]) {
                  showToast("「" + liveGroupSec.title + "」至少需保留一项开启");
                  return;
                }
                const clickedSpec = liveGroupSec.key === "核心任务" ? getCoreTaskSpec(liveItem.id) : null;
                const toastCfg = clickedSpec && clickedSpec.toastMsg ? {
                  msg: clickedSpec.toastMsg,
                  tone: "warn",
                  durationMs: 4200,
                  actionLabel: "立即切回",
                  isTaskToast: true,
                  onAction: function() {
                    switchBackToContinue("已切回「续写故事」，恢复正常续写");
                  }
                } : void 0;
                mutatePreset(function(p) {
                  const targetSec = buildPresetSections(p.prompts || []).find(function(s) {
                    return s.key === liveGroupSec.key;
                  }) || liveGroupSec;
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
    return {
      renderPresetTab,
      resetView: function() {
        presetView = null;
      }
    };
  }

  // raw_data_cache/ui/panel/tabs/regex.js
  function createRegexTab(ctx) {
    const { hd, body } = ctx;
    const { ICON_SPECS, createStrokeIcon, syncChildSequence, showToast, buildHelpHead, openRegexDeleteConfirm, openRegexModal } = ctx.ui;
    const { isCleaned, syncRegexChange, renderFromPreset, setFloatingAddButton } = ctx;
    let regexView = null;
    async function toggleRegexItem(rxItem) {
      if (isCleaned()) return;
      const nextEnabled = !rxItem.enabled;
      const liveMatch = { matched: false };
      try {
        await syncRegexChange({
          updateLive: function(list) {
            return applyRegexToggleToTavernList(list, rxItem, nextEnabled, liveMatch);
          }
        });
        if (!liveMatch.matched) {
          throw new Error("未在酒馆正则中找到「" + rxItem.name + "」");
        }
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast("已" + (nextEnabled ? "启用" : "禁用") + "「" + formatRegexLabel(rxItem.name) + "」");
      } catch (err) {
        showToast("正则切换失败：" + (err && err.message ? err.message : String(err)), true);
      }
    }
    function createRegexView() {
      const toolbar = hd.createElement("div");
      toolbar.className = "yd-rx-toolbar";
      const totalMuted = hd.createElement("span");
      totalMuted.className = "yd-muted";
      toolbar.appendChild(totalMuted);
      const permWarnEl = hd.createElement("div");
      permWarnEl.className = "yd-warn-banner";
      permWarnEl.setAttribute("data-yd-regex-perm-warn", "true");
      permWarnEl.style.display = "none";
      const loadErrEl = hd.createElement("div");
      loadErrEl.className = "yd-error-banner";
      loadErrEl.setAttribute("data-yd-regex-load-error", "true");
      loadErrEl.style.display = "none";
      body.appendChild(toolbar);
      body.appendChild(permWarnEl);
      body.appendChild(loadErrEl);
      const viewObj = {
        toolbar,
        permWarnEl,
        totalMuted,
        loadErrEl,
        lastLoadError: "",
        groupSecs: {}
      };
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
      editBtn.appendChild(createStrokeIcon(ICON_SPECS.pencil));
      const delBtn = hd.createElement("button");
      delBtn.type = "button";
      delBtn.className = "yd-icon-action is-danger";
      delBtn.title = "删除正则";
      delBtn.setAttribute("data-yd-regex-del", rxKey);
      delBtn.appendChild(createStrokeIcon(ICON_SPECS.trash));
      rowActions.appendChild(editBtn);
      rowActions.appendChild(delBtn);
      row.appendChild(toggleBtn);
      row.appendChild(info);
      row.appendChild(rowActions);
      const rec = {
        row,
        toggleBtn,
        info,
        nameEl,
        metaEl,
        editBtn,
        delBtn,
        rx,
        lastLabel: "",
        lastEnabled: null
      };
      toggleBtn.addEventListener("click", function(ev) {
        ev.stopPropagation();
        toggleRegexItem(rec.rx);
      });
      info.addEventListener("click", function() {
        toggleRegexItem(rec.rx);
      });
      info.addEventListener("keydown", function(ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          toggleRegexItem(rec.rx);
        }
      });
      editBtn.addEventListener("click", function(ev) {
        ev.stopPropagation();
        openRegexModal(rec.rx);
      });
      delBtn.addEventListener("click", function(ev) {
        ev.stopPropagation();
        const curRx = rec.rx;
        openRegexDeleteConfirm({ id: curRx.id, name: curRx.name });
      });
      return rec;
    }
    function syncRegexRowRec(rec, rx) {
      rec.rx = rx;
      const label = formatRegexLabel(rx.name);
      const summary = formatRegexSummary(rx);
      const enabled = Boolean(rx.enabled);
      if (rec.lastEnabled !== enabled) {
        rec.lastEnabled = enabled;
        rec.row.classList.toggle("is-enabled", enabled);
        rec.toggleBtn.classList.toggle("is-checked", enabled);
        rec.toggleBtn.setAttribute("aria-checked", String(enabled));
      }
      if (rec.lastLabel !== label) {
        rec.lastLabel = label;
        rec.nameEl.textContent = label;
        rec.toggleBtn.setAttribute("aria-label", "启用 " + label);
        rec.info.setAttribute("aria-label", "切换启用 " + label);
        rec.editBtn.setAttribute("aria-label", "编辑 " + label);
        rec.delBtn.setAttribute("aria-label", "删除 " + label);
      }
      if (rec.metaEl.textContent !== summary) rec.metaEl.textContent = summary;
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
      const presetScripts = preset && preset.extensions && preset.extensions.regex_scripts || [];
      const normalized = normalizeRegexList(liveList.length ? liveList : presetScripts);
      const groups = classifyRegexSections(normalized);
      view.totalMuted.textContent = "共 " + normalized.length + " 条";
      if (typeof setFloatingAddButton === "function") {
        setFloatingAddButton({
          action: "new-regex",
          label: "新增正则",
          disabled: false,
          onClick: function() {
            openRegexModal(null);
          }
        });
      }
      const presetApi = resolvePresetApi();
      let loadedName = "";
      try {
        loadedName = presetApi && typeof presetApi.getLoadedPresetName === "function" ? String(presetApi.getLoadedPresetName() || "").trim() : "";
      } catch (e) {
      }
      const perm = readPresetRegexPermissionState(loadedName);
      if (perm.known && !perm.allowed) {
        view.permWarnEl.textContent = "当前预设「" + perm.presetName + "」尚未在酒馆中允许运行预设正则，请在「扩展 → 正则」面板中启用预设正则权限，否则卡片美化与历史清洗不会生效。";
        view.permWarnEl.style.display = "";
      } else {
        view.permWarnEl.style.display = "none";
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
          emptySec = { el: sec, wrap, rows: {} };
        }
        nextGroupSecs.__empty__ = emptySec;
        desiredGroupEls.push(emptySec.el);
      } else {
        groups.forEach(function(grp) {
          const gKey = "grp:" + grp.title;
          let secRec = view.groupSecs[gKey];
          if (!secRec) {
            const sec = hd.createElement("div");
            sec.className = "yd-sec";
            secRec = { el: sec, wrap: null, rows: {}, liveGroup: grp };
            buildHelpHead(sec, grp.title, grp.helpKey || null, "", null, {
              getContext: function() {
                return { kind: "regex", title: grp.title, group: secRec.liveGroup };
              }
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
          grp.items.forEach(function(rx) {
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
      syncChildSequence(body, desiredGroupEls, view.loadErrEl, null);
    }
    return {
      renderRegexTab,
      resetView: function() {
        regexView = null;
      }
    };
  }

  // raw_data_cache/ui/panel/ui/scheme_drawer.js
  var KEEP_VALUE = "__yd_keep__";
  var NONE_VALUE = "__yd_none__";
  var CUSTOM_VALUE = "__yd_custom__";
  var PARAM_EDITOR_GROUPS = [
    {
      title: "推理参数",
      fields: [
        { key: "reasoning_effort", label: "思考深度", kind: "select", options: REASONING_EFFORT_OPTIONS },
        { key: "max_completion_tokens", label: "最大回复长度（Token）", kind: "number" },
        { key: "max_context", label: "最大上下文长度（Token）", kind: "number" },
        { key: "request_thoughts", label: "返回思考内容", kind: "bool" },
        { key: "should_stream", label: "流式输出", kind: "bool" }
      ]
    },
    {
      title: "核心采样",
      fields: [
        { key: "temperature", label: "温度", kind: "number" },
        { key: "top_p", label: "Top-P", kind: "number" }
      ]
    },
    {
      title: "高级采样与惩罚",
      fields: [
        { key: "top_k", label: "Top-K", kind: "number" },
        { key: "min_p", label: "Min-P", kind: "number" },
        { key: "top_a", label: "Top-A", kind: "number" },
        { key: "frequency_penalty", label: "频率惩罚", kind: "number" },
        { key: "presence_penalty", label: "存在惩罚", kind: "number" },
        { key: "repetition_penalty", label: "重复惩罚", kind: "number" }
      ]
    }
  ];
  function getSchemeDomainNoun(domain) {
    return domain === "feature" ? "功能方案" : "参数方案";
  }
  function cloneDomainData(domain, raw) {
    if (domain === "feature") {
      return normalizeFeatureSnapshot(raw);
    }
    return extractProfileSettings(raw);
  }
  function isDomainDataEqual(domain, a, b) {
    const cleanA = cloneDomainData(domain, a);
    const cleanB = cloneDomainData(domain, b);
    const keysA = Object.keys(cleanA).sort();
    const keysB = Object.keys(cleanB).sort();
    if (keysA.length !== keysB.length) return false;
    for (let i = 0; i < keysA.length; i++) {
      const k = keysA[i];
      if (k !== keysB[i]) return false;
      if (domain === "feature") {
        const va = cleanA[k].slice().sort();
        const vb = cleanB[k].slice().sort();
        if (va.length !== vb.length) return false;
        for (let j = 0; j < va.length; j++) {
          if (va[j] !== vb[j]) return false;
        }
      } else if (typeof cleanA[k] === "number" && typeof cleanB[k] === "number") {
        if (Math.abs(cleanA[k] - cleanB[k]) > 1e-4) return false;
      } else if (cleanA[k] !== cleanB[k]) {
        return false;
      }
    }
    return true;
  }
  function buildSchemeEditorDom(hd, ui) {
    const handleBtn = hd.createElement("button");
    handleBtn.type = "button";
    handleBtn.className = "yd-scheme-handle";
    handleBtn.setAttribute("data-yd-action", "toggle-scheme-drawer");
    handleBtn.setAttribute("data-yd-scheme-side", "right");
    handleBtn.setAttribute("aria-expanded", "false");
    handleBtn.setAttribute("aria-label", "展开方案管理");
    handleBtn.title = "方案管理（点击展开，按住可上下或左右拖动）";
    const handleIcon = ui.createStrokeIcon(ui.ICON_SPECS.layers);
    handleIcon.classList.add("yd-scheme-handle-icon");
    handleBtn.appendChild(handleIcon);
    const layerEl = hd.createElement("div");
    layerEl.className = "yd-scheme-layer";
    layerEl.setAttribute("data-yd-scheme-drawer", "true");
    layerEl.setAttribute("data-yd-scheme-side", "right");
    layerEl.ariaHidden = "true";
    layerEl.setAttribute("aria-hidden", "true");
    const maskEl = hd.createElement("div");
    maskEl.className = "yd-scheme-mask";
    maskEl.setAttribute("data-yd-scheme-mask", "true");
    const sheetEl = hd.createElement("div");
    sheetEl.className = "yd-scheme-sheet";
    sheetEl.setAttribute("role", "dialog");
    sheetEl.setAttribute("aria-modal", "true");
    sheetEl.setAttribute("aria-label", "方案管理");
    sheetEl.tabIndex = -1;
    const headEl = hd.createElement("div");
    headEl.className = "yd-scheme-head";
    const titleWrap = hd.createElement("div");
    titleWrap.className = "yd-scheme-title-wrap";
    const titleEl = hd.createElement("span");
    titleEl.className = "yd-scheme-title";
    titleEl.setAttribute("data-yd-scheme-title", "true");
    const countEl = hd.createElement("span");
    countEl.className = "yd-sec-count";
    countEl.setAttribute("data-yd-scheme-count", "true");
    const helpBtn = hd.createElement("button");
    helpBtn.type = "button";
    helpBtn.className = "yd-help-btn";
    helpBtn.textContent = "?";
    helpBtn.title = "查看方案说明";
    helpBtn.setAttribute("aria-label", "方案说明");
    helpBtn.setAttribute("data-yd-help-toggle", "feature_profiles");
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(countEl);
    titleWrap.appendChild(helpBtn);
    const closeBtn = hd.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "yd-icon-btn is-icon-only";
    closeBtn.setAttribute("data-yd-action", "close-scheme-drawer");
    closeBtn.title = "关闭";
    closeBtn.setAttribute("aria-label", "关闭方案管理");
    closeBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));
    headEl.appendChild(titleWrap);
    headEl.appendChild(closeBtn);
    const controlsEl = hd.createElement("div");
    controlsEl.className = "yd-scheme-controls";
    const selectRow = hd.createElement("div");
    selectRow.className = "yd-scheme-select-row";
    const selectEl = hd.createElement("select");
    selectEl.className = "yd-select yd-scheme-select";
    selectEl.setAttribute("data-yd-scheme-select", "true");
    selectEl.setAttribute("aria-label", "选择方案");
    const applyBtn = hd.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "yd-btn-primary yd-scheme-apply-btn";
    applyBtn.setAttribute("data-yd-action", "apply-scheme");
    applyBtn.title = "将当前编辑内容应用到预设";
    applyBtn.textContent = "应用";
    selectRow.appendChild(selectEl);
    selectRow.appendChild(applyBtn);
    const toolbarEl = hd.createElement("div");
    toolbarEl.className = "yd-scheme-toolbar";
    function makeIconBtn(action, iconSpec, label, extraCls) {
      const btn = hd.createElement("button");
      btn.type = "button";
      btn.className = "yd-scheme-icon-btn" + (extraCls ? " " + extraCls : "");
      btn.setAttribute("data-yd-action", action);
      btn.setAttribute("aria-label", label);
      btn.title = label;
      btn.appendChild(ui.createStrokeIcon(iconSpec));
      return btn;
    }
    const saveBtn = makeIconBtn("save-scheme", ui.ICON_SPECS.save, "保存修改到所选方案", "is-primary");
    const newBtn = makeIconBtn("add-custom-profile", ui.ICON_SPECS.plus, "新增方案（从当前预设创建）", "");
    const renameBtn = makeIconBtn("rename-profile", ui.ICON_SPECS.pencil, "重命名所选方案", "");
    const captureBtn = makeIconBtn("capture-from-preset", ui.ICON_SPECS.download, "从当前预设读取到草稿", "");
    const discardBtn = makeIconBtn("discard-scheme-draft", ui.ICON_SPECS.rotateCcw, "放弃未保存改动", "");
    const deleteBtn = makeIconBtn("delete-profile", ui.ICON_SPECS.trash, "删除所选方案", "is-danger");
    toolbarEl.appendChild(saveBtn);
    toolbarEl.appendChild(newBtn);
    toolbarEl.appendChild(renameBtn);
    toolbarEl.appendChild(captureBtn);
    toolbarEl.appendChild(discardBtn);
    toolbarEl.appendChild(deleteBtn);
    controlsEl.appendChild(selectRow);
    controlsEl.appendChild(toolbarEl);
    const storeErrEl = hd.createElement("div");
    storeErrEl.className = "yd-error-banner yd-scheme-err";
    storeErrEl.setAttribute("data-yd-global-store-error", "true");
    storeErrEl.style.display = "none";
    const emptyEl = hd.createElement("div");
    emptyEl.className = "yd-scheme-empty";
    emptyEl.setAttribute("data-yd-scheme-empty", "true");
    emptyEl.style.display = "none";
    const configBox = hd.createElement("div");
    configBox.className = "yd-scheme-config-box";
    const configHead = hd.createElement("div");
    configHead.className = "yd-scheme-config-head";
    const configTitle = hd.createElement("span");
    configTitle.textContent = "方案配置";
    const statusTextEl = hd.createElement("span");
    statusTextEl.className = "yd-scheme-status-text";
    statusTextEl.setAttribute("data-yd-scheme-status", "true");
    configHead.appendChild(configTitle);
    configHead.appendChild(statusTextEl);
    const editorBody = hd.createElement("div");
    editorBody.className = "yd-scheme-editor-body";
    editorBody.setAttribute("data-yd-scheme-editor-body", "true");
    configBox.appendChild(configHead);
    configBox.appendChild(editorBody);
    sheetEl.appendChild(headEl);
    sheetEl.appendChild(controlsEl);
    sheetEl.appendChild(storeErrEl);
    sheetEl.appendChild(emptyEl);
    sheetEl.appendChild(configBox);
    layerEl.appendChild(maskEl);
    layerEl.appendChild(sheetEl);
    return {
      handleBtn,
      layerEl,
      maskEl,
      sheetEl,
      titleEl,
      countEl,
      helpBtn,
      closeBtn,
      selectEl,
      applyBtn,
      saveBtn,
      newBtn,
      renameBtn,
      captureBtn,
      discardBtn,
      deleteBtn,
      storeErrEl,
      emptyEl,
      configBox,
      statusTextEl,
      editorBody
    };
  }
  function createSchemeDrawer(ctx) {
    const { hd, state, drawer, contentStage } = ctx;
    const { closeHelpPopover, openHelpPopover, showToast, openProfileNameModal, openConfirmModal } = ctx.ui;
    const { isCleaned, profileStore, applySchemeProfile, updateSchemeProfile } = ctx;
    const dom = buildSchemeEditorDom(hd, ctx.ui);
    let isOpen = false;
    let activeDomain = "feature";
    let lastPrompts = [];
    let lastSettings = DEFAULT_PARAM_SETTINGS;
    let lastStoreByDomain = {
      feature: { ok: false, error: "", profiles: [] },
      param: { ok: false, error: "", profiles: [] }
    };
    let selectedIdByDomain = { feature: "", param: "" };
    let collapsedCatKeys = /* @__PURE__ */ new Set();
    let multiModeByKey = /* @__PURE__ */ new Map();
    let draftData = null;
    let draftDirty = false;
    let isBusy = false;
    let lastStageMetrics = { w: 360, h: 400 };
    let lastHandleMetrics = { w: 30, h: 30 };
    const HANDLE_MARGIN = 4;
    function resolveTabDomain() {
      return state.activeTab === "params" ? "param" : "feature";
    }
    function getSelectedProfile(domain) {
      const store = lastStoreByDomain[domain];
      if (!store || !store.ok || !Array.isArray(store.profiles) || !store.profiles.length) return null;
      const sid = selectedIdByDomain[domain];
      const found = store.profiles.find(function(p) {
        return p.id === sid;
      });
      if (found) return found;
      selectedIdByDomain[domain] = store.profiles[0].id;
      return store.profiles[0];
    }
    function getProfileData(domain, prof) {
      if (!prof) return {};
      return cloneDomainData(domain, domain === "feature" ? prof.snapshot : prof.settings);
    }
    function deriveMultiModesFromDraft() {
      multiModeByKey.clear();
      if (activeDomain !== "feature" || !draftData) return;
      buildFeatureEditorGroups(lastPrompts).forEach(function(grp) {
        if (grp.isSingle) return;
        if (!Object.prototype.hasOwnProperty.call(draftData, grp.key)) {
          multiModeByKey.set(grp.key, "keep");
        } else if (Array.isArray(draftData[grp.key]) && draftData[grp.key].length > 0) {
          multiModeByKey.set(grp.key, "custom");
        } else {
          multiModeByKey.set(grp.key, "none");
        }
      });
    }
    function loadDraftFromSelected() {
      const prof = getSelectedProfile(activeDomain);
      draftData = prof ? getProfileData(activeDomain, prof) : null;
      draftDirty = false;
      deriveMultiModesFromDraft();
    }
    function syncControlsDisabled() {
      const store = lastStoreByDomain[activeDomain] || { ok: false, profiles: [] };
      const storeReady = Boolean(store.ok);
      const prof = storeReady ? getSelectedProfile(activeDomain) : null;
      dom.selectEl.disabled = !storeReady || !store.profiles.length || isBusy;
      dom.applyBtn.disabled = !storeReady || !prof || isBusy;
      dom.newBtn.disabled = !storeReady || store.profiles.length >= MAX_PARAM_PROFILES || isBusy;
      dom.renameBtn.disabled = !storeReady || !prof || isBusy;
      dom.deleteBtn.disabled = !storeReady || !prof || isBusy;
      dom.captureBtn.disabled = !storeReady || !prof || isBusy;
      dom.saveBtn.disabled = !prof || !draftDirty || isBusy;
      dom.discardBtn.disabled = !prof || !draftDirty || isBusy;
    }
    function updateDraftDirtyState() {
      const prof = getSelectedProfile(activeDomain);
      if (!prof || !draftData) {
        draftDirty = false;
      } else {
        draftDirty = !isDomainDataEqual(activeDomain, draftData, getProfileData(activeDomain, prof));
      }
      dom.selectEl.classList.toggle("is-dirty", Boolean(prof && draftDirty));
      dom.statusTextEl.classList.toggle("is-dirty", Boolean(prof && draftDirty));
      dom.statusTextEl.textContent = prof && draftDirty ? "未保存" : "";
      syncControlsDisabled();
    }
    function readLivePresetSnapshot() {
      let livePrompts = lastPrompts;
      let liveSettings = lastSettings;
      try {
        const api = resolvePresetApi();
        const livePreset = api && api.getPreset("in_use");
        if (livePreset) {
          if (Array.isArray(livePreset.prompts)) livePrompts = livePreset.prompts;
          liveSettings = readPresetSettings(livePreset);
        }
      } catch (e) {
      }
      return { prompts: livePrompts, settings: liveSettings };
    }
    function createCollapsibleCategory(catKey, catTitle) {
      const isCollapsed = collapsedCatKeys.has(catKey);
      const sec = hd.createElement("div");
      sec.className = "yd-scheme-cat" + (isCollapsed ? " is-collapsed" : "");
      sec.setAttribute("data-yd-scheme-cat", catKey);
      const headBtn = hd.createElement("button");
      headBtn.type = "button";
      headBtn.className = "yd-scheme-cat-head";
      headBtn.setAttribute("aria-expanded", String(!isCollapsed));
      headBtn.setAttribute("data-yd-scheme-cat-toggle", catKey);
      const titleEl = hd.createElement("span");
      titleEl.className = "yd-scheme-cat-title";
      titleEl.textContent = catTitle;
      const chev = hd.createElement("span");
      chev.className = "yd-scheme-chev";
      chev.appendChild(ctx.ui.createStrokeIcon(ctx.ui.ICON_SPECS.chevronDown));
      headBtn.appendChild(titleEl);
      headBtn.appendChild(chev);
      const bodyEl = hd.createElement("div");
      bodyEl.className = "yd-scheme-cat-body";
      bodyEl.style.display = isCollapsed ? "none" : "";
      headBtn.addEventListener("click", function() {
        const nextCollapsed = !collapsedCatKeys.has(catKey);
        if (nextCollapsed) collapsedCatKeys.add(catKey);
        else collapsedCatKeys.delete(catKey);
        sec.classList.toggle("is-collapsed", nextCollapsed);
        headBtn.setAttribute("aria-expanded", String(!nextCollapsed));
        bodyEl.style.display = nextCollapsed ? "none" : "";
      });
      sec.appendChild(headBtn);
      sec.appendChild(bodyEl);
      return { sec, bodyEl };
    }
    function renderFeatureEditor(prof) {
      dom.editorBody.innerHTML = "";
      if (!prof || !draftData) return;
      const groups = buildFeatureEditorGroups(lastPrompts);
      const catOrder = [];
      const catByKey = {};
      groups.forEach(function(grp) {
        const cKey = grp.categoryKey || "other_groups";
        const cTitle = grp.categoryTitle || "其他分组";
        if (!catByKey[cKey]) {
          catByKey[cKey] = { key: cKey, title: cTitle, groups: [] };
          catOrder.push(catByKey[cKey]);
        }
        catByKey[cKey].groups.push(grp);
      });
      catOrder.forEach(function(cat) {
        const catRec = createCollapsibleCategory("feature:" + cat.key, cat.title);
        cat.groups.forEach(function(grp) {
          if (grp.isSingle) {
            const controlled = Object.prototype.hasOwnProperty.call(draftData, grp.key);
            const selectedIds = controlled ? draftData[grp.key] : [];
            const row = hd.createElement("div");
            row.className = "yd-scheme-kv-row yd-scheme-single-row" + (controlled ? "" : " is-keep");
            row.setAttribute("data-yd-scheme-group", grp.key);
            const meta = hd.createElement("div");
            meta.className = "yd-scheme-field-meta";
            const lbl = hd.createElement("span");
            lbl.className = "yd-scheme-field-label";
            lbl.textContent = grp.title;
            meta.appendChild(lbl);
            if (grp.note) {
              const noteEl = hd.createElement("span");
              noteEl.className = "yd-scheme-field-note";
              noteEl.textContent = grp.note;
              meta.appendChild(noteEl);
            }
            const sel = hd.createElement("select");
            sel.className = "yd-select yd-scheme-field-select";
            sel.setAttribute("data-yd-scheme-group-select", grp.key);
            sel.setAttribute("aria-label", grp.title);
            const keepOpt = hd.createElement("option");
            keepOpt.value = KEEP_VALUE;
            keepOpt.textContent = "保持预设设置";
            sel.appendChild(keepOpt);
            if (!grp.required) {
              const noneOpt = hd.createElement("option");
              noneOpt.value = NONE_VALUE;
              noneOpt.textContent = "不启用";
              sel.appendChild(noneOpt);
            }
            grp.options.forEach(function(opt) {
              const o = hd.createElement("option");
              o.value = opt.id;
              o.textContent = opt.label;
              sel.appendChild(o);
            });
            sel.value = !controlled ? KEEP_VALUE : selectedIds.length ? selectedIds[0] : grp.required ? KEEP_VALUE : NONE_VALUE;
            sel.addEventListener("change", function() {
              const v = sel.value;
              if (v === KEEP_VALUE) {
                delete draftData[grp.key];
              } else if (v === NONE_VALUE) {
                draftData[grp.key] = [];
              } else {
                draftData[grp.key] = [v];
              }
              row.classList.toggle("is-keep", v === KEEP_VALUE);
              updateDraftDirtyState();
            });
            row.appendChild(meta);
            row.appendChild(sel);
            catRec.bodyEl.appendChild(row);
          } else {
            let syncMultiModeUI = function(mode) {
              multiModeByKey.set(grp.key, mode);
              item.classList.toggle("is-keep", mode === "keep");
              row.classList.toggle("is-keep", mode === "keep");
              grid.style.display = mode === "custom" ? "" : "none";
            };
            const curMode = multiModeByKey.get(grp.key) || (Object.prototype.hasOwnProperty.call(draftData, grp.key) ? draftData[grp.key].length > 0 ? "custom" : "none" : "keep");
            const selectedIds = Object.prototype.hasOwnProperty.call(draftData, grp.key) ? draftData[grp.key] : [];
            const item = hd.createElement("div");
            item.className = "yd-scheme-multi-item" + (curMode === "keep" ? " is-keep" : "");
            item.setAttribute("data-yd-scheme-group", grp.key);
            const row = hd.createElement("div");
            row.className = "yd-scheme-kv-row yd-scheme-single-row" + (curMode === "keep" ? " is-keep" : "");
            const meta = hd.createElement("div");
            meta.className = "yd-scheme-field-meta";
            const lbl = hd.createElement("span");
            lbl.className = "yd-scheme-field-label";
            lbl.textContent = grp.title;
            meta.appendChild(lbl);
            const sel = hd.createElement("select");
            sel.className = "yd-select yd-scheme-field-select";
            sel.setAttribute("data-yd-scheme-group-select", grp.key);
            sel.setAttribute("aria-label", grp.title);
            const keepOpt = hd.createElement("option");
            keepOpt.value = KEEP_VALUE;
            keepOpt.textContent = "保持预设设置";
            const noneOpt = hd.createElement("option");
            noneOpt.value = NONE_VALUE;
            noneOpt.textContent = "不启用";
            const customOpt = hd.createElement("option");
            customOpt.value = CUSTOM_VALUE;
            customOpt.textContent = "使用勾选项";
            sel.appendChild(keepOpt);
            sel.appendChild(noneOpt);
            sel.appendChild(customOpt);
            sel.value = curMode === "custom" ? CUSTOM_VALUE : curMode === "none" ? NONE_VALUE : KEEP_VALUE;
            const grid = hd.createElement("div");
            grid.className = "yd-check-grid yd-scheme-multi-grid";
            grid.style.display = curMode === "custom" ? "" : "none";
            const checkboxEls = [];
            grp.options.forEach(function(opt) {
              const lblWrap = hd.createElement("label");
              lblWrap.className = "yd-check-item";
              const chk = hd.createElement("input");
              chk.type = "checkbox";
              chk.checked = selectedIds.indexOf(opt.id) !== -1;
              chk.setAttribute("data-yd-scheme-group-opt", grp.key + ":" + opt.id);
              chk.addEventListener("change", function() {
                const prevList = Array.isArray(draftData[grp.key]) ? draftData[grp.key] : [];
                const nextSet = prevList.filter(function(id) {
                  return id !== opt.id;
                });
                if (chk.checked) nextSet.push(opt.id);
                draftData[grp.key] = nextSet;
                syncMultiModeUI("custom");
                updateDraftDirtyState();
              });
              checkboxEls.push(chk);
              lblWrap.appendChild(chk);
              lblWrap.appendChild(hd.createTextNode(opt.label));
              grid.appendChild(lblWrap);
            });
            sel.addEventListener("change", function() {
              const v = sel.value;
              if (v === KEEP_VALUE) {
                delete draftData[grp.key];
                checkboxEls.forEach(function(c) {
                  c.checked = false;
                });
                syncMultiModeUI("keep");
              } else if (v === NONE_VALUE) {
                draftData[grp.key] = [];
                checkboxEls.forEach(function(c) {
                  c.checked = false;
                });
                syncMultiModeUI("none");
              } else {
                draftData[grp.key] = [];
                checkboxEls.forEach(function(c) {
                  c.checked = false;
                });
                syncMultiModeUI("custom");
              }
              updateDraftDirtyState();
            });
            row.appendChild(meta);
            row.appendChild(sel);
            item.appendChild(row);
            item.appendChild(grid);
            catRec.bodyEl.appendChild(item);
          }
        });
        dom.editorBody.appendChild(catRec.sec);
      });
    }
    function renderParamEditor(prof) {
      dom.editorBody.innerHTML = "";
      if (!prof || !draftData) return;
      PARAM_EDITOR_GROUPS.forEach(function(grp) {
        const catRec = createCollapsibleCategory("param:" + grp.title, grp.title);
        grp.fields.forEach(function(field) {
          const key = field.key;
          const row = hd.createElement("div");
          row.className = "yd-scheme-kv-row yd-scheme-param-row";
          row.setAttribute("data-yd-scheme-param-row", key);
          const lbl = hd.createElement("span");
          lbl.className = "yd-scheme-field-label";
          lbl.textContent = field.label;
          let ctrlEl = null;
          if (field.kind === "select") {
            ctrlEl = hd.createElement("select");
            ctrlEl.className = "yd-select yd-scheme-param-select";
            ctrlEl.setAttribute("data-yd-scheme-param-val", key);
            ctrlEl.setAttribute("aria-label", field.label);
            field.options.forEach(function(opt) {
              const o = hd.createElement("option");
              o.value = opt.value;
              o.textContent = opt.label;
              ctrlEl.appendChild(o);
            });
            ctrlEl.value = String(draftData[key]);
            ctrlEl.addEventListener("change", function() {
              draftData[key] = normalizeParamValue(key, ctrlEl.value, DEFAULT_PARAM_SETTINGS[key]);
              updateDraftDirtyState();
            });
          } else if (field.kind === "bool") {
            const on = Boolean(draftData[key]);
            ctrlEl = hd.createElement("button");
            ctrlEl.type = "button";
            ctrlEl.className = "yd-switch" + (on ? " is-checked" : "");
            ctrlEl.setAttribute("role", "switch");
            ctrlEl.setAttribute("aria-checked", String(on));
            ctrlEl.setAttribute("aria-label", field.label);
            ctrlEl.setAttribute("data-yd-scheme-param-val", key);
            const thumb = hd.createElement("span");
            thumb.className = "yd-switch-thumb";
            ctrlEl.appendChild(thumb);
            ctrlEl.addEventListener("click", function() {
              const nextOn = !draftData[key];
              draftData[key] = nextOn;
              ctrlEl.classList.toggle("is-checked", nextOn);
              ctrlEl.setAttribute("aria-checked", String(nextOn));
              updateDraftDirtyState();
            });
          } else {
            const b = PARAM_BOUNDS[key];
            ctrlEl = hd.createElement("input");
            ctrlEl.type = "number";
            ctrlEl.className = "yd-num-input yd-scheme-param-num";
            ctrlEl.min = String(b.min);
            ctrlEl.max = String(b.max);
            ctrlEl.step = String(b.step);
            ctrlEl.setAttribute("aria-label", field.label);
            ctrlEl.setAttribute("data-yd-scheme-param-val", key);
            ctrlEl.value = String(draftData[key]);
            ctrlEl.addEventListener("change", function() {
              const nextVal = normalizeParamValue(key, ctrlEl.value, draftData[key]);
              draftData[key] = nextVal;
              ctrlEl.value = String(nextVal);
              updateDraftDirtyState();
            });
          }
          row.appendChild(lbl);
          row.appendChild(ctrlEl);
          catRec.bodyEl.appendChild(row);
        });
        dom.editorBody.appendChild(catRec.sec);
      });
    }
    function syncSelectOptions(profiles, selectedId, storeOk, noun) {
      const desiredSig = JSON.stringify({
        ok: storeOk,
        ids: profiles.map(function(p) {
          return [p.id, p.label];
        })
      });
      if (dom.selectEl.__ydSig !== desiredSig) {
        dom.selectEl.__ydSig = desiredSig;
        dom.selectEl.innerHTML = "";
        if (!storeOk || !profiles.length) {
          const placeholder = hd.createElement("option");
          placeholder.value = "";
          placeholder.textContent = storeOk ? "暂无" + noun : "方案存储未就绪";
          dom.selectEl.appendChild(placeholder);
        } else {
          profiles.forEach(function(prof) {
            const op = hd.createElement("option");
            op.value = prof.id;
            op.textContent = prof.label;
            dom.selectEl.appendChild(op);
          });
        }
      }
      const targetVal = storeOk && selectedId ? selectedId : "";
      if (dom.selectEl.value !== targetVal) {
        dom.selectEl.value = targetVal;
      }
    }
    function renderModal() {
      activeDomain = resolveTabDomain();
      const store = lastStoreByDomain[activeDomain] || { ok: false, error: "", profiles: [] };
      const storeReady = Boolean(store.ok);
      const noun = getSchemeDomainNoun(activeDomain);
      const selectedProf = storeReady ? getSelectedProfile(activeDomain) : null;
      if (selectedProf && draftData === null) {
        draftData = getProfileData(activeDomain, selectedProf);
        draftDirty = false;
        deriveMultiModesFromDraft();
      }
      dom.titleEl.textContent = noun;
      dom.sheetEl.setAttribute("aria-label", noun);
      dom.helpBtn.setAttribute("data-yd-help-toggle", activeDomain === "feature" ? "feature_profiles" : "profiles");
      dom.helpBtn.title = "查看" + noun + "说明";
      dom.countEl.textContent = storeReady ? store.profiles.length + " / " + MAX_PARAM_PROFILES : "未就绪";
      syncSelectOptions(store.profiles, selectedProf ? selectedProf.id : "", storeReady, noun);
      syncControlsDisabled();
      if (!storeReady) {
        dom.storeErrEl.textContent = store.error;
        dom.storeErrEl.style.display = "";
      } else {
        dom.storeErrEl.style.display = "none";
      }
      if (storeReady && !store.profiles.length) {
        dom.emptyEl.style.display = "";
        dom.emptyEl.textContent = "暂无" + noun + "，点击上方「+」将当前预设存为新方案。";
        dom.configBox.style.display = "none";
      } else if (!storeReady) {
        dom.emptyEl.style.display = "none";
        dom.configBox.style.display = "none";
      } else {
        dom.emptyEl.style.display = "none";
        dom.configBox.style.display = "";
        if (activeDomain === "feature") {
          renderFeatureEditor(selectedProf);
        } else {
          renderParamEditor(selectedProf);
        }
      }
      updateDraftDirtyState();
    }
    function refreshDomainStore(domain) {
      lastStoreByDomain[domain] = profileStore.readDomain(domain);
    }
    function getStageMetrics() {
      const cw = contentStage && contentStage.clientWidth;
      const ch = contentStage && contentStage.clientHeight;
      if (cw >= 160 && ch >= 120) {
        lastStageMetrics = { w: cw, h: ch };
        return lastStageMetrics;
      }
      const dw = drawer && drawer.clientWidth;
      const dh = drawer && drawer.clientHeight;
      if (dw >= 160 && dh >= 180) {
        lastStageMetrics = { w: dw, h: Math.max(120, dh - 84) };
        return lastStageMetrics;
      }
      const rect = contentStage && typeof contentStage.getBoundingClientRect === "function" ? contentStage.getBoundingClientRect() : null;
      if (rect && rect.width >= 160 && rect.height >= 120) {
        lastStageMetrics = { w: rect.width, h: rect.height };
      }
      return lastStageMetrics;
    }
    function getHandleMetrics() {
      const ow = dom.handleBtn && dom.handleBtn.offsetWidth;
      const oh = dom.handleBtn && dom.handleBtn.offsetHeight;
      if (ow >= 20 && oh >= 20 && ow <= 80 && oh <= 80) {
        lastHandleMetrics = { w: ow, h: oh };
        return lastHandleMetrics;
      }
      return lastHandleMetrics;
    }
    function syncSideAttrs(side) {
      const normSide = side === "right" ? "right" : "left";
      dom.handleBtn.setAttribute("data-yd-scheme-side", normSide);
      dom.layerEl.setAttribute("data-yd-scheme-side", normSide);
    }
    function applyHandlePosition() {
      const side = state.schemeSide === "left" ? "left" : "right";
      const yRatio = typeof state.schemeYRatio === "number" ? state.schemeYRatio : 0.88;
      const sm = getStageMetrics();
      const hm = getHandleMetrics();
      const pos = computeSchemeHandlePosition(side, yRatio, sm.w, sm.h, hm.w, hm.h, HANDLE_MARGIN);
      state.schemeSide = pos.side;
      state.schemeYRatio = pos.yRatio;
      dom.handleBtn.style.left = pos.left + "px";
      dom.handleBtn.style.top = pos.top + "px";
      syncSideAttrs(pos.side);
    }
    function renderHandle() {
      const tabKey = state.activeTab;
      const visible = tabKey === "preset" || tabKey === "params";
      drawer.classList.toggle("has-scheme-handle", visible);
      drawer.classList.toggle("is-scheme-open", Boolean(visible && isOpen));
      dom.handleBtn.style.display = visible ? "" : "none";
      if (!visible) return;
      const barDomain = resolveTabDomain();
      const noun = getSchemeDomainNoun(barDomain);
      dom.handleBtn.setAttribute("data-yd-scheme-handle-domain", barDomain);
      dom.handleBtn.setAttribute("aria-expanded", String(isOpen));
      dom.handleBtn.setAttribute("aria-label", (isOpen ? "收起" : "展开") + noun);
      dom.handleBtn.title = (isOpen ? "收起" : "展开") + noun + "（按住可上下或左右拖动）";
      applyHandlePosition();
    }
    function sync(data) {
      if (data) {
        if (Array.isArray(data.prompts)) lastPrompts = data.prompts;
        if (data.settings) lastSettings = data.settings;
        if (data.feature && data.feature.store) lastStoreByDomain.feature = data.feature.store;
        if (data.param && data.param.store) lastStoreByDomain.param = data.param.store;
      }
      const tabKey = state.activeTab;
      if (isOpen && tabKey !== "preset" && tabKey !== "params") {
        closeNow({ restoreFocus: false });
      }
      activeDomain = resolveTabDomain();
      renderHandle();
      if (isOpen && !draftDirty) {
        loadDraftFromSelected();
        renderModal();
      }
    }
    function open() {
      if (isCleaned()) return;
      closeHelpPopover();
      activeDomain = resolveTabDomain();
      collapsedCatKeys.clear();
      refreshDomainStore(activeDomain);
      loadDraftFromSelected();
      isOpen = true;
      dom.layerEl.classList.add("is-open");
      dom.layerEl.setAttribute("aria-hidden", "false");
      renderHandle();
      renderModal();
    }
    function closeNow(opts) {
      if (!isOpen) return false;
      closeHelpPopover();
      isOpen = false;
      draftDirty = false;
      draftData = null;
      multiModeByKey.clear();
      collapsedCatKeys.clear();
      dom.layerEl.classList.remove("is-open");
      dom.layerEl.setAttribute("aria-hidden", "true");
      renderHandle();
      if (opts && opts.restoreFocus && dom.handleBtn.style.display !== "none" && typeof dom.handleBtn.focus === "function") {
        try {
          dom.handleBtn.focus({ preventScroll: true });
        } catch (e) {
          try {
            dom.handleBtn.focus();
          } catch (_) {
          }
        }
      }
      return true;
    }
    function requestClose(opts) {
      if (!isOpen) return false;
      if (draftDirty && !(opts && opts.force)) {
        openConfirmModal({
          title: "放弃未保存修改",
          message: "当前方案有尚未保存的修改，确定放弃并关闭？",
          confirmLabel: "放弃并关闭",
          cancelLabel: "继续编辑",
          danger: true,
          onConfirm: function() {
            closeNow(opts);
          }
        });
        return true;
      }
      return closeNow(opts);
    }
    let isHandleDragging = false;
    let handleDragStartX = 0;
    let handleDragStartY = 0;
    let handleStartLeft = HANDLE_MARGIN;
    let handleStartTop = 0;
    let handleMoved = false;
    let suppressHandleClickUntil = 0;
    function toggleFromHandle() {
      if (isOpen) requestClose({ restoreFocus: true });
      else open();
    }
    dom.handleBtn.addEventListener("pointerdown", function(ev) {
      if (isCleaned() || ev && typeof ev.button === "number" && ev.button !== 0) return;
      applyHandlePosition();
      isHandleDragging = true;
      handleDragStartX = Number(ev && ev.clientX) || 0;
      handleDragStartY = Number(ev && ev.clientY) || 0;
      const sm = getStageMetrics();
      const hm = getHandleMetrics();
      const fallback = computeSchemeHandlePosition(state.schemeSide, state.schemeYRatio, sm.w, sm.h, hm.w, hm.h, HANDLE_MARGIN);
      const parsedLeft = parseFloat(dom.handleBtn.style.left);
      const parsedTop = parseFloat(dom.handleBtn.style.top);
      handleStartLeft = isFinite(parsedLeft) ? parsedLeft : fallback.left;
      handleStartTop = isFinite(parsedTop) ? parsedTop : fallback.top;
      handleMoved = false;
      if (ev && ev.pointerId !== void 0) {
        try {
          dom.handleBtn.setPointerCapture(ev.pointerId);
        } catch (e) {
        }
      }
    });
    dom.handleBtn.addEventListener("pointermove", function(ev) {
      if (!isHandleDragging) return;
      const dx = (Number(ev && ev.clientX) || 0) - handleDragStartX;
      const dy = (Number(ev && ev.clientY) || 0) - handleDragStartY;
      const thresh = ev && ev.pointerType === "touch" ? 8 : 5;
      if (Math.abs(dx) > thresh || Math.abs(dy) > thresh) {
        handleMoved = true;
        dom.handleBtn.classList.add("is-dragging");
      }
      if (handleMoved) {
        const sm = getStageMetrics();
        const hm = getHandleMetrics();
        const nextLeft = Math.round(clampNumber(handleStartLeft + dx, HANDLE_MARGIN, Math.max(HANDLE_MARGIN, sm.w - hm.w - HANDLE_MARGIN)));
        const nextTop = Math.round(clampNumber(handleStartTop + dy, HANDLE_MARGIN, Math.max(HANDLE_MARGIN, sm.h - hm.h - HANDLE_MARGIN)));
        dom.handleBtn.style.left = nextLeft + "px";
        dom.handleBtn.style.top = nextTop + "px";
        syncSideAttrs(nextLeft + hm.w / 2 > sm.w / 2 ? "right" : "left");
      }
    });
    function endHandleDrag(ev) {
      if (!isHandleDragging) return;
      isHandleDragging = false;
      dom.handleBtn.classList.remove("is-dragging");
      suppressHandleClickUntil = Date.now() + 350;
      if (ev && ev.pointerId !== void 0) {
        try {
          dom.handleBtn.releasePointerCapture(ev.pointerId);
        } catch (e) {
        }
      }
      if (handleMoved) {
        const sm = getStageMetrics();
        const hm = getHandleMetrics();
        const curLeft = parseFloat(dom.handleBtn.style.left);
        const curTop = parseFloat(dom.handleBtn.style.top);
        const snapped = snapSchemeHandlePosition(
          isFinite(curLeft) ? curLeft : handleStartLeft,
          isFinite(curTop) ? curTop : handleStartTop,
          sm.w,
          sm.h,
          hm.w,
          hm.h,
          HANDLE_MARGIN
        );
        state.schemeSide = snapped.side;
        state.schemeYRatio = snapped.yRatio;
        savePanelState(state);
        dom.handleBtn.style.left = snapped.left + "px";
        dom.handleBtn.style.top = snapped.top + "px";
        syncSideAttrs(snapped.side);
      } else {
        toggleFromHandle();
      }
    }
    dom.handleBtn.addEventListener("pointerup", endHandleDrag);
    dom.handleBtn.addEventListener("pointercancel", function() {
      isHandleDragging = false;
      handleMoved = false;
      dom.handleBtn.classList.remove("is-dragging");
      applyHandlePosition();
    });
    dom.handleBtn.addEventListener("click", function() {
      if (Date.now() < suppressHandleClickUntil) return;
      toggleFromHandle();
    });
    dom.maskEl.addEventListener("click", function() {
      requestClose({ restoreFocus: true });
    });
    dom.closeBtn.addEventListener("click", function() {
      requestClose({ restoreFocus: true });
    });
    dom.selectEl.addEventListener("change", function() {
      const nextId = dom.selectEl.value;
      const prevId = selectedIdByDomain[activeDomain];
      if (!nextId || nextId === prevId) return;
      if (draftDirty) {
        dom.selectEl.value = prevId;
        openConfirmModal({
          title: "切换方案",
          message: "当前方案有未保存修改，确定放弃并切换？",
          confirmLabel: "放弃并切换",
          cancelLabel: "继续编辑",
          danger: true,
          onConfirm: function() {
            selectedIdByDomain[activeDomain] = nextId;
            loadDraftFromSelected();
            renderModal();
          }
        });
        return;
      }
      selectedIdByDomain[activeDomain] = nextId;
      loadDraftFromSelected();
      renderModal();
    });
    dom.applyBtn.addEventListener("click", async function() {
      if (isCleaned() || isBusy) return;
      const prof = getSelectedProfile(activeDomain);
      if (!prof || !draftData) return;
      isBusy = true;
      syncControlsDisabled();
      try {
        const payload = { id: prof.id, label: prof.label };
        if (activeDomain === "feature") payload.snapshot = cloneDomainData("feature", draftData);
        else payload.settings = cloneDomainData("param", draftData);
        await applySchemeProfile(activeDomain, payload);
      } finally {
        isBusy = false;
        if (!isCleaned() && isOpen) updateDraftDirtyState();
      }
    });
    dom.saveBtn.addEventListener("click", async function() {
      if (isCleaned() || isBusy || !draftDirty) return;
      const prof = getSelectedProfile(activeDomain);
      if (!prof || !draftData) return;
      isBusy = true;
      syncControlsDisabled();
      let savedOk = false;
      try {
        savedOk = await updateSchemeProfile(activeDomain, prof, cloneDomainData(activeDomain, draftData));
      } finally {
        isBusy = false;
        if (!isCleaned() && isOpen) {
          if (savedOk) {
            refreshDomainStore(activeDomain);
            loadDraftFromSelected();
            renderModal();
          } else {
            updateDraftDirtyState();
          }
        }
      }
    });
    dom.discardBtn.addEventListener("click", function() {
      if (!draftDirty) return;
      loadDraftFromSelected();
      renderModal();
    });
    dom.captureBtn.addEventListener("click", function() {
      const prof = getSelectedProfile(activeDomain);
      if (!prof) return;
      const live = readLivePresetSnapshot();
      draftData = activeDomain === "feature" ? cloneDomainData("feature", captureFeatureSnapshot(live.prompts)) : cloneDomainData("param", live.settings);
      deriveMultiModesFromDraft();
      renderModal();
      showToast("已读取当前预设到编辑草稿，可按需修改后保存");
    });
    dom.newBtn.addEventListener("click", function() {
      const store = lastStoreByDomain[activeDomain];
      if (!store || !store.ok) {
        showToast(store && store.error || "方案存储未就绪", true);
        return;
      }
      if (store.profiles.length >= MAX_PARAM_PROFILES) {
        showToast(getSchemeDomainNoun(activeDomain) + "最多支持 " + MAX_PARAM_PROFILES + " 个", true);
        return;
      }
      const live = readLivePresetSnapshot();
      openProfileNameModal({
        domain: activeDomain,
        mode: "create",
        snapshot: activeDomain === "feature" ? captureFeatureSnapshot(live.prompts) : void 0,
        settings: activeDomain === "param" ? live.settings : void 0,
        prompts: live.prompts,
        onSaved: function(createdProf) {
          if (createdProf && createdProf.id) {
            selectedIdByDomain[activeDomain] = createdProf.id;
            refreshDomainStore(activeDomain);
            loadDraftFromSelected();
            if (isOpen) renderModal();
          }
        }
      });
    });
    dom.renameBtn.addEventListener("click", function() {
      const prof = getSelectedProfile(activeDomain);
      if (!prof) return;
      openProfileNameModal({
        domain: activeDomain,
        mode: "rename",
        profile: prof,
        onSaved: function() {
          refreshDomainStore(activeDomain);
          if (isOpen) renderModal();
        }
      });
    });
    dom.deleteBtn.addEventListener("click", function() {
      const prof = getSelectedProfile(activeDomain);
      if (!prof) return;
      const noun = getSchemeDomainNoun(activeDomain);
      openConfirmModal({
        title: "确认删除" + noun,
        message: "确认删除" + noun + "「" + prof.label + "」？当前预设设置不会改变。",
        confirmLabel: "确认删除",
        cancelLabel: "取消",
        danger: true,
        onConfirm: async function() {
          const ops = activeDomain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
          await profileStore.mutateDomain(activeDomain, function(profiles) {
            const res = ops.remove(profiles, prof.id);
            if (!res.ok) throw new Error("未找到目标" + noun);
            return { profiles: res.profiles };
          });
          if (isCleaned()) return;
          selectedIdByDomain[activeDomain] = "";
          refreshDomainStore(activeDomain);
          loadDraftFromSelected();
          if (isOpen) renderModal();
          showToast("已删除" + noun + "「" + prof.label + "」");
        }
      });
    });
    dom.helpBtn.addEventListener("click", function(ev) {
      ev.stopPropagation();
      const topicKey = activeDomain === "feature" ? "feature_profiles" : "profiles";
      const noun = getSchemeDomainNoun(activeDomain);
      openHelpPopover(topicKey, dom.helpBtn, function() {
        return {
          kind: topicKey,
          title: noun,
          store: lastStoreByDomain[activeDomain],
          prompts: lastPrompts
        };
      }, noun);
    });
    return {
      handleBtn: dom.handleBtn,
      layerEl: dom.layerEl,
      isOpen: function() {
        return isOpen;
      },
      getActiveDomain: function() {
        return activeDomain;
      },
      applyHandlePosition,
      open,
      close: closeNow,
      requestClose,
      sync,
      resetView: function() {
        isOpen = false;
        draftDirty = false;
        draftData = null;
        multiModeByKey.clear();
        collapsedCatKeys.clear();
        isHandleDragging = false;
        handleMoved = false;
        dom.handleBtn.classList.remove("is-dragging");
        drawer.classList.remove("has-scheme-handle", "is-scheme-open");
        dom.layerEl.classList.remove("is-open");
        dom.layerEl.setAttribute("aria-hidden", "true");
      }
    };
  }

  // raw_data_cache/ui/panel/modals/memory/floor_picker.js
  function createFloorMemoryModalHelpers(deps) {
    const { hd, ctx, ICON_SPECS, createStrokeIcon, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField: createKeywordsField2, setActiveModal } = deps;
    let activeMemoryModal = null;
    let pickerSeq = 0;
    function trackModal(shell) {
      activeMemoryModal = shell;
      if (setActiveModal) setActiveModal(shell);
    }
    function createFloorPickerControl(messages, initialFloorId, onSelectFloor, shell, pickerOpts) {
      const opts = pickerOpts && typeof pickerOpts === "object" ? pickerOpts : {};
      const floorDisplayMode = opts.floorDisplayMode === "depth" || opts.floorDisplayMode === "floor" ? opts.floorDisplayMode : loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor";
      let floorEntries = Array.isArray(opts.entries) ? opts.entries.slice() : buildFloorPickerEntries(messages, { floorDisplayMode });
      let currentFloorId = typeof initialFloorId === "number" && isFinite(initialFloorId) ? initialFloorId : -1;
      let isFloorOpen = false;
      let searchQuery = "";
      let filteredEntries = floorEntries.slice();
      let activeIndex = -1;
      let optionRefs = [];
      let suppressEnterTriggerClick = false;
      let suppressEnterTimer = null;
      pickerSeq += 1;
      const listId = "yd-floor-picker-list-" + pickerSeq;
      const placeholderText = opts.placeholderText || "当前没有可选楼层";
      const fieldAttr = opts.fieldAttr || "data-yd-mem-field";
      const fieldValue = opts.fieldValue || "floor";
      const ariaLabel = opts.ariaLabel || "写入目标楼层";
      const searchPlaceholder = opts.searchPlaceholder || "搜楼层编号或内容…";
      const emptyText = opts.emptyText || (floorEntries.length ? "未找到匹配的楼层" : "当前没有可写入的聊天楼层");
      const picker = hd.createElement("div");
      picker.className = "yd-floor-picker";
      picker.setAttribute(fieldAttr, fieldValue);
      const triggerBtn = hd.createElement("button");
      triggerBtn.type = "button";
      triggerBtn.className = "yd-floor-trigger";
      triggerBtn.setAttribute("role", "combobox");
      triggerBtn.setAttribute("aria-haspopup", "listbox");
      triggerBtn.setAttribute("aria-expanded", "false");
      triggerBtn.setAttribute("aria-controls", listId);
      triggerBtn.setAttribute("aria-label", ariaLabel);
      const triggerText = hd.createElement("span");
      triggerText.className = "yd-floor-trigger-text";
      const triggerChevron = hd.createElement("span");
      triggerChevron.className = "yd-floor-chevron";
      triggerChevron.appendChild(createStrokeIcon(ICON_SPECS.chevronDown));
      triggerBtn.appendChild(triggerText);
      triggerBtn.appendChild(triggerChevron);
      const dropdown = hd.createElement("div");
      dropdown.className = "yd-floor-dropdown";
      const searchInput = hd.createElement("input");
      searchInput.type = "text";
      searchInput.className = "yd-input yd-floor-search";
      searchInput.placeholder = searchPlaceholder;
      searchInput.setAttribute("aria-label", "筛选" + ariaLabel);
      const metaEl = hd.createElement("div");
      metaEl.className = "yd-floor-meta";
      const listEl = hd.createElement("div");
      listEl.id = listId;
      listEl.className = "yd-floor-list";
      listEl.setAttribute("role", "listbox");
      listEl.setAttribute("aria-label", ariaLabel + "列表");
      dropdown.appendChild(searchInput);
      dropdown.appendChild(metaEl);
      dropdown.appendChild(listEl);
      picker.appendChild(triggerBtn);
      picker.appendChild(dropdown);
      function safeFocus(el) {
        if (el && typeof el.focus === "function") {
          try {
            el.focus({ preventScroll: true });
          } catch (e) {
            try {
              el.focus();
            } catch (_) {
            }
          }
        }
      }
      function safeScrollIntoView(el) {
        if (el && typeof el.scrollIntoView === "function") {
          try {
            el.scrollIntoView({ block: "nearest" });
          } catch (e) {
            try {
              el.scrollIntoView();
            } catch (_) {
            }
          }
        }
      }
      function syncTriggerDisplay() {
        picker.setAttribute("data-yd-floor-value", String(currentFloorId));
        const chosen = floorEntries.find(function(e) {
          return e.messageId === currentFloorId;
        });
        if (chosen) {
          triggerText.textContent = chosen.label + (chosen.preview ? " — " + chosen.preview : "");
        } else if (floorEntries.length > 0 && currentFloorId >= 0) {
          triggerText.textContent = "#" + currentFloorId;
        } else {
          triggerText.textContent = placeholderText;
        }
      }
      function syncActiveOption(shouldScroll) {
        let activeOptId = "";
        optionRefs.forEach(function(ref, idx) {
          const isActive = idx === activeIndex;
          ref.btn.classList.toggle("is-active", isActive);
          if (isActive) {
            activeOptId = ref.btn.id || "";
            if (shouldScroll) safeScrollIntoView(ref.btn);
          }
        });
        if (activeOptId) {
          triggerBtn.setAttribute("aria-activedescendant", activeOptId);
          searchInput.setAttribute("aria-activedescendant", activeOptId);
        } else {
          triggerBtn.removeAttribute("aria-activedescendant");
          searchInput.removeAttribute("aria-activedescendant");
        }
      }
      function closeDropdown(opts2) {
        if (!isFloorOpen) return;
        isFloorOpen = false;
        picker.classList.remove("is-open");
        dropdown.classList.remove("is-open");
        triggerBtn.setAttribute("aria-expanded", "false");
        triggerBtn.removeAttribute("aria-activedescendant");
        searchInput.removeAttribute("aria-activedescendant");
        if (opts2 && opts2.restoreFocus) safeFocus(triggerBtn);
      }
      function selectEntry(entry) {
        if (!entry) return;
        currentFloorId = entry.messageId;
        if (typeof onSelectFloor === "function") onSelectFloor(entry.messageId);
        syncTriggerDisplay();
        closeDropdown({ restoreFocus: true });
      }
      function handlePickerKeydown(ev) {
        if (!ev) return;
        if (ev.key === "Escape") {
          if (isFloorOpen) {
            if (typeof ev.preventDefault === "function") ev.preventDefault();
            if (typeof ev.stopPropagation === "function") ev.stopPropagation();
            closeDropdown({ restoreFocus: true });
          }
          return;
        }
        if (!isFloorOpen) {
          if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
            if (typeof ev.preventDefault === "function") ev.preventDefault();
            openDropdown();
          }
          return;
        }
        if (ev.key === "ArrowDown") {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          if (optionRefs.length > 0) {
            activeIndex = activeIndex < 0 ? 0 : Math.min(optionRefs.length - 1, activeIndex + 1);
            syncActiveOption(true);
          }
          return;
        }
        if (ev.key === "ArrowUp") {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          if (optionRefs.length > 0) {
            activeIndex = activeIndex <= 0 ? 0 : activeIndex - 1;
            syncActiveOption(true);
          }
          return;
        }
        if (ev.key === "Enter") {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          if (typeof ev.stopPropagation === "function") ev.stopPropagation();
          if (activeIndex >= 0 && optionRefs[activeIndex]) {
            suppressEnterTriggerClick = true;
            if (suppressEnterTimer) clearTimeout(suppressEnterTimer);
            suppressEnterTimer = setTimeout(function() {
              suppressEnterTriggerClick = false;
              suppressEnterTimer = null;
            }, 150);
            selectEntry(optionRefs[activeIndex].entry);
          }
        }
      }
      function renderOptions(scrollSelected) {
        filteredEntries = filterFloorPickerEntries(floorEntries, searchQuery);
        const hasQuery = Boolean(String(searchQuery || "").trim());
        metaEl.textContent = hasQuery ? "匹配 " + filteredEntries.length + " / " + floorEntries.length + " 层" : "共 " + floorEntries.length + " 层";
        listEl.innerHTML = "";
        optionRefs = [];
        if (!filteredEntries.length) {
          activeIndex = -1;
          const emptyEl = hd.createElement("div");
          emptyEl.className = "yd-floor-empty";
          emptyEl.textContent = floorEntries.length ? "未找到匹配的楼层" : emptyText;
          listEl.appendChild(emptyEl);
          syncActiveOption(false);
          return;
        }
        const selIdx = filteredEntries.findIndex(function(e) {
          return e.messageId === currentFloorId;
        });
        activeIndex = selIdx !== -1 ? selIdx : 0;
        filteredEntries.forEach(function(entry) {
          const isSelected = entry.messageId === currentFloorId;
          const optBtn = hd.createElement("button");
          optBtn.type = "button";
          optBtn.className = "yd-floor-option" + (isSelected ? " is-selected" : "");
          optBtn.id = listId + "-opt-" + entry.messageId;
          optBtn.setAttribute("role", "option");
          optBtn.setAttribute("aria-selected", String(isSelected));
          optBtn.setAttribute("data-yd-floor-opt", String(entry.messageId));
          const headRow = hd.createElement("span");
          headRow.className = "yd-floor-opt-head-row";
          const headSpan = hd.createElement("span");
          headSpan.className = "yd-floor-opt-head";
          const roleText = entry.senderName || (entry.isUser ? "用户" : "AI");
          const idTag = formatFloorDisplayTag(entry.messageId, entry.depth, entry.isHidden, floorDisplayMode, {
            showLatest: true,
            hiddenLabel: "未计深度"
          });
          headSpan.textContent = idTag + " · " + roleText;
          headRow.appendChild(headSpan);
          if (entry.badge) {
            const badgeEl = hd.createElement("span");
            badgeEl.className = "yd-floor-opt-badge" + (entry.badgeTone === "warn" ? " is-warn" : "");
            badgeEl.textContent = entry.badge;
            headRow.appendChild(badgeEl);
          }
          optBtn.appendChild(headRow);
          if (entry.preview) {
            const prevSpan = hd.createElement("span");
            prevSpan.className = "yd-floor-opt-preview";
            prevSpan.textContent = entry.preview;
            optBtn.appendChild(prevSpan);
          }
          optBtn.addEventListener("click", function() {
            selectEntry(entry);
          });
          optBtn.addEventListener("keydown", handlePickerKeydown);
          listEl.appendChild(optBtn);
          optionRefs.push({ entry, btn: optBtn });
        });
        syncActiveOption(Boolean(scrollSelected));
      }
      function openDropdown() {
        if (isFloorOpen) return;
        if (typeof opts.onOpen === "function") opts.onOpen();
        isFloorOpen = true;
        searchQuery = "";
        searchInput.value = "";
        picker.classList.add("is-open");
        dropdown.classList.add("is-open");
        triggerBtn.setAttribute("aria-expanded", "true");
        renderOptions(true);
        safeScrollIntoView(dropdown);
        shell.focusEl(searchInput);
      }
      triggerBtn.addEventListener("click", function(ev) {
        if (suppressEnterTriggerClick && (!ev || ev.detail === 0)) {
          suppressEnterTriggerClick = false;
          if (suppressEnterTimer) {
            clearTimeout(suppressEnterTimer);
            suppressEnterTimer = null;
          }
          return;
        }
        if (isFloorOpen) closeDropdown({ restoreFocus: false });
        else openDropdown();
      });
      triggerBtn.addEventListener("keydown", handlePickerKeydown);
      triggerBtn.addEventListener("keyup", function(ev) {
        if (ev && ev.key === "Enter" && suppressEnterTriggerClick) {
          setTimeout(function() {
            suppressEnterTriggerClick = false;
            if (suppressEnterTimer) {
              clearTimeout(suppressEnterTimer);
              suppressEnterTimer = null;
            }
          }, 0);
        }
      });
      searchInput.addEventListener("input", function() {
        searchQuery = searchInput.value;
        renderOptions(false);
      });
      searchInput.addEventListener("keydown", handlePickerKeydown);
      shell.backdrop.addEventListener("click", function(ev) {
        if (!isFloorOpen) return;
        const target = ev && ev.target;
        if (target && picker.contains(target)) return;
        closeDropdown({ restoreFocus: false });
      });
      syncTriggerDisplay();
      return {
        el: picker,
        getValue: function() {
          return currentFloorId;
        },
        getSelectedEntry: function() {
          return floorEntries.find(function(e) {
            return e.messageId === currentFloorId;
          }) || null;
        },
        setValue: function(nextId) {
          currentFloorId = typeof nextId === "number" && isFinite(nextId) ? nextId : -1;
          syncTriggerDisplay();
          if (isFloorOpen) renderOptions(false);
        },
        setEntries: function(nextEntries, nextId) {
          floorEntries = Array.isArray(nextEntries) ? nextEntries.slice() : [];
          if (nextId !== void 0) {
            currentFloorId = typeof nextId === "number" && isFinite(nextId) ? nextId : -1;
          } else if (currentFloorId >= 0 && !floorEntries.some(function(e) {
            return e.messageId === currentFloorId;
          })) {
            currentFloorId = -1;
          }
          syncTriggerDisplay();
          if (isFloorOpen) renderOptions(false);
        },
        close: function() {
          closeDropdown({ restoreFocus: false });
        },
        handleEsc: function() {
          if (!isFloorOpen) return false;
          closeDropdown({ restoreFocus: true });
          return true;
        },
        destroy: function() {
          if (suppressEnterTimer) {
            clearTimeout(suppressEnterTimer);
            suppressEnterTimer = null;
          }
          suppressEnterTriggerClick = false;
        }
      };
    }
    function openMemoryModal(opts) {
      closeHelpPopover();
      closeMemoryModal();
      const mode = opts && opts.mode || "create";
      const isCreate = mode === "create";
      const lockFloor = Boolean(isCreate && opts && opts.lockFloor && typeof opts.messageId === "number" && opts.messageId >= 0);
      const messages = opts && Array.isArray(opts.messages) ? opts.messages : [];
      const floorDisplayMode = loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor";
      const candidateEntries = buildFloorPickerEntries(messages, { floorDisplayMode });
      let selectedFloorId = opts && typeof opts.messageId === "number" ? opts.messageId : -1;
      let selectedFingerprint = opts && opts.fingerprint || null;
      if (isCreate && selectedFloorId < 0 && candidateEntries.length > 0) {
        const preferredAi = candidateEntries.find(function(e) {
          return !e.isHidden && !e.isUser;
        });
        const preferredVis = candidateEntries.find(function(e) {
          return !e.isHidden;
        });
        const picked = preferredAi || preferredVis || candidateEntries[0];
        selectedFloorId = picked.messageId;
        selectedFingerprint = picked.fingerprint || null;
      } else if (isCreate && !selectedFingerprint && selectedFloorId >= 0) {
        const matched = candidateEntries.find(function(e) {
          return e.messageId === selectedFloorId;
        });
        if (matched) selectedFingerprint = matched.fingerprint || null;
      }
      const parsedInit = isCreate ? { keywords: [], body: "" } : parseKeywordsHeader(String(opts && opts.rawInner || ""));
      const editTitleLabel = opts && opts.floorDisplayLabel ? opts.floorDisplayLabel : "#" + (opts && opts.messageId);
      const shell = createModalShell({
        title: isCreate ? "新增摘要" : "编辑摘要 · " + editTitleLabel,
        role: "dialog",
        modalKey: "memory-editor",
        onClose: function() {
          if (floorPickerCtrl && typeof floorPickerCtrl.destroy === "function") {
            floorPickerCtrl.destroy();
          }
          if (activeMemoryModal === controller) {
            activeMemoryModal = null;
            if (setActiveModal) setActiveModal(null);
          }
        }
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
      let floorPickerCtrl = null;
      if (isCreate) {
        const metaCard = hd.createElement("div");
        metaCard.className = "yd-param-card";
        if (lockFloor) {
          const matched = candidateEntries.find(function(e) {
            return e.messageId === selectedFloorId;
          });
          const lockedBox = hd.createElement("div");
          lockedBox.className = "yd-floor-locked-box";
          lockedBox.setAttribute("data-yd-mem-locked-floor", String(selectedFloorId));
          if (matched) {
            const idTag = formatFloorDisplayTag(matched.messageId, matched.depth, matched.isHidden, floorDisplayMode, {
              showLatest: true,
              hiddenLabel: "未计深度"
            });
            const headText = idTag + " · " + (matched.senderName || (matched.isUser ? "用户" : "AI"));
            const prevText = matched.preview || extractFloorPreviewText("", 28);
            lockedBox.textContent = prevText ? headText + " — " + prevText : headText;
          } else {
            lockedBox.textContent = "#" + selectedFloorId;
          }
          metaCard.appendChild(createEditorField("目标楼层", lockedBox));
        } else {
          floorPickerCtrl = createFloorPickerControl(
            messages,
            selectedFloorId,
            function(nextFloorId) {
              selectedFloorId = nextFloorId;
              const picked = floorPickerCtrl ? floorPickerCtrl.getSelectedEntry() : null;
              selectedFingerprint = picked ? picked.fingerprint || null : null;
            },
            shell,
            { entries: candidateEntries }
          );
          metaCard.appendChild(createEditorField("写入目标楼层", floorPickerCtrl.el));
        }
        modalBody.appendChild(metaCard);
      }
      const contentCard = hd.createElement("div");
      contentCard.className = "yd-param-card";
      const kwCtrl = createKeywordsField2(hd, {
        initialKeywords: parsedInit.keywords,
        existingKeywords: opts && opts.existingKeywords || [],
        attrName: "data-yd-mem-field",
        attrValue: "keywords"
      });
      contentCard.appendChild(kwCtrl.el);
      const textArea = hd.createElement("textarea");
      textArea.className = "yd-textarea";
      textArea.rows = isCreate ? 5 : 7;
      textArea.value = parsedInit.body;
      textArea.placeholder = isCreate ? "请输入摘要内容..." : "编辑摘要内容（留空保存将从该楼层移除摘要）";
      textArea.setAttribute("data-yd-mem-field", "content");
      const contentField = createEditorField("摘要内容", textArea);
      contentCard.appendChild(contentField);
      modalBody.appendChild(contentCard);
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-btn-secondary";
      cancelBtn.setAttribute("data-yd-action", "memory-cancel");
      cancelBtn.textContent = "取消";
      cancelBtn.addEventListener("click", shell.close);
      const saveMemBtn = hd.createElement("button");
      saveMemBtn.type = "button";
      saveMemBtn.className = "yd-btn-primary";
      saveMemBtn.setAttribute("data-yd-action", "memory-save");
      saveMemBtn.textContent = isCreate ? "写入楼层" : "保存修改";
      let saving = false;
      const expectedChatId = opts && "chatId" in opts ? opts.chatId : void 0;
      saveMemBtn.addEventListener("click", async function() {
        if (saving) return;
        const bodyVal = textArea.value.trim();
        const keywords = kwCtrl.getKeywords();
        if (isCreate && !bodyVal) {
          setModalError("请填写摘要内容");
          return;
        }
        if (isCreate && (typeof selectedFloorId !== "number" || selectedFloorId < 0)) {
          setModalError("当前没有可写入的聊天楼层");
          return;
        }
        saving = true;
        saveMemBtn.disabled = true;
        try {
          const composed = bodyVal ? composeTextWithKeywords(keywords, bodyVal) : "";
          if (isCreate) {
            await ctx.applyChatMemoryUpdate(selectedFloorId, function(raw) {
              return upsertMemoryBlockInText(raw, "summary", composed, -1);
            }, "已将新摘要写入 #" + selectedFloorId + " 层", expectedChatId, selectedFingerprint);
          } else {
            await ctx.applyChatMemoryUpdate(opts.messageId, function(raw) {
              return upsertMemoryBlockInText(raw, "summary", composed, opts.blockIndex);
            }, composed ? "已更新摘要" : "已移除空白摘要", expectedChatId, opts && opts.fingerprint);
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
      const controller = {
        close: shell.close,
        handleEsc: function() {
          return Boolean(floorPickerCtrl && floorPickerCtrl.handleEsc());
        }
      };
      trackModal(controller);
      shell.focusEl(textArea);
      return controller;
    }
    return { createFloorPickerControl, openMemoryModal };
  }

  // raw_data_cache/ui/panel/modals/memory/note_item.js
  function createNoteItemModalOpener(deps) {
    const { hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField: createKeywordsField2, trackModal, clearModal } = deps;
    function openNoteItemModal(opts) {
      closeHelpPopover();
      closeMemoryModal();
      const mode = opts && opts.mode || "create";
      const isCreate = mode === "create";
      const initItem = opts && opts.item || {};
      let currentLocked = Boolean(initItem.locked);
      const expectedChatId = opts && "chatId" in opts ? opts.chatId : void 0;
      const shell = createModalShell({
        title: isCreate ? "新增笔记" : "编辑笔记 #" + initItem.id,
        role: "dialog",
        modalKey: "note-item-editor",
        onClose: function() {
          clearModal(controller);
        }
      });
      const modalBody = shell.body;
      const errBanner = hd.createElement("div");
      errBanner.className = "yd-error-banner";
      errBanner.setAttribute("data-yd-note-error", "true");
      errBanner.style.display = "none";
      modalBody.appendChild(errBanner);
      function setErr(msg) {
        errBanner.textContent = msg || "";
        errBanner.style.display = msg ? "block" : "none";
        if (msg) showToast(msg, true);
      }
      const card = hd.createElement("div");
      card.className = "yd-param-card";
      const kwCtrl = createKeywordsField2(hd, {
        initialKeywords: isCreate ? [] : initItem.keywords || [],
        existingKeywords: opts && opts.existingKeywords || [],
        attrName: "data-yd-note-field",
        attrValue: "keywords"
      });
      card.appendChild(kwCtrl.el);
      const textArea = hd.createElement("textarea");
      textArea.className = "yd-textarea";
      textArea.rows = 6;
      textArea.value = isCreate ? "" : String(initItem.text || "");
      textArea.placeholder = "输入笔记内容（支持多行自由格式）…";
      textArea.setAttribute("data-yd-note-field", "content");
      card.appendChild(createEditorField("笔记内容", textArea));
      const lockLabel = hd.createElement("label");
      lockLabel.className = "yd-check-item";
      const lockChk = hd.createElement("input");
      lockChk.type = "checkbox";
      lockChk.checked = currentLocked;
      lockChk.setAttribute("data-yd-note-field", "locked");
      lockChk.addEventListener("change", function() {
        currentLocked = Boolean(lockChk.checked);
      });
      lockLabel.appendChild(lockChk);
      lockLabel.appendChild(hd.createTextNode("锁定（防止 AI 自动修改或删除该笔记）"));
      card.appendChild(lockLabel);
      modalBody.appendChild(card);
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-btn-secondary";
      cancelBtn.textContent = "取消";
      cancelBtn.addEventListener("click", shell.close);
      const saveBtn = hd.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "yd-btn-primary";
      saveBtn.setAttribute("data-yd-action", "note-save");
      saveBtn.textContent = isCreate ? "新增" : "保存";
      let saving = false;
      saveBtn.addEventListener("click", async function() {
        if (saving) return;
        const bodyVal = normalizeNoteText(textArea.value);
        if (!bodyVal) {
          setErr("请填写笔记内容");
          return;
        }
        saving = true;
        saveBtn.disabled = true;
        try {
          const keywords = kwCtrl.getKeywords();
          const res = await ctx.mutateSessionNotes(function(store) {
            return isCreate ? addManualNoteFloor(store, bodyVal, currentLocked, void 0, keywords) : updateManualNoteFloor(store, initItem.id, bodyVal, currentLocked, void 0, keywords);
          }, { expectedChatId, okToast: isCreate ? "已新增笔记" : "已保存笔记 #" + initItem.id });
          if (res && res.ok === false) {
            setErr(res.error || "保存失败");
            return;
          }
          shell.close();
        } catch (err) {
          setErr(err && err.message ? err.message : String(err));
        } finally {
          saving = false;
          saveBtn.disabled = false;
        }
      });
      rightBtns.appendChild(cancelBtn);
      rightBtns.appendChild(saveBtn);
      shell.foot.appendChild(rightBtns);
      const controller = {
        close: shell.close,
        handleEsc: function() {
          return false;
        }
      };
      trackModal(controller);
      shell.focusEl(textArea);
      return controller;
    }
    return openNoteItemModal;
  }

  // raw_data_cache/ui/panel/modals/memory/note_tools.js
  function createNoteToolsModalOpeners(deps) {
    const {
      hd,
      closeHelpPopover,
      closeMemoryModal,
      showToast,
      createModalShell,
      copyTextToClipboard,
      trackModal,
      clearModal
    } = deps;
    function openNotesPreviewModal(opts) {
      const o = opts && typeof opts === "object" ? opts : {};
      closeHelpPopover();
      closeMemoryModal();
      let shell = null;
      shell = createModalShell({
        title: "笔记发送预览",
        modalKey: "notes-preview",
        onClose: function() {
          clearModal(shell);
        }
      });
      const previewText = renderNotesModuleBlock(o.store).text;
      const meta = hd.createElement("div");
      meta.className = "yd-field-hint";
      meta.textContent = "实际发送内容 · " + previewText.length + " 字";
      const pre = hd.createElement("pre");
      pre.className = "yd-mem-preview-pre";
      pre.setAttribute("data-yd-notes-preview", "true");
      pre.textContent = previewText;
      shell.body.appendChild(meta);
      shell.body.appendChild(pre);
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const copyBtn = hd.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "yd-btn-sm";
      copyBtn.setAttribute("data-yd-action", "notes-preview-copy");
      copyBtn.textContent = "复制";
      copyBtn.addEventListener("click", async function() {
        const ok = await copyTextToClipboard(previewText);
        showToast(ok ? "已复制实际发送内容" : "复制失败", !ok);
      });
      const closeBtn = hd.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "yd-btn-primary";
      closeBtn.setAttribute("data-yd-action", "notes-preview-close");
      closeBtn.textContent = "关闭";
      closeBtn.addEventListener("click", shell.close);
      rightBtns.appendChild(copyBtn);
      rightBtns.appendChild(closeBtn);
      shell.foot.appendChild(rightBtns);
      trackModal(shell);
      shell.focusEl(closeBtn);
      return shell;
    }
    function openNotesHistoryModal(opts) {
      const o = opts && typeof opts === "object" ? opts : {};
      closeHelpPopover();
      closeMemoryModal();
      let closed = false;
      let busy = false;
      let shell = null;
      shell = createModalShell({
        title: "笔记变更记录",
        modalKey: "notes-history",
        onClose: function() {
          closed = true;
          clearModal(shell);
        }
      });
      const meta = hd.createElement("div");
      meta.className = "yd-field-hint";
      const listWrap = hd.createElement("div");
      listWrap.className = "yd-mem-feed";
      shell.body.appendChild(meta);
      shell.body.appendChild(listWrap);
      function renderHistoryBody() {
        if (closed) return;
        const store = typeof o.getStore === "function" ? o.getStore() : null;
        const history = store && Array.isArray(store.history) ? store.history : [];
        const list = history.slice().reverse();
        meta.textContent = "最近 " + list.length + " / " + MAX_NOTES_HISTORY + " 条";
        listWrap.innerHTML = "";
        if (!list.length) {
          const emptyEl = hd.createElement("div");
          emptyEl.className = "yd-mem-empty";
          emptyEl.textContent = "暂无变更记录；每次 AI 更新、手动改动或恢复都会在此留存明细。";
          listWrap.appendChild(emptyEl);
          return;
        }
        list.forEach(function(h) {
          const card = hd.createElement("div");
          card.className = "yd-mem-card";
          card.setAttribute("data-yd-notes-history-seq", String(h.seq));
          const cardHead = hd.createElement("div");
          cardHead.className = "yd-mem-card-head";
          const metaLeft = hd.createElement("div");
          metaLeft.className = "yd-mem-card-meta";
          const badge = hd.createElement("span");
          badge.className = "yd-mem-badge" + (h.source === "manual" ? " is-summary" : h.source === "restore" ? " is-recap" : "");
          badge.textContent = h.source === "manual" ? "手动" : h.source === "restore" ? "恢复" : "AI 更新";
          const metaSpan = hd.createElement("span");
          metaSpan.className = "yd-mem-floor";
          const ts = typeof o.formatHistoryTime === "function" ? o.formatHistoryTime(h.at) : "";
          metaSpan.textContent = "#" + h.seq + (ts ? " · " + ts : "");
          metaLeft.appendChild(badge);
          metaLeft.appendChild(metaSpan);
          const revertBtn = hd.createElement("button");
          revertBtn.type = "button";
          revertBtn.className = "yd-mini-link";
          revertBtn.textContent = "回到此步前";
          revertBtn.setAttribute("data-yd-notes-revert", String(h.seq));
          revertBtn.disabled = busy;
          revertBtn.addEventListener("click", async function() {
            if (busy || closed || typeof o.onRevert !== "function") return;
            busy = true;
            const allBtns = listWrap.querySelectorAll("[data-yd-notes-revert]");
            for (let i = 0; i < allBtns.length; i++) allBtns[i].disabled = true;
            try {
              await o.onRevert(h.seq);
            } finally {
              busy = false;
              if (!closed) renderHistoryBody();
            }
          });
          cardHead.appendChild(metaLeft);
          cardHead.appendChild(revertBtn);
          card.appendChild(cardHead);
          const opsWrap = hd.createElement("div");
          opsWrap.className = "yd-mem-note-list";
          (h.ops || []).forEach(function(op) {
            const opRow = hd.createElement("div");
            opRow.className = "yd-mem-op-row";
            const opTag = hd.createElement("span");
            opTag.className = "yd-mem-op-tag" + (op.op === "archive" || op.op === "delete" ? " is-archive" : op.op === "blocked" ? " is-blocked" : "");
            const labelMap = { add: "新增", modify: "修改", delete: "删除", archive: "归档", blocked: "已拦截", restore: "恢复" };
            opTag.textContent = (labelMap[op.op] || op.op) + (op.floorId ? "·#" + op.floorId : "");
            const opBody = hd.createElement("div");
            opBody.className = "yd-mem-op-body";
            if (op.op === "modify") {
              const kwDiff = Array.isArray(op.afterKeywords) ? "关键词：" + (op.beforeKeywords && op.beforeKeywords.length ? op.beforeKeywords.join("、") : "（无）") + " → " + (op.afterKeywords.length ? op.afterKeywords.join("、") : "（无）") + "\n" : "";
              opBody.textContent = kwDiff + op.before + " → " + op.after;
            } else if (op.op === "archive" || op.op === "delete") {
              opBody.textContent = op.before || "";
            } else if (op.op === "blocked") {
              opBody.textContent = "锁定保护：" + (op.text || "") + (op.attemptedOp === "delete" ? "（未执行删除）" : "（未执行修改）");
            } else {
              const addKw = Array.isArray(op.afterKeywords) && op.afterKeywords.length ? "关键词：" + op.afterKeywords.join("、") + "\n" : "";
              opBody.textContent = addKw + (op.after || op.text || "");
            }
            opRow.appendChild(opTag);
            opRow.appendChild(opBody);
            opsWrap.appendChild(opRow);
          });
          card.appendChild(opsWrap);
          listWrap.appendChild(card);
        });
      }
      renderHistoryBody();
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const closeBtn = hd.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "yd-btn-primary";
      closeBtn.setAttribute("data-yd-action", "notes-history-close");
      closeBtn.textContent = "关闭";
      closeBtn.addEventListener("click", shell.close);
      rightBtns.appendChild(closeBtn);
      shell.foot.appendChild(rightBtns);
      trackModal(shell);
      shell.focusEl(closeBtn);
      return shell;
    }
    return {
      openNotesPreviewModal,
      openNotesHistoryModal
    };
  }

  // raw_data_cache/ui/panel/modals/memory/volume.js
  function createVolumeModalOpener(deps) {
    const { hd, closeMemoryModal, showToast, createEditorField, createModalShell, createKeywordsField: createKeywordsField2, copyTextToClipboard, trackModal, clearModal, createFloorPickerControl } = deps;
    function openVolumeModal(opts) {
      closeMemoryModal();
      const o = opts && typeof opts === "object" ? opts : {};
      const isCreate = (o.mode || "create") === "create";
      const initVol = o.volume && typeof o.volume === "object" ? o.volume : null;
      const messages = Array.isArray(o.messages) ? o.messages : [];
      const expectedChatId = "chatId" in o ? o.chatId : void 0;
      const keepRawFloors = typeof o.keepRawFloors === "number" && isFinite(o.keepRawFloors) ? Math.max(0, Math.floor(o.keepRawFloors)) : DEFAULT_MEMORY_DEPTH;
      const batchSize = normalizeVolumeBatchSize(o.batchSize);
      const scan = scanChatVolumes(messages);
      const hasFixedCovered = Boolean(!isCreate && initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0);
      const floorDisplayMode = loadMemoryPrefs().floorDisplayMode === "depth" ? "depth" : "floor";
      const rangePool = buildVolumeRangeCandidates(messages, keepRawFloors, { floorDisplayMode });
      const allCandidates = rangePool.candidates;
      let startId = -1;
      let endId = -1;
      if (!hasFixedCovered && rangePool.eligibleCount > 0) {
        const takeCount = Math.min(rangePool.eligibleCount, batchSize);
        startId = allCandidates[0].messageId;
        endId = allCandidates[takeCount - 1].messageId;
      }
      let generating = false;
      let saving = false;
      let modalClosed = false;
      let cancelActiveGen = null;
      let cancelledByUser = false;
      let startPickerCtrl = null;
      let endPickerCtrl = null;
      const shell = createModalShell({
        title: isCreate ? "生成总结" : "编辑总结",
        role: "dialog",
        modalKey: "volume-editor",
        onClose: function() {
          modalClosed = true;
          if (startPickerCtrl && typeof startPickerCtrl.destroy === "function") startPickerCtrl.destroy();
          if (endPickerCtrl && typeof endPickerCtrl.destroy === "function") endPickerCtrl.destroy();
          if (generating && typeof cancelActiveGen === "function") {
            try {
              cancelActiveGen();
            } catch (e) {
            }
          }
          clearModal(controller);
        }
      });
      const modalBody = shell.body;
      const errBanner = hd.createElement("div");
      errBanner.className = "yd-error-banner";
      errBanner.setAttribute("data-yd-vol-error", "true");
      errBanner.style.display = "none";
      modalBody.appendChild(errBanner);
      function setErr(msg) {
        errBanner.textContent = msg || "";
        errBanner.style.display = msg ? "block" : "none";
        if (msg) showToast(msg, true);
      }
      const card = hd.createElement("div");
      card.className = "yd-param-card";
      const titleInput = hd.createElement("input");
      titleInput.type = "text";
      titleInput.className = "yd-input";
      titleInput.value = initVol ? String(initVol.title || "") : "第 " + scan.nextVolumeSeq + " 卷";
      titleInput.placeholder = "例如：第 1 卷";
      titleInput.setAttribute("data-yd-vol-field", "title");
      card.appendChild(createEditorField("名称", titleInput));
      const hintEl = hd.createElement("div");
      hintEl.className = "yd-field-hint";
      function getEndCandidates(curStartId) {
        if (typeof curStartId === "number" && curStartId >= 0) {
          return allCandidates.filter(function(c) {
            return c.messageId >= curStartId;
          });
        }
        return allCandidates.slice();
      }
      function getCurrentSelection() {
        return summarizeVolumeRangeSelection(messages, allCandidates, startId, endId);
      }
      function updateRangeHint() {
        if (hasFixedCovered) {
          const sortedIds = initVol.coveredMessageIds.slice().sort(function(a, b) {
            return a - b;
          });
          const msgById = {};
          messages.forEach(function(m, idx) {
            msgById[getMsgFloorId(m, idx)] = m;
          });
          const firstMsg = msgById[sortedIds[0]];
          const lastMsg = msgById[sortedIds[sortedIds.length - 1]];
          const firstPrev = firstMsg ? extractFloorPreviewText(getMsgRawText(firstMsg), 16) : "";
          const lastPrev = lastMsg ? extractFloorPreviewText(getMsgRawText(lastMsg), 16) : "";
          const rangeText = firstPrev || lastPrev ? "（起：" + (firstPrev || "#" + sortedIds[0]) + " → 止：" + (lastPrev || "#" + sortedIds[sortedIds.length - 1]) + "）" : "";
          hintEl.textContent = "已关联 " + sortedIds.length + " 条原对话" + rangeText + "；修改正文不影响原楼层位置。";
          return;
        }
        if (!allCandidates.length) {
          hintEl.textContent = "当前没有未总结的可见对话楼层。";
          return;
        }
        const sel = getCurrentSelection();
        if (!sel.valid) {
          if (startId < 0 && endId < 0 && rangePool.eligibleCount === 0) {
            hintEl.textContent = "当前未总结的 " + rangePool.totalUnrolled + " 层均在最近保留层内，请手动选择起止消息或点上方快捷按钮。";
          } else {
            hintEl.textContent = "请同时选择「开始于」与「结束于」消息以确定总结区间。";
          }
          return;
        }
        const startTag = formatFloorDisplayTag(sel.startId, sel.startEntry ? sel.startEntry.depth : -1, false, floorDisplayMode);
        const endTag = formatFloorDisplayTag(sel.endId, sel.endEntry ? sel.endEntry.depth : -1, false, floorDisplayMode);
        const parts = [
          "已选 " + sel.includedCount + " 条对话（" + startTag + " 至 " + endTag + "），保存后插在所选末尾之后"
        ];
        if (sel.skippedCount > 0) parts.push("自动跳过 " + sel.skippedCount + " 条已隐藏/总结层");
        if (sel.keepWindowOverlapCount > 0) parts.push("含保留层内 " + sel.keepWindowOverlapCount + " 层");
        hintEl.textContent = parts.join(" · ");
      }
      function applyRangeSelection(nextStart, nextEnd) {
        startId = typeof nextStart === "number" && isFinite(nextStart) ? nextStart : -1;
        endId = typeof nextEnd === "number" && isFinite(nextEnd) ? nextEnd : -1;
        if (startPickerCtrl) startPickerCtrl.setValue(startId);
        if (endPickerCtrl) endPickerCtrl.setEntries(getEndCandidates(startId), endId);
        updateRangeHint();
        refreshHistoryRefVisibility();
      }
      if (!hasFixedCovered) {
        if (allCandidates.length > 0) {
          const quickRow = hd.createElement("div");
          quickRow.className = "yd-mem-vol-quick";
          const batchTake = rangePool.eligibleCount > 0 ? Math.min(rangePool.eligibleCount, batchSize) : batchSize;
          const quickBatchBtn = hd.createElement("button");
          quickBatchBtn.type = "button";
          quickBatchBtn.className = "yd-mini-link";
          quickBatchBtn.setAttribute("data-yd-action", "vol-quick-batch");
          quickBatchBtn.textContent = "待总结前 " + batchTake + " 层";
          quickBatchBtn.disabled = rangePool.eligibleCount <= 0;
          quickBatchBtn.addEventListener("click", function() {
            if (rangePool.eligibleCount <= 0) return;
            const cnt = Math.min(rangePool.eligibleCount, batchSize);
            applyRangeSelection(allCandidates[0].messageId, allCandidates[cnt - 1].messageId);
          });
          quickRow.appendChild(quickBatchBtn);
          const quickEligBtn = hd.createElement("button");
          quickEligBtn.type = "button";
          quickEligBtn.className = "yd-mini-link";
          quickEligBtn.setAttribute("data-yd-action", "vol-quick-eligible");
          quickEligBtn.textContent = "全部待总结 (" + rangePool.eligibleCount + ")";
          quickEligBtn.disabled = rangePool.eligibleCount <= 0;
          quickEligBtn.addEventListener("click", function() {
            if (rangePool.eligibleCount <= 0) return;
            applyRangeSelection(allCandidates[0].messageId, allCandidates[rangePool.eligibleCount - 1].messageId);
          });
          quickRow.appendChild(quickEligBtn);
          if (rangePool.totalUnrolled > rangePool.eligibleCount) {
            const quickAllBtn = hd.createElement("button");
            quickAllBtn.type = "button";
            quickAllBtn.className = "yd-mini-link";
            quickAllBtn.setAttribute("data-yd-action", "vol-quick-all-unrolled");
            quickAllBtn.textContent = "全部未总结 (" + rangePool.totalUnrolled + ")";
            quickAllBtn.addEventListener("click", function() {
              applyRangeSelection(allCandidates[0].messageId, allCandidates[allCandidates.length - 1].messageId);
            });
            quickRow.appendChild(quickAllBtn);
          }
          card.appendChild(quickRow);
        }
        const rangeStack = hd.createElement("div");
        rangeStack.className = "yd-mem-range-stack";
        startPickerCtrl = createFloorPickerControl(
          messages,
          startId,
          function(nextId) {
            startId = nextId;
            const nextEndPool = getEndCandidates(startId);
            if (endId >= 0 && endId < startId) {
              endId = startId;
            }
            if (endPickerCtrl) endPickerCtrl.setEntries(nextEndPool, endId);
            updateRangeHint();
            refreshHistoryRefVisibility();
          },
          shell,
          {
            entries: allCandidates,
            floorDisplayMode,
            fieldAttr: "data-yd-vol-field",
            fieldValue: "startFloor",
            ariaLabel: "起始消息",
            placeholderText: "请选择起始消息",
            searchPlaceholder: "搜发言者、编号或正文…",
            emptyText: "当前没有未总结的可见对话",
            onOpen: function() {
              if (endPickerCtrl) endPickerCtrl.close();
            }
          }
        );
        endPickerCtrl = createFloorPickerControl(
          messages,
          endId,
          function(nextId) {
            endId = nextId;
            updateRangeHint();
          },
          shell,
          {
            entries: getEndCandidates(startId),
            floorDisplayMode,
            fieldAttr: "data-yd-vol-field",
            fieldValue: "endFloor",
            ariaLabel: "结束消息",
            placeholderText: "请选择结束消息",
            searchPlaceholder: "搜发言者、编号或正文…",
            emptyText: "当前没有可选的结束消息",
            onOpen: function() {
              if (startPickerCtrl) startPickerCtrl.close();
            }
          }
        );
        rangeStack.appendChild(createEditorField("开始于", startPickerCtrl.el));
        rangeStack.appendChild(createEditorField("结束于", endPickerCtrl.el));
        card.appendChild(rangeStack);
      }
      card.appendChild(hintEl);
      const initMemPrefs = loadMemoryPrefs();
      const prevRefLabel = hd.createElement("label");
      prevRefLabel.className = "yd-check-item";
      const prevRefChk = hd.createElement("input");
      prevRefChk.type = "checkbox";
      prevRefChk.checked = Boolean(initMemPrefs.summaryContext && initMemPrefs.summaryContext.historyVolumes);
      prevRefChk.setAttribute("data-yd-vol-field", "includePrev");
      prevRefLabel.appendChild(prevRefChk);
      prevRefLabel.appendChild(hd.createTextNode("参考已有总结"));
      card.appendChild(prevRefLabel);
      const genRow = hd.createElement("div");
      genRow.className = "yd-mem-vol-actions";
      const genBtn = hd.createElement("button");
      genBtn.type = "button";
      genBtn.className = "yd-btn-sm";
      genBtn.setAttribute("data-yd-action", "volume-generate");
      genBtn.textContent = isCreate ? "生成总结" : "重新生成总结";
      const previewBtn = hd.createElement("button");
      previewBtn.type = "button";
      previewBtn.className = "yd-btn-secondary";
      previewBtn.setAttribute("data-yd-action", "volume-preview-prompt");
      previewBtn.textContent = "提示词预览";
      const cancelGenBtn = hd.createElement("button");
      cancelGenBtn.type = "button";
      cancelGenBtn.className = "yd-btn-danger";
      cancelGenBtn.setAttribute("data-yd-action", "volume-cancel-gen");
      cancelGenBtn.textContent = "取消生成";
      cancelGenBtn.style.display = "none";
      const genStatus = hd.createElement("span");
      genStatus.className = "yd-field-hint";
      genStatus.setAttribute("data-yd-vol-status", "true");
      genStatus.textContent = "当前 API：" + formatVolumeApiSummary(initMemPrefs.summaryApi);
      genRow.appendChild(genBtn);
      genRow.appendChild(previewBtn);
      genRow.appendChild(cancelGenBtn);
      genRow.appendChild(genStatus);
      card.appendChild(genRow);
      const previewBox = hd.createElement("div");
      previewBox.setAttribute("data-yd-vol-preview-box", "true");
      previewBox.style.display = "none";
      const previewHead = hd.createElement("div");
      previewHead.className = "yd-pref-row-inline";
      previewHead.style.marginBottom = "5px";
      const previewMeta = hd.createElement("span");
      previewMeta.className = "yd-field-hint";
      previewMeta.setAttribute("data-yd-vol-preview-meta", "true");
      const previewBtns = hd.createElement("div");
      previewBtns.className = "yd-mem-vol-actions";
      const previewCopyBtn = hd.createElement("button");
      previewCopyBtn.type = "button";
      previewCopyBtn.className = "yd-mini-link";
      previewCopyBtn.setAttribute("data-yd-action", "volume-preview-copy");
      previewCopyBtn.textContent = "复制";
      const previewCloseBtn = hd.createElement("button");
      previewCloseBtn.type = "button";
      previewCloseBtn.className = "yd-mini-link";
      previewCloseBtn.setAttribute("data-yd-action", "volume-preview-close");
      previewCloseBtn.textContent = "收起";
      previewBtns.appendChild(previewCopyBtn);
      previewBtns.appendChild(previewCloseBtn);
      previewHead.appendChild(previewMeta);
      previewHead.appendChild(previewBtns);
      const previewPre = hd.createElement("pre");
      previewPre.className = "yd-mem-preview-pre";
      previewPre.style.maxHeight = "220px";
      previewPre.style.overflowY = "auto";
      previewPre.setAttribute("data-yd-vol-preview-pre", "true");
      previewBox.appendChild(previewHead);
      previewBox.appendChild(previewPre);
      card.appendChild(previewBox);
      let lastPreviewText = "";
      const kwCtrl = createKeywordsField2(hd, {
        initialKeywords: initVol && Array.isArray(initVol.keywords) ? initVol.keywords : [],
        existingKeywords: Array.isArray(o.existingKeywords) ? o.existingKeywords : [],
        attrName: "data-yd-vol-field",
        attrValue: "keywords"
      });
      card.appendChild(kwCtrl.el);
      const textArea = hd.createElement("textarea");
      textArea.className = "yd-textarea";
      textArea.rows = 8;
      textArea.value = initVol ? String(initVol.text || "") : "";
      textArea.placeholder = "点击上方「生成总结」自动草拟，也可直接编辑或粘贴内容…";
      textArea.setAttribute("data-yd-vol-field", "content");
      card.appendChild(createEditorField("总结内容", textArea));
      const hideLabel = hd.createElement("label");
      hideLabel.className = "yd-check-item";
      const hideChk = hd.createElement("input");
      hideChk.type = "checkbox";
      hideChk.checked = true;
      hideChk.setAttribute("data-yd-vol-field", "hideFloors");
      hideLabel.appendChild(hideChk);
      hideLabel.appendChild(hd.createTextNode("保存后隐藏原楼层（可随时恢复）"));
      if (isCreate) card.appendChild(hideLabel);
      modalBody.appendChild(card);
      function refreshHistoryRefVisibility() {
        const refLimit = !isCreate && initVol ? initVol.messageId : startId >= 0 ? startId : Number.MAX_SAFE_INTEGER;
        const hasHistory = scan.allRecapTexts.some(function(r) {
          if (initVol && r.messageId === initVol.messageId) return false;
          return r.messageId < refLimit;
        });
        prevRefLabel.style.display = hasHistory ? "" : "none";
      }
      updateRangeHint();
      refreshHistoryRefVisibility();
      cancelGenBtn.addEventListener("click", function() {
        if (!generating || typeof cancelActiveGen !== "function") return;
        cancelledByUser = true;
        cancelGenBtn.disabled = true;
        genStatus.textContent = "正在取消生成…";
        try {
          cancelActiveGen();
        } catch (e) {
        }
        genStatus.textContent = "已取消生成";
      });
      async function prepareVolumeRequest(opts2) {
        const pOpts = opts2 && typeof opts2 === "object" ? opts2 : {};
        let srcMsgs = [];
        let refLimit = Number.MAX_SAFE_INTEGER;
        if (hasFixedCovered) {
          const idSet = {};
          initVol.coveredMessageIds.forEach(function(cid) {
            idSet[cid] = true;
          });
          const picked = messages.filter(function(m, idx) {
            const mid = getMsgFloorId(m, idx);
            return Boolean(idSet[mid]);
          });
          const minId = Math.min.apply(null, initVol.coveredMessageIds);
          const maxId = Math.max.apply(null, initVol.coveredMessageIds);
          srcMsgs = extractVolumeSourceMessages(picked, minId, maxId, { includeHidden: true });
          refLimit = initVol.messageId;
        } else {
          const sel = getCurrentSelection();
          if (!sel.valid) {
            throw new Error("请先选择「开始于」与「结束于」消息确定总结范围");
          }
          const idSet = {};
          sel.selectedTargets.forEach(function(c) {
            idSet[c.messageId] = true;
          });
          const picked = messages.filter(function(m, idx) {
            return Boolean(idSet[getMsgFloorId(m, idx)]);
          });
          srcMsgs = extractVolumeSourceMessages(picked, sel.startId, sel.endId);
          refLimit = sel.startId;
        }
        if (!srcMsgs.length) {
          throw new Error("所选范围内没有可用于总结的对话正文");
        }
        const memPrefs = loadMemoryPrefs();
        const effectiveCtxCfg = Object.assign({}, memPrefs.summaryContext, {
          historyVolumes: Boolean(prevRefChk.checked)
        });
        const historyVolumes = prevRefChk.checked ? scan.allRecapTexts.filter(function(r) {
          if (initVol && r.messageId === initVol.messageId) return false;
          return r.messageId < refLimit;
        }) : [];
        const hostContext = await collectVolumeHostContext(srcMsgs, effectiveCtxCfg);
        const buildOpts = {
          historyVolumes,
          contextConfig: effectiveCtxCfg,
          hostContext,
          summaryPrompt: memPrefs.summaryPrompt
        };
        if (!pOpts.forPreview) {
          buildOpts.apiConfig = memPrefs.summaryApi;
        }
        const reqPayload = Object.assign({}, buildVolumeSummaryPrompt(srcMsgs, buildOpts));
        if (!pOpts.forPreview && normalizeVolumeApiConfig(memPrefs.summaryApi).mode === "profile") {
          buildVolumeProfileRequest(memPrefs.summaryApi, reqPayload);
        }
        return {
          reqPayload,
          srcMsgs,
          historyVolumes,
          memPrefs
        };
      }
      previewCloseBtn.addEventListener("click", function() {
        previewBox.style.display = "none";
      });
      previewCopyBtn.addEventListener("click", async function() {
        if (!lastPreviewText || typeof copyTextToClipboard !== "function") return;
        const ok = await copyTextToClipboard(lastPreviewText);
        showToast(ok ? "已复制提示词预览" : "复制失败", !ok);
      });
      previewBtn.addEventListener("click", async function() {
        if (generating || previewBtn.disabled) return;
        previewBtn.disabled = true;
        setErr("");
        try {
          const prepared = await prepareVolumeRequest({ forPreview: true });
          if (modalClosed) return;
          const formatted = formatVolumePromptPreview(prepared.reqPayload);
          lastPreviewText = formatted.text;
          previewMeta.textContent = "实际提示词预览 · " + formatted.messageCount + " 条消息 · " + formatted.charCount + " 字";
          previewPre.textContent = formatted.text;
          previewBox.style.display = "";
        } catch (err) {
          if (!modalClosed) setErr(err && err.message ? err.message : String(err));
        } finally {
          previewBtn.disabled = false;
        }
      });
      genBtn.addEventListener("click", async function() {
        if (generating || saving) return;
        let prepared;
        try {
          prepared = await prepareVolumeRequest({ forPreview: false });
        } catch (cfgErr) {
          setErr(cfgErr && cfgErr.message ? cfgErr.message : String(cfgErr));
          return;
        }
        if (modalClosed) return;
        const reqPayload = prepared.reqPayload;
        const srcMsgs = prepared.srcMsgs;
        const historyVolumes = prepared.historyVolumes;
        const memPrefs = prepared.memPrefs;
        const activeGenId = "yd_vol_" + Date.now() + "_" + Math.floor(Math.random() * 1e5);
        cancelActiveGen = null;
        cancelledByUser = false;
        setErr("");
        generating = true;
        genBtn.disabled = true;
        previewBtn.disabled = true;
        cancelGenBtn.disabled = false;
        cancelGenBtn.style.display = "";
        genStatus.textContent = "正在生成（" + formatVolumeApiSummary(memPrefs.summaryApi) + " · " + historyVolumes.length + " 卷前情 + " + srcMsgs.length + " 层对话）…";
        try {
          const outText = await executeVolumeSummaryGeneration(reqPayload, memPrefs.summaryApi, {
            generationId: activeGenId,
            onRegisterCancel: function(fn) {
              cancelActiveGen = fn;
            }
          });
          if (modalClosed) return;
          if (cancelledByUser) {
            genStatus.textContent = "已取消生成";
            return;
          }
          const curChat = resolveActiveChatId();
          if (expectedChatId !== void 0 && expectedChatId !== null && curChat.known && curChat.chatId !== expectedChatId) {
            setErr("生成期间聊天已切换，结果已丢弃");
            genStatus.textContent = "";
            return;
          }
          if (!outText) {
            setErr("返回内容为空，请重试");
            genStatus.textContent = "";
            return;
          }
          const extracted = extractRecapInnerText(outText);
          const parsedKw = parseKeywordsHeader(extracted);
          if (parsedKw.hasHeader) {
            kwCtrl.setKeywords(parsedKw.keywords);
          }
          textArea.value = parsedKw.body;
          genStatus.textContent = "已生成 " + textArea.value.length + " 字";
          showToast("已生成总结草稿，确认后保存");
        } catch (err) {
          if (modalClosed) return;
          if (cancelledByUser) {
            genStatus.textContent = "已取消生成";
            return;
          }
          setErr("生成失败：" + (err && err.message ? err.message : String(err)));
          genStatus.textContent = "";
        } finally {
          generating = false;
          cancelActiveGen = null;
          genBtn.disabled = false;
          previewBtn.disabled = false;
          cancelGenBtn.style.display = "none";
          cancelGenBtn.disabled = false;
        }
      });
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-btn-secondary";
      cancelBtn.textContent = "取消";
      cancelBtn.addEventListener("click", shell.close);
      const saveBtn = hd.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "yd-btn-primary";
      saveBtn.setAttribute("data-yd-action", "volume-save");
      saveBtn.textContent = isCreate ? "插入总结楼层" : "保存修改";
      saveBtn.addEventListener("click", async function() {
        if (saving || generating) return;
        const bodyVal = String(textArea.value || "").trim();
        if (!bodyVal) {
          setErr("请先生成或填写总结内容");
          return;
        }
        let startFloor = 0;
        let endFloor = 0;
        let targetMessageIds = [];
        let targetFingerprints = [];
        if (isCreate) {
          const sel = getCurrentSelection();
          if (!sel.valid) {
            setErr("请先选择「开始于」与「结束于」消息确定总结范围");
            return;
          }
          startFloor = sel.startId;
          endFloor = sel.endId;
          targetMessageIds = sel.selectedTargets.map(function(c) {
            return c.messageId;
          });
          targetFingerprints = sel.targetFingerprints;
        }
        const nextTitle = String(titleInput.value || "").replace(/[\r\n]+/g, " ").trim() || (initVol ? initVol.title : "第 " + scan.nextVolumeSeq + " 卷");
        saving = true;
        saveBtn.disabled = true;
        try {
          if (typeof o.onSave === "function") {
            const res = await Promise.resolve(o.onSave({
              mode: isCreate ? "create" : "edit",
              existingVolume: initVol,
              title: nextTitle,
              startFloor,
              endFloor,
              targetMessageIds,
              targetFingerprints,
              keywords: kwCtrl.getKeywords(),
              text: bodyVal,
              hideFloors: isCreate ? Boolean(hideChk.checked) : false,
              expectedChatId
            }));
            if (res && res.ok === false) {
              setErr(res.error || "保存总结失败");
              return;
            }
          }
          shell.close();
        } catch (err) {
          setErr(err && err.message ? err.message : String(err));
        } finally {
          saving = false;
          saveBtn.disabled = false;
        }
      });
      rightBtns.appendChild(cancelBtn);
      rightBtns.appendChild(saveBtn);
      shell.foot.appendChild(rightBtns);
      const controller = {
        close: shell.close,
        handleEsc: function() {
          if (startPickerCtrl && startPickerCtrl.handleEsc()) return true;
          if (endPickerCtrl && endPickerCtrl.handleEsc()) return true;
          return false;
        }
      };
      trackModal(controller);
      shell.focusEl(titleInput);
      return controller;
    }
    return openVolumeModal;
  }

  // raw_data_cache/ui/panel/modals/memory/index.js
  function createKeywordsField(hd, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const initList = normalizeKeywordsList(o.initialKeywords);
    const existingList = normalizeKeywordsList(o.existingKeywords).slice(0, 18);
    const wrap = hd.createElement("div");
    wrap.className = "yd-field";
    const lbl = hd.createElement("label");
    lbl.className = "yd-field-label";
    lbl.textContent = "关键词（可选）";
    const input = hd.createElement("input");
    input.type = "text";
    input.className = "yd-input";
    input.value = initList.join("、");
    input.placeholder = "用顿号或逗号分隔，如：陈掌柜、伏笔、约定";
    if (o.attrName && o.attrValue) {
      input.setAttribute(o.attrName, o.attrValue);
    }
    wrap.appendChild(lbl);
    wrap.appendChild(input);
    const suggestBtns = [];
    function syncActive() {
      const curSet = {};
      normalizeKeywordsList(input.value).forEach(function(k) {
        curSet[k] = true;
      });
      suggestBtns.forEach(function(entry) {
        entry.btn.classList.toggle("is-active", Boolean(curSet[entry.kw]));
      });
    }
    if (existingList.length > 0) {
      const sugRow = hd.createElement("div");
      sugRow.className = "yd-mem-kw-suggest";
      sugRow.setAttribute("data-yd-kw-suggest", "true");
      const sugLbl = hd.createElement("span");
      sugLbl.className = "yd-field-hint";
      sugLbl.textContent = "已有：";
      sugRow.appendChild(sugLbl);
      existingList.forEach(function(kw) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-mem-kw-pill";
        btn.textContent = kw;
        btn.addEventListener("click", function() {
          const cur = normalizeKeywordsList(input.value);
          const idx = cur.indexOf(kw);
          if (idx !== -1) cur.splice(idx, 1);
          else cur.push(kw);
          input.value = cur.join("、");
          syncActive();
        });
        suggestBtns.push({ kw, btn });
        sugRow.appendChild(btn);
      });
      input.addEventListener("input", syncActive);
      syncActive();
      wrap.appendChild(sugRow);
    }
    return {
      el: wrap,
      input,
      getKeywords: function() {
        return normalizeKeywordsList(input.value);
      },
      setKeywords: function(kws) {
        input.value = normalizeKeywordsList(kws).join("、");
        syncActive();
      }
    };
  }
  function createMemoryModals(ctx, helpers) {
    const { hd } = ctx;
    const { ICON_SPECS, createStrokeIcon, closeHelpPopover, showToast, createEditorField, createModalShell, copyTextToClipboard } = helpers;
    let activeMemoryModal = null;
    function trackModal(shell) {
      activeMemoryModal = shell;
    }
    function clearModal(shell) {
      if (activeMemoryModal === shell) activeMemoryModal = null;
    }
    function closeMemoryModal() {
      if (activeMemoryModal) activeMemoryModal.close();
    }
    const floorHelpers = createFloorMemoryModalHelpers({
      hd,
      ctx,
      ICON_SPECS,
      createStrokeIcon,
      closeHelpPopover,
      closeMemoryModal,
      showToast,
      createEditorField,
      createModalShell,
      createKeywordsField,
      setActiveModal: function(shell) {
        activeMemoryModal = shell;
      }
    });
    const openNoteItemModal = createNoteItemModalOpener({
      hd,
      ctx,
      closeHelpPopover,
      closeMemoryModal,
      showToast,
      createEditorField,
      createModalShell,
      createKeywordsField,
      trackModal,
      clearModal
    });
    const noteTools = createNoteToolsModalOpeners({
      hd,
      closeHelpPopover,
      closeMemoryModal,
      showToast,
      createModalShell,
      copyTextToClipboard,
      trackModal,
      clearModal
    });
    const openVolumeModal = createVolumeModalOpener({
      hd,
      ctx,
      closeHelpPopover,
      closeMemoryModal,
      showToast,
      createEditorField,
      createModalShell,
      createKeywordsField,
      copyTextToClipboard,
      trackModal,
      clearModal,
      createFloorPickerControl: floorHelpers.createFloorPickerControl
    });
    return {
      getActiveModal: function() {
        return activeMemoryModal;
      },
      closeMemoryModal,
      openMemoryModal: floorHelpers.openMemoryModal,
      openNoteItemModal,
      openNotesPreviewModal: noteTools.openNotesPreviewModal,
      openNotesHistoryModal: noteTools.openNotesHistoryModal,
      openVolumeModal
    };
  }

  // raw_data_cache/ui/panel/modals/regex.js
  function createRegexModals(ctx, helpers) {
    const { hd, isCleaned, syncRegexChange, renderFromPreset } = ctx;
    const { createCheckOption, closeHelpPopover, showToast, createEditorField, createModalShell, openConfirmModal } = helpers;
    let activeRegexModal = null;
    function closeRegexModal() {
      if (activeRegexModal) activeRegexModal.close();
    }
    async function executeDeleteRegex(target) {
      const liveMatch = { matched: false };
      await syncRegexChange({
        updateLive: function(list) {
          return deleteRegexFromTavernList(list, target, liveMatch);
        }
      });
      if (!liveMatch.matched) {
        throw new Error("未在酒馆正则中找到目标正则「" + target.name + "」");
      }
      if (isCleaned()) return;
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
        message: "确认删除正则「" + label + "」？删除后将从当前预设正则移除，需恢复出厂或重新导入预设才能找回。",
        confirmLabel: "确认删除",
        cancelLabel: "取消",
        danger: true,
        onConfirm: function() {
          return executeDeleteRegex(target);
        }
      });
    }
    function openRegexModal(rx) {
      closeHelpPopover();
      closeRegexModal();
      const isNew = !rx;
      const target = rx ? { id: rx.id, name: rx.name } : null;
      const d = rx ? {
        id: rx.id,
        name: rx.name || "",
        enabled: rx.enabled !== false,
        findRegex: rx.findRegex || "",
        replaceString: rx.replaceString || "",
        trimStringsText: (rx.trimStrings || []).join("\n"),
        placement: (rx.placement || []).slice(),
        markdownOnly: Boolean(rx.markdownOnly),
        promptOnly: Boolean(rx.promptOnly),
        runOnEdit: rx.runOnEdit !== false,
        minDepth: typeof rx.minDepth === "number" ? String(rx.minDepth) : "",
        maxDepth: typeof rx.maxDepth === "number" ? String(rx.maxDepth) : ""
      } : {
        id: "",
        name: "",
        enabled: true,
        findRegex: "",
        replaceString: "",
        trimStringsText: "",
        placement: [2],
        markdownOnly: true,
        promptOnly: false,
        runOnEdit: true,
        minDepth: "",
        maxDepth: ""
      };
      const shell = createModalShell({
        title: isNew ? "新建正则规则" : "编辑正则：" + formatRegexLabel(target.name),
        role: "dialog",
        modalKey: "regex-editor",
        onClose: function() {
          if (activeRegexModal === controller) activeRegexModal = null;
        }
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
      const baseCard = hd.createElement("div");
      baseCard.className = "yd-param-card";
      const nameInput = hd.createElement("input");
      nameInput.type = "text";
      nameInput.className = "yd-input";
      nameInput.value = d.name;
      nameInput.placeholder = "例如：[美化] 自定义卡片 或 [历史清洗] 清理规则";
      nameInput.setAttribute("data-yd-rx-field", "name");
      nameInput.addEventListener("input", function() {
        d.name = nameInput.value;
      });
      baseCard.appendChild(createEditorField("规则名称", nameInput));
      baseCard.appendChild(createCheckOption({
        label: "启用规则",
        checked: d.enabled,
        attrs: { "data-yd-rx-field": "enabled" },
        onChange: function(checked) {
          d.enabled = checked;
        }
      }));
      let refreshTestPreview = null;
      [
        {
          label: "正则表达式",
          key: "findRegex",
          rows: 3,
          placeholder: "/<example>([\\s\\S]*?)<\\/example>/gi",
          hint: "格式为 /表达式/修饰符，保存时自动校验语法。"
        },
        {
          label: "替换为",
          key: "replaceString",
          rows: 2,
          placeholder: "留空则直接剔除命中文本",
          hint: "支持 {{match}} 与捕获组 $1；留空即删除命中内容。"
        },
        {
          label: "修剪排除词",
          key: "trimStringsText",
          attrField: "trimStrings",
          rows: 2,
          placeholder: "每行一条需要从匹配中剥离的片段",
          hint: "每行一条，替换前先从命中文本中移除。"
        }
      ].forEach(function(spec) {
        const ta = hd.createElement("textarea");
        ta.className = "yd-textarea";
        ta.rows = spec.rows;
        ta.value = d[spec.key];
        ta.placeholder = spec.placeholder;
        ta.setAttribute("data-yd-rx-field", spec.attrField || spec.key);
        ta.addEventListener("input", function() {
          d[spec.key] = ta.value;
          if (refreshTestPreview) refreshTestPreview();
        });
        baseCard.appendChild(createEditorField(spec.label, ta, spec.hint));
      });
      modalBody.appendChild(baseCard);
      const scopeCard = hd.createElement("div");
      scopeCard.className = "yd-param-card";
      const srcGrid = hd.createElement("div");
      srcGrid.className = "yd-check-grid";
      REGEX_PLACEMENT_OPTIONS.forEach(function(opt) {
        srcGrid.appendChild(createCheckOption({
          label: opt.label,
          checked: d.placement.indexOf(opt.value) !== -1,
          attrs: { "data-yd-rx-placement": opt.value },
          onChange: function(checked) {
            const next = d.placement.filter(function(v) {
              return v !== opt.value;
            });
            if (checked) next.push(opt.value);
            d.placement = next;
          }
        }));
      });
      scopeCard.appendChild(createEditorField("适用来源", srcGrid));
      const modeGrid = hd.createElement("div");
      modeGrid.className = "yd-check-grid";
      [
        { key: "markdownOnly", label: "仅影响显示" },
        { key: "promptOnly", label: "仅影响提示词" }
      ].forEach(function(opt) {
        modeGrid.appendChild(createCheckOption({
          label: opt.label,
          checked: d[opt.key],
          attrs: { "data-yd-rx-field": opt.key },
          onChange: function(checked) {
            d[opt.key] = checked;
          }
        }));
      });
      scopeCard.appendChild(createEditorField(
        "替换方式",
        modeGrid,
        "都不选会直接改写聊天记录；勾选后只影响显示或提示词。"
      ));
      modalBody.appendChild(scopeCard);
      const triggerCard = hd.createElement("div");
      triggerCard.className = "yd-param-card";
      triggerCard.appendChild(createCheckOption({
        label: "编辑消息时运行",
        checked: d.runOnEdit,
        attrs: { "data-yd-rx-field": "runOnEdit" },
        onChange: function(checked) {
          d.runOnEdit = checked;
        }
      }));
      const depthGrid = hd.createElement("div");
      depthGrid.className = "yd-param-grid2";
      [
        { label: "起始深度", key: "minDepth", min: "-1", placeholder: "不限（-1 含续写）" },
        { label: "截止深度", key: "maxDepth", min: "0", placeholder: "不限" }
      ].forEach(function(spec) {
        const cell = hd.createElement("div");
        cell.className = "yd-field";
        const lbl = hd.createElement("span");
        lbl.className = "yd-param-label";
        lbl.textContent = spec.label;
        const inp = hd.createElement("input");
        inp.type = "number";
        inp.min = spec.min;
        inp.step = "1";
        inp.className = "yd-input";
        inp.placeholder = spec.placeholder;
        inp.value = d[spec.key];
        inp.setAttribute("data-yd-rx-field", spec.key);
        inp.setAttribute("aria-label", spec.label);
        inp.addEventListener("input", function() {
          d[spec.key] = inp.value;
        });
        cell.appendChild(lbl);
        cell.appendChild(inp);
        depthGrid.appendChild(cell);
      });
      triggerCard.appendChild(depthGrid);
      const depthHint = hd.createElement("div");
      depthHint.className = "yd-field-hint";
      depthHint.textContent = "0 为最新消息，数值越大越早；起始填 -1 可匹配续写中的回复。";
      triggerCard.appendChild(depthHint);
      modalBody.appendChild(triggerCard);
      const formatApi = resolveFormatRegexStringApi();
      const testBox = hd.createElement("details");
      testBox.className = "yd-rx-test-box";
      testBox.setAttribute("data-yd-rx-test", "true");
      const testSummary = hd.createElement("summary");
      testSummary.className = "yd-rx-test-summary";
      testSummary.textContent = "实时测试预览";
      testBox.appendChild(testSummary);
      const testBody = hd.createElement("div");
      testBody.className = "yd-rx-test-body";
      let modeSelect = null;
      let savedSubRow = null;
      let destSelect = null;
      let depthTestInput = null;
      if (formatApi) {
        const ctrlWrap = hd.createElement("div");
        ctrlWrap.className = "yd-rx-test-controls";
        modeSelect = hd.createElement("select");
        modeSelect.className = "yd-select";
        modeSelect.setAttribute("data-yd-rx-test-mode", "true");
        modeSelect.setAttribute("aria-label", "测试模式");
        [
          { value: "draft", label: "测试当前草稿（单条规则）" },
          { value: "saved", label: "测试酒馆已保存规则（全部）" }
        ].forEach(function(opt) {
          const o = hd.createElement("option");
          o.value = opt.value;
          o.textContent = opt.label;
          modeSelect.appendChild(o);
        });
        modeSelect.value = "draft";
        ctrlWrap.appendChild(modeSelect);
        savedSubRow = hd.createElement("div");
        savedSubRow.className = "yd-rx-test-sub";
        savedSubRow.style.display = "none";
        destSelect = hd.createElement("select");
        destSelect.className = "yd-select";
        destSelect.setAttribute("data-yd-rx-test-dest", "true");
        destSelect.setAttribute("aria-label", "目标场景");
        [
          { value: "display", label: "显示模式" },
          { value: "prompt", label: "提示词模式" }
        ].forEach(function(opt) {
          const o = hd.createElement("option");
          o.value = opt.value;
          o.textContent = opt.label;
          destSelect.appendChild(o);
        });
        destSelect.value = "display";
        const depthLbl = hd.createElement("span");
        depthLbl.className = "yd-field-hint";
        depthLbl.textContent = "深度";
        depthTestInput = hd.createElement("input");
        depthTestInput.type = "number";
        depthTestInput.min = "0";
        depthTestInput.step = "1";
        depthTestInput.value = "0";
        depthTestInput.className = "yd-num-input";
        depthTestInput.setAttribute("data-yd-rx-test-depth", "true");
        depthTestInput.setAttribute("aria-label", "测试深度");
        savedSubRow.appendChild(destSelect);
        savedSubRow.appendChild(depthLbl);
        savedSubRow.appendChild(depthTestInput);
        ctrlWrap.appendChild(savedSubRow);
        testBody.appendChild(ctrlWrap);
      }
      const testInput = hd.createElement("textarea");
      testInput.className = "yd-textarea";
      testInput.rows = 3;
      testInput.placeholder = "输入测试文本查看匹配与替换结果…";
      testInput.setAttribute("data-yd-rx-test-input", "true");
      testBody.appendChild(testInput);
      const testMeta = hd.createElement("div");
      testMeta.className = "yd-field-hint";
      testMeta.setAttribute("data-yd-rx-test-meta", "true");
      testMeta.textContent = "输入样例后实时显示结果";
      testBody.appendChild(testMeta);
      const testOutput = hd.createElement("pre");
      testOutput.className = "yd-rx-test-output";
      testOutput.setAttribute("data-yd-rx-test-output", "true");
      testBody.appendChild(testOutput);
      testBox.appendChild(testBody);
      modalBody.appendChild(testBox);
      function pickPlacementSourceKey() {
        const p = Array.isArray(d.placement) ? d.placement : [];
        if (p.indexOf(2) !== -1) return "ai_output";
        if (p.indexOf(1) !== -1) return "user_input";
        if (p.indexOf(3) !== -1) return "slash_command";
        if (p.indexOf(5) !== -1) return "world_info";
        if (p.indexOf(6) !== -1) return "reasoning";
        return "ai_output";
      }
      refreshTestPreview = function() {
        if (!testBox.open) return;
        const mode = modeSelect ? modeSelect.value : "draft";
        if (savedSubRow) {
          savedSubRow.style.display = mode === "saved" ? "" : "none";
        }
        const sampleVal = String(testInput.value || "");
        testOutput.classList.remove("is-error");
        if (mode === "saved" && formatApi) {
          const destVal = destSelect ? destSelect.value : "display";
          const rawDepth = depthTestInput ? Number(depthTestInput.value) : 0;
          const depthVal = isFinite(rawDepth) && rawDepth >= 0 ? Math.floor(rawDepth) : 0;
          const srcKey = pickPlacementSourceKey();
          try {
            const out = formatApi(sampleVal, srcKey, destVal, { depth: depthVal });
            const srcLabels = { ai_output: "AI输出", user_input: "用户输入", slash_command: "斜杠命令", world_info: "世界书", reasoning: "思考内容" };
            const srcLabel = srcLabels[srcKey] || srcKey;
            testMeta.textContent = "已保存规则预览（不含上方草稿）· " + srcLabel + " · " + (destVal === "display" ? "显示" : "提示词") + " · D" + depthVal;
            testOutput.textContent = typeof out === "string" ? out : String(out === null || out === void 0 ? "" : out);
          } catch (err) {
            testMeta.textContent = "调用酒馆正则失败";
            testOutput.classList.add("is-error");
            testOutput.textContent = err && err.message ? err.message : String(err);
          }
          return;
        }
        const sim = simulateRegexDraft(d, sampleVal);
        if (!sim.ok) {
          testMeta.textContent = sim.error || "正则语法无效";
          testOutput.classList.add("is-error");
          testOutput.textContent = "";
          return;
        }
        testMeta.textContent = "草稿单条预览 · 命中 " + sim.matchCount + " 处" + (sim.truncated ? "（已达上限 1000）" : "");
        testOutput.textContent = sim.output;
      };
      testBox.addEventListener("toggle", refreshTestPreview);
      testInput.addEventListener("input", refreshTestPreview);
      if (modeSelect) modeSelect.addEventListener("change", refreshTestPreview);
      if (destSelect) destSelect.addEventListener("change", refreshTestPreview);
      if (depthTestInput) depthTestInput.addEventListener("input", refreshTestPreview);
      if (!isNew) {
        const delRxBtn = hd.createElement("button");
        delRxBtn.type = "button";
        delRxBtn.className = "yd-btn-danger";
        delRxBtn.setAttribute("data-yd-action", "delete-regex");
        delRxBtn.textContent = "删除";
        delRxBtn.addEventListener("click", function() {
          openRegexDeleteConfirm(target);
        });
        shell.foot.appendChild(delRxBtn);
      }
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelRxBtn = hd.createElement("button");
      cancelRxBtn.type = "button";
      cancelRxBtn.className = "yd-btn-secondary";
      cancelRxBtn.setAttribute("data-yd-action", "cancel-regex");
      cancelRxBtn.textContent = "取消";
      cancelRxBtn.addEventListener("click", shell.close);
      const saveRxBtn = hd.createElement("button");
      saveRxBtn.type = "button";
      saveRxBtn.className = "yd-btn-primary";
      saveRxBtn.setAttribute("data-yd-action", "save-regex");
      saveRxBtn.textContent = "保存";
      saveRxBtn.addEventListener("click", async function() {
        if (saveRxBtn.disabled) return;
        const validated = validateAndBuildRegexPayload(d, target);
        if (!validated.ok) {
          setModalError(validated.error);
          return;
        }
        saveRxBtn.disabled = true;
        try {
          await syncRegexChange({
            updateLive: function(list) {
              return upsertRegexInTavernList(list, validated.data, target);
            }
          });
          shell.close();
          if (isCleaned()) return;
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
        matchesTarget: function(t) {
          return Boolean(target && t && (target.id && t.id === target.id || target.name === t.name));
        }
      };
      activeRegexModal = controller;
      shell.focusEl(nameInput);
      return controller;
    }
    return {
      getActiveModal: function() {
        return activeRegexModal;
      },
      closeRegexModal,
      openRegexDeleteConfirm,
      openRegexModal
    };
  }

  // raw_data_cache/ui/panel/ui/shared.js
  function createUiShared(ctx) {
    const { hw, hd, rootEl, drawer, head, body, toast, toastMsgEl, toastActionBtn, helpPopover } = ctx;
    const { isCleaned, renderFromPreset } = ctx;
    let toastTimer = null;
    let activeToastAction = null;
    let isTaskToastActive = false;
    let isMemoryUndoToastActive = false;
    let activeHelpTopic = null;
    let activeParamProfileModal = null;
    let activeReleaseNoticeModal = null;
    let activeConfirmModal = null;
    function createSvgIcon(viewBox, specs, attrs) {
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = hd.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", viewBox);
      svg.setAttribute("aria-hidden", "true");
      if (attrs) {
        Object.keys(attrs).forEach(function(k) {
          svg.setAttribute(k, String(attrs[k]));
        });
      }
      specs.forEach(function(spec) {
        const node = hd.createElementNS(svgNS, spec.tag || "path");
        Object.keys(spec).forEach(function(k) {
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
        Object.keys(opts.attrs).forEach(function(k) {
          chk.setAttribute(k, String(opts.attrs[k]));
        });
      }
      chk.addEventListener("change", function() {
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
        { d: "m15 5 4 4" }
      ],
      trash: [
        { d: "M3 6h18" },
        { d: "M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" },
        { d: "M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6" },
        { tag: "line", x1: 10, y1: 11, x2: 10, y2: 17 },
        { tag: "line", x1: 14, y1: 11, x2: 14, y2: 17 }
      ],
      close: [
        { d: "M18 6 6 18" },
        { d: "m6 6 12 12" }
      ],
      chevronDown: [
        { d: "m6 9 6 6 6-6" }
      ],
      lock: [
        { tag: "rect", x: 4, y: 11, width: 16, height: 10, rx: 2 },
        { d: "M8 11V7a4 4 0 0 1 8 0v4" }
      ],
      unlock: [
        { tag: "rect", x: 4, y: 11, width: 16, height: 10, rx: 2 },
        { d: "M8 11V7a4 4 0 0 1 7.6-1.7" }
      ],
      layers: [
        { d: "m12 2 9 4.5-9 4.5-9-4.5L12 2Z" },
        { d: "m3 12 9 4.5 9-4.5" },
        { d: "m3 17.5 9 4.5 9-4.5" }
      ],
      externalLink: [
        { d: "M15 3h6v6" },
        { d: "M10 14 21 3" },
        { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }
      ],
      copy: [
        { tag: "rect", width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 },
        { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }
      ],
      check: [
        { d: "M20 6 9 17l-5-5" }
      ],
      save: [
        { d: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" },
        { d: "M17 21v-8H7v8" },
        { d: "M7 3v5h8" }
      ],
      plus: [
        { tag: "line", x1: 12, y1: 5, x2: 12, y2: 19 },
        { tag: "line", x1: 5, y1: 12, x2: 19, y2: 12 }
      ],
      rotateCcw: [
        { d: "M3 12a9 9 0 1 0 3-6.7L3 8" },
        { d: "M3 3v5h5" }
      ],
      download: [
        { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" },
        { d: "M7 10l5 5 5-5" },
        { tag: "line", x1: 12, y1: 15, x2: 12, y2: 3 }
      ]
    };
    function createStrokeIcon(specs) {
      return createSvgIcon("0 0 24 24", specs, {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 2,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      });
    }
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
    function syncHelpButtons() {
      const btns = drawer.querySelectorAll(".yd-help-btn[data-yd-help-toggle]");
      btns.forEach(function(b) {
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
      const ctx2 = typeof contextGetter === "function" ? contextGetter() : contextGetter || {};
      const model = buildHelpPopoverModel(topicKey, Object.assign({ title: fallbackTitle || "" }, ctx2));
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
      popClose.addEventListener("click", function(ev) {
        ev.stopPropagation();
        closeHelpPopover();
      });
      popHead.appendChild(popTitle);
      popHead.appendChild(popClose);
      helpPopover.appendChild(popHead);
      const overviewEl = hd.createElement("div");
      overviewEl.className = "yd-help-overview";
      model.overview.forEach(function(item) {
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
        model.entries.forEach(function(ent) {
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
      const maxPopW = Math.min(420, Math.max(180, (dRect.width || 420) - 20));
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
    function hideToast() {
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      activeToastAction = null;
      isTaskToastActive = false;
      isMemoryUndoToastActive = false;
      toast.classList.remove("show", "is-error", "is-warn", "has-action");
      toastActionBtn.style.display = "none";
    }
    toastActionBtn.addEventListener("click", function() {
      const fn = activeToastAction;
      hideToast();
      if (typeof fn === "function") fn();
    });
    function showToast(msgOrOpts, isError) {
      if (isCleaned()) return;
      const opts = msgOrOpts && typeof msgOrOpts === "object" ? msgOrOpts : { msg: msgOrOpts, tone: isError ? "error" : "info" };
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
      isTaskToastActive = Boolean(opts.isTaskToast);
      isMemoryUndoToastActive = Boolean(opts.isMemoryUndoToast);
      toast.classList.add("show");
      if (toastTimer) clearTimeout(toastTimer);
      const duration = typeof opts.durationMs === "number" ? opts.durationMs : tone === "error" ? 3400 : 2200;
      toastTimer = setTimeout(hideToast, duration);
    }
    function resetToastOnCleanup() {
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      activeToastAction = null;
      isTaskToastActive = false;
      isMemoryUndoToastActive = false;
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
        helpBtn.addEventListener("click", function(ev) {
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
          extraRightNodes.forEach(function(node) {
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
      const head2 = hd.createElement("div");
      head2.className = "yd-modal-head";
      const titleEl = hd.createElement("div");
      titleEl.className = "yd-modal-title";
      titleEl.textContent = opts.title || "";
      const closeX = hd.createElement("button");
      closeX.type = "button";
      closeX.className = "yd-icon-btn is-icon-only";
      closeX.appendChild(createStrokeIcon(ICON_SPECS.close));
      closeX.title = "关闭";
      closeX.setAttribute("aria-label", "关闭弹窗");
      head2.appendChild(titleEl);
      head2.appendChild(closeX);
      const modalBody = hd.createElement("div");
      modalBody.className = "yd-modal-body";
      const foot = hd.createElement("div");
      foot.className = "yd-modal-foot";
      modal.appendChild(head2);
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
          try {
            prevFocus.focus({ preventScroll: true });
          } catch (e) {
            try {
              prevFocus.focus();
            } catch (_) {
            }
          }
        }
      }
      closeX.addEventListener("click", close);
      backdrop.addEventListener("click", function(ev) {
        if (ev.target === backdrop) close();
      });
      rootEl.appendChild(backdrop);
      return {
        backdrop,
        modal,
        body: modalBody,
        foot,
        close,
        focusEl: function(el) {
          setTimeout(function() {
            if (!closed && el && typeof el.focus === "function") {
              try {
                el.focus({ preventScroll: true });
              } catch (e) {
                try {
                  el.focus();
                } catch (_) {
                }
              }
            }
          }, 0);
        }
      };
    }
    function closeConfirmModal() {
      if (activeConfirmModal) activeConfirmModal.close();
    }
    function closeMemoryConfirmModal() {
      if (activeConfirmModal && activeConfirmModal.isMemoryConfirm) activeConfirmModal.close();
    }
    function closeParamProfileModal() {
      if (activeParamProfileModal) activeParamProfileModal.close();
    }
    function closeReleaseNoticeModal(silentDismiss) {
      if (activeReleaseNoticeModal) activeReleaseNoticeModal.close(silentDismiss);
    }
    function openReleaseNoticeModal(opts) {
      closeHelpPopover();
      closeReleaseNoticeModal(true);
      const options = opts || {};
      const notice = typeof RELEASE_NOTICE === "object" && RELEASE_NOTICE ? RELEASE_NOTICE : {
        version: PRESET_VERSION,
        title: "更新说明 · v" + PRESET_VERSION,
        highlights: []
      };
      let dismissed = false;
      function fireDismissOnce() {
        if (dismissed || !options.markSeenOnClose) return;
        dismissed = true;
        if (typeof options.onDismiss === "function") options.onDismiss();
      }
      const shell = createModalShell({
        title: notice.title || "更新说明 · v" + PRESET_VERSION,
        role: "dialog",
        modalKey: "release-notice",
        isConfirm: true,
        onClose: function() {
          if (activeReleaseNoticeModal === controller) activeReleaseNoticeModal = null;
          if (!controller.silentDismiss) fireDismissOnce();
        }
      });
      const listEl = hd.createElement("ul");
      listEl.className = "yd-notice-list";
      (Array.isArray(notice.highlights) ? notice.highlights : []).forEach(function(txt) {
        const li = hd.createElement("li");
        li.textContent = String(txt || "");
        listEl.appendChild(li);
      });
      shell.body.appendChild(listEl);
      const importBox = hd.createElement("div");
      importBox.className = "yd-notice-import-box";
      importBox.setAttribute("data-yd-notice-import-box", "true");
      const importText = hd.createElement("span");
      importText.className = "yd-notice-import-text";
      const importBtn = hd.createElement("button");
      importBtn.type = "button";
      importBtn.className = "yd-btn-sm";
      importBtn.setAttribute("data-yd-action", "import-default-profiles");
      importBtn.textContent = "导入缺失默认方案";
      importBox.appendChild(importText);
      importBox.appendChild(importBtn);
      shell.body.appendChild(importBox);
      function syncMissingState() {
        const counts = typeof options.getMissingCounts === "function" ? options.getMissingCounts() : { ok: false, features: 0, params: 0, error: "" };
        if (!counts || !counts.ok) {
          importBox.style.display = "";
          importText.textContent = counts && counts.error ? counts.error : "未检测到酒馆助手，暂无法导入默认方案。";
          importBtn.style.display = "none";
          return;
        }
        const totalMissing = (counts.features || 0) + (counts.params || 0);
        if (totalMissing === 0) {
          importBox.style.display = "none";
          importBtn.style.display = "none";
          return;
        }
        importBox.style.display = "";
        importText.textContent = "检测到未导入的默认方案，导入不会覆盖已有方案。";
        importBtn.textContent = "导入默认方案";
        importBtn.style.display = "";
      }
      syncMissingState();
      importBtn.addEventListener("click", async function() {
        if (importBtn.disabled || typeof options.onImportDefaults !== "function") return;
        importBtn.disabled = true;
        try {
          await options.onImportDefaults();
          if (!isCleaned()) syncMissingState();
        } catch (err) {
          showToast("导入默认方案失败：" + (err && err.message ? err.message : String(err)), true);
        } finally {
          importBtn.disabled = false;
        }
      });
      const changelogLink = hd.createElement("a");
      changelogLink.className = "yd-notice-changelog-link";
      changelogLink.href = GITHUB_CHANGELOG_URL;
      changelogLink.target = "_blank";
      changelogLink.rel = "noopener noreferrer";
      changelogLink.setAttribute("data-yd-action", "open-changelog");
      changelogLink.textContent = "详细更新日志";
      changelogLink.appendChild(createStrokeIcon(ICON_SPECS.externalLink));
      shell.foot.appendChild(changelogLink);
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const okBtn = hd.createElement("button");
      okBtn.type = "button";
      okBtn.className = "yd-btn-primary";
      okBtn.setAttribute("data-yd-action", "release-notice-ok");
      okBtn.textContent = "知道了";
      okBtn.addEventListener("click", function() {
        shell.close();
      });
      rightBtns.appendChild(okBtn);
      shell.foot.appendChild(rightBtns);
      const controller = {
        silentDismiss: false,
        close: function(silent) {
          if (silent) controller.silentDismiss = true;
          shell.close();
        }
      };
      activeReleaseNoticeModal = controller;
      shell.focusEl(okBtn);
      return controller;
    }
    function openProfileNameModal(opts) {
      closeHelpPopover();
      closeParamProfileModal();
      const options = opts || {};
      const domain = options.domain === "feature" ? "feature" : "param";
      const noun = domain === "feature" ? "功能方案" : "参数方案";
      const isRename = options.mode === "rename" && options.profile;
      const targetProf = options.profile || null;
      const curSettings = options.settings || DEFAULT_PARAM_SETTINGS;
      const curSnapshot = options.snapshot || {};
      const curPrompts = options.prompts || [];
      const shell = createModalShell({
        title: isRename ? "重命名" + noun + "：" + targetProf.label : "新增自定义" + noun,
        role: "dialog",
        modalKey: "param-profile",
        isConfirm: true,
        onClose: function() {
          if (activeParamProfileModal === controller) activeParamProfileModal = null;
        }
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
      nameInput.placeholder = domain === "feature" ? "例如：古风长文" : "例如：Gemini 常用参数";
      nameInput.setAttribute("data-yd-profile-name-input", "true");
      const createHint = domain === "feature" ? "将保存当前配置：" + formatFeatureProfileSummary({ snapshot: curSnapshot }, curPrompts) : "将保存当前配置：" + formatParamProfileSummary({ settings: curSettings });
      card.appendChild(createEditorField(
        "方案名称",
        nameInput,
        isRename ? "只修改名称，不改动方案内容。" : createHint
      ));
      shell.body.appendChild(card);
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-btn-secondary";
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
          const profileStore = ctx.profileStore;
          if (!profileStore || typeof profileStore.mutateDomain !== "function") {
            throw new Error("方案存储接口未就绪");
          }
          const ops = domain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
          const rawData = domain === "feature" ? curSnapshot : curSettings;
          const out = await profileStore.mutateDomain(domain, function(profiles) {
            const res = isRename ? ops.update(profiles, targetProf.id, { label: nameInput.value }) : ops.create(profiles, nameInput.value, rawData);
            if (!res.ok) {
              throw new Error(res.error || "保存失败");
            }
            return {
              profile: res.profile,
              profiles: res.profiles
            };
          });
          shell.close();
          if (isCleaned()) return;
          if (typeof options.onSaved === "function" && out && out.profile) {
            options.onSaved(out.profile);
          }
          await renderFromPreset({ preserveScroll: true, reposition: false });
          const savedLabel = out && out.profile ? out.profile.label : nameInput.value.trim();
          showToast(isRename ? "已重命名为「" + savedLabel + "」" : "已保存" + noun + "「" + savedLabel + "」");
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
      nameInput.addEventListener("keydown", function(ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submit();
        }
      });
      rightBtns.appendChild(cancelBtn);
      rightBtns.appendChild(okBtn);
      shell.foot.appendChild(rightBtns);
      const controller = { close: shell.close, isMemoryConfirm: Boolean(opts && opts.isMemoryConfirm) };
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
        onClose: function() {
          if (activeConfirmModal === controller) activeConfirmModal = null;
        }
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
      cancelBtn.className = "yd-btn-secondary";
      cancelBtn.setAttribute("data-yd-action", "confirm-cancel");
      cancelBtn.textContent = opts.cancelLabel || "取消";
      cancelBtn.addEventListener("click", shell.close);
      const okBtn = hd.createElement("button");
      okBtn.type = "button";
      okBtn.className = opts.danger ? "yd-btn-danger" : "yd-btn-primary";
      okBtn.setAttribute("data-yd-action", "confirm-ok");
      okBtn.textContent = opts.confirmLabel || "确认";
      okBtn.addEventListener("click", async function() {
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
      if (opts.secondaryLabel && typeof opts.onSecondary === "function") {
        const secBtn = hd.createElement("button");
        secBtn.type = "button";
        secBtn.className = "yd-btn-sm";
        secBtn.setAttribute("data-yd-action", "confirm-secondary");
        secBtn.textContent = opts.secondaryLabel;
        secBtn.addEventListener("click", async function() {
          if (secBtn.disabled) return;
          secBtn.disabled = true;
          okBtn.disabled = true;
          cancelBtn.disabled = true;
          try {
            await opts.onSecondary();
            shell.close();
          } catch (err) {
            const msg = err && err.message ? err.message : String(err);
            errBanner.textContent = msg;
            errBanner.style.display = "block";
            showToast(msg, true);
            secBtn.disabled = false;
            okBtn.disabled = false;
            cancelBtn.disabled = false;
          }
        });
        rightBtns.appendChild(secBtn);
      }
      rightBtns.appendChild(okBtn);
      shell.foot.appendChild(rightBtns);
      const controller = { close: shell.close, isMemoryConfirm: Boolean(opts && opts.isMemoryConfirm) };
      activeConfirmModal = controller;
      shell.focusEl(cancelBtn);
      return controller;
    }
    const sharedModalHelpers = {
      ICON_SPECS,
      createStrokeIcon,
      createCheckOption,
      closeHelpPopover,
      showToast,
      createEditorField,
      createModalShell,
      openConfirmModal,
      copyTextToClipboard
    };
    const regexModals = createRegexModals(ctx, sharedModalHelpers);
    const memoryModals = createMemoryModals(ctx, sharedModalHelpers);
    const closeRegexModal = regexModals.closeRegexModal;
    const openRegexDeleteConfirm = regexModals.openRegexDeleteConfirm;
    const openRegexModal = regexModals.openRegexModal;
    const closeMemoryModal = memoryModals.closeMemoryModal;
    const openMemoryModal = memoryModals.openMemoryModal;
    const openNoteItemModal = memoryModals.openNoteItemModal;
    const openNotesPreviewModal = memoryModals.openNotesPreviewModal;
    const openNotesHistoryModal = memoryModals.openNotesHistoryModal;
    const openVolumeModal = memoryModals.openVolumeModal;
    function closeAllModals(opts) {
      const silentNotice = Boolean(opts && opts.silentNotice);
      closeConfirmModal();
      closeMemoryModal();
      closeParamProfileModal();
      closeReleaseNoticeModal(silentNotice);
      closeRegexModal();
      if (typeof ctx.closeSchemeDrawer === "function") {
        ctx.closeSchemeDrawer();
      }
    }
    function closeTopModalOnEsc() {
      if (activeConfirmModal) {
        closeConfirmModal();
        return true;
      }
      const activeMemoryModal = memoryModals.getActiveModal();
      if (activeMemoryModal) {
        if (typeof activeMemoryModal.handleEsc === "function" && activeMemoryModal.handleEsc()) {
          return true;
        }
        closeMemoryModal();
        return true;
      }
      if (activeReleaseNoticeModal) {
        closeReleaseNoticeModal(false);
        return true;
      }
      if (activeParamProfileModal) {
        closeParamProfileModal();
        return true;
      }
      if (regexModals.getActiveModal()) {
        closeRegexModal();
        return true;
      }
      if (activeHelpTopic) {
        closeHelpPopover();
        return true;
      }
      if (typeof ctx.closeSchemeDrawerOnEsc === "function" && ctx.closeSchemeDrawerOnEsc()) {
        return true;
      }
      return false;
    }
    async function copyTextToClipboard(text) {
      const value = String(text || "");
      if (!value) return false;
      const hostCopy = resolveBuiltinCopyText();
      if (typeof hostCopy === "function") {
        try {
          const res = await Promise.resolve(hostCopy(value));
          if (res !== false) return true;
        } catch (e) {
        }
      }
      const nav = hw && hw.navigator || (typeof navigator !== "undefined" ? navigator : null);
      if (nav && nav.clipboard && typeof nav.clipboard.writeText === "function") {
        try {
          await nav.clipboard.writeText(value);
          return true;
        } catch (e) {
        }
      }
      try {
        const ta = hd.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.opacity = "0";
        (hd.body || hd.documentElement).appendChild(ta);
        if (typeof ta.select === "function") ta.select();
        const ok = typeof hd.execCommand === "function" && hd.execCommand("copy");
        ta.remove();
        if (ok) return true;
      } catch (e) {
      }
      return false;
    }
    return {
      ICON_SPECS,
      createSvgIcon,
      createStrokeIcon,
      createCheckOption,
      syncChildSequence,
      copyTextToClipboard,
      hideToast,
      showToast,
      isTaskToastActive: function() {
        return isTaskToastActive;
      },
      isMemoryUndoToastActive: function() {
        return isMemoryUndoToastActive;
      },
      resetToastOnCleanup,
      hasActiveHelpTopic: function() {
        return Boolean(activeHelpTopic);
      },
      syncHelpButtons,
      closeHelpPopover,
      openHelpPopover,
      buildHelpHead,
      renderSection,
      createEditorField,
      createModalShell,
      closeConfirmModal,
      closeMemoryConfirmModal,
      closeRegexModal,
      closeMemoryModal,
      closeParamProfileModal,
      closeReleaseNoticeModal,
      closeAllModals,
      closeTopModalOnEsc,
      openProfileNameModal,
      openReleaseNoticeModal,
      openConfirmModal,
      openRegexDeleteConfirm,
      openRegexModal,
      openMemoryModal,
      openNoteItemModal,
      openNotesPreviewModal,
      openNotesHistoryModal,
      openVolumeModal
    };
  }

  // raw_data_cache/ui/panel/app/main.js
  var CARD_FOLD_ROOT_KEYS = ["think", "notes", "summary", "recap", "options"];
  function mountPanel() {
    const hw = getHostWin();
    const hd = getHostDoc();
    if (!hd || !hd.body) return null;
    if (hw && typeof hw.__ydPanelCleanup === "function") {
      try {
        hw.__ydPanelCleanup();
      } catch (e) {
      }
    }
    const existing = hd.getElementById(ROOT_EL_ID);
    if (existing) existing.remove();
    ensureStyles(hd);
    ensureCardStyles(hd);
    syncCardFoldRootAttrs(hd, loadCardFoldPrefs());
    const state = loadPanelState();
    const rootEl = hd.createElement("div");
    rootEl.id = ROOT_EL_ID;
    if (state.open) rootEl.classList.add("is-open");
    const pill = hd.createElement("button");
    pill.type = "button";
    pill.className = "yd-pill";
    pill.title = "ST-PresetAssistant（点击展开，按住拖动）";
    pill.setAttribute("aria-label", "打开 ST-PresetAssistant 面板");
    const updateDot = hd.createElement("span");
    updateDot.className = "yd-pill-update-dot";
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
    const SAVE_PRESET_TITLE = "保存当前设置到酒馆预设";
    const SAVE_PRESET_DIRTY_TITLE = "有未保存改动，点击保存到酒馆预设";
    const saveBtn = hd.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "yd-icon-btn";
    saveBtn.textContent = "保存预设";
    saveBtn.title = SAVE_PRESET_TITLE;
    const closeBtn = hd.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "yd-icon-btn is-icon-only";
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
    PANEL_TABS.forEach(function(tab) {
      const tbtn = hd.createElement("button");
      tbtn.type = "button";
      tbtn.className = "yd-tab" + (state.activeTab === tab.key ? " is-active" : "");
      tbtn.setAttribute("role", "tab");
      tbtn.setAttribute("data-yd-tab", tab.key);
      tbtn.setAttribute("aria-selected", String(state.activeTab === tab.key));
      tbtn.textContent = tab.label;
      tbtn.addEventListener("click", function() {
        if (state.activeTab === tab.key) return;
        if (tab.key !== "preset" && tab.key !== "params" && schemeDrawer) {
          schemeDrawer.close({ restoreFocus: false });
        }
        state.activeTab = tab.key;
        savePanelState(state);
        renderFromPreset({ preserveScroll: false, reposition: false });
      });
      tabButtons[tab.key] = tbtn;
      tabsBar.appendChild(tbtn);
    });
    const contentStage = hd.createElement("div");
    contentStage.className = "yd-content-stage";
    const body = hd.createElement("div");
    body.className = "yd-body";
    contentStage.appendChild(body);
    let fabClickHandler = null;
    const fabBtn = hd.createElement("button");
    fabBtn.type = "button";
    fabBtn.className = "yd-fab";
    fabBtn.style.display = "none";
    fabBtn.addEventListener("click", function() {
      if (typeof fabClickHandler === "function") fabClickHandler();
    });
    contentStage.appendChild(fabBtn);
    function setFloatingAddButton(cfg) {
      if (!cfg || typeof cfg !== "object") {
        fabClickHandler = null;
        fabBtn.style.display = "none";
        fabBtn.removeAttribute("data-yd-action");
        fabBtn.removeAttribute("aria-label");
        fabBtn.removeAttribute("aria-disabled");
        fabBtn.classList.remove("is-disabled");
        fabBtn.title = "";
        contentStage.classList.remove("has-fab");
        return;
      }
      fabClickHandler = typeof cfg.onClick === "function" ? cfg.onClick : null;
      if (cfg.action) fabBtn.setAttribute("data-yd-action", cfg.action);
      else fabBtn.removeAttribute("data-yd-action");
      const lbl = String(cfg.label || "新增");
      fabBtn.setAttribute("aria-label", lbl);
      fabBtn.title = lbl;
      const isDisabled = Boolean(cfg.disabled);
      fabBtn.disabled = false;
      fabBtn.classList.toggle("is-disabled", isDisabled);
      fabBtn.setAttribute("aria-disabled", String(isDisabled));
      fabBtn.style.display = "";
      contentStage.classList.add("has-fab");
    }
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
    drawer.appendChild(contentStage);
    drawer.appendChild(helpPopover);
    rootEl.appendChild(pill);
    rootEl.appendChild(drawer);
    rootEl.appendChild(toast);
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
      const vw = vv && vv.width || hw.innerWidth || 1280;
      const vh = vv && vv.height || hw.innerHeight || 720;
      return { vw, vh };
    }
    function applyPanelSizeVars() {
      const norm = normalizePanelSize(state.width, state.height);
      state.width = norm.width;
      state.height = norm.height;
      rootEl.style.setProperty("--yd-drawer-w", norm.width + "px");
      rootEl.style.setProperty("--yd-drawer-h", norm.height + "px");
      return norm;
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
        const isDesktop = vw >= 768;
        const prefSize = normalizePanelSize(state.width, state.height);
        const dw = Math.min(isDesktop ? prefSize.width : 360, vw - (isDesktop ? 24 : 16));
        const dh = Math.min(isDesktop ? prefSize.height : 490, vh - (isDesktop ? 32 : 24));
        const dpos = computeDrawerPosition(pos.left, pos.top, pm.w, pm.h, vw, vh, dw, dh);
        drawer.style.left = dpos.left + "px";
        drawer.style.top = dpos.top + "px";
        if (schemeDrawer && typeof schemeDrawer.applyHandlePosition === "function") {
          schemeDrawer.applyHandlePosition();
        }
      }
    }
    const store = createPanelStore(state);
    const queues = createBackgroundQueues(store);
    const rafFn = hw && typeof hw.requestAnimationFrame === "function" ? hw.requestAnimationFrame.bind(hw) : typeof requestAnimationFrame === "function" ? requestAnimationFrame : null;
    const cancelRafFn = hw && typeof hw.cancelAnimationFrame === "function" ? hw.cancelAnimationFrame.bind(hw) : typeof cancelAnimationFrame === "function" ? cancelAnimationFrame : null;
    let isAligningTaskRenders = false;
    let updateCheckResult = null;
    let hasCheckedUpdateOnLoad = false;
    let isCheckingUpdate = false;
    let isDownloadingUpdate = false;
    let activeRenderedTab = "";
    let lastTaskSpec = DEFAULT_CORE_TASK_SPEC;
    let lastPanelAccent = DEFAULT_PANEL_ACCENT;
    let lastHostFg = "";
    let lastHostBg = "";
    let lastHostBgHex = "";
    let lastAppliedThemeKey = "";
    let lastCardThemeInputKey = "";
    let lastCardResolved = null;
    let lastCardThemeJson = "";
    let lastSavedPresetKey = "";
    let lastLoadedPresetName = "";
    let pillTuckTimer = null;
    let isPillTucked = false;
    let themeSyncRaf = 0;
    let enhanceRaf = 0;
    let pendingEnhanceFull = false;
    const pendingEnhanceIds = /* @__PURE__ */ new Set();
    const eventSubscriptions = [];
    let lastKnownChatId = null;
    let ui = null;
    let schemeDrawer = null;
    let presetTab = null;
    let paramsTab = null;
    let regexTab = null;
    let memoryTab = null;
    let assistantTab = null;
    function resetTabViews() {
      if (presetTab) presetTab.resetView();
      if (paramsTab) paramsTab.resetView();
      if (regexTab) regexTab.resetView();
      if (memoryTab) memoryTab.resetView();
      if (assistantTab) assistantTab.resetView();
      activeRenderedTab = "";
    }
    function createUnifiedProfileStore() {
      let seedStarted = false;
      function ensureSeed() {
        if (seedStarted) return;
        seedStarted = true;
        mutateAll(function(cur) {
          return cur;
        }).catch(function() {
          seedStarted = false;
        });
      }
      function readAll() {
        const gApi = resolveGlobalVarsApi();
        if (!gApi) {
          return Object.assign({
            ok: false,
            error: "未检测到方案存储接口，请确认已启用酒馆助手"
          }, getDefaultGlobalProfilesState());
        }
        try {
          const gVars = gApi.getVariables({ type: "global" });
          if (!gVars || typeof gVars !== "object") {
            return Object.assign({
              ok: false,
              error: "酒馆全局变量返回格式异常"
            }, getDefaultGlobalProfilesState());
          }
          const hasVar = Object.prototype.hasOwnProperty.call(gVars, GLOBAL_PROFILES_VAR) && gVars[GLOBAL_PROFILES_VAR] !== void 0;
          const rawVar = hasVar ? gVars[GLOBAL_PROFILES_VAR] : null;
          const isCurrentSchema = Boolean(rawVar && typeof rawVar === "object" && !Array.isArray(rawVar) && rawVar.schemaVersion === PROFILES_SCHEMA_VERSION);
          const norm = normalizeGlobalProfilesState(rawVar);
          if (!isCurrentSchema) ensureSeed();
          return {
            ok: true,
            error: "",
            params: norm.params,
            features: norm.features
          };
        } catch (err) {
          return Object.assign({
            ok: false,
            error: "读取酒馆全局变量失败：" + (err && err.message ? err.message : String(err))
          }, getDefaultGlobalProfilesState());
        }
      }
      function readDomain(domain) {
        const all = readAll();
        const slice = domain === "feature" ? all.features : all.params;
        return {
          ok: all.ok,
          error: all.error,
          profiles: slice.list
        };
      }
      function mutateAll(transformFn) {
        return queues.enqueueProfile(async function() {
          const gApi = resolveGlobalVarsApi();
          if (!gApi) {
            throw new Error("未检测到方案存储接口，请确认已启用酒馆助手");
          }
          let outcome = null;
          await gApi.updateVariablesWith(function(vars) {
            const safeVars = vars && typeof vars === "object" ? Object.assign({}, vars) : {};
            const hasVar = Object.prototype.hasOwnProperty.call(safeVars, GLOBAL_PROFILES_VAR) && safeVars[GLOBAL_PROFILES_VAR] !== void 0;
            const curAll = normalizeGlobalProfilesState(hasVar ? safeVars[GLOBAL_PROFILES_VAR] : null);
            const res = transformFn(curAll, safeVars) || curAll;
            const nextAll = normalizeGlobalProfilesState(res);
            safeVars[GLOBAL_PROFILES_VAR] = nextAll;
            outcome = nextAll;
            return safeVars;
          }, { type: "global" });
          return outcome;
        });
      }
      function mutateDomain(domain, transformFn) {
        const key = domain === "feature" ? "features" : "params";
        const ops = domain === "feature" ? FEATURE_PROFILE_OPS : PARAM_PROFILE_OPS;
        let sliceOutcome = null;
        return mutateAll(function(curAll, safeVars) {
          const slice = curAll[key];
          const res = transformFn(slice.list, safeVars) || {};
          const nextProfiles = Array.isArray(res.profiles) ? ops.normalizeList(res.profiles) : slice.list;
          const nextAll = Object.assign({}, curAll, { schemaVersion: PROFILES_SCHEMA_VERSION });
          nextAll[key] = { list: nextProfiles };
          sliceOutcome = Object.assign({}, res, { profiles: nextProfiles });
          return nextAll;
        }).then(function() {
          return sliceOutcome;
        });
      }
      function resetToFactory() {
        return mutateAll(function() {
          return getDefaultGlobalProfilesState();
        });
      }
      return {
        readAll,
        readDomain,
        mutateAll,
        mutateDomain,
        resetToFactory
      };
    }
    const profileStore = createUnifiedProfileStore();
    function beginSelfUpdate() {
      store.beginSelfUpdate();
    }
    function endSelfUpdate() {
      setTimeout(function() {
        store.endSelfUpdate();
      }, 320);
    }
    function isAutoUpdateEnabled() {
      return loadAutoUpdatePref();
    }
    function setAutoUpdateEnabled(val) {
      saveAutoUpdatePref(Boolean(val));
    }
    function isPillEdgeTuckEnabled() {
      return loadPillEdgeTuckPref();
    }
    function clearPillTuckTimer() {
      if (pillTuckTimer) {
        clearTimeout(pillTuckTimer);
        pillTuckTimer = null;
      }
    }
    const EDGE_TUCK_THRESHOLD = 24;
    function getPillEdgeState() {
      const vp = getViewportSize();
      const pm = getPillMetrics();
      const pos = computePillPosition(state.xRatio, state.yRatio, vp.vw, vp.vh, pm.w, pm.h);
      const leftDist = pos.left;
      const rightDist = vp.vw - (pos.left + pm.w);
      const nearLeft = leftDist <= EDGE_TUCK_THRESHOLD;
      const nearRight = rightDist <= EDGE_TUCK_THRESHOLD;
      return {
        vw: vp.vw,
        pm,
        left: pos.left,
        nearLeft,
        nearRight,
        isNearEdge: nearLeft || nearRight,
        onRight: nearRight && (!nearLeft || rightDist <= leftDist)
      };
    }
    function untuckPill() {
      isPillTucked = false;
      pill.classList.remove("is-tucked", "is-tucked-left", "is-tucked-right");
      pill.style.removeProperty("--yd-tuck-x");
    }
    function tuckPillNow() {
      if (store.isCleaned() || state.open || isDragging || !isPillEdgeTuckEnabled()) return;
      const edge = getPillEdgeState();
      if (!edge.isNearEdge) {
        untuckPill();
        return;
      }
      const tuckOffsetPx = edge.onRight ? Math.round(edge.vw - edge.left - edge.pm.w * 0.5) : -Math.round(edge.left + edge.pm.w * 0.5);
      isPillTucked = true;
      pill.classList.add("is-tucked");
      pill.classList.toggle("is-tucked-right", edge.onRight);
      pill.classList.toggle("is-tucked-left", !edge.onRight);
      pill.style.setProperty("--yd-tuck-x", tuckOffsetPx + "px");
    }
    function schedulePillTuck() {
      clearPillTuckTimer();
      if (store.isCleaned() || state.open || isDragging || !isPillEdgeTuckEnabled() || !getPillEdgeState().isNearEdge) {
        untuckPill();
        return;
      }
      pillTuckTimer = setTimeout(function() {
        pillTuckTimer = null;
        tuckPillNow();
      }, 1800);
    }
    function setPillEdgeTuckEnabled(val) {
      const enabled = Boolean(val);
      savePillEdgeTuckPref(enabled);
      if (!enabled) {
        clearPillTuckTimer();
        untuckPill();
      } else {
        schedulePillTuck();
      }
    }
    function buildPresetCompareKey(presetObj) {
      if (!presetObj || typeof presetObj !== "object") return "";
      const prompts = Array.isArray(presetObj.prompts) ? presetObj.prompts.map(function(p) {
        return [getPromptId(p), p && p.enabled ? 1 : 0];
      }) : [];
      const settings = readPresetSettings(presetObj);
      const rxRaw = presetObj.extensions && Array.isArray(presetObj.extensions.regex_scripts) ? presetObj.extensions.regex_scripts : [];
      const rxMeta = rxRaw.map(function(r) {
        const norm = normalizeRegexEntry(r);
        if (!norm) return null;
        return [
          norm.id || norm.name,
          norm.name,
          norm.enabled,
          norm.minDepth,
          norm.maxDepth,
          norm.findRegex,
          norm.replaceString,
          norm.trimStrings,
          norm.placement,
          norm.markdownOnly,
          norm.promptOnly,
          norm.runOnEdit
        ];
      }).filter(Boolean);
      return JSON.stringify({ prompts, settings, rxMeta });
    }
    function syncSaveButtonDirty(curPreset, loadedName, api, markSavedNow) {
      const safeName = String(loadedName || "");
      if (!curPreset || !safeName) {
        saveBtn.classList.remove("is-unsaved");
        saveBtn.title = SAVE_PRESET_TITLE;
        return;
      }
      const curKey = buildPresetCompareKey(curPreset);
      let savedKey = "";
      if (markSavedNow) {
        lastLoadedPresetName = safeName;
        lastSavedPresetKey = curKey;
        savedKey = curKey;
      } else if (api && typeof api.getPreset === "function") {
        try {
          const diskPreset = api.getPreset(safeName);
          if (diskPreset && typeof diskPreset === "object") {
            savedKey = buildPresetCompareKey(diskPreset);
            lastLoadedPresetName = safeName;
            lastSavedPresetKey = savedKey;
          }
        } catch (e) {
        }
      }
      if (!savedKey) {
        if (lastLoadedPresetName !== safeName || !lastSavedPresetKey) {
          lastLoadedPresetName = safeName;
          lastSavedPresetKey = curKey;
        }
        savedKey = lastSavedPresetKey;
      }
      const isDirty = Boolean(savedKey && curKey !== savedKey);
      saveBtn.classList.toggle("is-unsaved", isDirty);
      saveBtn.title = isDirty ? SAVE_PRESET_DIRTY_TITLE : SAVE_PRESET_TITLE;
    }
    function refreshMemoryTabIfOpen() {
      if (!store.isCleaned() && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
        memoryTab.refreshMemoryTab();
      }
    }
    function syncCardFoldRootAttrs(docObj, foldPrefs) {
      const docEl = docObj && docObj.documentElement;
      if (!docEl || typeof docEl.setAttribute !== "function") return;
      const prefs = foldPrefs && typeof foldPrefs === "object" ? foldPrefs : {};
      CARD_FOLD_ROOT_KEYS.forEach(function(key) {
        const openFlag = typeof prefs[key] === "boolean" ? prefs[key] : key !== "think";
        docEl.setAttribute("data-yd-fold-" + key, openFlag ? "1" : "0");
      });
    }
    function handleToggleCardFoldDefault(cardType, nextOpen, label) {
      if (store.isCleaned()) return;
      const patch = {};
      patch[cardType] = Boolean(nextOpen);
      const savedFold = saveCardFoldPrefs(patch);
      syncCardFoldRootAttrs(hd, savedFold);
      syncFoldableCardsState(hd, cardType, Boolean(nextOpen), null);
      ui.showToast("「" + label + "」已设为" + (nextOpen ? "默认展开" : "默认折叠"));
    }
    function handleOptionsModeChange(nextMode) {
      if (store.isCleaned()) return;
      const savedMode = saveOptionsModePref(nextMode);
      syncOptionsModeState(hd, savedMode, null);
    }
    function getFoldEnhanceOpts() {
      return {
        getFoldPrefs: loadCardFoldPrefs,
        onToggleFoldDefault: handleToggleCardFoldDefault
      };
    }
    function getOptionsEnhanceOpts() {
      return {
        getMode: loadOptionsModePref,
        onModeChange: handleOptionsModeChange
      };
    }
    function flushCardEnhancements() {
      enhanceRaf = 0;
      if (store.isCleaned()) {
        pendingEnhanceFull = false;
        pendingEnhanceIds.clear();
        return;
      }
      const full = pendingEnhanceFull;
      const ids = full ? null : Array.from(pendingEnhanceIds);
      pendingEnhanceFull = false;
      pendingEnhanceIds.clear();
      const chatEl = hd.getElementById("chat");
      if (!chatEl) return;
      const foldOpts = getFoldEnhanceOpts();
      const optOpts = getOptionsEnhanceOpts();
      if (full || !ids || !ids.length) {
        enhanceSceneCards(hd, chatEl);
        enhanceNotesCards(hd, chatEl);
        enhanceMemoryCards(hd, chatEl);
        enhanceFoldableCards(hd, chatEl, foldOpts);
        enhanceOptionsCards(hd, chatEl, optOpts);
        return;
      }
      for (let i = 0; i < ids.length; i++) {
        const floorEl = chatEl.querySelector('.mes[mesid="' + ids[i] + '"]');
        if (floorEl) {
          enhanceSceneCards(hd, floorEl);
          enhanceNotesCards(hd, floorEl);
          enhanceMemoryCards(hd, floorEl);
          enhanceFoldableCards(hd, floorEl, foldOpts);
          enhanceOptionsCards(hd, floorEl, optOpts);
        }
      }
    }
    function scheduleCardEnhance(mesId) {
      if (store.isCleaned()) return;
      if (mesId === null || mesId === void 0) {
        pendingEnhanceFull = true;
        pendingEnhanceIds.clear();
      } else if (!pendingEnhanceFull) {
        pendingEnhanceIds.add(mesId);
      }
      if (!rafFn) {
        flushCardEnhancements();
        return;
      }
      if (!enhanceRaf) {
        enhanceRaf = rafFn(flushCardEnhancements);
      }
    }
    function enhanceSceneCards2(rootNode) {
      enhanceSceneCards(hd, rootNode);
    }
    function enhanceNotesCards2(rootNode) {
      enhanceNotesCards(hd, rootNode);
    }
    function enhanceMemoryCards2(rootNode) {
      enhanceMemoryCards(hd, rootNode);
    }
    function enhanceFoldableCards2(rootNode) {
      enhanceFoldableCards(hd, rootNode, getFoldEnhanceOpts());
    }
    function enhanceOptionsCards2(rootNode) {
      enhanceOptionsCards(hd, rootNode, getOptionsEnhanceOpts());
    }
    const notesOps = createNotesOps({
      store,
      queues,
      getUi: function() {
        return ui;
      },
      onMemoryRefresh: refreshMemoryTabIfOpen
    });
    const volumeOps = createVolumeOps({
      store,
      queues,
      getUi: function() {
        return ui;
      },
      onMemoryRefresh: refreshMemoryTabIfOpen
    });
    const isLiveNotesEnabled = notesOps.isLiveNotesEnabled;
    const syncNotesPromptForActiveChat = notesOps.syncNotesPromptForActiveChat;
    const mutateSessionNotes = notesOps.mutateSessionNotes;
    const queueNotesSettlement = notesOps.queueNotesSettlement;
    const commitVolumeOperation = volumeOps.commitVolumeOperation;
    const commitNewVolumeFloor = volumeOps.commitNewVolumeFloor;
    const queueAutoVolumeCheck = volumeOps.queueAutoVolumeCheck;
    function getCurrentBaseVerTag() {
      let curVer = PRESET_VERSION;
      try {
        const api = resolvePresetApi();
        const preset = api && api.getPreset("in_use");
        curVer = resolveVersionLabel(preset).replace(/^v/i, "");
      } catch (e) {
      }
      return formatVerTag(curVer);
    }
    function applyPillMeta(taskSpec) {
      const nextSpec = taskSpec && typeof taskSpec === "object" ? taskSpec : DEFAULT_CORE_TASK_SPEC;
      lastTaskSpec = {
        pillHint: nextSpec.pillHint || "",
        warn: Boolean(nextSpec.warn) || nextSpec.pillTone === "warn"
      };
      pill.classList.toggle("is-task-warn", lastTaskSpec.warn);
      pill.title = "ST-PresetAssistant" + (lastTaskSpec.pillHint ? " · " + lastTaskSpec.pillHint : "") + (updateCheckResult && updateCheckResult.hasUpdate ? " · 发现新版本" : "") + "（点击展开，按住拖动）";
      pill.setAttribute("aria-label", "打开 ST-PresetAssistant 面板");
    }
    function syncUpdateIndicators(baseVerLabelOpt) {
      const baseVerLabel = baseVerLabelOpt || getCurrentBaseVerTag();
      if (updateCheckResult && updateCheckResult.hasUpdate && updateCheckResult.remoteVersion) {
        const nextVer = formatVerTag(updateCheckResult.remoteVersion);
        verBadge.textContent = baseVerLabel + " · 有新版 " + nextVer;
        verBadge.classList.add("is-update");
        verBadge.title = "发现新版本 " + nextVer + "，点击前往 GitHub 查看更新日志";
        pill.classList.add("has-update");
      } else {
        verBadge.classList.remove("is-update");
        pill.classList.remove("has-update");
        verBadge.textContent = baseVerLabel;
        verBadge.title = updateCheckResult && updateCheckResult.checked ? "当前已是最新版本 (" + baseVerLabel + ") · 点击前往 GitHub 查看更新日志" : "点击前往 GitHub 查看更新日志";
      }
      applyPillMeta(lastTaskSpec);
      if (assistantTab && activeRenderedTab === "assistant") {
        assistantTab.syncUpdateControls(baseVerLabel);
      }
    }
    function triggerJsonDownload(filename, text) {
      const BlobCtor = hw && hw.Blob || (typeof Blob !== "undefined" ? Blob : null);
      const UrlApi = hw && hw.URL || (typeof URL !== "undefined" ? URL : null);
      if (!BlobCtor || !UrlApi || typeof UrlApi.createObjectURL !== "function") {
        throw new Error("当前浏览器不支持本地文件下载");
      }
      const blob = new BlobCtor([String(text || "")], { type: "application/json;charset=utf-8" });
      const href = UrlApi.createObjectURL(blob);
      const anchor = hd.createElement("a");
      anchor.href = href;
      anchor.download = String(filename || "ST-PresetAssistant.json");
      anchor.style.display = "none";
      const hostContainer = hd.body || body;
      hostContainer.appendChild(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
        setTimeout(function() {
          try {
            UrlApi.revokeObjectURL(href);
          } catch (e) {
          }
        }, 1e3);
      }
    }
    async function runInitialUpdateCheck(forceManual) {
      if (store.isCleaned() || isCheckingUpdate || isDownloadingUpdate) return;
      if (!forceManual) {
        if (hasCheckedUpdateOnLoad || !isAutoUpdateEnabled()) return;
        hasCheckedUpdateOnLoad = true;
      }
      const baseVerLabel = getCurrentBaseVerTag();
      const curVer = baseVerLabel.replace(/^v/i, "");
      const testFetcher = window.__YD_TEST_FETCH__ || hw && hw.__YD_TEST_FETCH__ || null;
      isCheckingUpdate = true;
      syncUpdateIndicators(baseVerLabel);
      let res = null;
      try {
        res = await checkRemoteUpdateOnce(curVer, testFetcher);
      } finally {
        isCheckingUpdate = false;
      }
      if (store.isCleaned()) return;
      updateCheckResult = res;
      syncUpdateIndicators(baseVerLabel);
      if (res && res.hasUpdate && res.remoteVersion) {
        if (forceManual) ui.showToast("发现新版本 " + formatVerTag(res.remoteVersion));
      } else if (res && res.checked) {
        if (forceManual) ui.showToast("当前已是最新版本 (" + baseVerLabel + ")");
      } else if (forceManual) {
        const errDetail = res && typeof res.error === "string" ? res.error : "";
        if (errDetail && errDetail.indexOf("presetFile") !== -1) {
          ui.showToast("检查更新失败：" + errDetail, true);
        } else {
          ui.showToast("暂未连接到更新源，请稍后重试");
        }
      }
    }
    async function runDownloadPresetUpdate() {
      if (store.isCleaned() || isCheckingUpdate || isDownloadingUpdate) return;
      if (!updateCheckResult || !updateCheckResult.hasUpdate || !updateCheckResult.remoteVersion) return;
      const baseVerLabel = getCurrentBaseVerTag();
      const testFetcher = window.__YD_TEST_FETCH__ || hw && hw.__YD_TEST_FETCH__ || null;
      isDownloadingUpdate = true;
      syncUpdateIndicators(baseVerLabel);
      try {
        const res = await downloadRemotePresetOnce(
          updateCheckResult.remoteVersion,
          updateCheckResult.remotePresetFile,
          updateCheckResult.preferredSource,
          testFetcher
        );
        if (store.isCleaned()) return;
        if (res && res.ok) {
          const importApi = resolvePresetImportApi();
          if (importApi && typeof importApi.importRawPreset === "function") {
            const importName = resolveRemotePresetImportName(
              updateCheckResult.remoteVersion,
              updateCheckResult.remotePresetFile
            );
            ui.openConfirmModal({
              title: "获取新版本预设",
              message: "已获取新版本预设，将按版本号导入为「" + importName + "」（不会覆盖你改名的自用预设）。请选择直接导入或仅下载 JSON 文件。",
              secondaryLabel: "仅下载文件",
              onSecondary: function() {
                triggerJsonDownload(res.filename, res.text);
                ui.showToast({
                  msg: "已开始下载 " + res.filename + "，请在酒馆预设栏导入",
                  durationMs: 3600
                });
              },
              confirmLabel: "直接导入",
              cancelLabel: "取消",
              onConfirm: async function() {
                try {
                  const imported = await Promise.resolve(importApi.importRawPreset(importName, res.text));
                  if (imported === false) {
                    throw new Error("importRawPreset 返回 false");
                  }
                  if (store.isCleaned()) return;
                  if (typeof importApi.loadPreset === "function") {
                    ui.showToast({
                      msg: "已导入新预设「" + importName + "」",
                      durationMs: 6500,
                      actionLabel: "立即切换",
                      onAction: function() {
                        try {
                          const loaded = importApi.loadPreset(importName);
                          if (loaded === false) {
                            ui.showToast("切换预设失败，请在酒馆预设栏手动切换", true);
                          } else {
                            ui.showToast("已切换至「" + importName + "」");
                          }
                        } catch (switchErr) {
                          ui.showToast("切换预设失败：" + (switchErr && switchErr.message ? switchErr.message : String(switchErr)), true);
                        }
                      }
                    });
                  } else {
                    ui.showToast({
                      msg: "已导入新预设「" + importName + "」，可在酒馆预设栏切换",
                      durationMs: 4200
                    });
                  }
                } catch (importErr) {
                  triggerJsonDownload(res.filename, res.text);
                  if (!store.isCleaned()) {
                    ui.showToast({
                      msg: "自动导入失败，已改为浏览器下载 " + res.filename + "，请在酒馆预设栏手动导入",
                      tone: "warn",
                      durationMs: 4500
                    });
                  }
                }
              }
            });
          } else {
            triggerJsonDownload(res.filename, res.text);
            ui.showToast({
              msg: "已开始下载 " + res.filename + "，请在酒馆预设栏导入",
              durationMs: 3600
            });
          }
        } else {
          const reason = res && res.error ? res.error : "网络请求失败";
          ui.showToast({
            msg: "下载失败：" + reason + "，可在「助手设置 → 更新说明」查看日志",
            tone: "error",
            durationMs: 4200
          });
        }
      } catch (err) {
        if (!store.isCleaned()) {
          const errMsg = err && err.message ? String(err.message) : "文件保存失败";
          ui.showToast({
            msg: "下载失败：" + errMsg + "，可在「助手设置 → 更新说明」查看日志",
            tone: "error",
            durationMs: 4200
          });
        }
      } finally {
        isDownloadingUpdate = false;
        if (!store.isCleaned()) {
          syncUpdateIndicators(baseVerLabel);
        }
      }
    }
    function formatMinAlphaRgba(parsed, minAlpha) {
      return "rgba(" + parsed.r + ", " + parsed.g + ", " + parsed.b + ", " + Math.max(parsed.a, minAlpha).toFixed(2) + ")";
    }
    function syncHostColors() {
      if (store.isCleaned()) return;
      let fg = "";
      let bg = "";
      try {
        const rootStyle = hw.getComputedStyle(hd.documentElement);
        const bodyStyle = hw.getComputedStyle(hd.body);
        fg = bodyStyle.getPropertyValue("--SmartThemeBodyColor").trim() || rootStyle.getPropertyValue("--SmartThemeBodyColor").trim() || bodyStyle.color || "#ece4ea";
        bg = bodyStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() || rootStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() || bodyStyle.backgroundColor || "";
      } catch (e) {
        return;
      }
      if (fg === lastHostFg && bg === lastHostBg) return;
      const prevHostBgHex = lastHostBgHex;
      if (fg && fg !== lastHostFg) {
        lastHostFg = fg;
        rootEl.style.setProperty("--yd-fg", fg);
      }
      if (bg !== lastHostBg) {
        lastHostBg = bg;
        if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") {
          rootEl.style.setProperty("--yd-bg", bg);
          const parsed = parseRgbaColor(bg);
          if (parsed) {
            rootEl.style.setProperty("--yd-canvas-bg", formatMinAlphaRgba(parsed, 0.94));
            rootEl.style.setProperty("--yd-glass-bg", formatMinAlphaRgba(parsed, 0.92));
            rootEl.style.setProperty("--yd-modal-bg", formatMinAlphaRgba(parsed, 0.96));
            lastHostBgHex = "#" + ((1 << 24) + (parsed.r << 16) + (parsed.g << 8) + parsed.b).toString(16).slice(1);
            rootEl.style.setProperty("--yd-bg-solid", lastHostBgHex);
          } else {
            rootEl.style.removeProperty("--yd-canvas-bg");
            rootEl.style.removeProperty("--yd-glass-bg");
            rootEl.style.removeProperty("--yd-modal-bg");
            rootEl.style.removeProperty("--yd-bg-solid");
            lastHostBgHex = "";
          }
        }
      }
      if (lastHostBgHex !== prevHostBgHex) {
        applyThemeColors(lastPanelAccent);
      }
    }
    function scheduleHostColorSync() {
      if (store.isCleaned()) return;
      if (!rafFn) {
        syncHostColors();
        return;
      }
      if (!themeSyncRaf) {
        themeSyncRaf = rafFn(function() {
          themeSyncRaf = 0;
          syncHostColors();
        });
      }
    }
    function applyThemeColors(accentOrTheme) {
      const rawAccent = typeof accentOrTheme === "string" ? accentOrTheme : accentOrTheme && accentOrTheme.accent;
      const cleanAccent = normalizeHex(rawAccent) || DEFAULT_PANEL_ACCENT;
      lastPanelAccent = cleanAccent;
      const themeKey = cleanAccent + "|" + lastHostBgHex;
      if (themeKey === lastAppliedThemeKey) return;
      lastAppliedThemeKey = themeKey;
      const pal = resolveHostPanelPalette(cleanAccent, lastHostBgHex);
      rootEl.style.colorScheme = pal.isLightHost ? "light" : "dark";
      rootEl.style.setProperty("--yd-accent", pal.accent);
      rootEl.style.setProperty("--yd-accent-fg", pal.accentFg);
      rootEl.style.setProperty("--yd-accent-soft", pal.accentSoft);
      rootEl.style.setProperty("--yd-accent-border", pal.accentBorder);
      rootEl.style.setProperty("--yd-glow", pal.glow);
      rootEl.style.setProperty("--yd-warn", pal.warn);
      rootEl.style.setProperty("--yd-warn-fg", pal.warnFg);
      rootEl.style.setProperty("--yd-warn-soft", pal.warnSoft);
      rootEl.style.setProperty("--yd-warn-border", pal.warnBorder);
      rootEl.style.setProperty("--yd-danger", pal.danger);
      rootEl.style.setProperty("--yd-danger-soft", pal.dangerSoft);
      rootEl.style.setProperty("--yd-danger-border", pal.dangerBorder);
      rootEl.setAttribute("data-yd-accent", cleanAccent);
    }
    function applyCardThemeTokens(accentHex, cfgOverride) {
      const effAccent = normalizeHex(accentHex || lastPanelAccent) || DEFAULT_PANEL_ACCENT;
      const cfg = cfgOverride || loadCardTheme();
      const inputKey = cfg.bgHex + "|" + (cfg.syncAccent ? "1" : "0") + "|" + cfg.customAccentHex + "|" + (cfg.syncAccent ? effAccent : "");
      if (inputKey === lastCardThemeInputKey && lastCardResolved) {
        return lastCardResolved;
      }
      const resolved = resolveCardThemeTokens(cfg, effAccent);
      lastCardThemeInputKey = inputKey;
      lastCardResolved = resolved;
      const serialized = JSON.stringify({ cfg: resolved.config, tokens: resolved.tokens });
      if (serialized !== lastCardThemeJson) {
        lastCardThemeJson = serialized;
        const rootDocStyle = hd.documentElement && hd.documentElement.style;
        if (rootDocStyle) {
          CARD_TOKEN_NAMES.forEach(function(name) {
            rootDocStyle.setProperty(name, resolved.tokens[name]);
          });
          if (themeObs && typeof themeObs.takeRecords === "function") {
            themeObs.takeRecords();
          }
        }
        saveCardTheme(resolved.config, resolved.tokens);
        const busApi = resolveHostEventsApi();
        if (busApi && typeof busApi.eventEmit === "function") {
          try {
            busApi.eventEmit("yd:card-theme", resolved.tokens);
          } catch (e) {
          }
        }
      }
      return resolved;
    }
    async function mutatePreset(updaterFn, toastMsg) {
      if (store.isCleaned()) return false;
      const api = resolvePresetApi();
      if (!api) {
        ui.showToast("未检测到预设接口");
        return false;
      }
      beginSelfUpdate();
      try {
        await api.updatePresetWith("in_use", function(preset) {
          updaterFn(preset);
          return preset;
        }, { render: "debounced" });
        if (store.isCleaned()) return false;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        if (toastMsg) ui.showToast(toastMsg);
        return true;
      } catch (err) {
        ui.showToast("更新失败：" + (err && err.message ? err.message : String(err)));
        return false;
      } finally {
        endSelfUpdate();
      }
    }
    async function applySchemeProfile(domain, prof) {
      if (store.isCleaned() || !prof) return false;
      const api = resolvePresetApi();
      if (!api) {
        ui.showToast("未检测到预设接口");
        return false;
      }
      const noun = domain === "feature" ? "功能方案" : "参数方案";
      const controlledCount = domain === "feature" ? Object.keys(prof.snapshot && typeof prof.snapshot === "object" ? prof.snapshot : {}).length : Object.keys(prof.settings && typeof prof.settings === "object" ? prof.settings : {}).length;
      beginSelfUpdate();
      let presetUpdated = false;
      try {
        await api.updatePresetWith("in_use", function(p) {
          if (domain === "feature") {
            applyFeatureProfile(p.prompts || [], prof);
          } else {
            applyParamProfile(p, prof.id, [prof]);
          }
          return p;
        }, { render: "debounced" });
        presetUpdated = true;
        if (store.isCleaned()) return false;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        ui.showToast(controlledCount > 0 ? "已应用「" + prof.label + "」（控制 " + controlledCount + " 项，其余保持预设设置）" : "「" + prof.label + "」未设置任何控制项，当前预设保持不变");
        return true;
      } catch (err) {
        if (!presetUpdated) {
          ui.showToast("应用" + noun + "失败：" + (err && err.message ? err.message : String(err)), true);
        }
        return false;
      } finally {
        endSelfUpdate();
      }
    }
    async function updateSchemeProfile(domain, prof, nextDataOverride) {
      if (store.isCleaned() || !prof) return false;
      const noun = domain === "feature" ? "功能方案" : "参数方案";
      let nextData = nextDataOverride;
      if (nextData === void 0) {
        const api = resolvePresetApi();
        if (!api) {
          ui.showToast("未检测到预设接口");
          return false;
        }
        let preset;
        try {
          preset = api.getPreset("in_use");
        } catch (err) {
          ui.showToast("读取当前预设失败：" + (err && err.message ? err.message : String(err)), true);
          return false;
        }
        nextData = domain === "feature" ? captureFeatureSnapshot(preset && preset.prompts || []) : readPresetSettings(preset);
      }
      try {
        const out = await profileStore.mutateDomain(domain, function(profiles) {
          const res = domain === "feature" ? FEATURE_PROFILE_OPS.update(profiles, prof.id, { snapshot: nextData }) : PARAM_PROFILE_OPS.update(profiles, prof.id, { settings: nextData });
          return {
            ok: res.ok,
            error: res.error,
            profile: res.profile,
            profiles: res.ok ? res.profiles : profiles
          };
        });
        if (!out || !out.ok) {
          ui.showToast(out && out.error || "更新" + noun + "失败", true);
          return false;
        }
        if (store.isCleaned()) return false;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        ui.showToast("已保存" + noun + "「" + prof.label + "」");
        return true;
      } catch (err) {
        ui.showToast("保存" + noun + "失败：" + (err && err.message ? err.message : String(err)), true);
        return false;
      }
    }
    function getMissingDefaultCounts() {
      const all = profileStore.readAll();
      if (!all.ok) {
        return { ok: false, features: 0, params: 0, error: all.error };
      }
      const missingFeat = findMissingDefaultProfiles(all.features.list, getDefaultFeatureProfiles()).length;
      const missingParam = findMissingDefaultProfiles(all.params.list, getDefaultParamProfiles()).length;
      return { ok: true, features: missingFeat, params: missingParam, error: "" };
    }
    async function importMissingDefaultProfiles() {
      let addedFeatures = 0;
      let addedParams = 0;
      await profileStore.mutateAll(function(curAll) {
        const featRes = mergeMissingDefaultProfiles(curAll.features.list, getDefaultFeatureProfiles(), FEATURE_PROFILE_OPS);
        const paramRes = mergeMissingDefaultProfiles(curAll.params.list, getDefaultParamProfiles(), PARAM_PROFILE_OPS);
        addedFeatures = featRes.added;
        addedParams = paramRes.added;
        return {
          schemaVersion: PROFILES_SCHEMA_VERSION,
          params: { list: paramRes.profiles },
          features: { list: featRes.profiles }
        };
      });
      if (store.isCleaned()) return { addedFeatures: 0, addedParams: 0 };
      await renderFromPreset({ preserveScroll: true, reposition: false });
      const parts = [];
      if (addedFeatures > 0) parts.push(addedFeatures + " 套功能方案");
      if (addedParams > 0) parts.push(addedParams + " 套参数方案");
      ui.showToast(parts.length ? "已导入 " + parts.join("、") : "当前已包含全部默认方案");
      return { addedFeatures, addedParams };
    }
    let releaseNoticeShownInMount = false;
    function openReleaseNotice(opts) {
      if (store.isCleaned() || !ui || typeof ui.openReleaseNoticeModal !== "function") return;
      const markSeen = Boolean(opts && opts.markSeenOnClose);
      ui.openReleaseNoticeModal({
        markSeenOnClose: markSeen,
        getMissingCounts: getMissingDefaultCounts,
        onImportDefaults: importMissingDefaultProfiles,
        onDismiss: function() {
          if (!store.isCleaned() && typeof PRESET_VERSION === "string" && !/^__/.test(PRESET_VERSION)) {
            saveLastSeenVersion(PRESET_VERSION);
          }
        }
      });
    }
    function maybeShowReleaseNotice() {
      if (store.isCleaned() || releaseNoticeShownInMount) return;
      if (typeof PRESET_VERSION !== "string" || /^__/.test(PRESET_VERSION)) return;
      if (loadLastSeenVersion() === PRESET_VERSION) return;
      releaseNoticeShownInMount = true;
      openReleaseNotice({ markSeenOnClose: true });
    }
    async function applyFactoryReset() {
      if (store.isCleaned()) return false;
      const api = resolvePresetApi();
      if (!api) {
        ui.showToast("未检测到预设接口", true);
        return false;
      }
      try {
        const presetBefore = api.getPreset("in_use");
        const fallbackPresetScripts = presetBefore && presetBefore.extensions && Array.isArray(presetBefore.extensions.regex_scripts) ? presetBefore.extensions.regex_scripts.slice() : null;
        beginSelfUpdate();
        try {
          await api.updatePresetWith("in_use", function(preset) {
            applyFactoryResetToPreset(preset, FACTORY_BASELINE);
            return preset;
          }, { render: "debounced" });
          const regexApi = resolveRegexApi();
          if (regexApi && typeof regexApi.updateTavernRegexesWith === "function") {
            await regexApi.updateTavernRegexesWith(function(list) {
              return restoreFactoryRegexesInTavernList(list, FACTORY_BASELINE, fallbackPresetScripts);
            }, { type: "preset", name: "in_use" });
          }
        } finally {
          endSelfUpdate();
        }
        if (store.isCleaned()) return false;
        if (resolveGlobalVarsApi()) {
          await profileStore.resetToFactory();
          if (store.isCleaned()) return false;
        }
        const nextPrefs = resetAssistantPrefs({ open: state.open, activeTab: state.activeTab });
        state.xRatio = nextPrefs.panel.xRatio;
        state.yRatio = nextPrefs.panel.yRatio;
        state.schemeSide = nextPrefs.panel.schemeSide;
        state.schemeYRatio = nextPrefs.panel.schemeYRatio;
        state.width = nextPrefs.panel.width;
        state.height = nextPrefs.panel.height;
        state.collapsedSections = Object.assign({}, nextPrefs.panel.collapsedSections);
        applyPanelSizeVars();
        lastAppliedThemeKey = "";
        lastCardThemeInputKey = "";
        lastCardResolved = null;
        lastCardThemeJson = "";
        if (schemeDrawer) schemeDrawer.close({ restoreFocus: false });
        syncCardFoldRootAttrs(hd, DEFAULT_CARD_FOLD_CONFIG);
        syncFoldableCardsState(hd, null, DEFAULT_CARD_FOLD_CONFIG, null);
        syncOptionsModeState(hd, "fill", null);
        applyPanelSizeVars();
        applyRelativePosition();
        await renderFromPreset({ preserveScroll: false, reposition: true });
        syncUpdateIndicators(getCurrentBaseVerTag());
        ui.showToast("已恢复全部出厂默认设置");
        return true;
      } catch (err) {
        ui.showToast("恢复出厂默认失败：" + (err && err.message ? err.message : String(err)), true);
        return false;
      }
    }
    function switchBackToContinue(toastMsg) {
      return mutatePreset(function(p) {
        switchCoreTask(p.prompts || [], DEFAULT_CORE_TASK_ID);
      }, toastMsg || "已切回「续写故事」，恢复正常续写");
    }
    function syncTabButtons() {
      PANEL_TABS.forEach(function(tab) {
        const btn = tabButtons[tab.key];
        if (!btn) return;
        const active = state.activeTab === tab.key;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }
    async function syncRegexChange(opts) {
      if (store.isCleaned()) return;
      const options = opts && typeof opts === "object" ? opts : {};
      const updateLive = typeof options.updateLive === "function" ? options.updateLive : typeof options.tavernUpdater === "function" ? options.tavernUpdater : null;
      const updatePreset = typeof options.updatePreset === "function" ? options.updatePreset : typeof options.presetUpdater === "function" ? options.presetUpdater : null;
      const regexApi = resolveRegexApi();
      const api = resolvePresetApi();
      if (regexApi && typeof regexApi.updateTavernRegexesWith === "function" && updateLive) {
        beginSelfUpdate();
        try {
          await regexApi.updateTavernRegexesWith(updateLive, { type: "preset", name: "in_use" });
        } finally {
          endSelfUpdate();
        }
        return;
      }
      if (!api || typeof api.updatePresetWith !== "function" || !updatePreset) {
        throw new Error("未检测到预设正则接口");
      }
      beginSelfUpdate();
      try {
        await api.updatePresetWith("in_use", function(preset) {
          updatePreset(preset);
          return preset;
        }, { render: "debounced" });
      } finally {
        endSelfUpdate();
      }
    }
    async function renderFromPreset(opts) {
      if (store.isCleaned()) return;
      const options = opts || {};
      const preserveScroll = options.preserveScroll !== false;
      const shouldReposition = Boolean(options.reposition);
      const panelAccent = loadPanelAccent();
      applyThemeColors(panelAccent);
      const api = resolvePresetApi();
      if (!api) {
        if (!lastCardThemeJson) applyCardThemeTokens(panelAccent);
        return;
      }
      let preset;
      try {
        preset = api.getPreset("in_use");
      } catch (e) {
        if (!lastCardThemeJson) applyCardThemeTokens(panelAccent);
        return;
      }
      const prompts = preset && preset.prompts || [];
      const loadedName = api.getLoadedPresetName ? api.getLoadedPresetName() : "";
      const baseVerLabel = resolveVersionLabel(preset);
      syncUpdateIndicators(baseVerLabel);
      syncSaveButtonDirty(preset, loadedName, api, false);
      headTitle.title = loadedName ? "当前酒馆预设：" + loadedName : "ST-PresetAssistant";
      const cardResolved = applyCardThemeTokens(panelAccent);
      const activeTask = resolveActiveCoreTask(prompts);
      applyPillMeta(activeTask.spec);
      const curNotesEnabled = isNotesModuleEnabled(prompts);
      if (notesOps.getLastSyncedEnabled() !== curNotesEnabled) {
        syncNotesPromptForActiveChat(preset);
      }
      syncTabButtons();
      ui.closeHelpPopover();
      if (!activeTask.spec.toastMsg && ui.isTaskToastActive()) {
        ui.hideToast();
      }
      const expectedRenderEnabled = Boolean(activeTask.spec.enableRenders);
      const needsRenderSync = prompts.some(function(p) {
        const pid = getPromptId(p);
        return RENDER_MODULE_IDS.indexOf(pid) !== -1 && Boolean(p.enabled) !== expectedRenderEnabled;
      });
      if (needsRenderSync && !store.isSelfUpdating() && !isAligningTaskRenders) {
        isAligningTaskRenders = true;
        mutatePreset(function(p) {
          syncCoreTaskRenderModules(p.prompts || []);
        }).finally(function() {
          isAligningTaskRenders = false;
        });
      }
      const tabKey = state.activeTab === "params" || state.activeTab === "regex" || state.activeTab === "memory" || state.activeTab === "assistant" ? state.activeTab : "preset";
      const isTabSwitch = activeRenderedTab !== tabKey;
      if (isTabSwitch) {
        resetTabViews();
        body.innerHTML = "";
        activeRenderedTab = tabKey;
      }
      body.classList.toggle("is-entering", isTabSwitch || !preserveScroll);
      setFloatingAddButton(null);
      if (tabKey === "params") {
        paramsTab.renderParamsTab(preset);
      } else if (tabKey === "regex") {
        regexTab.renderRegexTab(preset);
      } else if (tabKey === "memory") {
        memoryTab.renderMemoryTab(preset);
      } else if (tabKey === "assistant") {
        assistantTab.renderAssistantTab(panelAccent, baseVerLabel, cardResolved);
      } else {
        presetTab.renderPresetTab(prompts);
      }
      if (schemeDrawer) {
        const curSettings = readPresetSettings(preset);
        const pStore = profileStore.readDomain("param");
        const fStore = profileStore.readDomain("feature");
        schemeDrawer.sync({
          prompts,
          settings: curSettings,
          param: { store: pStore },
          feature: { store: fStore }
        });
      }
      if (!preserveScroll) {
        body.scrollTop = 0;
      }
      if (shouldReposition) {
        applyPanelSizeVars();
        applyRelativePosition();
      }
    }
    const ctx = {
      hw,
      hd,
      state,
      rootEl,
      pill,
      drawer,
      contentStage,
      head,
      headTitle,
      verBadge,
      body,
      toast,
      toastMsgEl,
      toastActionBtn,
      helpPopover,
      isCleaned: function() {
        return store.isCleaned();
      },
      beginSelfUpdate,
      endSelfUpdate,
      profileStore,
      mutatePreset,
      applySchemeProfile,
      updateSchemeProfile,
      applyFactoryReset,
      closeSchemeDrawer: function() {
        if (schemeDrawer) schemeDrawer.close({ restoreFocus: false });
      },
      closeSchemeDrawerOnEsc: function() {
        return Boolean(schemeDrawer && schemeDrawer.requestClose({ restoreFocus: true }));
      },
      syncRegexChange,
      switchBackToContinue,
      applyRelativePosition,
      getPanelSize: function() {
        return normalizePanelSize(state.width, state.height);
      },
      applyPanelSize: function(nextSize) {
        const src = nextSize && typeof nextSize === "object" ? nextSize : {};
        const norm = normalizePanelSize(
          "width" in src ? src.width : state.width,
          "height" in src ? src.height : state.height
        );
        state.width = norm.width;
        state.height = norm.height;
        savePanelState(state);
        applyPanelSizeVars();
        applyRelativePosition();
        if (assistantTab && typeof assistantTab.syncPanelSize === "function") {
          assistantTab.syncPanelSize(norm);
        }
        return norm;
      },
      isAutoUpdateEnabled,
      setAutoUpdateEnabled,
      isPillEdgeTuckEnabled,
      setPillEdgeTuckEnabled,
      applyPanelAccent: function(chosenHex) {
        const savedHex = savePanelAccent(chosenHex);
        applyThemeColors(savedHex);
        const cardResolved = applyCardThemeTokens(savedHex);
        if (assistantTab) {
          assistantTab.syncPanelAccent(savedHex);
          assistantTab.syncCardAppearance(cardResolved);
        }
        return savedHex;
      },
      refreshCardTheme: function(cfgOverride) {
        const resolved = applyCardThemeTokens(lastPanelAccent, cfgOverride);
        if (assistantTab) {
          assistantTab.syncCardAppearance(resolved);
        }
        return resolved;
      },
      getCurrentBaseVerTag,
      getUpdateState: function() {
        return {
          updateCheckResult,
          isCheckingUpdate,
          isDownloadingUpdate
        };
      },
      runInitialUpdateCheck,
      runDownloadPresetUpdate,
      openReleaseNotice,
      setFloatingAddButton,
      renderFromPreset,
      ui: null,
      applyChatMemoryUpdate: null
    };
    ui = createUiShared(ctx);
    ctx.ui = ui;
    schemeDrawer = createSchemeDrawer(ctx);
    contentStage.appendChild(schemeDrawer.layerEl);
    contentStage.appendChild(schemeDrawer.handleBtn);
    schemeDrawer.applyHandlePosition();
    const orbitSvg = ui.createSvgIcon("0 0 56 56", [
      { tag: "circle", cx: 28, cy: 28, r: 24, fill: "none", stroke: "currentColor", "stroke-width": 0.9, "stroke-dasharray": "16 14 7 18", "stroke-linecap": "round", opacity: 0.45 },
      { d: "M45 7.5L45.7 9.8L48 10.5L45.7 11.2L45 13.5L44.3 11.2L42 10.5L44.3 9.8Z", fill: "currentColor", opacity: 0.88 },
      { d: "M7.5 16L8 17.6L9.6 18.1L8 18.6L7.5 20.2L7 18.6L5.4 18.1L7 17.6Z", fill: "currentColor", opacity: 0.88 },
      { tag: "circle", cx: 25, cy: 51.8, r: 1.35, fill: "currentColor", opacity: 0.78 }
    ], { class: "yd-pill-orbit" });
    const sparkleSvg = ui.createSvgIcon("0 0 24 24", [
      { d: "M10 2.5L11.75 8.25L17.5 10L11.75 11.75L10 17.5L8.25 11.75L2.5 10L8.25 8.25Z" },
      { d: "M18.5 3L19.35 5.45L21.8 6.3L19.35 7.15L18.5 9.6L17.65 7.15L15.2 6.3L17.65 5.45Z" },
      { d: "M18 15.2L18.7 17.3L20.8 18L18.7 18.7L18 20.8L17.3 18.7L15.2 18L17.3 17.3Z" }
    ], { class: "yd-pill-sparkle", fill: "currentColor" });
    pill.appendChild(orbitSvg);
    pill.appendChild(sparkleSvg);
    pill.appendChild(updateDot);
    closeBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.close));
    fabBtn.appendChild(ui.createStrokeIcon(ui.ICON_SPECS.plus));
    hd.body.appendChild(rootEl);
    applyPanelSizeVars();
    applyRelativePosition();
    presetTab = createPresetTab(ctx);
    paramsTab = createParamsTab(ctx);
    regexTab = createRegexTab(ctx);
    ctx.mutateSessionNotes = mutateSessionNotes;
    ctx.commitNewVolumeFloor = commitNewVolumeFloor;
    ctx.commitVolumeOperation = commitVolumeOperation;
    memoryTab = createMemoryTab(ctx);
    ctx.applyChatMemoryUpdate = memoryTab.applyChatMemoryUpdate;
    assistantTab = createAssistantTab(ctx);
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let startLeft = 0;
    let startTop = 0;
    let moved = false;
    let suppressClickUntil = 0;
    pill.addEventListener("pointerdown", function(ev) {
      if (ev && typeof ev.button === "number" && ev.button !== 0) return;
      isDragging = true;
      clearPillTuckTimer();
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      const rect = rootEl.getBoundingClientRect();
      startLeft = parseFloat(rootEl.style.left) || rect.left || 0;
      startTop = parseFloat(rootEl.style.top) || rect.top || 0;
      moved = false;
      try {
        pill.setPointerCapture(ev.pointerId);
      } catch (e) {
      }
    });
    pill.addEventListener("pointermove", function(ev) {
      if (!isDragging) return;
      const dx = ev.clientX - dragStartX;
      const dy = ev.clientY - dragStartY;
      const dragThreshold = ev.pointerType === "touch" ? 8 : 5;
      if (Math.abs(dx) > dragThreshold || Math.abs(dy) > dragThreshold) {
        moved = true;
        untuckPill();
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
    function openDrawer(opts) {
      if (store.isCleaned()) return;
      const focusDrawer = Boolean(opts && opts.focusDrawer);
      clearPillTuckTimer();
      untuckPill();
      state.open = true;
      rootEl.classList.add("is-open");
      savePanelState(state);
      renderFromPreset({ preserveScroll: false, reposition: true }).then(function() {
        if (!store.isCleaned() && state.open) maybeShowReleaseNotice();
      });
      if (focusDrawer && typeof closeBtn.focus === "function") {
        setTimeout(function() {
          if (!store.isCleaned() && state.open) {
            try {
              closeBtn.focus({ preventScroll: true });
            } catch (e) {
              try {
                closeBtn.focus();
              } catch (_) {
              }
            }
          }
        }, 0);
      }
    }
    function closeDrawer(opts) {
      if (store.isCleaned()) return;
      const restoreFocus = Boolean(opts && opts.restoreFocus);
      suppressClickUntil = 0;
      ui.closeAllModals({ silentNotice: true });
      ui.closeHelpPopover();
      state.open = false;
      rootEl.classList.remove("is-open");
      savePanelState(state);
      applyPanelSizeVars();
      applyRelativePosition();
      schedulePillTuck();
      if (restoreFocus && typeof pill.focus === "function") {
        try {
          pill.focus({ preventScroll: true });
        } catch (e) {
          try {
            pill.focus();
          } catch (_) {
          }
        }
      }
    }
    function endDrag(ev) {
      if (!isDragging) return;
      isDragging = false;
      pill.classList.remove("is-dragging");
      suppressClickUntil = Date.now() + 350;
      if (moved) {
        savePanelState(state);
        schedulePillTuck();
      } else if (isPillTucked) {
        untuckPill();
        schedulePillTuck();
      } else {
        openDrawer();
      }
      try {
        pill.releasePointerCapture(ev.pointerId);
      } catch (e) {
      }
    }
    pill.addEventListener("pointerup", endDrag);
    pill.addEventListener("pointercancel", function() {
      isDragging = false;
      pill.classList.remove("is-dragging");
      schedulePillTuck();
    });
    pill.addEventListener("click", function() {
      if (Date.now() < suppressClickUntil) return;
      if (isPillTucked) {
        untuckPill();
        schedulePillTuck();
        return;
      }
      if (!state.open) openDrawer({ focusDrawer: true });
    });
    pill.addEventListener("keydown", function(ev) {
      if (!ev || ev.repeat) return;
      const isActivate = ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar" || ev.code === "Enter" || ev.code === "NumpadEnter";
      if (!isActivate) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (isPillTucked) {
        untuckPill();
        schedulePillTuck();
        return;
      }
      if (!state.open) openDrawer({ focusDrawer: true });
    });
    closeBtn.addEventListener("click", function() {
      closeDrawer();
    });
    function handleOutsideHelpClick(ev) {
      if (!ui.hasActiveHelpTopic()) return;
      const target = ev && ev.target;
      if (target && (helpPopover.contains(target) || target.closest && target.closest(".yd-help-btn"))) {
        return;
      }
      ui.closeHelpPopover();
    }
    function handlePanelEsc(ev) {
      if (!ev || ev.key !== "Escape") return;
      if (ui.closeTopModalOnEsc()) {
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      if (state.open && rootEl.contains(hd.activeElement)) {
        closeDrawer({ restoreFocus: true });
        ev.preventDefault();
        ev.stopPropagation();
      }
    }
    const PANEL_SCROLL_CLASSES = ["yd-body", "yd-scheme-editor-body", "yd-modal-body", "yd-floor-list", "yd-help-popover", "yd-mem-preview-pre", "yd-rx-test-output"];
    const scrollResetTargets = /* @__PURE__ */ new Set();
    function markElementScrolling(el) {
      if (!el || !el.classList || store.isCleaned()) return;
      if (el.__ydScrollTimer) clearTimeout(el.__ydScrollTimer);
      el.classList.add("is-scrolling");
      scrollResetTargets.add(el);
      el.__ydScrollTimer = setTimeout(function() {
        el.__ydScrollTimer = null;
        scrollResetTargets.delete(el);
        if (el.classList) el.classList.remove("is-scrolling");
      }, 900);
    }
    function clearAllScrollTimers() {
      scrollResetTargets.forEach(function(el) {
        if (el && el.__ydScrollTimer) {
          clearTimeout(el.__ydScrollTimer);
          el.__ydScrollTimer = null;
        }
        if (el && el.classList) el.classList.remove("is-scrolling");
      });
      scrollResetTargets.clear();
    }
    function handleBodyScroll() {
      if (ui.hasActiveHelpTopic()) ui.closeHelpPopover();
    }
    function handlePanelScrollCapture(ev) {
      const target = ev && ev.target;
      if (!target || !target.classList) return;
      if (target === body) handleBodyScroll();
      if (PANEL_SCROLL_CLASSES.some(function(cls) {
        return target.classList.contains(cls);
      })) {
        markElementScrolling(target);
      }
    }
    function handleCardScrollCapture(ev) {
      const target = ev && ev.target;
      if (!target || !target.classList) return;
      if (target.classList.contains("yd-think-body") || target.classList.contains("custom-yd-think-body") || target.classList.contains("yd-recap-body") || target.classList.contains("custom-yd-recap-body")) {
        markElementScrolling(target);
      }
    }
    hd.addEventListener("click", handleOutsideHelpClick);
    hd.addEventListener("scroll", handleCardScrollCapture, { passive: true, capture: true });
    hw.addEventListener("keydown", handlePanelEsc);
    rootEl.addEventListener("scroll", handlePanelScrollCapture, { passive: true, capture: true });
    let isSaving = false;
    saveBtn.addEventListener("click", async function() {
      if (isSaving || store.isCleaned()) return;
      const api = resolvePresetApi();
      if (!api || !api.replacePreset || !api.getLoadedPresetName) {
        ui.showToast("当前环境不支持保存预设");
        return;
      }
      const name = api.getLoadedPresetName();
      if (!name) {
        ui.showToast("未获取到当前预设名");
        return;
      }
      isSaving = true;
      saveBtn.disabled = true;
      saveBtn.textContent = "保存中…";
      beginSelfUpdate();
      try {
        const cur = api.getPreset("in_use");
        await api.replacePreset(name, cur);
        if (!store.isCleaned()) {
          syncSaveButtonDirty(cur, name, api, true);
          ui.showToast("已保存至酒馆预设：" + name);
        }
      } catch (err) {
        if (!store.isCleaned()) ui.showToast("保存预设失败：" + (err && err.message ? err.message : String(err)));
      } finally {
        endSelfUpdate();
        isSaving = false;
        saveBtn.disabled = false;
        saveBtn.textContent = "保存预设";
      }
    });
    function handleResize() {
      applyPanelSizeVars();
      applyRelativePosition();
      if (isPillTucked) {
        tuckPillNow();
      } else {
        schedulePillTuck();
      }
    }
    hw.addEventListener("resize", handleResize);
    if (hw.visualViewport) {
      hw.visualViewport.addEventListener("resize", handleResize);
    }
    const themeObs = typeof MutationObserver !== "undefined" ? new MutationObserver(scheduleHostColorSync) : null;
    if (themeObs) {
      themeObs.observe(hd.body, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
      themeObs.observe(hd.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    }
    function cleanupPanel() {
      if (store.isCleaned()) return;
      store.markCleaned();
      clearPillTuckTimer();
      if (themeSyncRaf && cancelRafFn) {
        cancelRafFn(themeSyncRaf);
        themeSyncRaf = 0;
      }
      if (enhanceRaf && cancelRafFn) {
        cancelRafFn(enhanceRaf);
        enhanceRaf = 0;
      }
      pendingEnhanceFull = false;
      pendingEnhanceIds.clear();
      untuckPill();
      ui.closeAllModals();
      ui.closeHelpPopover();
      ui.resetToastOnCleanup();
      if (schemeDrawer) schemeDrawer.resetView();
      resetTabViews();
      const cleanupEventsApi = resolveHostEventsApi();
      if (cleanupEventsApi && typeof cleanupEventsApi.eventClearAll === "function") {
        try {
          cleanupEventsApi.eventClearAll();
        } catch (e) {
        }
      }
      eventSubscriptions.forEach(function(entry) {
        if (!entry) return;
        if (cleanupEventsApi && typeof cleanupEventsApi.eventRemoveListener === "function" && entry.eventName && entry.handler) {
          try {
            cleanupEventsApi.eventRemoveListener(entry.eventName, entry.handler);
          } catch (e) {
          }
        }
        if (entry.sub && typeof entry.sub.stop === "function") {
          try {
            entry.sub.stop();
          } catch (e) {
          }
        }
      });
      eventSubscriptions.length = 0;
      hw.removeEventListener("resize", handleResize);
      if (hw.visualViewport) {
        hw.visualViewport.removeEventListener("resize", handleResize);
      }
      hd.removeEventListener("click", handleOutsideHelpClick);
      hd.removeEventListener("scroll", handleCardScrollCapture, true);
      hw.removeEventListener("keydown", handlePanelEsc);
      rootEl.removeEventListener("scroll", handlePanelScrollCapture, true);
      clearAllScrollTimers();
      window.removeEventListener("pagehide", cleanupPanel);
      if (themeObs) themeObs.disconnect();
      const el = hd.getElementById(ROOT_EL_ID);
      if (el) el.remove();
      const st = hd.getElementById(STYLE_EL_ID);
      if (st) st.remove();
      const cst = hd.getElementById(CARD_STYLE_EL_ID);
      if (cst) cst.remove();
      const rootDocStyle = hd.documentElement && hd.documentElement.style;
      if (rootDocStyle) {
        CARD_TOKEN_NAMES.forEach(function(name) {
          rootDocStyle.removeProperty(name);
        });
      }
      if (hd.documentElement && typeof hd.documentElement.removeAttribute === "function") {
        CARD_FOLD_ROOT_KEYS.forEach(function(key) {
          hd.documentElement.removeAttribute("data-yd-fold-" + key);
        });
      }
      if (hw && hw.__ydPanelCleanup === cleanupPanel) {
        try {
          delete hw.__ydPanelCleanup;
        } catch (e) {
          hw.__ydPanelCleanup = void 0;
        }
      }
    }
    if (hw) hw.__ydPanelCleanup = cleanupPanel;
    const initialChatState = resolveActiveChatId();
    lastKnownChatId = initialChatState.known ? initialChatState.chatId : null;
    const eventsApi = resolveHostEventsApi();
    const hwEvents = eventsApi ? eventsApi.eventOn : null;
    const tev = eventsApi ? eventsApi.tavernEvents : null;
    function registerHostEvent(eventName, handler, eventOnFn) {
      const fn = eventOnFn || hwEvents;
      if (typeof fn !== "function" || !eventName || typeof handler !== "function") return null;
      const sub = fn(eventName, handler);
      eventSubscriptions.push({ eventName, handler, sub: sub || null });
      return sub || null;
    }
    if (hwEvents && tev && tev.PRESET_CHANGED) {
      registerHostEvent(tev.PRESET_CHANGED, function(evData) {
        if (evData && typeof evData === "object" && evData.apiId && evData.apiId !== "openai") return;
        if (!store.isCleaned() && !store.isSelfUpdating()) renderFromPreset({ preserveScroll: true, reposition: false });
      });
    }
    if (hwEvents && tev) {
      ["PRESET_RENAMED", "PRESET_DELETED"].forEach(function(evName) {
        if (!tev[evName]) return;
        registerHostEvent(tev[evName], function() {
          if (store.isCleaned() || store.isSelfUpdating()) return;
          lastLoadedPresetName = "";
          lastSavedPresetKey = "";
          renderFromPreset({ preserveScroll: true, reposition: false });
        });
      });
      if (tev.MORE_MESSAGES_LOADED) {
        registerHostEvent(tev.MORE_MESSAGES_LOADED, function() {
          if (!store.isCleaned()) scheduleCardEnhance(null);
        });
      }
      registerHostEvent("TH_REQUEST_RENDER_MESSAGE", function(evArg) {
        if (store.isCleaned()) return;
        const numericId = typeof evArg === "number" && isFinite(evArg) && evArg >= 0 ? Math.floor(evArg) : null;
        scheduleCardEnhance(numericId);
      });
      [
        "CHAT_CHANGED",
        "MESSAGE_RECEIVED",
        "MESSAGE_UPDATED",
        "MESSAGE_EDITED",
        "MESSAGE_DELETED",
        "MESSAGE_SWIPED",
        "USER_MESSAGE_RENDERED",
        "CHARACTER_MESSAGE_RENDERED"
      ].forEach(function(evName) {
        if (!tev[evName]) return;
        registerHostEvent(tev[evName], function(evArg, evSourceType) {
          const isIgnoredMsgReceived = evName === "MESSAGE_RECEIVED" && (evSourceType === "extension" || evSourceType === "first_message");
          const numericId = typeof evArg === "number" && isFinite(evArg) && evArg >= 0 ? Math.floor(evArg) : null;
          if (!store.isCleaned() && !isIgnoredMsgReceived && evName === "MESSAGE_RECEIVED") {
            queueNotesSettlement(numericId);
            if (isHostGenerating()) {
              store.runtime.pendingAutoVolumeAfterGen = true;
            } else {
              store.runtime.pendingAutoVolumeAfterGen = false;
              queueAutoVolumeCheck();
            }
          }
          if (evName === "CHAT_CHANGED" && !store.isCleaned()) {
            const curChat = resolveActiveChatId();
            const argChatId = typeof evArg === "string" && evArg.trim() ? evArg.trim() : null;
            const nextChatId = argChatId !== null ? argChatId : curChat.known ? curChat.chatId : null;
            const isSameChat = Boolean(nextChatId && lastKnownChatId && nextChatId === lastKnownChatId);
            if (nextChatId !== null || curChat.known) {
              lastKnownChatId = nextChatId;
            }
            if (!isSameChat) {
              store.runtime.pendingNotesGen = null;
              store.runtime.pendingAutoVolumeAfterGen = false;
              store.runtime.lastSettledNoteMsgKey = "";
              syncNotesPromptForActiveChat();
              if (memoryTab && typeof memoryTab.handleChatChanged === "function") {
                memoryTab.handleChatChanged();
              }
            }
            scheduleCardEnhance(null);
          } else if (!store.isCleaned() && (evName === "USER_MESSAGE_RENDERED" || evName === "CHARACTER_MESSAGE_RENDERED" || evName === "MESSAGE_UPDATED" || evName === "MESSAGE_EDITED" || evName === "MESSAGE_SWIPED")) {
            scheduleCardEnhance(numericId);
          }
          const isRenderEv = evName === "USER_MESSAGE_RENDERED" || evName === "CHARACTER_MESSAGE_RENDERED";
          if (!store.isCleaned() && !isRenderEv && (evName === "CHAT_CHANGED" || !store.isSelfUpdating()) && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
            memoryTab.refreshMemoryTab();
          }
        });
      });
    }
    if (hwEvents && tev && tev.GENERATION_ENDED) {
      registerHostEvent(tev.GENERATION_ENDED, function() {
        if (store.isCleaned() || !store.runtime.pendingAutoVolumeAfterGen) return;
        store.runtime.pendingAutoVolumeAfterGen = false;
        queueAutoVolumeCheck();
      });
    }
    if (hwEvents && tev && tev.GENERATION_STARTED) {
      registerHostEvent(tev.GENERATION_STARTED, function(type, _options, dryRun) {
        if (store.isCleaned() || dryRun === true || type === "quiet") return;
        const enabled = isLiveNotesEnabled();
        const loaded = readChatNotesStoreSafe();
        if (!loaded.ok || !loaded.sessionOpen) {
          store.runtime.pendingNotesGen = null;
          return;
        }
        if (enabled) {
          const rendered = renderNotesModuleBlock(loaded.store);
          store.runtime.pendingNotesGen = { chatId: loaded.chatId, sentFloorIds: rendered.sentFloorIds };
        } else {
          store.runtime.pendingNotesGen = null;
        }
        return syncNotesPromptForActiveChat();
      });
    }
    const scriptBtnApi = resolveScriptButtonsApi();
    if (scriptBtnApi.appendInexistentScriptButtons) {
      try {
        scriptBtnApi.appendInexistentScriptButtons([{ name: "生成总结", visible: true }]);
      } catch (e) {
      }
    }
    if (scriptBtnApi.eventOn && scriptBtnApi.getButtonEvent) {
      try {
        const btnEventName = scriptBtnApi.getButtonEvent("生成总结");
        registerHostEvent(btnEventName, function() {
          if (store.isCleaned() || !memoryTab || typeof memoryTab.openGenerateVolumeDialog !== "function") return;
          memoryTab.openGenerateVolumeDialog(null);
        }, scriptBtnApi.eventOn);
      } catch (e) {
      }
    }
    window.addEventListener("pagehide", cleanupPanel);
    syncHostColors();
    enhanceSceneCards2();
    enhanceNotesCards2();
    enhanceMemoryCards2();
    enhanceFoldableCards2();
    enhanceOptionsCards2();
    schedulePillTuck();
    renderFromPreset({ preserveScroll: false, reposition: true }).then(function() {
      if (!store.isCleaned() && state.open) maybeShowReleaseNotice();
    });
    runInitialUpdateCheck();
    return { refresh: renderFromPreset, cleanup: cleanupPanel };
  }
  var __ydGlobal = typeof globalThis !== "undefined" ? globalThis : null;
  if (__ydGlobal) {
    __ydGlobal.__YD_CORE_ENGINE__ = CoreEngine;
  }
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    const start = function() {
      mountPanel();
    };
    if (typeof window.$ === "function") {
      window.$(start);
    } else if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start);
    } else {
      start();
    }
  }
  return __toCommonJS(main_exports);
})();
if (typeof module !== "undefined" && module.exports && typeof __YD_PANEL_BUNDLE__ !== "undefined") {
  module.exports = __YD_PANEL_BUNDLE__.CoreEngine;
}
