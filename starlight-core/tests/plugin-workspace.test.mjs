import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { createMemoryStorageAdapter, createPluginController } from "../runtime/host-adapter.mjs";
import { loadCoreAssets } from "../runtime/workspace.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORE_DIR = path.resolve(__dirname, "..");

test("browser-safe runtime and UI modules contain zero node:* imports", () => {
  const files = [
    "runtime/composer.mjs",
    "runtime/memory-engine.mjs",
    "runtime/host-adapter.mjs",
    "ui/floating-panel.mjs",
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.join(CORE_DIR, rel), "utf8");
    assert.equal(/from\s+["']node:/i.test(content), false, `Found node:* import in ${rel}`);
  }
});

test("StarlightPluginController manages lifecycle, persistence, profiles, penalties, and reply parsing", () => {
  const assets = loadCoreAssets(CORE_DIR);
  const storage = createMemoryStorageAdapter();
  const events = [];
  const controller = createPluginController({
    ...assets,
    storage,
    hostBridge: {
      getStoryContext: () => ({ setting: "雾灯城", protagonist: { name: "林川" } }),
      onConfigChange: (cfg) => events.push(cfg.mode),
    },
  });

  controller.setMode("roleplay");
  assert.ok(events.includes("roleplay"));
  controller.applyParamProfileById("deepseek");
  controller.setModelParam("frequency_penalty", 0.5);
  controller.resetPenalties();
  assert.equal(controller.getSnapshot().modelParams.frequency_penalty, 0);

  controller.applyNotes([{ op: "add", text: "重要线索", keywords: ["线索"] }], { source: "manual" });
  const payload = controller.composeTurn({ userInput: "推开木门" });
  assert.equal(payload.metadata.mode, "roleplay");
  assert.equal(payload.metadata.sent_note_ids.length, 1);

  const parsed = controller.processAssistantReply({
    userInput: "推开木门",
    rawText: "室内一片寂静。\n<summary>\n林川推开木门。\n</summary>",
  });
  assert.equal(parsed.narrative, "室内一片寂静。");

  // Re-create controller from same storage to confirm persistence
  const restored = createPluginController({ ...assets, storage });
  assert.equal(restored.getSnapshot().config.mode, "roleplay");
  assert.equal(restored.getSnapshot().memoryStore.notes.items.length, 1);
  assert.equal(restored.getSnapshot().memoryStore.turns.length, 1);

  restored.resetFactoryDefaults({ keepMemory: true });
  assert.equal(restored.getSnapshot().config.mode, "story");
  assert.equal(restored.getSnapshot().memoryStore.notes.items.length, 1);
});

test("workspace.mjs CLI end-to-end works inside a temp story workspace", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "starlight-ws-"));
  const wsCli = path.join(CORE_DIR, "runtime/workspace.mjs");
  try {
    const initRes = JSON.parse(
      execFileSync(process.execPath, [wsCli, "init", "--workspace", tmpDir, "--mode", "story"], { encoding: "utf8" })
    );
    assert.equal(initRes.initialized, true);
    assert.ok(fs.existsSync(path.join(tmpDir, "config.json")));
    assert.ok(fs.existsSync(path.join(tmpDir, "memory/notes.md")));

    execFileSync(process.execPath, [wsCli, "set", "--workspace", tmpDir, "--profile", "romance"]);
    execFileSync(process.execPath, [wsCli, "notes", "add", "--workspace", tmpDir, "--text", "书信藏在书架后", "--keywords", "书信"]);

    const composed = JSON.parse(
      execFileSync(process.execPath, [wsCli, "compose", "--workspace", tmpDir, "--input", "寻找线索", "--format", "json"], {
        encoding: "utf8",
      })
    );
    assert.equal(composed.metadata.sent_note_ids.length, 1);
    assert.ok(composed.metadata.active_module_ids.includes("style.sensual"));

    const rec = JSON.parse(
      execFileSync(
        process.execPath,
        [wsCli, "record-turn", "--workspace", tmpDir, "--user", "寻找线索", "--reply", "他翻开旧书。\n<summary>\n找到线索。\n</summary>"],
        { encoding: "utf8" }
      )
    );
    assert.equal(rec.turn_id, 1);
    assert.ok(fs.existsSync(path.join(tmpDir, "chapters/turn-0001.md")));
    assert.ok(fs.readFileSync(path.join(tmpDir, "memory/notes.md"), "utf8").includes("书信藏在书架后"));
    assert.ok(fs.readFileSync(path.join(tmpDir, "memory/summaries.md"), "utf8").includes("找到线索"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("bundle-skills.mjs produces fully standalone working skill folders", () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "starlight-bundle-"));
  const wsDir = fs.mkdtempSync(path.join(os.tmpdir(), "starlight-bundled-ws-"));
  try {
    execFileSync(process.execPath, [path.join(CORE_DIR, "scripts/bundle-skills.mjs"), "--out", outDir]);
    for (const skill of ["starlight-story", "starlight-plugin-integrator"]) {
      assert.ok(fs.existsSync(path.join(outDir, skill, "SKILL.md")));
      assert.ok(fs.existsSync(path.join(outDir, skill, "assets/starlight-core/manifest.json")));
      assert.equal(fs.existsSync(path.join(outDir, skill, "assets/starlight-core/tests")), false);
    }
    const bundledWs = path.join(outDir, "starlight-story/assets/starlight-core/runtime/workspace.mjs");
    assert.ok(fs.existsSync(path.join(outDir, "starlight-story/assets/starlight-core/runtime/memory/notes.mjs")));
    assert.ok(fs.existsSync(path.join(outDir, "starlight-plugin-integrator/assets/starlight-core/ui/tabs/features-tab.mjs")));
    const initRes = JSON.parse(
      execFileSync(process.execPath, [bundledWs, "init", "--workspace", wsDir], { encoding: "utf8" })
    );
    assert.equal(initRes.initialized, true);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.rmSync(wsDir, { recursive: true, force: true });
  }
});

