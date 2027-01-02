import test from "node:test";
import assert from "node:assert/strict";
import {
  applyFeatureProfile,
  composePrompt,
  createDefaultSessionConfig,
  resolveModelParams,
  resolveSessionConfig,
} from "../runtime/composer.mjs";
import { loadCoreAssets } from "../runtime/workspace.mjs";

const { manifest, promptTexts, featureProfiles, paramProfiles } = loadCoreAssets();

test("dual mode isolation and cot_main logical tier routing", () => {
  for (const tier of ["light", "heavy", "review", "role_immersion"]) {
    const storyOut = composePrompt({
      manifest,
      promptTexts,
      featureProfiles,
      paramProfiles,
      config: { mode: "story", selections: { cot_main: tier } },
      storyContext: { protagonist: { name: "林川" } },
      userInput: "继续",
    });
    assert.ok(storyOut.metadata.active_module_ids.includes(`cot_main.${tier}_story`));
    assert.ok(storyOut.metadata.active_module_ids.includes("story_control.steady"));
    assert.ok(storyOut.metadata.active_module_ids.includes("story_resistance.normal"));
    assert.ok(storyOut.metadata.active_module_ids.includes("monologue.balanced"));
    assert.equal(storyOut.metadata.active_module_ids.some((id) => id.startsWith("player_control.")), false);
    assert.equal(storyOut.metadata.active_module_ids.some((id) => id.startsWith("difficulty.")), false);

    const rpOut = composePrompt({
      manifest,
      promptTexts,
      featureProfiles,
      paramProfiles,
      config: { mode: "roleplay", selections: { cot_main: tier } },
      storyContext: { protagonist: { name: "苏叶" } },
      userInput: "推门进去",
    });
    assert.ok(rpOut.metadata.active_module_ids.includes(`cot_main.${tier}_roleplay`));
    assert.ok(rpOut.metadata.active_module_ids.includes("player_control.extend"));
    assert.ok(rpOut.metadata.active_module_ids.includes("difficulty.normal"));
    assert.equal(rpOut.metadata.active_module_ids.some((id) => id.startsWith("monologue.")), false);
    assert.equal(rpOut.metadata.active_module_ids.some((id) => id.startsWith("story_control.")), false);
    const joined = rpOut.messages.map((m) => m.content).join("\n");
    assert.ok(!joined.includes("{{protagonist}}"));
    assert.ok(!joined.includes("{{priority_2}}"));
  }
});

test("discuss & idle tasks suspend narrative/additional/execution & collapse multi-agent role to full", () => {
  for (const task of ["discuss", "idle"]) {
    const out = composePrompt({
      manifest,
      promptTexts,
      config: { mode: "story", task, agent_role: "planner" },
      userInput: "探讨大纲",
    });
    assert.equal(out.metadata.agent_role, "full");
    assert.equal(out.metadata.sent_note_ids.length, 0);
    assert.equal(out.metadata.active_module_ids.some((id) => id.startsWith("style.")), false);
    assert.equal(out.metadata.active_module_ids.some((id) => id.startsWith("cot_main.")), false);
    assert.ok(out.metadata.active_module_ids.includes(`core_task.${task}`));
  }
});

test("5 feature profiles apply partial overrides without touching protected groups", () => {
  let cfg = createDefaultSessionConfig(manifest);
  cfg.mode = "roleplay";
  cfg.selections.persona = "lingyin";
  cfg.selections.pov = "1st";
  cfg.selections.plot_tendency = ["comedy"];
  cfg.selections.difficulty = "hard";

  const lightNovel = featureProfiles.profiles.find((p) => p.id === "light_novel");
  const applied = applyFeatureProfile(cfg, lightNovel, manifest);
  assert.equal(applied.selections.style, "light_novel");
  assert.equal(applied.selections.writing_spec, "vn");
  assert.equal(applied.selections.pov, "1st"); // omitted -> preserved
  assert.deepEqual(applied.selections.plot_tendency, ["comedy"]); // omitted -> preserved
  assert.equal(applied.selections.persona, "lingyin"); // protected
  assert.equal(applied.selections.difficulty, "hard"); // protected

  const resolved = resolveSessionConfig(applied, { manifest });
  assert.equal(resolved.mode, "roleplay");
});

test("4 param profiles resolve all 13 standard model parameters", () => {
  const ds = resolveModelParams({ param_profile: "deepseek" }, { paramProfiles });
  assert.equal(Object.keys(ds).length, 13);
  assert.equal(ds.reasoning_effort, "auto");
  assert.equal(ds.temperature, 1.3);
  assert.equal(ds.top_p, 0.95);

  const grok = resolveModelParams({ param_profile: "grok" }, { paramProfiles });
  assert.equal(grok.temperature, 0.75);
});

test("native_reasoning_mode suppresses duplicate <draft> and protocols switch cleanly", () => {
  const nativeOut = composePrompt({
    manifest,
    promptTexts,
    config: { output_protocol: "structured_tags", output_features: { native_reasoning_mode: true, output_draft: false } },
  });
  const text = nativeOut.messages.map((m) => m.content).join("\n");
  assert.ok(text.includes("native reasoning"));
  assert.equal(nativeOut.metadata.active_module_ids.includes("output_features.output_draft"), false);

  const plainOut = composePrompt({
    manifest,
    promptTexts,
    config: { output_protocol: "plain_narrative" },
  });
  assert.ok(plainOut.messages.map((m) => m.content).join("\n").includes("纯净故事正文"));
});

test("cache_first vs recency_anchored layouts and 4 agent role views", () => {
  const cacheOut = composePrompt({
    manifest,
    promptTexts,
    config: { layout: "cache_first", agent_role: "full" },
  });
  assert.equal(cacheOut.messages[0].cache_control, "ephemeral");

  const recencyOut = composePrompt({
    manifest,
    promptTexts,
    config: { layout: "recency_anchored", agent_role: "full" },
  });
  assert.equal(recencyOut.messages[0].cache_control, undefined);

  const planner = composePrompt({ manifest, promptTexts, config: { agent_role: "planner" } });
  const writer = composePrompt({ manifest, promptTexts, config: { agent_role: "writer" }, scenePlan: { beats: ["入场"] } });
  const archivist = composePrompt({ manifest, promptTexts, config: { agent_role: "archivist" } });

  assert.ok(planner.metadata.active_module_ids.some((id) => id.startsWith("cot_main.")));
  assert.equal(planner.metadata.active_module_ids.some((id) => id.startsWith("style.")), false);
  assert.ok(writer.metadata.active_module_ids.some((id) => id.startsWith("style.")));
  assert.equal(writer.metadata.active_module_ids.some((id) => id.startsWith("cot_main.")), false);
  assert.ok(writer.messages.map((m) => m.content).join("\n").includes("ScenePlan"));
  assert.equal(archivist.metadata.active_module_ids.some((id) => id.startsWith("style.")), false);
});
