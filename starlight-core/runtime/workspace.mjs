#!/usr/bin/env node
/**
 * File-as-memory Story Workspace manager & CLI for `skills/starlight-story`.
 *
 * Node.js standard library only. Zero third-party dependencies.
 * Automatically resolves its sibling `starlight-core/` root via `import.meta.url`,
 * so it works identically both inside the repository and inside a bundled standalone skill.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  applyFeatureProfile,
  createDefaultSessionConfig,
  resolveModelParams,
  resolveSessionConfig,
} from "./config-resolver.mjs";
import { applyNoteOperations, listNotes, rollbackNotes } from "./memory/notes.mjs";
import { createEmptyMemoryStore, ensureMemoryStore } from "./memory/store.mjs";
import { parseStructuredTags } from "./memory/tag-parser.mjs";
import {
  buildVolumeFingerprint,
  commitVolumeRecap,
  shouldTriggerAutoVolume,
} from "./memory/window-volume.mjs";
import {
  composeWorkspacePrompt,
  DEFAULT_CORE_DIR,
  getWorkspacePaths,
  initWorkspace,
  loadCoreAssets,
  loadWorkspaceStoryContext,
  readJson,
  renderReadableNotesMarkdown,
  renderReadableSummariesMarkdown,
  syncReadableMemory,
  writeJson,
  writeText,
} from "./workspace-io.mjs";

const __filename = fileURLToPath(import.meta.url);

export {
  DEFAULT_CORE_DIR,
  loadCoreAssets,
  renderReadableNotesMarkdown,
  renderReadableSummariesMarkdown,
  initWorkspace,
  loadWorkspaceStoryContext,
  composeWorkspacePrompt,
};

function formatPayloadAsMarkdown(payload) {
  const parts = [
    `<!-- starlight mode=${payload.metadata.mode} task=${payload.metadata.task} role=${payload.metadata.agent_role} layout=${payload.metadata.layout} -->`,
  ];
  for (const msg of payload.messages) {
    parts.push(`=== [${msg.role.toUpperCase()}] ===\n${msg.content}`);
  }
  return `${parts.join("\n\n")}\n`;
}

function parseCliArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq >= 0) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          flags[key] = next;
          i += 1;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function parseScalarOrArray(raw) {
  if (raw === "null") return null;
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (/^-?\d+$/.test(raw)) return Number(raw);
  if (raw.startsWith("[")) return JSON.parse(raw);
  return raw;
}

export function runCli(argv = process.argv.slice(2)) {
  const { positional, flags } = parseCliArgs(argv);
  const cmd = positional[0] || "help";
  const workspaceDir = String(flags.workspace || process.cwd());
  const coreDir = String(flags.core || DEFAULT_CORE_DIR);

  const printJson = (obj) => process.stdout.write(`${JSON.stringify(obj, null, 2)}\n`);

  if (cmd === "help" || flags.help) {
    process.stdout.write(
      [
        "Starlight Story Workspace CLI",
        "Commands:",
        "  init [--workspace <dir>] [--mode story|roleplay] [--profile default] [--force]",
        "  status [--workspace <dir>]",
        "  set [--workspace <dir>] [--mode ...] [--task ...] [--profile ...] [--param-profile ...] [--layout ...] [--protocol ...] [--set key=val]",
        "  compose [--workspace <dir>] [--input '...'] [--role ...] [--layout ...] [--protocol ...] [--format markdown|json]",
        "  record-turn [--workspace <dir>] [--user '...'] [--file <reply.md> | --reply '...'] [--turn-id N]",
        "  notes list|add|modify|delete|lock|unlock|rollback [--workspace <dir>] [...]",
        "  recap check|prepare|commit [--workspace <dir>] [...]",
        "  reset [--workspace <dir>] [--keep-memory]",
      ].join("\n") + "\n"
    );
    return 0;
  }

  if (cmd === "init") {
    printJson(
      initWorkspace(workspaceDir, {
        mode: flags.mode || "story",
        profile: flags.profile || "default",
        force: Boolean(flags.force),
        coreDir,
      })
    );
    return 0;
  }

  const paths = getWorkspacePaths(workspaceDir);
  const assets = loadCoreAssets(coreDir);

  if (cmd === "status") {
    const cfg = readJson(paths.config);
    if (!cfg) throw new Error(`Workspace not initialized at ${paths.root}`);
    const store = ensureMemoryStore(readJson(paths.store, createEmptyMemoryStore()));
    const modelParams = resolveModelParams(cfg, { paramProfiles: assets.paramProfiles });
    printJson({
      workspace: paths.root,
      mode: cfg.mode,
      task: cfg.task,
      feature_profile: cfg.feature_profile,
      param_profile: cfg.param_profile,
      layout: cfg.layout,
      output_protocol: cfg.output_protocol,
      selections: cfg.selections,
      memory_stats: {
        active_notes: store.notes.items.filter((n) => !n.archived).length,
        archived_notes: store.notes.items.filter((n) => n.archived).length,
        turns: store.turns.length,
        unarchived_turns: store.turns.filter((t) => !t.volume_id).length,
        volumes: store.volumes.length,
        scenes: store.scenes.length,
        auto_volume_ready: shouldTriggerAutoVolume(store, cfg),
      },
      model_params_summary: {
        reasoning_effort: modelParams.reasoning_effort,
        temperature: modelParams.temperature,
        top_p: modelParams.top_p,
      },
    });
    return 0;
  }

  if (cmd === "set") {
    let cfg = readJson(paths.config);
    if (!cfg) throw new Error(`Workspace not initialized at ${paths.root}`);
    if (flags.mode) cfg.mode = String(flags.mode);
    if (flags.task) cfg.task = String(flags.task);
    if (flags.layout) cfg.layout = String(flags.layout);
    if (flags.protocol) cfg.output_protocol = String(flags.protocol);
    if (flags["param-profile"]) cfg.param_profile = String(flags["param-profile"]);
    if (flags.profile) {
      const fp = assets.featureProfiles.profiles.find((p) => p.id === String(flags.profile));
      if (!fp) throw new Error(`Unknown feature profile: ${flags.profile}`);
      cfg = applyFeatureProfile(cfg, fp, assets.manifest);
    }
    if (typeof flags.set === "string") {
      const eq = flags.set.indexOf("=");
      if (eq === -1) throw new Error(`Invalid --set format (expected key=value): ${flags.set}`);
      const k = flags.set.slice(0, eq).trim();
      const v = parseScalarOrArray(flags.set.slice(eq + 1).trim());
      if (k.startsWith("memory.")) cfg.memory[k.slice(7)] = v;
      else if (k.startsWith("output_features.")) cfg.output_features[k.slice(16)] = v;
      else cfg.selections[k] = v;
    }
    cfg = resolveSessionConfig(cfg, { manifest: assets.manifest });
    writeJson(paths.config, cfg);
    printJson({ ok: true, mode: cfg.mode, task: cfg.task, feature_profile: cfg.feature_profile, param_profile: cfg.param_profile });
    return 0;
  }

  if (cmd === "compose") {
    const payload = composeWorkspacePrompt(workspaceDir, {
      userInput: flags.input ? String(flags.input) : "",
      role: flags.role ? String(flags.role) : null,
      layout: flags.layout ? String(flags.layout) : null,
      protocol: flags.protocol ? String(flags.protocol) : null,
      coreDir,
    });
    const fmt = String(flags.format || "markdown");
    if (fmt === "json") printJson(payload);
    else process.stdout.write(formatPayloadAsMarkdown(payload));
    return 0;
  }

  if (cmd === "record-turn") {
    const cfg = readJson(paths.config);
    if (!cfg) throw new Error(`Workspace not initialized at ${paths.root}`);
    let store = ensureMemoryStore(readJson(paths.store, createEmptyMemoryStore()));
    const rawReply = flags.file
      ? fs.readFileSync(path.resolve(String(flags.file)), "utf8")
      : String(flags.reply || "");
    if (!rawReply.trim()) throw new Error("record-turn requires --file <path> or --reply '<text>'");
    const turnId = flags["turn-id"]
      ? Number(flags["turn-id"])
      : store.turns.reduce((m, t) => Math.max(m, Number(t.turn_id) || 0), 0) + 1;
    const parsed = parseStructuredTags(rawReply, {
      store,
      turnId,
      userInput: String(flags.user || ""),
      applyToStore: true,
    });
    store = parsed.store;
    const chapterFile = path.join(paths.chaptersDir, `turn-${String(turnId).padStart(4, "0")}.md`);
    writeText(chapterFile, `${parsed.narrative.trim()}\n`);
    syncReadableMemory(paths, store);
    printJson({
      ok: true,
      turn_id: turnId,
      chapter_file: chapterFile,
      applied_notes: parsed.note_result?.applied || [],
      blocked_notes: parsed.note_result?.blocked || [],
      has_summary: Boolean(parsed.summary?.text),
      scenes_recorded: parsed.scenes.length,
      auto_volume_ready: shouldTriggerAutoVolume(store, cfg),
    });
    return 0;
  }

  if (cmd === "notes") {
    const sub = positional[1] || "list";
    let store = ensureMemoryStore(readJson(paths.store, createEmptyMemoryStore()));
    if (sub === "list") {
      printJson(
        listNotes(store, {
          keyword: flags.keyword ? String(flags.keyword) : null,
          includeArchived: Boolean(flags["include-archived"]),
        })
      );
      return 0;
    }
    if (sub === "add") {
      const res = applyNoteOperations(
        store,
        [{ op: "add", text: String(flags.text || ""), keywords: flags.keywords ? String(flags.keywords) : [] }],
        { source: "manual" }
      );
      syncReadableMemory(paths, res.store);
      printJson({ ok: true, applied: res.applied });
      return 0;
    }
    if (sub === "modify") {
      const op = { op: "modify", id: Number(flags.id) };
      if (flags.text !== undefined) op.text = String(flags.text);
      if (flags.keywords !== undefined) op.keywords = String(flags.keywords);
      const res = applyNoteOperations(store, [op], { source: "manual" });
      syncReadableMemory(paths, res.store);
      printJson({ ok: true, applied: res.applied, blocked: res.blocked });
      return 0;
    }
    if (sub === "delete" || sub === "lock" || sub === "unlock" || sub === "restore") {
      const res = applyNoteOperations(store, [{ op: sub, id: Number(flags.id) }], { source: "manual" });
      syncReadableMemory(paths, res.store);
      printJson({ ok: true, applied: res.applied, blocked: res.blocked });
      return 0;
    }
    if (sub === "rollback") {
      const res = rollbackNotes(store, Number(flags.seq));
      syncReadableMemory(paths, res.store);
      printJson({ ok: true, restored_to_seq: res.restored_to_seq });
      return 0;
    }
    throw new Error(`Unknown notes subcommand: ${sub}`);
  }

  if (cmd === "recap") {
    const sub = positional[1] || "check";
    const cfg = readJson(paths.config);
    if (!cfg) throw new Error(`Workspace not initialized at ${paths.root}`);
    let store = ensureMemoryStore(readJson(paths.store, createEmptyMemoryStore()));
    const unarchived = store.turns.filter((t) => !t.volume_id);

    if (sub === "check") {
      printJson({
        unarchived_turns: unarchived.length,
        keep_raw_turns: cfg.memory.keep_raw_turns,
        volume_batch_size: cfg.memory.volume_batch_size,
        auto_volume: cfg.memory.auto_volume,
        ready: shouldTriggerAutoVolume(store, cfg),
      });
      return 0;
    }
    if (sub === "prepare") {
      const fromId = flags.from ? Number(flags.from) : unarchived[0]?.turn_id;
      const toId = flags.to
        ? Number(flags.to)
        : unarchived[Math.max(0, unarchived.length - cfg.memory.keep_raw_turns - 1)]?.turn_id;
      const target = unarchived.filter((t) => t.turn_id >= fromId && t.turn_id <= toId);
      if (target.length === 0) throw new Error("No turns available to recap in target range.");
      printJson({
        from_turn_id: target[0].turn_id,
        to_turn_id: target[target.length - 1].turn_id,
        source_fingerprint: buildVolumeFingerprint(target),
        system_prompt: assets.promptTexts[assets.manifest.memory_files.volume_recap_system] || "",
        turns: target,
      });
      return 0;
    }
    if (sub === "commit") {
      const body = flags.file
        ? fs.readFileSync(path.resolve(String(flags.file)), "utf8")
        : String(flags.body || "");
      const res = commitVolumeRecap(store, {
        title: String(flags.title || ""),
        from_turn_id: Number(flags.from),
        to_turn_id: Number(flags.to),
        source_fingerprint: String(flags.fingerprint || ""),
        keywords: flags.keywords ? String(flags.keywords) : [],
        body,
      });
      syncReadableMemory(paths, res.store);
      writeText(
        path.join(paths.recapsDir, `${res.volume.volume_id}.md`),
        `# ${res.volume.title}（第 ${res.volume.from_turn_id}-${res.volume.to_turn_id} 轮）\n\n${res.volume.body}\n`
      );
      printJson({ ok: true, volume: res.volume });
      return 0;
    }
    throw new Error(`Unknown recap subcommand: ${sub}`);
  }

  if (cmd === "reset") {
    const cfg = createDefaultSessionConfig(assets.manifest);
    writeJson(paths.config, cfg);
    if (!flags["keep-memory"]) {
      syncReadableMemory(paths, createEmptyMemoryStore());
    }
    printJson({ ok: true, reset_memory: !flags["keep-memory"] });
    return 0;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  try {
    process.exitCode = runCli();
  } catch (err) {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  }
}
