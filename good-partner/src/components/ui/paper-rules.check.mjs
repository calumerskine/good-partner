// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/paper-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { LETTER, LINED, ruleOffsets } from "./paper-rules.ts";

test("the lined field rules every 33 from 31, as many as the box holds", () => {
  // The page field's 236 less its 2 px border on each side: 232 inside.
  assert.deepEqual(ruleOffsets(232, LINED.first, LINED.every), [31, 64, 97, 130, 163, 196, 229]);
  // The sheet's note field: 104 less the border.
  assert.deepEqual(ruleOffsets(100, LINED.first, LINED.every), [31, 64, 97]);
});

test("a rule that would be cut by the bottom is not drawn", () => {
  assert.deepEqual(ruleOffsets(32, 31, 33), []);
  assert.deepEqual(ruleOffsets(33, 31, 33), [31]);
  assert.deepEqual(ruleOffsets(0, 31, 33), []);
});

test("the letter rules every 34 from 12", () => {
  assert.deepEqual(ruleOffsets(180, LETTER.first, LETTER.every), [12, 46, 80, 114, 148]);
});

test("a non-positive step draws nothing rather than looping", () => {
  assert.deepEqual(ruleOffsets(100, 0, 0), []);
});
