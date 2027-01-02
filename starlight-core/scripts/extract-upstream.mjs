#!/usr/bin/env node
/**
 * Lossless extractor for ST-PresetAssistant v2.0.1 -> starlight-core/.
 *
 * Zero third-party dependencies (Node.js standard library only).
 *
 * Reads `preset/latest/ST-PresetAssistant_V2.0.1.json` (read-only) and produces:
 * - `starlight-core/prompts/**` (97 module files + 3 core guards + 6 memory/protocol guides = 106 Markdown files)
 * - `starlight-core/manifest.json` (schema_version: 2, 25 groups, 103 modules, full upstream Chinese UI metadata)
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORE_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(CORE_DIR, "..");

const UPSTREAM_VERSION = "2.0.1";
const UPSTREAM_REL_PATH = "preset/latest/ST-PresetAssistant_V2.0.1.json";

const STRUCTURAL_IDS = new Set([
  "main",
  "yd_vars_init",
  "story_setting_open",
  "story_setting_close",
  "chat_history_open",
  "chat_history_close",
  "yd_writing_spec_render",
  "yd_add_settings_render",
  "yd_exec_rules_render",
]);

const CONTAINER_SETVARS = new Set([
  "nar_open",
  "nar_close",
  "add_open",
  "add_close",
  "nar_desc_header",
  "nar_nsfw_header",
  "cot_header",
  "out_header",
]);

const ALLOWED_TEMPLATE_VARS = ["{{protagonist}}", "{{priority_2}}"];

const SECTION_ID_MAP = {
  core_settings: "core",
  narrative: "narrative",
  additional: "additional",
  execution: "execution",
};

const GROUP_SPECS = [
  { id: "persona", label: "AI人设", section: "core", selection: "single", required: false, requires_mode: null, default: null, agent_roles: ["full", "writer"] },
  { id: "core_rules", label: "核心规则", section: "core", selection: "single", required: true, requires_mode: null, default: "story", agent_roles: ["full", "planner", "writer"] },
  { id: "core_task", label: "核心任务", section: "core", selection: "single", required: true, requires_mode: null, default: "continue", agent_roles: ["full", "writer"] },
  { id: "pov", label: "视角", section: "narrative", selection: "single", required: false, requires_mode: null, default: "3rd_limited", agent_roles: ["full", "planner", "writer"] },
  { id: "style", label: "文风", section: "narrative", selection: "single", required: false, requires_mode: null, default: "natural", agent_roles: ["full", "writer"] },
  { id: "pace", label: "节奏", section: "narrative", selection: "single", required: false, requires_mode: null, default: "auto", agent_roles: ["full", "planner", "writer"] },
  { id: "length", label: "篇幅", section: "narrative", selection: "single", required: false, requires_mode: null, default: "adaptive", agent_roles: ["full", "writer"] },
  { id: "writing_spec", label: "写作规范", section: "narrative", selection: "single", required: false, requires_mode: null, default: "novel", agent_roles: ["full", "planner", "writer"] },
  { id: "focus", label: "描写侧重", section: "narrative", selection: "single", required: false, requires_mode: null, default: "balance", agent_roles: ["full", "writer"] },
  { id: "desc_enhance", label: "描写增强", section: "narrative", selection: "multi", required: false, requires_mode: null, default: [], section_header: "## 描写增强", agent_roles: ["full", "writer"] },
  { id: "monologue", label: "内心独白", section: "narrative", selection: "single", required: false, requires_mode: "story", default: "balanced", agent_roles: ["full", "writer"] },
  { id: "nsfw_bias", label: "NSFW倾向", section: "narrative", selection: "single", required: false, requires_mode: null, default: "neutral", section_header: "## NSFW场景规范", agent_roles: ["full", "writer"] },
  { id: "nsfw_enhance", label: "NSFW增强", section: "narrative", selection: "multi", required: false, requires_mode: null, default: [], section_header: "## NSFW场景规范", agent_roles: ["full", "writer"] },
  { id: "plot_tendency", label: "剧情倾向", section: "additional", selection: "multi", required: false, requires_mode: null, default: [], agent_roles: ["full", "planner", "writer"] },
  { id: "personality_tendency", label: "性格倾向", section: "additional", selection: "multi", required: false, requires_mode: null, default: [], agent_roles: ["full", "planner", "writer"] },
  { id: "nsfw_setting", label: "NSFW设定", section: "additional", selection: "multi", required: false, requires_mode: null, default: [], agent_roles: ["full", "planner", "writer"] },
  { id: "input_handling", label: "输入处理", section: "execution", selection: "single", required: false, requires_mode: null, default: "continue", agent_roles: ["full", "planner", "writer"] },
  { id: "player_control", label: "代写边界", section: "execution", selection: "single", required: false, requires_mode: "roleplay", default: "extend", agent_roles: ["full", "planner", "writer"] },
  { id: "story_control", label: "剧情控制", section: "execution", selection: "single", required: false, requires_mode: "story", default: "steady", agent_roles: ["full", "planner", "writer"] },
  { id: "difficulty", label: "游玩难度", section: "execution", selection: "single", required: false, requires_mode: "roleplay", default: "normal", agent_roles: ["full", "planner"] },
  { id: "story_resistance", label: "剧情阻力", section: "execution", selection: "single", required: false, requires_mode: "story", default: "normal", agent_roles: ["full", "planner"] },
  { id: "cot_pre", label: "前置思考", section: "execution", selection: "multi", required: false, requires_mode: null, default: [], section_header: "## 叙事推理", agent_roles: ["full", "planner"] },
  {
    id: "cot_main",
    label: "主思考",
    section: "execution",
    selection: "single",
    required: false,
    requires_mode: null,
    mode_variants: true,
    default: "heavy",
    default_by_mode: { story: "heavy_story", roleplay: "heavy_roleplay" },
    section_header: "## 叙事推理",
    agent_roles: ["full", "planner"],
  },
  { id: "output_features", label: "格式要求", section: "execution", selection: "multi", required: false, requires_mode: null, default: ["output_draft", "action_options", "format_compat"], section_header: "## 输出格式", agent_roles: ["full", "writer", "archivist"] },
  { id: "memory", label: "记忆", section: "memory", selection: "multi", required: false, requires_mode: null, default: ["volumes", "notes", "summary"], agent_roles: ["full", "archivist"] },
];

// Explicit 1:1 mapping for all 103 upstream functional prompts
const MODULE_MAP = {
  // 1. persona (4)
  yd_persona_lingyin: ["persona", "lingyin", "prompts/core/personas/lingyin.md", null, {}],
  yd_persona_lilith: ["persona", "lilith", "prompts/core/personas/lilith.md", null, {}],
  yd_persona_ark: ["persona", "ark", "prompts/core/personas/ark.md", null, {}],
  yd_persona_dafeiyu: ["persona", "dafeiyu", "prompts/core/personas/dafeiyu.md", null, {}],
  // 2. core_rules (2)
  yd_core_rules_roleplay: ["core_rules", "roleplay", "prompts/core/rules/roleplay.md", "roleplay", {}],
  yd_core_rules_story: ["core_rules", "story", "prompts/core/rules/story.md", "story", {}],
  // 3. core_task (3)
  yd_task_continue: ["core_task", "continue", "prompts/tasks/continue.md", null, { role: "user" }],
  yd_task_discuss: ["core_task", "discuss", "prompts/tasks/discuss.md", null, { role: "user", agent_roles: ["full"] }],
  yd_task_idle: ["core_task", "idle", "prompts/tasks/idle.md", null, { role: "user", agent_roles: ["full"] }],
  // 4. pov (4)
  yd_pov_1st: ["pov", "1st", "prompts/narrative/pov/1st.md", null, {}],
  yd_pov_2nd: ["pov", "2nd", "prompts/narrative/pov/2nd.md", null, {}],
  yd_pov_3rd_limited: ["pov", "3rd_limited", "prompts/narrative/pov/3rd_limited.md", null, {}],
  yd_pov_omniscient: ["pov", "omniscient", "prompts/narrative/pov/omniscient.md", null, {}],
  // 5. style (12)
  yd_style_natural: ["style", "natural", "prompts/narrative/style/natural.md", null, {}],
  yd_style_light_novel: ["style", "light_novel", "prompts/narrative/style/light_novel.md", null, {}],
  yd_style_delicate: ["style", "delicate", "prompts/narrative/style/delicate.md", null, {}],
  yd_style_web_brisk: ["style", "web_brisk", "prompts/narrative/style/web_brisk.md", null, {}],
  yd_style_light_literature: ["style", "light_literature", "prompts/narrative/style/light_literature.md", null, {}],
  yd_style_classical: ["style", "classical", "prompts/narrative/style/classical.md", null, {}],
  yd_style_western_trans: ["style", "western_trans", "prompts/narrative/style/western_trans.md", null, {}],
  yd_style_slice_of_life: ["style", "slice_of_life", "prompts/narrative/style/slice_of_life.md", null, {}],
  yd_style_sensual: ["style", "sensual", "prompts/narrative/style/sensual.md", null, {}],
  yd_style_erotica: ["style", "erotica", "prompts/narrative/style/erotica.md", null, {}],
  yd_style_pulp_smut: ["style", "pulp_smut", "prompts/narrative/style/pulp_smut.md", null, {}],
  yd_style_fervor: ["style", "fervor", "prompts/narrative/style/fervor.md", null, {}],
  // 6. pace (4)
  yd_pace_slow: ["pace", "slow", "prompts/narrative/pace/slow.md", null, {}],
  yd_pace_auto: ["pace", "auto", "prompts/narrative/pace/auto.md", null, {}],
  yd_pace_fast: ["pace", "fast", "prompts/narrative/pace/fast.md", null, {}],
  yd_pace_jump: ["pace", "jump", "prompts/narrative/pace/jump.md", null, {}],
  // 7. length (6)
  yd_length_adaptive: ["length", "adaptive", "prompts/narrative/length/adaptive.md", null, {}],
  yd_length_short: ["length", "short", "prompts/narrative/length/short.md", null, {}],
  yd_length_medium: ["length", "medium", "prompts/narrative/length/medium.md", null, {}],
  yd_length_long: ["length", "long", "prompts/narrative/length/long.md", null, {}],
  yd_length_very_long: ["length", "very_long", "prompts/narrative/length/very_long.md", null, {}],
  yd_length_chapter: ["length", "chapter", "prompts/narrative/length/chapter.md", null, {}],
  // 8. writing_spec (3)
  yd_writing_spec_novel: ["writing_spec", "novel", "prompts/narrative/writing_spec/novel.md", null, {}],
  yd_writing_spec_vn: ["writing_spec", "vn", "prompts/narrative/writing_spec/vn.md", null, {}],
  yd_writing_spec_rpg: ["writing_spec", "rpg", "prompts/narrative/writing_spec/rpg.md", null, {}],
  // 9. focus (6)
  yd_focus_balance: ["focus", "balance", "prompts/narrative/focus/balance.md", null, {}],
  yd_focus_dialogue: ["focus", "dialogue", "prompts/narrative/focus/dialogue.md", null, {}],
  yd_focus_action: ["focus", "action", "prompts/narrative/focus/action.md", null, {}],
  yd_focus_appearance: ["focus", "appearance", "prompts/narrative/focus/appearance.md", null, {}],
  yd_focus_psychology: ["focus", "psychology", "prompts/narrative/focus/psychology.md", null, {}],
  yd_focus_environment: ["focus", "environment", "prompts/narrative/focus/environment.md", null, {}],
  // 10. desc_enhance (4)
  yd_desc_attire: ["desc_enhance", "attire", "prompts/narrative/desc_enhance/attire.md", null, {}],
  yd_desc_sensory: ["desc_enhance", "sensory", "prompts/narrative/desc_enhance/sensory.md", null, {}],
  yd_desc_subtext: ["desc_enhance", "subtext", "prompts/narrative/desc_enhance/subtext.md", null, {}],
  yd_desc_climax: ["desc_enhance", "climax", "prompts/narrative/desc_enhance/climax.md", null, {}],
  // 11. monologue (3)
  yd_monologue_subtle: ["monologue", "subtle", "prompts/narrative/monologue/subtle.md", "story", {}],
  yd_monologue_balanced: ["monologue", "balanced", "prompts/narrative/monologue/balanced.md", "story", {}],
  yd_monologue_rich: ["monologue", "rich", "prompts/narrative/monologue/rich.md", "story", {}],
  // 12. nsfw_bias (3)
  yd_nsfw_bias_neutral: ["nsfw_bias", "neutral", "prompts/narrative/nsfw_bias/neutral.md", null, {}],
  yd_nsfw_bias_male: ["nsfw_bias", "male", "prompts/narrative/nsfw_bias/male.md", null, {}],
  yd_nsfw_bias_female: ["nsfw_bias", "female", "prompts/narrative/nsfw_bias/female.md", null, {}],
  // 13. nsfw_enhance (3)
  yd_nsfw_detail_manga_sfx: ["nsfw_enhance", "manga_sfx", "prompts/narrative/nsfw_enhance/manga_sfx.md", null, {}],
  yd_nsfw_detail_exaggerated: ["nsfw_enhance", "exaggerated", "prompts/narrative/nsfw_enhance/exaggerated.md", null, {}],
  yd_nsfw_detail_nonrealistic: ["nsfw_enhance", "nonrealistic", "prompts/narrative/nsfw_enhance/nonrealistic.md", null, {}],
  // 14. plot_tendency (5)
  yd_add_self_romance: ["plot_tendency", "self_romance", "prompts/additional/plot/self_romance.md", null, {}],
  yd_add_dihua: ["plot_tendency", "dihua", "prompts/additional/plot/dihua.md", null, {}],
  yd_add_shura: ["plot_tendency", "shura", "prompts/additional/plot/shura.md", null, {}],
  yd_add_coincidence: ["plot_tendency", "coincidence", "prompts/additional/plot/coincidence.md", null, {}],
  yd_add_comedy: ["plot_tendency", "comedy", "prompts/additional/plot/comedy.md", null, {}],
  // 15. personality_tendency (3)
  yd_add_innocent: ["personality_tendency", "innocent", "prompts/additional/personality/innocent.md", null, {}],
  yd_add_yandere: ["personality_tendency", "yandere", "prompts/additional/personality/yandere.md", null, {}],
  yd_add_tsundere: ["personality_tendency", "tsundere", "prompts/additional/personality/tsundere.md", null, {}],
  // 16. nsfw_setting (5)
  yd_add_lust: ["nsfw_setting", "lust", "prompts/additional/nsfw/lust.md", null, {}],
  yd_add_corruption: ["nsfw_setting", "corruption", "prompts/additional/nsfw/corruption.md", null, {}],
  yd_add_ideal_body: ["nsfw_setting", "ideal_body", "prompts/additional/nsfw/ideal_body.md", null, {}],
  yd_add_dirty_talk: ["nsfw_setting", "dirty_talk", "prompts/additional/nsfw/dirty_talk.md", null, {}],
  yd_add_sex_proactive: ["nsfw_setting", "sex_proactive", "prompts/additional/nsfw/sex_proactive.md", null, {}],
  // 17. input_handling (2)
  yd_input_continue: ["input_handling", "continue", "prompts/execution/input/continue.md", null, {}],
  yd_input_expand: ["input_handling", "expand", "prompts/execution/input/expand.md", null, {}],
  // 18. player_control (3)
  yd_player_control_strict: ["player_control", "strict", "prompts/execution/player_control/strict.md", "roleplay", {}],
  yd_player_control_extend: ["player_control", "extend", "prompts/execution/player_control/extend.md", "roleplay", {}],
  yd_player_control_free: ["player_control", "free", "prompts/execution/player_control/free.md", "roleplay", {}],
  // 19. story_control (4)
  yd_story_control_strict: ["story_control", "strict", "prompts/execution/story_control/strict.md", "story", {}],
  yd_story_control_nsfw: ["story_control", "nsfw", "prompts/execution/story_control/nsfw.md", "story", {}],
  yd_story_control_steady: ["story_control", "steady", "prompts/execution/story_control/steady.md", "story", {}],
  yd_story_control_free: ["story_control", "free", "prompts/execution/story_control/free.md", "story", {}],
  // 20. difficulty (3)
  yd_difficulty_easy: ["difficulty", "easy", "prompts/execution/difficulty/easy.md", "roleplay", {}],
  yd_difficulty_normal: ["difficulty", "normal", "prompts/execution/difficulty/normal.md", "roleplay", {}],
  yd_difficulty_hard: ["difficulty", "hard", "prompts/execution/difficulty/hard.md", "roleplay", {}],
  // 21. story_resistance (3)
  yd_story_resistance_loose: ["story_resistance", "loose", "prompts/execution/story_resistance/loose.md", "story", {}],
  yd_story_resistance_normal: ["story_resistance", "normal", "prompts/execution/story_resistance/normal.md", "story", {}],
  yd_story_resistance_strict: ["story_resistance", "strict", "prompts/execution/story_resistance/strict.md", "story", {}],
  // 22. cot_pre (3)
  yd_cot_fanfic_check: ["cot_pre", "fanfic_check", "prompts/execution/cot_pre/fanfic_check.md", null, {}],
  yd_cot_knowledge: ["cot_pre", "knowledge", "prompts/execution/cot_pre/knowledge.md", null, {}],
  yd_cot_multi_char: ["cot_pre", "multi_char", "prompts/execution/cot_pre/multi_char.md", null, {}],
  // 23. cot_main (8 = 4x2)
  yd_cot_light: ["cot_main", "light_roleplay", "prompts/execution/cot_main/light_roleplay.md", "roleplay", { logical_key: "light" }],
  yd_cot_light_story: ["cot_main", "light_story", "prompts/execution/cot_main/light_story.md", "story", { logical_key: "light" }],
  yd_cot_heavy: ["cot_main", "heavy_roleplay", "prompts/execution/cot_main/heavy_roleplay.md", "roleplay", { logical_key: "heavy" }],
  yd_cot_heavy_story: ["cot_main", "heavy_story", "prompts/execution/cot_main/heavy_story.md", "story", { logical_key: "heavy" }],
  yd_cot_review: ["cot_main", "review_roleplay", "prompts/execution/cot_main/review_roleplay.md", "roleplay", { logical_key: "review" }],
  yd_cot_review_story: ["cot_main", "review_story", "prompts/execution/cot_main/review_story.md", "story", { logical_key: "review" }],
  yd_cot_role_immersion: ["cot_main", "role_immersion_roleplay", "prompts/execution/cot_main/role_immersion_roleplay.md", "roleplay", { logical_key: "role_immersion" }],
  yd_cot_role_immersion_story: ["cot_main", "role_immersion_story", "prompts/execution/cot_main/role_immersion_story.md", "story", { logical_key: "role_immersion" }],
  // 24. output_features (4)
  yd_feat_output_draft: ["output_features", "output_draft", "prompts/memory/output_tags_guide.md", null, { protocol_managed: true, tag_section: "draft", agent_roles: ["full", "planner"] }],
  yd_feat_scene_status: ["output_features", "scene_status", "prompts/memory/output_tags_guide.md", null, { protocol_managed: true, tag_section: "scene", agent_roles: ["full", "archivist"] }],
  yd_feat_action_options: ["output_features", "action_options", "prompts/memory/output_tags_guide.md", null, { protocol_managed: true, tag_section: "options", agent_roles: ["full", "archivist"] }],
  yd_feat_format_compat: ["output_features", "format_compat", "prompts/execution/format_compat.md", null, { agent_roles: ["full", "writer"] }],
  // 25. memory (3)
  yd_mem_volumes: ["memory", "volumes", "prompts/memory/volume_recap_system.md", null, { protocol_managed: true, agent_roles: ["full", "archivist"] }],
  yd_mem_notes: ["memory", "notes", "prompts/memory/notes_guide.md", null, { protocol_managed: true, tag_section: "notes", agent_roles: ["full", "archivist"] }],
  yd_mem_summary: ["memory", "summary", "prompts/memory/summary_guide.md", null, { protocol_managed: true, tag_section: "summary", agent_roles: ["full", "archivist"] }],
};

// Keep only non-SillyTavern-specific extra help topics
const EXTRA_HELP_TOPIC_KEYS = ["feature_profiles", "budget", "sampling", "advanced", "memory_panel"];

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

function stripStCommentsAndMacros(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\{\{\/\/[\s\S]*?\}\}/g, "")
    .replace(/\{\{trim\}\}/g, "")
    .replace(/\{\{if\b[^}]*\}\}/g, "")
    .replace(/\{\{\/if\}\}/g, "")
    .replace(/\{\{getvar::[^}]+\}\}/g, "")
    .replaceAll("</ToBeContinue>", "");
}

function normalizePlaceholdersAndProse(text, upstreamId) {
  let out = text.replaceAll("{{user}}", "{{protagonist}}");
  for (const tag of [
    "core_rules",
    "core_task",
    "story_setting",
    "chat_history",
    "execution_rules",
    "narrative_rules",
    "additional_settings",
  ]) {
    out = out.replace(new RegExp(`^\\s*<${tag}>\\s*`), "");
    out = out.replace(new RegExp(`\\s*</${tag}>\\s*$`), "");
  }
  out = out.replaceAll("`<chat_history>`", "对话历史");
  out = out.replaceAll(" <chat_history> ", "对话历史");
  out = out.replaceAll("<chat_history>", "对话历史");

  if (upstreamId === "yd_task_discuss") {
    out = out.replace(
      "也不输出任何辅助格式、记忆或完结标签",
      "也不输出任何辅助格式、记忆更新或副作用工具调用"
    );
  }

  out = out
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .trim()
    .replace(/\n{3,}/g, "\n\n");
  return `${out}\n`;
}

function extractLabel(rawName) {
  return rawName
    .trim()
    .replace(/^\[[^\]]+\]\s*/, "")
    .replace(/\s*\[(?:单选|多选)\](?:&\S+)?\s*$/, "")
    .trim();
}

