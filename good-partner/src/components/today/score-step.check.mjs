// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/today/score-step.check.mjs
// The score's step on Done (07 §5.4).
import assert from "node:assert/strict";
import { test } from "node:test";
import { stepFor } from "./score-step.ts";

test("one step per action on the dimension, from where the run started", () => {
  assert.deepEqual(stepFor({ start: 42, perAction: 1, doneInRun: 1 }), {
    from: 42,
    to: 43,
  });
  assert.deepEqual(stepFor({ start: 42, perAction: 1, doneInRun: 3 }), {
    from: 44,
    to: 45,
  });
  assert.deepEqual(stepFor({ start: 42, perAction: 2, doneInRun: 2 }), {
    from: 44,
    to: 46,
  });
});

test("capped at 100", () => {
  assert.deepEqual(stepFor({ start: 99, perAction: 1, doneInRun: 2 }), {
    from: 100,
    to: 100,
  });
  assert.deepEqual(stepFor({ start: 100, perAction: 1, doneInRun: 1 }), {
    from: 100,
    to: 100,
  });
});
