#!/usr/bin/env node
/**
 * Full integrity validator for `starlight-core/`, `skills/`, and `.claude-plugin/plugin.json`.
 * Zero third-party dependencies (Node.js standard library only).
 * Exit code 0 = all checks passed; non-zero = failed.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { composePrompt, createDefaultSessionConfig } from "../runtime/composer.mjs";
import { createPluginController } from "../runtime/host-adapter.mjs";
import { loadCoreAssets } from "../runtime/workspace.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORE_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(CORE_DIR, "..");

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

const FORBIDDEN_PATTERNS = [
  /\{\{setvar::/i,
  /\{\{getvar::/i,
  /\{\{trim\}\}/i,
  /\{\{if\b/i,
  /\{\{\/if\}\}/i,
  /\{\{\/\//,
  /\{\{user\}\}/i,
  /\{\{char\}\}/i,
  /\{\{group\}\}/i,
  /<\/ToBeContinue>/i,
];

const BROWSER_SAFE_ROOT_FILES = [
  "runtime/composer.mjs",
  "runtime/config-resolver.mjs",
  "runtime/memory-engine.mjs",
  "runtime/storage-adapters.mjs",
  "runtime/host-adapter.mjs",
];

function walkMjsFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMjsFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".mjs")) out.push(full);
  }
  return out;
}

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  [FAIL] ${name}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function walkMarkdownFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

function main() {
  console.log("=== Starlight Core & Skills Validation ===");
  const assets = loadCoreAssets(CORE_DIR);
  const { manifest, promptTexts, featureProfiles, paramProfiles } = assets;

  check("manifest.json schema_version=2 & 25 groups / 103 modules", () => {
    assert(manifest.schema_version === 2, `Expected schema_version 2, got ${manifest.schema_version}`);
    assert(manifest.groups.length === 25, `Expected 25 groups, got ${manifest.groups.length}`);
    assert(manifest.modules.length === 103, `Expected 103 modules, got ${manifest.modules.length}`);
  });

  check("103/103 upstream functional ID parity", () => {
    const upstreamPath = path.join(REPO_ROOT, manifest.upstream_source);
    const upstream = JSON.parse(fs.readFileSync(upstreamPath, "utf8"));
    const upstreamIds = new Set(
      upstream.prompts
        .filter((p) => !p.marker && !STRUCTURAL_IDS.has(p.identifier))
        .map((p) => p.identifier)
    );
    const manifestIds = new Set(manifest.modules.map((m) => m.upstream_id));
    assert(upstreamIds.size === 103, `Upstream count mismatch: ${upstreamIds.size}`);
    assert(manifestIds.size === 103, `Manifest count mismatch: ${manifestIds.size}`);
    for (const id of upstreamIds) {
      assert(manifestIds.has(id), `Missing upstream_id in manifest: ${id}`);
    }
  });

  check("UI metadata completeness (103/103 tooltips, 25/25 group help)", () => {
    const missingTips = manifest.modules.filter((m) => !m.tooltip || !m.tooltip.trim());
    assert(missingTips.length === 0, `Missing tooltips for: ${missingTips.map((m) => m.id).join(", ")}`);
    const missingHelp = manifest.groups.filter((g) => !Array.isArray(g.help) || g.help.length === 0);
    assert(missingHelp.length === 0, `Missing group help for: ${missingHelp.map((g) => g.id).join(", ")}`);
    assert(manifest.ui?.categories?.length === 4, "Expected 4 UI categories");
    assert(manifest.ui?.color_swatches?.length === 7, "Expected 7 color swatches");
  });

  check("All referenced prompt files exist & are non-empty (106 .md files)", () => {
    const mdFiles = walkMarkdownFiles(path.join(CORE_DIR, "prompts"));
    assert(mdFiles.length === 106, `Expected 106 prompt markdown files, got ${mdFiles.length}`);
    for (const f of mdFiles) {
      const content = fs.readFileSync(f, "utf8").trim();
      assert(content.length > 0, `Empty prompt file: ${f}`);
    }
    for (const rel of [
      ...Object.values(manifest.core_files || {}),
      ...Object.values(manifest.memory_files || {}),
      ...manifest.modules.map((m) => m.path),
    ]) {
      assert(Boolean(promptTexts[rel] && promptTexts[rel].trim()), `Missing prompt text for ${rel}`);
    }
  });

  check("Zero SillyTavern macros or </ToBeContinue> across prompts/ and manifest.json", () => {
    const targets = [
      ...walkMarkdownFiles(path.join(CORE_DIR, "prompts")),
      path.join(CORE_DIR, "manifest.json"),
    ];
    for (const f of targets) {
      const text = fs.readFileSync(f, "utf8");
      for (const pat of FORBIDDEN_PATTERNS) {
        assert(!pat.test(text), `Forbidden pattern ${pat} found in ${path.relative(REPO_ROOT, f)}`);
      }
      const placeholders = [...text.matchAll(/\{\{[^}]+\}\}/g)].map((m) => m[0]);
      for (const ph of placeholders) {
        assert(
          ph === "{{protagonist}}" || ph === "{{priority_2}}",
          `Unexpected template placeholder ${ph} in ${path.relative(REPO_ROOT, f)}`
        );
      }
    }
  });

  check("Browser-safe ESM modules (recursive) contain zero node:* imports", () => {
    const targets = [
      ...BROWSER_SAFE_ROOT_FILES.map((rel) => path.join(CORE_DIR, rel)),
      ...walkMjsFiles(path.join(CORE_DIR, "runtime", "memory")),
      ...walkMjsFiles(path.join(CORE_DIR, "ui")),
    ];
    assert(targets.length >= 15, `Expected >= 15 browser-safe modules, got ${targets.length}`);
    for (const full of targets) {
      const rel = path.relative(CORE_DIR, full);
      const text = fs.readFileSync(full, "utf8");
      assert(!/from\s+["']node:/i.test(text), `node:* import found in browser-safe module: ${rel}`);
      assert(!/require\s*\(/i.test(text), `CommonJS require() found in browser-safe module: ${rel}`);
    }
  });

  check("package.json exports map points only to existing files", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(CORE_DIR, "package.json"), "utf8"));
    for (const [expKey, target] of Object.entries(pkg.exports || {})) {
      if (typeof target === "string") {
        assert(fs.existsSync(path.join(CORE_DIR, target)), `Missing export file for ${expKey}: ${target}`);
      } else if (target && typeof target === "object") {
        for (const [cond, rel] of Object.entries(target)) {
          assert(fs.existsSync(path.join(CORE_DIR, rel)), `Missing export file for ${expKey}.${cond}: ${rel}`);
        }
      }
    }
  });

  check("Profiles & Draft 2020-12 JSON Schemas syntax & references valid", () => {
    assert(featureProfiles.profiles.length === 5, `Expected 5 feature profiles, got ${featureProfiles.profiles.length}`);
    assert(paramProfiles.profiles.length === 4, `Expected 4 param profiles, got ${paramProfiles.profiles.length}`);
    const validGroupIds = new Set(manifest.groups.map((g) => g.id));
    for (const p of featureProfiles.profiles) {
      for (const gid of Object.keys(p.selections || {})) {
        assert(validGroupIds.has(gid), `Unknown group ${gid} in feature profile ${p.id}`);
      }
    }
    for (const schemaName of ["session-config.schema.json", "memory-store.schema.json", "composer-output.schema.json"]) {
      const raw = JSON.parse(fs.readFileSync(path.join(CORE_DIR, "schemas", schemaName), "utf8"));
      assert(String(raw.$schema).includes("2020-12"), `${schemaName} must declare Draft 2020-12`);
    }
  });

  check("All .d.ts type declarations exist alongside runtime & UI modules", () => {
    for (const rel of [
      "runtime/composer.d.ts",
      "runtime/config-resolver.d.ts",
      "runtime/memory-engine.d.ts",
      "runtime/storage-adapters.d.ts",
      "runtime/host-adapter.d.ts",
      "runtime/workspace.d.ts",
      "ui/floating-panel.d.ts",
    ]) {
      assert(fs.existsSync(path.join(CORE_DIR, rel)), `Missing declaration file: ${rel}`);
    }
  });

  check("Dual skills YAML frontmatter & .claude-plugin/plugin.json valid", () => {
    const pluginPath = path.join(REPO_ROOT, ".claude-plugin", "plugin.json");
    assert(fs.existsSync(pluginPath), "Missing .claude-plugin/plugin.json");
    const plugin = JSON.parse(fs.readFileSync(pluginPath, "utf8"));
    assert(Array.isArray(plugin.skills) && plugin.skills.length === 2, "plugin.json must register 2 skills");

    for (const relSkill of plugin.skills) {
      const skillMdPath = path.join(REPO_ROOT, relSkill, "SKILL.md");
      assert(fs.existsSync(skillMdPath), `Missing SKILL.md at ${skillMdPath}`);
      const md = fs.readFileSync(skillMdPath, "utf8");
      const fm = /^---\n([\s\S]*?)\n---/.exec(md);
      assert(fm, `${relSkill}/SKILL.md missing YAML frontmatter`);
      assert(/^name:\s*\S+/m.test(fm[1]), `${relSkill}/SKILL.md missing name`);
      assert(/^description:\s*\S+/m.test(fm[1]), `${relSkill}/SKILL.md missing description`);
    }
  });

  check("End-to-end smoke test: composer & plugin controller (story/roleplay/discuss/idle/4 roles)", () => {
    const baseCfg = createDefaultSessionConfig(manifest);
    for (const mode of ["story", "roleplay"]) {
      for (const task of ["continue", "discuss", "idle"]) {
        for (const role of ["full", "planner", "writer", "archivist"]) {
          const out = composePrompt({
            manifest,
            promptTexts,
            featureProfiles,
            paramProfiles,
            config: { ...baseCfg, mode, task, agent_role: role },
            storyContext: { setting: "雾灯城", protagonist: { name: "林川" } },
            userInput: "测试输入",
          });
          assert(out.schema_version === 1, "Invalid schema_version");
          assert(out.messages.length >= 1, "Empty messages");
          const joined = out.messages.map((m) => m.content).join("\n");
          assert(!joined.includes("{{protagonist}}"), "Unrendered {{protagonist}}");
          assert(!joined.includes("{{priority_2}}"), "Unrendered {{priority_2}}");
        }
      }
    }
    const ctrl = createPluginController({ manifest, promptTexts, featureProfiles, paramProfiles });
    const res = ctrl.composeTurn({ userInput: "推开木门" });
    assert(res.metadata.mode === "story", "Controller default mode must be story");
  });

  console.log(`\nSummary: ${passed}/${passed + failed} checks passed, ${failed} failed.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main();