function extractFunctionalBody(promptObj) {
  const ident = promptObj.identifier;
  const raw = promptObj.content || "";
  const [setvars, remainder] = parseSetvars(raw);
  let body;
  if (ident.startsWith("yd_core_rules_")) {
    body = remainder;
  } else if (setvars.length > 0) {
    body = setvars
      .filter(([k, v]) => !CONTAINER_SETVARS.has(k) && v.trim())
      .map(([, v]) => v.trim())
      .join("\n\n");
  } else {
    body = remainder;
  }
  return normalizePlaceholdersAndProse(stripStCommentsAndMacros(body), ident);
}

function extractPriorityRules(execRenderRaw) {
  let text = execRenderRaw.replace(/\r\n/g, "\n");
  text = text.replace(/^\s*<execution_rules>\s*/, "");
  text = text.replace(/\s*<\/execution_rules>\s*$/, "");
  text = text.replace(/\n##\s*完结标记[\s\S]*$/, "");
  text = text.replaceAll("{{getvar::exec_priority_2}}", "{{priority_2}}");
  text = text.replace(
    "字数参考、正文外辅助格式与动笔前的梳理仅起辅助作用",
    "字数参考、正文外辅助格式/工具调用与动笔前的梳理仅起辅助作用"
  );
  text = text.replace(/\{\{getvar::[^}]+\}\}/g, "");
  text = text.replace(/(##\s*正文执行)\n+/g, "$1\n");
  text = text
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .trim()
    .replace(/\n{3,}/g, "\n\n");
  return `${text}\n`;
}

function extractGuardText(raw, tag) {
  return (
    raw
      .replace(/\r\n/g, "\n")
      .replace(new RegExp(`^\\s*<${tag}>\\s*`), "")
      .replace(new RegExp(`\\s*</${tag}>\\s*$`), "")
      .trim() + "\n"
  );
}

function findEmbeddedScript(data) {
  const walk = (obj) => {
    if (typeof obj === "string" && obj.includes("DEFAULT_VOLUME_SUMMARY_PROMPT")) return obj;
    if (Array.isArray(obj)) {
      for (const item of obj) {
        const hit = walk(item);
        if (hit) return hit;
      }
    } else if (obj && typeof obj === "object") {
      for (const val of Object.values(obj)) {
        const hit = walk(val);
        if (hit) return hit;
      }
    }
    return null;
  };
  const script = walk(data.extensions || {});
  if (!script) {
    throw new Error("Could not locate embedded TavernHelper script in upstream JSON.");
  }
  return script;
}

/**
 * Extract a static JS literal assigned via `var NAME = ...;` using balanced
 * delimiter scanning and evaluate it inside an empty `node:vm` context.
 */
function extractStaticJsVar(src, name) {
  const re = new RegExp(`(?:var|let|const)\\s+${name}\\s*=\\s*`);
  const match = re.exec(src);
  if (!match) throw new Error(`Upstream variable not found: ${name}`);
  const start = match.index + match[0].length;
  const open = src[start];
  const close = open === "{" ? "}" : open === "[" ? "]" : null;

  let expr;
  if (!close) {
    const end = src.indexOf(";", start);
    if (end === -1) throw new Error(`Missing semicolon for variable: ${name}`);
    expr = src.slice(start, end).trim();
  } else {
    let depth = 0;
    let inStr = null;
    let esc = false;
    let endIdx = -1;
    for (let j = start; j < src.length; j += 1) {
      const ch = src[j];
      if (inStr) {
        if (esc) {
          esc = false;
          continue;
        }
        if (ch === "\\") {
          esc = true;
          continue;
        }
        if (ch === inStr) inStr = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        inStr = ch;
        continue;
      }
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
      if (ch === open) {
        depth += 1;
      } else if (ch === close) {
        depth -= 1;
        if (depth === 0) {
          endIdx = j + 1;
          break;
        }
      }
    }
    if (endIdx === -1) throw new Error(`Unbalanced delimiters for variable: ${name}`);
    // Support trailing `.join("\n")` for DEFAULT_VOLUME_SUMMARY_PROMPT
    const tail = src.slice(endIdx, endIdx + 24);
    const joinMatch = /^\.join\(\s*(["'][^"']*["'])\s*\)/.exec(tail);
    expr = joinMatch ? src.slice(start, endIdx + joinMatch[0].length) : src.slice(start, endIdx);
  }

  return vm.runInNewContext(`(${expr})`, Object.create(null), { timeout: 1000 });
}

function getFactoryEnabledMap(data) {
  const orders = data.prompt_order || [];
  let chosen = orders.find((po) => po.character_id === 100001) || orders[orders.length - 1];
  const map = {};
  for (const item of chosen?.order || []) {
    if (item && typeof item.identifier === "string") {
      map[item.identifier] = Boolean(item.enabled);
    }
  }
  return map;
}

function writeFile(relPath, content) {
  const fullPath = path.join(CORE_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
}

function buildNotesGuide() {
  return [
    "## 笔记语义与更新规范",
    "",
    "以下是长期笔记系统的通用语义约束，在 `tools`（`update_notes` / `list_notes`）与 `structured_tags`（`<update_notes>`）协议下保持一致：",
    "",
    "### 参考与事实优先级",
    "- 已注入的活跃笔记条目用于把握前情与长期状态参考；若与玩家最新明确要求或前文已发生事实有出入，以后者为准。",
    "- 落笔到具体角色时，严格以该角色自身见闻为准，不因笔记中记录了幕后信息而让不知情角色越界知情。",
    "",
    "### 记录标准",
    "- 仅当剧情出现值得长期留存的关键事实、约定、线索、关系变动、状态变更或备忘信息，或原有条目状态更新/事项了结时才执行笔记更新；无重要变动时无需提交更新。",
    "- 每条笔记须写清具体人名、事件与人物知情范围，严格区分既定事实、口头说辞与个人猜测。",
    "- 支持可选关键词数组（`keywords`），用于检索与定位核心人物、地点或物件。",
    "",
    "### 操作与守卫规则",
    "- **新增（`add`）**：创建新条目，附完整文本内容（支持多行）与可选关键词。",
    "- **修改（`modify`）**：按当前活跃笔记中的整数编号 `id` 覆盖写清更新后的完整内容；未提供关键词时保留原有关键词，提供空列表或空关键词行时清空。",
    "- **删除（`delete`）**：当对应 `#id` 笔记的事项已了结或不再有效时移除该条；AI 发起的删除由运行时执行软归档（可追溯与回滚）。",
    "- **白名单与锁定守卫**：仅允许修改或删除本轮上下文已下发的有效整数编号；带有锁定保护（`locked`）的条目不可由 AI 修改或删除。",
    "",
  ].join("\n");
}

function buildSummaryGuide(rawSummaryBody) {
  let adapted = rawSummaryBody.replace(
    "在正文结束之后另起一行独立输出 `<summary>...</summary>`，按时间先后如实记录本轮实际发生的事件与直接结果。",
    "在本轮正文完成后，通过 `save_turn_summary` 工具（或在标签回退模式下通过 `<summary>...</summary>`）按时间先后如实记录本轮实际发生的事件与直接结果。"
  );
  adapted = adapted.replace(
    "可在开头另起一行附可选的「关键词：词1、词2」（用顿号分隔核心人物、地点、物件或事件，便于检索），正文另起一行续写。",
    "可附可选关键词（核心人物、地点、物件或事件，便于检索；标签模式下写在开头首行「关键词：词1、词2」，工具模式下填入 `keywords` 字段）。"
  );
  return `${adapted.trim()}\n`;
}

function buildOutputToolsGuide() {
  return [
    '## 工具调用协议（`output_protocol = "tools"`）',
    "",
    "本会话启用标准工具调用协议来管理设定检索与结构化副产物，请严格遵守以下执行顺序与约束：",
    "",
    "### 1. 执行时序",
    "- **前置只读工具（正文开始前按需调用）**：当启用按需/混合世界书或笔记查询时，可在落笔前调用 `search_lorebook`、`get_entity_profile`、`list_notes` 核实设定与前情，不臆造未检索到的细节。",
    "- **正文输出**：严格依照核心规则、叙事要求与附加设定输出纯净故事正文；不在正文中混排 `<scene>`、`<update_notes>`、`<summary>`、`<options>` 等协议标签，也无需输出任何额外完结标记。",
    '- **后置提交工具（正文结束后一次并行调用）**：正文写完后，按本轮已启用的功能开关一次性并行调用对应提交工具；宿主返回 `{"ok": true}` 后即结束本轮，不得触发二次正文续写。',
    "",
    "### 2. 推理与思考草稿",
    "- 当启用原生推理模式（`native_reasoning_mode = true` 且 `output_draft = false`）时，将上述叙事推理要点在内部思考过程（native reasoning）中完成，不要在正文外重复输出 `<draft>` 块。",
    "- 若显式启用了 `output_draft = true`，可在正文前输出纯自然语言 `<draft>...</draft>` 简明记下场景判断与推演要点，不复述设定原文，也不提前写出正文片段。",
    "",
    "### 3. 各后置工具内容约束",
    "- **`update_scene_state`**：仅在启用场景状态栏时调用。准确填写 `time`、`location`、`present_characters`（单人在场注明独处）；若本轮内发生多次时间明显推移、地点切换或在场人物增减，可按顺次调用多次。",
    "- **`update_notes`**：仅在启用笔记且本轮出现值得长期留存的新信息、状态变更或事项了结时调用（无变动不调用）；严格遵循 `notes_guide` 语义，仅操作本轮上下文已给出的有效整数编号，不改动锁定条目。",
    "- **`save_turn_summary`**：仅在启用摘要时调用。以 1~4 句直陈句按时间先后如实概括本轮已发事件与直接结果，写明时间/地点变动、具体人名与物件变化，严格区分既定结果、未遂尝试、口头说辞、个人猜测及各方知情边界。",
    "- **`present_story_options`**：仅在启用剧情选项时调用。顺着正文结尾局势给出 4~6 个不同方向（序号 `A`~`F`），仅作开放参考不替玩家拍板；角色扮演模式下写成玩家可直接作为 `{{protagonist}}` 下一轮发出的简明言行或应对，故事模式下写成便于玩家直接发出的局势走向、转场、视角切换或行动指令；严格立足正文已明写处境，不剧透暗线或未登场人物。",
    "- **`commit_volume_recap`**：仅在分卷归档任务（或后台 Archivist 达到分卷批次）中调用，必须携带待归档区间原文本的 FNV-1a 内容指纹（`source_fingerprint`）。",
    "",
  ].join("\n");
}

function buildOutputTagsGuide(draftBody, sceneBody, summaryBody, optionsBody) {
  const summaryNorm = summaryBody.trim().replace(/^##\s+摘要/, "### 摘要");
  const optionsNorm = optionsBody.trim().replace(/^##\s+剧情选项/, "### 剧情选项");
  const notesTagSection = [
    "### 笔记更新",
    "- 当本轮出现值得长期留存的新信息、原有状态发生变化或事项已了结时，可在回复正文结束后另起一行独立输出 `<update_notes>...</update_notes>` 按编号直接新增、修改或删除（无变动时不必输出）：",
    "  - `[新增]`：新增一条笔记，下方写完整内容（首行可选附 `关键词：词1、词2`，支持多行）；写清具体人名、事件与知情范围，区分既定事实与猜测。",
    "  - `[修改|#N]`：当对应 `#N` 笔记的状态或内容更新时，改写完整新内容覆盖旧状态；省略 `关键词：` 行时保留原关键词，写空 `关键词：` 行可清空。",
    "  - `[删除|#N]`：当对应 `#N` 笔记的事项已了结或不再有效时，直接删除该条，无需附带正文。",
    "- 每个指令行独立起行，编号照抄当前活跃笔记中的整数。",
    "```text",
    "<update_notes>",
    "[新增]",
    "关键词：词1、词2",
    "新的笔记内容",
    "[修改|#1]",
    "改写后的完整内容",
    "[删除|#2]",
    "</update_notes>",
    "```",
  ].join("\n");

  return [
    '## 结构化标签回退协议（`output_protocol = "structured_tags"`）',
    "当模型不支持原生工具调用或显式采用标签回退协议时，按本轮已启用的功能开关输出对应独立标签块；未启用的功能严禁输出对应标签，全轮结束时无需输出任何额外完结标记。",
    draftBody.trim(),
    sceneBody.trim(),
    summaryNorm,
    notesTagSection,
    optionsNorm,
  ].join("\n\n").trim() + "\n";
}

function buildMultiAgentRoles() {
  return [
    "# 多 Agent 协作角色契约（Planner → Writer → Archivist）",
    "",
    "在多 Agent 管线中，三个角色共享同一套 `starlight-core` 声明式提示词资产，但各司其职、严格隔离写入边界。当 `core_task` 切换为 `discuss` 或 `idle` 时，路由层应跳过三段管线，直接降级为单 Agent 轻答。",
    "",
    "## Planner（推演规划）",
    "- **核心职责**：承接本轮玩家输入，完成局势核查、时间/站位/衣着/物件因果校对、各人物限知边界审查、行动阻力/难度结算以及本幕画面拍点规划。",
    "- **可用能力**：仅限只读设定与笔记查询，严禁执行任何状态写入。",
    "- **输出格式**：仅输出结构化 `ScenePlan` JSON（供下游 Writer 消费），不撰写真实故事正文，不输出剧情选项或笔记更新。",
    "- **推荐 `ScenePlan` 字段**：",
    "  - `scene_context`：当前时间、地点、在场人物与前置状态锚点。",
    "  - `fact_check`：玩家本轮已写定成立的事实、尚待推演的尝试与前文已改写前提。",
    "  - `character_plans`：本场主要人物各自的已知信息、当下立场、顾忌与行动选择。",
    "  - `resistance_resolution`：关键行动的成败、代价与合理阻力落点。",
    "  - `beats`：按先后顺序排列的 3~6 个叙事拍点与自然收束点。",
    "  - `knowledge_boundaries`：严禁越界泄密或读心的信息差清单。",
    "",
    "## Writer（正文执笔）",
    "- **核心职责**：严格依据上游 `ScenePlan`、核心规则、AI 人设、全量叙事规范（视角/文风/节奏/篇幅/写作规范/描写/内心独白/NSFW）与已启用的附加设定，流式输出 100% 纯净故事正文。",
    "- **边界约束**：",
    "  - 严格遵守 `ScenePlan` 确立的因果结果、人物知情边界与控制权限，不擅自推翻阻力结算或越界代写 `{{protagonist}}`。",
    "  - 不重复执行重度幕后推演，不输出 `<draft>`、`<scene>`、`<update_notes>`、`<summary>`、`<options>` 等协议标签，不调用写入操作。",
    "  - 若启用了 `format_compat` 且存在当前仍有效的外部约定格式，仅按其自身约定输出该外部格式。",
    "",
    "## Archivist（记忆归档）",
    "- **核心职责**：在 Writer 完成正文输出后异步运行，依据本轮玩家输入、Writer 产出的纯净正文及当前记忆快照，维护结构化运行状态与长期记忆。",
    "- **边界约束**：",
    "  - 按已启用开关更新场景状态、长期笔记、本轮摘要与可选剧情选项；达到分卷阈值（或手动触发归卷）时，依据 `volume_recap_system.md` 生成分卷概要并携带 FNV-1a 指纹提交归档。",
    "  - 严禁续写或改写故事正文，不替角色脑补正文未写的动机。",
    "  - 严格区分已落地事实、未遂尝试、口头说辞、猜测与各方知情范围；严禁修改或删除被锁定的笔记条目。",
    "",
  ].join("\n");
}

function cleanHelpEntry(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((item) => ({
    k: String(item.k || "").trim(),
    v: String(item.v || "")
      .replaceAll("{{user}}", "{{protagonist}}")
      .replaceAll("SillyTavern ", "宿主 ")
      .replaceAll("酒馆助手", "插件运行时")
      .trim(),
  }));
}

function main() {
  const upstreamPath = path.join(REPO_ROOT, UPSTREAM_REL_PATH);
  const rawData = JSON.parse(fs.readFileSync(upstreamPath, "utf8"));
  const promptById = new Map(rawData.prompts.map((p) => [p.identifier, p]));
  const enabledMap = getFactoryEnabledMap(rawData);
  const embeddedScript = findEmbeddedScript(rawData);

  // Extract static UI metadata from upstream TavernHelper script
  const upstreamCategories = extractStaticJsVar(embeddedScript, "PRESET_CATEGORIES");
  const presetHelpMap = extractStaticJsVar(embeddedScript, "PRESET_HELP_MAP");
  const helpTopics = extractStaticJsVar(embeddedScript, "HELP_TOPICS");
  const itemTooltips = extractStaticJsVar(embeddedScript, "ITEM_TOOLTIPS");
  const paramTooltips = extractStaticJsVar(embeddedScript, "PARAM_TOOLTIPS");
  const colorSwatches = extractStaticJsVar(embeddedScript, "COLOR_SWATCHES");
  const defaultAccent = extractStaticJsVar(embeddedScript, "DEFAULT_PANEL_ACCENT");
  const panelSizePresets = extractStaticJsVar(embeddedScript, "PANEL_SIZE_PRESETS");
  const panelSizeBounds = extractStaticJsVar(embeddedScript, "PANEL_SIZE_BOUNDS");
  const reasoningEffortOptions = extractStaticJsVar(embeddedScript, "REASONING_EFFORT_OPTIONS");
  const volumeRecapPrompt = extractStaticJsVar(embeddedScript, "DEFAULT_VOLUME_SUMMARY_PROMPT");

  // 1. Verify 1:1 coverage of all 103 non-structural, non-marker upstream prompts
  const functionalUpstreamIds = rawData.prompts
    .filter((p) => !p.marker && !STRUCTURAL_IDS.has(p.identifier))
    .map((p) => p.identifier);
  const expectedIds = new Set(Object.keys(MODULE_MAP));
  const actualIds = new Set(functionalUpstreamIds);
  if (expectedIds.size !== actualIds.size || [...expectedIds].some((id) => !actualIds.has(id))) {
    const missing = [...actualIds].filter((id) => !expectedIds.has(id));
    const extra = [...expectedIds].filter((id) => !actualIds.has(id));
    throw new Error(`MODULE_MAP mismatch! missing=${missing.join(",")} extra=${extra.join(",")}`);
  }

  // 2. Write core guard & baseline files
  const execRender = promptById.get("yd_exec_rules_render");
  const storyOpen = promptById.get("story_setting_open");
  const chatOpen = promptById.get("chat_history_open");
  writeFile("prompts/core/priority_rules.md", extractPriorityRules(execRender.content));
  writeFile("prompts/core/story_setting_guard.md", extractGuardText(storyOpen.content, "story_setting"));
  writeFile("prompts/core/history_guard.md", extractGuardText(chatOpen.content, "chat_history"));

  // 3. Extract and write 97 standalone module files & assemble manifest modules list
  const groupById = new Map(GROUP_SPECS.map((g) => [g.id, g]));
  const writtenFiles = new Map();
  const manifestModules = [];

  // Preserve canonical upstream prompt order when emitting manifest modules
  const promptOrderIds =
    (rawData.prompt_order || []).find((po) => po.character_id === 100001)?.order?.map((x) => x.identifier) ||
    functionalUpstreamIds;
  const orderedIds = [
    ...promptOrderIds.filter((id) => expectedIds.has(id)),
    ...functionalUpstreamIds.filter((id) => !promptOrderIds.includes(id)),
  ];

  for (const upstreamId of orderedIds) {
    const promptObj = promptById.get(upstreamId);
    const [groupId, optionKey, relPath, requiresMode, extra] = MODULE_MAP[upstreamId];
    const groupSpec = groupById.get(groupId);
    const body = extractFunctionalBody(promptObj);

    if (!extra.protocol_managed) {
      writeFile(relPath, body);
      writtenFiles.set(relPath, body);
    }

    const entry = {
      id: `${groupId}.${optionKey}`,
      group: groupId,
      option_key: optionKey,
      label: extractLabel(promptObj.name || upstreamId),
      tooltip: String(itemTooltips[upstreamId] || "").replaceAll("{{user}}", "{{protagonist}}").trim(),
      upstream_id: upstreamId,
      path: relPath,
      requires_mode: requiresMode,
      default_enabled: Boolean(enabledMap[upstreamId]),
      agent_roles: extra.agent_roles || groupSpec.agent_roles,
    };
    if (extra.role) entry.role = extra.role;
    if (extra.logical_key) entry.logical_key = extra.logical_key;
    if (extra.protocol_managed) {
      entry.protocol_managed = true;
      if (extra.tag_section) entry.tag_section = extra.tag_section;
    }
    manifestModules.push(entry);
  }

  // 4. Write 6 memory & protocol guide files
  const draftBody = extractFunctionalBody(promptById.get("yd_feat_output_draft"));
  const sceneBody = extractFunctionalBody(promptById.get("yd_feat_scene_status"));
  const summaryBody = extractFunctionalBody(promptById.get("yd_mem_summary"));
  const optionsBody = extractFunctionalBody(promptById.get("yd_feat_action_options"));

  writeFile("prompts/memory/notes_guide.md", buildNotesGuide());
  writeFile("prompts/memory/summary_guide.md", buildSummaryGuide(summaryBody));
  writeFile("prompts/memory/volume_recap_system.md", `${String(volumeRecapPrompt).trim()}\n`);
  writeFile("prompts/memory/output_tools_guide.md", buildOutputToolsGuide());
  writeFile("prompts/memory/output_tags_guide.md", buildOutputTagsGuide(draftBody, sceneBody, summaryBody, optionsBody));
  writeFile("prompts/memory/multi_agent_roles.md", buildMultiAgentRoles());

  // 5. Enrich groups with upstream HELP_TOPICS metadata
  const groupLabelToId = new Map(GROUP_SPECS.map((g) => [g.label, g.id]));
  const manifestGroups = GROUP_SPECS.map((g) => {
    const helpKey = presetHelpMap[g.label] || (g.id === "memory" ? "memory_panel" : null);
    const help = helpKey && helpTopics[helpKey] ? cleanHelpEntry(helpTopics[helpKey]) : [];
    const out = { ...g };
    if (helpKey) out.help_key = helpKey;
    out.help = help;
    return out;
  });

  // 6. Build sanitized UI metadata (excluding SillyTavern-only regex & updater topics)
  const uiCategories = upstreamCategories.map((cat) => ({
    id: SECTION_ID_MAP[cat.key] || cat.key,
    key: cat.key,
    label: cat.title,
    groups: cat.groups.map((label) => groupLabelToId.get(label)).filter(Boolean),
    default_expanded: cat.key === "core_settings",
  }));

  const extraHelp = {};
  for (const key of EXTRA_HELP_TOPIC_KEYS) {
    if (helpTopics[key]) {
      extraHelp[key] = cleanHelpEntry(helpTopics[key]);
    }
  }

  // Extract story_control fallback text from yd_core_rules_story setvar
  const [storySetvars] = parseSetvars(promptById.get("yd_core_rules_story").content || "");
  const storyFallbackRaw = storySetvars.find(([k]) => k === "exec_control")?.[1] || "";
  const storyControlFallback = normalizePlaceholdersAndProse(stripStCommentsAndMacros(storyFallbackRaw), "yd_core_rules_story").trim();

  const manifest = {
    schema_version: 2,
    upstream_version: UPSTREAM_VERSION,
    upstream_source: UPSTREAM_REL_PATH,
    conventions: {
      allowed_template_vars: ALLOWED_TEMPLATE_VARS,
      priority_2_by_mode: {
        roleplay: "2. 玩家对 {{protagonist}} 的角色控制权与交互边界。",
        story: "2. 玩家交代的情节前提、叙事走向与全员统筹推演规则。",
      },
      protagonist_defaults: {
        roleplay: "玩家角色",
        story: "当前主角",
      },
      story_control_fallback: storyControlFallback,
      outer_xml_wrappers_stripped: true,
    },
    ui: {
      categories: uiCategories,
      color_swatches: colorSwatches,
      default_accent: defaultAccent,
      panel_size_presets: panelSizePresets,
      panel_size_bounds: panelSizeBounds,
      reasoning_effort_options: reasoningEffortOptions,
      param_tooltips: paramTooltips,
      extra_help: extraHelp,
    },
    core_files: {
      priority_rules: "prompts/core/priority_rules.md",
      story_setting_guard: "prompts/core/story_setting_guard.md",
      history_guard: "prompts/core/history_guard.md",
    },
    memory_files: {
      notes_guide: "prompts/memory/notes_guide.md",
      summary_guide: "prompts/memory/summary_guide.md",
      volume_recap_system: "prompts/memory/volume_recap_system.md",
      output_tools_guide: "prompts/memory/output_tools_guide.md",
      output_tags_guide: "prompts/memory/output_tags_guide.md",
      multi_agent_roles: "prompts/memory/multi_agent_roles.md",
    },
    groups: manifestGroups,
    modules: manifestModules,
  };

  writeFile("manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(
    `[extract-upstream] Extracted ${manifestGroups.length} groups, ${manifestModules.length} modules (${writtenFiles.size} module files + 3 core guards + 6 memory guides = ${writtenFiles.size + 9} Markdown files) + manifest.json`
  );
  console.log(
    `[extract-upstream] Tooltips covered: ${manifestModules.filter((m) => m.tooltip).length}/${manifestModules.length}, Groups with help: ${manifestGroups.filter((g) => g.help.length > 0).length}/${manifestGroups.length}`
  );
}

main();
