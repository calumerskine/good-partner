// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/paywall/outcome.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { entitlementKeys, gainedAccess, purchaseOutcome } from "./outcome.ts";

test("code 1 or userCancelled is cancelled", () => {
  assert.equal(purchaseOutcome({ code: "1" }), "cancelled");
  assert.equal(purchaseOutcome({ code: "2", userCancelled: true }), "cancelled");
});
test("code 20 is pending; code 6 is owned", () => {
  assert.equal(purchaseOutcome({ code: "20" }), "pending");
  assert.equal(purchaseOutcome({ code: "6" }), "owned");
});
test("network, store problem, a plain Error and nothing are failed", () => {
  assert.equal(purchaseOutcome({ code: "10" }), "failed");
  assert.equal(purchaseOutcome({ code: "2" }), "failed");
  assert.equal(purchaseOutcome(new Error("boom")), "failed");
  assert.equal(purchaseOutcome(undefined), "failed");
  assert.equal(purchaseOutcome({ code: "15", userCancelled: false }), "failed");
});
test("entitlement keys", () => {
  assert.deepEqual(entitlementKeys({ premium: true, programs: [3] }), ["premium", "program_3"]);
  assert.deepEqual(entitlementKeys({ premium: false, programs: [] }), []);
});
test("gainedAccess: a new premium or a new program is a gain", () => {
  assert.equal(gainedAccess([], ["premium"]), true);
  assert.equal(gainedAccess(["program_2"], ["program_2", "program_5"]), true);
});
test("gainedAccess: the same set, an unrelated key and a lost key are not", () => {
  assert.equal(gainedAccess(["premium"], ["premium"]), false);
  assert.equal(gainedAccess([], ["something_else"]), false);
  assert.equal(gainedAccess(["premium", "program_2"], ["program_2"]), false);
});

test("gainedTarget: a log-in before buy is 'held' only when the keys it brought cover what was pressed (review 18 M4)", async () => {
  const { gainedTarget } = await import("./outcome.ts");
  // Once bought program 3; the launch log-in failed; program 4's one-shot is pressed: the log-in brings program_3.
  assert.equal(gainedTarget([], ["program_3"], { kind: "oneShot", programId: 4 }), false);
  assert.equal(gainedTarget([], ["program_4"], { kind: "oneShot", programId: 4 }), true);
  assert.equal(gainedTarget([], ["premium"], { kind: "oneShot", programId: 4 }), true);
  for (const kind of ["annual", "monthly", "upgrade"]) {
    assert.equal(gainedTarget([], ["premium"], { kind }), true);
    assert.equal(gainedTarget([], ["program_3"], { kind }), false);
    assert.equal(gainedTarget(["premium"], ["premium"], { kind }), false);
  }
});
