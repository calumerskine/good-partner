// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/program/done-action.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { doneActionView, noteChange } from "./done-action.ts";

const sequence = Array.from({ length: 20 }, (_, i) => `a${i + 1}`);
const completion = (runId, slot, o = {}) => ({
  id: `${runId}-c${slot}`,
  runId,
  slot,
  actionId: `a${slot}`,
  dimension: "presence",
  dayKey: "2026-12-01",
  pulledForward: false,
  feedback: "noticed",
  note: null,
  celebrationLine: null,
  completedAt: "2026-12-01T10:00:00Z",
  ...o,
});
const run = (id, programId, slots, o = {}) => ({
  id,
  programId,
  programName: `P${programId}`,
  profile: "cohabitants_thriving",
  sequence,
  status: "active",
  enrolledOn: "2026-12-01",
  enrolledAt: "2026-12-01T19:40:00Z",
  completedAt: null,
  completions: slots.map((s) => completion(id, s)),
  swaps: [],
  ...o,
});
const action = (id) => ({
  actionId: id,
  title: id.toUpperCase(),
  description: "",
  rationale: "",
  sources: [],
  dimension: "presence",
  moment: "solo",
  intensity: "easy",
  estimatedMinutes: 5,
  feedbackType: "reaction",
});
const ACTIONS = Object.fromEntries(
  [...sequence, "swapped"].map((id) => [id, action(id)]),
);
const program = (programId) => ({
  programId,
  name: `P${programId}`,
  primaryDimension: "presence",
  supportingDimension: "expression",
  eligibilityCriteria: ["thriving"],
  minCompletedPrograms: 0,
  nextPrograms: [],
  reasonInDifficulty: null,
  stages: [1, 2, 3, 4].map((n) => ({
    theme: `Theme ${programId}.${n}`,
    intent: "",
    intensity: "easy",
  })),
});
const PROGRAMS = [program(1), program(2)];
const NOW = run("r2", 2, [1, 2, 3, 4, 5, 6]);
const EARLIER = run(
  "r1",
  1,
  Array.from({ length: 20 }, (_, i) => i + 1),
  { status: "completed" },
);
const RUNS = [NOW, EARLIER];
const view = (target, o = {}) =>
  doneActionView({
    target,
    runs: RUNS,
    actions: ACTIONS,
    programs: PROGRAMS,
    ...o,
  });

test("a target in the run in hand: its completion, its action, its stage and theme, the total", () => {
  const v = view({ runId: "r2", slot: 3 });
  assert.equal(v.completion.id, "r2-c3");
  assert.equal(v.action.actionId, "a3");
  assert.equal(v.stage, 1);
  assert.equal(v.theme, "Theme 2.1");
  assert.equal(v.total, 20);
});

test("a target in an earlier run reads that run's program", () => {
  const v = view({ runId: "r1", slot: 17 });
  assert.equal(v.completion.id, "r1-c17");
  assert.equal(v.stage, 4);
  assert.equal(v.theme, "Theme 1.4");
});

test("a swapped slot reads the completion's actionId, not the sequence's", () => {
  const swapped = run("r3", 2, [], {
    completions: [completion("r3", 2, { actionId: "swapped" })],
  });
  const v = doneActionView({
    target: { runId: "r3", slot: 2 },
    runs: [swapped],
    actions: ACTIONS,
    programs: PROGRAMS,
  });
  assert.equal(v.action.actionId, "swapped");
});

test("slot 5 is stage 1 and slot 6 stage 2", () => {
  assert.equal(view({ runId: "r2", slot: 5 }).stage, 1);
  assert.equal(view({ runId: "r2", slot: 6 }).stage, 2);
  assert.equal(view({ runId: "r2", slot: 6 }).theme, "Theme 2.2");
});

test("no target, an unknown run, an undone slot, actions not loaded, a missing action or program: null", () => {
  assert.equal(view(null), null);
  assert.equal(view({ runId: "nope", slot: 1 }), null);
  assert.equal(view({ runId: "r2", slot: 7 }), null);
  assert.equal(view({ runId: "r2", slot: 1 }, { actions: undefined }), null);
  assert.equal(view({ runId: "r2", slot: 1 }, { actions: {} }), null);
  assert.equal(view({ runId: "r2", slot: 1 }, { programs: undefined }), null);
  assert.equal(
    view({ runId: "r2", slot: 1 }, { programs: [program(1)] }),
    null,
  );
});

test("noteChange: the same text is no save", () => {
  assert.deepEqual(noteChange("He noticed.", "He noticed.", 500), {
    save: false,
    value: "He noticed.",
  });
});

test("noteChange: whitespace around a saved note is no save", () => {
  assert.deepEqual(noteChange("He noticed.", "  He noticed.\n", 500), {
    save: false,
    value: "He noticed.",
  });
});

test("noteChange: blank over a note clears it, and saves", () => {
  assert.deepEqual(noteChange("He noticed.", "   ", 500), {
    save: true,
    value: null,
  });
});

test("noteChange: blank over no note is no save", () => {
  assert.deepEqual(noteChange(null, "", 500), { save: false, value: null });
  assert.deepEqual(noteChange(null, " \n ", 500), { save: false, value: null });
});

test("noteChange: new text saves, trimmed", () => {
  assert.deepEqual(noteChange(null, " Tea. ", 500), {
    save: true,
    value: "Tea.",
  });
  assert.deepEqual(noteChange("Tea.", "Tea, then a walk.", 500), {
    save: true,
    value: "Tea, then a walk.",
  });
});

test("noteChange: text over the limit is cut to the limit, counted in code points", () => {
  assert.deepEqual(noteChange(null, "abcdefgh", 5), {
    save: true,
    value: "abcde",
  });
  assert.equal([...noteChange(null, "😀😀😀😀", 3).value].length, 3);
});

test("total follows the run's sequence length, not a fixed 20", () => {
  const short = run("r4", 2, [1], { sequence: sequence.slice(0, 12) });
  const v = doneActionView({
    target: { runId: "r4", slot: 1 },
    runs: [short],
    actions: ACTIONS,
    programs: PROGRAMS,
  });
  assert.equal(v.total, 12);
});
