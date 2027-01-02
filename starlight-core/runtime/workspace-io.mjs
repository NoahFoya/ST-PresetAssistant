/**
 * Node.js file-as-memory workspace asset loader, path helpers, and readable Markdown renderers.
 *
 * Node.js standard library only. Zero third-party dependencies.
 * Automatically resolves its sibling `starlight-core/` root via `import.meta.url`.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  applyFeatureProfile,
  composePrompt,
  createDefaultSessionConfig,
  resolveSessionConfig,
} from "./composer.mjs";
import { createEmptyMemoryStore, ensureMemoryStore } from "./memory/store.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_CORE_DIR = path.resolve(__dirname, "..");

export function readJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function writeText(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function readTextIfExists(filePath) {
  if (!fs.existsSync(filePath)) return "";
  return fs.readFileSync(filePath, "utf8").trim();
}

/**
 * Load manifest, all referenced Markdown prompt texts, and default profiles from `coreDir`.
 */
export function loadCoreAssets(coreDir = DEFAULT_CORE_DIR) {
  const manifestPath = path.join(coreDir, "manifest.json");
  const manifest = readJson(manifestPath);
  if (!manifest) {
    throw new Error(`Starlight manifest not found at ${manifestPath}`);
  }

  const promptTexts = {};
  const loadRel = (relPath) => {
    if (!relPath || relPath in promptTexts) return;
    const full = path.join(coreDir, relPath);
    if (fs.existsSync(full)) {
      promptTexts[relPath] = fs.readFileSync(full, "utf8");
    }
  };

  for (const rel of Object.values(manifest.core_files || {})) loadRel(rel);
  for (const rel of Object.values(manifest.memory_files || {})) loadRel(rel);
  for (const mod of manifest.modules || []) loadRel(mod.path);

  const featureProfiles = readJson(path.join(coreDir, "profiles/feature-profiles.json"), { profiles: [] });
  const paramProfiles = readJson(path.join(coreDir, "profiles/param-profiles.json"), { profiles: [] });

  return { coreDir, manifest, promptTexts, featureProfiles, paramProfiles };
}

/**
 * Render human-readable `memory/notes.md` kept in sync with `memory/store.json`.
 */
