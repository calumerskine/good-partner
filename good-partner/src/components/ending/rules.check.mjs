// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ending/rules.check.mjs
// The ending's rules (14 §5.4): the letter's length and cut, the bonus as the moment draws it, the event Continue
// acknowledges, the count of earlier runs, and what the next-program screen draws.
import assert from "node:assert/strict";
import { test } from "node:test";
import { scores } from "../../utils/loop/scores.ts";
import {
  bonusStep,
  cutToLimit,
  letterLength,
  lockedLabel,
  momentShows,
  nextChoice,
  priorRunCount,
  START_HOLD_MS,
  START_IDLE,
  startReaction,
  startStep,
  startHoldLeft,
  programCompleteEvent,
} from "./rules.ts";

const STEPS = { perAction: 1, completionBonus: 5 };
const BASE = { presence: 42, expression: 38, initiative: 51, resilience: 47, curiosity: 55, reliability: 47 };
const done = (dimension, n) => Array.from({ length: n }, () => ({ dimension }));

test("the letter is counted and cut in code points, so an emoji is one", () => {
  assert.equal(letterLength("ab😀"), 3);
  assert.equal(cutToLimit("ab😀c", 3), "ab😀");
  assert.equal(cutToLimit("abc", 3), "abc");
  assert.equal(cutToLimit("", 3), "");
});

test("bonusStep, the lab's example: resilience 47, five done, steps 1 and 5, gives 52 to 57", () => {
  const step = bonusStep({
    baseline: BASE,
    completions: done("resilience", 5),
    steps: STEPS,
    completedPrimaries: ["resilience"],
    primary: "resilience",
    score: scores,
  });
  assert.deepEqual(step, { dimension: "resilience", from: 52, to: 57 });
});

test("bonusStep at the cap: 98 gives 98 to 100, 100 gives 100 to 100", () => {
  const at = (n) =>
    bonusStep({
      baseline: { ...BASE, presence: n },
      completions: [],
      steps: STEPS,
      completedPrimaries: ["presence"],
      primary: "presence",
      score: scores,
    });
  assert.deepEqual(at(98), { dimension: "presence", from: 98, to: 100 });
  assert.deepEqual(at(100), { dimension: "presence", from: 100, to: 100 });
});

test("a second program starts where the first left, and its from leaves out only its own bonus", () => {
  const run1 = [...done("resilience", 12), ...done("presence", 8)];
  const run2 = [...done("expression", 15), ...done("resilience", 5)];
  const first = bonusStep({
    baseline: BASE,
    completions: run1,
    steps: STEPS,
    completedPrimaries: ["resilience"],
    primary: "resilience",
    score: scores,
  });
  const second = bonusStep({
    baseline: BASE,
    completions: [...run1, ...run2],
    steps: STEPS,
    completedPrimaries: ["resilience", "expression"],
    primary: "expression",
    score: scores,
  });
  assert.deepEqual(second, { dimension: "expression", from: 38 + 15, to: 38 + 15 + 5 });
  // The picture before run 2's bonus keeps run 1's bonus on resilience.
  const before = scores({ baseline: BASE, completions: [...run1, ...run2], steps: STEPS, completedPrimaries: ["resilience"] });
  assert.equal(before.resilience, 47 + 17 + 5);
  // Before run 2's first action, the scores are run 1's finished picture.
  const start2 = scores({ baseline: BASE, completions: run1, steps: STEPS, completedPrimaries: ["resilience"] });
  assert.equal(start2.resilience, first.to);
  assert.equal(start2.presence, 42 + 8);
  // The same program twice: only the last bonus is taken out.
  const twice = bonusStep({
    baseline: BASE,
    completions: [],
    steps: STEPS,
    completedPrimaries: ["resilience", "expression", "resilience"],
    primary: "resilience",
    score: scores,
  });
  assert.deepEqual(twice, { dimension: "resilience", from: 52, to: 57 });
});

test("programCompleteEvent picks this run's program_complete and nothing else", () => {
  const ev = (id, type, runId) => ({ id, type, runId, slot: type === "program_complete" ? 20 : 5, createdAt: "2026-12-01T00:00:00Z" });
  const pending = [ev("a", "stage_complete", "r1"), ev("b", "program_complete", "r2"), ev("c", "program_complete", "r1")];
  assert.equal(programCompleteEvent(pending, "r1"), "c");
  assert.equal(programCompleteEvent([ev("a", "stage_complete", "r1"), ev("b", "program_complete", "r2")], "r1"), null);
  assert.equal(programCompleteEvent([], "r1"), null);
});

test("priorRunCount: the run in hand and every earlier one", () => {
  assert.equal(priorRunCount(null, []), 0);
  assert.equal(priorRunCount({ id: "r2" }, [{ id: "r1" }]), 2);
  assert.equal(priorRunCount({ id: "r1" }, []), 1);
});

