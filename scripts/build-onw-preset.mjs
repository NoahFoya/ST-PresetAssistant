#!/usr/bin/env node
/**
 * Build OpenNovelWriter `open-novel-writer/prompt-preset` asset
 * (`files/web/src/presets/assets/preset-starlight.json`) directly from
 * read-only upstream `preset/latest/ST-PresetAssistant_V2.0.1.json`.
 *
 * Zero third-party dependencies (Node.js standard library only).
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const UPSTREAM_PATH = path.join(REPO_ROOT, "preset", "latest", "ST-PresetAssistant_V2.0.1.json");
const OUT_PATH = path.join(
  REPO_ROOT,
  "files",
  "web",
  "src",
  "presets",
  "assets",
  "preset-starlight.json"
);

const COLOR_CYCLE = [
  "paired_01",
  "paired_02",
  "paired_03",
  "paired_04",
  "paired_05",
  "paired_06",
  "paired_07",
  "paired_08",
  "paired_09",
  "paired_10",
  "paired_11",
  "paired_12",
];

const CONTAINER_SETVARS = new Set([
  "nar_open",
  "nar_close",
  "add_open",
  "add_close",
  "nar_desc_header",
  "nar_nsfw_header",
  "cot_header",
  "out_header",
  "exec_priority_2",
]);

function parseSetvars(text) {
  const entries = [];
  let remainder = "";
  let i = 0;
  const n = text.length;
  while (i < n) {
    if (text.startsWith("{{setvar::", i)) {
      const nameStart = i + "{{setvar::".length;
      const sep = text.indexOf("::", nameStart);
      if (sep === -1) {
        remainder += text.slice(i);
        break;
      }
      const varName = text.slice(nameStart, sep).trim();
      const valStart = sep + 2;
      let depth = 1;
      let j = valStart;
      while (j < n && depth > 0) {
        if (text.startsWith("{{", j)) {
          depth += 1;
          j += 2;
        } else if (text.startsWith("}}", j)) {
          depth -= 1;
          if (depth === 0) break;
          j += 2;
        } else {
          j += 1;
        }
      }
      if (depth !== 0) {
        throw new Error(`Unbalanced setvar macro for ${varName}`);
      }
      entries.push([varName, text.slice(valStart, j)]);
      i = j + 2;
    } else {
      remainder += text[i];
      i += 1;
    }
  }
  return [entries, remainder];
}

function extractStaticJsVar(src, name) {
  const re = new RegExp(`(?:var|let|const)\\s+${name}\\s*=\\s*`);
  const match = re.exec(src);
  if (!match) throw new Error(`Upstream variable not found: ${name}`);
  const start = match.index + match[0].length;
  const open = src[start];
  const close = open === "{" ? "}" : open === "[" ? "]" : null;
  if (!close) {
    const end = src.indexOf(";", start);
    return vm.runInNewContext(`(${src.slice(start, end).trim()})`, Object.create(null), { timeout: 1000 });
  }
  let depth = 0;
  let inStr = null;
  let esc = false;
  let endIdx = -1;
  for (let j = start; j < src.length; j += 1) {
    const ch = src[j];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
    if (ch === "/" && src[j + 1] === "/") {
      const nl = src.indexOf("\n", j);
      j = nl === -1 ? src.length : nl;
      continue;
    }
    if (ch === "/" && src[j + 1] === "*") {
      const closeComment = src.indexOf("*/", j + 2);
      j = closeComment === -1 ? src.length : closeComment + 1;
      continue;
    }
    if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth === 0) {
        endIdx = j + 1;
        break;
      }
    }
  }
  if (endIdx === -1) throw new Error(`Unbalanced delimiters for ${name}`);
  return vm.runInNewContext(`(${src.slice(start, endIdx)})`, Object.create(null), { timeout: 1000 });
}

