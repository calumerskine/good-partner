import assert from "node:assert/strict";
import { test } from "node:test";
import { rulerTicks } from "./ruler-ticks.ts";
import { revealSchedule, RevealStagger } from "./reveal-schedule.ts";

const TICKS = rulerTicks(8, 20);

test("tick reveal schedules exactly the named day, immediately", () => {
  const s = revealSchedule(TICKS, { kind: "tick", day: 8 });
  assert.equal(s.length, 1);
  assert.equal(s[0].day, 8);
  assert.equal(s[0].delay, 0);
  assert.equal(s[0].motion, "grow");
});

test("week reveal schedules that week's days in ascending order", () => {
  const s = revealSchedule(rulerTicks(10, 20), { kind: "week", week: 2 });
  assert.deepEqual(
    s.map((e) => e.day),
    [6, 7, 8, 9, 10],
  );
  assert.ok(s.every((e) => e.motion === "flare"));
});

test("week reveal staggers strictly increasing delays from zero", () => {
  const s = revealSchedule(rulerTicks(5, 20), { kind: "week", week: 1 });
  assert.equal(s[0].delay, 0);
  for (let i = 1; i < s.length; i++) {
    assert.ok(s[i].delay > s[i - 1].delay);
  }
  assert.equal(s[4].delay, 4 * RevealStagger.week);
});

test("all reveal schedules every tick, left to right", () => {
  const s = revealSchedule(TICKS, { kind: "all" });
  assert.equal(s.length, 20);
  assert.deepEqual(
    s.map((e) => e.day),
    Array.from({ length: 20 }, (_, i) => i + 1),
  );
  assert.ok(s.every((e) => e.motion === "grow"));
  assert.equal(s[19].delay, 19 * RevealStagger.all);
});

test("a day outside the program schedules nothing rather than throwing", () => {
  assert.deepEqual(revealSchedule(TICKS, { kind: "tick", day: 0 }), []);
  assert.deepEqual(revealSchedule(TICKS, { kind: "tick", day: 21 }), []);
});

test("a week outside the program schedules nothing rather than throwing", () => {
  assert.deepEqual(revealSchedule(TICKS, { kind: "week", week: 0 }), []);
  assert.deepEqual(revealSchedule(TICKS, { kind: "week", week: 9 }), []);
});

test("a partial trailing week schedules only the days that exist", () => {
  // 18 days, 5 per week: week 4 is days 16-18 only.
  const s = revealSchedule(rulerTicks(18, 18), { kind: "week", week: 4 });
  assert.deepEqual(
    s.map((e) => e.day),
    [16, 17, 18],
  );
});

test("an empty ruler schedules nothing for every mode", () => {
  assert.deepEqual(revealSchedule([], { kind: "all" }), []);
  assert.deepEqual(revealSchedule([], { kind: "tick", day: 1 }), []);
  assert.deepEqual(revealSchedule([], { kind: "week", week: 1 }), []);
});

test("a non-positive week length does not hang or divide by zero", () => {
  assert.deepEqual(revealSchedule(TICKS, { kind: "week", week: 1 }, 0), []);
});