const program = (programId) => ({ programId, name: `P${programId}` });
const offered = (id) => ({ program: program(id), reason: `why ${id}` });
const label = (n) => `${n} to go`;
const ids = (rows) => rows.map((r) => r.program.programId);

test("nextChoice: no pick shows the recommended and lists the others in order", () => {
  const c = nextChoice({ recommended: offered(1), others: [offered(3), offered(5)], locked: [], pick: null, lockedLabel: label });
  assert.equal(c.shown?.program.programId, 1);
  assert.deepEqual(ids(c.rows), [3, 5]);
  assert.equal(c.showLink, true);
});

test("nextChoice: a pick shows it and lists the recommended first, then the rest, without it", () => {
  const c = nextChoice({ recommended: offered(1), others: [offered(3), offered(5), offered(6)], locked: [], pick: 5, lockedLabel: label });
  assert.equal(c.shown?.program.programId, 5);
  assert.deepEqual(ids(c.rows), [1, 3, 6]);
});

test("nextChoice: a pick the offer no longer holds shows the recommended", () => {
  const c = nextChoice({ recommended: offered(1), others: [offered(3)], locked: [], pick: 9, lockedLabel: label });
  assert.equal(c.shown?.program.programId, 1);
  assert.deepEqual(ids(c.rows), [3]);
});

test("nextChoice: nothing recommended shows nothing and lists no rows", () => {
  const c = nextChoice({ recommended: null, others: [], locked: [], pick: null, lockedLabel: label });
  assert.equal(c.shown, null);
  assert.deepEqual(c.rows, []);
  assert.equal(c.showLink, false);
});

test("nextChoice: locked rows keep their order and labels; the link stays for them alone", () => {
  const c = nextChoice({
    recommended: offered(1),
    others: [],
    locked: [{ program: program(7), toGo: 2 }, { program: program(4), toGo: 1 }],
    pick: null,
    lockedLabel: label,
  });
  assert.deepEqual(c.rows, []);
  assert.deepEqual(
    c.locked.map((l) => [l.program.programId, l.label]),
    [
      [7, "2 to go"],
      [4, "1 to go"],
    ],
  );
  assert.equal(c.showLink, true);
  const none = nextChoice({ recommended: offered(1), others: [], locked: [], pick: null, lockedLabel: label });
  assert.equal(none.showLink, false);
});

test("lockedLabel: one, else other with the count", () => {
  const copy = { one: "Unlocks after 1 more program", other: "Unlocks after {count} more programs" };
  assert.equal(lockedLabel(1, copy), "Unlocks after 1 more program");
  assert.equal(lockedLabel(2, copy), "Unlocks after 2 more programs");
});

// What the moment shows (fix round 1, finding 1): the scene, a wait while something is still loading, or the bare
// ground with Continue live once everything has settled and the scene still cannot be drawn.
const ALL = { loop: "ready", programsPending: false, configPending: false, run: true, program: true, dimensions: true, baseline: true, scores: true };

test("momentShows: everything there draws the scene", () => {
  assert.equal(momentShows(ALL), "scene");
});

test("momentShows: a pending loop, programs or config waits", () => {
  assert.equal(momentShows({ ...ALL, loop: "loading", run: false }), "waiting");
  assert.equal(momentShows({ ...ALL, programsPending: true, program: false }), "waiting");
  assert.equal(momentShows({ ...ALL, configPending: true, dimensions: false }), "waiting");
});

test("momentShows: settled with something missing is the ground with Continue live, never a wait", () => {
  assert.equal(momentShows({ ...ALL, program: false }), "ground");
  assert.equal(momentShows({ ...ALL, baseline: false }), "ground");
  assert.equal(momentShows({ ...ALL, scores: false }), "ground");
  assert.equal(momentShows({ ...ALL, run: false }), "ground");
  assert.equal(momentShows({ ...ALL, dimensions: false }), "ground");
});

test("momentShows: an error is the ground", () => {
  assert.equal(momentShows({ ...ALL, loop: "error", run: false, baseline: false, scores: false }), "ground");
  // Continue stays live on an error even while another query is still on its way.
  assert.equal(momentShows({ ...ALL, loop: "error", programsPending: true, run: false }), "ground");
});

test("startHoldLeft: back and the close are held while a start is pending, for at most 10 s (review 14, N2)", () => {
  assert.equal(START_HOLD_MS, 10_000);
  const t = 1_000_000;
  assert.equal(startHoldLeft(null, t), 0);
  assert.equal(startHoldLeft(t, t), 10_000);
  assert.equal(startHoldLeft(t, t + 4_000), 6_000);
  assert.equal(startHoldLeft(t, t + 9_999), 1);
  assert.equal(startHoldLeft(t, t + 10_000), 0);
  assert.equal(startHoldLeft(t, t + 60_000), 0);
  // A clock that went back reads as just started, never as more than the cap.
  assert.equal(startHoldLeft(t, t - 5_000), 10_000);
});

