import assert from "node:assert/strict";
import test from "node:test";
import { doneBlocks, stepDoneArrival } from "./done-arrival.ts";
import { todayDay } from "./today-day.ts";
import { todayKind, todayLoading } from "./today-kind.ts";
import { tomorrowInfo } from "./tomorrow.ts";

const active = {
  loading: false,
  errored: false,
  hasProgress: true,
  complete: false,
  keptToday: false,
  hasAction: true,
  completedActions: 6,
};

test("S1 loading: a fetch in flight", () => {
  assert.equal(todayKind({ ...active, loading: true }), "loading");
});

test("S2 first run: nothing kept yet, the action resolved", () => {
  assert.equal(todayKind({ ...active, completedActions: 0 }), "first-run");
});

test("S3 active: days kept, today open, the action resolved", () => {
  assert.equal(todayKind(active), "active");
});

test("S4 done: today kept", () => {
  assert.equal(todayKind({ ...active, completedActions: 7, keptToday: true }), "done");
  // A kept day needs no action: a missing one does not turn it into no-action.
  assert.equal(todayKind({ ...active, keptToday: true, hasAction: false }), "done");
});

test("S5 program complete: every day kept, on the day or any day after", () => {
  assert.equal(todayKind({ ...active, completedActions: 20, complete: true }), "program-complete");
  assert.equal(
    todayKind({ ...active, completedActions: 20, complete: true, keptToday: true }),
    "program-complete",
  );
});

test("S6 no action: today open, its action missing from the CMS", () => {
  assert.equal(todayKind({ ...active, hasAction: false }), "no-action");
  assert.equal(todayKind({ ...active, completedActions: 0, hasAction: false }), "no-action");
});

test("S7 error: a failed fetch outranks everything, a load in flight included", () => {
  assert.equal(todayKind({ ...active, errored: true }), "error");
  assert.equal(todayKind({ ...active, errored: true, loading: true }), "error");
  assert.equal(todayKind({ ...active, errored: true, hasProgress: false }), "error");
});

test("S8 no program: no active or completed program", () => {
  assert.equal(todayKind({ ...active, hasProgress: false }), "no-program");
});

test("S9 is an overlay: the kind never names the sheet", () => {
  const kinds = new Set([
    todayKind(active),
    todayKind({ ...active, keptToday: true }),
    todayKind({ ...active, complete: true }),
  ]);
  assert.deepEqual([...kinds].sort(), ["active", "done", "program-complete"]);
});

const settled = {
  progress: false,
  programs: false,
  page: false,
  action: false,
  needsAction: true,
  completions: false,
  hasProgress: true,
  summaries: false,
  keptDays: 6,
};

test("loading: settled when every read has answered", () => {
  assert.equal(todayLoading(settled), false);
});

test("loading: the history's titles and dimensions hold the skeleton", () => {
  assert.equal(todayLoading({ ...settled, summaries: true }), true);
  // Nothing kept yet: there is nothing to wait for.
  assert.equal(todayLoading({ ...settled, summaries: true, keptDays: 0 }), false);
});

test("loading: the action counts only while the day needs it", () => {
  assert.equal(todayLoading({ ...settled, action: true }), true);
  assert.equal(todayLoading({ ...settled, action: true, needsAction: false }), false);
});

test("loading: completions count only once there is a program", () => {
  assert.equal(todayLoading({ ...settled, completions: true }), true);
  assert.equal(todayLoading({ ...settled, completions: true, hasProgress: false }), false);
});

test("loading: progress, programs and copy each hold it", () => {
  assert.equal(todayLoading({ ...settled, progress: true }), true);
  assert.equal(todayLoading({ ...settled, programs: true }), true);
  assert.equal(todayLoading({ ...settled, page: true }), true);
});

test("loading: tomorrow's action holds it only while the kept day needs it", () => {
  assert.equal(todayLoading({ ...settled, needsAction: false, tomorrow: true }), true);
  assert.equal(todayLoading({ ...settled, needsAction: false, tomorrow: false }), false);
});

// Review Focus 1: the day rolls over while Today shows the done state (the
// tomorrow card on screen). The kept group still fades as shipped (`Rollover`,
// keyed on "done"), and nothing of the done state survives into the next day.
test("rollover from the done state: the next day has no done blocks and its cue is at rest", () => {
  const week = (n) => ({
    weekNumber: n,
    theme: `Theme ${n}`,
    primaryFocus: "presence",
    actions: [1, 2, 3, 4, 5].map((d) => `action-w${n}d${d}`),
  });
  const program = {
    _id: "p",
    programId: 1,
    name: "P",
    primaryDimension: "presence",
    supportingDimension: "expression",
    weeks: [week(1), week(2), week(3), week(4)],
  };
  const progress = {
    completedActions: 7,
    totalActions: 20,
    lastCompletedAt: new Date(2026, 10, 24, 9).toISOString(),
  };
  const kindOf = (d) =>
    todayKind({
      ...active,
      completedActions: progress.completedActions,
      keptToday: d.keptToday,
      complete: d.complete,
    });

  // Evening of the day kept: the done state, the tomorrow card, the arrival played.
  const evening = todayDay(progress, new Date(2026, 10, 24, 20));
  assert.equal(kindOf(evening), "done");
  const tomorrow = evening.keptToday ? tomorrowInfo(evening.day, 20, program) : null;
  assert.equal(tomorrow?.day, 8);
  assert.deepEqual(doneBlocks(kindOf(evening), { tomorrow: tomorrow !== null }), ["tomorrow"]);
  const played = { day: evening.day, cue: "play" };

  // The next morning, Today on screen: a new day-number, open.
  const morning = todayDay(progress, new Date(2026, 10, 25, 9));
  assert.equal(morning.day, 8);
  assert.equal(kindOf(morning), "active");
  const next = morning.keptToday ? tomorrowInfo(morning.day, 20, program) : null;
  assert.equal(next, null);
  assert.deepEqual(doneBlocks(kindOf(morning), { tomorrow: next !== null }), []);
  assert.deepEqual(
    stepDoneArrival(played, {
      day: morning.day,
      kept: morning.keptToday,
      celebrating: false,
      focused: true,
      still: true,
    }),
    { day: 8, cue: "rest" },
  );
});
