// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/later-options.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { laterOptions, typedLater } from "./later-options.ts";
import { at, S } from "./fixtures.mjs";

test("later today: a choice is hidden once its time has passed or falls after the next morning", () => {
  const sheet = { thisEveningTime: "18:30", tonightTime: "21:00" };
  const ids = (iso, enrolledOn = null) => laterOptions({ now: at(iso), settings: S, enrolledOn, sheet }).map((o) => o.id);
  assert.deepEqual(ids("2026-12-02T10:00"), ["inTwoHours", "thisEvening", "tonight"]);
  assert.deepEqual(ids("2026-12-02T19:00"), ["inTwoHours", "tonight"]);
  assert.deepEqual(ids("2026-12-02T22:00"), ["inTwoHours"]);
  // At 8am the card rolls over at 9: nothing later today is left to offer, not even in two hours.
  assert.deepEqual(ids("2026-12-02T08:00"), []);
  // At 1am "this evening" is tomorrow's evening as the user lives it, but the card will have rolled over by then.
  assert.deepEqual(ids("2026-12-02T01:00"), ["inTwoHours"]);
});
test("later today: a typed time is the next time the clock reads it", () => {
  const now = at("2026-12-02T14:10"), end = at("2026-12-03T09:00"), held = at("2026-12-02T16:00");
  assert.equal(typedLater({ typed: "1830", held, now, end }), at("2026-12-02T18:30"));
  assert.equal(typedLater({ typed: "9", held, now, end }), at("2026-12-03T09:00")); // the limit itself is kept
  assert.equal(typedLater({ typed: "abc", held, now, end }), held);
});
