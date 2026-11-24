import assert from "node:assert/strict";
import test from "node:test";
import { todayDay } from "./today-day.ts";

const now = new Date(2026, 10, 24, 12);
const at = (daysAgo, hour = 9) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour).toISOString();

test("a new program opens day 1", () => {
  assert.deepEqual(
    todayDay({ completedActions: 0, totalActions: 20, lastCompletedAt: null }, now),
    { day: 1, keptToday: false, complete: false, openDay: 1 },
  );
});

test("kept yesterday: today is the next day, open", () => {
  assert.deepEqual(
    todayDay({ completedActions: 6, totalActions: 20, lastCompletedAt: at(1) }, now),
    { day: 7, keptToday: false, complete: false, openDay: 7 },
  );
});

test("kept today: the day shown is the one kept, and nothing is open", () => {
  assert.deepEqual(
    todayDay({ completedActions: 7, totalActions: 20, lastCompletedAt: at(0) }, now),
    { day: 7, keptToday: true, complete: false, openDay: null },
  );
});

test("every day kept: complete, nothing open, on any later day", () => {
  assert.deepEqual(
    todayDay({ completedActions: 20, totalActions: 20, lastCompletedAt: at(3) }, now),
    { day: 20, keptToday: false, complete: true, openDay: null },
  );
});

test("the 4-hour grace: kept at 23:50 still counts at 00:30", () => {
  const late = new Date(2026, 10, 23, 23, 50).toISOString();
  const early = new Date(2026, 10, 24, 0, 30);
  assert.equal(
    todayDay({ completedActions: 3, totalActions: 20, lastCompletedAt: late }, early).openDay,
    null,
  );
});
