/**
 * Browser & Node.js compatible Prompt Composer for Starlight v2.0.1.
 *
 * ZERO `node:*` imports. ZERO third-party dependencies.
 *
 * Pure in-memory composition driven by `manifest.json`, loaded `promptTexts` map,
 * `featureProfiles`, `paramProfiles`, `SessionConfig`, `StoryContext`, and `MemoryStore`.
 */

import {
  applyFeatureProfile,
  createDefaultSessionConfig,
  DEFAULT_MODEL_PARAMS,
  PROTECTED_FEATURE_GROUPS,
  resolveModelParams,
  resolveSessionConfig,
} from "./config-resolver.mjs";
import { renderActiveNotes } from "./memory/notes.mjs";
import { ensureMemoryStore } from "./memory/store.mjs";
import { selectMemoryWindow } from "./memory/window-volume.mjs";

export {
  PROTECTED_FEATURE_GROUPS,
  DEFAULT_MODEL_PARAMS,
  createDefaultSessionConfig,
  applyFeatureProfile,
  resolveSessionConfig,
  resolveModelParams,
};

function buildGroupIndex(manifest) {
  const byId = new Map();
  for (const g of manifest?.groups || []) {
    byId.set(g.id, g);
  }
  return byId;
}

function buildModuleIndex(manifest) {
  const byGroup = new Map();
  const byId = new Map();
  for (const m of manifest?.modules || []) {
    byId.set(m.id, m);
    if (!byGroup.has(m.group)) byGroup.set(m.group, []);
    byGroup.get(m.group).push(m);
  }
  return { byId, byGroup };
}

function renderTemplate(text, { protagonistName, priority2 }) {
  return String(text || "")
    .replaceAll("{{priority_2}}", priority2)
    .replaceAll("{{protagonist}}", protagonistName);
}

function formatStoryContext(storyContext, lorebookMode) {
  if (!storyContext || typeof storyContext !== "object") return "";
  const sections = [];
  const pushSec = (title, body) => {
    const s = String(body || "").trim();
    if (s) sections.push(`### ${title}\n${s}`);
  };

  if (typeof storyContext.setting === "string") pushSec("世界与故事设定", storyContext.setting);
  if (lorebookMode === "static") {
    pushSec("世界书（前）", storyContext.world_info_before);
  }
  if (storyContext.protagonist) {
    if (typeof storyContext.protagonist === "string") {
      pushSec("主角设定", storyContext.protagonist);
    } else {
      const pName = storyContext.protagonist.name ? `名称：${storyContext.protagonist.name}\n` : "";
      const pDesc = storyContext.protagonist.description || "";
      pushSec("主角设定", `${pName}${pDesc}`.trim());
    }
  }
  if (typeof storyContext.characters === "string") {
    pushSec("角色设定", storyContext.characters);
  } else if (Array.isArray(storyContext.characters)) {
    const charText = storyContext.characters
      .map((c) => (typeof c === "string" ? c : `**${c.name || "角色"}**：${c.description || ""}`))
      .filter(Boolean)
      .join("\n\n");
    pushSec("角色设定", charText);
  }
  pushSec("场景设定", storyContext.scenario);
  if (lorebookMode === "static") {
    pushSec("世界书（后）", storyContext.world_info_after || storyContext.lorebook);
  } else if (lorebookMode === "hybrid" && storyContext.core_lorebook) {
    pushSec("核心常驻世界书", storyContext.core_lorebook);
  }
  if (storyContext.examples) {
    pushSec("对话示例", storyContext.examples);
  }
  return sections.join("\n\n");
}

function extractTagSection(tagsGuideText, sectionKey) {
  const headingMap = {
    draft: "思考草稿",
    scene: "场景状态栏",
    summary: "摘要",
    notes: "笔记更新",
    options: "剧情选项",
  };
  const title = headingMap[sectionKey];
  if (!title || !tagsGuideText) return "";
  const re = new RegExp(`(### ${title}[\\s\\S]*?)(?=\\n### |$)`);
  const m = re.exec(tagsGuideText);
  return m ? m[1].trim() : "";
}