function adaptForOnwStoryMode(text) {
  let out = String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\{\{\/\/[\s\S]*?\}\}/g, "")
    .replace(/\{\{trim\}\}/g, "")
    .replace(/\{\{if\b[^}]*\}\}/g, "")
    .replace(/\{\{\/if\}\}/g, "")
    .replace(/\{\{getvar::[^}]+\}\}/g, "")
    .replaceAll("</ToBeContinue>", "");

  // Adapt SillyTavern `{{user}}` references cleanly for ONW story mode (author-driven narrative)
  out = out
    .replaceAll("以 {{user}} 的第一人称“我”", "以主角的第一人称“我”")
    .replaceAll("以 {{user}} 的姓名为主", "以主角的姓名为主")
    .replaceAll("指代 {{user}} 叙述", "指代主角叙述")
    .replaceAll("{{user}} 的", "主角或当前核心人物的")
    .replaceAll("对 {{user}} 或核心人物", "对主角或核心人物")
    .replaceAll("对 {{user}}", "对主角")
    .replaceAll("{{user}} ", "主角")
    .replaceAll("{{user}}", "主角")
    .replaceAll("`<chat_history>`", "`<PreviousText>`")
    .replaceAll("<chat_history>", "<PreviousText>")
    .replaceAll("<draft>", "<Planning>")
    .replaceAll("</draft>", "</Planning>")
    .replaceAll("酒馆助手", "OpenNovelWriter")
    .replaceAll("SillyTavern ", "OpenNovelWriter ")
    .replaceAll("玩家", "作者");

  // Strip outer wrapper tags
  for (const tag of [
    "core_rules",
    "core_task",
    "story_setting",
    "execution_rules",
    "narrative_rules",
    "additional_settings",
  ]) {
    out = out.replace(new RegExp(`^\\s*<${tag}>\\s*`), "");
    out = out.replace(new RegExp(`\\s*</${tag}>\\s*$`), "");
  }

  // Normalize blank lines and trailing spaces
  out = out
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .trim()
    .replace(/\n{3,}/g, "\n\n");

  return out;
}

function cleanLabel(rawName) {
  return String(rawName || "")
    .trim()
    .replace(/^\[[^\]]+\]\s*/, "")
    .replace(/\s*\[(?:单选|多选)\](?:&\S+)?\s*$/, "")
    .trim();
}

function extractModuleBody(promptObj) {
  const raw = promptObj.content || "";
  const [setvars, remainder] = parseSetvars(raw);
  const body =
    promptObj.identifier.startsWith("yd_core_rules_")
      ? remainder
      : setvars.length > 0
        ? setvars
            .filter(([k, v]) => !CONTAINER_SETVARS.has(k) && v.trim())
            .map(([, v]) => v.trim())
            .join("\n\n")
        : remainder;
  return adaptForOnwStoryMode(body);
}

function cleanTooltip(tip) {
  return String(tip || "")
    .replaceAll("{{user}}", "主角")
    .replaceAll("<draft>", "<Planning>")
    .replaceAll("</draft>", "</Planning>")
    .replaceAll("玩家", "作者")
    .trim();
}

function buildDropdownOptions(ids, promptById, itemTooltips) {
  return ids.map((id, idx) => {
    const p = promptById.get(id);
    if (!p) throw new Error(`Missing upstream prompt ID: ${id}`);
    return {
      id,
      label: cleanLabel(p.name || id),
      description: cleanTooltip(itemTooltips[id] || ""),
      content: extractModuleBody(p),
      color: COLOR_CYCLE[idx % COLOR_CYCLE.length],
    };
  });
}

function makeCustomInput({
  id,
  name,
  description,
  collapsed = false,
  allowMultiple = false,
  textEnabled = false,
  textPlaceholder = "",
  defaultIds = [],
  options,
}) {
  return {
    id,
    type: "custom",
    name,
    description,
    required: false,
    collapsed,
    custom: {
      text: {
        enabled: textEnabled,
        placeholder: textPlaceholder,
      },
      dropdown: {
        enabled: true,
        allowMultiple,
        display: "chips",
        options,
      },
      defaultContent: {
        dropdownOptionIds: defaultIds,
        text: "",
      },
    },
  };
}

