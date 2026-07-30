import assert from "node:assert/strict";
import { test } from "node:test";
import { rulerTicks } from "./ruler-ticks.ts";

test("one tick per day, 1-based", () => {
  const ticks = rulerTicks(1, 20);
  assert.equal(ticks.length, 20);
  assert.equal(ticks[0].day, 1);
  assert.equal(ticks[19].day, 20);
});

test("splits past / current / future around the shown day", () => {
  const ticks = rulerTicks(8, 20);
  assert.equal(ticks.filter((t) => t.state === "past").length, 7);
  assert.equal(ticks.filter((t) => t.state === "current").length, 1);
  assert.equal(ticks.find((t) => t.state === "current").day, 8);
  assert.equal(ticks.filter((t) => t.state === "future").length, 12);
});

test("day 1 has no past ticks", () => {
  assert.equal(rulerTicks(1, 20).filter((t) => t.state === "past").length, 0);
});

test("a finished program is all past — no current tick left behind", () => {
  const ticks = rulerTicks(21, 20);
  assert.ok(ticks.every((t) => t.state === "past"));
});

test("week ends are every 5th day and include the last", () => {
  const ends = rulerTicks(1, 20)
    .filter((t) => t.weekEnd)
    .map((t) => t.day);
  assert.deepEqual(ends, [5, 10, 15, 20]);
});

test("degenerate totals render nothing rather than crashing", () => {
  assert.deepEqual(rulerTicks(1, 0), []);
  assert.deepEqual(rulerTicks(1, -3), []);
  assert.deepEqual(rulerTicks(1, Number.NaN), []);
});