// Code review 16, I1 and m3: a start outlives the screen that began it. Its outcome goes to the store, and whichever
// next-program screen is showing reacts to it, only for the run and user it belongs to.
test("startStep: start, a second start refused while one is pending, settle, taken", () => {
  const from = { runId: "r1", userId: "u1" };
  const a = startStep(START_IDLE, { type: "start", at: 100, ...from });
  assert.deepEqual(a, { since: 100, from, outcome: null });
  assert.equal(startStep(a, { type: "start", at: 200, ...from }), a, "a second start while one is pending is refused");
  const failed = startStep(a, { type: "settle", outcome: { kind: "failed", message: "No" } });
  assert.deepEqual(failed, { since: null, from, outcome: { kind: "failed", message: "No" } });
  const landed = startStep(a, { type: "settle", outcome: { kind: "landed", runId: "r2" } });
  assert.deepEqual(landed.outcome, { kind: "landed", runId: "r2" });
  assert.equal(landed.since, null);
  assert.deepEqual(startStep(failed, { type: "taken" }), { since: null, from, outcome: null });
  // A settle with nothing pending (a reload in between) changes nothing.
  assert.equal(startStep(START_IDLE, { type: "settle", outcome: { kind: "landed", runId: "r2" } }), START_IDLE);
  // A new start once settled is allowed and clears the old outcome.
  assert.deepEqual(startStep(failed, { type: "start", at: 300, ...from }), { since: 300, from, outcome: null });
});

test("startReaction: the screen showing acts on the outcome; away, it waits; a stale one is dropped", () => {
  const from = { runId: "r1", userId: "u1" };
  const failed = { since: null, from, outcome: { kind: "failed", message: "No" } };
  const landed = { since: null, from, outcome: { kind: "landed", runId: "r2" } };
  const at = (o) => ({ active: true, userId: "u1", ready: true, run: { id: "r1", status: "completed" }, ...o });
  const loading = { ready: false, run: null };
  // Nothing settled yet, or still pending.
  assert.deepEqual(startReaction(START_IDLE, at()), { kind: "none" });
  assert.deepEqual(startReaction({ since: 5, from, outcome: null }, at()), { kind: "none" });
  // Away: any outcome waits for a screen.
  assert.deepEqual(startReaction(failed, at({ active: false })), { kind: "none" });
  assert.deepEqual(startReaction(landed, at({ active: false, run: { id: "r2", status: "active" } })), { kind: "none" });

  // A failure, on the run it was tried from: shown (a settle while showing, or a return).
  assert.deepEqual(startReaction(failed, at()), { kind: "fail", message: "No" });
  // m3: a failure from another run's end, or another user, is dropped.
  assert.deepEqual(startReaction(failed, at({ run: { id: "r9", status: "completed" } })), { kind: "drop" });
  assert.deepEqual(startReaction(failed, at({ userId: "u2" })), { kind: "drop" });
  assert.deepEqual(startReaction(failed, at({ userId: "u2", ...loading })), { kind: "drop" });
  // Review 16, m5: a loop not ready (loading, or an error with no run) is never a reason to drop: it waits.
  assert.deepEqual(startReaction(failed, at(loading)), { kind: "none" });
  assert.deepEqual(startReaction(failed, at({ ready: false, run: { id: "r1", status: "completed" } })), { kind: "none" });

  // Review 16, C1: a same-user landing goes to Today at once, a loading loop included (the new run's days and swaps
  // are not fetched yet when the settle lands).
  assert.deepEqual(startReaction(landed, at(loading)), { kind: "today" });
  assert.deepEqual(startReaction(landed, at({ run: { id: "r2", status: "active" } })), { kind: "today" });
  assert.deepEqual(startReaction(landed, at()), { kind: "today" }, "ready, still on the finished run");
  // Dropped only when the loop is ready on a third run, or on the new run already completed (a later end).
  assert.deepEqual(startReaction(landed, at({ run: { id: "r3", status: "active" } })), { kind: "drop" });
  assert.deepEqual(startReaction(landed, at({ run: { id: "r2", status: "completed" } })), { kind: "drop" });
  // Another user's landing is dropped.
  assert.deepEqual(startReaction(landed, at({ userId: "u2", run: { id: "r2", status: "active" } })), { kind: "drop" });
  assert.deepEqual(startReaction(landed, at({ userId: "u2", ...loading })), { kind: "drop" });
});
