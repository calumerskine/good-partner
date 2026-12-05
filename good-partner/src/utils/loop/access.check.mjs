// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/access.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { canStart, resolveAccess } from "./access.ts";
import { ent } from "./fixtures.mjs";

test("access: stage 1 is open, action 6 needs an entitlement, unknown is its own answer", () => {
  const acc = (slot, e) => resolveAccess({ slot, programId: 2, entitlements: ent(e) });
  assert.equal(acc(5, { loading: true }), "open");
  assert.equal(acc(6, { loading: true }), "pending");
  assert.equal(acc(6, {}), "locked");
  assert.equal(acc(6, { premium: true }), "open");
  assert.equal(acc(6, { programs: [2] }), "open");
  assert.equal(acc(6, { programs: [3] }), "locked");
});

test("starting a program: the first is free, a later one needs the subscription or that program", () => {
  const free = ent();
  const start = (priorRuns, e) => canStart({ programId: 3, priorRuns, entitlements: ent(e) });
  assert.equal(canStart({ programId: 3, priorRuns: 0, entitlements: free }), "open");
  assert.equal(start(0, { loading: true }), "open"); // nothing to wait for
  assert.equal(canStart({ programId: 3, priorRuns: 1, entitlements: free }), "locked");
  assert.equal(start(1, { premium: true }), "open");
  assert.equal(start(1, { programs: [3] }), "open");
  assert.equal(start(1, { programs: [2] }), "locked"); // the finished one does not open the next
  assert.equal(start(1, { loading: true }), "pending");
});