function roleAllows(agentRoles, targetRole) {
  if (!Array.isArray(agentRoles) || agentRoles.length === 0) return true;
  return agentRoles.includes(targetRole);
}

/**
 * Main pure-memory Prompt Composer.
 *
 * Returns a standard `ComposerOutput` payload (schema_version: 1).
 */
export function composePrompt(input) {
  const {
    manifest,
    promptTexts = {},
    featureProfiles = null,
    paramProfiles = null,
    config: rawConfig = null,
    storyContext = null,
    memoryStore = null,
    userInput = "",
    scenePlan = null,
  } = input || {};

  if (!manifest || !Array.isArray(manifest.modules)) {
    throw new Error("composePrompt requires a valid manifest object.");
  }

  const getText = (relPath) => {
    if (!relPath) return "";
    if (promptTexts instanceof Map) return String(promptTexts.get(relPath) || "");
    return String(promptTexts[relPath] || "");
  };

  const config = resolveSessionConfig(rawConfig, { manifest, featureProfiles });
  const modelParams = resolveModelParams(config, { paramProfiles });
  const groupIndex = buildGroupIndex(manifest);
  const moduleIndex = buildModuleIndex(manifest);

  const mode = config.mode;
  const task = config.task;
  // When task is discuss or idle, multi-agent roles collapse to single-agent `full`
  const role = task === "continue" ? config.agent_role : "full";
  const layout = config.layout;
  const protocol = config.output_protocol;
  const isContinue = task === "continue";

  const protagonistName =
    (typeof storyContext?.protagonist === "object" && storyContext?.protagonist?.name) ||
    manifest.conventions?.protagonist_defaults?.[mode] ||
    (mode === "roleplay" ? "玩家角色" : "当前主角");

  const priority2 =
    manifest.conventions?.priority_2_by_mode?.[mode] ||
    (mode === "roleplay"
      ? `2. 玩家对 ${protagonistName} 的角色控制权与交互边界。`
      : "2. 玩家交代的情节前提、叙事走向与全员统筹推演规则。");

  const render = (text) => renderTemplate(text, { protagonistName, priority2 }).trim();

  const activeModuleIds = [];
  const track = (mod) => {
    if (mod && !activeModuleIds.includes(mod.id)) activeModuleIds.push(mod.id);
  };

  const pickSingleModule = (groupId, optionKey) => {
    if (!optionKey) return null;
    const candidates = moduleIndex.byGroup.get(groupId) || [];
    if (groupId === "cot_main") {
      const targetKey = `${optionKey}_${mode}`;
      return (
        candidates.find((m) => m.option_key === targetKey) ||
        candidates.find((m) => m.logical_key === optionKey && m.requires_mode === mode) ||
        null
      );
    }
    return candidates.find((m) => m.option_key === optionKey) || null;
  };

  const collectGroupTexts = (groupIds) => {
    const out = [];
    for (const gid of groupIds) {
      const g = groupIndex.get(gid);
      if (!g) continue;
      if (g.requires_mode && g.requires_mode !== mode) continue;
      if (!roleAllows(g.agent_roles, role)) continue;

      if (g.selection === "single") {
        const key = config.selections[gid];
        const mod = pickSingleModule(gid, key);
        if (!mod || !roleAllows(mod.agent_roles, role)) continue;
        if (mod.protocol_managed) continue;
        const body = render(getText(mod.path));
        if (body) {
          out.push(body);
          track(mod);
        }
      } else {
        const keys = Array.isArray(config.selections[gid]) ? config.selections[gid] : [];
        const candidates = moduleIndex.byGroup.get(gid) || [];
        for (const k of keys) {
          const mod = candidates.find((m) => m.option_key === k);
          if (!mod || !roleAllows(mod.agent_roles, role)) continue;
          if (mod.protocol_managed) continue;
          const body = render(getText(mod.path));
          if (body) {
            out.push(body);
            track(mod);
          }
        }
      }
    }
    return out;
  };

  // --- 1. Persona & Core Rules ---
  const coreParts = [];
  if (role === "full" || role === "writer") {
    const personaTexts = collectGroupTexts(["persona"]);
    if (personaTexts.length > 0) coreParts.push(personaTexts.join("\n\n"));
  }
  const coreRuleMod = pickSingleModule("core_rules", mode);
  if (coreRuleMod && roleAllows(coreRuleMod.agent_roles, role)) {
    const body = render(getText(coreRuleMod.path));
    if (body) {
      coreParts.push(`## 核心规则\n${body}`);
      track(coreRuleMod);
    }
  }
  if (role === "archivist") {
    coreParts.push(
      "## 核心职责（Archivist）\n你负责在故事正文生成后维护结构化记忆（场景状态、笔记、本轮摘要与可选剧情选项）。严禁续写或改写正文，严禁脑补未写明的动机，严格区分既定事实、未遂尝试、口头说辞、猜测与各方知情范围。"
    );
  }

  // --- 2. Narrative Rules (suspended in discuss/idle & archivist) ---
  let narrativeBlock = "";
  if (isContinue && (role === "full" || role === "planner" || role === "writer")) {
    const narGroups = [
      "pov",
      "style",
      "pace",
      "length",
      "writing_spec",
      "focus",
      "desc_enhance",
      "monologue",
      "nsfw_bias",
      "nsfw_enhance",
    ];
    const parts = collectGroupTexts(narGroups);
    if (parts.length > 0) {
      narrativeBlock = `## 叙事要求\n\n${parts.join("\n\n")}`;
    }
  }

  // --- 3. Additional Settings (suspended in discuss/idle & archivist) ---
  let additionalBlock = "";
  if (isContinue && (role === "full" || role === "planner" || role === "writer")) {
    const parts = collectGroupTexts(["plot_tendency", "personality_tendency", "nsfw_setting"]);
    if (parts.length > 0) {
      additionalBlock = `## 附加设定\n\n${parts.join("\n\n")}`;
    }
  }

  // --- 4. Execution Rules & Output Protocol ---
  const execParts = [];
  if (isContinue) {
    if (role === "full" || role === "planner" || role === "writer") {
      const priorityText = render(getText(manifest.core_files?.priority_rules));
      if (priorityText) execParts.push(priorityText);
    }

    if (role === "full" || role === "planner" || role === "writer") {
      const inputTexts = collectGroupTexts(["input_handling"]);
      if (inputTexts.length > 0) execParts.push(inputTexts.join("\n\n"));

      const controlGroup = mode === "roleplay" ? "player_control" : "story_control";
      const controlTexts = collectGroupTexts([controlGroup]);
      if (controlTexts.length > 0) {
        execParts.push(controlTexts.join("\n\n"));
      } else if (mode === "story" && manifest.conventions?.story_control_fallback) {
        execParts.push(render(manifest.conventions.story_control_fallback));
      }
    }

    if (role === "full" || role === "planner") {
      const diffGroup = mode === "roleplay" ? "difficulty" : "story_resistance";
      const diffTexts = collectGroupTexts([diffGroup]);
      if (diffTexts.length > 0) execParts.push(diffTexts.join("\n\n"));

      const cotParts = collectGroupTexts(["cot_pre", "cot_main"]);
      if (cotParts.length > 0) {
        execParts.push(`## 叙事推理\n\n${cotParts.join("\n\n")}`);
        if (config.output_features.native_reasoning_mode && !config.output_features.output_draft) {
          execParts.push(
            "请将上述叙事推理要点在内部思考过程（native reasoning）中完成，不要在正文外重复输出 `<draft>` 块。"
          );
        }
      }
    }

    // Format compat (only when enabled)
    if (config.output_features.format_compat && (role === "full" || role === "writer")) {
      const compatMod = pickSingleModule("output_features", "format_compat");
      if (compatMod) {
        const body = render(getText(compatMod.path));
        if (body) {
          execParts.push(body);
          track(compatMod);
        }
      }
    }

    // Protocol-specific instructions
    const multiAgentText = role !== "full" ? render(getText(manifest.memory_files?.multi_agent_roles)) : "";
    if (multiAgentText) execParts.push(multiAgentText);

    if (role === "full" || role === "archivist") {
      if (protocol === "tools") {
        const toolsGuide = render(getText(manifest.memory_files?.output_tools_guide));
        if (toolsGuide) execParts.push(toolsGuide);
        if (config.memory.notes) {
          const notesGuide = render(getText(manifest.memory_files?.notes_guide));
          if (notesGuide) execParts.push(notesGuide);
        }
        if (config.memory.summary) {
          const sumGuide = render(getText(manifest.memory_files?.summary_guide));
          if (sumGuide) execParts.push(sumGuide);
        }
      } else if (protocol === "structured_tags") {
        const tagsGuide = render(getText(manifest.memory_files?.output_tags_guide));
        const sections = [
          "## 结构化标签输出规范（`structured_tags`）",
          "按以下已启用的独立标签块输出，未启用的标签禁止输出，结尾无需额外完结标记：",
        ];
        if (config.output_features.output_draft && !config.output_features.native_reasoning_mode && role === "full") {
          sections.push(extractTagSection(tagsGuide, "draft"));
        }
        if (config.output_features.scene_status) sections.push(extractTagSection(tagsGuide, "scene"));
        if (config.memory.summary) sections.push(extractTagSection(tagsGuide, "summary"));
        if (config.memory.notes) sections.push(extractTagSection(tagsGuide, "notes"));
        if (config.output_features.action_options) sections.push(extractTagSection(tagsGuide, "options"));
        execParts.push(sections.filter(Boolean).join("\n\n"));
      } else if (protocol === "plain_narrative" && role === "full") {
        execParts.push(
          "## 纯净正文输出\n仅输出 100% 纯净故事正文，不要输出 `<draft>`、`<scene>`、`<update_notes>`、`<summary>`、`<options>` 等任何辅助标签。"
        );
      }
    }

    // Track enabled protocol-managed modules in metadata
    for (const feat of ["output_draft", "scene_status", "action_options"]) {
      const enabled =
        feat === "output_draft"
          ? Boolean(config.output_features.output_draft && !config.output_features.native_reasoning_mode)
          : Boolean(config.output_features[feat]);
      if (enabled) {
        const mod = pickSingleModule("output_features", feat);
        if (mod && roleAllows(mod.agent_roles, role)) track(mod);
      }
    }
    for (const memKey of ["volumes", "notes", "summary"]) {
      if (config.memory[memKey]) {
        const mod = pickSingleModule("memory", memKey);
        if (mod && roleAllows(mod.agent_roles, role)) track(mod);
      }
    }
  }
  const executionBlock = execParts.length > 0 ? execParts.join("\n\n") : "";

  // --- 5. L3 Story Setting ---
  const settingGuard = render(getText(manifest.core_files?.story_setting_guard));
  const settingBody = formatStoryContext(storyContext, config.lorebook_mode);
  const storySettingBlock = settingBody
    ? `## 故事设定\n${settingGuard ? `${settingGuard}\n\n` : ""}${settingBody}`
    : settingGuard
      ? `## 故事设定\n${settingGuard}`
      : "";

  // --- 6. L1 / L2 Memory Window ---
  const store = ensureMemoryStore(memoryStore);
  const memWindow = selectMemoryWindow(store, config);
  const historyGuard = render(getText(manifest.core_files?.history_guard));

  let sentNoteIds = [];
  const memoryParts = [];

  if (memWindow.volumes.length > 0 && config.memory.volumes) {
    const volText = memWindow.volumes
      .map((v) => {
        const kw = v.keywords?.length ? `\n关键词：${v.keywords.join("、")}` : "";
        return `### ${v.title}（第 ${v.from_turn_id}-${v.to_turn_id} 轮）${kw}\n${v.body}`;
      })
      .join("\n\n");
    memoryParts.push(`## 历史分卷总结\n\n${volText}`);
  }

  if (memWindow.summary_turns.length > 0 && isContinue) {
    const sumText = memWindow.summary_turns
      .map((t) => {
        const kw = t.summary?.keywords?.length ? ` [${t.summary.keywords.join("、")}]` : "";
        return `- 第 ${t.turn_id} 轮${kw}：${t.summary.text}`;
      })
      .join("\n");
    memoryParts.push(`## 中程轮次摘要\n\n${sumText}`);
  }

  if (isContinue && config.memory.notes && (role === "full" || role === "planner" || role === "writer" || role === "archivist")) {
    const renderedNotes = renderActiveNotes(store, { updateSentIds: false });
    sentNoteIds = renderedNotes.sent_note_ids;
    if (renderedNotes.text) {
      memoryParts.push(`## 活跃剧情笔记\n\n${renderedNotes.text}`);
    }
  }

  if (isContinue && memWindow.recent_scenes.length > 0) {
    const sceneLines = memWindow.recent_scenes.map((sc) => {
      const chars = (sc.present_characters || []).join("、") || "独处";
      return `- 第 ${sc.turn_id} 轮：${sc.time}｜${sc.location}｜${chars}`;
    });
    memoryParts.push(`## 近期场景轨迹\n\n${sceneLines.join("\n")}`);
  }

  if (scenePlan && role === "writer") {
    const planText = typeof scenePlan === "string" ? scenePlan : JSON.stringify(scenePlan, null, 2);
    memoryParts.push(`## 本轮推演规划（ScenePlan）\n\n\`\`\`json\n${planText}\n\`\`\``);
  }

  if (historyGuard && (memWindow.raw_turns.length > 0 || memWindow.summary_turns.length > 0)) {
    memoryParts.push(historyGuard);
  }

  const memoryBlock = memoryParts.join("\n\n");

  // --- 7. Raw Dialogue Messages ---
  const historyMessages = [];
  for (const turn of memWindow.raw_turns) {
    if (turn.user_input) historyMessages.push({ role: "user", content: turn.user_input });
    if (turn.narrative) historyMessages.push({ role: "assistant", content: turn.narrative });
  }

  // --- 8. Task Directive ---
  let taskText = "";
  const taskMod = pickSingleModule("core_task", task);
  if (task === "continue" && role === "planner") {
    taskText = "请仅输出本轮推演规划 `ScenePlan` JSON（含局势核查、人物知情边界、阻力结算与 3~6 个画面拍点），不要写故事正文。";
  } else if (task === "continue" && role === "archivist") {
    taskText = "请依据本轮玩家输入与纯净正文，输出/提交结构化场景状态、笔记更新、本轮摘要与可选剧情选项，严禁续写正文。";
  } else if (taskMod) {
    taskText = render(getText(taskMod.path));
    track(taskMod);
  }

  const latestUserParts = [];
  if (String(userInput || "").trim()) latestUserParts.push(String(userInput).trim());
  if (taskText) latestUserParts.push(`## 当前任务\n${taskText}`);
  const finalUserContent = latestUserParts.join("\n\n") || "请按当前任务与设定执行。";

  // --- 9. Assemble Layout ---
  const messages = [];
  if (layout === "cache_first") {
    const staticPrefix = [...coreParts, narrativeBlock, additionalBlock, executionBlock, storySettingBlock]
      .filter(Boolean)
      .join("\n\n");
    if (staticPrefix) {
      messages.push({ role: "system", content: staticPrefix, cache_control: "ephemeral" });
    }
    if (memoryBlock) {
      messages.push({ role: "system", content: memoryBlock });
    }
    messages.push(...historyMessages);
    messages.push({ role: "user", content: finalUserContent });
  } else {
    // recency_anchored
    const head = [...coreParts, storySettingBlock].filter(Boolean).join("\n\n");
    if (head) messages.push({ role: "system", content: head });
    if (memoryBlock) messages.push({ role: "system", content: memoryBlock });
    messages.push(...historyMessages);
    const tailRules = [narrativeBlock, additionalBlock, executionBlock].filter(Boolean).join("\n\n");
    if (tailRules) messages.push({ role: "system", content: tailRules });
    messages.push({ role: "user", content: finalUserContent });
  }

  return {
    schema_version: 1,
    messages,
    model_params: modelParams,
    metadata: {
      mode,
      task,
      agent_role: role,
      layout,
      output_protocol: protocol,
      active_module_ids: activeModuleIds,
      sent_note_ids: sentNoteIds,
      memory_window: {
        volume_count: memWindow.volume_count,
        summary_turn_ids: memWindow.summary_turn_ids,
        raw_turn_ids: memWindow.raw_turn_ids,
        scene_turn_ids: memWindow.scene_turn_ids,
      },
    },
  };
}
