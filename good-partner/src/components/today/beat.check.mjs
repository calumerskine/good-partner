// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/today/beat.check.mjs
// The beat of Did it's cue table (07 §5.2, with the features-a review's fixes).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  beatCues,
  contactAt,
  feedbackAt,
  shiftFromContact,
  skipTo,
} from "./beat.ts";

const row = (c) => [c.id, c.at, c.ms, c.haptic];

test("full is the table, row by row", () => {
  assert.deepEqual(beatCues("full").map(row), [
    ["lift", 0, 90, null],
    ["slam", 110, 0, "thud"],
    ["hold", 110, 70, null],
    ["dip", 110, 240, null],
    ["check", 180, 360, null],
    ["ring", 260, 420, null],
    ["burst", 260, 840, "success"],
    ["tile", 340, 420, "tap"],
    ["line", 560, 300, null],
    ["title", 620, 260, null],
    ["settled", 1200, 0, null],
    ["feedback", 1200, 300, null],
  ]);
});

test("short: no ring or burst, the line at 300, the tile at 240, the Feedback at 600, thud and tap only", () => {
  const c = beatCues("short");
  const ids = c.map((x) => x.id);
  assert.ok(!ids.includes("ring") && !ids.includes("burst"));
  assert.equal(c.find((x) => x.id === "line").at, 300);
  assert.equal(c.find((x) => x.id === "tile").at, 240);
  assert.equal(c.find((x) => x.id === "feedback").at, 600);
  assert.deepEqual(c.map((x) => x.haptic).filter(Boolean), ["thud", "tap"]);
});

test("reduced: slam, settled and the Feedback at 400, success only", () => {
  const c = beatCues("reduced");
  assert.deepEqual(
    c.map((x) => x.id),
    ["slam", "settled", "feedback"],
  );
  assert.equal(c.find((x) => x.id === "feedback").at, 400);
  assert.deepEqual(c.map((x) => x.haptic).filter(Boolean), ["success"]);
});

test("full's haptics are thud, success, tap", () => {
  assert.deepEqual(
    beatCues("full")
      .map((x) => x.haptic)
      .filter(Boolean),
    ["thud", "success", "tap"],
  );
});

test("ordered by at; feedbackAt matches the table", () => {
  for (const form of ["full", "short", "reduced"]) {
    const c = beatCues(form);
    for (let i = 1; i < c.length; i++)
      assert.ok(c[i - 1].at <= c[i].at, `${form} ${c[i].id}`);
    assert.equal(c.find((x) => x.id === "feedback").at, feedbackAt(form));
  }
});

test("in full every cue ends by 1200; in every form every cue starts before the Feedback", () => {
  for (const c of beatCues("full"))
    if (c.id !== "feedback") assert.ok(c.at + c.ms <= 1200, c.id);
  for (const form of ["full", "short", "reduced"]) {
    const cues = beatCues(form);
    const fb = feedbackAt(form);
    for (const c of cues) {
      if (c.id === "feedback") continue;
      if (c.id === "settled") assert.ok(c.at <= fb, `${form} settled`);
      else assert.ok(c.at < fb, `${form} ${c.id}`);
    }
  }
});

test("any two haptics are at least 80 ms apart", () => {
  for (const form of ["full", "short", "reduced"]) {
    const at = beatCues(form)
      .filter((c) => c.haptic)
      .map((c) => c.at);
    for (let i = 1; i < at.length; i++)
      assert.ok(at[i] - at[i - 1] >= 80, form);
  }
});

test("the contact and the shift", () => {
  assert.equal(contactAt(40), 110);
  assert.equal(contactAt(400), 420);
  const moved = shiftFromContact(beatCues("full"), 420);
  assert.equal(moved.find((c) => c.id === "lift").at, 0);
  assert.equal(moved.find((c) => c.id === "feedback").at, 1510);
});

test("a tap at 300 fires every cue and drops the tap at 340", () => {
  const cues = beatCues("full");
  const r = skipTo(cues, 300);
  assert.equal(r.fire.length, cues.length);
  assert.deepEqual(r.drop.map(row), [["tile", 340, 420, "tap"]]);
});
