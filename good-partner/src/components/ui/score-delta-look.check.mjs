// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/score-delta-look.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { deltaFigure, deltaLook } from "./score-delta-look.ts";

test("without play the whole delta rests", () => {
  assert.deepEqual(deltaLook(undefined, false), { arrow: true, to: "rest" });
  assert.deepEqual(deltaLook(undefined, true), { arrow: true, to: "rest" });
});

test("play false shows the name and from only", () => {
  assert.deepEqual(deltaLook(false, false), { arrow: false, to: "hidden" });
  assert.deepEqual(deltaLook(false, true), { arrow: false, to: "hidden" });
});

test("play true lands the new score, or shows it at once under Reduce Motion", () => {
  assert.deepEqual(deltaLook(true, false), { arrow: true, to: "lands" });
  assert.deepEqual(deltaLook(true, true), { arrow: true, to: "rest" });
});

test("a figure is a whole number", () => {
  assert.equal(deltaFigure(54), "54");
  assert.equal(deltaFigure(55.6), "56");
  assert.equal(deltaFigure(0), "0");
});
