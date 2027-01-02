import test from "node:test";
import assert from "node:assert/strict";
import {
  applyNoteOperations,
  buildVolumeFingerprint,
  commitVolumeRecap,
  createEmptyMemoryStore,
  listNotes,
  parseStructuredTags,
  recordTurn,
  renderActiveNotes,
  rollbackNotes,
  sanitizeReasoningTags,
  selectMemoryWindow,
  shouldTriggerAutoVolume,
  stripNativeThoughts,
  VolumeFingerprintError,
} from "../runtime/memory-engine.mjs";

test("note v3 executes modify->delete->add, enforces whitelist & lock guard, AI soft-archives, and rolls back", () => {
  let store = createEmptyMemoryStore();

  // Manual adds create #1 (locked) and #2 (unlocked) and #3 (not sent)
  store = applyNoteOperations(
    store,
    [
      { op: "add", text: "主角左手有旧伤", keywords: ["伤势"], locked: true },
      { op: "add", text: "约定周五去旧书店", keywords: ["约定"] },
      { op: "add", text: "后台隐藏线索", keywords: ["暗线"] },
    ],
    { source: "manual" }
  ).store;

  // Render sends only #1 and #2 (simulate #3 omitted from whitelist)
  renderActiveNotes(store, { updateSentIds: true });
  store.notes.sent_note_ids = [1, 2];
  const beforeAiSeq = store.notes.next_seq;

  // AI attempts modify #1 (locked -> blocked), modify #3 (not sent -> blocked), delete #2 (ok soft-archive), add new
  const res = applyNoteOperations(
    store,
    [
      { op: "add", text: "拿到铜钥匙", keywords: ["钥匙"] },
      { op: "delete", id: 2 },
      { op: "modify", id: 1, text: "篡改伤势" },
      { op: "modify", id: 3, text: "篡改未下发" },
    ],
    { source: "tool", turnId: 5 }
  );
  store = res.store;

  assert.equal(res.blocked.length, 2);
  assert.equal(res.blocked.some((b) => b.id === 1 && b.reason === "locked"), true);
  assert.equal(res.blocked.some((b) => b.id === 3 && b.reason === "not_in_sent_whitelist"), true);
  assert.deepEqual(
    res.applied.map((a) => a.op),
    ["delete", "add"]
  );
  assert.equal(store.notes.items.find((n) => n.id === 1).text, "主角左手有旧伤");
  assert.equal(store.notes.items.find((n) => n.id === 2).archived, true);
  assert.equal(store.notes.items.find((n) => n.id === 2).archived_by, "ai");

  assert.equal(listNotes(store, { keyword: "钥匙" }).length, 1);
  assert.equal(listNotes(store, { includeArchived: false }).length, 3);
  assert.equal(listNotes(store, { includeArchived: true }).length, 4);

  // Rollback restores exact pre-AI state
  store = rollbackNotes(store, beforeAiSeq).store;
  assert.equal(store.notes.items.find((n) => n.id === 2).archived, false);
  assert.equal(store.notes.items.length, 3);
});

test("note history is capped at 30 entries", () => {
  let store = createEmptyMemoryStore();
  for (let i = 0; i < 40; i += 1) {
    store = applyNoteOperations(store, [{ op: "add", text: `note ${i}` }], { source: "manual" }).store;
  }
  assert.equal(store.notes.history.length, 30);
});

test("sanitizeReasoningTags escapes unexpected tags while preserving <br>/<hr> and code blocks", () => {
  const input =
    "<draft>判断 <scene>x</scene><br><hr> `<span>keep</span>`\n```xml\n<keep>1</keep>\n```</draft>\n正文<options>ok</options>";
  const out = sanitizeReasoningTags(input);
  assert.ok(out.includes("`<scene>`"));
  assert.ok(out.includes("`</scene>`"));
  assert.ok(out.includes("<br><hr>"));
  assert.ok(out.includes("`<span>keep</span>`"));
  assert.ok(out.includes("<keep>1</keep>"));
  assert.ok(out.includes("正文<options>ok</options>"));
  assert.equal(stripNativeThoughts("<think>hidden</think>正文"), "正文");
});