export function renderReadableNotesMarkdown(store) {
  const s = ensureMemoryStore(store);
  const active = s.notes.items.filter((it) => !it.archived);
  const archived = s.notes.items.filter((it) => it.archived);

  const lines = ["# 活跃剧情笔记", ""];
  if (active.length === 0) {
    lines.push("（暂无活跃笔记）", "");
  } else {
    for (const item of active) {
      const lockBadge = item.locked ? " [锁定]" : "";
      lines.push(`## #${item.id}${lockBadge}`);
      if (item.keywords?.length) {
        lines.push(`关键词：${item.keywords.join("、")}`);
      }
      lines.push(item.text, "");
    }
  }

  if (archived.length > 0) {
    lines.push("---", "", "# 已归档笔记", "");
    for (const item of archived) {
      const by = item.archived_by === "ai" ? "AI 已删" : "手动归档";
      lines.push(`## #${item.id} [${by}]`);
      if (item.keywords?.length) {
        lines.push(`关键词：${item.keywords.join("、")}`);
      }
      lines.push(item.text, "");
    }
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

/**
 * Render human-readable `memory/summaries.md` kept in sync with `memory/store.json`.
 */
export function renderReadableSummariesMarkdown(store) {
  const s = ensureMemoryStore(store);
  const lines = ["# 轮次摘要与分卷总结", ""];

  if (s.volumes.length > 0) {
    lines.push("## 已归卷总结", "");
    for (const vol of s.volumes) {
      lines.push(`### ${vol.title}（第 ${vol.from_turn_id}-${vol.to_turn_id} 轮）`);
      if (vol.keywords?.length) lines.push(`关键词：${vol.keywords.join("、")}`);
      lines.push(vol.body, "");
    }
  }

  lines.push("## 各轮次摘要", "");
  const withSummary = s.turns.filter((t) => t.summary?.text);
  if (withSummary.length === 0) {
    lines.push("（暂无轮次摘要）", "");
  } else {
    for (const t of withSummary) {
      const volTag = t.volume_id ? ` [已归卷:${t.volume_id}]` : "";
      const kw = t.summary.keywords?.length ? ` [${t.summary.keywords.join("、")}]` : "";
      lines.push(`- **第 ${t.turn_id} 轮**${volTag}${kw}：${t.summary.text}`);
    }
    lines.push("");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

export function getWorkspacePaths(workspaceDir) {
  const root = path.resolve(workspaceDir);
  return {
    root,
    config: path.join(root, "config.json"),
    worldDir: path.join(root, "world"),
    setting: path.join(root, "world", "setting.md"),
    characters: path.join(root, "world", "characters.md"),
    protagonist: path.join(root, "world", "protagonist.md"),
    lorebook: path.join(root, "world", "lorebook.md"),
    chaptersDir: path.join(root, "chapters"),
    memoryDir: path.join(root, "memory"),
    store: path.join(root, "memory", "store.json"),
    notesMd: path.join(root, "memory", "notes.md"),
    summariesMd: path.join(root, "memory", "summaries.md"),
    recapsDir: path.join(root, "memory", "recaps"),
  };
}

export function syncReadableMemory(paths, store) {
  writeJson(paths.store, store);
  writeText(paths.notesMd, renderReadableNotesMarkdown(store));
  writeText(paths.summariesMd, renderReadableSummariesMarkdown(store));
}

export function initWorkspace(workspaceDir, options = {}) {
  const { mode = "story", profile = "default", force = false, coreDir = DEFAULT_CORE_DIR } = options;
  const assets = loadCoreAssets(coreDir);
  const paths = getWorkspacePaths(workspaceDir);

  if (fs.existsSync(paths.config) && !force) {
    return { workspace: paths.root, already_initialized: true };
  }

  let config = createDefaultSessionConfig(assets.manifest);
  config.mode = mode === "roleplay" ? "roleplay" : "story";
  const fp = assets.featureProfiles.profiles.find((p) => p.id === profile);
  if (fp) config = applyFeatureProfile(config, fp, assets.manifest);
  config = resolveSessionConfig(config, { manifest: assets.manifest });

  const store = createEmptyMemoryStore();

  writeJson(paths.config, config);
  writeText(paths.setting, "# 世界与故事设定\n\n（在此填写时代背景、核心冲突与世界规则）\n");
  writeText(paths.characters, "# 角色设定\n\n（在此填写主要人物的性格、背景、关系与知情范围）\n");
  writeText(paths.protagonist, "# 主角设定\n\n（在此填写主角名称与简介；首行可写 `名称：xxx`）\n");
  writeText(paths.lorebook, "# 补充世界书\n\n（在此记录势力、地点、器物与阶段性背景资料）\n");
  fs.mkdirSync(paths.chaptersDir, { recursive: true });
  fs.mkdirSync(paths.recapsDir, { recursive: true });
  syncReadableMemory(paths, store);

  return { workspace: paths.root, mode: config.mode, profile: config.feature_profile, initialized: true };
}

export function loadWorkspaceStoryContext(workspaceDir) {
  const paths = getWorkspacePaths(workspaceDir);
  const protagonistRaw = readTextIfExists(paths.protagonist);
  const nameMatch = /^名称\s*[：:]\s*(.+)$/m.exec(protagonistRaw);
  const protagonist = nameMatch
    ? { name: nameMatch[1].trim(), description: protagonistRaw }
    : protagonistRaw;

  return {
    setting: readTextIfExists(paths.setting),
    characters: readTextIfExists(paths.characters),
    protagonist,
    lorebook: readTextIfExists(paths.lorebook),
  };
}

export function composeWorkspacePrompt(workspaceDir, options = {}) {
  const {
    userInput = "",
    role = null,
    layout = null,
    protocol = null,
    coreDir = DEFAULT_CORE_DIR,
  } = options;
  const assets = loadCoreAssets(coreDir);
  const paths = getWorkspacePaths(workspaceDir);
  const savedConfig = readJson(paths.config);
  if (!savedConfig) {
    throw new Error(`Workspace not initialized at ${paths.root}. Run init first.`);
  }
  const store = ensureMemoryStore(readJson(paths.store, createEmptyMemoryStore()));
  const storyContext = loadWorkspaceStoryContext(workspaceDir);

  const effectiveConfig = {
    ...savedConfig,
    agent_role: role || savedConfig.agent_role,
    layout: layout || savedConfig.layout,
    output_protocol: protocol || savedConfig.output_protocol,
  };

  const payload = composePrompt({
    manifest: assets.manifest,
    promptTexts: assets.promptTexts,
    featureProfiles: assets.featureProfiles,
    paramProfiles: assets.paramProfiles,
    config: effectiveConfig,
    storyContext,
    memoryStore: store,
    userInput,
  });

  if (effectiveConfig.task === "continue" && effectiveConfig.memory?.notes) {
    store.notes.sent_note_ids = [...payload.metadata.sent_note_ids];
    writeJson(paths.store, store);
  }
  return payload;
}
