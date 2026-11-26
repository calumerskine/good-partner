import assert from "node:assert/strict";
import test from "node:test";
import { LINE_MAX, lineDraftKey, linesLeft, lineStartText, lineToSave } from "./line.ts";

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

test("a draft that saves to the saved line is stale; a different one wins", () => {
  assert.deepEqual(lineStartText(null, "kept it"), { text: "kept it", clearDraft: false });
  assert.deepEqual(lineStartText(null, null), { text: "", clearDraft: false });
  assert.deepEqual(lineStartText("  kept it \n", "kept it"), { text: "kept it", clearDraft: true });
  assert.deepEqual(lineStartText("a".repeat(150), "a".repeat(140)), {
    text: "a".repeat(140),
    clearDraft: true,
  });
  assert.deepEqual(lineStartText("   ", null), { text: "", clearDraft: true });
  // The line moved on elsewhere: the draft is work in progress, so it stays.
  assert.deepEqual(lineStartText("old draft", "newer line"), {
    text: "old draft",
    clearDraft: false,
  });
  assert.deepEqual(lineStartText("new words", null), { text: "new words", clearDraft: false });
});
