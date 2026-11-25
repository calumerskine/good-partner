import assert from "node:assert/strict";
import test from "node:test";
import { LINE_MAX, lineDraftKey, linesLeft, lineToSave } from "./line.ts";

test("the line is 140 characters and the counter shows in the last 20", () => {
  assert.equal(LINE_MAX, 140);
  assert.equal(linesLeft("a".repeat(119)), null);
  assert.equal(linesLeft("a".repeat(120)), 20);
  assert.equal(linesLeft("a".repeat(139)), 1);
  assert.equal(linesLeft("a".repeat(140)), 0);
  assert.equal(linesLeft(""), null);
});

test("a line saves trimmed; an empty one is no line", () => {
  assert.equal(lineToSave("  felt good \n"), "felt good");
  assert.equal(lineToSave("   "), null);
  assert.equal(lineToSave(""), null);
  assert.equal(lineToSave("a".repeat(200)).length, 140);
});

test("the draft key is per user, program and day", () => {
  assert.equal(lineDraftKey("u1", 3, 7), "line:u1:3:7");
});
