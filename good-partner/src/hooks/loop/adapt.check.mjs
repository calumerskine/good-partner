// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/loop/adapt.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { instantToWall, keyOfStamp, pickRun, stampForKey, toDayRows, toLoopRun, toSettings, toShape, wallToInstant } from "./adapt.ts";

// The zone is read lazily by Date, so setting it here, before any test runs, is enough.
process.env.TZ = "Europe/London";

const wall = (iso) => Date.parse(iso + ":00Z");
const iso = (ms) => new Date(ms).toISOString().slice(0, 16);

test("adapt 1: a winter instant reads as the same wall time and writes back the same instant", () => {
  const w = instantToWall("2026-12-02T10:15:00.000Z");
  assert.equal(iso(w), "2026-12-02T10:15");
  assert.equal(wallToInstant(w), "2026-12-02T10:15:00.000Z");
});
test("adapt 2: a summer instant reads an hour on and writes back the same instant", () => {
  const w = instantToWall("2027-07-01T08:00:00.000Z");
  assert.equal(iso(w), "2027-07-01T09:00");
  assert.equal(wallToInstant(w), "2027-07-01T08:00:00.000Z");
});
test("adapt 3: a reminder at 18:30 on the day the clocks go forward is stored 17:30Z and reads back 18:30", () => {
  const at = wallToInstant(wall("2027-03-28T18:30"));
  assert.equal(at, "2027-03-28T17:30:00.000Z");
  assert.equal(iso(instantToWall(at)), "2027-03-28T18:30");
});
test("adapt 4: a wall time in the spring gap round-trips within an hour, never a day", () => {
  const back = instantToWall(wallToInstant(wall("2027-03-28T01:30")));
  assert.equal(iso(back), "2027-03-28T02:30");
});
test("adapt 5: an ambiguous autumn wall time takes the earlier instant and reads back the same", () => {
  const at = wallToInstant(wall("2027-10-31T01:30"));
  assert.equal(at, "2027-10-31T00:30:00.000Z");
  assert.equal(iso(instantToWall(at)), "2027-10-31T01:30");
});
test("adapt 6: a day key crosses the stamp column and comes back the same", () => {
  for (const k of ["2027-03-27", "2027-03-28", "2027-03-29", "2027-10-31", "2026-12-31"]) assert.equal(keyOfStamp(stampForKey(k)), k);
  assert.equal(keyOfStamp(null), null);
});
test("adapt 7: toSettings takes the defaults with no profile and the profile's times when there is one", () => {
  const d = { morning: "09:00", evening: "20:00" };
  assert.deepEqual(toSettings(null, d), { morning: "09:00", evening: "20:00", morningChangedOn: null });
  assert.deepEqual(toSettings({ morningTime: "07:30", eveningTime: "21:15", morningTimeChangedOn: "2026-12-03" }, d), {
    morning: "07:30",
    evening: "21:15",
    morningChangedOn: "2026-12-03",
  });
});
test("adapt 8: toDayRows keys by day and converts instants; toLoopRun sorts, maps and holds a placeholder", () => {
  const rows = toDayRows([
    { runId: "r", dayKey: "2026-12-02", state: "active", slot: 2, remindAt: "2026-12-02T18:30:00.000Z", onItAt: "2026-12-02T10:15:00.000Z", closedBy: null, oneMore: false },
    { runId: "r", dayKey: "2026-12-03", state: "closed", slot: 3, remindAt: null, onItAt: null, closedBy: "user", oneMore: true },
  ]);
  assert.deepEqual(rows["2026-12-02"], { state: "active", remindAt: wall("2026-12-02T18:30"), onItAt: wall("2026-12-02T10:15"), oneMore: false });
  assert.deepEqual(rows["2026-12-03"], { state: "closed", remindAt: null, onItAt: null, oneMore: true });

  const run = { id: "r", programId: 2, programName: "P", profile: "canonical", sequence: ["a1", "gone", ...Array.from({ length: 18 }, (_, i) => `a${i + 3}`)], status: "active", enrolledOn: "2026-12-01", enrolledAt: "", completedAt: null };
  const actions = { a1: { actionId: "a1", intensity: "moderate", feedbackType: "feeling", dimension: "curiosity" } };
  const c = (slot, runId = "r", dimension = "presence") => ({ id: `c${slot}${runId}`, runId, slot, actionId: "x", dimension, dayKey: `2026-12-0${slot + 1}`, pulledForward: false, feedback: null, note: null, celebrationLine: null, completedAt: "" });
  const lr = toLoopRun(run, [c(2, "r", "initiative"), c(1, "other"), c(1)], actions, "expression");
  assert.deepEqual(lr.completions.map((x) => x.slot), [1, 2]);
  assert.deepEqual(lr.completions[0], { slot: 1, dayKey: "2026-12-02", dimension: "presence" });
  assert.deepEqual(lr.sequence[0], { id: "a1", intensity: "moderate", feedbackType: "feeling", dimension: "curiosity" });
  assert.deepEqual(lr.sequence[1], { id: "gone", intensity: "easy", feedbackType: "reaction", dimension: "initiative" });
  assert.equal(lr.sequence[2].dimension, "expression");
  assert.equal(lr.enrolledOn, "2026-12-01");
  assert.equal(lr.programId, 2);
});
test("adapt 9: pickRun: active wins; else the latest completed; history oldest first; abandoned in neither", () => {
  const r = (id, status) => ({ id, status });
  const a = pickRun([r("c1", "completed"), r("a", "active"), r("c2", "completed"), r("x", "abandoned")]);
  assert.equal(a.inHand.id, "a");
  assert.deepEqual(a.history.map((x) => x.id), ["c1", "c2"]);
  const b = pickRun([r("c1", "completed"), r("x", "abandoned"), r("c2", "completed")]);
  assert.equal(b.inHand.id, "c2");
  assert.deepEqual(b.history.map((x) => x.id), ["c1"]);
  assert.deepEqual(pickRun([r("x", "abandoned")]), { inHand: null, history: [] });
});
test("adapt 10: toShape maps the six fields", () => {
  assert.deepEqual(
    toShape({ programId: 3, name: "n", primaryDimension: "presence", supportingDimension: "curiosity", eligibilityCriteria: ["thriving"], minCompletedPrograms: 1, nextPrograms: [], reasonInDifficulty: "why", stages: [] }),
    { id: 3, primary: "presence", supporting: "curiosity", eligibility: ["thriving"], minCompleted: 1, reason: "why" },
  );
});
