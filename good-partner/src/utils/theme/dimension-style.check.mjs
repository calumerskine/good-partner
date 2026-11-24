import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveDimension } from "./dimension-style.ts";

test("each dimension resolves to its own family and glyph", () => {
  assert.deepEqual(resolveDimension("presence"), { family: "presence", glyph: "leaf", known: true });
  assert.deepEqual(resolveDimension("expression"), { family: "expression", glyph: "heart", known: true });
  assert.deepEqual(resolveDimension("initiative"), { family: "initiative", glyph: "lightning", known: true });
  assert.deepEqual(resolveDimension("resilience"), { family: "resilience", glyph: "shield", known: true });
  assert.deepEqual(resolveDimension("curiosity"), { family: "curiosity", glyph: "compass", known: true });
  assert.deepEqual(resolveDimension("reliability"), { family: "reliability", glyph: "anchor", known: true });
});

test("anything else is a neutral token, never a crash", () => {
  // "action" is a family, not a dimension.
  for (const id of ["vibes", "", undefined, null, "action"])
    assert.deepEqual(resolveDimension(id), { family: "neutral", glyph: "circle", known: false });
});

test("inherited object keys are not dimensions", () => {
  for (const id of ["toString", "constructor", "__proto__", "hasOwnProperty"])
    assert.deepEqual(resolveDimension(id), { family: "neutral", glyph: "circle", known: false });
});
