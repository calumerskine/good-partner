// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/clock.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseClock, stepClock, typedClock } from "./clock.ts";
import { typedLater } from "./later-options.ts";

test("typing a time: an hour, or an hour and minutes, on the 24-hour clock", () => {
  assert.equal(parseClock("7"), "07:00"); assert.equal(parseClock("19"), "19:00"); assert.equal(parseClock("0"), "00:00");
  assert.equal(parseClock("730"), "07:30"); assert.equal(parseClock("1830"), "18:30"); assert.equal(parseClock("7:30"), "07:30"); assert.equal(parseClock("0005"), "00:05");
  assert.equal(parseClock("24"), null); assert.equal(parseClock("2400"), null); assert.equal(parseClock("760"), null); assert.equal(parseClock("1260"), null);
  assert.equal(parseClock(""), null); assert.equal(parseClock("12345"), null); assert.equal(parseClock("abc"), null);
  assert.equal(parseClock(null), null); assert.equal(parseClock(undefined), null);
  // A setting's time: one that does not exist puts the old one back, and so does the other setting's minute.
  assert.equal(typedClock("730", "09:00"), "07:30");
  assert.equal(typedClock("2575", "09:00"), "09:00");
  assert.equal(typedClock("", "09:00"), "09:00");
  assert.equal(typedClock("2000", "09:00", "20:00"), "09:00"); // the morning time cannot sit on the evening check
  assert.equal(typedClock("2015", "20:00", "09:00"), "20:15");
  // Later today's own time: the next time the clock reads it, and never past the sheet's limit.
  const now = Date.parse("2026-03-02T14:10:00Z"), end = Date.parse("2026-03-03T08:45:00Z"), held = Date.parse("2026-03-02T16:00:00Z");
  const later = (typed) => typedLater({ typed, held, now, end });
  assert.equal(later("1830"), Date.parse("2026-03-02T18:30:00Z"));
  assert.equal(later("7"), Date.parse("2026-03-03T07:00:00Z")); // already gone today: tomorrow's
  assert.equal(later("9"), held); // tomorrow at 9:00 is past the next morning time
  assert.equal(later("1200"), held); // noon has gone, and tomorrow's is past the limit
  assert.equal(later("2599"), held); assert.equal(later(""), held);
});
test("a setting's time steps round the clock and over the other one", () => {
  assert.equal(stepClock("09:00", 15), "09:15");
  assert.equal(stepClock("00:00", -15), "23:45");
  assert.equal(stepClock("23:45", 15), "00:00");
  assert.equal(stepClock("19:45", 15, "20:00"), "20:15"); // the evening check never sits on the morning time
  assert.equal(stepClock("20:15", -15, "20:00"), "19:45");
});
