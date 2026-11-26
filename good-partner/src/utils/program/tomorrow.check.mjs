import assert from "node:assert/strict";
import test from "node:test";
import { tomorrowA11y, tomorrowInfo } from "./tomorrow.ts";

const ids = (w) => [1, 2, 3, 4, 5].map((d) => `action-w${w}d${d}`);
const week = (n, extra = {}) => ({
  weekNumber: n,
  theme: `Theme ${n}`,
  primaryFocus: "presence",
  actions: ids(n),
  ...extra,
});
const program = {
  _id: "p",
  programId: 1,
  name: "Showing up fully",
  primaryDimension: "presence",
  supportingDimension: "expression",
  weeks: [week(1), week(2), week(3), week(4)],
};

test("day 7 of 20 kept: tomorrow is day 8, no band", () => {
  assert.deepEqual(tomorrowInfo(7, 20, program), {
    day: 8,
    actionId: "w2d3",
    overline: "tomorrow",
    newWeekTheme: null,
  });
});

test("day 10 of 20 kept: the band carries week 3's theme", () => {
  const t = tomorrowInfo(10, 20, program);
  assert.equal(t?.day, 11);
  assert.equal(t?.actionId, "w3d1");
  assert.equal(t?.overline, "tomorrow");
  assert.equal(t?.newWeekTheme, "Theme 3");
});

test("days 5 and 15 kept: the next week's theme too", () => {
  assert.equal(tomorrowInfo(5, 20, program)?.newWeekTheme, "Theme 2");
  assert.equal(tomorrowInfo(15, 20, program)?.newWeekTheme, "Theme 4");
});

test("day 19 of 20 kept: the overline reads the last day", () => {
  const t = tomorrowInfo(19, 20, program);
  assert.equal(t?.day, 20);
  assert.equal(t?.overline, "last");
  assert.equal(t?.newWeekTheme, null);
});

test("day 20 of 20 kept: no tomorrow (the finale plays)", () => {
  assert.equal(tomorrowInfo(20, 20, program), null);
  assert.equal(tomorrowInfo(21, 20, program), null);
});

test("tomorrow's action missing from content: no card, never a placeholder", () => {
  const gap = { ...program, weeks: [week(1), week(2, { actions: ids(2).slice(0, 2) }), week(3), week(4)] };
  assert.equal(tomorrowInfo(7, 20, gap), null);
  const noWeek = { ...program, weeks: [week(1), week(2)] };
  assert.equal(tomorrowInfo(10, 20, noWeek), null);
});

test("a new week with no theme: no band rather than 'New week · '", () => {
  const blank = { ...program, weeks: [week(1), week(2, { theme: "" }), week(3), week(4)] };
  assert.equal(tomorrowInfo(5, 20, blank)?.newWeekTheme, null);
});

test("the one spoken label: Tomorrow, the dimension, then the tags", () => {
  assert.equal(
    tomorrowA11y("Tomorrow", "Presence", ", 15 minutes, Together, Easy"),
    "Tomorrow: Presence, 15 minutes, Together, Easy",
  );
  assert.equal(tomorrowA11y("Tomorrow", "", ", 15 minutes"), "Tomorrow: 15 minutes");
  assert.equal(tomorrowA11y("Tomorrow", "Presence", ""), "Tomorrow: Presence");
  assert.equal(tomorrowA11y("Tomorrow", "", ""), "Tomorrow");
});

test("a swapped tomorrow shows the swapped card's id", () => {
  assert.equal(tomorrowInfo(7, 20, program, { 8: "sibling" })?.actionId, "sibling");
  assert.equal(tomorrowInfo(7, 20, program, { 9: "sibling" })?.actionId, "w2d3");
});
