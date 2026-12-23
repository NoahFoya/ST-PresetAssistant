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
    const listeners = /* @__PURE__ */ new Set();
    const runtime = {
      cleaned: false,
      selfUpdateCount: 0,
      autoVolumeRunning: false,
      pendingNotesGen: null,
      lastSettledNoteMsgKey: "",
      lastSavedPresetKey: "",
      lastLoadedPresetName: ""
    };
    const ui = initialState && typeof initialState === "object" ? initialState : {};
    function notify(topic) {
      listeners.forEach(function(fn) {
        try {
          fn(topic, snapshot());
        } catch (e) {
        }
      });
    }
    function snapshot() {
      return {
        cleaned: runtime.cleaned,
        selfUpdateCount: runtime.selfUpdateCount,
        autoVolumeRunning: runtime.autoVolumeRunning,
        open: Boolean(ui.open),
        activeTab: ui.activeTab || "preset"
      };
    }
    return {
      ui,
      runtime,
      isCleaned: function() {
        return runtime.cleaned;
      },
      markCleaned: function() {
        if (runtime.cleaned) return;
        runtime.cleaned = true;
        notify("lifecycle");
      },
      beginSelfUpdate: function() {
        runtime.selfUpdateCount += 1;
        notify("selfUpdate");
      },
      endSelfUpdate: function() {
        runtime.selfUpdateCount = Math.max(0, runtime.selfUpdateCount - 1);
        notify("selfUpdate");
      },
      isSelfUpdating: function() {
        return runtime.selfUpdateCount > 0;
      },
      getSelfUpdateCount: function() {
        return runtime.selfUpdateCount;
      },
      setAutoVolumeRunning: function(flag) {
        runtime.autoVolumeRunning = Boolean(flag);
        notify("autoVolume");
      },
      isAutoVolumeRunning: function() {
        return runtime.autoVolumeRunning;
      },
      subscribe: function(fn) {
        if (typeof fn !== "function") return function() {
        };
        listeners.add(fn);
        return function() {
          listeners.delete(fn);
        };
      },
      dispose: function() {
        listeners.clear();
      }
    };
  }

  // raw_data_cache/ui/panel/app/queues.js
  function createBackgroundQueues(store) {
    let volumeOpQueue = Promise.resolve();
    let notesQueue = Promise.resolve();
    let draftSanitizeQueue = Promise.resolve();
    function runVolumeOp(taskFn) {
      const run = volumeOpQueue.then(async function() {
        if (store.isCleaned()) return { ok: false, error: "面板已关闭，操作已取消" };
        return taskFn();
      });
      volumeOpQueue = run.catch(function() {
      });
      return run;
    }
    function enqueueNotes(taskFn) {
      notesQueue = notesQueue.then(async function() {
        if (store.isCleaned()) return;
        return taskFn();
      }).catch(function() {
      });
      return notesQueue;
    }
    function enqueueDraft(taskFn) {
      draftSanitizeQueue = draftSanitizeQueue.then(async function() {
        if (store.isCleaned()) return;
        return taskFn();
      }).catch(function() {
      });
      return draftSanitizeQueue;
    }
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
      enqueueDraft,
      runAutoVolume
    };
  }

  // raw_data_cache/ui/panel/app/scene_enhancers.js
  function enhanceSceneCards(hd) {
    if (!hd || typeof hd.querySelectorAll !== "function") return;
    const nodes = hd.querySelectorAll("#chat .yd-scene-card .yd-scene-text, #chat .custom-yd-scene-card .custom-yd-scene-text");
    if (!nodes || !nodes.length) return;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (!el || el.getAttribute && el.getAttribute("data-yd-scene-enhanced") === "1") continue;
      if (el.setAttribute) el.setAttribute("data-yd-scene-enhanced", "1");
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
  function enhanceNotesCards(hd) {
    if (!hd || typeof hd.querySelectorAll !== "function") return;
    const nodes = hd.querySelectorAll("#chat .yd-notes-box .yd-notes-body li, #chat .yd-notes-box .yd-notes-body p, #chat .custom-yd-notes-box .custom-yd-notes-body li, #chat .custom-yd-notes-box .custom-yd-notes-body p");
    if (!nodes || !nodes.length) return;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (!el || el.getAttribute && el.getAttribute("data-yd-note-op-enhanced") === "1") continue;
      const raw = String(el.textContent || "").trim();
      const m = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (!m) continue;
      const parts = String(m[1] || "").split(/[|｜]/).map(function(s) {
        return s.trim();
      });
      const action = parts[0] || "";
      if (action !== "新增" && action !== "修改" && action !== "删除" && action !== "归档") continue;
      if (el.setAttribute) el.setAttribute("data-yd-note-op-enhanced", "1");
      el.innerHTML = "";
      const tag = hd.createElement("span");
      tag.className = "yd-note-op-tag" + (action === "归档" || action === "删除" ? " is-archive" : "");
      tag.textContent = parts.join(" · ");
      const txt = hd.createElement("span");
      txt.className = "yd-note-op-text";
      txt.textContent = String(m[2] || "").trim();
      el.appendChild(tag);
      if (txt.textContent) el.appendChild(txt);
    }
  }

  // raw_data_cache/ui/panel/core/constants.js
  var PRESET_VERSION = "2.0.0";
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
      "三层记忆系统重构：「记忆」页签拆分为笔记 / 摘要 / 总结 / 设置四子页签，笔记改为无分类编号楼层（#1/#2…），总结改为独立楼层并支持「生成总结」与自动总结。",
      "方案管理重构：切换下拉框仅加载草稿，点击「应用」才写入预设；功能方案按预设分组排序，支持「保持预设设置 / 不启用 / 使用勾选项」；参数方案统一为简洁表单行并全量保存 13 项参数。",
      "面板与正则精简：移除高频套话禁词清洗、「美化渲染楼层」开关与旧全文总结任务，内置正则精简至 19 条（默认启用 16 条），升级前请重新导入 V2.0.0 预设。"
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
  var RENDER_MODULE_IDS = ["yd_writing_spec_render", "yd_add_settings_render", "yd_exec_rules_render"];
  var DEFAULT_EXPANDED_PRESET_CATEGORY = "core_settings";
  var DEFAULT_CORE_TASK_ID = "yd_task_continue";
  var DEFAULT_CORE_TASK_SPEC = {
    enableRenders: true,
    oneShot: false,
    pillTone: "default",
    pillHint: "",
    summaryText: "",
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
      summaryText: "剧情讨论（暂缓汇总）",
      warn: true,
      toastMsg: "已开启「剧情讨论」（暂停剧情推进与格式汇总，保留聊天历史与已有总结）"
    },
    yd_task_idle: {
      enableRenders: false,
      oneShot: false,
      pillTone: "warn",
      pillHint: "空载模式中",
      summaryText: "空载模式（暂缓汇总）",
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
      groups: ["视角", "文风", "节奏", "篇幅", "写作规范", "描写侧重", "描写增强", "NSFW倾向", "NSFW增强"]
    },
    {
      key: "additional",
      title: "附加设定",
      groups: ["剧情倾向", "性格倾向", "NSFW设定"]
    },
    {
      key: "execution",
      title: "执行规则",
      groups: ["输入处理", "代写边界", "前置思考", "主思考", "格式要求"]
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
    "核心任务": "core_task"
  };
  var HELP_TOPICS = {
    ai_persona: [
      { k: "本组功能", v: "可选的写作搭档语气，默认关闭；不开也能正常写故事，其余功能照常生效。" },
      { k: "使用规则", v: "单选且可关闭；全部关闭时由无额外修饰的默认助手承接。" }
    ],
    core_rules: [
      { k: "本组功能", v: "设定互动模式，决定由玩家固定扮演主角，还是由 AI 统筹扮演故事中的全部角色。" },
      { k: "跨组联动", v: "单选且必选一项；切换至「故事模式」时自动隐藏「代写边界」，并同步切换「主思考」的对应条目。" }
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
      { k: "本组功能", v: "设定单次回复的正文参考字数区间。" },
      { k: "收束规则", v: "单选且可关闭；到达需要玩家表态或抉择的节点时按规则停笔，不强行凑足字数。" }
    ],
    writing_spec: [
      { k: "本组功能", v: "设定时代用词一致性、对白引号与分段规范，以及对套话和复述的限制程度。" },
      { k: "使用说明", v: "单选且可关闭；「标准」执行完整约束，「宽松」放开句式与修辞限制，关闭则不注入该项规范。" }
    ],
    focus: [
      { k: "本组功能", v: "设定本轮正文的主要描写重心（均衡、对话、动作、外貌、心理或环境）。" },
      { k: "与描写增强区别", v: "单选且可关闭；本组决定整段主笔墨分配，局部补充细节由下方「描写增强」控制。" }
    ],
    desc_addon: [
      { k: "本组功能", v: "在现有文风与描写侧重之上叠加局部细节要求，仅在贴合当前场景的片段触发。" },
      { k: "使用规则", v: "支持多选或全部关闭；按当前场景需要勾选，同时开启过多会增加描写密度。" }
    ],
    nsfw_bias: [
      { k: "本组功能", v: "决定写NSFW场景时笔墨优先落在哪类细节上：中性向均衡呈现，男性向偏重体态神情与动作张力，女性向偏重切肤体感与心绪起伏。" },
      { k: "设定优先", v: "单选且可关闭；只调整描写重心，不预设主被动关系。" }
    ],
    nsfw_addon: [
      { k: "本组功能", v: "给NSFW场景增添表现效果：可按需启用漫画风拟声词与台词、夸张生理反应，或在场景中暂不顾忌体力极限放开写、事后再算真实余波。" },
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
    think_pre: [
      { k: "本组功能", v: "针对性约束常见生成偏差：防止偷看剧本与无原则让步（防谄媚读心）、保障群像互动自然（群像演绎）、校准同人卡边界与已改写设定（同人设定校准）。" },
      { k: "使用规则", v: "支持多选或全部关闭；即使关闭「主思考」，本组仍独立生效。" }
    ],
    think_main: [
      { k: "本组功能", v: "控制模型落笔前的构思深度与方式：轻量推演梳理节奏，深度推演校准见闻与代价，多轮复审反复核查偏离，角色代入推演分别体会主要人物意图。" },
      { k: "显示开关", v: "单选且可关闭；仅控制推理方法，是否在正文前输出思考过程由「输出思考面板」控制。" }
    ],
    format_spec: [
      { k: "本组功能", v: "控制正文前后附带输出的结构化格式块（<draft> 思考草稿、<scene> 场景状态栏、<options> 剧情选项）及兼容外部格式规则。" },
      { k: "联动与方案", v: "支持多选或全部关闭；生成标签可在「正则」页美化或隐藏，切换或保存功能方案时会一并记录。" }
    ],
    core_task: [
      { k: "本组功能", v: "决定发送后本轮执行的核心指令：正常续写故事、暂停剧情商讨大纲与设定，或进入空载模式。" },
      { k: "切换机制", v: "单选且必选一项；切换其他任务时暂缓常规写作规则并保留原开关，切回「续写故事」后恢复；剧情讨论保留聊天历史与已有总结，空载模式暂停笔记注入与自动总结。" }
    ],
    profiles: [
      { k: "存储位置", v: "方案跨预设通用，与当前预设解耦；切换下拉框仅加载到编辑器，点击「应用」才会写入当前预设。" },
      { k: "完整覆盖", v: "参数方案保存全部 13 项模型参数，点击「应用」时完整写入当前预设。" }
    ],
    feature_profiles: [
      { k: "存储位置", v: "方案跨预设通用，与当前预设解耦；切换下拉框仅加载到编辑器，点击「应用」才会写入当前预设。" },
      { k: "局部覆盖", v: "单选组支持「保持预设设置 / 不启用（非必选组）/ 具体选项」，多选组支持「保持预设设置 / 不启用 / 使用勾选项」；「主思考」按档位自动匹配当前模式，「代写边界」仅在角色扮演生效。" }
    ],
    budget: [
      { k: "本组功能", v: "配置 API 层的模型原生思考深度、单次最大输出上限（Token）、上下文窗口长度，以及原生思考与流式输出开关。" },
      { k: "额度说明", v: "原生思考过程会消耗单次最大输出 Token 额度；调高思考深度时需相应预留足够输出上限。" }
    ],
    sampling: [
      { k: "本组功能", v: "调节模型采样的随机发散度（Temperature）与候选词概率截断范围（Top-P）。" },
      { k: "使用说明", v: "一般可直接使用方案抽屉中的参数方案预设值，按实际输出表现再做微调。" }
    ],
    advanced: [
      { k: "本组功能", v: "配置次级采样截断（Top-K / Min-P / Top-A）与重复词惩罚参数（频率 / 存在 / 重复惩罚）。" },
      { k: "报错处理", v: "部分接口不支持惩罚或次级采样参数并报 400 错误时，点击标题右侧可一键清零惩罚项。" }
    ],
    regex_beautify: [
      { k: "本组功能", v: "将正文中的结构化标签在聊天界面渲染为折叠面板、信息卡片或交互选项。" },
      { k: "作用边界", v: "只改界面显示，不改聊天记录；5 张静态卡片全楼层生效，剧情选项固定只显示最近 2 层，先于隐藏规则执行。" }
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
      { k: "本组功能", v: "存放双端完结标记清理规则，以及第三方扩展或用户新建正则。" },
      { k: "维护操作", v: "支持逐条开关、编辑参数或删除。" }
    ],
    memory_panel: [
      { k: "设置页", v: "统一开关「启用笔记 / 启用摘要 / 启用总结 / 启用自动总结」，并配置「记忆分层楼层」（留出最近原文并同步 #18/#19）与「自动总结间隔」。" },
      { k: "笔记", v: "会话内独立编号的笔记楼层（#1、#2…），支持多行自由内容与玩家侧归档（归档内容对 AI 不可见）；开启后仅在「续写故事」时附带发送。" },
      { k: "摘要", v: "随 AI 回复写入聊天楼层（<summary>）；列表仅展示未归卷楼层。" },
      { k: "总结", v: "以独立总结楼层（<recap>）插在区间之后并隐藏原楼层；生成时参考全部已有总结。" }
    ]
  };
  var ITEM_TOOLTIPS = {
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
    yd_task_idle: "本轮暂停故事续写以及叙事、附加设定、格式规范、笔记注入与自动总结，按玩家当前指令直接执行。"
  };
  var PARAM_TOOLTIPS = {
    effort: {
      min: "启用最低档 API 原生思考投入，响应耗时最短，推理深度最浅。",
      auto: "由接口或模型自行决定 API 原生思考投入深度。",
      low: "启用低档 API 原生思考投入，耗时与输出 Token 消耗较低。",
      medium: "启用中档 API 原生思考投入，在响应耗时与推理深度间取中间值。",
      high: "启用高档 API 原生思考投入，分配更多推理步骤与 Token 额度。",
      max: "启用最高档 API 原生思考投入，分配上限级推理额度，响应耗时最长。"
    },
    switches: {
      request_thoughts: "控制是否请求接口返回模型原生推理过程，与预设正文前的 draft 思考面板相互独立。",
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
      frequency_penalty: "按词频施加惩罚：同一词在上下文中出现次数越多，再次生成的概率越低（仅部分接口支持，默认 0）。",
      presence_penalty: "按是否出现过施加惩罚：对已出现过的词统一降权以增加新词出现概率（仅部分接口支持，默认 0）。",
      repetition_penalty: "对重复词句按倍率降低生成概率，默认 1.0 表示不施加额外惩罚。"
    }
  };
  var REGEX_TOOLTIPS = {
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
      id: "gemini_flash",
      label: "Gemini-Flash",
      badge: "max",
      settings: {
        reasoning_effort: "max",
        max_completion_tokens: 32768,
        max_context: 2e6,
        temperature: 1,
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
      id: "gemini_pro",
      label: "Gemini-Pro",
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
      id: "claude",
      label: "Claude",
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
      id: "deepseek_flash",
      label: "DeepSeek-Flash",
      badge: "max",
      settings: {
        reasoning_effort: "max",
        max_completion_tokens: 16384,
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
      id: "deepseek_pro",
      label: "DeepSeek-Pro",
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
      id: "gpt",
      label: "GPT",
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
      id: "grok",
      label: "Grok",
      badge: "max",
      settings: {
        reasoning_effort: "max",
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
        "篇幅": ["yd_length_medium"],
        "写作规范": ["yd_writing_spec_general"],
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
        "前置思考": [],
        "主思考": ["yd_cot_light"]
      }
    },
    {
      id: "romance",
      label: "暧昧拉扯",
      snapshot: {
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
        "前置思考": ["yd_cot_knowledge"],
        "主思考": ["yd_cot_heavy"]
      }
    },
    {
      id: "smut",
      label: "肉文",
      snapshot: {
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
        "前置思考": [],
        "主思考": ["yd_cot_light"]
      }
    },
    {
      id: "doujin",
      label: "本子风",
      snapshot: {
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
        "前置思考": [],
        "主思考": ["yd_cot_light"]
      }
    },
    {
      id: "fanfic",
      label: "同人",
      snapshot: {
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
        "前置思考": ["yd_cot_fanfic_check", "yd_cot_knowledge"],
        "主思考": ["yd_cot_role_immersion"]
      }
    },
    {
      id: "web_novel",
      label: "爽文",
      snapshot: {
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
        "前置思考": [],
        "主思考": ["yd_cot_light"]
      }
    },
    {
      id: "ensemble",
      label: "群像",
      snapshot: {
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
        "前置思考": ["yd_cot_knowledge", "yd_cot_multi_char"],
        "主思考": ["yd_cot_review"]
      }
    },
    {
      id: "classical",
      label: "古风",
      snapshot: {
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
        "前置思考": ["yd_cot_knowledge"],
        "主思考": ["yd_cot_role_immersion"]
      }
    }
  ];
  var REGEX_HIDE_PREFIX = "[隐藏]";
  var REGEX_BEAUTIFY_PREFIX = "[美化]";
  var REGEX_CLEANER_PREFIX = "[历史清洗]";
  var NEAR_SUMMARY_REGEX_ID = "b2c3d4e5-2114-4e8a-9b10-111122220014";
  var NEAR_SUMMARY_REGEX_NAME = "[历史清洗] 近层不发摘要小结";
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
  var DEFAULT_RECENT_RAW_FLOORS = 10;
  var MAX_RECENT_RAW_FLOORS = 200;
  var DEFAULT_AUTO_VOLUME_ENABLED = false;
  var DEFAULT_VOLUME_BATCH_SIZE = 20;
  var MIN_VOLUME_BATCH_SIZE = 1;
  var MAX_VOLUME_BATCH_SIZE = 500;
  var VOLUME_MSG_NAME = "分卷总结";
  var VOLUME_EXTRA_KEY = "yd_volume";
  var VOLUME_COVER_EXTRA_KEY = "yd_volume_id";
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
  var REGEX_SUBSTITUTE_OPTIONS = [
    { value: 0, label: "不展开 (0)" },
    { value: 1, label: "按原值展开 (1)" },
    { value: 2, label: "转义后展开 (2)" }
  ];
  var REQUIRED_SINGLE_GROUPS = {
    "核心规则": true,
    "核心任务": true
  };
  var FACTORY_BASELINE = {"prompts":[["main",1],["yd_vars_init",1],["yd_persona_lingyin",0],["yd_persona_lilith",0],["yd_persona_ark",0],["yd_persona_dafeiyu",0],["yd_core_rules_roleplay",1],["yd_core_rules_story",0],["story_setting_open",1],["worldInfoBefore",1],["personaDescription",1],["charDescription",1],["charPersonality",1],["scenario",1],["worldInfoAfter",1],["dialogueExamples",1],["story_setting_close",1],["chat_history_open",1],["chatHistory",1],["chat_history_close",1],["yd_pov_1st",0],["yd_pov_2nd",0],["yd_pov_3rd_limited",1],["yd_pov_omniscient",0],["yd_style_natural",1],["yd_style_light_novel",0],["yd_style_delicate",0],["yd_style_web_brisk",0],["yd_style_light_literature",0],["yd_style_classical",0],["yd_style_western_trans",0],["yd_style_slice_of_life",0],["yd_style_erotica",0],["yd_style_sensual",0],["yd_style_pulp_smut",0],["yd_style_fervor",0],["yd_pace_slow",0],["yd_pace_auto",1],["yd_pace_fast",0],["yd_pace_jump",0],["yd_length_short",0],["yd_length_medium",1],["yd_length_long",0],["yd_writing_spec_general",1],["yd_writing_spec_relaxed",0],["yd_focus_balance",1],["yd_focus_dialogue",0],["yd_focus_action",0],["yd_focus_appearance",0],["yd_focus_psychology",0],["yd_focus_environment",0],["yd_desc_attire",0],["yd_desc_sensory",0],["yd_desc_subtext",0],["yd_desc_climax",0],["yd_nsfw_bias_neutral",1],["yd_nsfw_bias_male",0],["yd_nsfw_bias_female",0],["yd_nsfw_detail_manga_sfx",0],["yd_nsfw_detail_exaggerated",0],["yd_nsfw_detail_nonrealistic",0],["yd_writing_spec_render",1],["yd_add_self_romance",0],["yd_add_dihua",0],["yd_add_shura",0],["yd_add_coincidence",0],["yd_add_comedy",0],["yd_add_innocent",0],["yd_add_yandere",0],["yd_add_tsundere",0],["yd_add_lust",0],["yd_add_corruption",0],["yd_add_ideal_body",0],["yd_add_dirty_talk",0],["yd_add_sex_proactive",0],["yd_add_settings_render",1],["yd_input_continue",1],["yd_input_expand",0],["yd_player_control_strict",0],["yd_player_control_extend",1],["yd_player_control_free",0],["yd_cot_fanfic_check",0],["yd_cot_knowledge",0],["yd_cot_multi_char",0],["yd_cot_light",0],["yd_cot_light_story",0],["yd_cot_heavy",1],["yd_cot_heavy_story",0],["yd_cot_review",0],["yd_cot_review_story",0],["yd_cot_role_immersion",0],["yd_cot_role_immersion_story",0],["yd_feat_output_draft",1],["yd_feat_scene_status",0],["yd_feat_action_options",1],["yd_feat_format_compat",1],["yd_mem_volumes",1],["yd_mem_notes",1],["yd_mem_summary",1],["yd_exec_rules_render",1],["yd_task_continue",1],["yd_task_discuss",0],["yd_task_idle",0]],"settings":{"reasoning_effort":"high","max_completion_tokens":32768,"max_context":2000000,"temperature":1.0,"top_p":1.0,"top_k":0,"min_p":0,"top_a":0,"frequency_penalty":0,"presence_penalty":0,"repetition_penalty":1.0,"request_thoughts":true,"should_stream":true},"regexScripts":[{"id":"b2c3d4e5-2101-4e8a-9b10-111122220001","scriptName":"[美化] 折叠思考面板","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2107-4e8a-9b10-111122220007","scriptName":"[美化] 渲染场景状态栏","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2102-4e8a-9b10-111122220002","scriptName":"[美化] 渲染便笺更新","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2108-4e8a-9b10-111122220008","scriptName":"[美化] 渲染摘要小结","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2109-4e8a-9b10-111122220009","scriptName":"[美化] 渲染分卷总结","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2103-4e8a-9b10-111122220003","scriptName":"[美化] 渲染剧情选项","disabled":false,"minDepth":null,"maxDepth":1,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2121-4e8a-9b10-111122220021","scriptName":"[隐藏] 隐藏剧情选项","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2122-4e8a-9b10-111122220022","scriptName":"[隐藏] 隐藏思考面板","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2123-4e8a-9b10-111122220023","scriptName":"[隐藏] 隐藏场景状态栏","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2124-4e8a-9b10-111122220024","scriptName":"[隐藏] 隐藏便笺更新","disabled":true,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2125-4e8a-9b10-111122220025","scriptName":"[隐藏] 隐藏摘要小结","disabled":true,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2126-4e8a-9b10-111122220026","scriptName":"[隐藏] 隐藏分卷总结","disabled":true,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":false,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2113-4e8a-9b10-111122220013","scriptName":"清理 </ToBeContinue> 标记","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":true,"promptOnly":true,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2105-4e8a-9b10-111122220005","scriptName":"[历史清洗] 过滤思考面板与选项","disabled":false,"minDepth":null,"maxDepth":null,"placement":[1,2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2127-4e8a-9b10-111122220027","scriptName":"[历史清洗] 清理原生思考标签","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2110-4e8a-9b10-111122220010","scriptName":"[历史清洗] 清理场景状态栏","disabled":false,"minDepth":4,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2128-4e8a-9b10-111122220028","scriptName":"[历史清洗] 清理便笺更新","disabled":false,"minDepth":null,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2114-4e8a-9b10-111122220014","scriptName":"[历史清洗] 近层不发摘要小结","disabled":false,"minDepth":0,"maxDepth":9,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0},{"id":"b2c3d4e5-2129-4e8a-9b10-111122220029","scriptName":"[历史清洗] 远层不发正文","disabled":false,"minDepth":10,"maxDepth":null,"placement":[2],"markdownOnly":false,"promptOnly":true,"runOnEdit":true,"substituteRegex":0}]};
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
  function normalizeOptionalDepth(val) {
    if (val === null || val === void 0 || String(val).trim() === "") return null;
    const n = Number(val);
    return isFinite(n) && n >= 0 ? Math.round(n) : null;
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
  function normalizeSubstituteRegex(val) {
    if (val === 1 || val === "1") return 1;
    if (val === 2 || val === "2") return 2;
    return 0;
  }
  function isTavernRegexShape(raw) {
    if (!raw || typeof raw !== "object") return false;
    return "script_name" in raw || "source" in raw || "destination" in raw;
  }
  function normalizeRegexEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.id || "").trim();
    if (isTavernRegexShape(raw)) {
      const dest = raw.destination && typeof raw.destination === "object" ? raw.destination : {};
      return {
        id,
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
        maxDepth: normalizeOptionalDepth(raw.max_depth)
      };
    }
    return {
      id,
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
      maxDepth: normalizeOptionalDepth(raw.maxDepth)
    };
  }
  function mergePresetRegexes(tavernList, presetScripts) {
    const liveById = {};
    const liveByName = {};
    const order = [];
    const liveArr = Array.isArray(tavernList) ? tavernList : [];
    const presetArr = Array.isArray(presetScripts) ? presetScripts : [];
    liveArr.forEach(function(item) {
      const norm = normalizeRegexEntry(item);
      if (!norm) return;
      const entry = { norm, raw: item };
      if (norm.id && !liveById[norm.id]) liveById[norm.id] = entry;
      if (norm.name && !liveByName[norm.name]) liveByName[norm.name] = entry;
      order.push(entry);
    });
    if (presetArr.length > 0) {
      const result = [];
      const used = [];
      presetArr.forEach(function(item) {
        const pNorm = normalizeRegexEntry(item);
        if (!pNorm) return;
        const found = pNorm.id && liveById[pNorm.id] || pNorm.name && liveByName[pNorm.name] || null;
        if (found) {
          const lRaw = found.raw;
          const lNorm = found.norm;
          const hasSource = Boolean(lRaw && "source" in lRaw);
          const hasDest = Boolean(lRaw && "destination" in lRaw);
          const merged = {
            id: lNorm.id || pNorm.id,
            presetId: pNorm.id || "",
            name: lNorm.name || pNorm.name,
            enabled: "enabled" in lRaw ? lNorm.enabled : pNorm.enabled,
            findRegex: "find_regex" in lRaw ? lNorm.findRegex : pNorm.findRegex,
            replaceString: "replace_string" in lRaw ? lNorm.replaceString : pNorm.replaceString,
            trimStrings: "trim_strings" in lRaw ? lNorm.trimStrings : pNorm.trimStrings,
            placement: hasSource ? lNorm.placement : pNorm.placement,
            markdownOnly: hasDest ? lNorm.markdownOnly : pNorm.markdownOnly,
            promptOnly: hasDest ? lNorm.promptOnly : pNorm.promptOnly,
            runOnEdit: "run_on_edit" in lRaw ? lNorm.runOnEdit : pNorm.runOnEdit,
            substituteRegex: pNorm.substituteRegex,
            minDepth: "min_depth" in lRaw ? lNorm.minDepth : pNorm.minDepth,
            maxDepth: "max_depth" in lRaw ? lNorm.maxDepth : pNorm.maxDepth
          };
          if (used.indexOf(found) === -1) used.push(found);
          result.push(merged);
        } else {
          result.push(pNorm);
        }
      });
      order.forEach(function(entry) {
        if (used.indexOf(entry) === -1) result.push(entry.norm);
      });
      return result;
    }
    return order.map(function(entry) {
      return entry.norm;
    });
  }
  function classifyRegexSections(regexList) {
    const safeList = Array.isArray(regexList) ? regexList : [];
    const beautifyItems = [];
    const hideItems = [];
    const cleanerItems = [];
    const otherItems = [];
    safeList.forEach(function(rx) {
      const name = String(rx.name || "").trim();
      const id = String(rx.id || "").trim();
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
      const ids = [];
      [target.id, target.presetId].forEach(function(v) {
        const s = String(v || "").trim();
        if (s && ids.indexOf(s) === -1) ids.push(s);
      });
      return { ids, name: String(target.name || "").trim() };
    }
    const sid = String(target || "").trim();
    return { ids: sid ? [sid] : [], name: "" };
  }
  function findRegexTargetIndices(list, target) {
    const spec = resolveRegexTarget(target);
    const arr = Array.isArray(list) ? list : [];
    const byId = [];
    const byName = [];
    arr.forEach(function(item, idx) {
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
    const enableFlag = Boolean(nextEnabled);
    return list.map(function(item, idx) {
      if (hitIndices.indexOf(idx) !== -1) {
        return Object.assign({}, item, { enabled: enableFlag });
      }
      return item;
    });
  }
  function applyRegexToggleToPreset(preset, target, nextEnabled) {
    if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
    const scripts = preset.extensions.regex_scripts;
    const hitIndices = findRegexTargetIndices(scripts, target);
    if (!hitIndices.length) return false;
    const enableFlag = Boolean(nextEnabled);
    hitIndices.forEach(function(idx) {
      scripts[idx].disabled = !enableFlag;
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
  function parseOptionalDepthField(raw, labelText) {
    const s = raw === null || raw === void 0 ? "" : String(raw).trim();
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
    const trimStrings = Array.isArray(d.trimStrings) ? normalizeTrimStrings(d.trimStrings) : normalizeTrimStrings(String(d.trimStringsText || "").split(/\r?\n/));
    const id = String(existingRx && existingRx.id || d.id || "").trim() || generateRegexUuid();
    const presetId = String(existingRx && existingRx.presetId || d.presetId || id).trim() || id;
    return {
      ok: true,
      data: {
        id,
        presetId,
        name,
        enabled: typeof d.enabled === "boolean" ? d.enabled : true,
        findRegex: parsedRe.normalized,
        replaceString: String(d.replaceString === null || d.replaceString === void 0 ? "" : d.replaceString),
        trimStrings,
        placement,
        markdownOnly,
        promptOnly,
        runOnEdit: typeof d.runOnEdit === "boolean" ? d.runOnEdit : true,
        substituteRegex: normalizeSubstituteRegex(d.substituteRegex),
        minDepth: minRes.value,
        maxDepth: maxRes.value
      }
    };
  }
  function toPresetRegexRecord(data, existingRaw) {
    const id = String(existingRaw && existingRaw.id || data.presetId || data.id || "").trim() || generateRegexUuid();
    return {
      id,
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
      maxDepth: normalizeOptionalDepth(data.maxDepth)
    };
  }
  function toTavernRegexRecord(data, existingRaw) {
    const base = existingRaw && typeof existingRaw === "object" ? Object.assign({}, existingRaw) : {};
    const p = normalizePlacement(data.placement);
    base.id = String(existingRaw && existingRaw.id || data.id || "").trim() || generateRegexUuid();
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
      reasoning: p.indexOf(6) !== -1
    };
    base.destination = {
      display: Boolean(data.markdownOnly),
      prompt: Boolean(data.promptOnly)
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
    let out;
    if (!hitIndices.length) {
      out = list.concat([toTavernRegexRecord(data, null)]);
    } else {
      const primary = hitIndices[0];
      out = [];
      list.forEach(function(item, idx) {
        if (idx === primary) {
          out.push(toTavernRegexRecord(data, item));
        } else if (hitIndices.indexOf(idx) === -1) {
          out.push(item);
        }
      });
    }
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
    } else {
      const primary = hitIndices[0];
      const updated = toPresetRegexRecord(data, scripts[primary]);
      for (let i = scripts.length - 1; i >= 0; i--) {
        if (i === primary) {
          scripts[i] = updated;
        } else if (hitIndices.indexOf(i) !== -1) {
          scripts.splice(i, 1);
        }
      }
    }
    return true;
  }
  function deleteRegexFromTavernList(list, target) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    const hitIndices = findRegexTargetIndices(list, target);
    if (!hitIndices.length) return list.slice();
    return list.filter(function(_item, idx) {
      return hitIndices.indexOf(idx) === -1;
    });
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
        placement: norm.placement.slice(),
        markdownOnly: norm.markdownOnly,
        promptOnly: norm.promptOnly,
        runOnEdit: norm.runOnEdit,
        substituteRegex: norm.substituteRegex,
        minDepth: norm.minDepth,
        maxDepth: norm.maxDepth
      });
    });
    return specs;
  }
  function restoreFactoryRegexRecords(curList, baseline, fallbackList, toRecordFn) {
    const safeCur = Array.isArray(curList) ? curList : [];
    const safeFallback = Array.isArray(fallbackList) ? fallbackList : [];
    const specs = buildFactoryMetaSpecs(baseline);
    const consumed = {};
    const restored = [];
    specs.forEach(function(meta) {
      const target = { id: meta.id, presetId: meta.id, name: meta.name };
      const hitIndices = findRegexTargetIndices(safeCur, target);
      hitIndices.forEach(function(idx) {
        consumed[idx] = true;
      });
      const curRaw = hitIndices.length ? safeCur[hitIndices[0]] : null;
      const fbIndices = !curRaw && safeFallback.length ? findRegexTargetIndices(safeFallback, target) : [];
      const srcRaw = curRaw || (fbIndices.length ? safeFallback[fbIndices[0]] : null);
      if (!srcRaw) return;
      const srcNorm = normalizeRegexEntry(srcRaw);
      if (!srcNorm || !srcNorm.findRegex) return;
      const mergedData = Object.assign({}, srcNorm, {
        id: curRaw && curRaw.id ? String(curRaw.id).trim() : meta.id,
        presetId: meta.id,
        name: meta.name,
        enabled: meta.enabled,
        placement: meta.placement.slice(),
        markdownOnly: meta.markdownOnly,
        promptOnly: meta.promptOnly,
        runOnEdit: meta.runOnEdit,
        substituteRegex: meta.substituteRegex,
        minDepth: meta.minDepth,
        maxDepth: meta.maxDepth
      });
      restored.push(toRecordFn(mergedData, curRaw));
    });
    safeCur.forEach(function(item, idx) {
      if (!consumed[idx]) restored.push(item);
    });
    return restored;
  }
  function restoreFactoryRegexesInTavernList(list, baseline, fallbackList) {
    return restoreFactoryRegexRecords(list, baseline, fallbackList, toTavernRegexRecord);
  }
  function restoreFactoryRegexesInPreset(preset, baseline) {
    if (!preset || typeof preset !== "object") throw new Error("预设对象无效");
    if (!preset.extensions) preset.extensions = {};
    const cur = Array.isArray(preset.extensions.regex_scripts) ? preset.extensions.regex_scripts : [];
    preset.extensions.regex_scripts = restoreFactoryRegexRecords(cur, baseline, null, function(data, curRaw) {
      const keepRaw = curRaw && curRaw.id === (data.presetId || data.id) ? curRaw : null;
      return toPresetRegexRecord(data, keepRaw);
    });
    return true;
  }
  function parseDepthInt(rawDepth, label) {
    const str = String(rawDepth === null || rawDepth === void 0 ? "" : rawDepth).trim();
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
    safeList.forEach(function(rx) {
      if (!rx) return;
      const n = normalizeRegexEntry(rx);
      if (n.id === NEAR_SUMMARY_REGEX_ID || n.presetId === NEAR_SUMMARY_REGEX_ID || n.name === NEAR_SUMMARY_REGEX_NAME) {
        nearRx = n;
      } else if (n.id === FAR_PROSE_REGEX_ID || n.presetId === FAR_PROSE_REGEX_ID || n.name === FAR_PROSE_REGEX_NAME) {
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
      summaryDepth: memoryDepth,
      nearPresent: Boolean(nearRx),
      farPresent: Boolean(farRx),
      tieringEnabled: Boolean(farRx && farRx.enabled || nearRx && nearRx.enabled)
    };
  }
  function applyMemoryDepthToTavernList(list, rawDepth) {
    if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
    const depth = parseDepthInt(rawDepth, "记忆分层楼层");
    const nearTarget = { id: NEAR_SUMMARY_REGEX_ID, presetId: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
    const farTarget = { id: FAR_PROSE_REGEX_ID, presetId: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };
    const nearIdx = findRegexTargetIndices(list, nearTarget);
    const farIdx = findRegexTargetIndices(list, farTarget);
    const farWasEnabled = farIdx.some(function(i) {
      return Boolean(list[i] && list[i].enabled);
    });
    return list.map(function(item, idx) {
      if (!item) return item;
      if (nearIdx.indexOf(idx) !== -1) {
        const nextEnabled = depth === 0 ? false : farWasEnabled ? true : Boolean(item.enabled);
        return Object.assign({}, item, {
          enabled: nextEnabled,
          min_depth: 0,
          max_depth: depth === 0 ? 0 : depth - 1
        });
      }
      if (farIdx.indexOf(idx) !== -1) {
        return Object.assign({}, item, {
          min_depth: depth,
          max_depth: null
        });
      }
      return item;
    });
  }
  function applyMemoryDepthToPreset(preset, rawDepth) {
    if (!preset || !preset.extensions || !Array.isArray(preset.extensions.regex_scripts)) return false;
    const depth = parseDepthInt(rawDepth, "记忆分层楼层");
    const scripts = preset.extensions.regex_scripts;
    const nearTarget = { id: NEAR_SUMMARY_REGEX_ID, presetId: NEAR_SUMMARY_REGEX_ID, name: NEAR_SUMMARY_REGEX_NAME };
    const farTarget = { id: FAR_PROSE_REGEX_ID, presetId: FAR_PROSE_REGEX_ID, name: FAR_PROSE_REGEX_NAME };
    const nearIdx = findRegexTargetIndices(scripts, nearTarget);
    const farIdx = findRegexTargetIndices(scripts, farTarget);
    const farWasEnabled = farIdx.some(function(i) {
      return Boolean(scripts[i] && !scripts[i].disabled);
    });
    let touched = false;
    nearIdx.forEach(function(idx) {
      const nextDisabled = depth === 0 ? true : farWasEnabled ? false : Boolean(scripts[idx].disabled);
      scripts[idx].disabled = nextDisabled;
      scripts[idx].minDepth = 0;
      scripts[idx].maxDepth = depth === 0 ? 0 : depth - 1;
      touched = true;
    });
    farIdx.forEach(function(idx) {
      scripts[idx].minDepth = depth;
      scripts[idx].maxDepth = null;
      touched = true;
    });
    return touched;
  }
  var DRAFT_TAG_NAME_SRC = "[a-zA-Z_\\u4e00-\\u9fff][\\w:\\u4e00-\\u9fff-]*";
  var DRAFT_ATTR_SRC = `(?:[ \\t]+(?:[a-zA-Z_\\u4e00-\\u9fff][\\w:\\u4e00-\\u9fff-]*=(?:"[^"\\r\\n<>]*"|'[^'\\r\\n<>]*'|[^\\s"'<>\`]+)|open|hidden|disabled|checked|selected|readonly))`;
  var DRAFT_INNER_TAG_RE = new RegExp(
    "<(?:\\/" + DRAFT_TAG_NAME_SRC + "[ \\t]*|" + DRAFT_TAG_NAME_SRC + "(?:" + DRAFT_ATTR_SRC + "*[ \\t]*\\/?))>",
    "g"
  );
  var DRAFT_KEEP_TAG_RE = /^<\/?(?:br|hr)(?:[ \t]*\/?)?>$/i;
  function isDraftStartAnchor(src, idx) {
    let k = idx - 1;
    while (k >= 0 && (src[k] === " " || src[k] === "	")) k -= 1;
    if (k < 0 || src[k] === "\n") return true;
    if (src[k] === ">") {
      const tail = src.slice(Math.max(0, k - 63), k + 1);
      return /<\/[a-zA-Z]+>$/.test(tail);
    }
    return false;
  }
  function skipInlineBacktickSpan(src, startIdx, eolIdx) {
    let tickLen = 0;
    while (startIdx + tickLen < eolIdx && src[startIdx + tickLen] === "`") {
      tickLen += 1;
    }
    let scan = startIdx + tickLen;
    while (scan < eolIdx) {
      if (src[scan] === "`") {
        let run = 0;
        while (scan + run < eolIdx && src[scan + run] === "`") run += 1;
        if (run === tickLen) return { closed: true, next: scan + run };
        scan += run;
      } else {
        scan += 1;
      }
    }
    return { closed: false, next: eolIdx };
  }
  function matchClosingFenceOffset(src, afterHeaderIdx, marker) {
    const n = src.length;
    let pos = afterHeaderIdx;
    while (pos < n) {
      const nl = src.indexOf("\n", pos);
      if (nl === -1) return -1;
      const lineStart = nl + 1;
      const nextNl = src.indexOf("\n", lineStart);
      const lineEnd = nextNl === -1 ? n : src[nextNl - 1] === "\r" ? nextNl - 1 : nextNl;
      const line = src.slice(lineStart, lineEnd);
      const trimmed = line.replace(/^[ \t]+|[ \t]+$/g, "");
      if (trimmed.indexOf(marker) === 0 && trimmed.replace(new RegExp("^" + marker[0] + "+"), "") === "") {
        return lineEnd;
      }
      pos = lineStart;
    }
    return -1;
  }
  function matchClosingNativeThinkOffset(src, afterOpenIdx, tagName) {
    const closeRe = new RegExp("</" + tagName + "\\b[^<>]*>", "gi");
    closeRe.lastIndex = afterOpenIdx;
    let m;
    while (m = closeRe.exec(src)) {
      if (m.index === 0 || src[m.index - 1] !== "`") {
        return m.index + m[0].length;
      }
    }
    return -1;
  }
  function locateDraftBodies(src) {
    const n = src.length;
    const spans = [];
    let i = 0;
    while (i < n) {
      if (i === 0 || src[i - 1] === "\n") {
        const fenceHeader = src.slice(i).match(/^[ \t]*(```|~~~)[^\r\n]*/);
        if (fenceHeader) {
          const closedEnd = matchClosingFenceOffset(src, i + fenceHeader[0].length, fenceHeader[1]);
          if (closedEnd === -1) break;
          i = closedEnd;
          continue;
        }
      }
      if (src.startsWith("<!--", i)) {
        const cEnd = src.indexOf("-->", i + 4);
        if (cEnd === -1) break;
        i = cEnd + 3;
        continue;
      }
      if (src[i] === "`") {
        const eol = src.indexOf("\n", i);
        i = skipInlineBacktickSpan(src, i, eol === -1 ? n : eol).next;
        continue;
      }
      if (src[i] === "<") {
        const nativeOpen = src.slice(i).match(/^<(think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\s>])[^<>]*>/i);
        if (nativeOpen) {
          const nativeEnd = matchClosingNativeThinkOffset(src, i + nativeOpen[0].length, nativeOpen[1]);
          if (nativeEnd === -1) break;
          i = nativeEnd;
          continue;
        }
        if (isDraftStartAnchor(src, i)) {
          const openMatch = src.slice(i).match(/^<draft(?=[\s>])[^<>]*>/i);
          if (openMatch) {
            const bodyStart = i + openMatch[0].length;
            let j = bodyStart;
            let closedDraft = false;
            while (j < n) {
              if (src[j - 1] === "\n") {
                const innerFence = src.slice(j).match(/^[ \t]*(```|~~~)[^\r\n]*/);
                if (innerFence) {
                  const innerFenceEnd = matchClosingFenceOffset(src, j + innerFence[0].length, innerFence[1]);
                  if (innerFenceEnd === -1) break;
                  j = innerFenceEnd;
                  continue;
                }
              }
              if (src[j] === "`") {
                const eol = src.indexOf("\n", j);
                j = skipInlineBacktickSpan(src, j, eol === -1 ? n : eol).next;
                continue;
              }
              if (src[j] === "<") {
                if (src.startsWith("<!--", j)) {
                  const cEnd = src.indexOf("-->", j + 4);
                  if (cEnd !== -1) {
                    j = cEnd + 3;
                    continue;
                  }
                }
                const innerNative = src.slice(j).match(/^<(think(?:ing)?|thought|reasoning|scratchpad|antThinking)(?=[\s>])[^<>]*>/i);
                if (innerNative) {
                  const innerNativeEnd = matchClosingNativeThinkOffset(src, j + innerNative[0].length, innerNative[1]);
                  if (innerNativeEnd !== -1) {
                    j = innerNativeEnd;
                    continue;
                  }
                }
                const nestedInlineDraft = src.slice(j).match(/^<draft(?=[\s>])[^<>]*>(?:`[^`\r\n]*?`|[^\r\n<]|<(?!draft\b|\/draft\b[^<>]*>))*<\/draft\b[^<>]*>/i);
                if (nestedInlineDraft) {
                  j += nestedInlineDraft[0].length;
                  continue;
                }
                if (j === 0 || src[j - 1] !== "`") {
                  const eolClose = src.slice(j).match(/^<\/draft\b[ \t]*>[ \t]*(?=\r?\n|$|<)/i);
                  if (eolClose) {
                    spans.push({ start: bodyStart, end: j });
                    i = j + eolClose[0].length;
                    closedDraft = true;
                    break;
                  }
                }
              }
              j += 1;
            }
            if (closedDraft) continue;
            break;
          }
        }
      }
      i += 1;
    }
    return spans;
  }
  function sanitizeDraftInnerTags(messageText) {
    if (typeof messageText !== "string" || !/<draft(?=[\s>])/i.test(messageText)) {
      return messageText;
    }
    const spans = locateDraftBodies(messageText);
    if (!spans.length) return messageText;
    let out = "";
    let cursor = 0;
    let changed = false;
    for (let sIdx = 0; sIdx < spans.length; sIdx++) {
      const sp = spans[sIdx];
      const body = messageText.slice(sp.start, sp.end);
      const next = body.replace(DRAFT_INNER_TAG_RE, function(m) {
        if (DRAFT_KEEP_TAG_RE.test(m)) return m;
        return "‹" + m.slice(1, -1) + "›";
      });
      if (next !== body) changed = true;
      out += messageText.slice(cursor, sp.start) + next;
      cursor = sp.end;
    }
    if (!changed) return messageText;
    return out + messageText.slice(cursor);
  }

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

  // raw_data_cache/ui/panel/core/theme.js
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
    const r = n >> 16 & 255;
    const g = n >> 8 & 255;
    const b = n & 255;
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }
  function computeHexRelativeLuminance(hex) {
    const clean = normalizeHex(hex) || "#828c9c";
    const n = parseInt(clean.slice(1), 16);
    const toLinear = function(c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(n >> 16 & 255) + 0.7152 * toLinear(n >> 8 & 255) + 0.0722 * toLinear(n & 255);
  }
  function buildThemeFromHex(hex, key) {
    const clean = normalizeHex(hex) || "#828c9c";
    return {
      key: key || "custom",
      accent: clean,
      accentFg: pickHigherContrastForeground(clean),
      accentSoft: hexToRgba(clean, 0.16),
      accentBorder: hexToRgba(clean, 0.48),
      glow: hexToRgba(clean, 0.28)
    };
  }
  function parseCssColorToHex(colorStr) {
    const raw = String(colorStr || "").trim();
    const m = raw.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,\/]\s*[\d.]+%?)?\s*\)$/i);
    if (m) {
      const toByteHex = function(v) {
        return ("0" + Math.round(Math.min(Math.max(Number(v) || 0, 0), 255)).toString(16)).slice(-2);
      };
      return "#" + toByteHex(m[1]) + toByteHex(m[2]) + toByteHex(m[3]);
    }
    return normalizeHex(raw);
  }
  function resolveHostPanelPalette(accentHex, hostBgHex) {
    const rawAccent = normalizeHex(accentHex) || DEFAULT_PANEL_ACCENT;
    const bgHex = normalizeHex(hostBgHex) || "";
    const isLightHost = Boolean(bgHex && computeHexRelativeLuminance(bgHex) > 0.45);
    const refFg = isLightHost ? "#16131a" : "#eee9f2";
    const effAccent = bgHex ? ensureAccentLegible(rawAccent, bgHex, refFg) : rawAccent;
    const effWarn = bgHex ? ensureAccentLegible("#c9862c", bgHex, refFg) : "#c9862c";
    const effDanger = bgHex ? ensureAccentLegible("#d9535f", bgHex, refFg) : "#d9535f";
    return {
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
    const la = computeHexRelativeLuminance(hexA);
    const lb = computeHexRelativeLuminance(hexB);
    const hi = Math.max(la, lb);
    const lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }
  function pickHigherContrastForeground(bgHex) {
    const lightFg = "#ffffff";
    const darkFg = "#16131a";
    const cLight = computeContrastRatio(bgHex, lightFg);
    const cDark = computeContrastRatio(bgHex, darkFg);
    if (Math.max(cLight, cDark) >= 4.5) return cDark > cLight ? darkFg : lightFg;
    return computeContrastRatio(bgHex, "#000000") > cLight ? "#000000" : lightFg;
  }
  function mixRgbToward(hexA, hexB, weightB) {
    const a = normalizeHex(hexA) || "#000000";
    const b = normalizeHex(hexB) || "#ffffff";
    const t = Math.min(Math.max(Number(weightB) || 0, 0), 1);
    const na = parseInt(a.slice(1), 16);
    const nb = parseInt(b.slice(1), 16);
    const mix = function(c1, c2) {
      return Math.min(255, Math.max(0, Math.round(c1 + (c2 - c1) * t)));
    };
    const r = mix(na >> 16 & 255, nb >> 16 & 255);
    const g = mix(na >> 8 & 255, nb >> 8 & 255);
    const bl = mix(na & 255, nb & 255);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  function ensureAccentLegible(rawAccentHex, bgHex, fgHex) {
    const clean = normalizeHex(rawAccentHex) || DEFAULT_CARD_THEME_CONFIG.customAccentHex;
    if (computeContrastRatio(clean, bgHex) >= 4.5) return clean;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      const cand = mixRgbToward(clean, fgHex, mid);
      if (computeContrastRatio(cand, bgHex) >= 4.55) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    const res = mixRgbToward(clean, fgHex, hi);
    return computeContrastRatio(res, bgHex) >= 4.5 ? res : fgHex;
  }
  function resolveCardTextColors(bgHex) {
    const lightPref = "#eee9f2";
    const darkPref = "#221b28";
    const cLight = computeContrastRatio(bgHex, lightPref);
    const cDark = computeContrastRatio(bgHex, darkPref);
    let fgHex = cDark >= cLight ? darkPref : lightPref;
    let isLightBg = cDark >= cLight;
    if (Math.max(cLight, cDark) < 4.6) {
      const pureLight = "#ffffff";
      const pureDark = "#110e15";
      const cPureL = computeContrastRatio(bgHex, pureLight);
      const cPureD = computeContrastRatio(bgHex, pureDark);
      fgHex = cPureD >= cPureL ? pureDark : pureLight;
      isLightBg = cPureD >= cPureL;
      if (Math.max(cPureL, cPureD) < 4.55) {
        const cBlack = computeContrastRatio(bgHex, "#000000");
        if (cBlack >= cPureL) {
          fgHex = "#000000";
          isLightBg = true;
        } else {
          fgHex = "#ffffff";
          isLightBg = false;
        }
      }
    }
    let mutedHex = mixRgbToward(fgHex, bgHex, 0.28);
    if (computeContrastRatio(bgHex, mutedHex) < 4.5) {
      let lo = 0;
      let hi = 0.28;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (computeContrastRatio(bgHex, mixRgbToward(fgHex, bgHex, mid)) >= 4.55) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      mutedHex = mixRgbToward(fgHex, bgHex, lo);
    }
    return { fgHex, mutedHex, isLightBg };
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
    const textPair = resolveCardTextColors(bgHex);
    const fgHex = textPair.fgHex;
    const mutedHex = textPair.mutedHex;
    const isLightBg = textPair.isLightBg;
    const bgCss = hexToRgba(bgHex, isLightBg ? 0.97 : 0.95);
    const surfaceCss = hexToRgba(fgHex, isLightBg ? 0.04 : 0.055);
    const borderCss = hexToRgba(fgHex, isLightBg ? 0.14 : 0.16);
    const rawAccent = cfg.syncAccent ? normalizeHex(panelAccentHex) || DEFAULT_PANEL_ACCENT : cfg.customAccentHex;
    const effectiveAccent = ensureAccentLegible(rawAccent, bgHex, fgHex);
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
      return {
        phase: "update",
        action: "download",
        label: "下载更新",
        disabled: false,
        highlighted: true,
        title: "下载 " + filename,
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
    REGEX_SUBSTITUTE_OPTIONS,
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
    DEFAULT_RECENT_RAW_FLOORS,
    MAX_RECENT_RAW_FLOORS,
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
    mergePresetRegexes,
    classifyRegexSections,
    applyRegexToggleToTavernList,
    applyRegexToggleToPreset,
    parseRegexLiteral,
    validateAndBuildRegexPayload,
    upsertRegexInTavernList,
    upsertRegexInPreset,
    deleteRegexFromTavernList,
    deleteRegexFromPreset,
    createDefaultCollapsedSections,
    toggleCollapsedSection,
    resolveSummaryDepthConfig,
    parseDepthInt,
    applyMemoryDepthToTavernList,
    applyMemoryDepthToPreset,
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
    maskProtectedRegions,
    parseNoteItemLine,
    serializeNoteItemLine,
    parseNotesItems,
    serializeNotesItems,
    parseMessageMemoryBlocks,
    extractFloorPreviewText,
    buildFloorPickerEntries,
    filterFloorPickerEntries,
    buildMemoryTimeline,
    toggleNoteItemArchivedInText,
    updateNoteItemInText,
    deleteNoteItemInText,
    upsertMemoryBlockInText,
    deleteMemoryBlockInText,
    locateDraftBodies,
    sanitizeDraftInnerTags,
    resolveVersionLabel,
    compareSemver,
    normalizeRemotePresetFile,
    buildRemotePresetUrls,
    checkRemoteUpdateOnce,
    downloadRemotePresetOnce,
    resolveUpdateButtonState,
    resolvePanelTheme,
    applyDynamicToggle,
    clampNumber,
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
        desc: "独立保存当前会话的创作便笺（待承接事项与创作方向）；开启「启用笔记」后仅在「续写故事」时附带发送，支持锁定、归档恢复与最近 30 条回退。",
        active: false
      });
      entries.push({
        name: "摘要（写入楼层 <summary>）",
        desc: "随 AI 回复写入消息末尾，记录当轮客观事件；列表仅显示未归卷楼层，配合「记忆分层楼层」控制原文与摘要切换。",
        active: false
      });
      entries.push({
        name: "总结（插入独立楼层 <recap>）",
        desc: "将一段剧情整理为独立总结楼层插在区间之后，并自动隐藏对应原楼层；生成时会参考全部已有总结。关闭「启用总结」仅阻止新生成与自动总结，不影响已有总结。",
        active: false
      });
      entries.push({
        name: "自动总结间隔（本地设置）",
        desc: "开启「启用自动总结」后，当「未总结可见楼层数 − 记忆分层楼层 >= 自动总结间隔」时，在回复结束后自动归卷最前一批。",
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
      if (k === "代写边界" && modeName === "story") continue;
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
      if (groupKey === "代写边界" && modeName === "story") return;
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
      const hasDiff = controlled && !(gKey === "代写边界" && modeName === "story") ? !sameStringSet(curIds, wantIds) : false;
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
      const note = gKey === "代写边界" ? "仅角色扮演生效" : gKey === "主思考" ? "随模式自动匹配" : "";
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
  function buildFloorPickerEntries(messages) {
    const list = Array.isArray(messages) ? messages : [];
    const total = list.length;
    const entries = [];
    for (let i = total - 1; i >= 0; i--) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      const rawContent = msg.message !== void 0 ? msg.message : msg.mes !== void 0 ? msg.mes : "";
      const messageId = typeof msg.message_id === "number" && isFinite(msg.message_id) ? msg.message_id : i;
      const depth = total - 1 - i;
      const isUser = Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user";
      const roleLabel = isUser ? "用户" : "AI";
      const label = "#" + messageId + " (" + roleLabel + " · D" + depth + (depth === 0 ? " 最新" : "") + ")";
      const preview = extractFloorPreviewText(rawContent, 28);
      const searchBody = extractFloorPreviewText(rawContent, 200);
      const searchText = [
        "#" + messageId,
        String(messageId),
        "d" + depth,
        isUser ? "用户" : "ai",
        depth === 0 ? "最新" : "",
        searchBody
      ].filter(Boolean).join(" ").toLowerCase();
      entries.push({
        messageId,
        depth,
        isUser,
        label,
        preview,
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
  function buildMemoryTimeline(messages, summaryDepth) {
    const list = Array.isArray(messages) ? messages : [];
    const total = list.length;
    const split = typeof summaryDepth === "number" && isFinite(summaryDepth) ? Math.max(0, Math.floor(summaryDepth)) : DEFAULT_MEMORY_DEPTH;
    const floors = [];
    for (let i = total - 1; i >= 0; i--) {
      const msg = list[i];
      if (!msg || typeof msg !== "object") continue;
      const rawContent = msg.message !== void 0 ? msg.message : msg.mes !== void 0 ? msg.mes : "";
      const blocks = parseMessageMemoryBlocks(rawContent);
      if (!blocks.length) continue;
      const floorId = typeof msg.message_id === "number" && isFinite(msg.message_id) ? msg.message_id : i;
      const depth = total - 1 - i;
      floors.push({
        messageId: floorId,
        floorNumber: floorId,
        depth,
        isFarLayer: split > 0 ? depth >= split : false,
        isUser: Boolean(msg.is_user) || String(msg.role || "").toLowerCase() === "user",
        senderName: String(msg.name || (msg.is_user ? "User" : "AI") || "AI"),
        rawMessage: String(rawContent || ""),
        blocks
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
        "## 创作便笺",
        "当前暂无笔记楼层。可在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>`，按需新建笔记：",
        "<update_notes>",
        "[新增]",
        "任意自由笔记内容（支持单行或多行）",
        "</update_notes>"
      ].join("\n");
      return { text: emptyText, sentFloorIds };
    }
    const blocks = activeFloors.map(function(f) {
      return "#" + f.id + "\n" + normalizeNoteText(f.text);
    });
    const fullText = [
      "## 创作便笺",
      "以下是此前记录的笔记楼层，写作时按需参考沿用；若与最新要求或已发生事实有出入，以后者为准。",
      "",
      "<notes>",
      blocks.join("\n\n"),
      "</notes>",
      "",
      "### 笔记更新规则",
      "- 可在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>`，按楼层号直接新增、修改或删除：",
      "  - `[新增]`：新增一个笔记楼层，下方写完整内容（支持多行）。",
      "  - `[修改|#N]`：改写对应 `#N` 楼层的完整内容，下方写新内容（支持多行）。",
      "  - `[删除|#N]`：删除对应 `#N` 楼层，无需附带正文。",
      "- 每个指令行独立起行，编号照抄上方 `<notes>` 中的整数。",
      "<update_notes>",
      "[新增]",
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
        const body = normalizeNoteText(current.lines.join("\n"));
        if (!body) {
          skipped += 1;
        } else if (current.op === "add") {
          ops.push({ op: "add", text: body });
        } else if (current.op === "modify") {
          ops.push({ op: "modify", floorId: current.floorId, text: body });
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
    safeOps.forEach(function(op) {
      if (!op || op.op !== "modify") return;
      const fid = Math.floor(Number(op.floorId) || 0);
      if (!allowedIds[fid]) return;
      const floor = findNoteFloor(store, fid);
      if (!floor || floor.archived) return;
      const nextText = normalizeNoteText(op.text);
      if (!nextText || nextText === floor.text) return;
      if (floor.locked) {
        blockedCount += 1;
        appliedOps.push({ op: "blocked", floorId: fid, attemptedOp: "modify", text: floor.text, after: nextText });
        return;
      }
      const prevText = floor.text;
      floor.text = nextText;
      appliedOps.push({ op: "modify", floorId: fid, before: prevText, after: nextText });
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
      const newId = store.nextFloorId++;
      store.floors.push({
        id: newId,
        text: nextText,
        locked: false,
        archived: false,
        archivedAt: 0,
        archivedBy: ""
      });
      appliedOps.push({ op: "add", floorId: newId, after: nextText });
    });
    const changed = appliedOps.some(function(a) {
      return a.op !== "blocked";
    });
    if (appliedOps.length > 0) {
      pushNotesHistoryEntry(store, beforeFloors, appliedOps, source, nowMs);
    }
    return { store, changed, ops: appliedOps, blockedCount };
  }
  function addManualNoteFloor(rawStore, rawText, locked, nowMs) {
    const store = normalizeNotesStore(rawStore);
    const text = normalizeNoteText(rawText);
    if (!text) return { store, ok: false, error: "请输入笔记内容" };
    const beforeFloors = cloneNoteFloors(store.floors);
    const newId = store.nextFloorId++;
    store.floors.push({
      id: newId,
      text,
      locked: Boolean(locked),
      archived: false,
      archivedAt: 0,
      archivedBy: ""
    });
    pushNotesHistoryEntry(store, beforeFloors, [{ op: "add", floorId: newId, after: text }], "manual", nowMs);
    return { store, ok: true, id: newId };
  }
  function updateManualNoteFloor(rawStore, floorId, rawText, nextLocked, nowMs) {
    const store = normalizeNotesStore(rawStore);
    const floor = findNoteFloor(store, floorId);
    if (!floor) return { store, ok: false, error: "未找到该笔记楼层" };
    const text = normalizeNoteText(rawText);
    if (!text) return { store, ok: false, error: "笔记内容不能为空" };
    const lockedVal = typeof nextLocked === "boolean" ? nextLocked : floor.locked;
    if (text === floor.text && lockedVal === floor.locked) {
      return { store, ok: true, unchanged: true };
    }
    const textChanged = text !== floor.text;
    const beforeFloors = cloneNoteFloors(store.floors);
    const prevText = floor.text;
    floor.text = text;
    floor.locked = lockedVal;
    if (textChanged) {
      pushNotesHistoryEntry(store, beforeFloors, [{ op: "modify", floorId: floor.id, before: prevText, after: text }], "manual", nowMs);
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
  function formatVolumeRecapMessage(title, bodyText) {
    const cleanTitle = String(title || "").replace(/[\r\n]+/g, " ").trim();
    const unwrapped = extractRecapInnerText(bodyText);
    const cleanBody = stripVolumeTitleHeader(unwrapped, cleanTitle);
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
        const bodyText = stripVolumeTitleHeader(inner, title);
        volumes.push({
          id: volId,
          title,
          messageId,
          isHidden: hidden,
          rawMessage,
          text: bodyText,
          coveredMessageIds: [],
          coveredCount: 0,
          hiddenCoveredCount: 0
        });
        if (!hidden && bodyText) {
          allRecapTexts.push({ id: volId, title, text: bodyText, messageId });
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
        startFloor: 0,
        endFloor: -1,
        title,
        unrolledCount: scan.unrolledFloors.length,
        eligibleCount: 0,
        reason: "当前未总结且超出分层缓冲的楼层不足，仍可手动填写起止楼层。"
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
  function buildVolumeSummaryPrompt(sourceMessages, options) {
    const list = Array.isArray(sourceMessages) ? sourceMessages.filter(function(m) {
      return m && typeof m === "object" && String(m.text || "").trim().length > 0;
    }) : [];
    if (!list.length) {
      throw new Error("所选范围内没有可用于总结的对话正文");
    }
    const opts = options && typeof options === "object" ? options : {};
    const historyList = [];
    if (Array.isArray(opts.historyVolumes)) {
      opts.historyVolumes.forEach(function(hv) {
        if (!hv || typeof hv !== "object") return;
        const t = String(hv.text || "").trim();
        if (!t) return;
        historyList.push({
          title: String(hv.title || "").replace(/[\r\n]+/g, " ").trim(),
          text: t
        });
      });
    }
    const instruction = [
      "请依据下方提供的本卷剧情原文，整理一份连贯自然的前情概要。",
      "- 按事件发展的先后脉络写清这一段实际发生了什么、关键转折、重要对话对局势的影响、人物态度与认知的变化，以及本段结束时尚未了结的事项。",
      "- 若上方附有历史前情纲要，仅用于衔接人物称谓、过往背景与因果脉络，不要重写或照抄已总结过的内容。",
      "- 区分已落地的行动结果与口头说辞、猜测、谎言或未遂动作，只记录原文确有依据的内容。",
      "- 不强制固定分栏或字数，不列实时状态表，不添加评论、标题前缀、XML 标签或额外解释，直接输出概要正文。"
    ].join("\n");
    const userParts = [];
    if (historyList.length > 0) {
      const histBody = historyList.map(function(hv, idx) {
        const head = hv.title ? "【" + hv.title + "】" : "【历史前情 " + (idx + 1) + "】";
        return head + "\n" + hv.text;
      }).join("\n\n");
      userParts.push("【历史前情纲要（只读衔接参考，不要重写或照抄）】\n" + histBody);
    }
    const transcript = list.map(function(m) {
      return "[" + (m.roleLabel || (m.isUser ? "用户" : "故事叙述")) + "]\n" + m.text;
    }).join("\n\n");
    userParts.push("【本卷待整理原文】\n" + transcript);
    const userContent = userParts.join("\n\n");
    return {
      ordered_prompts: [
        { role: "system", content: instruction }
      ],
      user_input: userContent,
      should_stream: false
    };
  }

  // raw_data_cache/ui/panel/host/adapters.js
  var PANEL_CSS_TEXT = "#yd-floating-root {\n  --yd-accent: #d46b94;\n  --yd-accent-fg: #ffffff;\n  --yd-accent-soft: rgba(212, 107, 148, 0.16);\n  --yd-accent-border: rgba(212, 107, 148, 0.46);\n  --yd-glow: rgba(212, 107, 148, 0.26);\n  --yd-warn: #c9862c;\n  --yd-warn-fg: #16131a;\n  --yd-warn-soft: rgba(201, 134, 44, 0.16);\n  --yd-warn-border: rgba(201, 134, 44, 0.56);\n  --yd-danger: #d9535f;\n  --yd-danger-soft: rgba(217, 83, 95, 0.14);\n  --yd-danger-border: rgba(217, 83, 95, 0.56);\n  --yd-fg: var(--SmartThemeBodyColor, #ece4ea);\n  --yd-bg: var(--SmartThemeBlurTintColor, rgba(28, 24, 31, 0.94));\n  --yd-canvas-bg: var(--yd-bg);\n  --yd-canvas-blur: blur(18px) saturate(140%);\n  --yd-surface: color-mix(in srgb, var(--yd-fg) 4.5%, transparent);\n  --yd-border: color-mix(in srgb, var(--yd-fg) 13%, transparent);\n  --yd-glass-bg: var(--yd-bg);\n  --yd-glass-blur: blur(18px) saturate(145%);\n  --yd-glass-border: color-mix(in srgb, var(--yd-fg) 22%, transparent);\n  --yd-glass-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 10px 28px rgba(0,0,0,0.16);\n  --yd-modal-backdrop: rgba(8, 7, 11, 0.56);\n  --yd-modal-bg: var(--yd-bg);\n  --yd-modal-blur: blur(18px) saturate(145%);\n  --yd-muted: color-mix(in srgb, var(--yd-fg) 72%, transparent);\n  --yd-radius-sm: 6px;\n  --yd-radius-md: 8px;\n  --yd-radius-lg: 12px;\n  --yd-ease: cubic-bezier(0.22, 1, 0.36, 1);\n  position: fixed; z-index: 9998;\n  font-family: var(--mainFontFamily, \"PingFang SC\", \"Microsoft YaHei\", sans-serif);\n  color: var(--yd-fg); font-size: 13px; line-height: 1.45;\n}\n#yd-floating-root.is-open { z-index: 10080; }\n#yd-floating-root * { box-sizing: border-box; }\n@keyframes yd-sphere-breathe {\n  0%, 100% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.22), 0 0 10px var(--yd-glow); }\n  50% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.26), 0 6px 18px rgba(0,0,0,0.25), 0 0 15px var(--yd-accent-border); }\n}\n@keyframes yd-star-orbit { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }\n@keyframes yd-twinkle { 0%, 100% { opacity: 0.96; transform: scale(1); } 50% { opacity: 0.56; transform: scale(0.9); } }\n@keyframes yd-update-pulse {\n  0% { box-shadow: 0 0 0 2px var(--yd-bg), 0 0 0 2px var(--yd-accent); }\n  70% { box-shadow: 0 0 0 2px var(--yd-bg), 0 0 0 5px transparent; }\n  100% { box-shadow: 0 0 0 2px var(--yd-bg), 0 0 0 2px transparent; }\n}\n@keyframes yd-sec-enter { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }\n@keyframes yd-modal-pop { from { opacity: 0; transform: translateY(6px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }\n#yd-floating-root .yd-pill {\n  position: relative; display: inline-flex; align-items: center; justify-content: center; overflow: visible;\n  width: 42px; height: 42px; padding: 0; border-radius: 50%; cursor: grab; user-select: none; touch-action: none;\n  background: radial-gradient(circle at 30% 28%, color-mix(in srgb, var(--yd-accent) 16%, transparent), color-mix(in srgb, var(--yd-bg) 78%, transparent));\n  color: var(--yd-accent); opacity: 0.88;\n  border: 1.5px solid var(--yd-accent-border);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.22), 0 0 10px var(--yd-glow);\n  backdrop-filter: blur(12px) saturate(135%); -webkit-backdrop-filter: blur(12px) saturate(135%);\n  animation: yd-sphere-breathe 5.2s ease-in-out infinite;\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), border-color 200ms var(--yd-ease), box-shadow 200ms var(--yd-ease), visibility 0s linear 0s;\n}\n#yd-floating-root .yd-pill.is-task-warn { border-color: var(--yd-warn); box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 5px 16px rgba(0,0,0,0.24), 0 0 12px var(--yd-warn-border); }\n#yd-floating-root .yd-pill.is-tucked { opacity: 0.56; animation: none; }\n#yd-floating-root .yd-pill.is-tucked:hover { opacity: 0.88; }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-left { transform: translateX(var(--yd-tuck-x, -58%)); }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-right { transform: translateX(var(--yd-tuck-x, 58%)); }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-left:hover { transform: translateX(calc(var(--yd-tuck-x, -58%) * 0.72)); }\n#yd-floating-root .yd-pill.is-tucked.is-tucked-right:hover { transform: translateX(calc(var(--yd-tuck-x, 58%) * 0.72)); }\n#yd-floating-root .yd-pill:hover {\n  opacity: 1; transform: scale(1.04); border-color: var(--yd-accent);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 7px 20px rgba(0,0,0,0.26), 0 0 16px var(--yd-accent-border);\n}\n#yd-floating-root .yd-pill:active, #yd-floating-root .yd-pill.is-dragging {\n  cursor: grabbing; opacity: 1; transform: scale(1.06); animation: none;\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.3), 0 10px 24px rgba(0,0,0,0.32), 0 0 20px var(--yd-accent-border);\n}\n#yd-floating-root .yd-pill-orbit {\n  position: absolute; inset: -7px; width: calc(100% + 14px); height: calc(100% + 14px);\n  color: var(--yd-accent); opacity: 0.64; pointer-events: none;\n  filter: drop-shadow(0 0 4px var(--yd-glow));\n  animation: yd-star-orbit 14s linear infinite; transition: opacity 200ms var(--yd-ease);\n}\n#yd-floating-root .yd-pill:hover .yd-pill-orbit, #yd-floating-root .yd-pill.is-dragging .yd-pill-orbit { opacity: 0.94; }\n#yd-floating-root .yd-pill-sparkle {\n  width: 21px; height: 21px; display: block; flex-shrink: 0; position: relative; z-index: 1;\n  color: var(--yd-accent); filter: drop-shadow(0 0 5px var(--yd-glow)); pointer-events: none;\n  transition: opacity 200ms var(--yd-ease);\n}\n#yd-floating-root .yd-pill-sparkle path:nth-child(2) { transform-box: fill-box; transform-origin: center; animation: yd-twinkle 4.2s ease-in-out infinite; }\n#yd-floating-root .yd-pill-sparkle path:nth-child(3) { transform-box: fill-box; transform-origin: center; animation: yd-twinkle 4.2s ease-in-out 1.8s infinite; }\n#yd-floating-root .yd-pill-update-dot {\n  display: none; position: absolute; top: 1px; right: 1px; z-index: 2;\n  width: 8px; height: 8px; border-radius: 50%; background: var(--yd-accent);\n  box-shadow: 0 0 0 2px var(--yd-bg), 0 0 8px var(--yd-accent); pointer-events: none;\n}\n#yd-floating-root .yd-pill.has-update .yd-pill-update-dot { display: block; animation: yd-update-pulse 2.6s ease-out infinite; }\n#yd-floating-root .yd-drawer {\n  position: fixed; width: min(360px, calc(100vw - 16px)); height: min(490px, calc(100dvh - 24px));\n  display: flex; flex-direction: column; border-radius: var(--yd-radius-lg); overflow: hidden;\n  background: var(--yd-canvas-bg); color: var(--yd-fg); border: 1px solid var(--yd-accent-border);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 36px rgba(0,0,0,0.34), 0 0 20px var(--yd-glow);\n  backdrop-filter: var(--yd-canvas-blur); -webkit-backdrop-filter: var(--yd-canvas-blur);\n  opacity: 0; visibility: hidden; pointer-events: none; transform: translateY(-4px) scale(0.97);\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 200ms;\n}\n#yd-floating-root.is-open .yd-drawer {\n  opacity: 1; visibility: visible; pointer-events: auto; transform: translateY(0) scale(1);\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 0s;\n}\n#yd-floating-root.is-open .yd-pill { opacity: 0; visibility: hidden; pointer-events: none; transform: scale(0.86); animation: none; transition: opacity 160ms var(--yd-ease), transform 160ms var(--yd-ease), visibility 0s linear 160ms; }\n#yd-floating-root.is-open .yd-pill-orbit { animation: none; }\n#yd-floating-root .yd-head {\n  position: relative; z-index: 2; flex-shrink: 0;\n  display: flex; align-items: center; justify-content: space-between; gap: 6px;\n  padding: 6px 12px; background: linear-gradient(180deg, color-mix(in srgb, var(--yd-accent) 14%, transparent), color-mix(in srgb, var(--yd-accent) 5%, transparent));\n  border-bottom: 1px solid color-mix(in srgb, var(--yd-border) 68%, transparent);\n}\n#yd-floating-root .yd-head-title { font-weight: 700; font-size: 13px; color: var(--yd-accent); display: flex; align-items: center; gap: 5px; min-width: 0; }\n#yd-floating-root .yd-ver-badge { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; cursor: pointer; font-size: 10.5px; font-weight: 500; padding: 0 2px; border-radius: 999px; background: transparent; border: 1px solid transparent; color: var(--yd-muted); opacity: 0.78; letter-spacing: 0.02em; flex-shrink: 0; transition: background 160ms var(--yd-ease), color 160ms var(--yd-ease), border-color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-ver-badge:hover { opacity: 1; color: var(--yd-accent); }\n#yd-floating-root .yd-ver-badge.is-update { opacity: 1; font-weight: 600; padding: 1px 6px; background: var(--yd-accent-soft); border-color: var(--yd-accent); color: var(--yd-fg); box-shadow: 0 0 8px var(--yd-glow); }\n#yd-floating-root .yd-head-btns, #yd-floating-root .yd-rx-row-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }\n#yd-floating-root .yd-icon-btn {\n  display: inline-flex; align-items: center; justify-content: center; height: 25px; padding: 0 9px;\n  border: 1px solid color-mix(in srgb, var(--yd-fg) 11%, transparent); background: var(--yd-surface); color: var(--yd-muted);\n  border-radius: var(--yd-radius-sm); font-size: 11.5px; cursor: pointer; font-family: inherit;\n  white-space: nowrap; flex-shrink: 0;\n  transition: transform 160ms var(--yd-ease), border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-icon-btn.is-icon-only { width: 25px; height: 25px; padding: 0; }\n#yd-floating-root .yd-icon-btn.is-unsaved { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 600; }\n#yd-floating-root .yd-icon-btn.is-unsaved:hover { background: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); }\n#yd-floating-root .yd-icon-btn svg, #yd-floating-root .yd-icon-action svg { width: 13px; height: 13px; display: block; pointer-events: none; }\n#yd-floating-root .yd-icon-btn:hover, #yd-floating-root .yd-icon-action:hover { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }\n#yd-floating-root .yd-icon-btn:active, #yd-floating-root .yd-chip:active { transform: scale(0.97); }\n#yd-floating-root .yd-icon-btn:disabled, #yd-floating-root .yd-chip:disabled { opacity: 0.58; cursor: not-allowed; }\n#yd-floating-root .yd-tabs { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px; padding: 0 10px; border-bottom: 1px solid var(--yd-border); background: transparent; flex-shrink: 0; }\n#yd-floating-root .yd-tab { position: relative; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border: none; background: transparent; color: var(--yd-muted); border-radius: 0; padding: 7px 2px 6px; font-size: 11.5px; font-weight: 500; cursor: pointer; font-family: inherit; transition: color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); text-align: center; }\n#yd-floating-root .yd-tab:hover { color: var(--yd-fg); }\n#yd-floating-root .yd-tab.is-active { color: var(--yd-accent); font-weight: 700; }\n#yd-floating-root .yd-tab.is-active::after { content: \"\"; position: absolute; left: 8px; right: 8px; bottom: 0; height: 2px; border-radius: 2px 2px 0 0; background: var(--yd-accent); }\n#yd-floating-root .yd-preset-search-slot { position: relative; z-index: 2; flex-shrink: 0; padding: 6px 12px 7px; border-bottom: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 2%, transparent); }\n#yd-floating-root .yd-preset-search-slot .yd-search-bar { margin-bottom: 0; }\n#yd-floating-root .yd-content-stage { position: relative; z-index: 1; flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }\n#yd-floating-root .yd-scheme-handle {\n  position: absolute; z-index: 26; width: 30px; height: 30px; padding: 0;\n  display: inline-flex; align-items: center; justify-content: center;\n  border: 1px solid color-mix(in srgb, var(--yd-fg) 18%, transparent); border-radius: 999px;\n  background: color-mix(in srgb, var(--yd-bg) 38%, transparent); color: var(--yd-muted); opacity: 0.48;\n  cursor: grab; user-select: none; touch-action: none;\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 12px rgba(0,0,0,0.12);\n  backdrop-filter: blur(10px) saturate(130%); -webkit-backdrop-filter: blur(10px) saturate(130%);\n  transition: left 200ms var(--yd-ease), top 200ms var(--yd-ease), opacity 160ms var(--yd-ease), transform 160ms var(--yd-ease), border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease), visibility 0s linear 0s;\n}\n#yd-floating-root .yd-scheme-handle:hover, #yd-floating-root .yd-scheme-handle:focus-visible {\n  opacity: 0.96; border-color: var(--yd-accent-border); color: var(--yd-accent); transform: scale(1.05);\n  background: color-mix(in srgb, var(--yd-accent) 14%, var(--yd-glass-bg));\n  box-shadow: var(--yd-glass-shadow);\n}\n#yd-floating-root .yd-scheme-handle:active, #yd-floating-root .yd-scheme-handle.is-dragging {\n  opacity: 0.98; cursor: grabbing; color: var(--yd-accent); border-color: var(--yd-accent); transform: scale(1.08);\n  background: var(--yd-glass-bg); transition: none; box-shadow: var(--yd-glass-shadow), 0 0 14px var(--yd-glow);\n}\n#yd-floating-root .yd-drawer.is-scheme-open .yd-scheme-handle {\n  opacity: 0; visibility: hidden; pointer-events: none; transform: scale(0.84);\n  transition: opacity 160ms var(--yd-ease), transform 160ms var(--yd-ease), visibility 0s linear 160ms;\n}\n#yd-floating-root .yd-scheme-handle-icon { width: 15px; height: 15px; display: block; pointer-events: none; }\n#yd-floating-root .yd-scheme-layer {\n  position: absolute; inset: 0; z-index: 25; overflow: hidden;\n  opacity: 0; visibility: hidden; pointer-events: none;\n  transition: opacity 180ms var(--yd-ease), visibility 0s linear 180ms;\n}\n#yd-floating-root .yd-scheme-layer.is-open { opacity: 1; visibility: visible; pointer-events: auto; transition: opacity 180ms var(--yd-ease), visibility 0s linear 0s; }\n#yd-floating-root .yd-scheme-mask { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.28); backdrop-filter: blur(2.5px); -webkit-backdrop-filter: blur(2.5px); }\n#yd-floating-root .yd-scheme-sheet {\n  position: absolute; top: 50%; left: 50%; width: calc(100% - 20px); max-width: 340px; max-height: calc(100% - 16px);\n  display: flex; flex-direction: column; overflow: hidden;\n  border-radius: var(--yd-radius-lg); border: 1px solid var(--yd-accent-border);\n  background: var(--yd-modal-bg); color: var(--yd-fg);\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 36px rgba(0,0,0,0.42), 0 0 18px var(--yd-glow);\n  backdrop-filter: var(--yd-modal-blur); -webkit-backdrop-filter: var(--yd-modal-blur);\n  transform: translate(-50%, -50%) scale(0.97);\n  transition: transform 180ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-layer.is-open .yd-scheme-sheet { transform: translate(-50%, -50%) scale(1); }\n#yd-floating-root .yd-scheme-head {\n  display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px 7px 12px;\n  border-bottom: 1px solid var(--yd-border);\n  background: linear-gradient(180deg, color-mix(in srgb, var(--yd-accent) 10%, transparent), color-mix(in srgb, var(--yd-accent) 3%, transparent));\n  flex-shrink: 0;\n}\n#yd-floating-root .yd-scheme-title-wrap { display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1; }\n#yd-floating-root .yd-scheme-title { font-size: 12.5px; font-weight: 700; color: var(--yd-accent); white-space: nowrap; }\n#yd-floating-root .yd-scheme-controls { display: flex; flex-direction: column; gap: 7px; padding: 9px 12px; border-bottom: 1px solid var(--yd-border); flex-shrink: 0; }\n#yd-floating-root .yd-scheme-select-row { display: flex; align-items: center; gap: 6px; min-width: 0; }\n#yd-floating-root .yd-select.yd-scheme-select { flex: 1; width: auto; min-width: 0; height: 28px; font-size: 12px; font-weight: 600; transition: border-color 150ms var(--yd-ease), background 150ms var(--yd-ease); }\n#yd-floating-root .yd-select.yd-scheme-select.is-dirty { border-color: var(--yd-warn); background: var(--yd-warn-soft); }\n#yd-floating-root .yd-btn-primary.yd-scheme-apply-btn { height: 28px; padding: 0 11px; font-size: 12px; }\n#yd-floating-root .yd-scheme-toolbar { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; }\n#yd-floating-root .yd-scheme-icon-btn {\n  height: 28px; padding: 0; display: inline-flex; align-items: center; justify-content: center;\n  border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);\n  cursor: pointer; transition: background 150ms var(--yd-ease), border-color 150ms var(--yd-ease), color 150ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-icon-btn svg { width: 14px; height: 14px; display: block; pointer-events: none; }\n#yd-floating-root .yd-scheme-icon-btn:hover:not(:disabled) { border-color: var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-scheme-icon-btn.is-primary:not(:disabled) { border-color: var(--yd-warn); background: var(--yd-warn-soft); color: var(--yd-warn); }\n#yd-floating-root .yd-scheme-icon-btn.is-primary:hover:not(:disabled) { background: var(--yd-warn); border-color: var(--yd-warn); color: var(--yd-warn-fg, #16131a); }\n#yd-floating-root .yd-scheme-icon-btn.is-danger:hover:not(:disabled) { border-color: var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); }\n#yd-floating-root .yd-scheme-icon-btn:disabled { opacity: 0.34; cursor: not-allowed; }\n#yd-floating-root .yd-scheme-err { margin: 8px 12px 0; flex-shrink: 0; }\n#yd-floating-root .yd-scheme-empty { padding: 14px 12px; font-size: 11px; color: var(--yd-muted); text-align: center; flex-shrink: 0; }\n#yd-floating-root .yd-scheme-config-box { display: flex; flex-direction: column; min-height: 0; flex: 1 1 auto; overflow: hidden; }\n#yd-floating-root .yd-scheme-config-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 12px 4px; font-size: 10.5px; font-weight: 700; color: var(--yd-muted); flex-shrink: 0; }\n#yd-floating-root .yd-scheme-status-text { font-size: 10px; font-weight: 500; color: var(--yd-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }\n#yd-floating-root .yd-scheme-status-text.is-dirty { color: var(--yd-warn); font-weight: 600; }\n#yd-floating-root .yd-scheme-editor-body {\n  flex: 1 1 auto; min-height: 0; min-width: 0; padding: 2px 8px 10px;\n  overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;\n  display: flex; flex-direction: column; gap: 2px;\n}\n#yd-floating-root .yd-scheme-cat { display: flex; flex-direction: column; flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-scheme-cat + .yd-scheme-cat { margin-top: 3px; border-top: 1px solid color-mix(in srgb, var(--yd-border) 52%, transparent); padding-top: 3px; }\n#yd-floating-root .yd-scheme-cat-head {\n  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px;\n  padding: 5px 6px 3px; border: none; border-radius: var(--yd-radius-sm); background: transparent;\n  cursor: pointer; font-family: inherit; text-align: left; min-width: 0;\n  transition: background 140ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-cat-head:hover { background: color-mix(in srgb, var(--yd-fg) 4%, transparent); }\n#yd-floating-root .yd-scheme-cat-title { font-size: 10.5px; font-weight: 700; color: var(--yd-accent); opacity: 0.9; letter-spacing: 0.03em; }\n#yd-floating-root .yd-scheme-cat-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n#yd-floating-root .yd-scheme-cat.is-collapsed .yd-scheme-chev { transform: rotate(-90deg); opacity: 0.6; }\n#yd-floating-root .yd-scheme-kv-row {\n  padding: 3px 6px; border-radius: var(--yd-radius-sm); min-width: 0; flex-shrink: 0;\n  transition: background 140ms var(--yd-ease);\n}\n#yd-floating-root .yd-scheme-kv-row:hover { background: color-mix(in srgb, var(--yd-fg) 3.5%, transparent); }\n#yd-floating-root .yd-scheme-single-row { display: grid; grid-template-columns: 76px minmax(0, 1fr); align-items: center; gap: 8px; }\n#yd-floating-root .yd-scheme-param-row { display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; }\n#yd-floating-root .yd-scheme-kv-row.is-keep .yd-scheme-field-label,\n#yd-floating-root .yd-scheme-multi-item.is-keep .yd-scheme-field-label { color: var(--yd-muted); font-weight: 500; }\n#yd-floating-root .yd-scheme-field-meta { display: flex; flex-direction: column; gap: 1px; min-width: 0; }\n#yd-floating-root .yd-scheme-field-label { font-size: 11.5px; font-weight: 500; color: var(--yd-fg); line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-scheme-field-note { font-size: 10px; color: var(--yd-muted); line-height: 1.25; }\n#yd-floating-root .yd-select.yd-scheme-field-select { width: 100%; max-width: 100%; min-width: 0; height: 24px; padding: 1px 6px; font-size: 11.5px; }\n#yd-floating-root .yd-scheme-multi-item { display: flex; flex-direction: column; border-radius: var(--yd-radius-sm); flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-scheme-chev { width: 12px; height: 12px; display: inline-flex; align-items: center; justify-content: center; color: var(--yd-muted); flex-shrink: 0; transition: transform 160ms var(--yd-ease), color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-scheme-chev svg { width: 12px; height: 12px; display: block; pointer-events: none; }\n#yd-floating-root .yd-scheme-multi-grid { padding: 4px 6px 6px 90px; gap: 5px 10px; }\n#yd-floating-root .yd-select.yd-scheme-param-select { width: 108px; height: 24px; padding: 1px 6px; font-size: 11.5px; }\n#yd-floating-root .yd-num-input.yd-scheme-param-num { width: 92px; height: 24px; }\n#yd-floating-root .yd-notice-list { margin: 0; padding: 0 0 0 18px; display: flex; flex-direction: column; gap: 6px; font-size: 12px; line-height: 1.55; color: var(--yd-fg); opacity: 0.94; }\n#yd-floating-root .yd-notice-import-box { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 11px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); }\n#yd-floating-root .yd-notice-import-text { font-size: 11.5px; line-height: 1.45; color: var(--yd-muted); min-width: 0; flex: 1; }\n#yd-floating-root .yd-notice-changelog-link { font-size: 11.5px; font-weight: 600; color: var(--yd-accent); text-decoration: none; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; flex-shrink: 0; }\n#yd-floating-root .yd-notice-changelog-link svg { width: 13px; height: 13px; flex-shrink: 0; display: block; pointer-events: none; }\n#yd-floating-root .yd-notice-changelog-link:hover { text-decoration: underline; }\n#yd-floating-root .yd-pref-item-icon.is-right-chevron svg { transform: rotate(-90deg); }\n#yd-floating-root .yd-pref-list { display: flex; flex-direction: column; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); overflow: hidden; min-width: 0; }\n#yd-floating-root .yd-pref-row { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; min-width: 0; }\n#yd-floating-root .yd-pref-row + .yd-pref-row { border-top: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); }\n#yd-floating-root .yd-pref-row-inline, #yd-floating-root .yd-pref-row-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-width: 0; }\n#yd-floating-root .yd-pref-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }\n#yd-floating-root .yd-pref-title { font-size: 12px; font-weight: 600; color: var(--yd-fg); line-height: 1.35; }\n#yd-floating-root .yd-pref-desc { font-size: 10.5px; color: var(--yd-muted); line-height: 1.4; word-break: break-word; }\n#yd-floating-root .yd-pref-value { font-size: 11px; font-weight: 500; color: var(--yd-muted); font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }\n#yd-floating-root .yd-pref-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px; background: color-mix(in srgb, var(--yd-fg) 6%, transparent); color: var(--yd-muted); white-space: nowrap; }\n#yd-floating-root .yd-pref-badge.is-update { background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); }\n#yd-floating-root .yd-pref-subrow { padding-top: 2px; }\n#yd-floating-root .yd-pref-item {\n  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;\n  padding: 9px 12px; border: none; background: transparent; color: var(--yd-fg);\n  text-decoration: none; text-align: left; font-family: inherit; font-size: 12px;\n  cursor: pointer; min-width: 0; transition: background 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-pref-item + .yd-pref-item { border-top: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); }\n#yd-floating-root .yd-pref-item:hover { background: color-mix(in srgb, var(--yd-fg) 5%, transparent); }\n#yd-floating-root .yd-pref-item:active { background: color-mix(in srgb, var(--yd-fg) 8%, transparent); }\n#yd-floating-root .yd-pref-item-label { font-size: 12px; font-weight: 500; color: var(--yd-fg); flex-shrink: 0; }\n#yd-floating-root .yd-pref-item-right { display: inline-flex; align-items: center; gap: 5px; min-width: 0; max-width: 68%; font-size: 11px; color: var(--yd-muted); }\n#yd-floating-root .yd-pref-item-val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }\n#yd-floating-root .yd-pref-item-icon { width: 13px; height: 13px; flex-shrink: 0; color: var(--yd-muted); opacity: 0.78; display: inline-flex; align-items: center; justify-content: center; transition: color 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-pref-item-icon svg { width: 12.5px; height: 12.5px; display: block; pointer-events: none; }\n#yd-floating-root .yd-pref-item:hover .yd-pref-item-icon, #yd-floating-root .yd-pref-item.is-copied .yd-pref-item-icon { color: var(--yd-accent); opacity: 1; }\n#yd-floating-root .yd-pref-danger-card {\n  display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px;\n  border-radius: var(--yd-radius-md); border: 1px solid color-mix(in srgb, var(--yd-danger) 28%, var(--yd-border));\n  background: color-mix(in srgb, var(--yd-danger) 4.5%, var(--yd-surface)); min-width: 0;\n}\n#yd-floating-root .yd-pref-footer {\n  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px;\n  padding: 2px 8px; font-size: 10.5px; line-height: 1.5; color: var(--yd-muted); opacity: 0.84;\n}\n#yd-floating-root .yd-pref-footer strong { font-size: 11px; font-weight: 600; color: color-mix(in srgb, var(--yd-fg) 84%, transparent); }\n#yd-floating-root .yd-sec-stack, #yd-floating-root .yd-mem-feed { display: flex; flex-direction: column; gap: 7px; }\n#yd-floating-root .yd-muted { font-size: 11.5px; color: var(--yd-muted); line-height: 1.45; }\n#yd-floating-root .yd-search-bar { position: relative; display: flex; align-items: center; gap: 6px; margin-bottom: 8px; min-width: 0; }\n#yd-floating-root .yd-search-input { flex: 1; min-width: 0; height: 28px; padding: 0 28px 0 9px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); font-family: inherit; font-size: 11.5px; outline: none; transition: border-color 160ms var(--yd-ease), background 160ms var(--yd-ease); }\n#yd-floating-root .yd-search-input::-webkit-search-decoration,\n#yd-floating-root .yd-search-input::-webkit-search-cancel-button,\n#yd-floating-root .yd-search-input::-webkit-search-results-button,\n#yd-floating-root .yd-search-input::-webkit-search-results-decoration { -webkit-appearance: none; appearance: none; display: none; }\n#yd-floating-root .yd-search-input::placeholder { color: var(--yd-muted); opacity: 0.78; }\n#yd-floating-root .yd-search-input:focus { border-color: var(--yd-accent-border); background: color-mix(in srgb, var(--yd-fg) 6%, transparent); }\n#yd-floating-root .yd-search-clear { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); width: 20px; height: 20px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border: none; border-radius: 999px; background: transparent; color: var(--yd-muted); font-size: 14px; line-height: 1; cursor: pointer; font-family: inherit; }\n#yd-floating-root .yd-search-clear:hover { color: var(--yd-fg); background: color-mix(in srgb, var(--yd-fg) 10%, transparent); }\n#yd-floating-root .yd-search-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 18px 12px; text-align: center; border: 1px dashed var(--yd-border); border-radius: var(--yd-radius-md); background: var(--yd-surface); font-size: 11.5px; color: var(--yd-muted); }\n#yd-floating-root .yd-body { flex: 1; min-width: 0; min-height: 0; padding: 10px 9px 16px 12px; overflow-x: clip; overflow-y: auto; overflow-anchor: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 9px; }\n#yd-floating-root .yd-body.is-entering > .yd-sec, #yd-floating-root .yd-body.is-entering > .yd-cat-group { animation: yd-sec-enter 200ms var(--yd-ease) both; }\n#yd-floating-root .yd-body::-webkit-scrollbar, #yd-floating-root .yd-modal-body::-webkit-scrollbar, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar, #yd-floating-root .yd-help-popover::-webkit-scrollbar, #yd-floating-root .yd-floor-list::-webkit-scrollbar { width: 3px; }\n#yd-floating-root .yd-body::-webkit-scrollbar-track, #yd-floating-root .yd-modal-body::-webkit-scrollbar-track, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-track, #yd-floating-root .yd-help-popover::-webkit-scrollbar-track, #yd-floating-root .yd-floor-list::-webkit-scrollbar-track { background: transparent; margin: 5px 0; }\n#yd-floating-root .yd-body::-webkit-scrollbar-thumb, #yd-floating-root .yd-modal-body::-webkit-scrollbar-thumb, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-thumb, #yd-floating-root .yd-help-popover::-webkit-scrollbar-thumb, #yd-floating-root .yd-floor-list::-webkit-scrollbar-thumb { background: transparent; border-radius: 999px; }\n#yd-floating-root .yd-body.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-modal-body.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-scheme-editor-body.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-help-popover.is-scrolling::-webkit-scrollbar-thumb, #yd-floating-root .yd-floor-list.is-scrolling::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--yd-accent) 48%, transparent); }\n#yd-floating-root .yd-body::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-modal-body::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-help-popover::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-floor-list::-webkit-scrollbar-thumb:hover, #yd-floating-root .yd-body::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-modal-body::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-help-popover::-webkit-scrollbar-thumb:active, #yd-floating-root .yd-floor-list::-webkit-scrollbar-thumb:active { background: var(--yd-accent); }\n#yd-floating-root .yd-body::-webkit-scrollbar-button, #yd-floating-root .yd-modal-body::-webkit-scrollbar-button, #yd-floating-root .yd-scheme-editor-body::-webkit-scrollbar-button, #yd-floating-root .yd-help-popover::-webkit-scrollbar-button, #yd-floating-root .yd-floor-list::-webkit-scrollbar-button { display: none; height: 0; width: 0; }\n#yd-floating-root .yd-cat-group { display: flex; flex-direction: column; gap: 0; flex-shrink: 0; min-width: 0; border: 1px solid var(--yd-border); border-radius: var(--yd-radius-md); background: var(--yd-surface); overflow: hidden; }\n#yd-floating-root .yd-cat-group.is-collapsed > .yd-sec { display: none; }\n#yd-floating-root .yd-cat-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 8px 11px; margin: 0; border: none; border-radius: 0; background: transparent; cursor: pointer; user-select: none; transition: background 160ms var(--yd-ease); }\n#yd-floating-root .yd-cat-head:hover { background: color-mix(in srgb, var(--yd-fg) 4.5%, transparent); }\n#yd-floating-root .yd-cat-group:not(.is-collapsed) > .yd-cat-head { border-bottom: 1px solid color-mix(in srgb, var(--yd-border) 72%, transparent); background: color-mix(in srgb, var(--yd-fg) 2.5%, transparent); }\n#yd-floating-root .yd-cat-group > .yd-sec { padding: 9px 11px; }\n#yd-floating-root .yd-cat-group > .yd-sec + .yd-sec { border-top: 1px solid color-mix(in srgb, var(--yd-border) 48%, transparent); }\n#yd-floating-root .yd-cat-head:focus-visible, #yd-floating-root .yd-icon-action:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 1px; }\n#yd-floating-root .yd-cat-title { font-size: 11.5px; font-weight: 700; color: color-mix(in srgb, var(--yd-fg) 88%, transparent); letter-spacing: 0.03em; flex-shrink: 0; transition: color 160ms var(--yd-ease); }\n#yd-floating-root .yd-cat-right { display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1; justify-content: flex-end; }\n#yd-floating-root .yd-cat-chevron { display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; color: var(--yd-muted); opacity: 0.85; flex-shrink: 0; transition: transform 180ms ease, color 160ms ease, opacity 160ms ease; }\n#yd-floating-root .yd-cat-chevron svg { width: 12px; height: 12px; display: block; pointer-events: none; }\n#yd-floating-root .yd-cat-head:hover .yd-cat-title, #yd-floating-root .yd-cat-head:hover .yd-cat-chevron { color: var(--yd-accent); opacity: 1; }\n#yd-floating-root .yd-cat-group.is-collapsed .yd-cat-chevron { transform: rotate(-90deg); opacity: 0.62; }\n#yd-floating-root .yd-sec { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-sec-title { font-size: 11.5px; font-weight: 700; color: var(--yd-accent); letter-spacing: 0.03em; }\n#yd-floating-root .yd-sec-head, #yd-floating-root .yd-mem-card-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }\n#yd-floating-root .yd-sec-head-left { display: flex; align-items: center; gap: 5px; min-width: 0; }\n#yd-floating-root .yd-sec-head-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; min-width: 0; flex-wrap: wrap; justify-content: flex-end; }\n#yd-floating-root .yd-sec-count { font-size: 10.5px; color: var(--yd-muted); font-variant-numeric: tabular-nums; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-sec-rule { font-size: 10.5px; line-height: 1.3; color: var(--yd-muted); white-space: nowrap; opacity: 0.82; }\n#yd-floating-root .yd-sec-rule.is-required { color: var(--yd-accent); font-weight: 600; opacity: 0.96; }\n#yd-floating-root .yd-help-btn { width: 15px; height: 15px; padding: 0; border-radius: 4px; border: none; background: transparent; color: var(--yd-muted); font-size: 11px; font-weight: 700; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-family: inherit; transition: background 160ms ease, color 160ms ease; }\n#yd-floating-root .yd-help-btn:hover, #yd-floating-root .yd-help-btn.is-active, #yd-floating-root .yd-help-close:hover { background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-mini-link { border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); border-radius: var(--yd-radius-sm); padding: 2px 7px; font-size: 11px; cursor: pointer; font-family: inherit; opacity: 0.88; white-space: nowrap; transition: border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease), opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-mini-link:hover:not(:disabled) { border-color: var(--yd-accent-border); color: var(--yd-accent); opacity: 1; }\n#yd-floating-root .yd-mini-link.is-active { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 600; opacity: 1; }\n#yd-floating-root .yd-mini-link.is-danger { border-color: var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); opacity: 0.96; }\n#yd-floating-root .yd-mini-link.is-danger:hover:not(:disabled) { background: var(--yd-danger); border-color: var(--yd-danger); color: #fff; opacity: 1; }\n#yd-floating-root .yd-mini-link:disabled { opacity: 0.42; cursor: not-allowed; }\n#yd-floating-root .yd-help-popover {\n  position: absolute; z-index: 30; display: none; flex-direction: column; gap: 6px;\n  padding: 9px 11px; border-radius: var(--yd-radius-lg); border: 1px solid var(--yd-glass-border); background: var(--yd-glass-bg);\n  color: color-mix(in srgb, var(--yd-fg) 94%, transparent); box-shadow: var(--yd-glass-shadow);\n  backdrop-filter: var(--yd-glass-blur); -webkit-backdrop-filter: var(--yd-glass-blur);\n  font-size: 11.5px; line-height: 1.5; max-height: calc(100% - 20px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;\n  animation: yd-sec-enter 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-help-popover.is-open, #yd-floating-root .yd-floor-dropdown.is-open { display: flex; }\n#yd-floating-root .yd-help-popover strong { color: var(--yd-accent); font-weight: 600; }\n#yd-floating-root .yd-help-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-shrink: 0; }\n#yd-floating-root .yd-help-title { font-size: 12px; font-weight: 700; color: var(--yd-accent); }\n#yd-floating-root .yd-help-close { border: none; background: transparent; color: var(--yd-muted); width: 18px; height: 18px; border-radius: 4px; cursor: pointer; font-size: 14px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; padding: 0; font-family: inherit; transition: background 160ms ease, color 160ms ease; }\n#yd-floating-root .yd-help-overview { display: flex; flex-direction: column; gap: 4px; font-size: 11px; line-height: 1.48; flex-shrink: 0; }\n#yd-floating-root .yd-help-divider { height: 1px; background: var(--yd-border); flex-shrink: 0; }\n#yd-floating-root .yd-help-subhead { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 10.5px; font-weight: 700; color: var(--yd-muted); flex-shrink: 0; }\n#yd-floating-root .yd-help-opts, #yd-floating-root .yd-rx-list, #yd-floating-root .yd-mem-note-list, #yd-floating-root .yd-param-row { display: flex; flex-direction: column; gap: 5px; }\n#yd-floating-root .yd-help-opt { padding: 5px 7px; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--yd-border) 78%, transparent); background: color-mix(in srgb, var(--yd-fg) 4%, transparent); display: flex; flex-direction: column; gap: 2px; }\n#yd-floating-root .yd-help-opt.is-active { border-color: var(--yd-accent-border); background: color-mix(in srgb, var(--yd-accent) 10%, transparent); }\n#yd-floating-root .yd-help-opt-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }\n#yd-floating-root .yd-help-opt-name { font-size: 11px; font-weight: 600; color: var(--yd-fg); min-width: 0; word-break: break-word; }\n#yd-floating-root .yd-help-opt.is-active .yd-help-opt-name, #yd-floating-root .yd-floor-picker.is-open .yd-floor-chevron, #yd-floating-root .yd-floor-option.is-selected .yd-floor-opt-head { color: var(--yd-accent); }\n#yd-floating-root .yd-help-opt-badge { font-size: 9.5px; font-weight: 600; padding: 0 5px; border-radius: 999px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); flex-shrink: 0; }\n#yd-floating-root .yd-help-opt-desc { font-size: 11px; line-height: 1.44; color: color-mix(in srgb, var(--yd-fg) 88%, transparent); word-break: break-word; }\n#yd-floating-root .yd-error-banner { display: flex; flex-direction: column; gap: 6px; padding: 7px 9px; border-radius: 7px; border: 1px solid var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); font-size: 11.5px; line-height: 1.45; }\n#yd-floating-root .yd-error-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n#yd-floating-root .yd-rx-toolbar, #yd-floating-root .yd-param-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n#yd-floating-root .yd-rx-params-bar { display: flex; flex-direction: column; gap: 6px; }\n#yd-floating-root .yd-rx-param-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); font-size: 11.5px; color: var(--yd-fg); min-width: 0; }\n#yd-floating-root .yd-rx-param-ctrl { display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; }\n#yd-floating-root .yd-rx-param-label { font-weight: 600; color: var(--yd-fg); opacity: 0.9; white-space: nowrap; }\n#yd-floating-root .yd-rx-param-input { width: 52px; height: 24px; padding: 1px 5px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 11.5px; text-align: center; font-variant-numeric: tabular-nums; outline: none; transition: border-color 160ms ease; }\n#yd-floating-root .yd-rx-param-unit { font-size: 11px; color: var(--yd-muted); white-space: nowrap; }\n#yd-floating-root .yd-rx-row { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--yd-border); background: var(--yd-surface); transition: border-color 160ms ease, background 160ms ease; }\n#yd-floating-root .yd-rx-row.is-enabled { border-color: color-mix(in srgb, var(--yd-accent) 36%, var(--yd-border)); background: color-mix(in srgb, var(--yd-accent) 7%, var(--yd-surface)); }\n#yd-floating-root .yd-switch { position: relative; display: inline-flex; align-items: center; width: 32px; height: 18px; padding: 2px; border-radius: 999px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 14%, transparent); cursor: pointer; flex-shrink: 0; transition: background 180ms ease, border-color 180ms ease, box-shadow 180ms ease; }\n#yd-floating-root .yd-switch:focus-visible, #yd-floating-root .yd-rx-info:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 2px; }\n#yd-floating-root .yd-switch-thumb { width: 12px; height: 12px; border-radius: 50%; background: color-mix(in srgb, var(--yd-fg) 76%, transparent); transform: translateX(0); transition: transform 200ms var(--yd-ease), background 180ms ease; pointer-events: none; }\n#yd-floating-root .yd-switch.is-checked { border-color: var(--yd-accent); background: var(--yd-accent); box-shadow: 0 0 8px var(--yd-glow); }\n#yd-floating-root .yd-switch.is-checked .yd-switch-thumb { background: var(--yd-accent-fg, #ffffff); transform: translateX(14px); }\n#yd-floating-root .yd-rx-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; cursor: pointer; border-radius: 4px; }\n#yd-floating-root .yd-rx-name { font-size: 12px; font-weight: 600; color: var(--yd-fg); line-height: 1.38; white-space: normal; word-break: break-word; }\n#yd-floating-root .yd-rx-meta { font-size: 10.5px; color: var(--yd-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-mem-toolbar, #yd-floating-root .yd-param-inline-num { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }\n#yd-floating-root .yd-mem-toolbar-actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }\n#yd-floating-root .yd-mem-settings-pane { display: flex; flex-direction: column; gap: 9px; flex-shrink: 0; min-width: 0; }\n#yd-floating-root .yd-mem-filters { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 0; }\n#yd-floating-root .yd-mem-filter-btn { border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-muted); border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 600; cursor: pointer; font-family: inherit; transition: border-color 150ms ease, color 150ms ease, background 150ms ease; }\n#yd-floating-root .yd-mem-filter-btn:hover { border-color: var(--yd-accent-border); color: var(--yd-fg); }\n#yd-floating-root .yd-mem-filter-btn.is-active { border-color: var(--yd-accent); background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-check-item input { accent-color: var(--yd-accent); margin: 0; cursor: pointer; }\n#yd-floating-root .yd-mem-check { accent-color: var(--yd-accent); width: 15px; height: 15px; margin: 0; cursor: pointer; flex-shrink: 0; }\n#yd-floating-root .yd-mem-divider { display: flex; align-items: center; gap: 6px; margin: 3px 0; font-size: 10.5px; font-weight: 600; color: var(--yd-danger); }\n#yd-floating-root .yd-mem-divider::before, #yd-floating-root .yd-mem-divider::after { content: \"\"; flex: 1; height: 0; border-top: 1px dashed var(--yd-danger-border); }\n#yd-floating-root .yd-mem-card { display: flex; flex-direction: column; gap: 6px; padding: 9px 10px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); transition: border-color 160ms ease, background 160ms ease; }\n#yd-floating-root .yd-mem-card.is-far { border-style: dashed; opacity: 0.86; }\n#yd-floating-root .yd-mem-card.is-archived { opacity: 0.68; }\n#yd-floating-root .yd-mem-card.is-archived .yd-mem-text { text-decoration: line-through; }\n#yd-floating-root .yd-mem-card.is-selectable { cursor: pointer; }\n#yd-floating-root .yd-mem-card.is-selected { border-color: var(--yd-accent); background: color-mix(in srgb, var(--yd-accent) 8%, var(--yd-surface)); opacity: 1; }\n#yd-floating-root .yd-mem-card-meta { display: flex; align-items: center; gap: 6px; min-width: 0; flex-wrap: wrap; flex: 1; }\n#yd-floating-root .yd-mem-card-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }\n#yd-floating-root .yd-mem-card-foot { display: flex; align-items: center; justify-content: flex-end; gap: 6px; flex-wrap: wrap; padding-top: 5px; border-top: 1px solid color-mix(in srgb, var(--yd-border) 56%, transparent); }\n#yd-floating-root .yd-mem-floor-title, #yd-floating-root .yd-mem-vol-title { font-size: 12px; font-weight: 700; color: var(--yd-fg); font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-mem-badge { font-size: 10.5px; font-weight: 700; padding: 1px 6px; border-radius: 5px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); flex-shrink: 0; }\n#yd-floating-root .yd-mem-badge.is-summary { background: color-mix(in srgb, var(--yd-fg) 8%, transparent); color: var(--yd-fg); border-color: var(--yd-border); }\n#yd-floating-root .yd-mem-badge.is-recap { background: color-mix(in srgb, var(--yd-accent) 18%, transparent); color: var(--yd-accent); border-color: var(--yd-accent); }\n#yd-floating-root .yd-mem-floor { font-size: 10.5px; color: var(--yd-muted); font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-mem-cat-pill { font-size: 10px; font-weight: 600; padding: 0 5px; border-radius: 4px; background: var(--yd-accent-soft); color: var(--yd-accent); border: 1px solid var(--yd-accent-border); }\n#yd-floating-root .yd-mem-arch-pill { font-size: 10px; padding: 0 5px; border-radius: 4px; background: color-mix(in srgb, var(--yd-fg) 10%, transparent); color: var(--yd-muted); }\n#yd-floating-root .yd-mem-text { font-size: 11.5px; line-height: 1.5; color: var(--yd-fg); opacity: 0.92; white-space: pre-wrap; word-break: break-word; }\n#yd-floating-root .yd-mem-empty { padding: 16px 12px; text-align: center; font-size: 11.5px; line-height: 1.55; color: var(--yd-muted); border: 1px dashed var(--yd-border); border-radius: var(--yd-radius-md); }\n#yd-floating-root .yd-mem-mode-tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; padding: 3px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); flex-shrink: 0; }\n#yd-floating-root .yd-mem-mode-btn { min-width: 0; border: 0; background: transparent; color: var(--yd-muted); font-size: 11.5px; font-weight: 600; padding: 5px 6px; border-radius: var(--yd-radius-sm); cursor: pointer; font-family: inherit; transition: background 150ms ease, color 150ms ease; }\n#yd-floating-root .yd-mem-mode-btn:hover { color: var(--yd-fg); }\n#yd-floating-root .yd-mem-mode-btn.is-active { background: var(--yd-accent-soft); color: var(--yd-accent); font-weight: 700; }\n#yd-floating-root .yd-mem-group-head { display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-weight: 700; color: var(--yd-muted); padding: 2px 2px 0; }\n#yd-floating-root .yd-mem-idx-pill { font-size: 10px; font-weight: 700; padding: 0 5px; border-radius: 4px; font-variant-numeric: tabular-nums; background: color-mix(in srgb, var(--yd-fg) 8%, transparent); color: var(--yd-muted); border: 1px solid var(--yd-border); }\n#yd-floating-root .yd-mem-op-row { display: flex; align-items: flex-start; gap: 6px; font-size: 11px; line-height: 1.45; color: var(--yd-fg); opacity: 0.92; padding: 3px 5px; border-radius: 5px; background: color-mix(in srgb, var(--yd-bg) 30%, transparent); }\n#yd-floating-root .yd-mem-op-tag { font-size: 10px; font-weight: 700; padding: 0 5px; border-radius: 4px; flex-shrink: 0; border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-mem-op-tag.is-archive { background: color-mix(in srgb, var(--yd-fg) 10%, transparent); color: var(--yd-muted); border-color: var(--yd-border); }\n#yd-floating-root .yd-mem-op-tag.is-blocked { background: var(--yd-danger-soft); color: var(--yd-danger); border-color: var(--yd-danger-border); }\n#yd-floating-root .yd-mem-op-body { flex: 1; min-width: 0; white-space: pre-wrap; word-break: break-word; }\n#yd-floating-root .yd-mem-preview-pre { margin: 0; padding: 9px 10px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 42%, transparent); font-size: 11px; line-height: 1.55; color: var(--yd-fg); white-space: pre-wrap; word-break: break-word; font-family: inherit; }\n#yd-floating-root .yd-mem-banner-muted { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; border-radius: var(--yd-radius-sm); border: 1px dashed var(--yd-border); font-size: 11px; line-height: 1.45; color: var(--yd-muted); }\n#yd-floating-root .yd-mem-banner-link { flex-shrink: 0; border: none; background: transparent; padding: 0 2px; font-size: 11px; font-weight: 600; color: var(--yd-accent); cursor: pointer; font-family: inherit; white-space: nowrap; }\n#yd-floating-root .yd-mem-banner-link:hover { text-decoration: underline; }\n#yd-floating-root .yd-mem-batch-bar { display: flex; flex-direction: column; gap: 6px; padding: 8px 10px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); flex-shrink: 0; }\n#yd-floating-root .yd-mem-batch-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n#yd-floating-root .yd-mem-batch-count { font-size: 11px; font-weight: 600; color: var(--yd-fg); font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-mem-batch-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }\n#yd-floating-root .yd-mem-vol-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; padding-top: 2px; }\n#yd-floating-root .yd-mem-range-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }\n#yd-floating-root .yd-mem-warn-banner { padding: 7px 9px; border-radius: 7px; border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-fg); font-size: 11px; line-height: 1.45; }\n#yd-floating-root .yd-icon-action.is-locked { border-color: var(--yd-accent-border); color: var(--yd-accent); background: var(--yd-accent-soft); }\n#yd-floating-root .yd-icon-action { width: 26px; height: 26px; padding: 0; border-radius: 6px; border: 1px solid var(--yd-border); background: var(--yd-surface); color: color-mix(in srgb, var(--yd-fg) 78%, transparent); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: border-color 160ms var(--yd-ease), color 160ms var(--yd-ease), background 160ms var(--yd-ease), transform 140ms var(--yd-ease); }\n#yd-floating-root .yd-icon-action.is-danger:hover { border-color: var(--yd-danger-border); color: var(--yd-danger); background: var(--yd-danger-soft); }\n#yd-floating-root .yd-icon-action:active { transform: scale(0.94); }\n#yd-floating-root .yd-modal-backdrop { position: fixed; top: 0; left: 0; right: 0; bottom: 0; width: 100vw; height: 100vh; height: 100dvh; z-index: 10090; display: flex; align-items: center; justify-content: center; padding: 12px; background: var(--yd-modal-backdrop); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }\n#yd-floating-root .yd-modal-backdrop.is-confirm { z-index: 10095; background: rgba(8, 7, 11, 0.62); }\n#yd-floating-root .yd-modal { width: min(440px, 100%); max-height: min(86dvh, 680px); display: flex; flex-direction: column; border-radius: var(--yd-radius-lg); overflow: hidden; background: var(--yd-modal-bg); color: var(--yd-fg); border: 1px solid var(--yd-accent-border); box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 18px 46px rgba(0,0,0,0.44), 0 0 22px var(--yd-glow); backdrop-filter: var(--yd-modal-blur); -webkit-backdrop-filter: var(--yd-modal-blur); animation: yd-modal-pop 160ms var(--yd-ease); }\n#yd-floating-root .yd-modal.is-confirm { width: min(360px, 100%); }\n#yd-floating-root .yd-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; background: color-mix(in srgb, var(--yd-accent) 8%, transparent); border-bottom: 1px solid var(--yd-border); flex-shrink: 0; }\n#yd-floating-root .yd-modal-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 700; color: var(--yd-accent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-modal-body { flex: 1; min-width: 0; min-height: 0; padding: 12px 13px; overflow-x: hidden; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 10px; }\n#yd-floating-root .yd-modal-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; border-top: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-fg) 3%, transparent); flex-shrink: 0; }\n#yd-floating-root .yd-modal-foot-right { display: flex; align-items: center; gap: 7px; margin-left: auto; }\n#yd-floating-root .yd-confirm-msg { font-size: 12.5px; line-height: 1.58; color: var(--yd-fg); opacity: 0.92; word-break: break-word; }\n#yd-floating-root .yd-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n#yd-floating-root .yd-field > .yd-input { flex: 0 0 auto; width: 100%; }\n#yd-floating-root .yd-field-label, #yd-floating-root .yd-param-label { font-size: 11.5px; font-weight: 600; color: var(--yd-fg); opacity: 0.9; }\n#yd-floating-root .yd-field-hint { font-size: 10.5px; color: var(--yd-muted); line-height: 1.4; }\n#yd-floating-root .yd-textarea { width: 100%; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; resize: vertical; outline: none; transition: border-color 160ms ease; }\n#yd-floating-root .yd-select { width: 100%; max-width: 100%; min-width: 0; height: 28px; padding: 3px 7px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 75%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 12px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; outline: none; }\n#yd-floating-root .yd-select option { background: var(--yd-bg); color: var(--yd-fg); }\n#yd-floating-root .yd-floor-picker { display: flex; flex-direction: column; gap: 6px; min-width: 0; width: 100%; }\n#yd-floating-root .yd-floor-trigger { width: 100%; min-width: 0; height: 28px; padding: 3px 8px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 75%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 12px; line-height: 1.25; display: flex; align-items: center; justify-content: space-between; gap: 6px; cursor: pointer; text-align: left; transition: border-color 160ms ease, background 160ms ease; }\n#yd-floating-root .yd-floor-picker.is-open .yd-floor-trigger { border-color: var(--yd-accent); background: color-mix(in srgb, var(--yd-bg) 85%, var(--yd-surface)); }\n#yd-floating-root .yd-floor-trigger-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#yd-floating-root .yd-floor-chevron { display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; color: var(--yd-muted); flex-shrink: 0; transition: color 160ms ease; }\n#yd-floating-root .yd-floor-chevron svg { width: 13px; height: 13px; display: block; pointer-events: none; transition: transform 180ms ease; }\n#yd-floating-root .yd-floor-picker.is-open .yd-floor-chevron svg { transform: rotate(180deg); }\n#yd-floating-root .yd-floor-dropdown { display: none; flex-direction: column; gap: 6px; padding: 7px; border-radius: 8px; border: 1px solid var(--yd-accent-border); background: color-mix(in srgb, var(--yd-bg) 82%, transparent); min-width: 0; }\n#yd-floating-root .yd-input.yd-floor-search { flex: 0 0 auto; width: 100%; background: color-mix(in srgb, var(--yd-bg) 60%, transparent); }\n#yd-floating-root .yd-floor-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 10.5px; color: var(--yd-muted); padding: 0 2px; font-variant-numeric: tabular-nums; }\n#yd-floating-root .yd-floor-list { display: flex; flex-direction: column; gap: 3px; max-height: 200px; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 2px; }\n#yd-floating-root .yd-floor-option { width: 100%; min-width: 0; flex-shrink: 0; display: flex; flex-direction: column; align-items: stretch; gap: 2px; padding: 5px 8px; border-radius: 6px; border: 1px solid transparent; background: transparent; color: var(--yd-fg); font-family: inherit; text-align: left; cursor: pointer; transition: background 140ms ease, border-color 140ms ease, color 140ms ease; }\n#yd-floating-root .yd-floor-option:hover, #yd-floating-root .yd-floor-option.is-active { background: var(--yd-surface); border-color: var(--yd-border); }\n#yd-floating-root .yd-floor-option.is-selected { background: var(--yd-accent-soft); border-color: var(--yd-accent-border); }\n#yd-floating-root .yd-floor-opt-head { font-size: 11px; font-weight: 600; color: var(--yd-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }\n#yd-floating-root .yd-floor-opt-preview { font-size: 11px; line-height: 1.35; color: var(--yd-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }\n#yd-floating-root .yd-floor-empty { padding: 12px 8px; text-align: center; font-size: 11px; color: var(--yd-muted); }\n#yd-floating-root .yd-check-grid { display: flex; flex-wrap: wrap; gap: 6px 10px; }\n#yd-floating-root .yd-check-item { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; cursor: pointer; user-select: none; }\n#yd-floating-root .yd-btn-primary { height: 28px; padding: 0 12px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-accent); background: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; white-space: nowrap; flex-shrink: 0; transition: opacity 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-primary:hover { opacity: 0.9; }\n#yd-floating-root .yd-btn-danger { height: 28px; padding: 0 10px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-danger-border); background: var(--yd-danger-soft); color: var(--yd-danger); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 160ms var(--yd-ease), color 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-danger:hover { background: var(--yd-danger); color: #fff; }\n#yd-floating-root .yd-btn-primary:disabled, #yd-floating-root .yd-btn-danger:disabled { opacity: 0.55; cursor: not-allowed; }\n#yd-floating-root .yd-input { flex: 1; min-width: 0; height: 28px; padding: 3px 8px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg); font-family: inherit; font-size: 12px; outline: none; transition: border-color 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-sm { height: 28px; padding: 0 10px; border-radius: var(--yd-radius-sm); border: 1px solid var(--yd-accent-border); background: var(--yd-accent-soft); color: var(--yd-accent); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; flex-shrink: 0; transition: background 160ms var(--yd-ease), color 160ms var(--yd-ease); }\n#yd-floating-root .yd-btn-sm:hover { background: var(--yd-accent); color: var(--yd-accent-fg, #ffffff); }\n#yd-floating-root .yd-btn-sm.is-disabled { opacity: 0.52; cursor: not-allowed; }\n#yd-floating-root .yd-btn-sm.is-disabled:hover { background: var(--yd-accent-soft); color: var(--yd-accent); }\n#yd-floating-root .yd-chips { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }\n#yd-floating-root .yd-effort-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }\n#yd-floating-root .yd-quick-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }\n#yd-floating-root .yd-param-switch-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 2px; }\n#yd-floating-root .yd-chip {\n  display: inline-flex; align-items: center; justify-content: center; gap: 4px;\n  border: 1px solid var(--yd-border); background: var(--yd-surface); color: var(--yd-fg);\n  border-radius: var(--yd-radius-md); padding: 4px 9px; font-size: 12px; cursor: pointer; font-family: inherit;\n  transition: transform 160ms var(--yd-ease), background 160ms var(--yd-ease), border-color 160ms var(--yd-ease), box-shadow 160ms var(--yd-ease), color 160ms var(--yd-ease);\n}\n#yd-floating-root .yd-switch:hover, #yd-floating-root .yd-floor-trigger:hover, #yd-floating-root .yd-chip:hover { border-color: var(--yd-accent-border); }\n#yd-floating-root .yd-chip:disabled:hover { border-color: var(--yd-border); }\n#yd-floating-root .yd-chip:disabled:active { transform: none; }\n#yd-floating-root .yd-chip.is-active {\n  background: linear-gradient(135deg, color-mix(in srgb, var(--yd-accent) 20%, transparent), color-mix(in srgb, var(--yd-accent) 10%, transparent));\n  border-color: var(--yd-accent); color: var(--yd-accent); font-weight: 600;\n  box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 0 8px var(--yd-glow);\n}\n#yd-floating-root .yd-effort-grid .yd-chip, #yd-floating-root .yd-quick-grid .yd-chip { width: 100%; min-width: 0; text-align: center; padding: 4px; font-size: 11.5px; }\n#yd-floating-root .yd-swatches { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n#yd-floating-root .yd-swatch { width: 22px; height: 22px; border-radius: 50%; padding: 0; cursor: pointer; border: 1.5px solid color-mix(in srgb, var(--yd-fg) 24%, transparent); transition: transform 180ms var(--yd-ease), border-color 180ms ease, box-shadow 180ms ease; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12), 0 1px 3px rgba(0,0,0,0.24); }\n#yd-floating-root .yd-swatch:hover, #yd-floating-root .yd-color-wrap:hover { transform: scale(1.08); }\n#yd-floating-root .yd-swatch:active { transform: scale(0.95); }\n#yd-floating-root .yd-swatch.is-active { border: 2px solid var(--yd-fg); transform: scale(1.06); box-shadow: 0 0 8px var(--yd-glow); }\n#yd-floating-root .yd-color-wrap { position: relative; width: 22px; height: 22px; border-radius: 50%; overflow: hidden; border: 1.5px solid var(--yd-border); display: inline-flex; align-items: center; justify-content: center; background: conic-gradient(#d46b94, #c69352, #59a985, #3b9eff, #9575d8, #d46b94); cursor: pointer; transition: transform 180ms var(--yd-ease); }\n#yd-floating-root .yd-color-wrap.is-active { border: 2px solid var(--yd-fg); transform: scale(1.06); }\n#yd-floating-root .yd-color-input { position: absolute; inset: -4px; width: 34px; height: 34px; opacity: 0; cursor: pointer; border: none; padding: 0; }\n#yd-floating-root .yd-param-card { display: flex; flex-direction: column; gap: 7px; padding: 9px 11px; border-radius: var(--yd-radius-md); border: 1px solid var(--yd-border); background: var(--yd-surface); min-width: 0; }\n#yd-floating-root .yd-param-slider-wrap { display: flex; align-items: center; gap: 8px; }\n#yd-floating-root .yd-range {\n  flex: 1; min-width: 0; height: 4px; margin: 0; cursor: pointer; border-radius: 999px; -webkit-appearance: none; appearance: none; accent-color: var(--yd-accent);\n  background: linear-gradient(to right, var(--yd-accent) var(--yd-pct, 50%), color-mix(in srgb, var(--yd-fg) 14%, transparent) var(--yd-pct, 50%));\n}\n#yd-floating-root .yd-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 13px; height: 13px; border-radius: 50%; background: var(--yd-accent); border: 2px solid var(--yd-bg); box-shadow: 0 1px 4px rgba(0,0,0,0.34); cursor: pointer; transition: transform 140ms ease; }\n#yd-floating-root .yd-range::-webkit-slider-thumb:hover { transform: scale(1.12); }\n#yd-floating-root .yd-range::-moz-range-thumb { width: 13px; height: 13px; border-radius: 50%; background: var(--yd-accent); border: 2px solid var(--yd-bg); box-shadow: 0 1px 4px rgba(0,0,0,0.34); cursor: pointer; }\n#yd-floating-root .yd-num-input { width: 78px; height: 26px; padding: 2px 6px; border-radius: 6px; border: 1px solid var(--yd-border); background: color-mix(in srgb, var(--yd-bg) 55%, transparent); color: var(--yd-fg); font-family: inherit; font-size: 11.5px; text-align: right; outline: none; font-variant-numeric: tabular-nums; transition: border-color 160ms ease; }\n#yd-floating-root .yd-input:focus, #yd-floating-root .yd-textarea:focus, #yd-floating-root .yd-select:focus, #yd-floating-root .yd-num-input:focus, #yd-floating-root .yd-rx-param-input:focus, #yd-floating-root .yd-floor-option.is-selected.is-active, #yd-floating-root .yd-chip.is-active:disabled:hover { border-color: var(--yd-accent); }\n#yd-floating-root .yd-param-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 8px; }\n#yd-floating-root .yd-param-field { display: flex; align-items: center; justify-content: space-between; gap: 5px; }\n#yd-floating-root .yd-param-field .yd-param-label { font-size: 11px; font-weight: 500; opacity: 0.84; }\n#yd-floating-root .yd-param-field .yd-num-input { width: 64px; }\n#yd-floating-root .yd-toast {\n  position: fixed; left: 50vw; top: calc(100vh - 20px); top: calc(100dvh - 20px); z-index: 10099; width: max-content; max-width: calc(100vw - 24px);\n  display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; font-size: 11.5px; line-height: 1.4;\n  padding: 7px 12px; border-radius: var(--yd-radius-lg); border: 1px solid var(--yd-glass-border);\n  background: var(--yd-modal-bg); color: var(--yd-fg); box-shadow: var(--yd-glass-shadow), 0 0 14px var(--yd-glow);\n  backdrop-filter: var(--yd-glass-blur); -webkit-backdrop-filter: var(--yd-glass-blur);\n  opacity: 0; visibility: hidden; pointer-events: none; transform: translate(-50%, calc(-100% + 8px)) scale(0.97);\n  transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 200ms;\n}\n#yd-floating-root .yd-toast.is-error { border-color: var(--yd-danger-border); background: color-mix(in srgb, var(--yd-bg) 92%, var(--yd-danger)); color: var(--yd-danger); }\n#yd-floating-root .yd-toast.is-warn { border-color: var(--yd-warn-border); background: color-mix(in srgb, var(--yd-bg) 92%, var(--yd-warn)); color: var(--yd-fg); }\n#yd-floating-root .yd-toast.show { opacity: 1; visibility: visible; transform: translate(-50%, -100%) scale(1); transition: opacity 200ms var(--yd-ease), transform 200ms var(--yd-ease), visibility 0s linear 0s; }\n#yd-floating-root .yd-toast.show.has-action { pointer-events: auto; }\n#yd-floating-root .yd-toast-msg { min-width: 0; word-break: break-word; }\n#yd-floating-root .yd-toast-action { flex-shrink: 0; border: 1px solid currentColor; background: color-mix(in srgb, currentColor 14%, transparent); color: inherit; border-radius: var(--yd-radius-sm); padding: 2px 8px; font-size: 11px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 160ms var(--yd-ease); }\n#yd-floating-root .yd-toast-action:hover { background: color-mix(in srgb, currentColor 24%, transparent); }\n#yd-floating-root .yd-pill:focus-visible,\n#yd-floating-root .yd-ver-badge:focus-visible,\n#yd-floating-root .yd-tab:focus-visible,\n#yd-floating-root .yd-chip:focus-visible,\n#yd-floating-root .yd-icon-btn:focus-visible,\n#yd-floating-root .yd-help-btn:focus-visible,\n#yd-floating-root .yd-help-close:focus-visible,\n#yd-floating-root .yd-mini-link:focus-visible,\n#yd-floating-root .yd-pref-item:focus-visible,\n#yd-floating-root .yd-btn-sm:focus-visible,\n#yd-floating-root .yd-btn-primary:focus-visible,\n#yd-floating-root .yd-btn-danger:focus-visible,\n#yd-floating-root .yd-swatch:focus-visible,\n#yd-floating-root .yd-color-wrap:focus-within,\n#yd-floating-root .yd-mem-filter-btn:focus-visible,\n#yd-floating-root .yd-mem-mode-btn:focus-visible,\n#yd-floating-root .yd-mem-banner-link:focus-visible,\n#yd-floating-root .yd-mem-check:focus-visible,\n#yd-floating-root .yd-tag-del:focus-visible,\n#yd-floating-root .yd-toast-action:focus-visible,\n#yd-floating-root .yd-floor-trigger:focus-visible,\n#yd-floating-root .yd-floor-option:focus-visible,\n#yd-floating-root .yd-scheme-handle:focus-visible,\n#yd-floating-root .yd-scheme-select:focus-visible,\n#yd-floating-root .yd-scheme-icon-btn:focus-visible,\n#yd-floating-root .yd-scheme-cat-head:focus-visible,\n#yd-floating-root .yd-scheme-field-select:focus-visible,\n#yd-floating-root .yd-scheme-param-select:focus-visible,\n#yd-floating-root .yd-search-input:focus-visible,\n#yd-floating-root .yd-search-clear:focus-visible,\n#yd-floating-root .yd-range:focus-visible { outline: 1.5px solid var(--yd-accent); outline-offset: 2px; }\n@media (max-width: 600px) {\n  #yd-floating-root .yd-drawer { width: calc(100vw - 16px); }\n  #yd-floating-root .yd-toast { top: calc(100vh - 14px); top: calc(100dvh - 14px); max-width: calc(100vw - 20px); }\n  #yd-floating-root .yd-modal-backdrop { padding: 10px; }\n  #yd-floating-root .yd-modal { max-height: calc(100dvh - 20px); }\n  #yd-floating-root .yd-icon-action { width: 32px; height: 32px; }\n  #yd-floating-root .yd-rx-row-actions, #yd-floating-root .yd-mem-card-actions { gap: 6px; }\n  #yd-floating-root .yd-switch { width: 36px; height: 22px; }\n  #yd-floating-root .yd-switch-thumb { width: 14px; height: 14px; }\n  #yd-floating-root .yd-switch.is-checked .yd-switch-thumb { transform: translateX(16px); }\n  #yd-floating-root .yd-swatch, #yd-floating-root .yd-color-wrap { width: 26px; height: 26px; }\n  #yd-floating-root .yd-chip { min-height: 32px; padding: 6px 10px; }\n  #yd-floating-root .yd-tab { min-height: 32px; padding: 7px 2px; font-size: 11px; }\n  #yd-floating-root .yd-icon-btn { min-height: 28px; padding: 0 10px; }\n  #yd-floating-root .yd-icon-btn.is-icon-only { width: 28px; height: 28px; padding: 0; }\n  #yd-floating-root .yd-input { height: 32px; font-size: 16px; }\n  #yd-floating-root .yd-search-input { height: 32px; font-size: 16px; }\n  #yd-floating-root .yd-textarea { font-size: 16px; }\n  #yd-floating-root .yd-select { height: 32px; font-size: 16px; }\n  #yd-floating-root .yd-floor-trigger { height: auto; min-height: 32px; }\n  #yd-floating-root .yd-floor-search { height: 34px; font-size: 16px; }\n  #yd-floating-root .yd-floor-option { min-height: 36px; padding: 6px 8px; }\n  #yd-floating-root .yd-floor-list { max-height: 180px; }\n  #yd-floating-root .yd-num-input { width: 98px; height: 30px; font-size: 16px; }\n  #yd-floating-root .yd-param-field .yd-num-input { width: 72px; }\n  #yd-floating-root .yd-rx-param-input { width: 68px; height: 30px; font-size: 16px; }\n  #yd-floating-root .yd-mem-filter-btn { min-height: 28px; padding: 4px 10px; }\n  #yd-floating-root .yd-mem-mode-btn { min-height: 30px; }\n  #yd-floating-root .yd-mem-banner-link { min-height: 28px; display: inline-flex; align-items: center; }\n  #yd-floating-root .yd-mem-check { width: 17px; height: 17px; }\n  #yd-floating-root .yd-mini-link { min-height: 28px; padding: 3px 9px; display: inline-flex; align-items: center; }\n  #yd-floating-root .yd-ver-badge { min-height: 24px; padding: 2px 4px; }\n  #yd-floating-root .yd-btn-sm, #yd-floating-root .yd-btn-primary, #yd-floating-root .yd-btn-danger { height: 32px; padding: 0 12px; }\n  #yd-floating-root .yd-body { padding: 10px 12px 18px; }\n  #yd-floating-root .yd-scheme-handle { width: 36px; height: 36px; }\n  #yd-floating-root .yd-scheme-icon-btn { height: 32px; }\n  #yd-floating-root .yd-btn-primary.yd-scheme-apply-btn { height: 32px; padding: 0 12px; }\n  #yd-floating-root .yd-select.yd-scheme-select { height: 32px; font-size: 16px; }\n  #yd-floating-root .yd-select.yd-scheme-field-select { height: 30px; font-size: 16px; }\n  #yd-floating-root .yd-select.yd-scheme-param-select { height: 30px; font-size: 16px; width: 108px; }\n  #yd-floating-root .yd-num-input.yd-scheme-param-num { height: 30px; width: 88px; font-size: 16px; }\n  #yd-floating-root .yd-scheme-single-row { grid-template-columns: 74px minmax(0, 1fr); }\n  #yd-floating-root .yd-scheme-multi-grid { padding-left: 88px; }\n  #yd-floating-root .yd-pref-item { min-height: 38px; padding: 10px 12px; }\n  #yd-floating-root .yd-help-btn { width: 26px; height: 26px; font-size: 12px; }\n  #yd-floating-root .yd-help-close { width: 26px; height: 26px; font-size: 16px; }\n  #yd-floating-root .yd-tag-del { padding: 2px 6px; font-size: 15px; }\n}\n@media (max-width: 390px) {\n  #yd-floating-root .yd-tabs { padding: 0 6px; gap: 1px; }\n  #yd-floating-root .yd-param-grid2 { grid-template-columns: 1fr; }\n  #yd-floating-root .yd-param-field .yd-num-input { width: 88px; }\n}\n@media (prefers-reduced-motion: reduce) {\n  #yd-floating-root .yd-pill, #yd-floating-root .yd-pill-orbit, #yd-floating-root .yd-pill-sparkle path, #yd-floating-root .yd-pill-update-dot, #yd-floating-root .yd-body.is-entering > .yd-sec, #yd-floating-root .yd-body.is-entering > .yd-cat-group, #yd-floating-root .yd-modal, #yd-floating-root .yd-help-popover { animation: none !important; }\n  #yd-floating-root * { transition-duration: 0.01ms !important; }\n  #yd-floating-root .yd-drawer, #yd-floating-root.is-open .yd-pill, #yd-floating-root .yd-drawer.is-scheme-open .yd-scheme-handle, #yd-floating-root .yd-scheme-handle:hover, #yd-floating-root .yd-scheme-handle:active, #yd-floating-root .yd-scheme-handle.is-dragging, #yd-floating-root .yd-pill:hover, #yd-floating-root .yd-pill:active, #yd-floating-root .yd-pill.is-dragging, #yd-floating-root .yd-icon-btn:active, #yd-floating-root .yd-tab:active, #yd-floating-root .yd-chip:active, #yd-floating-root .yd-icon-action:active, #yd-floating-root .yd-swatch, #yd-floating-root .yd-swatch:hover, #yd-floating-root .yd-swatch:active, #yd-floating-root .yd-swatch.is-active, #yd-floating-root .yd-color-wrap:hover, #yd-floating-root .yd-color-wrap.is-active, #yd-floating-root .yd-range::-webkit-slider-thumb:hover { transform: none !important; }\n  #yd-floating-root .yd-scheme-sheet { transform: translate(-50%, -50%) !important; }\n  #yd-floating-root .yd-toast { transform: translate(-50%, -100%) !important; }\n}";
  var CARD_CSS_TEXT = ".yd-card,\n.custom-yd-card {\n  margin: 0.65em 0 0.85em 0;\n  border: 1px solid var(--yd-card-border, rgba(238, 233, 242, 0.14));\n  border-radius: 12px;\n  background: var(--yd-card-bg, rgba(23, 23, 28, 0.95));\n  color: var(--yd-card-fg, #eee9f2);\n  overflow: hidden;\n  font-family: var(--mainFontFamily, \"PingFang SC\", \"Microsoft YaHei\", sans-serif);\n  font-size: 0.92em;\n  line-height: 1.7;\n  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.16);\n}\n.yd-card *,\n\n.custom-yd-card * {\n  box-sizing: border-box;\n}\n.yd-card ::selection,\n\n.custom-yd-card ::selection {\n  background: var(--yd-card-accent, #d46b94);\n  color: var(--yd-card-accent-fg, #ffffff);\n}\n\n@keyframes yd-card-reveal {\n  from { opacity: 0; transform: translateY(-3px); }\n  to { opacity: 1; transform: translateY(0); }\n}\n\n.yd-think-box,\n\n\n.custom-yd-think-box { margin: 0.65em 0 0.95em 0; }\n.yd-notes-box,\n\n.custom-yd-notes-box { margin: 0.75em 0 0.7em 0; }\n.yd-summary-box,\n\n.custom-yd-summary-box { margin: 0.8em 0 0.7em 0; }\n.yd-recap-box,\n\n.custom-yd-recap-box { margin: 0.65em 0 0.9em 0; font-size: 0.93em; line-height: 1.72; }\n\n.yd-think-bar,\n\n\n.custom-yd-think-bar,\n\n\n.yd-notes-bar,\n\n\n.custom-yd-notes-bar,\n\n\n.yd-summary-bar,\n\n\n.custom-yd-summary-bar,\n\n\n.yd-recap-bar,\n\n\n.custom-yd-recap-bar {\n  list-style: none;\n  cursor: pointer;\n  padding: 9px 13px;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  background: linear-gradient(180deg, var(--yd-card-accent-soft, rgba(212, 107, 148, 0.14)), var(--yd-card-surface, rgba(255, 255, 255, 0.045)));\n  user-select: none;\n  transition: background 0.2s ease;\n}\n.yd-think-bar::-webkit-details-marker,\n\n.custom-yd-think-bar::-webkit-details-marker,\n\n.yd-notes-bar::-webkit-details-marker,\n\n.custom-yd-notes-bar::-webkit-details-marker,\n\n.yd-summary-bar::-webkit-details-marker,\n\n.custom-yd-summary-bar::-webkit-details-marker,\n\n.yd-recap-bar::-webkit-details-marker,\n\n.custom-yd-recap-bar::-webkit-details-marker,\n\n.yd-think-bar::marker,\n\n.custom-yd-think-bar::marker,\n\n.yd-notes-bar::marker,\n\n.custom-yd-notes-bar::marker,\n\n.yd-summary-bar::marker,\n\n.custom-yd-summary-bar::marker,\n\n.yd-recap-bar::marker,\n\n.custom-yd-recap-bar::marker {\n  display: none;\n  content: \"\";\n}\n.yd-think-bar:hover,\n\n.custom-yd-think-bar:hover,\n\n.yd-notes-bar:hover,\n\n.custom-yd-notes-bar:hover,\n\n.yd-summary-bar:hover,\n\n.custom-yd-summary-bar:hover,\n\n.yd-recap-bar:hover,\n\n.custom-yd-recap-bar:hover {\n  background: linear-gradient(180deg, color-mix(in srgb, var(--yd-card-accent, #d46b94) 22%, transparent), var(--yd-card-surface, rgba(255, 255, 255, 0.045)));\n}\n\n.yd-think-dot,\n\n\n.custom-yd-think-dot,\n\n\n.yd-notes-dot,\n\n\n.custom-yd-notes-dot,\n\n\n.yd-summary-dot,\n\n\n.custom-yd-summary-dot,\n\n\n.yd-recap-dot,\n\n\n.custom-yd-recap-dot {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  flex-shrink: 0;\n  background: var(--yd-card-accent, #d46b94);\n}\n\n.yd-think-title,\n\n\n.custom-yd-think-title,\n\n\n.yd-notes-title,\n\n\n.custom-yd-notes-title,\n\n\n.yd-summary-title,\n\n\n.custom-yd-summary-title,\n\n\n.yd-recap-title,\n\n\n.custom-yd-recap-title {\n  font-weight: 600;\n  color: var(--yd-card-accent, #d46b94);\n  letter-spacing: 0.03em;\n  font-size: 0.93em;\n}\n.yd-recap-title,\n\n.custom-yd-recap-title {\n  font-size: 0.94em;\n}\n\n.yd-think-arrow,\n\n\n.custom-yd-think-arrow,\n\n\n.yd-notes-arrow,\n\n\n.custom-yd-notes-arrow,\n\n\n.yd-summary-arrow,\n\n\n.custom-yd-summary-arrow,\n\n\n.yd-recap-arrow,\n\n\n.custom-yd-recap-arrow {\n  margin-left: auto;\n  display: inline-flex !important;\n  align-items: center;\n  justify-content: center;\n  color: var(--yd-card-muted, #a89fb2);\n  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), color 0.2s ease;\n}\n.yd-think-box[open] .yd-think-arrow,\n\n.custom-yd-think-box[open] .custom-yd-think-arrow,\n\n.yd-notes-box[open] .yd-notes-arrow,\n\n.custom-yd-notes-box[open] .custom-yd-notes-arrow,\n\n.yd-summary-box[open] .yd-summary-arrow,\n\n.custom-yd-summary-box[open] .custom-yd-summary-arrow,\n\n.yd-recap-box[open] .yd-recap-arrow,\n\n.custom-yd-recap-box[open] .custom-yd-recap-arrow {\n  transform: rotate(180deg);\n  color: var(--yd-card-accent, #d46b94);\n}\n.yd-think-box[open] .yd-think-body,\n\n.custom-yd-think-box[open] .custom-yd-think-body,\n\n.yd-notes-box[open] .yd-notes-body,\n\n.custom-yd-notes-box[open] .custom-yd-notes-body,\n\n.yd-summary-box[open] .yd-summary-body,\n\n.custom-yd-summary-box[open] .custom-yd-summary-body,\n\n.yd-recap-box[open] .yd-recap-body,\n\n.custom-yd-recap-box[open] .custom-yd-recap-body {\n  animation: yd-card-reveal 0.2s cubic-bezier(0.22, 1, 0.36, 1);\n}\n\n.yd-think-body,\n\n\n.custom-yd-think-body,\n\n\n.yd-notes-body,\n\n\n.custom-yd-notes-body,\n\n\n.yd-summary-body,\n\n\n.custom-yd-summary-body,\n\n\n.yd-recap-body,\n\n\n.custom-yd-recap-body {\n  padding: 11px 14px 13px 14px;\n  border-top: 1px solid var(--yd-card-border, rgba(238, 233, 242, 0.14));\n  white-space: normal;\n  word-break: break-word;\n  line-height: 1.72;\n  color: var(--yd-card-fg, #eee9f2);\n}\n.yd-think-body,\n\n.custom-yd-think-body {\n  padding: 12px 14px 13px 14px;\n  max-height: 360px;\n  overflow-y: auto;\n  -webkit-overflow-scrolling: touch;\n  overscroll-behavior: contain;\n}\n.yd-recap-body,\n\n.custom-yd-recap-body {\n  padding: 12px 14px 14px 14px;\n  max-height: 520px;\n  overflow-y: auto;\n  -webkit-overflow-scrolling: touch;\n  overscroll-behavior: contain;\n}\n.yd-think-body::-webkit-scrollbar,\n\n.custom-yd-think-body::-webkit-scrollbar,\n\n.yd-recap-body::-webkit-scrollbar,\n\n.custom-yd-recap-body::-webkit-scrollbar {\n  width: 3px;\n}\n.yd-think-body::-webkit-scrollbar-track,\n\n.custom-yd-think-body::-webkit-scrollbar-track,\n\n.yd-recap-body::-webkit-scrollbar-track,\n\n.custom-yd-recap-body::-webkit-scrollbar-track {\n  background: transparent;\n  margin: 5px 0;\n}\n.yd-think-body::-webkit-scrollbar-thumb,\n\n.custom-yd-think-body::-webkit-scrollbar-thumb,\n\n.yd-recap-body::-webkit-scrollbar-thumb,\n\n.custom-yd-recap-body::-webkit-scrollbar-thumb {\n  background: transparent;\n  border-radius: 999px;\n}\n.yd-think-body.is-scrolling::-webkit-scrollbar-thumb,\n\n.custom-yd-think-body.is-scrolling::-webkit-scrollbar-thumb,\n\n.yd-recap-body.is-scrolling::-webkit-scrollbar-thumb,\n\n.custom-yd-recap-body.is-scrolling::-webkit-scrollbar-thumb {\n  background: color-mix(in srgb, var(--yd-card-accent, #d46b94) 48%, transparent);\n}\n.yd-think-body::-webkit-scrollbar-thumb:hover,\n\n.custom-yd-think-body::-webkit-scrollbar-thumb:hover,\n\n.yd-recap-body::-webkit-scrollbar-thumb:hover,\n\n.custom-yd-recap-body::-webkit-scrollbar-thumb:hover,\n\n.yd-think-body::-webkit-scrollbar-thumb:active,\n\n.custom-yd-think-body::-webkit-scrollbar-thumb:active,\n\n.yd-recap-body::-webkit-scrollbar-thumb:active,\n\n.custom-yd-recap-body::-webkit-scrollbar-thumb:active {\n  background: var(--yd-card-accent, #d46b94);\n}\n.yd-think-body::-webkit-scrollbar-button,\n\n.custom-yd-think-body::-webkit-scrollbar-button,\n\n.yd-recap-body::-webkit-scrollbar-button,\n\n.custom-yd-recap-body::-webkit-scrollbar-button {\n  display: none;\n  height: 0;\n  width: 0;\n}\n\n.yd-think-body p,\n\n\n.custom-yd-think-body p,\n\n\n.yd-notes-body p,\n\n\n.custom-yd-notes-body p,\n\n\n.yd-summary-body p,\n\n\n.custom-yd-summary-body p,\n\n\n.yd-recap-body p,\n\n\n.custom-yd-recap-body p {\n  margin: 0.34em 0;\n}\n.yd-think-body p:empty,\n\n.custom-yd-think-body p:empty,\n\n.yd-think-body br + br,\n\n.custom-yd-think-body br + br,\n\n.yd-think-body > br:first-child,\n\n.custom-yd-think-body > br:first-child,\n\n.yd-think-body > br:last-child,\n\n.custom-yd-think-body > br:last-child,\n\n.yd-notes-body p:empty,\n\n.custom-yd-notes-body p:empty,\n\n.yd-notes-body br + br,\n\n.custom-yd-notes-body br + br,\n\n.yd-notes-body > br:first-child,\n\n.custom-yd-notes-body > br:first-child,\n\n.yd-notes-body > br:last-child,\n\n.custom-yd-notes-body > br:last-child,\n\n.yd-summary-body p:empty,\n\n.custom-yd-summary-body p:empty,\n\n.yd-summary-body br + br,\n\n.custom-yd-summary-body br + br,\n\n.yd-summary-body > br:first-child,\n\n.custom-yd-summary-body > br:first-child,\n\n.yd-summary-body > br:last-child,\n\n.custom-yd-summary-body > br:last-child,\n\n.yd-recap-body p:empty,\n\n.custom-yd-recap-body p:empty,\n\n.yd-recap-body br + br,\n\n.custom-yd-recap-body br + br,\n\n.yd-recap-body > br:first-child,\n\n.custom-yd-recap-body > br:first-child,\n\n.yd-recap-body > br:last-child,\n\n.custom-yd-recap-body > br:last-child {\n  display: none;\n}\n.yd-think-body ul,\n\n.custom-yd-think-body ul,\n\n.yd-think-body ol,\n\n.custom-yd-think-body ol,\n\n.yd-notes-body ul,\n\n.custom-yd-notes-body ul,\n\n.yd-notes-body ol,\n\n.custom-yd-notes-body ol,\n\n.yd-summary-body ul,\n\n.custom-yd-summary-body ul,\n\n.yd-summary-body ol,\n\n.custom-yd-summary-body ol,\n\n.yd-recap-body ul,\n\n.custom-yd-recap-body ul,\n\n.yd-recap-body ol,\n\n.custom-yd-recap-body ol {\n  margin: 0.3em 0;\n  padding-left: 1.35em;\n}\n.yd-think-body li,\n\n.custom-yd-think-body li,\n\n.yd-notes-body li,\n\n.custom-yd-notes-body li,\n\n.yd-summary-body li,\n\n.custom-yd-summary-body li,\n\n.yd-recap-body li,\n\n.custom-yd-recap-body li {\n  margin: 0.17em 0;\n}\n.yd-think-body li p,\n\n.custom-yd-think-body li p,\n\n.yd-notes-body li p,\n\n.custom-yd-notes-body li p,\n\n.yd-summary-body li p,\n\n.custom-yd-summary-body li p,\n\n.yd-recap-body li p,\n\n.custom-yd-recap-body li p {\n  margin: 0;\n}\n.yd-think-body h1,\n\n.custom-yd-think-body h1,\n\n.yd-think-body h2,\n\n.custom-yd-think-body h2,\n\n.yd-think-body h3,\n\n.custom-yd-think-body h3,\n\n.yd-think-body h4,\n\n.custom-yd-think-body h4,\n\n.yd-recap-body h1,\n\n.custom-yd-recap-body h1,\n\n.yd-recap-body h2,\n\n.custom-yd-recap-body h2,\n\n.yd-recap-body h3,\n\n.custom-yd-recap-body h3,\n\n.yd-recap-body h4,\n\n.custom-yd-recap-body h4 {\n  margin: 0.45em 0 0.22em 0;\n  font-size: 0.98em;\n  font-weight: 600;\n  line-height: 1.45;\n  color: var(--yd-card-fg, #eee9f2);\n}\n.yd-think-body blockquote,\n\n.custom-yd-think-body blockquote {\n  margin: 0.35em 0;\n  padding-left: 0.75em;\n  border-left: 2px solid color-mix(in srgb, var(--yd-card-accent, #d46b94) 48%, transparent);\n  color: var(--yd-card-muted, #a89fb2);\n}\n.yd-think-body hr,\n\n.custom-yd-think-body hr {\n  margin: 0.5em 0;\n  border: none;\n  border-top: 1px solid var(--yd-card-border, rgba(238, 233, 242, 0.14));\n}\n.yd-think-body > :first-child,\n\n.custom-yd-think-body > :first-child,\n\n.yd-notes-body > :first-child,\n\n.custom-yd-notes-body > :first-child,\n\n.yd-summary-body > :first-child,\n\n.custom-yd-summary-body > :first-child,\n\n.yd-recap-body > :first-child,\n\n.custom-yd-recap-body > :first-child {\n  margin-top: 0;\n}\n.yd-think-body > :last-child,\n\n.custom-yd-think-body > :last-child,\n\n.yd-notes-body > :last-child,\n\n.custom-yd-notes-body > :last-child,\n\n.yd-summary-body > :last-child,\n\n.custom-yd-summary-body > :last-child,\n\n.yd-recap-body > :last-child,\n\n.custom-yd-recap-body > :last-child {\n  margin-bottom: 0;\n}\n\n.yd-scene-card,\n\n\n.custom-yd-scene-card {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  margin: 0.45em 0 0.85em 0;\n  padding: 7px 12px;\n  border: 1px solid var(--yd-card-border, rgba(238, 233, 242, 0.14));\n  border-radius: 12px;\n  background: linear-gradient(90deg, var(--yd-card-accent-soft, rgba(212, 107, 148, 0.14)), transparent 70%), var(--yd-card-bg, rgba(23, 23, 28, 0.95));\n  font-size: 0.86em;\n  line-height: 1.5;\n  color: var(--yd-card-fg, #eee9f2);\n}\n.yd-scene-badge,\n\n.custom-yd-scene-badge {\n  flex-shrink: 0;\n  font-size: 0.78em;\n  font-weight: 600;\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--yd-card-accent-soft, rgba(212, 107, 148, 0.14));\n  color: var(--yd-card-accent, #d46b94);\n  border: 1px solid color-mix(in srgb, var(--yd-card-accent, #d46b94) 34%, transparent);\n  letter-spacing: 0.03em;\n}\n.yd-scene-text,\n\n.custom-yd-scene-text {\n  min-width: 0;\n  word-break: break-word;\n  color: var(--yd-card-fg, #eee9f2);\n}\n.yd-scene-text.is-segmented,\n\n.custom-yd-scene-text.is-segmented {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 0 7px;\n}\n.yd-scene-seg,\n\n.custom-yd-scene-seg {\n  min-width: 0;\n  word-break: break-word;\n}\n.yd-scene-sep,\n\n.custom-yd-scene-sep {\n  display: inline-block;\n  width: 1px;\n  height: 0.85em;\n  background: var(--yd-card-border, rgba(238, 233, 242, 0.24));\n  flex-shrink: 0;\n}\n\n@media (max-width: 600px) {\n  .yd-think-bar,\n\n  .custom-yd-think-bar,\n\n  .yd-notes-bar,\n\n  .custom-yd-notes-bar,\n\n  .yd-summary-bar,\n\n  .custom-yd-summary-bar,\n\n  .yd-recap-bar,\n\n  .custom-yd-recap-bar {\n    padding: 8px 11px;\n    gap: 7px;\n  }\n  .yd-think-body,\n\n  .custom-yd-think-body,\n\n  .yd-notes-body,\n\n  .custom-yd-notes-body,\n\n  .yd-summary-body,\n\n  .custom-yd-summary-body,\n\n  .yd-recap-body,\n\n  .custom-yd-recap-body {\n    padding: 10px 12px 11px 12px;\n  }\n  .yd-think-body,\n\n  .custom-yd-think-body { max-height: 280px; }\n  .yd-recap-body,\n\n  .custom-yd-recap-body { max-height: 360px; }\n  .yd-scene-card,\n\n  .custom-yd-scene-card {\n    padding: 6px 10px;\n    gap: 7px;\n    font-size: 0.84em;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .yd-think-box[open] .yd-think-body,\n\n  .custom-yd-think-box[open] .custom-yd-think-body,\n\n  .yd-notes-box[open] .yd-notes-body,\n\n  .custom-yd-notes-box[open] .custom-yd-notes-body,\n\n  .yd-summary-box[open] .yd-summary-body,\n\n  .custom-yd-summary-box[open] .custom-yd-summary-body,\n\n  .yd-recap-box[open] .yd-recap-body,\n\n  .custom-yd-recap-box[open] .custom-yd-recap-body {\n    animation: none;\n  }\n  .yd-think-arrow,\n\n  .custom-yd-think-arrow,\n\n  .yd-notes-arrow,\n\n  .custom-yd-notes-arrow,\n\n  .yd-summary-arrow,\n\n  .custom-yd-summary-arrow,\n\n  .yd-recap-arrow,\n\n  .custom-yd-recap-arrow,\n\n  .yd-think-bar,\n\n  .custom-yd-think-bar,\n\n  .yd-notes-bar,\n\n  .custom-yd-notes-bar,\n\n  .yd-summary-bar,\n\n  .custom-yd-summary-bar,\n\n  .yd-recap-bar,\n\n  .custom-yd-recap-bar {\n    transition: none;\n  }\n}\n\n.yd-note-op-tag,\n\n\n.custom-yd-note-op-tag {\n  display: inline-block;\n  margin-right: 0.4em;\n  padding: 0.05em 0.42em;\n  border-radius: 4px;\n  font-size: 0.8em;\n  font-weight: 700;\n  line-height: 1.4;\n  vertical-align: baseline;\n  background: var(--yd-card-accent-soft);\n  color: var(--yd-card-accent);\n  border: 1px solid var(--yd-card-accent);\n}\n\n.yd-note-op-tag.is-archive,\n\n\n.custom-yd-note-op-tag.is-archive {\n  background: transparent;\n  color: var(--yd-card-muted);\n  border-color: var(--yd-card-border);\n}\n\n.yd-note-op-text,\n\n\n.custom-yd-note-op-text {\n  word-break: break-word;\n}";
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
  function resolvePresetApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const getPreset = window.getPreset || th && th.getPreset || hw && hw.getPreset || null;
    const updatePresetWith = window.updatePresetWith || th && th.updatePresetWith || hw && hw.updatePresetWith || null;
    const replacePreset = window.replacePreset || th && th.replacePreset || hw && hw.replacePreset || null;
    const getLoadedPresetName = window.getLoadedPresetName || th && th.getLoadedPresetName || hw && hw.getLoadedPresetName || null;
    if (!getPreset || !updatePresetWith) return null;
    return {
      getPreset,
      updatePresetWith,
      replacePreset,
      getLoadedPresetName
    };
  }
  function resolveRegexApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const getTavernRegexes = window.getTavernRegexes || th && th.getTavernRegexes || hw && hw.getTavernRegexes || null;
    const updateTavernRegexesWith = window.updateTavernRegexesWith || th && th.updateTavernRegexesWith || hw && hw.updateTavernRegexesWith || null;
    if (!getTavernRegexes || !updateTavernRegexesWith) return null;
    return {
      getTavernRegexes,
      updateTavernRegexesWith
    };
  }
  function resolveGlobalVarsApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const getVariables = window.getVariables || th && th.getVariables || hw && hw.getVariables || null;
    const updateVariablesWith = window.updateVariablesWith || th && th.updateVariablesWith || hw && hw.updateVariablesWith || null;
    if (!getVariables || !updateVariablesWith) return null;
    return {
      getVariables,
      updateVariablesWith
    };
  }
  function resolveChatVarsApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const getVariables = window.getVariables || th && th.getVariables || hw && hw.getVariables || null;
    const updateVariablesWith = window.updateVariablesWith || th && th.updateVariablesWith || hw && hw.updateVariablesWith || null;
    const replaceVariables = window.replaceVariables || th && th.replaceVariables || hw && hw.replaceVariables || null;
    if (!getVariables || !updateVariablesWith && !replaceVariables) return null;
    return {
      getVariables,
      updateVariablesWith,
      replaceVariables
    };
  }
  async function patchChatVariables(chatVarsApi, patchFn) {
    if (typeof chatVarsApi.updateVariablesWith === "function") {
      await Promise.resolve(chatVarsApi.updateVariablesWith(function(vars) {
        const next = vars && typeof vars === "object" && !Array.isArray(vars) ? vars : {};
        patchFn(next);
        return next;
      }, { type: "chat" }));
      return;
    }
    const cur = chatVarsApi.getVariables({ type: "chat" });
    const copy = cur && typeof cur === "object" && !Array.isArray(cur) ? Object.assign({}, cur) : {};
    patchFn(copy);
    await Promise.resolve(chatVarsApi.replaceVariables(copy, { type: "chat" }));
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
        error: "读取创作便笺失败：" + (err && err.message ? err.message : String(err)),
        store: createEmptyNotesStore()
      };
    }
  }
  async function writeChatNotesStoreAndPrompt(nextStore, notesEnabled) {
    const chatVarsApi = resolveChatVarsApi();
    if (!chatVarsApi) throw new Error("未检测到会话变量接口，请确认已启用酒馆助手");
    const cleanStore = normalizeNotesStore(nextStore);
    const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore).text : "";
    await patchChatVariables(chatVarsApi, function(vars) {
      vars[NOTES_STORE_VAR] = cleanStore;
      vars[NOTES_PROMPT_VAR] = promptText;
    });
    return { store: cleanStore, promptText };
  }
  async function syncChatNotesPromptVar(store, notesEnabled) {
    const chatVarsApi = resolveChatVarsApi();
    if (!chatVarsApi) return "";
    const cleanStore = normalizeNotesStore(store);
    const promptText = notesEnabled ? renderNotesModuleBlock(cleanStore).text : "";
    await patchChatVariables(chatVarsApi, function(vars) {
      vars[NOTES_PROMPT_VAR] = promptText;
    });
    return promptText;
  }
  function resolveGenerateRawApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const generateRaw = window.generateRaw || th && th.generateRaw || hw && hw.generateRaw || null;
    return typeof generateRaw === "function" ? generateRaw : null;
  }
  function resolveScriptButtonsApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const getButtonEvent = window.getButtonEvent || th && th.getButtonEvent || hw && hw.getButtonEvent || null;
    const appendInexistentScriptButtons = window.appendInexistentScriptButtons || th && th.appendInexistentScriptButtons || hw && hw.appendInexistentScriptButtons || null;
    const eventOn = window.eventOn || th && th.eventOn || hw && hw.eventOn || null;
    return {
      getButtonEvent: typeof getButtonEvent === "function" ? getButtonEvent : null,
      appendInexistentScriptButtons: typeof appendInexistentScriptButtons === "function" ? appendInexistentScriptButtons : null,
      eventOn: typeof eventOn === "function" ? eventOn : null
    };
  }
  function resolveActiveChatId() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const getCurrentChatId = window.getCurrentChatId || th && th.getCurrentChatId || hw && hw.getCurrentChatId || null;
    if (typeof getCurrentChatId === "function") {
      try {
        const val = getCurrentChatId();
        const trimmed = typeof val === "string" ? val.trim() : val === null || val === void 0 ? "" : String(val).trim();
        return { known: true, chatId: trimmed || null };
      } catch (e) {
      }
    }
    const st = window.SillyTavern || hw && hw.SillyTavern || null;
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
  function resolveChatMessagesApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const getLastMessageId = window.getLastMessageId || th && th.getLastMessageId || hw && hw.getLastMessageId || null;
    const getChatMessages = window.getChatMessages || th && th.getChatMessages || hw && hw.getChatMessages || null;
    const setChatMessages = window.setChatMessages || th && th.setChatMessages || hw && hw.setChatMessages || null;
    const createChatMessages = window.createChatMessages || th && th.createChatMessages || hw && hw.createChatMessages || null;
    const deleteChatMessages = window.deleteChatMessages || th && th.deleteChatMessages || hw && hw.deleteChatMessages || null;
    if (!getChatMessages || !setChatMessages) return null;
    return {
      getLastMessageId,
      getChatMessages,
      setChatMessages,
      createChatMessages: typeof createChatMessages === "function" ? createChatMessages : null,
      deleteChatMessages: typeof deleteChatMessages === "function" ? deleteChatMessages : null
    };
  }
  function resolveHostEventsApi() {
    const hw = getHostWin();
    const th = window.TavernHelper || hw && hw.TavernHelper || null;
    const eventOn = window.eventOn || th && th.eventOn || hw && hw.eventOn || null;
    const tavernEvents = window.tavern_events || th && th.tavern_events || hw && hw.tavern_events || null;
    if (typeof eventOn !== "function" || !tavernEvents || typeof tavernEvents !== "object") {
      return null;
    }
    return {
      eventOn,
      tavernEvents
    };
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
      const rawText = msg.message !== void 0 ? msg.message : msg.mes !== void 0 ? msg.mes : "";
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
      collapsedSections: createDefaultCollapsedSections()
    };
  }
  function normalizePanelStateSlice(raw) {
    const parsed = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const tab = parsed.activeTab;
    const collapsed = parsed.collapsedSections && typeof parsed.collapsedSections === "object" && !Array.isArray(parsed.collapsedSections) ? Object.assign({}, parsed.collapsedSections) : createDefaultCollapsedSections();
    return {
      open: Boolean(parsed.open),
      activeTab: tab === "params" || tab === "regex" || tab === "memory" || tab === "assistant" ? tab : "preset",
      xRatio: typeof parsed.xRatio === "number" ? clampNumber(parsed.xRatio, 0, 1) : 0.92,
      yRatio: typeof parsed.yRatio === "number" ? clampNumber(parsed.yRatio, 0, 1) : 0.24,
      schemeSide: parsed.schemeSide === "left" ? "left" : "right",
      schemeYRatio: typeof parsed.schemeYRatio === "number" ? clampNumber(parsed.schemeYRatio, 0, 1) : 0.88,
      collapsedSections: collapsed
    };
  }
  function normalizeMemoryPrefsSlice(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return {
      autoVolumeEnabled: typeof src.autoVolumeEnabled === "boolean" ? src.autoVolumeEnabled : DEFAULT_AUTO_VOLUME_ENABLED,
      volumeBatchSize: normalizeVolumeBatchSize(src.volumeBatchSize)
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
      autoUpdate: typeof src.autoUpdate === "boolean" ? src.autoUpdate : true,
      pillEdgeTuck: typeof src.pillEdgeTuck === "boolean" ? src.pillEdgeTuck : false,
      lastSeenVersion: typeof src.lastSeenVersion === "string" ? src.lastSeenVersion.trim() : "",
      memory: normalizeMemoryPrefsSlice(src.memory)
    };
  }
  function loadAssistantPrefs() {
    try {
      const raw = getHostWin().localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.schemaVersion === PREFS_SCHEMA_VERSION) {
          return normalizePrefsObject(parsed);
        }
        return normalizePrefsObject({});
      }
    } catch (e) {
    }
    return normalizePrefsObject({});
  }
  function saveAssistantPrefs(prefs) {
    try {
      getHostWin().localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(normalizePrefsObject(prefs)));
    } catch (e) {
    }
  }
  function resetAssistantPrefs(keepOpenTab) {
    const keep = keepOpenTab && typeof keepOpenTab === "object" ? keepOpenTab : {};
    const basePanel = createDefaultPanelState();
    if ("open" in keep) basePanel.open = Boolean(keep.open);
    if (keep.activeTab) basePanel.activeTab = normalizePanelStateSlice({ activeTab: keep.activeTab }).activeTab;
    const resolved = resolveCardThemeTokens(DEFAULT_CARD_THEME_CONFIG, DEFAULT_PANEL_ACCENT);
    const nextPrefs = {
      panel: basePanel,
      panelAccent: DEFAULT_PANEL_ACCENT,
      cardTheme: Object.assign({}, resolved.config, { resolvedTokens: resolved.tokens }),
      autoUpdate: true,
      pillEdgeTuck: false,
      lastSeenVersion: typeof PRESET_VERSION === "string" && !/^__/.test(PRESET_VERSION) ? PRESET_VERSION : "",
      memory: normalizeMemoryPrefsSlice({})
    };
    saveAssistantPrefs(nextPrefs);
    return nextPrefs;
  }
  function loadPanelState() {
    return loadAssistantPrefs().panel;
  }
  function savePanelState(state) {
    const prefs = loadAssistantPrefs();
    prefs.panel = normalizePanelStateSlice(state);
    saveAssistantPrefs(prefs);
  }
  function loadPanelAccent() {
    return loadAssistantPrefs().panelAccent || DEFAULT_PANEL_ACCENT;
  }
  function savePanelAccent(hex) {
    const prefs = loadAssistantPrefs();
    prefs.panelAccent = normalizeHex(hex) || DEFAULT_PANEL_ACCENT;
    saveAssistantPrefs(prefs);
    return prefs.panelAccent;
  }
  function loadCardTheme() {
    return normalizeCardThemeConfig(loadAssistantPrefs().cardTheme);
  }
  function saveCardTheme(cfg, resolvedTokens) {
    const prefs = loadAssistantPrefs();
    const norm = normalizeCardThemeConfig(cfg);
    prefs.cardTheme = resolvedTokens && typeof resolvedTokens === "object" ? Object.assign({}, norm, { resolvedTokens }) : norm;
    saveAssistantPrefs(prefs);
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
    return normalizeMemoryPrefsSlice(loadAssistantPrefs().memory);
  }
  function saveMemoryPrefs(patch) {
    const prefs = loadAssistantPrefs();
    const nextMem = Object.assign({}, normalizeMemoryPrefsSlice(prefs.memory), patch && typeof patch === "object" ? patch : {});
    prefs.memory = normalizeMemoryPrefsSlice(nextMem);
    saveAssistantPrefs(prefs);
    return prefs.memory;
  }
  function ensureStyles(hd) {
    const old = hd.getElementById(STYLE_EL_ID);
    if (old) old.remove();
    const style = hd.createElement("style");
    style.id = STYLE_EL_ID;
    style.textContent = PANEL_CSS_TEXT;
    (hd.head || hd.documentElement).appendChild(style);
  }
  function ensureCardStyles(hd) {
    const old = hd.getElementById(CARD_STYLE_EL_ID);
    if (old) old.remove();
    const style = hd.createElement("style");
    style.id = CARD_STYLE_EL_ID;
    style.textContent = CARD_CSS_TEXT;
    (hd.head || hd.documentElement).appendChild(style);
  }

  // raw_data_cache/ui/panel/app/draft_sanitizer.js
  function createDraftSanitizer(deps) {
    const { store, queues } = deps;
    const queuedIds = /* @__PURE__ */ new Set();
    let isSanitizing = false;
    let activeId = null;
    async function run(targetIdHint) {
      if (store.isCleaned()) return false;
      const chatApi = resolveChatMessagesApi();
      if (!chatApi) return false;
      const target = readLatestAssistantMessage(chatApi, targetIdHint);
      if (!target || !target.text) return false;
      const nextText = sanitizeDraftInnerTags(target.text);
      if (nextText === target.text) return false;
      isSanitizing = true;
      activeId = target.messageId;
      store.beginSelfUpdate();
      try {
        await Promise.resolve(
          chatApi.setChatMessages([{ message_id: target.messageId, message: nextText }], { refresh: "affected" })
        );
        return true;
      } catch (e) {
        return false;
      } finally {
        isSanitizing = false;
        activeId = null;
        store.endSelfUpdate();
      }
    }
    function queue(targetIdHint) {
      if (store.isCleaned()) return;
      const hasNumericId = typeof targetIdHint === "number" && isFinite(targetIdHint) && targetIdHint >= 0;
      const key = hasNumericId ? Math.floor(targetIdHint) : "__latest__";
      if (isSanitizing && key === activeId) return;
      if (queuedIds.has(key)) return;
      queuedIds.add(key);
      return queues.enqueueDraft(function() {
        queuedIds.delete(key);
        return run(key === "__latest__" ? null : key);
      }).catch(function() {
        queuedIds.delete(key);
      });
    }
    return { run, queue };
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
          outcome = { ok: false, error: loaded.error || "读取创作便笺失败" };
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
          outcome = { ok: false, error: "保存创作便笺失败：" + (err && err.message ? err.message : String(err)) };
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
            ui.showToast("已拦截 " + res.blockedCount + " 条对锁定便笺的改动");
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
      const merged = mergePresetRegexes(liveList, presetScripts);
      return resolveSummaryDepthConfig(merged).memoryDepth;
    }
    function loadAllChatMessagesWithSwipesSafe(chatApi) {
      if (!chatApi || !chatApi.getChatMessages) return null;
      try {
        const lastId = chatApi.getLastMessageId ? chatApi.getLastMessageId() : -1;
        if (typeof lastId !== "number" || !isFinite(lastId) || lastId < 0) return [];
        const res = chatApi.getChatMessages("0-" + lastId, { include_swipes: true });
        return Array.isArray(res) ? res : [];
      } catch (e) {
        try {
          const fallback = chatApi.getChatMessages("0-{{lastMessageId}}", { include_swipes: true });
          return Array.isArray(fallback) ? fallback : [];
        } catch (e2) {
          return null;
        }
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
        try {
          const fallback = chatApi.getChatMessages("0-{{lastMessageId}}");
          return Array.isArray(fallback) ? fallback : [];
        } catch (e2) {
          return null;
        }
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
        const formattedMsg = formatVolumeRecapMessage(cleanTitle, p.text);
        const targetIds = Array.isArray(p.targetMessageIds) && p.targetMessageIds.length > 0 ? p.targetMessageIds.slice().sort(function(a, b) {
          return a - b;
        }) : plainMsgs.filter(function(m, idx) {
          if (!m || isVolumeMessage(m) || isMessageHiddenFlag(m)) return false;
          const mid = typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : idx;
          return mid >= p.startFloor && mid <= p.endFloor;
        }).map(function(m, idx) {
          return typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : idx;
        });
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
      return queues.runAutoVolume(async function() {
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
        const genApi = resolveGenerateRawApi();
        if (!chatApi || !chatApi.createChatMessages || !genApi) return;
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
        let srcMsgs = [];
        try {
          srcMsgs = extractVolumeSourceMessages(pickedMsgs, plan.startFloor, plan.endFloor);
        } catch (e) {
          return;
        }
        if (!srcMsgs.length) return;
        const snapChatId = chatState.chatId;
        const ui = getUi();
        if (ui && ui.showToast) ui.showToast("正在后台自动总结「" + plan.title + "」（" + targetIds.length + " 楼）…");
        try {
          const reqPayload = buildVolumeSummaryPrompt(srcMsgs, { historyVolumes: plan.historyVolumes });
          const rawRes = await Promise.resolve(genApi(reqPayload));
          if (store.isCleaned()) return;
          const curChat = resolveActiveChatId();
          if (snapChatId !== null && curChat.known && curChat.chatId !== snapChatId) {
            if (ui && ui.showToast) ui.showToast("聊天已切换，自动总结结果已丢弃");
            return;
          }
          const outText = typeof rawRes === "string" ? rawRes.trim() : String(rawRes || "").trim();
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
    const { applyFactoryReset, renderFromPreset, isAutoUpdateEnabled, setAutoUpdateEnabled, isPillEdgeTuckEnabled, setPillEdgeTuckEnabled, refreshCardTheme, getCurrentBaseVerTag, getUpdateState, runInitialUpdateCheck, runDownloadPresetUpdate, openReleaseNotice } = ctx;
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
    function syncCardAppearanceControls(view, resolved) {
      if (!view || !resolved) return;
      const cfg = resolved.config || loadCardTheme();
      const isPresetBg = CARD_BG_SWATCHES.some(function(sw) {
        return sw.hex === cfg.bgHex;
      });
      Object.keys(view.cardBgSwatches).forEach(function(hex) {
        const dot = view.cardBgSwatches[hex];
        if (dot) dot.classList.toggle("is-active", cfg.bgHex === hex);
      });
      view.cardBgCustomWrap.classList.toggle("is-active", !isPresetBg);
      if (view.cardBgInput.value !== cfg.bgHex) {
        view.cardBgInput.value = cfg.bgHex;
      }
      if (view.cardBgValueEl) {
        view.cardBgValueEl.textContent = formatColorValue(CARD_BG_SWATCHES, cfg.bgHex);
      }
      const syncOn = Boolean(cfg.syncAccent);
      view.cardSyncSwitch.classList.toggle("is-checked", syncOn);
      view.cardSyncSwitch.setAttribute("aria-checked", String(syncOn));
      if (view.pillTuckSwitch) {
        const tuckOn = isPillEdgeTuckEnabled();
        view.pillTuckSwitch.classList.toggle("is-checked", tuckOn);
        view.pillTuckSwitch.setAttribute("aria-checked", String(tuckOn));
      }
      view.cardAccentRow.style.display = syncOn ? "none" : "";
      if (!syncOn) {
        const isPresetAccent = COLOR_SWATCHES.some(function(sw) {
          return sw.hex === cfg.customAccentHex;
        });
        Object.keys(view.cardAccentSwatches).forEach(function(hex) {
          const dot = view.cardAccentSwatches[hex];
          if (dot) dot.classList.toggle("is-active", cfg.customAccentHex === hex);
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
        baseVerLabel
      });
      const baseTag = formatVerTag(baseVerLabel || PRESET_VERSION);
      if (view.verTitleEl) {
        view.verTitleEl.textContent = "当前版本 " + baseTag;
      }
      if (view.verBadgeEl) {
        const hasNew = btnState.phase === "update";
        view.verBadgeEl.style.display = hasNew ? "" : "none";
        if (hasNew) {
          view.verBadgeEl.textContent = formatVerTag(upd.updateCheckResult && upd.updateCheckResult.remoteVersion) + " 可用";
        }
      }
      view.statusEl.textContent = resolveCompactUpdateDesc(btnState, baseVerLabel);
      const autoOn = isAutoUpdateEnabled();
      view.autoSwitch.classList.toggle("is-checked", autoOn);
      view.autoSwitch.setAttribute("aria-checked", String(autoOn));
      if (view.updateActionBtn) {
        view.updateActionBtn.textContent = btnState.label;
        view.updateActionBtn.disabled = btnState.disabled;
        view.updateActionBtn.classList.toggle("is-active", btnState.highlighted);
        view.updateActionBtn.title = btnState.title;
        view.updateActionBtn.setAttribute("data-yd-update-phase", btnState.phase);
      }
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
        saveCardTheme(nextCfg);
        refreshCardTheme();
      }
      function saveAndApplyPanelColor(chosenHex) {
        savePanelAccent(chosenHex);
        renderFromPreset({ preserveScroll: true, reposition: false });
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
        tuckDesc.textContent = "靠边停放片刻后缩进一半，轻点展开";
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
          syncCardAppearanceControls(view, resolveCardThemeTokens(loadCardTheme(), loadPanelAccent()));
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
        updateActionBtn.className = "yd-chip";
        updateActionBtn.setAttribute("data-yd-action", "update-action");
        updateActionBtn.textContent = "检查更新";
        updateActionBtn.title = "立即连接更新源检查是否有新版本";
        updateActionBtn.addEventListener("click", function() {
          const upd = getUpdateState();
          if (updateActionBtn.disabled || upd.isCheckingUpdate || upd.isDownloadingUpdate) return;
          const btnState = resolveUpdateButtonState(upd.updateCheckResult, {
            isCheckingUpdate: upd.isCheckingUpdate,
            isDownloadingUpdate: upd.isDownloadingUpdate,
            baseVerLabel: getCurrentBaseVerTag()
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
        autoDesc.textContent = "开启后进入面板时自动连接更新源";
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
          renderFromPreset({ preserveScroll: true, reposition: false });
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
        list.appendChild(repoRow.el);
        list.appendChild(emailRow.el);
        list.appendChild(discordRow.el);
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
      dangerDesc.textContent = "恢复默认设置，保留自建条目";
      dangerMeta.appendChild(dangerTitle);
      dangerMeta.appendChild(dangerDesc);
      const factoryResetBtn = hd.createElement("button");
      factoryResetBtn.type = "button";
      factoryResetBtn.className = "yd-btn-danger";
      factoryResetBtn.setAttribute("data-yd-action", "factory-reset");
      factoryResetBtn.textContent = "重置";
      factoryResetBtn.title = "将各项设置与默认方案恢复出厂状态";
      factoryResetBtn.addEventListener("click", function() {
        openConfirmModal({
          title: "恢复出厂默认",
          message: "确认将开关、参数、内置正则、方案与外观恢复为默认？自建提示词和第三方正则会保留。",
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
    function renderAssistantTab(theme, baseVerLabel, cardResolved) {
      if (!assistantView) {
        assistantView = createAssistantView();
      }
      const view = assistantView;
      const isPresetColor = COLOR_SWATCHES.some(function(sw) {
        return sw.hex === theme.accent;
      });
      COLOR_SWATCHES.forEach(function(sw) {
        const btn = view.swatches[sw.hex];
        if (btn) btn.classList.toggle("is-active", theme.accent === sw.hex);
      });
      view.customWrap.classList.toggle("is-active", !isPresetColor);
      if (view.colorInput.value !== theme.accent) {
        view.colorInput.value = theme.accent;
      }
      if (view.panelHexEl) {
        view.panelHexEl.textContent = formatColorValue(COLOR_SWATCHES, theme.accent);
      }
      syncAssistantUpdateControls(view, baseVerLabel);
      syncCardAppearanceControls(view, cardResolved || resolveCardThemeTokens(loadCardTheme(), theme.accent));
    }
    return {
      renderAssistantTab,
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
      formatHistoryTime,
      isPresetPromptEnabled,
      syncSectionVisibility,
      getSubView,
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox
    } = deps;
    function renderNotesSection(view, preset) {
      const prompts = preset && preset.prompts;
      const toggleOn = isPresetPromptEnabled(prompts, NOTES_MODULE_ID, false);
      const activeTask = resolveActiveCoreTask(prompts);
      const taskAllows = Boolean(!activeTask || !activeTask.spec || activeTask.spec.enableRenders);
      const enabled = toggleOn && taskAllows;
      const subView = getSubView();
      syncSectionVisibility(view, "notes", subView);
      if (!enabled) {
        setBannerWithLink(
          view.notesDisabledBanner,
          !toggleOn ? "当前已关闭「启用笔记」，发送时不会附带笔记，也不会自动记录更新。" : "当前处于非「续写故事」模式，发送时不会附带笔记，也不会自动记录更新。",
          !toggleOn
        );
        view.notesDisabledBanner.style.display = "";
      } else {
        view.notesDisabledBanner.style.display = "none";
      }
      Object.keys(view.notesSubBtns).forEach(function(k) {
        view.notesSubBtns[k].classList.toggle("is-active", subView === k);
      });
      const loaded = readChatNotesStoreSafe();
      observeChatId(loaded.chatId);
      view.latestChatId = loaded.chatId;
      view.latestSessionOpen = Boolean(loaded.sessionOpen);
      view.latestNotesStore = loaded.store;
      const canAdd = Boolean(loaded.ok && loaded.sessionOpen);
      view.addNoteBtn.disabled = false;
      view.addNoteBtn.classList.toggle("is-disabled", !canAdd);
      view.addNoteBtn.setAttribute("aria-disabled", String(!canAdd));
      view.notesExtraBtn.style.display = "none";
      if (!loaded.ok) {
        view.errEl.textContent = loaded.error;
        view.errEl.style.display = "";
        view.notesStatsEl.textContent = "无法读取笔记";
        view.notesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        return;
      }
      view.errEl.style.display = "none";
      if (!loaded.sessionOpen) {
        view.notesStatsEl.textContent = "未打开聊天会话";
        view.notesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
        const noChatEl = hd.createElement("div");
        noChatEl.className = "yd-mem-empty";
        noChatEl.setAttribute("data-yd-mem-no-chat", "true");
        noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理笔记。";
        view.feed.appendChild(noChatEl);
        return;
      }
      const store = loaded.store;
      view.feed.innerHTML = "";
      if (subView === "active") {
        const floors = getActiveNoteFloors(store);
        const lockedCount = floors.filter(function(f) {
          return f.locked;
        }).length;
        view.notesStatsEl.textContent = "共 " + floors.length + " 层" + (lockedCount > 0 ? " · 已锁 " + lockedCount : "");
        const selectableKeys = floors.map(function(f) {
          return String(f.id);
        });
        selection.pruneToKeys(selectableKeys);
        const selectMode = selectableKeys.length > 0 && selection.isActive();
        if (selectableKeys.length === 0) selection.exit();
        view.notesSelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
        view.notesSelectBtn.textContent = selectMode ? "完成" : "多选";
        view.notesSelectBtn.classList.toggle("is-active", selectMode);
        view.addNoteBtn.style.display = selectMode ? "none" : "";
        if (selectMode) {
          renderBatchBar(view.batchBar, selectableKeys, [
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
                }, { expectedChatId: view.latestChatId, okToast: "已归档 " + keys.length + " 层笔记" });
              }
            },
            {
              label: "删除",
              key: "delete",
              danger: true,
              onClick: function(keys) {
                const snapChatId = view.latestChatId;
                openConfirmModal({
                  title: "批量删除笔记楼层",
                  message: "确认永久删除选中的 " + keys.length + " 层笔记？删除后仍可在「记录」中恢复。",
                  confirmLabel: "确认删除",
                  cancelLabel: "取消",
                  danger: true,
                  isMemoryConfirm: true,
                  onConfirm: function() {
                    selection.exit();
                    return mutateSessionNotes(function(curStore) {
                      return deleteNoteFloorsBatch(curStore, keys);
                    }, { expectedChatId: snapChatId, okToast: "已删除 " + keys.length + " 层笔记" });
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
          emptyEl.textContent = "当前暂无笔记楼层；点击上方「新增」，或开启「启用笔记」后由 AI 自动新建。";
          view.feed.appendChild(emptyEl);
          return;
        }
        floors.forEach(function(floor) {
          const keyStr = String(floor.id);
          const isSelected = selectMode && selection.has(keyStr);
          const card = hd.createElement("div");
          card.className = "yd-mem-card" + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
          card.setAttribute("data-yd-note-id", keyStr);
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
          metaLeft.appendChild(idEl);
          if (floor.locked) {
            const lkPill = hd.createElement("span");
            lkPill.className = "yd-mem-cat-pill";
            lkPill.textContent = "已锁定";
            metaLeft.appendChild(lkPill);
          }
          cardHead.appendChild(metaLeft);
          if (!selectMode) {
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
              openNoteItemModal({ mode: "edit", item: floor, chatId: view.latestChatId });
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
                title: "删除笔记楼层",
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
          const txtEl = hd.createElement("div");
          txtEl.className = "yd-mem-text";
          txtEl.textContent = floor.text;
          card.appendChild(txtEl);
          if (!selectMode) {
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
      if (subView === "history") {
        selection.exit();
        view.notesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.addNoteBtn.style.display = "";
        const list = store.history.slice().reverse();
        view.notesStatsEl.textContent = "最近 " + list.length + " / " + MAX_NOTES_HISTORY + " 条";
        if (!list.length) {
          const emptyEl = hd.createElement("div");
          emptyEl.className = "yd-mem-empty";
          emptyEl.textContent = "暂无变更记录；每次 AI 更新、手动改动或恢复都会在此留存明细。";
          view.feed.appendChild(emptyEl);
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
          const ts = formatHistoryTime(h.at);
          metaSpan.textContent = "#" + h.seq + (ts ? " · " + ts : "");
          metaLeft.appendChild(badge);
          metaLeft.appendChild(metaSpan);
          const revertBtn = hd.createElement("button");
          revertBtn.type = "button";
          revertBtn.className = "yd-mini-link";
          revertBtn.textContent = "恢复到此前状态";
          revertBtn.setAttribute("data-yd-notes-revert", String(h.seq));
          revertBtn.addEventListener("click", function() {
            mutateSessionNotes(function(curStore) {
              return restoreNotesToBeforeHistory(curStore, h.seq);
            }, { expectedChatId: view.latestChatId, okToast: "已恢复到变更 #" + h.seq + " 之前的状态" });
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
              opBody.textContent = op.before + " → " + op.after;
            } else if (op.op === "archive" || op.op === "delete") {
              opBody.textContent = op.before || "";
            } else if (op.op === "blocked") {
              opBody.textContent = "锁定保护：" + (op.text || "") + (op.attemptedOp === "delete" ? "（未执行删除）" : "（未执行修改）");
            } else {
              opBody.textContent = op.after || op.text || "";
            }
            opRow.appendChild(opTag);
            opRow.appendChild(opBody);
            opsWrap.appendChild(opRow);
          });
          card.appendChild(opsWrap);
          view.feed.appendChild(card);
        });
        return;
      }
      if (subView === "archived") {
        const list = getArchivedNoteFloors(store);
        view.notesStatsEl.textContent = "共 " + list.length + " 层";
        const selectableKeys = list.map(function(f) {
          return String(f.id);
        });
        selection.pruneToKeys(selectableKeys);
        const selectMode = selectableKeys.length > 0 && selection.isActive();
        if (selectableKeys.length === 0) selection.exit();
        view.notesSelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
        view.notesSelectBtn.textContent = selectMode ? "完成" : "多选";
        view.notesSelectBtn.classList.toggle("is-active", selectMode);
        view.addNoteBtn.style.display = selectMode ? "none" : "";
        if (selectMode) {
          renderBatchBar(view.batchBar, selectableKeys, [
            {
              label: "恢复",
              key: "restore",
              onClick: function(keys) {
                selection.exit();
                mutateSessionNotes(function(curStore) {
                  return restoreArchivedNotesBatch(curStore, keys);
                }, { expectedChatId: view.latestChatId, okToast: "已恢复 " + keys.length + " 层笔记" });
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
                  message: "确认永久删除选中的 " + keys.length + " 层已归档笔记？此操作不可撤销。",
                  confirmLabel: "确认删除",
                  cancelLabel: "取消",
                  danger: true,
                  isMemoryConfirm: true,
                  onConfirm: function() {
                    selection.exit();
                    return mutateSessionNotes(function(curStore) {
                      return deleteNoteFloorsBatch(curStore, keys);
                    }, { expectedChatId: snapChatId, okToast: "已删除 " + keys.length + " 层归档笔记" });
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
          emptyEl.textContent = "暂无已归档楼层。手动归档或被 AI 删除的楼层都会暂存在这里（对 AI 不可见）。";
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
              mutateSessionNotes(function(curStore) {
                return deleteNoteFloor(curStore, floor.id);
              }, { expectedChatId: view.latestChatId, okToast: "已删除归档楼层 #" + floor.id });
            });
            acts.appendChild(delBtn);
            cardHead.appendChild(acts);
          }
          card.appendChild(cardHead);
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
        return;
      }
      selection.exit();
      view.notesSelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.addNoteBtn.style.display = "";
      const previewText = renderNotesModuleBlock(store).text;
      view.notesStatsEl.textContent = "发送预览 · " + previewText.length + " 字";
      view.notesExtraBtn.textContent = "复制";
      view.notesExtraBtn.style.display = "";
      const pre = hd.createElement("pre");
      pre.className = "yd-mem-preview-pre";
      pre.setAttribute("data-yd-notes-preview", "true");
      pre.textContent = previewText;
      view.feed.appendChild(pre);
    }
    return renderNotesSection;
  }

  // raw_data_cache/ui/panel/tabs/memory/summary_view.js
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
      syncSectionVisibility,
      observeChatId,
      renderBatchBar,
      selection,
      createSelectCheckbox
    } = deps;
    function renderSummarySection(view, summaryDepth) {
      syncSectionVisibility(view, "summary");
      const loaded = loadAllChatMessagesSafe(false);
      observeChatId(loaded.chatId);
      view.latestMessages = loaded.messages || [];
      view.latestChatId = loaded.chatId;
      view.latestSessionOpen = Boolean(loaded.sessionOpen);
      const canAdd = Boolean(loaded.ok && loaded.sessionOpen && view.latestMessages.length > 0);
      view.addMemBtn.disabled = false;
      view.addMemBtn.classList.toggle("is-disabled", !canAdd);
      view.addMemBtn.setAttribute("aria-disabled", String(!canAdd));
      if (!loaded.ok) {
        view.errEl.textContent = loaded.error;
        view.errEl.style.display = "";
        view.summaryStatsEl.textContent = "无法读取聊天楼层";
        view.summarySelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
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
        return;
      }
      const usableMessages = view.latestMessages.filter(function(m) {
        return m && typeof m === "object" && !isMessageHiddenFlag(m);
      });
      const timeline = buildMemoryTimeline(usableMessages, summaryDepth);
      const visibleCards = [];
      timeline.forEach(function(floor) {
        const origMsg = usableMessages.find(function(m, idx) {
          return getMsgFloorId(m, idx) === floor.messageId;
        });
        if (origMsg && (isVolumeMessage(origMsg) || getMessageVolumeCoverId(origMsg))) return;
        floor.blocks.forEach(function(blk) {
          if (blk.kind !== "summary") return;
          visibleCards.push({
            key: blk.kind + ":" + floor.messageId + ":" + blk.blockIndex,
            floor,
            blk
          });
        });
      });
      view.summaryStatsEl.textContent = "未归卷 " + visibleCards.length + " 条 · 分层 " + (summaryDepth > 0 ? summaryDepth + " 层" : "关闭");
      const selectableKeys = visibleCards.map(function(c) {
        return c.key;
      });
      selection.pruneToKeys(selectableKeys);
      const selectMode = selectableKeys.length > 0 && selection.isActive();
      if (selectableKeys.length === 0) selection.exit();
      view.summarySelectBtn.style.display = selectableKeys.length > 0 ? "" : "none";
      view.summarySelectBtn.textContent = selectMode ? "完成" : "多选";
      view.summarySelectBtn.classList.toggle("is-active", selectMode);
      view.addMemBtn.style.display = selectMode ? "none" : "";
      if (selectMode) {
        const byKey = {};
        visibleCards.forEach(function(c) {
          byKey[c.key] = c;
        });
        renderBatchBar(view.batchBar, selectableKeys, [
          {
            label: "删除",
            key: "delete",
            danger: true,
            onClick: function(keys) {
              const targets = keys.map(function(k) {
                return byKey[k];
              }).filter(Boolean).map(function(c) {
                return { messageId: c.floor.messageId, kind: c.blk.kind, blockIndex: c.blk.blockIndex };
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
      if (!visibleCards.length) {
        const emptyEl = hd.createElement("div");
        emptyEl.className = "yd-mem-empty";
        emptyEl.textContent = view.latestMessages.length === 0 ? "当前会话暂无消息，发送或生成对话后可在此查看和编辑摘要。" : "当前没有未归卷的摘要；开启「启用摘要」后会在回复末尾生成，也可点击上方「新增」手动添加。";
        view.feed.appendChild(emptyEl);
        return;
      }
      let dividerInserted = false;
      visibleCards.forEach(function(entry) {
        const floor = entry.floor;
        const blk = entry.blk;
        if (summaryDepth > 0 && !dividerInserted && floor.depth >= summaryDepth) {
          dividerInserted = true;
          const divEl = hd.createElement("div");
          divEl.className = "yd-mem-divider";
          divEl.setAttribute("data-yd-mem-divider", "true");
          divEl.textContent = "以下超出最近 " + summaryDepth + " 层原文范围";
          view.feed.appendChild(divEl);
        }
        const isSelected = selectMode && selection.has(entry.key);
        const card = hd.createElement("div");
        card.className = "yd-mem-card" + (floor.isFarLayer ? " is-far" : "") + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
        card.setAttribute("data-yd-mem-kind", blk.kind);
        card.setAttribute("data-yd-mem-floor", String(floor.floorNumber));
        const cardHead = hd.createElement("div");
        cardHead.className = "yd-mem-card-head";
        const metaLeft = hd.createElement("div");
        metaLeft.className = "yd-mem-card-meta";
        if (selectMode) {
          metaLeft.appendChild(createSelectCheckbox(entry.key, isSelected));
          card.addEventListener("click", function(ev) {
            if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
            selection.toggle(entry.key);
          });
        }
        const floorSpan = hd.createElement("span");
        floorSpan.className = "yd-mem-floor-title";
        const depthTag = floor.depth === 0 ? "最新" : "D" + floor.depth;
        floorSpan.textContent = "#" + floor.floorNumber + " · " + depthTag;
        const layerPill = hd.createElement("span");
        layerPill.className = floor.isFarLayer ? "yd-mem-cat-pill" : "yd-mem-arch-pill";
        layerPill.textContent = floor.isFarLayer ? "发送摘要" : "发送原文";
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
          editBlkBtn.setAttribute("data-yd-mem-edit-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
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
              kind: blk.kind,
              messageId: floor.messageId,
              blockIndex: blk.blockIndex,
              rawInner: blk.inner,
              chatId: view.latestChatId
            });
          });
          const delBlkBtn = hd.createElement("button");
          delBlkBtn.type = "button";
          delBlkBtn.className = "yd-icon-action is-danger";
          delBlkBtn.title = "删除";
          delBlkBtn.setAttribute("data-yd-mem-del-block", blk.kind + ":" + floor.floorNumber + ":" + blk.blockIndex);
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
              message: "确认从第 #" + floor.floorNumber + " 楼删除该摘要？正文叙述将保留，该操作会同步改写聊天消息。",
              confirmLabel: "确认删除",
              cancelLabel: "取消",
              danger: true,
              isMemoryConfirm: true,
              onConfirm: function() {
                return applyChatMemoryUpdate(floor.messageId, function(raw) {
                  return deleteMemoryBlockInText(raw, blk.kind, blk.blockIndex);
                }, "已从第 #" + floor.floorNumber + " 楼移除摘要", snapChatId);
              }
            });
          });
          acts.appendChild(editBlkBtn);
          acts.appendChild(delBlkBtn);
          cardHead.appendChild(acts);
        }
        card.appendChild(cardHead);
        const textDiv = hd.createElement("div");
        textDiv.className = "yd-mem-text";
        textDiv.textContent = blk.inner || "（空内容）";
        card.appendChild(textDiv);
        view.feed.appendChild(card);
      });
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
      syncSectionVisibility,
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox
    } = deps;
    function renderVolumesSection(view, preset, keepRawFloors) {
      syncSectionVisibility(view, "volumes");
      const prompts = preset && preset.prompts;
      const toggleOn = isVolumesModuleToggleOn(prompts);
      const activeTask = resolveActiveCoreTask(prompts);
      const isIdle = Boolean(activeTask && activeTask.id === "yd_task_idle");
      if (!toggleOn || isIdle) {
        setBannerWithLink(
          view.volumesDisabledBanner,
          !toggleOn ? "当前已关闭「启用总结」，已暂停自动总结与新增操作；已有总结楼层维持原样。" : "当前处于「空载模式」，已暂停自动总结；已有总结楼层维持原样。",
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
      view.addVolBtn.disabled = false;
      view.addVolBtn.classList.toggle("is-disabled", !canAdd);
      view.addVolBtn.setAttribute("aria-disabled", String(!canAdd));
      if (!loaded.ok) {
        view.errEl.textContent = loaded.error;
        view.errEl.style.display = "";
        view.volumesStatsEl.textContent = "无法读取聊天楼层";
        view.volumesSelectBtn.style.display = "none";
        view.batchBar.style.display = "none";
        view.feed.innerHTML = "";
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
        return;
      }
      const scan = scanChatVolumes(view.latestMessages);
      const vols = scan.volumes;
      const eligible = Math.max(0, scan.unrolledFloors.length - Math.max(0, keepRawFloors || 0));
      const memPrefs = loadMemoryPrefs();
      view.volumesStatsEl.textContent = "已归 " + vols.length + " 卷 · 待归 " + eligible + "/" + memPrefs.volumeBatchSize + " 楼";
      const selectableIds = vols.map(function(v) {
        return v.id;
      });
      selection.pruneToKeys(selectableIds);
      const selectMode = selectableIds.length > 0 && selection.isActive();
      if (selectableIds.length === 0) selection.exit();
      view.volumesSelectBtn.style.display = selectableIds.length > 0 ? "" : "none";
      view.volumesSelectBtn.textContent = selectMode ? "完成" : "多选";
      view.volumesSelectBtn.classList.toggle("is-active", selectMode);
      view.addVolBtn.style.display = selectMode ? "none" : "";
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
        emptyEl.textContent = "当前暂无总结楼层。点击上方「新增」或输入栏快捷按钮「生成总结」即可生成并插入。";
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
        floorSpan.textContent = "#" + vol.messageId;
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
      applyMemoryDepthToPreset: applyMemoryDepthToPreset2,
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
      "独立存会话变量，仅「续写故事」时发送",
      "notes",
      function() {
        togglePresetMemoryModule(NOTES_MODULE_ID, "启用笔记");
      }
    );
    const summaryRow = createPrefSwitchRow(
      "启用摘要",
      "随回复写入楼层，超出分层后替代原文",
      "summary",
      function() {
        togglePresetMemoryModule(SUMMARY_MODULE_ID, "启用摘要");
      }
    );
    const volumesRow = createPrefSwitchRow(
      "启用总结",
      "独立楼层插在区间后，参考已有总结",
      "volumes",
      function() {
        togglePresetMemoryModule(VOLUMES_MODULE_ID, "启用总结");
      }
    );
    const autoVolRow = createPrefSwitchRow(
      "启用自动总结",
      "待归卷达间隔时自动总结并隐藏原楼",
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
    buildHelpHead(paramSec, "分层与阈值", null, "", null);
    const paramList = hd.createElement("div");
    paramList.className = "yd-pref-list yd-sec-body";
    const layerRow = createPrefNumberRow(
      "记忆分层楼层",
      "最近 N 楼发送原文并保留不总结",
      "memory-depth",
      "记忆分层楼层（层数）",
      "层",
      0,
      999
    );
    const batchRow = createPrefNumberRow(
      "自动总结间隔",
      "超出分层达此值时触发自动总结",
      "volume-batch-size",
      "自动总结间隔（楼数）",
      "楼",
      MIN_VOLUME_BATCH_SIZE,
      MAX_VOLUME_BATCH_SIZE
    );
    paramList.appendChild(layerRow.row);
    paramList.appendChild(batchRow.row);
    paramSec.appendChild(paramList);
    pane.appendChild(switchSec);
    pane.appendChild(paramSec);
    const state = {
      prevMemoryDepth: DEFAULT_MEMORY_DEPTH,
      prevBatchSize: DEFAULT_VOLUME_BATCH_SIZE
    };
    async function commitMemoryDepthChange(rawStr) {
      if (isCleaned()) return;
      const fallbackDepth = typeof state.prevMemoryDepth === "number" ? state.prevMemoryDepth : DEFAULT_MEMORY_DEPTH;
      let nextDepth;
      try {
        nextDepth = parseDepthInt(rawStr, "记忆分层楼层");
      } catch (err) {
        layerRow.input.value = String(fallbackDepth);
        showToast(err && err.message ? err.message : String(err), true);
        return;
      }
      if (nextDepth === fallbackDepth) return;
      try {
        await syncRegexChange({
          tavernUpdater: function(list) {
            return applyMemoryDepthToTavernList2(list, nextDepth);
          },
          presetUpdater: function(p) {
            applyMemoryDepthToPreset2(p, nextDepth);
          }
        });
        if (isCleaned()) return;
        await renderFromPreset({ preserveScroll: true, reposition: false });
        showToast(nextDepth === 0 ? "已关闭记忆分层楼层" : "已设记忆分层楼层为最近 " + nextDepth + " 层");
      } catch (err) {
        layerRow.input.value = String(fallbackDepth);
        showToast("更新记忆分层楼层失败：" + (err && err.message ? err.message : String(err)), true);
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
      showToast("已设自动总结间隔为 " + n + " 楼");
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
      commitVolumeOperation
    } = ctx;
    let memoryView = null;
    let memoryMode = "notes";
    let notesSubView = "active";
    let selectMode = false;
    let selectedKeys = {};
    let memoryQueue = Promise.resolve();
    let lastUndoRecord = null;
    let lastObservedChatId = null;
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
      const merged = mergePresetRegexes(liveList, presetScripts);
      return resolveSummaryDepthConfig(merged);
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
        } else if (!chatState.known) {
          return {
            ok: true,
            sessionOpen: false,
            chatId: null,
            error: "",
            messages: []
          };
        } else {
          messages = opts ? chatApi.getChatMessages("0-{{lastMessageId}}", opts) : chatApi.getChatMessages("0-{{lastMessageId}}");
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
    async function editVolumeFloor(volume, nextTitle, nextBody, expectedChatId) {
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
        const formatted = formatVolumeRecapMessage(cleanTitle, nextBody);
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
        chatId: loadedMsgs.chatId,
        onSave: async function(payload) {
          if (payload.mode === "edit" && payload.existingVolume) {
            return editVolumeFloor(payload.existingVolume, payload.title, payload.text, payload.expectedChatId);
          }
          return commitNewVolumeFloor({
            title: payload.title,
            startFloor: payload.startFloor,
            endFloor: payload.endFloor,
            text: payload.text,
            hideFloors: payload.hideFloors,
            expectedChatId: payload.expectedChatId
          });
        }
      });
    }
    function applyChatMemoryUpdate(messageId, updaterFn, okToast, expectedChatId) {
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
        const targetMsg = loaded.messages.find(function(m, idx) {
          return getMsgFloorId(m, idx) === messageId;
        });
        if (!targetMsg) {
          showToast("未找到第 #" + messageId + " 楼消息，可能已被删除", true);
          if (memoryView) renderMemoryTab(resolveCurrentPresetSafe());
          return;
        }
        const rawText = getMsgRawText(targetMsg);
        const nextText = updaterFn(rawText);
        if (nextText === rawText) return;
        beginSelfUpdate();
        try {
          await Promise.resolve(chatApi.setChatMessages([{ message_id: messageId, message: nextText }], { refresh: "affected" }));
          if (isCleaned()) return;
          const undoSnap = { chatId: loaded.chatId, messageId, prevText: rawText, nextText };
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
        applyMemoryDepthToPreset,
        renderFromPreset,
        togglePresetMemoryModule,
        resolveCurrentPresetSafe,
        renderMemoryTab,
        setSwitchVisual,
        isPresetPromptEnabled,
        readLiveMemoryDepth
      });
      const notesSubWrap = hd.createElement("div");
      notesSubWrap.className = "yd-mem-filters";
      const notesSubBtns = {};
      [
        { key: "active", label: "当前" },
        { key: "history", label: "记录" },
        { key: "archived", label: "已归档" },
        { key: "preview", label: "预览" }
      ].forEach(function(sv) {
        const btn = hd.createElement("button");
        btn.type = "button";
        btn.className = "yd-mem-filter-btn" + (notesSubView === sv.key ? " is-active" : "");
        btn.setAttribute("data-yd-notes-view", sv.key);
        btn.textContent = sv.label;
        btn.addEventListener("click", function() {
          if (notesSubView === sv.key) return;
          selection.exit();
          notesSubView = sv.key;
          renderMemoryTab(resolveCurrentPresetSafe());
        });
        notesSubBtns[sv.key] = btn;
        notesSubWrap.appendChild(btn);
      });
      const notesToolbar = hd.createElement("div");
      notesToolbar.className = "yd-rx-toolbar yd-mem-toolbar";
      const notesStatsEl = hd.createElement("span");
      notesStatsEl.className = "yd-muted";
      const notesToolBtns = hd.createElement("div");
      notesToolBtns.className = "yd-mem-toolbar-actions";
      const notesExtraBtn = hd.createElement("button");
      notesExtraBtn.type = "button";
      notesExtraBtn.className = "yd-mini-link";
      notesExtraBtn.style.display = "none";
      const notesSelectBtn = hd.createElement("button");
      notesSelectBtn.type = "button";
      notesSelectBtn.className = "yd-mini-link";
      notesSelectBtn.setAttribute("data-yd-action", "mem-select-toggle");
      notesSelectBtn.textContent = "多选";
      notesSelectBtn.style.display = "none";
      notesSelectBtn.addEventListener("click", function() {
        selection.toggleMode();
      });
      const addNoteBtn = hd.createElement("button");
      addNoteBtn.type = "button";
      addNoteBtn.className = "yd-btn-sm";
      addNoteBtn.setAttribute("data-yd-action", "new-note");
      addNoteBtn.textContent = "新增";
      notesToolBtns.appendChild(notesExtraBtn);
      notesToolBtns.appendChild(notesSelectBtn);
      notesToolBtns.appendChild(addNoteBtn);
      notesToolbar.appendChild(notesStatsEl);
      notesToolbar.appendChild(notesToolBtns);
      const notesDisabledBanner = hd.createElement("div");
      notesDisabledBanner.className = "yd-mem-banner-muted";
      notesDisabledBanner.setAttribute("data-yd-notes-disabled-banner", "true");
      notesDisabledBanner.style.display = "none";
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
      const addMemBtn = hd.createElement("button");
      addMemBtn.type = "button";
      addMemBtn.className = "yd-btn-sm";
      addMemBtn.setAttribute("data-yd-action", "new-memory");
      addMemBtn.textContent = "新增";
      summaryToolBtns.appendChild(summarySelectBtn);
      summaryToolBtns.appendChild(addMemBtn);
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
      const addVolBtn = hd.createElement("button");
      addVolBtn.type = "button";
      addVolBtn.className = "yd-btn-sm";
      addVolBtn.setAttribute("data-yd-action", "new-volume");
      addVolBtn.textContent = "新增";
      volumesToolBtns.appendChild(volumesSelectBtn);
      volumesToolBtns.appendChild(addVolBtn);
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
      body.appendChild(notesSubWrap);
      body.appendChild(notesDisabledBanner);
      body.appendChild(notesToolbar);
      body.appendChild(summaryToolbar);
      body.appendChild(volumesDisabledBanner);
      body.appendChild(volumesToolbar);
      body.appendChild(batchBar);
      body.appendChild(errEl);
      body.appendChild(feed);
      const viewObj = {
        modeBtns,
        settingsController,
        notesSubWrap,
        notesSubBtns,
        notesToolbar,
        notesStatsEl,
        notesExtraBtn,
        notesSelectBtn,
        addNoteBtn,
        notesDisabledBanner,
        summaryToolbar,
        summaryStatsEl,
        summarySelectBtn,
        addMemBtn,
        volumesDisabledBanner,
        volumesToolbar,
        volumesStatsEl,
        volumesSelectBtn,
        addVolBtn,
        batchBar,
        errEl,
        feed,
        latestMessages: [],
        latestChatId: null,
        latestSessionOpen: false,
        latestNotesStore: createEmptyNotesStore()
      };
      addNoteBtn.addEventListener("click", function() {
        const live = readChatNotesStoreSafe();
        viewObj.latestChatId = live.chatId;
        viewObj.latestSessionOpen = Boolean(live.sessionOpen);
        if (!live.ok) {
          showToast(live.error || "读取创作便笺失败", true);
          return;
        }
        if (!live.sessionOpen) {
          showToast("当前未打开聊天会话，请先打开一个对话后再新增笔记", true);
          return;
        }
        openNoteItemModal({ mode: "create", chatId: live.chatId });
      });
      notesExtraBtn.addEventListener("click", function() {
        if (notesSubView === "preview") {
          const text = renderNotesModuleBlock(viewObj.latestNotesStore).text;
          copyTextToClipboard(text).then(function(ok) {
            showToast(ok ? "已复制实际发送内容" : "复制失败", !ok);
          });
        }
      });
      addMemBtn.addEventListener("click", function() {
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
          kind: "summary",
          messages: viewObj.latestMessages,
          chatId: live.chatId
        });
      });
      addVolBtn.addEventListener("click", function() {
        openGenerateVolumeDialog(null);
      });
      return viewObj;
    }
    function syncSectionVisibility(view, activeKey) {
      const isSettings = activeKey === "settings";
      view.settingsController.pane.style.display = isSettings ? "" : "none";
      view.notesSubWrap.style.display = activeKey === "notes" ? "" : "none";
      view.notesToolbar.style.display = activeKey === "notes" ? "" : "none";
      if (activeKey !== "notes") view.notesDisabledBanner.style.display = "none";
      view.summaryToolbar.style.display = activeKey === "summary" ? "" : "none";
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
    const renderNotesSection = createNotesViewRenderer({
      hd,
      ICON_SPECS,
      createSvgIcon,
      openConfirmModal,
      openNoteItemModal,
      mutateSessionNotes,
      formatHistoryTime,
      isPresetPromptEnabled,
      syncSectionVisibility,
      getSubView: function() {
        return notesSubView;
      },
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox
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
      syncSectionVisibility,
      observeChatId,
      renderBatchBar,
      selection,
      createSelectCheckbox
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
      syncSectionVisibility,
      observeChatId,
      setBannerWithLink,
      renderBatchBar,
      selection,
      createSelectCheckbox
    });
    function renderMemoryTab(preset) {
      if (!memoryView) {
        memoryView = createMemoryView();
      }
      const view = memoryView;
      const savedScrollTop = body.scrollTop;
      const keepRawFloors = view.settingsController.syncSettings(preset);
      Object.keys(view.modeBtns).forEach(function(k) {
        view.modeBtns[k].classList.toggle("is-active", memoryMode === k);
      });
      if (memoryMode === "settings") {
        syncSectionVisibility(view, "settings");
      } else if (memoryMode === "summary") {
        renderSummarySection(view, keepRawFloors);
      } else if (memoryMode === "volumes") {
        renderVolumesSection(view, preset, keepRawFloors);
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
        buildBudgetRow("最大回复长度（tokens）", "max_completion_tokens", [
          { value: 8192, label: "8192" },
          { value: 16384, label: "16384" },
          { value: 32768, label: "32768" },
          { value: 65536, label: "65536" }
        ]);
        buildBudgetRow("最大上下文长度（tokens）", "max_context", [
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
    const { ICON_SPECS, createSvgIcon, syncChildSequence, showToast, buildHelpHead, openRegexDeleteConfirm, openRegexModal } = ctx.ui;
    const { isCleaned, syncRegexChange, renderFromPreset } = ctx;
    let regexView = null;
    async function toggleRegexItem(rxItem) {
      if (isCleaned()) return;
      const nextEnabled = !rxItem.enabled;
      let liveMatched = false;
      let presetMatched = false;
      try {
        await syncRegexChange({
          tavernUpdater: function(list) {
            if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
            if (findRegexTargetIndices(list, rxItem).length > 0) liveMatched = true;
            return applyRegexToggleToTavernList(list, rxItem, nextEnabled);
          },
          presetUpdater: function(preset) {
            presetMatched = applyRegexToggleToPreset(preset, rxItem, nextEnabled);
          }
        });
        if (!liveMatched && !presetMatched) {
          throw new Error("未在酒馆或预设中找到正则「" + rxItem.name + "」");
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
      const newBtn = hd.createElement("button");
      newBtn.type = "button";
      newBtn.className = "yd-btn-sm";
      newBtn.setAttribute("data-yd-action", "new-regex");
      newBtn.textContent = "新增";
      newBtn.addEventListener("click", function() {
        openRegexModal(null);
      });
      toolbar.appendChild(totalMuted);
      toolbar.appendChild(newBtn);
      const loadErrEl = hd.createElement("div");
      loadErrEl.className = "yd-error-banner";
      loadErrEl.setAttribute("data-yd-regex-load-error", "true");
      loadErrEl.style.display = "none";
      body.appendChild(toolbar);
      body.appendChild(loadErrEl);
      const viewObj = {
        toolbar,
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
      editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 2,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      }));
      const delBtn = hd.createElement("button");
      delBtn.type = "button";
      delBtn.className = "yd-icon-action is-danger";
      delBtn.title = "删除正则";
      delBtn.setAttribute("data-yd-regex-del", rxKey);
      delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 2,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      }));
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
        rx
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
      const presetScripts = preset && preset.extensions && preset.extensions.regex_scripts || [];
      const merged = mergePresetRegexes(liveList, presetScripts);
      const groups = classifyRegexSections(merged);
      view.totalMuted.textContent = "共 " + merged.length + " 条";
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
        { key: "max_completion_tokens", label: "最大回复长度", kind: "number" },
        { key: "max_context", label: "最大上下文", kind: "number" },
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
    const { hd, ctx, ICON_SPECS, createStrokeIcon, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, setActiveModal } = deps;
    let activeMemoryModal = null;
    function trackModal(shell) {
      activeMemoryModal = shell;
      if (setActiveModal) setActiveModal(shell);
    }
    function createFloorPickerControl(messages, initialFloorId, onSelectFloor, shell) {
      const floorEntries = buildFloorPickerEntries(messages);
      let currentFloorId = initialFloorId;
      let isFloorOpen = false;
      let searchQuery = "";
      let filteredEntries = floorEntries.slice();
      let activeIndex = -1;
      let optionRefs = [];
      let suppressEnterTriggerClick = false;
      let suppressEnterTimer = null;
      const picker = hd.createElement("div");
      picker.className = "yd-floor-picker";
      picker.setAttribute("data-yd-mem-field", "floor");
      const triggerBtn = hd.createElement("button");
      triggerBtn.type = "button";
      triggerBtn.className = "yd-floor-trigger";
      triggerBtn.setAttribute("role", "combobox");
      triggerBtn.setAttribute("aria-haspopup", "listbox");
      triggerBtn.setAttribute("aria-expanded", "false");
      triggerBtn.setAttribute("aria-controls", "yd-floor-picker-list");
      triggerBtn.setAttribute("aria-label", "写入目标楼层");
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
      searchInput.placeholder = "搜楼层号、D深度或关键词…";
      searchInput.setAttribute("aria-label", "筛选目标楼层");
      const metaEl = hd.createElement("div");
      metaEl.className = "yd-floor-meta";
      const listEl = hd.createElement("div");
      listEl.id = "yd-floor-picker-list";
      listEl.className = "yd-floor-list";
      listEl.setAttribute("role", "listbox");
      listEl.setAttribute("aria-label", "目标楼层列表");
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
          triggerText.textContent = "当前没有可选楼层";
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
      function closeDropdown(opts) {
        if (!isFloorOpen) return;
        isFloorOpen = false;
        picker.classList.remove("is-open");
        dropdown.classList.remove("is-open");
        triggerBtn.setAttribute("aria-expanded", "false");
        triggerBtn.removeAttribute("aria-activedescendant");
        searchInput.removeAttribute("aria-activedescendant");
        if (opts && opts.restoreFocus) safeFocus(triggerBtn);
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
        metaEl.textContent = hasQuery ? "匹配 " + filteredEntries.length + " / " + floorEntries.length + " 楼" : "共 " + floorEntries.length + " 楼";
        listEl.innerHTML = "";
        optionRefs = [];
        if (!filteredEntries.length) {
          activeIndex = -1;
          const emptyEl = hd.createElement("div");
          emptyEl.className = "yd-floor-empty";
          emptyEl.textContent = floorEntries.length ? "未找到匹配的楼层" : "当前没有可写入的聊天楼层";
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
          optBtn.id = "yd-floor-opt-" + entry.messageId;
          optBtn.setAttribute("role", "option");
          optBtn.setAttribute("aria-selected", String(isSelected));
          optBtn.setAttribute("data-yd-floor-opt", String(entry.messageId));
          const headSpan = hd.createElement("span");
          headSpan.className = "yd-floor-opt-head";
          headSpan.textContent = "#" + entry.messageId + " · " + (entry.isUser ? "用户" : "AI") + " · D" + entry.depth + (entry.depth === 0 ? " 最新" : "");
          optBtn.appendChild(headSpan);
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
      const isItemEdit = mode === "edit-item";
      const messages = opts && Array.isArray(opts.messages) ? opts.messages : [];
      let currentKind = opts && opts.kind || "notes";
      let selectedFloorId = opts && typeof opts.messageId === "number" ? opts.messageId : -1;
      if (selectedFloorId < 0 && messages.length > 0) {
        for (let i = messages.length - 1; i >= 0; i--) {
          const msg = messages[i];
          const isUsr = Boolean(msg && (msg.is_user || String(msg.role || "").toLowerCase() === "user"));
          if (!isUsr) {
            selectedFloorId = typeof msg.message_id === "number" && isFinite(msg.message_id) ? msg.message_id : i;
            break;
          }
        }
        if (selectedFloorId < 0) {
          const lastMsg = messages[messages.length - 1];
          selectedFloorId = lastMsg && typeof lastMsg.message_id === "number" && isFinite(lastMsg.message_id) ? lastMsg.message_id : messages.length - 1;
        }
      }
      const initItem = opts && opts.item || {
        category: MEMORY_NOTE_CATEGORIES[0] || DEFAULT_MEMORY_NOTE_CATEGORY,
        archived: false,
        text: ""
      };
      let currentCat = String(initItem.category || "").trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
      let currentArchived = Boolean(initItem.archived);
      const titleMap = {
        create: "新增楼层记忆",
        "edit-item": "编辑剧情笔记条目",
        "edit-block": currentKind === "summary" ? "编辑摘要小结" : currentKind === "recap" ? "编辑分卷总结" : "编辑整块剧情笔记"
      };
      const shell = createModalShell({
        title: titleMap[mode] || "编辑记忆",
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
        const kindChips = hd.createElement("div");
        kindChips.className = "yd-chips";
        const kindBtns = {};
        const kindDefs = [
          { key: "notes", label: "笔记 <notes>" },
          { key: "summary", label: "摘要 <summary>" },
          { key: "recap", label: "总结 <recap>" }
        ];
        kindDefs.forEach(function(kd) {
          const btn = hd.createElement("button");
          btn.type = "button";
          btn.className = "yd-chip" + (currentKind === kd.key ? " is-active" : "");
          btn.setAttribute("data-yd-mem-kind-opt", kd.key);
          btn.textContent = kd.label;
          btn.addEventListener("click", function() {
            currentKind = kd.key;
            kindDefs.forEach(function(other) {
              kindBtns[other.key].classList.toggle("is-active", currentKind === other.key);
            });
            syncKindVisibility();
          });
          kindBtns[kd.key] = btn;
          kindChips.appendChild(btn);
        });
        metaCard.appendChild(createEditorField("记忆类型", kindChips));
        floorPickerCtrl = createFloorPickerControl(
          messages,
          selectedFloorId,
          function(nextFloorId) {
            selectedFloorId = nextFloorId;
          },
          shell
        );
        metaCard.appendChild(createEditorField("写入目标楼层", floorPickerCtrl.el));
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
      catInput.placeholder = "自定义类别（留空为「" + DEFAULT_MEMORY_NOTE_CATEGORY + "」）";
      catInput.setAttribute("data-yd-mem-field", "category");
      const catBtns = {};
      function refreshCatButtons() {
        const trimmed = catInput.value.trim();
        MEMORY_NOTE_CATEGORIES.forEach(function(c) {
          if (catBtns[c]) catBtns[c].classList.toggle("is-active", trimmed === c);
        });
      }
      MEMORY_NOTE_CATEGORIES.forEach(function(c) {
        const cBtn = hd.createElement("button");
        cBtn.type = "button";
        cBtn.className = "yd-chip" + (currentCat === c ? " is-active" : "");
        cBtn.setAttribute("data-yd-mem-cat", c);
        cBtn.textContent = c;
        cBtn.addEventListener("click", function() {
          currentCat = c;
          catInput.value = c;
          refreshCatButtons();
        });
        catBtns[c] = cBtn;
        catChipsWrap.appendChild(cBtn);
      });
      catInput.addEventListener("input", function() {
        currentCat = catInput.value.trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
        refreshCatButtons();
      });
      const archLabel = hd.createElement("label");
      archLabel.className = "yd-check-item";
      const archChk = hd.createElement("input");
      archChk.type = "checkbox";
      archChk.checked = currentArchived;
      archChk.setAttribute("data-yd-mem-field", "archived");
      archChk.addEventListener("change", function() {
        currentArchived = Boolean(archChk.checked);
      });
      archLabel.appendChild(archChk);
      archLabel.appendChild(hd.createTextNode("标为已归档（不随后续对话发送给模型）"));
      noteControlsWrap.appendChild(createEditorField("笔记类别", catChipsWrap));
      noteControlsWrap.appendChild(createEditorField("类别名称", catInput));
      noteControlsWrap.appendChild(archLabel);
      contentCard.appendChild(noteControlsWrap);
      const textArea = hd.createElement("textarea");
      textArea.className = "yd-textarea";
      textArea.rows = mode === "edit-block" ? 7 : 4;
      textArea.value = isItemEdit ? String(initItem.text || "") : mode === "edit-block" ? String(opts && opts.rawInner || "") : "";
      textArea.placeholder = mode === "edit-block" ? "编辑内容（留空保存将从该楼层移除整块标签）" : "请输入记忆内容...";
      textArea.setAttribute("data-yd-mem-field", "content");
      const contentField = createEditorField("记忆正文", textArea);
      contentCard.appendChild(contentField);
      modalBody.appendChild(contentCard);
      function syncKindVisibility() {
        const showNoteFields = isItemEdit || isCreate && currentKind === "notes";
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
      const expectedChatId = opts && "chatId" in opts ? opts.chatId : void 0;
      saveMemBtn.addEventListener("click", async function() {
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
          const resolvedCat = catInput.value.trim() || DEFAULT_MEMORY_NOTE_CATEGORY;
          currentCat = resolvedCat;
          if (isCreate) {
            const payloadText = currentKind === "notes" ? serializeNoteItemLine({ archived: currentArchived, category: resolvedCat, text: bodyVal }) : bodyVal;
            await ctx.applyChatMemoryUpdate(selectedFloorId, function(raw) {
              return upsertMemoryBlockInText(raw, currentKind, payloadText, -1);
            }, "已将新记忆写入第 #" + selectedFloorId + " 楼", expectedChatId);
          } else if (isItemEdit) {
            const nextNote = { archived: currentArchived, category: resolvedCat, text: bodyVal };
            await ctx.applyChatMemoryUpdate(opts.messageId, function(raw) {
              return updateNoteItemInText(raw, opts.blockIndex, opts.itemIndex, nextNote);
            }, "已保存剧情笔记修改", expectedChatId);
          } else {
            await ctx.applyChatMemoryUpdate(opts.messageId, function(raw) {
              return upsertMemoryBlockInText(raw, currentKind, bodyVal, opts.blockIndex);
            }, bodyVal ? "已更新楼层记忆" : "已移除空白记忆标签", expectedChatId);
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
    const { hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, trackModal, clearModal } = deps;
    function openNoteItemModal(opts) {
      closeHelpPopover();
      closeMemoryModal();
      const mode = opts && opts.mode || "create";
      const isCreate = mode === "create";
      const initItem = opts && opts.item || {};
      let currentLocked = Boolean(initItem.locked);
      const expectedChatId = opts && "chatId" in opts ? opts.chatId : void 0;
      const shell = createModalShell({
        title: isCreate ? "新增笔记楼层" : "编辑笔记 #" + initItem.id,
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
      lockLabel.appendChild(hd.createTextNode("锁定（防止 AI 自动修改或删除该楼层）"));
      card.appendChild(lockLabel);
      modalBody.appendChild(card);
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-chip";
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
          const res = await ctx.mutateSessionNotes(function(store) {
            return isCreate ? addManualNoteFloor(store, bodyVal, currentLocked) : updateManualNoteFloor(store, initItem.id, bodyVal, currentLocked);
          }, { expectedChatId, okToast: isCreate ? "已新增笔记楼层" : "已保存笔记 #" + initItem.id });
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

  // raw_data_cache/ui/panel/modals/memory/volume.js
  function createVolumeModalOpener(deps) {
    const { hd, ctx, closeHelpPopover, closeMemoryModal, showToast, createEditorField, createModalShell, trackModal, clearModal } = deps;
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
      const lastId = messages.reduce(function(acc, m, idx) {
        const mid = m && typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : idx;
        return mid > acc ? mid : acc;
      }, -1);
      const suggested = isCreate ? suggestNextVolumeRangeFromMessages(messages, keepRawFloors, batchSize) : {
        available: true,
        startFloor: initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0 ? Math.min.apply(null, initVol.coveredMessageIds) : 0,
        endFloor: initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0 ? Math.max.apply(null, initVol.coveredMessageIds) : Math.max(0, initVol ? initVol.messageId - 1 : lastId),
        title: initVol ? initVol.title : "第 " + scan.nextVolumeSeq + " 卷",
        unrolledCount: scan.unrolledFloors.length,
        reason: ""
      };
      const shell = createModalShell({
        title: isCreate ? "生成总结" : "编辑总结",
        role: "dialog",
        modalKey: "volume-editor",
        onClose: function() {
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
      titleInput.value = initVol ? String(initVol.title || "") : String(suggested.title || "第 1 卷");
      titleInput.placeholder = "例如：第 1 卷";
      titleInput.setAttribute("data-yd-vol-field", "title");
      card.appendChild(createEditorField("名称", titleInput));
      const rangeGrid = hd.createElement("div");
      rangeGrid.className = "yd-mem-range-grid";
      const startInput = hd.createElement("input");
      startInput.type = "number";
      startInput.min = "0";
      startInput.step = "1";
      startInput.className = "yd-input";
      startInput.value = String(suggested.startFloor >= 0 ? suggested.startFloor : 0);
      startInput.setAttribute("data-yd-vol-field", "startFloor");
      const endInput = hd.createElement("input");
      endInput.type = "number";
      endInput.min = "0";
      endInput.step = "1";
      endInput.className = "yd-input";
      const fallbackEnd = suggested.endFloor >= 0 ? suggested.endFloor : Math.max(0, lastId);
      endInput.value = String(Math.max(Number(startInput.value) || 0, fallbackEnd));
      endInput.setAttribute("data-yd-vol-field", "endFloor");
      rangeGrid.appendChild(createEditorField("起始楼层", startInput));
      rangeGrid.appendChild(createEditorField("截止楼层", endInput));
      if (isCreate || !initVol || !Array.isArray(initVol.coveredMessageIds) || initVol.coveredMessageIds.length === 0) {
        card.appendChild(rangeGrid);
      }
      const hintEl = hd.createElement("div");
      hintEl.className = "yd-field-hint";
      if (!isCreate && initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0) {
        hintEl.textContent = "本卷已关联 " + initVol.coveredMessageIds.length + " 条原楼层；修改正文不会改动原楼层位置。";
      } else if (lastId >= 0) {
        hintEl.textContent = "当前未总结可见 " + scan.unrolledFloors.length + " 楼（分层缓冲 " + keepRawFloors + " 楼）。保存后将作为独立总结楼层插入截止楼层之后。" + (suggested.reason ? " " + suggested.reason : "");
      } else {
        hintEl.textContent = "当前暂无可总结的楼层。";
      }
      card.appendChild(hintEl);
      const prevRefLabel = hd.createElement("label");
      prevRefLabel.className = "yd-check-item";
      const prevRefChk = hd.createElement("input");
      prevRefChk.type = "checkbox";
      prevRefChk.checked = true;
      prevRefChk.setAttribute("data-yd-vol-field", "includePrev");
      prevRefLabel.appendChild(prevRefChk);
      prevRefLabel.appendChild(hd.createTextNode("参考已有总结（只读衔接，不重写历史总结）"));
      card.appendChild(prevRefLabel);
      const genRow = hd.createElement("div");
      genRow.className = "yd-mem-vol-actions";
      const genBtn = hd.createElement("button");
      genBtn.type = "button";
      genBtn.className = "yd-btn-sm";
      genBtn.setAttribute("data-yd-action", "volume-generate");
      genBtn.textContent = isCreate ? "使用酒馆连接生成" : "重新生成总结";
      const genStatus = hd.createElement("span");
      genStatus.className = "yd-field-hint";
      genStatus.setAttribute("data-yd-vol-status", "true");
      genRow.appendChild(genBtn);
      genRow.appendChild(genStatus);
      card.appendChild(genRow);
      const textArea = hd.createElement("textarea");
      textArea.className = "yd-textarea";
      textArea.rows = 8;
      textArea.value = initVol ? String(initVol.text || "") : "";
      textArea.placeholder = "点击上方「使用酒馆连接生成」自动草拟，也可直接编辑或粘贴内容…";
      textArea.setAttribute("data-yd-vol-field", "content");
      card.appendChild(createEditorField("总结内容", textArea));
      const hideLabel = hd.createElement("label");
      hideLabel.className = "yd-check-item";
      const hideChk = hd.createElement("input");
      hideChk.type = "checkbox";
      hideChk.checked = true;
      hideChk.setAttribute("data-yd-vol-field", "hideFloors");
      hideLabel.appendChild(hideChk);
      hideLabel.appendChild(hd.createTextNode("保存后隐藏原楼层（保留存档，可在卡片随时恢复）"));
      if (isCreate) card.appendChild(hideLabel);
      modalBody.appendChild(card);
      function parseCurrentRange() {
        const s = Number(String(startInput.value || "").trim());
        const e = Number(String(endInput.value || "").trim());
        if (!isFinite(s) || !isFinite(e) || Math.floor(s) !== s || Math.floor(e) !== e || s < 0 || e < 0) {
          return { ok: false, error: "起止楼层必须是非负整数" };
        }
        if (e < s) {
          return { ok: false, error: "截止楼层不能小于起始楼层" };
        }
        return { ok: true, startFloor: s, endFloor: e };
      }
      function refreshHistoryRefVisibility() {
        const refLimit = !isCreate && initVol ? initVol.messageId : parseCurrentRange().ok ? parseCurrentRange().startFloor : Number.MAX_SAFE_INTEGER;
        const hasHistory = scan.allRecapTexts.some(function(r) {
          if (initVol && r.messageId === initVol.messageId) return false;
          return r.messageId < refLimit;
        });
        prevRefLabel.style.display = hasHistory ? "" : "none";
      }
      startInput.addEventListener("input", refreshHistoryRefVisibility);
      endInput.addEventListener("input", refreshHistoryRefVisibility);
      refreshHistoryRefVisibility();
      let generating = false;
      let saving = false;
      genBtn.addEventListener("click", async function() {
        if (generating || saving) return;
        const genApi = resolveGenerateRawApi();
        if (!genApi) {
          setErr("当前环境未检测到 TavernHelper.generateRaw 接口");
          return;
        }
        let srcMsgs = [];
        let refLimit = Number.MAX_SAFE_INTEGER;
        if (!isCreate && initVol && Array.isArray(initVol.coveredMessageIds) && initVol.coveredMessageIds.length > 0) {
          const idSet = {};
          initVol.coveredMessageIds.forEach(function(cid) {
            idSet[cid] = true;
          });
          const picked = messages.filter(function(m, idx) {
            const mid = m && typeof m.message_id === "number" && isFinite(m.message_id) ? Math.floor(m.message_id) : idx;
            return Boolean(idSet[mid]);
          });
          const minId = Math.min.apply(null, initVol.coveredMessageIds);
          const maxId = Math.max.apply(null, initVol.coveredMessageIds);
          srcMsgs = extractVolumeSourceMessages(picked, minId, maxId, { includeHidden: true });
          refLimit = initVol.messageId;
        } else {
          const range = parseCurrentRange();
          if (!range.ok) {
            setErr(range.error);
            return;
          }
          srcMsgs = extractVolumeSourceMessages(messages, range.startFloor, range.endFloor);
          refLimit = range.startFloor;
        }
        if (!srcMsgs.length) {
          setErr("所选范围内没有可用于总结的对话正文");
          return;
        }
        const historyVolumes = prevRefChk.checked ? scan.allRecapTexts.filter(function(r) {
          if (initVol && r.messageId === initVol.messageId) return false;
          return r.messageId < refLimit;
        }) : [];
        const reqPayload = buildVolumeSummaryPrompt(srcMsgs, { historyVolumes });
        setErr("");
        generating = true;
        genBtn.disabled = true;
        genStatus.textContent = "正在调用酒馆连接生成（参考 " + historyVolumes.length + " 卷前情 + " + srcMsgs.length + " 条原文）…";
        try {
          const rawRes = await Promise.resolve(genApi(reqPayload));
          const curChat = resolveActiveChatId();
          if (expectedChatId !== void 0 && expectedChatId !== null && curChat.known && curChat.chatId !== expectedChatId) {
            setErr("生成期间聊天已切换，结果已丢弃");
            genStatus.textContent = "";
            return;
          }
          const outText = typeof rawRes === "string" ? rawRes.trim() : String(rawRes || "").trim();
          if (!outText) {
            setErr("返回内容为空，请重试");
            genStatus.textContent = "";
            return;
          }
          textArea.value = extractRecapInnerText(outText);
          genStatus.textContent = "已生成（" + textArea.value.length + " 字），确认后点击「保存总结」";
          showToast("已生成总结草稿，确认后保存");
        } catch (err) {
          setErr("生成失败：" + (err && err.message ? err.message : String(err)));
          genStatus.textContent = "";
        } finally {
          generating = false;
          genBtn.disabled = false;
        }
      });
      const rightBtns = hd.createElement("div");
      rightBtns.className = "yd-modal-foot-right";
      const cancelBtn = hd.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "yd-chip";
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
        if (isCreate) {
          const range = parseCurrentRange();
          if (!range.ok) {
            setErr(range.error);
            return;
          }
          startFloor = range.startFloor;
          endFloor = range.endFloor;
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
  function createMemoryModals(ctx, helpers) {
    const { hd } = ctx;
    const { ICON_SPECS, createStrokeIcon, closeHelpPopover, showToast, createEditorField, createModalShell } = helpers;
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
      trackModal,
      clearModal
    });
    return {
      getActiveModal: function() {
        return activeMemoryModal;
      },
      closeMemoryModal,
      openMemoryModal: floorHelpers.openMemoryModal,
      openNoteItemModal,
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
      let deletedLive = false;
      let deletedPreset = false;
      await syncRegexChange({
        tavernUpdater: function(list) {
          if (!Array.isArray(list)) throw new Error("酒馆正则列表格式异常");
          deletedLive = findRegexTargetIndices(list, target).length > 0;
          return deleteRegexFromTavernList(list, target);
        },
        presetUpdater: function(preset) {
          deletedPreset = deleteRegexFromPreset(preset, target);
        }
      });
      if (!deletedLive && !deletedPreset) {
        throw new Error("未在酒馆或预设中找到目标正则「" + target.name + "」");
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
        message: "确认删除正则「" + label + "」？删除后将同步从酒馆列表与当前预设移除，需重新导入预设才能恢复。",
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
        minDepth: typeof rx.minDepth === "number" && isFinite(rx.minDepth) ? String(rx.minDepth) : "",
        maxDepth: typeof rx.maxDepth === "number" && isFinite(rx.maxDepth) ? String(rx.maxDepth) : ""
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
      [
        {
          label: "正则表达式",
          key: "findRegex",
          rows: 3,
          placeholder: "/<example>([\\s\\S]*?)<\\/example>/gi",
          hint: "格式需为 /pattern/flags；保存时自动检查 RegExp 语法。"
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
          hint: "每行一条；执行替换前先从匹配结果中剥离这些片段。"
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
      const subSelect = hd.createElement("select");
      subSelect.className = "yd-select";
      subSelect.setAttribute("data-yd-rx-field", "substituteRegex");
      REGEX_SUBSTITUTE_OPTIONS.forEach(function(opt) {
        const op = hd.createElement("option");
        op.value = String(opt.value);
        op.textContent = opt.label;
        if (normalizeSubstituteRegex(d.substituteRegex) === opt.value) op.selected = true;
        subSelect.appendChild(op);
      });
      subSelect.addEventListener("change", function() {
        d.substituteRegex = normalizeSubstituteRegex(subSelect.value);
      });
      triggerCard.appendChild(createEditorField("正则内宏展开", subSelect, "部分环境仅保存到预设。"));
      const depthGrid = hd.createElement("div");
      depthGrid.className = "yd-param-grid2";
      [
        { label: "起始深度", key: "minDepth" },
        { label: "截止深度", key: "maxDepth" }
      ].forEach(function(spec) {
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
      depthHint.textContent = "0 为最新消息；填 8 表示从第 8 层开始生效。";
      triggerCard.appendChild(depthHint);
      modalBody.appendChild(triggerCard);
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
      cancelRxBtn.className = "yd-chip";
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
            tavernUpdater: function(list) {
              return upsertRegexInTavernList(list, validated.data, target);
            },
            presetUpdater: function(preset) {
              upsertRegexInPreset(preset, validated.data, target);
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
          return Boolean(target && t && (target.id && t.id === target.id || target.presetId && t.presetId === target.presetId || target.name === t.name));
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
        importText.textContent = "发现未导入的默认方案，不影响已有方案。";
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
      nameInput.placeholder = domain === "feature" ? "例如：古风长文重度思考" : "例如：我的长文慢节奏";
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
      cancelBtn.className = "yd-chip";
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
      openConfirmModal
    };
    const regexModals = createRegexModals(ctx, sharedModalHelpers);
    const memoryModals = createMemoryModals(ctx, sharedModalHelpers);
    const closeRegexModal = regexModals.closeRegexModal;
    const openRegexDeleteConfirm = regexModals.openRegexDeleteConfirm;
    const openRegexModal = regexModals.openRegexModal;
    const closeMemoryModal = memoryModals.closeMemoryModal;
    const openMemoryModal = memoryModals.openMemoryModal;
    const openNoteItemModal = memoryModals.openNoteItemModal;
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
      openVolumeModal
    };
  }

  // raw_data_cache/ui/panel/app/main.js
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
        if (schemeDrawer && typeof schemeDrawer.applyHandlePosition === "function") {
          schemeDrawer.applyHandlePosition();
        }
      }
    }
    const store = createPanelStore(state);
    const queues = createBackgroundQueues(store);
    let isAligningTaskRenders = false;
    let globalProfileQueue = Promise.resolve();
    let updateCheckResult = null;
    let hasCheckedUpdateOnLoad = false;
    let isCheckingUpdate = false;
    let isDownloadingUpdate = false;
    let activeRenderedTab = "";
    let lastTaskSpec = DEFAULT_CORE_TASK_SPEC;
    let lastPanelAccent = DEFAULT_PANEL_ACCENT;
    let lastHostBgHex = "";
    let lastCardThemeJson = "";
    let lastSavedPresetKey = "";
    let lastLoadedPresetName = "";
    let pillTuckTimer = null;
    let isPillTucked = false;
    let chatEventSubs = [];
    let presetChangedSub = null;
    let recapAutoOffSub = null;
    let notesGenStartSub = null;
    let volumeButtonSub = null;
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
        const next = globalProfileQueue.then(async function() {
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
        globalProfileQueue = next.catch(function() {
        });
        return next;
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
      if (pill.style && typeof pill.style.removeProperty === "function") {
        pill.style.removeProperty("--yd-tuck-x");
      }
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
      if (pill.style && typeof pill.style.setProperty === "function") {
        pill.style.setProperty("--yd-tuck-x", tuckOffsetPx + "px");
      }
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
        return [
          String(r && (r.id || r.scriptName) || ""),
          Boolean(r && r.disabled),
          r && r.minDepth !== void 0 ? r.minDepth : null,
          r && r.maxDepth !== void 0 ? r.maxDepth : null,
          String(r && r.findRegex || ""),
          String(r && r.replaceString || ""),
          Array.isArray(r && r.trimStrings) ? r.trimStrings : [],
          Array.isArray(r && r.placement) ? r.placement : [],
          Boolean(r && r.markdownOnly),
          Boolean(r && r.promptOnly),
          Boolean(r && r.runOnEdit),
          normalizeSubstituteRegex(r && r.substituteRegex)
        ];
      });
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
    function enhanceSceneCards2() {
      enhanceSceneCards(hd);
    }
    function enhanceNotesCards2() {
      enhanceNotesCards(hd);
    }
    const draftSanitizer = createDraftSanitizer({ store, queues });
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
    const queueDraftTagSanitize = draftSanitizer.queue;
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
          triggerJsonDownload(res.filename, res.text);
          ui.showToast({
            msg: "已开始下载 " + res.filename + "，请在酒馆预设栏导入",
            durationMs: 3600
          });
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
    function toMinAlphaBg(colorStr, minAlpha) {
      const raw = String(colorStr || "").trim();
      const m = raw.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,\/]\s*([\d.]+%?))?\s*\)$/i);
      if (m) {
        const r = Math.round(clampNumber(Number(m[1]), 0, 255));
        const g = Math.round(clampNumber(Number(m[2]), 0, 255));
        const b = Math.round(clampNumber(Number(m[3]), 0, 255));
        let a = 1;
        if (m[4] !== void 0) {
          a = m[4].endsWith("%") ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
        }
        if (!isFinite(a)) a = 1;
        return "rgba(" + r + ", " + g + ", " + b + ", " + Math.max(clampNumber(a, 0, 1), minAlpha).toFixed(2) + ")";
      }
      const hex = normalizeHex(raw);
      if (hex) return hexToRgba(hex, minAlpha);
      return "";
    }
    function syncHostColors() {
      const prevHostBgHex = lastHostBgHex;
      try {
        const rootStyle = hw.getComputedStyle(hd.documentElement);
        const bodyStyle = hw.getComputedStyle(hd.body);
        const fg = bodyStyle.getPropertyValue("--SmartThemeBodyColor").trim() || rootStyle.getPropertyValue("--SmartThemeBodyColor").trim() || bodyStyle.color || "#ece4ea";
        const bg = bodyStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() || rootStyle.getPropertyValue("--SmartThemeBlurTintColor").trim() || bodyStyle.backgroundColor;
        if (fg) rootEl.style.setProperty("--yd-fg", fg);
        if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") {
          rootEl.style.setProperty("--yd-bg", bg);
          const canvasBg = toMinAlphaBg(bg, 0.94);
          const glassBg = toMinAlphaBg(bg, 0.92);
          const modalBg = toMinAlphaBg(bg, 0.96);
          if (canvasBg) rootEl.style.setProperty("--yd-canvas-bg", canvasBg);
          else rootEl.style.removeProperty("--yd-canvas-bg");
          if (glassBg) rootEl.style.setProperty("--yd-glass-bg", glassBg);
          else rootEl.style.removeProperty("--yd-glass-bg");
          if (modalBg) rootEl.style.setProperty("--yd-modal-bg", modalBg);
          else rootEl.style.removeProperty("--yd-modal-bg");
          lastHostBgHex = parseCssColorToHex(bg) || "";
        }
      } catch (e) {
      }
      if (lastHostBgHex !== prevHostBgHex) {
        applyThemeColors(resolvePanelTheme(lastPanelAccent));
      }
    }
    function applyThemeColors(theme) {
      lastPanelAccent = theme && theme.accent || DEFAULT_PANEL_ACCENT;
      const pal = resolveHostPanelPalette(lastPanelAccent, lastHostBgHex);
      rootEl.style.setProperty("--yd-accent", pal.accent);
      rootEl.style.setProperty("--yd-accent-fg", pal.accentFg || "#ffffff");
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
      rootEl.setAttribute("data-yd-accent", lastPanelAccent);
    }
    function applyCardThemeTokens(accentHex) {
      const cfg = loadCardTheme();
      const resolved = resolveCardThemeTokens(cfg, accentHex || lastPanelAccent);
      const serialized = JSON.stringify({ cfg: resolved.config, tokens: resolved.tokens });
      if (serialized !== lastCardThemeJson) {
        lastCardThemeJson = serialized;
        const rootDocStyle = hd.documentElement && hd.documentElement.style;
        if (rootDocStyle && typeof rootDocStyle.setProperty === "function") {
          CARD_TOKEN_NAMES.forEach(function(name) {
            rootDocStyle.setProperty(name, resolved.tokens[name]);
          });
        }
        saveCardTheme(resolved.config, resolved.tokens);
        const chatHost = hd && typeof hd.getElementById === "function" && hd.getElementById("chat") || null;
        if (chatHost && typeof chatHost.querySelectorAll === "function") {
          try {
            const frames = chatHost.querySelectorAll("iframe");
            frames.forEach(function(fr) {
              try {
                if (fr && fr.contentWindow && typeof fr.contentWindow.postMessage === "function") {
                  fr.contentWindow.postMessage({ type: "yd-card-theme", tokens: resolved.tokens }, "*");
                }
              } catch (e) {
              }
            });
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
        await syncRegexChange({
          tavernUpdater: function(list) {
            return restoreFactoryRegexesInTavernList(list, FACTORY_BASELINE, fallbackPresetScripts);
          },
          presetUpdater: function(preset) {
            applyFactoryResetToPreset(preset, FACTORY_BASELINE);
          }
        });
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
        state.collapsedSections = Object.assign({}, nextPrefs.panel.collapsedSections);
        lastCardThemeJson = "";
        if (schemeDrawer) schemeDrawer.close({ restoreFocus: false });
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
        await api.updatePresetWith("in_use", function(preset) {
          opts.presetUpdater(preset);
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
      syncHostColors();
      const theme = resolvePanelTheme(loadPanelAccent());
      applyThemeColors(theme);
      const api = resolvePresetApi();
      if (!api) {
        if (!lastCardThemeJson) applyCardThemeTokens(theme.accent);
        return;
      }
      let preset;
      try {
        preset = api.getPreset("in_use");
      } catch (e) {
        if (!lastCardThemeJson) applyCardThemeTokens(theme.accent);
        return;
      }
      const prompts = preset && preset.prompts || [];
      const loadedName = api.getLoadedPresetName ? api.getLoadedPresetName() : "";
      const baseVerLabel = resolveVersionLabel(preset);
      syncUpdateIndicators(baseVerLabel);
      syncSaveButtonDirty(preset, loadedName, api, false);
      headTitle.title = loadedName ? "当前酒馆预设：" + loadedName : "ST-PresetAssistant";
      const cardResolved = applyCardThemeTokens(theme.accent);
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
      if (tabKey === "params") {
        paramsTab.renderParamsTab(preset);
      } else if (tabKey === "regex") {
        regexTab.renderRegexTab(preset);
      } else if (tabKey === "memory") {
        memoryTab.renderMemoryTab(preset);
      } else if (tabKey === "assistant") {
        assistantTab.renderAssistantTab(theme, baseVerLabel, cardResolved);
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
      isAutoUpdateEnabled,
      setAutoUpdateEnabled,
      isPillEdgeTuckEnabled,
      setPillEdgeTuckEnabled,
      refreshCardTheme: function() {
        const resolved = applyCardThemeTokens(lastPanelAccent);
        if (assistantTab && typeof assistantTab.syncCardAppearance === "function") {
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
    hd.body.appendChild(rootEl);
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
    const PANEL_SCROLL_CLASSES = ["yd-body", "yd-scheme-config-list", "yd-modal-body", "yd-floor-list", "yd-help-popover"];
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
    const themeObs = typeof MutationObserver !== "undefined" ? new MutationObserver(syncHostColors) : null;
    if (themeObs) {
      themeObs.observe(hd.body, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
      themeObs.observe(hd.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    }
    function cleanupPanel() {
      if (store.isCleaned()) return;
      store.markCleaned();
      clearPillTuckTimer();
      untuckPill();
      ui.closeAllModals();
      ui.closeHelpPopover();
      ui.resetToastOnCleanup();
      if (schemeDrawer) schemeDrawer.resetView();
      resetTabViews();
      if (presetChangedSub && typeof presetChangedSub.stop === "function") {
        try {
          presetChangedSub.stop();
        } catch (e) {
        }
      }
      if (recapAutoOffSub && typeof recapAutoOffSub.stop === "function") {
        try {
          recapAutoOffSub.stop();
        } catch (e) {
        }
      }
      if (notesGenStartSub && typeof notesGenStartSub.stop === "function") {
        try {
          notesGenStartSub.stop();
        } catch (e) {
        }
      }
      if (volumeButtonSub && typeof volumeButtonSub.stop === "function") {
        try {
          volumeButtonSub.stop();
        } catch (e) {
        }
      }
      chatEventSubs.forEach(function(sub) {
        if (sub && typeof sub.stop === "function") {
          try {
            sub.stop();
          } catch (e) {
          }
        }
      });
      chatEventSubs = [];
      hw.removeEventListener("resize", handleResize);
      if (hw.visualViewport) {
        hw.visualViewport.removeEventListener("resize", handleResize);
      }
      hd.removeEventListener("click", handleOutsideHelpClick);
      hd.removeEventListener("scroll", handleCardScrollCapture, true);
      hw.removeEventListener("keydown", handlePanelEsc);
      rootEl.removeEventListener("scroll", handlePanelScrollCapture, true);
      clearAllScrollTimers();
      store.dispose();
      window.removeEventListener("pagehide", cleanupPanel);
      if (typeof window.$ === "function") {
        try {
          window.$(window).off("pagehide", cleanupPanel);
        } catch (e) {
        }
      }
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
          if (typeof rootDocStyle.removeProperty === "function") {
            rootDocStyle.removeProperty(name);
          } else if (typeof rootDocStyle.setProperty === "function") {
            rootDocStyle.setProperty(name, "");
          }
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
    const eventsApi = resolveHostEventsApi();
    const hwEvents = eventsApi ? eventsApi.eventOn : null;
    const tev = eventsApi ? eventsApi.tavernEvents : null;
    if (hwEvents && tev && tev.PRESET_CHANGED) {
      presetChangedSub = hwEvents(tev.PRESET_CHANGED, function() {
        if (!store.isCleaned() && !store.isSelfUpdating()) renderFromPreset({ preserveScroll: true, reposition: false });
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
        "MESSAGE_RENDERED"
      ].forEach(function(evName) {
        if (!tev[evName]) return;
        const sub = hwEvents(tev[evName], function(evArg, evSourceType) {
          const isExtMsgReceived = evName === "MESSAGE_RECEIVED" && evSourceType === "extension";
          if (!store.isCleaned() && !isExtMsgReceived && (evName === "MESSAGE_RECEIVED" || evName === "MESSAGE_EDITED" || evName === "MESSAGE_SWIPED")) {
            const hintId = typeof evArg === "number" && isFinite(evArg) && evArg >= 0 ? evArg : null;
            queueDraftTagSanitize(hintId);
          }
          if (!store.isCleaned() && !isExtMsgReceived && evName === "MESSAGE_RECEIVED") {
            const noteHintId = typeof evArg === "number" && isFinite(evArg) && evArg >= 0 ? evArg : null;
            queueNotesSettlement(noteHintId);
            queueAutoVolumeCheck();
          }
          if (evName === "CHAT_CHANGED" && !store.isCleaned()) {
            store.runtime.pendingNotesGen = null;
            store.runtime.lastSettledNoteMsgKey = "";
            syncNotesPromptForActiveChat();
            if (memoryTab && typeof memoryTab.handleChatChanged === "function") {
              memoryTab.handleChatChanged();
            }
          }
          if (!store.isCleaned() && (evName === "CHAT_CHANGED" || evName === "MESSAGE_RECEIVED" || evName === "MESSAGE_UPDATED" || evName === "MESSAGE_EDITED" || evName === "MESSAGE_RENDERED" || evName === "MESSAGE_SWIPED")) {
            enhanceSceneCards2();
            enhanceNotesCards2();
          }
          if (!store.isCleaned() && evName !== "MESSAGE_RENDERED" && (evName === "CHAT_CHANGED" || !store.isSelfUpdating()) && state.open && state.activeTab === "memory" && memoryTab && typeof memoryTab.refreshMemoryTab === "function") {
            memoryTab.refreshMemoryTab();
          }
        });
        if (sub) chatEventSubs.push(sub);
      });
    }
    if (hwEvents && tev && tev.GENERATION_STARTED) {
      notesGenStartSub = hwEvents(tev.GENERATION_STARTED, function() {
        if (store.isCleaned()) return;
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
        syncNotesPromptForActiveChat();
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
        volumeButtonSub = scriptBtnApi.eventOn(scriptBtnApi.getButtonEvent("生成总结"), function() {
          if (store.isCleaned() || !memoryTab || typeof memoryTab.openGenerateVolumeDialog !== "function") return;
          memoryTab.openGenerateVolumeDialog(null);
        });
      } catch (e) {
      }
    }
    if (hwEvents && tev && tev.GENERATION_ENDED) {
      recapAutoOffSub = hwEvents(tev.GENERATION_ENDED, function() {
        if (store.isCleaned()) return;
        const api = resolvePresetApi();
        if (!api) return;
        try {
          const cur = api.getPreset("in_use");
          const activeTask = resolveActiveCoreTask(cur && cur.prompts);
          if (activeTask && activeTask.spec && activeTask.spec.oneShot) {
            switchBackToContinue("已自动切回「续写故事」，恢复正常续写");
          }
        } catch (e) {
        }
      });
    }
    window.addEventListener("pagehide", cleanupPanel);
    if (typeof window.$ === "function") {
      try {
        window.$(window).on("pagehide", cleanupPanel);
      } catch (e) {
      }
    }
    enhanceSceneCards2();
    enhanceNotesCards2();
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
