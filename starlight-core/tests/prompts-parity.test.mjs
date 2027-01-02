import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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

function readAllMd(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...readAllMd(full));
    else if (e.isFile() && e.name.endsWith(".md")) out.push(full);
  }
  return out;
}

test("manifest covers all 103 upstream functional prompts & 25 groups", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(CORE_DIR, "manifest.json"), "utf8"));
  const upstream = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, manifest.upstream_source), "utf8"));
  const expected = new Set(
    upstream.prompts.filter((p) => !p.marker && !STRUCTURAL_IDS.has(p.identifier)).map((p) => p.identifier)
  );
  const actual = new Set(manifest.modules.map((m) => m.upstream_id));
  assert.equal(manifest.groups.length, 25);
  assert.equal(expected.size, 103);
  assert.deepEqual(actual, expected);
});

test("all 103 module tooltips & 25 group help entries are extracted from upstream", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(CORE_DIR, "manifest.json"), "utf8"));
  assert.equal(manifest.modules.filter((m) => m.tooltip.length > 0).length, 103);
  assert.equal(manifest.groups.filter((g) => g.help.length > 0).length, 25);
  assert.equal(manifest.ui.color_swatches.length, 7);
  assert.equal(manifest.ui.panel_size_presets.length, 3);
});

test("volume_recap_system.md matches upstream DEFAULT_VOLUME_SUMMARY_PROMPT verbatim", () => {
  const upstream = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, "preset/latest/ST-PresetAssistant_V2.0.1.json"), "utf8")
  );
  const script = upstream.extensions.tavern_helper.scripts[0].content;
  const match = /var\s+DEFAULT_VOLUME_SUMMARY_PROMPT\s*=\s*(\[[\s\S]*?\])\.join\("\\n"\);/.exec(script);
  assert.ok(match, "DEFAULT_VOLUME_SUMMARY_PROMPT not found");
  const expected = vm.runInNewContext(`(${match[1]}).join("\\n")`, Object.create(null)).trim() + "\n";
  const actual = fs.readFileSync(path.join(CORE_DIR, "prompts/memory/volume_recap_system.md"), "utf8");
  assert.equal(actual, expected);
});

test("zero SillyTavern macros or </ToBeContinue> remain in prompts and manifest", () => {
  const forbidden = [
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
  const files = [...readAllMd(path.join(CORE_DIR, "prompts")), path.join(CORE_DIR, "manifest.json")];
  assert.equal(files.length, 107);
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    for (const pat of forbidden) {
      assert.equal(pat.test(text), false, `${pat} found in ${f}`);
    }
    for (const m of text.matchAll(/\{\{[^}]+\}\}/g)) {
      assert.ok(m[0] === "{{protagonist}}" || m[0] === "{{priority_2}}", `Bad placeholder ${m[0]} in ${f}`);
    }
  }
});

test("extract-upstream.mjs is byte-for-byte idempotent", () => {
  const manifestPath = path.join(CORE_DIR, "manifest.json");
  const before = fs.readFileSync(manifestPath, "utf8");
  const recapPath = path.join(CORE_DIR, "prompts/memory/volume_recap_system.md");
  const beforeRecap = fs.readFileSync(recapPath, "utf8");
  execFileSync(process.execPath, [path.join(CORE_DIR, "scripts/extract-upstream.mjs")]);
  assert.equal(fs.readFileSync(manifestPath, "utf8"), before);
  assert.equal(fs.readFileSync(recapPath, "utf8"), beforeRecap);
});
