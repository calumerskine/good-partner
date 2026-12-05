// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/day-key.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { dayKey, nextMorning } from "./day-key.ts";
import { at, S } from "./fixtures.mjs";

// A zone with a three-quarter-hour offset: a local getter slipped into a rule fails here.
process.env.TZ = "Pacific/Chatham";

test("day key: a day runs from one morning time to the next", () => {
  assert.equal(dayKey(at("2026-12-02T01:00"), S, null), "2026-12-01"); // 1am still belongs to yesterday
  assert.equal(dayKey(at("2026-12-02T08:59"), S, null), "2026-12-01");
  assert.equal(dayKey(at("2026-12-02T09:00"), S, null), "2026-12-02");
});
test("day key: the first day is never short", () => {
  // Finishing onboarding at 07:00 on Tuesday is Tuesday's card until Wednesday 09:00.
  assert.equal(dayKey(at("2026-12-01T07:00"), S, "2026-12-01"), "2026-12-01");
  assert.equal(nextMorning(at("2026-12-01T07:00"), S, "2026-12-01"), at("2026-12-02T09:00"));
});
test("day key: a new morning time starts tomorrow", () => {
  // 9:00 moved to 16:00 at three in the afternoon must not turn today back into yesterday.
  const changed = { morning: "16:00", evening: "20:00", morningChangedOn: "2026-12-02" };
  assert.equal(dayKey(at("2026-12-02T15:00"), changed, null), "2026-12-02");
  assert.equal(nextMorning(at("2026-12-02T15:00"), changed, null), at("2026-12-03T16:00"));
  assert.equal(dayKey(at("2026-12-03T16:00"), changed, null), "2026-12-03");
});
test("a morning time moved earlier opens tomorrow's action at the new time, not a day late", () => {
  // 9:00 moved to 7:00 in the afternoon: today stays today, and tomorrow starts at 7:00.
  const changed = { morning: "07:00", evening: "20:00", morningChangedOn: "2026-12-02" };
  assert.equal(dayKey(at("2026-12-02T15:00"), changed, null), "2026-12-02");
  assert.equal(nextMorning(at("2026-12-02T15:00"), changed, null), at("2026-12-03T07:00"));
  assert.equal(dayKey(at("2026-12-03T06:59"), changed, null), "2026-12-02");
  assert.equal(dayKey(at("2026-12-03T07:00"), changed, null), "2026-12-03");
  assert.equal(nextMorning(at("2026-12-03T07:00"), changed, null), at("2026-12-04T07:00"));
  // Moved later: the day already started is not turned back, and it runs until the new time tomorrow.
  const later = { morning: "11:00", evening: "20:00", morningChangedOn: "2026-12-02" };
  assert.equal(dayKey(at("2026-12-02T10:00"), later, null), "2026-12-02");
  assert.equal(nextMorning(at("2026-12-02T10:00"), later, null), at("2026-12-03T11:00"));
  // The floor is a day key, so it costs nothing once that day is past.
  assert.equal(dayKey(at("2026-12-09T12:00"), later, null), "2026-12-09");
});