function buildSystemTemplate(storyCoreBody, storyControlFallback) {
  return [
    "{% if inputs.AI人设 %}",
    "{{ inputs.AI人设 }}",
    "{% endif %}",
    "",
    "<core_rules>",
    storyCoreBody,
    "</core_rules>",
    "",
    "{% if inputs.视角 or inputs.文风 or inputs.节奏 or inputs.篇幅 or inputs.写作规范 or inputs.描写侧重 or inputs.描写增强 or inputs.内心独白 or inputs.NSFW倾向 or inputs.NSFW增强 %}",
    "<narrative_rules>",
    "{{ inputs.视角 }}",
    "",
    "{{ inputs.文风 }}",
    "",
    "{{ inputs.节奏 }}",
    "",
    "{% if inputs.篇幅 %}",
    '{% if "## 参考篇幅" in inputs.篇幅 %}',
    "{{ inputs.篇幅 }}",
    "{% else %}",
    "## 参考篇幅",
    "- 本轮故事正文参考篇幅约 {{ inputs.篇幅 }}，详略始终服从当前控制边界、剧情边界与自然停笔节点，情势到位即止，绝不为凑字数跨越节点强行编造后续。",
    "{% endif %}",
    "{% endif %}",
    "",
    "{{ inputs.写作规范 }}",
    "",
    "{{ inputs.描写侧重 }}",
    "",
    "{% if inputs.描写增强 %}",
    "## 描写增强",
    "{{ inputs.描写增强 }}",
    "{% endif %}",
    "",
    "{{ inputs.内心独白 }}",
    "",
    "{% if inputs.NSFW倾向 or inputs.NSFW增强 %}",
    "## NSFW场景规范",
    "{{ inputs.NSFW倾向 }}",
    "{{ inputs.NSFW增强 }}",
    "{% endif %}",
    "</narrative_rules>",
    "{% endif %}",
    "",
    "{% if inputs.剧情倾向 or inputs.性格倾向 or inputs.NSFW设定 %}",
    "<additional_settings>",
    "{{ inputs.剧情倾向 }}",
    "{{ inputs.性格倾向 }}",
    "{{ inputs.NSFW设定 }}",
    "</additional_settings>",
    "{% endif %}",
    "",
    "<execution_rules>",
    '承接上文故事，作为作者（user）的 Assistant，依据以下规则优先级与下文各项执行要求完成本轮回复（所有输出请使用 {{ novel.language or "zh-CN" }}）：',
    "",
    "## 规则优先级",
    "这些要求通常可以同时满足；只有确实无法兼顾时，才按以下顺序取舍：",
    "1. 作者明确给出的指令、叙事安排与事实修正；同一事项以最新明确要求为准。",
    "2. 作者交代的情节前提、叙事走向与全员统筹推演规则。",
    "3. 当前有效的故事条件：世界与人物设定、故事前提、已启用的附加设定、前文已发生事件与最新状态，共同构成故事眼下的依据。补充的设定按其指向的对象与场合切实发挥作用，没有涉及的部分沿用已有设定；已经发生的变化以最新状态为准，不退回初始设定，没发生的事也不提前成立；各角色的知情范围与前后因果保持连贯。",
    "4. 叙事视角：决定叙述跟随谁的见闻与观察落点，不改变角色各自的知情范围、性格与控制权归属。",
    "5. 叙事表达：行文风格、节奏快慢、写作规范与具体描写要求彼此配合、各司其职；另行约定的专项描写只在适合的场面里加强相应表现，其余场面照常书写。",
    "6. 篇幅与辅助输出：字数参考、正文外辅助格式与动笔前的梳理仅起辅助作用，不为了凑字数或填满格式而扭曲前五项确定的事实、边界与自然停笔节点。",
    "",
    "## 正文执行",
    "{{ inputs.输入处理 }}",
    "{% if inputs.剧情控制 %}",
    "{{ inputs.剧情控制 }}",
    "{% else %}",
    storyControlFallback,
    "{% endif %}",
    "{{ inputs.剧情阻力 }}",
    "- 依本轮事件分量推进，待当前一幕到位或阶段情势告一段落时，在当下场景自然收束。",
    "- 正文不附带旁白总结、主题升华、预告，也不在文末以旁白口吻向作者发问收尾。",
    "{% if chapter.textAfter %}",
    "- 若存在 <FollowingText>，本轮续写需自然衔接至 <FollowingText> 开头之前，不重复改写后文已有内容。",
    "{% endif %}",
    "",
    "## 输出格式",
    "{% if inputs.输出思考面板 %}",
    "### 思考草稿",
    "- 在故事正文开始前独立成块输出 <Planning>...</Planning>，以纯自然语言梳理动笔前的构思要点与推演结论，不复述设定或指令原文，也不提前写出正文片段；闭合 </Planning> 单独成行，其后另起一行开始下文。",
    "{% endif %}",
    "### 故事正文",
    "- 将本轮续写的故事正文完整包裹在 <Content>...</Content> 中输出，正文使用纯文本小说格式（不使用 Markdown 语法、不附带元说明或开场白），闭合 </Content> 单独成行。",
    "",
    "{% if inputs.前置思考 or inputs.主思考 %}",
    "## 叙事推理",
    "{{ inputs.前置思考 }}",
    "{{ inputs.主思考 }}",
    "{% endif %}",
    "</execution_rules>",
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

function buildUserTemplate(continueTaskBody) {
  return [
    "{% set extra = inputs.额外信息 %}",
    "{% set knowledge = terms(instruction, extra, act.outline, chapter.outline, extra.actOutlines, extra.chapterOutlines) %}",
    "{% if knowledge or novel.storySoFar or act.outline or chapter.outline or extra.actOutlines or extra.chapterOutlines or extra.snippets or extra.manuscript %}",
    "<story_setting>",
    "下文资料请按来源区分客观规则、角色认知与传闻。人物实力、称呼、立场、关系与已知情况只按故事眼下推进到的阶段和已出场范围生效：",
    "",
    "{% if knowledge %}",
    "<TermKnowledge>",
    "{{ knowledge }}",
    "</TermKnowledge>",
    "{% endif %}",
    "",
    "{% if extra.snippets %}",
    "<SnippetInfo>",
    "{{ extra.snippets }}",
    "</SnippetInfo>",
    "{% endif %}",
    "",
    "{% if extra.manuscript %}",
    "<AdditionalInfo>",
    "以下是作者指定需要重点关注的补充正文或摘要，请结合本次续写要求关注其中的情节、背景和细节。",
    "",
    "{{ extra.manuscript }}",
    "</AdditionalInfo>",
    "{% endif %}",
    "",
    "{% if novel.storySoFar %}",
    "<Outline>",
    "{{ novel.storySoFar }}",
    "</Outline>",
    "{% endif %}",
    "",
    "{% if act.outline or extra.actOutlines or chapter.outline or extra.chapterOutlines %}",
    "<DetailedOutline>",
    "{% if act.outline or extra.actOutlines %}",
    "<ActOutline>",
    "{{ act.outline }}",
    "{{ extra.actOutlines }}",
    "</ActOutline>",
    "{% endif %}",
    "{% if chapter.outline or extra.chapterOutlines %}",
    "<ChapterOutline>",
    "{{ chapter.outline }}",
    "{{ extra.chapterOutlines }}",
    "</ChapterOutline>",
    "{% endif %}",
    "</DetailedOutline>",
    "{% endif %}",
    "</story_setting>",
    "{% endif %}",
    "",
    "{% if chapter.textBefore %}",
    "<PreviousText>",
    "{{ chapter.textBefore }}",
    "</PreviousText>",
    "{% endif %}",
    "",
    "{% if chapter.textAfter %}",
    "<FollowingText>",
    "{{ chapter.textAfter }}",
    "</FollowingText>",
    "{% endif %}",
    "",
    "<Instruction>",
    "{{ instruction }}",
    "</Instruction>",
    "",
    "<core_task>",
    continueTaskBody ||
      "紧接 <PreviousText> 最新处并严格落实 <Instruction> 直接续写本轮故事，落实前文全部生效设定、当前情绪张力与场面要求，推演至本轮自然节点后如实收束。",
    "</core_task>",
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

function main() {
  const upstream = JSON.parse(fs.readFileSync(UPSTREAM_PATH, "utf8"));
  const promptById = new Map(upstream.prompts.map((p) => [p.identifier, p]));
  const embeddedScript = upstream.extensions.tavern_helper.scripts[0].content;
  const itemTooltips = extractStaticJsVar(embeddedScript, "ITEM_TOOLTIPS");

  const storyCoreRaw = promptById.get("yd_core_rules_story");
  const [storySetvars, storyCoreRemainder] = parseSetvars(storyCoreRaw.content || "");
  const storyControlFallbackRaw = storySetvars.find(([k]) => k === "exec_control")?.[1] || "";
  const storyControlFallback = adaptForOnwStoryMode(storyControlFallbackRaw);
  const storyCoreBody = adaptForOnwStoryMode(storyCoreRemainder);
  const continueTaskBody = extractModuleBody(promptById.get("yd_task_continue"));

  const inputs = [
    {
      id: "sl_extra",
      type: "content_selection",
      name: "额外信息",
      description: "可选：补充引入其他章节、词条、片段或细纲作为本次续写的额外参考资料。",
      required: false,
      collapsed: true,
      contentSelection: {
        allowMultiple: true,
        displayName: "",
        options: {
          fullNovel: { enabled: true, treatAs: "summary" },
          act: { enabled: true, treatAs: "summary" },
          chapter: { enabled: true, treatAs: "full_text" },
          snippet: { enabled: true },
          term: {
            enabled: true,
            allowedTypes: {
              characters: true,
              locations: true,
              items: true,
              lore: true,
              others: true,
            },
          },
          label: { enabled: true, actTreatAs: "summary", chapterTreatAs: "full_text" },
          outline: {
            enabled: true,
            act: { enabled: true, treatAs: "summary" },
            chapter: { enabled: true, treatAs: "full_text" },
          },
          termTag: { enabled: true },
        },
      },
    },
    makeCustomInput({
      id: "sl_persona",
      name: "AI人设",
      description: "可选的写作搭档语气，默认关闭；不开也不影响正常写故事。",
      collapsed: true,
      defaultIds: [],
      options: buildDropdownOptions(
        ["yd_persona_lingyin", "yd_persona_lilith", "yd_persona_ark", "yd_persona_dafeiyu"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_pov",
      name: "视角",
      description: "设定正文默认采用的人称视角与见闻范围。",
      defaultIds: ["yd_pov_3rd_limited"],
      options: buildDropdownOptions(
        ["yd_pov_1st", "yd_pov_2nd", "yd_pov_3rd_limited", "yd_pov_omniscient"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_style",
      name: "文风",
      description: "12 款 v2.0.1 精修 4 段纯规范文风，仅调整表达方式不改动原有剧情设定。",
      defaultIds: ["yd_style_natural"],
      options: buildDropdownOptions(
        [
          "yd_style_natural",
          "yd_style_light_novel",
          "yd_style_delicate",
          "yd_style_web_brisk",
          "yd_style_light_literature",
          "yd_style_classical",
          "yd_style_western_trans",
          "yd_style_slice_of_life",
          "yd_style_sensual",
          "yd_style_erotica",
          "yd_style_pulp_smut",
          "yd_style_fervor",
        ],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_pace",
      name: "节奏",
      description: "控制本轮剧情的时间流速与事件推进速度。",
      defaultIds: ["yd_pace_auto"],
      options: buildDropdownOptions(
        ["yd_pace_slow", "yd_pace_auto", "yd_pace_fast", "yd_pace_jump"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_length",
      name: "篇幅",
      description: "v2.0.1 六档参考字数区间（默认内容优先），也可留空档位直接输入任意自定义字数。",
      textEnabled: true,
      textPlaceholder: "自定义参考字数，如 2200字（与上方档位二选一）",
      defaultIds: ["yd_length_adaptive"],
      options: buildDropdownOptions(
        [
          "yd_length_adaptive",
          "yd_length_short",
          "yd_length_medium",
          "yd_length_long",
          "yd_length_very_long",
          "yd_length_chapter",
        ],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_writing_spec",
      name: "写作规范",
      description: "v2.0.1 三体裁写作规范：小说（默认）/ 视觉小说 / RPG模拟。",
      defaultIds: ["yd_writing_spec_novel"],
      options: buildDropdownOptions(
        ["yd_writing_spec_novel", "yd_writing_spec_vn", "yd_writing_spec_rpg"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_focus",
      name: "描写侧重",
      description: "决定本轮正文的主要描写重心（均衡、对话、动作、外貌、心理或环境）。",
      defaultIds: ["yd_focus_balance"],
      options: buildDropdownOptions(
        [
          "yd_focus_balance",
          "yd_focus_dialogue",
          "yd_focus_action",
          "yd_focus_appearance",
          "yd_focus_psychology",
          "yd_focus_environment",
        ],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_desc_addon",
      name: "描写增强",
      description: "在现有文风与描写侧重之上叠加局部细节要求（多选）。",
      allowMultiple: true,
      defaultIds: [],
      options: buildDropdownOptions(
        ["yd_desc_attire", "yd_desc_sensory", "yd_desc_subtext", "yd_desc_climax"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_monologue",
      name: "内心独白",
      description: "故事模式专用：控制允许直写内心人物的直白心声比重。",
      defaultIds: ["yd_monologue_balanced"],
      options: buildDropdownOptions(
        ["yd_monologue_subtle", "yd_monologue_balanced", "yd_monologue_rich"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_nsfw_bias",
      name: "NSFW倾向",
      description: "调整成人场景描写重心，不预设主被动关系或篡改剧情设定。",
      defaultIds: ["yd_nsfw_bias_neutral"],
      options: buildDropdownOptions(
        ["yd_nsfw_bias_neutral", "yd_nsfw_bias_male", "yd_nsfw_bias_female"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_nsfw_addon",
      name: "NSFW增强",
      description: "为 NSFW 场景叠加风格化表现效果（多选，独立生效）。",
      allowMultiple: true,
      defaultIds: [],
      options: buildDropdownOptions(
        ["yd_nsfw_detail_manga_sfx", "yd_nsfw_detail_exaggerated", "yd_nsfw_detail_nonrealistic"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_plot_tendency",
      name: "剧情倾向",
      description: "可选的故事走向倾向（多选，默认全关）。",
      allowMultiple: true,
      collapsed: true,
      defaultIds: [],
      options: buildDropdownOptions(
        [
          "yd_add_self_romance",
          "yd_add_dihua",
          "yd_add_shura",
          "yd_add_coincidence",
          "yd_add_comedy",
        ],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_personality_tendency",
      name: "性格倾向",
      description: "可选的角色共有相处性格倾向（多选，默认全关）。",
      allowMultiple: true,
      collapsed: true,
      defaultIds: [],
      options: buildDropdownOptions(
        ["yd_add_innocent", "yd_add_yandere", "yd_add_tsundere"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_nsfw_settings",
      name: "NSFW设定",
      description: "持续成立的成人世界观与体质前提（多选，默认全关）。",
      allowMultiple: true,
      collapsed: true,
      defaultIds: [],
      options: buildDropdownOptions(
        [
          "yd_add_lust",
          "yd_add_corruption",
          "yd_add_ideal_body",
          "yd_add_dirty_talk",
          "yd_add_sex_proactive",
        ],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_input_mode",
      name: "输入处理",
      description: "决定如何处理 <Instruction>：演绎展开（小说续写推荐）或直接承接。",
      defaultIds: ["yd_input_expand"],
      options: buildDropdownOptions(["yd_input_expand", "yd_input_continue"], promptById, itemTooltips),
    }),
    makeCustomInput({
      id: "sl_story_control",
      name: "剧情控制",
      description: "故事模式专用：控制单轮推进跨度与关键节点停驻权。",
      defaultIds: ["yd_story_control_steady"],
      options: buildDropdownOptions(
        [
          "yd_story_control_strict",
          "yd_story_control_nsfw",
          "yd_story_control_steady",
          "yd_story_control_free",
        ],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_story_resistance",
      name: "剧情阻力",
      description: "故事模式专用：控制事态条件、人物防备与行动代价的宽严程度。",
      defaultIds: ["yd_story_resistance_normal"],
      options: buildDropdownOptions(
        [
          "yd_story_resistance_loose",
          "yd_story_resistance_normal",
          "yd_story_resistance_strict",
        ],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_cot_pre",
      name: "前置思考",
      description: "针对性约束常见生成偏差（防读心与防迎合 / 群像演绎 / 同人设定校准）。",
      allowMultiple: true,
      defaultIds: [],
      options: buildDropdownOptions(
        ["yd_cot_fanfic_check", "yd_cot_knowledge", "yd_cot_multi_char"],
        promptById,
        itemTooltips
      ),
    }),
    makeCustomInput({
      id: "sl_cot_main",
      name: "主思考",
      description: "故事模式落笔前构思深度与方式（4 档单选，独立于思考面板显示开关）。",
      defaultIds: ["yd_cot_heavy_story"],
      options: buildDropdownOptions(
        [
          "yd_cot_light_story",
          "yd_cot_heavy_story",
          "yd_cot_review_story",
          "yd_cot_role_immersion_story",
        ],
        promptById,
        itemTooltips
      ),
    }),
    {
      id: "sl_output_planning",
      type: "checkbox",
      name: "输出思考面板",
      description: "开启后在正文前输出 <Planning>...</Planning> 构思草稿，与正文 <Content> 自动分离。",
      required: false,
      collapsed: true,
      checkbox: {
        displayName: "在正文前输出 <Planning> 思考草稿",
        defaultChecked: true,
      },
    },
  ];

  const presetAsset = {
    schema: "open-novel-writer/prompt-preset",
    version: 1,
    metadata: {
      presetId: "preset-starlight",
      name: "预设-星光续写",
      description:
        "基于 ST-PresetAssistant（星光预设）v2.0.1（作者 NoahFoya，CC BY-NC-ND 4.0）的故事模式小说续写预设：含 12 款精修文风、三体裁写作规范、6 档篇幅（支持自定义字数）、内心独白、剧情控制与剧情阻力，可配合星光悬浮窗调整默认选项与 5 套局部覆盖方案。",
      revision: 2.01,
      exportedAt: "2027-01-02T00:00:00.000Z",
    },
    bundle: {
      prompts: [
        {
          name: "预设-星光续写",
          category: "chapter_continuation",
          description:
            "基于 ST-PresetAssistant（星光预设）v2.0.1（作者 NoahFoya，CC BY-NC-ND 4.0）的故事模式小说续写预设。",
          isNsfw: true,
          agentCallMode: "generate_then_agent",
          inputs,
          messages: [
            {
              id: "starlight-v201-system",
              role: "system",
              content: buildSystemTemplate(storyCoreBody, storyControlFallback),
            },
            {
              id: "starlight-v201-user",
              role: "user",
              content: buildUserTemplate(continueTaskBody),
            },
          ],
        },
      ],
    },
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, `${JSON.stringify(presetAsset, null, 2)}\n`, "utf8");
  console.log(
    `[build-onw-preset] Generated ${path.relative(REPO_ROOT, OUT_PATH)} (revision=${presetAsset.metadata.revision}, inputs=${inputs.length})`
  );
}

main();