test("decoupled runtime and UI submodules are directly importable and pure", async () => {
  const { createDefaultSessionConfig, applyFeatureProfile } = await import("../runtime/config-resolver.mjs");
  const { createMemoryStorageAdapter, createDefaultUiPrefs } = await import("../runtime/storage-adapters.mjs");
  const { applyNoteOperations } = await import("../runtime/memory/notes.mjs");
  const { stripNativeThoughts } = await import("../runtime/memory/tag-parser.mjs");
  const { computeFnv1a32 } = await import("../runtime/memory/window-volume.mjs");
  const { computeAccentForeground } = await import("../ui/panel-styles.mjs");
  const { renderFeaturesTab } = await import("../ui/tabs/features-tab.mjs");
  const { renderParamsTab } = await import("../ui/tabs/params-tab.mjs");
  const { renderMemoryTab } = await import("../ui/tabs/memory-tab.mjs");
  const { renderAppearanceTab } = await import("../ui/tabs/appearance-tab.mjs");

  const assets = loadCoreAssets(CORE_DIR);
  const cfg = createDefaultSessionConfig(assets.manifest);
  const ln = assets.featureProfiles.profiles.find((p) => p.id === "light_novel");
  assert.equal(applyFeatureProfile(cfg, ln, assets.manifest).selections.style, "light_novel");

  const storage = createMemoryStorageAdapter();
  storage.set("k", { ok: true });
  assert.deepEqual(storage.get("k"), { ok: true });
  assert.equal(createDefaultUiPrefs(assets.manifest).activeTab, "features");

  const noteRes = applyNoteOperations(null, [{ op: "add", text: "纯模块测试" }], { source: "manual" });
  assert.equal(noteRes.applied.length, 1);
  assert.equal(stripNativeThoughts("<think>x</think>hi"), "hi");
  assert.match(computeFnv1a32("starlight"), /^[0-9a-f]{8}$/);

  assert.equal(computeAccentForeground("#ffffff"), "#141210");
  assert.equal(computeAccentForeground("#111111"), "#f8fafc");

  const controller = createPluginController({ ...assets, storage });
  const snap = controller.getSnapshot();
  assert.ok(renderFeaturesTab(assets.manifest, snap).includes("sl-profile-bar"));
  assert.ok(renderParamsTab(assets.manifest, snap).includes("清零惩罚项"));
  assert.ok(renderMemoryTab(snap, { noteDraft: "草稿" }).includes("草稿"));
  assert.ok(renderAppearanceTab(assets.manifest, snap).includes("恢复默认"));
});