test("parseStructuredTags extracts all blocks and applies guarded updates to store", () => {
  let store = createEmptyMemoryStore();
  store = applyNoteOperations(store, [{ op: "add", text: "旧线索", keywords: ["线索"] }], { source: "manual" }).store;
  renderActiveNotes(store, { updateSentIds: true });

  const raw = `<draft>检查现场</draft>
<scene>深秋傍晚｜旧书店二楼｜林川、沈清</scene>
林川推开木门，将旧信递给沈清。
<summary>
关键词：旧书店、旧信
林川将旧信交给沈清。
</summary>
<update_notes>
[修改|#1]
关键词：线索、旧信
沈清已收到旧信。
[新增]
关键词：木门
二楼木门插销松动。
</update_notes>
<options>
A. 询问来历：追问沈清是否认识信上的署名。
B. 暂且沉默：收起灯火等待窗外雨势转小。
</options>`;

  const parsed = parseStructuredTags(raw, { store, turnId: 1, userInput: "递出信件" });
  assert.equal(parsed.narrative, "林川推开木门，将旧信递给沈清。");
  assert.equal(parsed.draft, "检查现场");
  assert.equal(parsed.scenes.length, 1);
  assert.equal(parsed.summary.text, "林川将旧信交给沈清。");
  assert.equal(parsed.options.length, 2);
  assert.equal(parsed.store.notes.items.find((n) => n.id === 1).text, "沈清已收到旧信。");
  assert.equal(parsed.store.notes.items.length, 2);
});

test("L1/L2 memory windowing keeps raw 0..9, summarizes 10+, and falls back to raw if summary missing", () => {
  let store = createEmptyMemoryStore();
  for (let i = 1; i <= 15; i += 1) {
    store = recordTurn(store, {
      turn_id: i,
      user_input: `u${i}`,
      narrative: `n${i}`,
      summary: i === 2 ? null : `s${i}`,
    }).store;
  }
  const win = selectMemoryWindow(store, { memory: { keep_raw_turns: 10, keep_scene_turns: 4 } });
  // Turns 6..15 -> raw (depth 0..9)
  // Turns 1,3,4,5 -> summary (depth >= 10 with summary)
  // Turn 2 -> missing summary -> fallback to raw
  assert.deepEqual(win.summary_turn_ids, [1, 3, 4, 5]);
  assert.deepEqual(win.raw_turn_ids, [2, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
});

test("volume recap checks auto trigger threshold, rejects mismatched FNV-1a fingerprint, and preserves raw turns", () => {
  let store = createEmptyMemoryStore();
  for (let i = 1; i <= 30; i += 1) {
    store = recordTurn(store, { turn_id: i, user_input: `u${i}`, narrative: `内容第${i}轮` }).store;
  }
  assert.equal(
    shouldTriggerAutoVolume(store, { memory: { volumes: true, auto_volume: true, keep_raw_turns: 10, volume_batch_size: 20 } }),
    true
  );

  const slice = store.turns.slice(0, 20);
  const fp = buildVolumeFingerprint(slice);
  assert.match(fp, /^fnv1a:[0-9a-f]{8}$/);

  assert.throws(
    () =>
      commitVolumeRecap(store, {
        title: "第一卷",
        from_turn_id: 1,
        to_turn_id: 20,
        source_fingerprint: "fnv1a:00000000",
        body: "概要",
      }),
    VolumeFingerprintError
  );

  const committed = commitVolumeRecap(store, {
    title: "第一卷",
    from_turn_id: 1,
    to_turn_id: 20,
    source_fingerprint: fp,
    keywords: ["初遇"],
    body: "连贯分卷概要",
  });
  store = committed.store;
  assert.equal(store.volumes.length, 1);
  assert.equal(store.turns[0].volume_id, "vol_001");
  assert.equal(store.turns[0].narrative, "内容第1轮"); // immutable raw text preserved
  assert.equal(
    shouldTriggerAutoVolume(store, { memory: { volumes: true, auto_volume: true, keep_raw_turns: 10, volume_batch_size: 20 } }),
    false
  );
});
