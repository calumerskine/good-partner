import assert from "node:assert/strict";
import { test } from "node:test";
import { allowHaptic } from "./haptic-gap.ts";

test("a second haptic inside 80 ms is dropped", () => {
  assert.equal(allowHaptic(1070, 1000, false), false);
});

test("at 80 ms it fires", () => {
  assert.equal(allowHaptic(1080, 1000, false), true);
});

test("a ladder step is forced through", () => {
  assert.equal(allowHaptic(1010, 1000, true), true);
});
