// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/scoring/weakest.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { weakestTwo } from "./weakest.ts";

const DIMENSIONS = [
  { id: "presence", name: "Presence" },
  { id: "expression", name: "Expression" },
  { id: "initiative", name: "Initiative" },
  { id: "resilience", name: "Resilience" },
];

test("returns the two lowest scores, weakest first", () => {
  const out = weakestTwo(
    { presence: 80, expression: 40, initiative: 90, resilience: 55 },
    DIMENSIONS,
  );
  assert.deepEqual(out.map((d) => d.id), ["expression", "resilience"]);
  assert.equal(out[0].name, "Expression");
  assert.equal(out[0].score, 40);
});

test("a dimension missing from the score map counts as 0, not dropped", () => {
  // A half-written profile must still name a weakest dimension — the bridge's
  // whole sentence is built on out[0].
  const out = weakestTwo({ presence: 80, expression: 40 }, DIMENSIONS);
  assert.equal(out.length, 2);
  assert.equal(out[0].score, 0);
  assert.ok(["initiative", "resilience"].includes(out[0].id));
});

test("ties break deterministically by config order", () => {
  const scores = { presence: 50, expression: 50, initiative: 50, resilience: 50 };
  const a = weakestTwo(scores, DIMENSIONS);
  const b = weakestTwo(scores, DIMENSIONS);
  assert.deepEqual(a.map((d) => d.id), b.map((d) => d.id));
  assert.deepEqual(a.map((d) => d.id), ["presence", "expression"]);
});

test("fewer than two dimensions returns what exists rather than throwing", () => {
  assert.equal(weakestTwo({ presence: 10 }, DIMENSIONS.slice(0, 1)).length, 1);
  assert.equal(weakestTwo({}, []).length, 0);
});
