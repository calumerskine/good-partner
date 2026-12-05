// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/loop/derive-loop.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveLoop } from "./derive-loop.ts";
import { addDays } from "../../utils/loop/time.ts";

// The zone is read lazily by Date, so setting it here, before any test runs, is enough.
process.env.TZ = "Europe/London";

const DIMS = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];
const BASE = { presence: 42, expression: 38, initiative: 51, resilience: 60, curiosity: 55, reliability: 47 };
const wall = (iso) => Date.parse(iso + ":00Z");
const ids = (p) => Array.from({ length: 20 }, (_, i) => `p${p}a${i + 1}`);
const actions = {};
for (const p of [1, 2]) ids(p).forEach((id, i) => (actions[id] = { actionId: id, title: id, intensity: "easy", feedbackType: "reaction", dimension: DIMS[i % 6] }));
const program = (id, primary) => ({ programId: id, name: `P${id}`, primaryDimension: primary, supportingDimension: "curiosity", eligibilityCriteria: ["thriving", "drifting", "strained"], minCompletedPrograms: 0, nextPrograms: [], reasonInDifficulty: null, stages: [] });
const programs = [program(1, "presence"), program(2, "expression")];
const profile = (o = {}) => ({ id: "u", baselineScores: BASE, morningTime: "09:00", eveningTime: "20:00", morningTimeChangedOn: null, ...o });
const run = (id, programId, o = {}) => ({ id, programId, programName: `P${programId}`, profile: "canonical", sequence: ids(programId), status: "active", enrolledOn: "2026-12-01", enrolledAt: "", completedAt: null, ...o });
/** `n` completions of a run, one a day from `from`, as the database writes them. */
const done = (runId, programId, n, from) =>
  Array.from({ length: n }, (_, i) => ({ id: `${runId}-${i + 1}`, runId, slot: i + 1, actionId: ids(programId)[i], dimension: actions[ids(programId)[i]].dimension, dayKey: addDays(from, i), pulledForward: false, feedback: null, note: null, celebrationLine: null, completedAt: `${addDays(from, i)}T10:00:00.000Z` }));
const ent = (o = {}) => ({ loading: false, premium: false, programs: [], everPurchased: false, ...o });
const inputs = (o = {}) => ({ now: wall("2026-12-02T10:15"), profile: profile(), runs: [], completions: [], days: [], swaps: [], programs, actions, steps: { perAction: 2, completionBonus: 5 }, weeklyTarget: 5, defaults: { morning: "09:00", evening: "20:00" }, entitlements: ent(), ...o });

test("derive: no runs gives no-program, no position, the baseline as the scores", () => {
  const l = deriveLoop(inputs());
  assert.equal(l.view.kind, "no-program");
  assert.equal(l.position, null);
  assert.deepEqual(l.scores, BASE);
  assert.equal(l.run, null);
  assert.equal(l.contentError, false);
});
test("derive: a null baseline gives null scores and startScores", () => {
  const l = deriveLoop(inputs({ profile: profile({ baselineScores: null }) }));
  assert.equal(l.scores, null);
  assert.equal(l.startScores, null);
});
test("derive: loading entitlements give pending before a locked slot", () => {
  const l = deriveLoop(inputs({ now: wall("2026-12-06T10:15"), runs: [run("r", 1)], completions: done("r", 1, 5, "2026-12-01"), entitlements: ent({ loading: true }) }));
  assert.equal(l.view.kind, "pending");
  assert.equal(l.access(6), "pending");
  const free = deriveLoop(inputs({ now: wall("2026-12-06T10:15"), runs: [run("r", 1)], completions: done("r", 1, 5, "2026-12-01") }));
  assert.deepEqual(free.view, { kind: "locked", slot: 6, doneSlot: 5 });
});
test("derive: scores add perAction per completion and completionBonus per completed run's primary", () => {
  const c = done("r", 1, 20, "2026-11-01");
  const l = deriveLoop(inputs({ runs: [run("r", 1, { status: "completed", enrolledOn: "2026-11-01" })], completions: c }));
  const want = {};
  for (const d of DIMS) want[d] = Math.min(100, BASE[d] + 2 * c.filter((x) => x.dimension === d).length + (d === "presence" ? 5 : 0));
  assert.deepEqual(l.scores, want);
});
test("derive: a second run beside a finished one reads its own Card 3, not complete", () => {
  const first = done("r1", 1, 20, "2026-11-01");
  const second = done("r2", 2, 2, "2026-12-01");
  // Every run's, in time order, as fetchCompletions returns them.
  const all = [...first, ...second].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const l = deriveLoop(inputs({
    now: wall("2026-12-03T10:15"),
    runs: [run("r1", 1, { status: "completed", enrolledOn: "2026-11-01" }), run("r2", 2, { enrolledOn: "2026-12-01" })],
    completions: all,
    entitlements: ent({ premium: true }),
  }));
  assert.deepEqual(l.view, { kind: "card", slot: 3, state: "waiting", remindAt: null, carried: false, pulled: false });
  assert.equal(l.run.id, "r2");
  assert.equal(l.run.completions.length, 2);
  assert.equal(l.history.length, 1);
  assert.deepEqual(l.history[0].completions.map((c) => c.slot), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.deepEqual(l.history[0].swaps, []);
  // Where this run started: the first run's final scores.
  const firstOnly = deriveLoop(inputs({ runs: [run("r1", 1, { status: "completed", enrolledOn: "2026-11-01" })], completions: first }));
  assert.deepEqual(l.startScores, firstOnly.scores);
});
test("derive: completions out of slot order are put in slot order on the run", () => {
  const c = done("r", 1, 3, "2026-11-28").reverse();
  const l = deriveLoop(inputs({ runs: [run("r", 1, { enrolledOn: "2026-11-28" })], completions: c }));
  assert.deepEqual(l.run.completions.map((x) => x.slot), [1, 2, 3]);
});
test("derive: a sequence of 19 gives a content error, not a throw", () => {
  const short = run("r", 1, { sequence: ids(1).slice(0, 19) });
  const l = deriveLoop(inputs({ runs: [short], completions: done("r", 1, 1, "2026-12-01") }));
  assert.equal(l.contentError, true);
  assert.equal(l.view.kind, "pending");
  assert.equal(l.position, null);
});
test("derive: an action the CMS lacks is null; the view still derives", () => {
  const r = run("r", 1, { sequence: ["missing", ...ids(1).slice(1)] });
  const l = deriveLoop(inputs({ runs: [r] }));
  assert.equal(l.action(1), null);
  assert.equal(l.action(2).actionId, "p1a2");
  assert.equal(l.view.kind, "card");
});
test("derive: today's row is read by the day key, else Waiting", () => {
  const r = run("r", 1);
  const days = [{ runId: "r", dayKey: "2026-12-02", state: "active", slot: 2, remindAt: "2026-12-02T18:30:00.000Z", onItAt: "2026-12-02T10:15:00.000Z", closedBy: null, oneMore: false }];
  const l = deriveLoop(inputs({ runs: [r], completions: done("r", 1, 1, "2026-12-01"), days }));
  assert.equal(l.row.state, "active");
  assert.equal(l.row.remindAt, wall("2026-12-02T18:30"));
  assert.equal(l.view.state, "active");
  assert.equal(deriveLoop(inputs({ runs: [r] })).row.state, "waiting");
});
