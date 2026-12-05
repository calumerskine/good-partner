// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/scores.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { gains, lowest, scores, strongest } from "./scores.ts";
import { DIMS6, ORDER, SC } from "./fixtures.mjs";

test("scores: one step per action, a bonus on completion, a ceiling at 100", () => {
  const baseline = { presence: 42, resilience: 98 };
  const completions = [{ dimension: "presence" }, { dimension: "resilience" }, { dimension: "resilience" }, { dimension: "resilience" }];
  const steps = { perAction: 1, completionBonus: 5 };
  assert.deepEqual(scores({ baseline, completions, steps, completedPrimaries: [] }), { presence: 43, resilience: 100 });
  assert.equal(scores({ baseline, completions: [], steps, completedPrimaries: ["presence"] }).presence, 47);
});
test("the strength named first is never the dimension the program works on", () => {
  assert.equal(strongest(SC, DIMS6), "reliability");
  assert.equal(strongest(SC, DIMS6, "reliability"), "presence");
  // A flat profile: the first dimension in order, skipping the program's own.
  const flat = Object.fromEntries(DIMS6.map((d) => [d, 50]));
  assert.equal(strongest(flat, DIMS6, "presence"), "expression");
});
test("gains: what a score has grown by since the quiz, and nothing at zero", () => {
  const baseline = { presence: 61, expression: 57, resilience: 38 };
  assert.deepEqual(gains({ presence: 61, expression: 60, resilience: 55 }, baseline), { expression: 3, resilience: 17 });
  assert.deepEqual(gains(baseline, baseline), {}); // a new user: no gain is shown anywhere
});
test("lowest and strongest: nothing scored is null", () => {
  assert.equal(lowest({}, ORDER), null);
  assert.equal(strongest({}, ORDER), null);
  assert.equal(lowest({ curiosity: 20, presence: 20 }, ORDER), "presence"); // a tie goes to the config order
});
