// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/enrol-plan.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { EnrolError, planEnrolment } from "./enrol-plan.ts";

const ids = Array.from({ length: 30 }, (_, i) => `a${i + 1}`);
const seq = (profile, from = 0) => ({ programId: 2, profile, slots: ids.slice(from, from + 20).map((action) => ({ action, backup: "a29", alternate: "a30" })) });
const FREE = { loading: false, premium: false, programs: [], everPurchased: false };
const base = {
  programId: 2, living: "cohabitants", state: "strained", runs: [],
  programs: [{ programId: 2, name: "Program 2" }],
  sequences: [seq("canonical"), seq("drifting", 5), seq("ldr", 2)],
  actionIds: ids, entitlements: FREE,
};
const run = (programId, status) => ({ id: `r-${programId}-${status}`, programId, status });
const throws = (o, reason) => assert.throws(() => planEnrolment({ ...base, ...o }), (e) => e instanceof EnrolError && e.reason === reason);

test("planEnrolment: no living situation or state is no-profile", () => {
  throws({ living: null }, "no-profile");
  throws({ state: null }, "no-profile");
});
test("planEnrolment: an active run of this program is existing; of another, active-run", () => {
  assert.deepEqual(planEnrolment({ ...base, runs: [run(2, "active")] }), { kind: "existing" });
  throws({ runs: [run(3, "active")] }, "active-run");
});
test("planEnrolment: a completed run of this program is already-done", () => throws({ runs: [run(2, "completed")] }, "already-done"));
test("planEnrolment: a second program needs access: locked, or store-pending while loading", () => {
  throws({ runs: [run(3, "completed")] }, "locked");
  throws({ runs: [run(3, "completed")], entitlements: { ...FREE, loading: true } }, "store-pending");
  assert.equal(planEnrolment({ ...base, runs: [run(3, "completed")], entitlements: { ...FREE, premium: true } }).kind, "insert");
});
test("planEnrolment: an unknown program is no-program", () => throws({ programId: 9 }, "no-program"));
test("planEnrolment: the first program inserts the canonical sequence", () => {
  assert.deepEqual(planEnrolment(base), { kind: "insert", profile: "canonical", sequence: ids.slice(0, 20), programName: "Program 2" });
});
test("planEnrolment: ldr and drifting take ldr-drifting when it exists, and fall back to ldr", () => {
  const p = planEnrolment({ ...base, living: "ldr", state: "drifting", sequences: [...base.sequences, seq("ldr-drifting", 7)] });
  assert.equal(p.profile, "ldr-drifting");
  assert.equal(p.sequence[0], "a8");
  assert.equal(planEnrolment({ ...base, living: "ldr", state: "drifting" }).profile, "ldr");
});
test("planEnrolment: a sequence of 19, a repeated id and an unknown id each throw bad-sequence", () => {
  const nineteen = { ...seq("canonical"), slots: seq("canonical").slots.slice(0, 19) };
  throws({ sequences: [nineteen] }, "bad-sequence");
  const repeated = seq("canonical");
  repeated.slots[19] = { ...repeated.slots[19], action: "a1" };
  throws({ sequences: [repeated] }, "bad-sequence");
  const unknown = seq("canonical");
  unknown.slots[5] = { ...unknown.slots[5], action: "zz" };
  throws({ sequences: [unknown] }, "bad-sequence");
  throws({ sequences: [] }, "bad-sequence");
});
