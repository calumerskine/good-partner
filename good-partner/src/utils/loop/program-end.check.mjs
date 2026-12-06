// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/program-end.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { programEndStep, repeats } from "./program-end.ts";
import { ent } from "./fixtures.mjs";

const NONE = { sealed: false, opened: false };

test("after action 20: the moment, the letter if one waits, then what comes next by entitlement", () => {
  const sub = ent({ premium: true });
  const step = (o, e) => programEndStep({ momentSeen: true, letter: NONE, completedIds: [2], ...o, entitlements: e ? ent(e) : sub });
  assert.deepEqual(programEndStep({ momentSeen: false, letter: { sealed: true, opened: false }, entitlements: sub, completedIds: [] }), { step: "moment" });
  assert.deepEqual(step({ letter: { sealed: true, opened: false } }), { step: "letter" });
  assert.deepEqual(step({ letter: { sealed: true, opened: true } }), { step: "choose" }); // opened once, never again
  assert.deepEqual(step({ letter: NONE }), { step: "choose" }); // skipped: nothing to open
  assert.deepEqual(step({}, { programs: [2] }), { step: "upgrade" }); // bought the finished one on its own
  assert.deepEqual(step({}, { premium: false, programs: [] }), { step: "upgrade" }); // a lapsed subscriber
  assert.deepEqual(step({}, { programs: [2, 7] }), { step: "start", programId: 7 }); // bought the next one already
  assert.deepEqual(step({}, { loading: true }), { step: "pending" });
  assert.deepEqual(step({ letter: { sealed: true, opened: false } }, { loading: true }), { step: "letter" }); // the letter needs no store
});
test("repeats: how much of a program was already done", () => {
  assert.equal(repeats(["1", "2", "3", "4"], ["2", "4", "9"]), 2);
  assert.equal(repeats(["1", "2"], []), 0);
});
