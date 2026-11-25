import assert from "node:assert/strict";
import test from "node:test";
import { boardWeeks } from "./board-weeks.ts";

const week = (n, extra = {}) => ({
  weekNumber: n,
  theme: `Theme ${n}`,
  outcome: `Outcome ${n}`,
  primaryFocus: "presence",
  actions: [],
  ...extra,
});
const program = {
  _id: "p",
  programId: 1,
  name: "Showing up fully",
  primaryDimension: "presence",
  supportingDimension: "expression",
  weeks: [week(1), week(2, { focusDimension: "curiosity" }), week(3), week(4)],
};

test("day 8 of 4 weeks: kept, now, future, future; the outcome is the current week's alone", () => {
  const w = boardWeeks(program, 8, false, []);
  assert.deepEqual(
    w.map((x) => x.state),
    ["kept", "now", "future", "future"],
  );
  assert.deepEqual(
    w.map((x) => x.outcome),
    [null, "Outcome 2", null, null],
  );
  assert.deepEqual(
    w.map((x) => x.firstDay),
    [1, 6, 11, 16],
  );
  assert.deepEqual(
    w.map((x) => x.theme),
    ["Theme 1", "Theme 2", "Theme 3", "Theme 4"],
  );
});

test("day 21 of 20: the program is complete and every week is kept", () => {
  const w = boardWeeks(program, 21, false, []);
  assert.ok(w.every((x) => x.state === "kept" && x.outcome === null));
});

test("a week with a check-in not taken says so", () => {
  const w = boardWeeks(program, 12, false, [1]);
  assert.deepEqual(
    w.map((x) => x.checkIn),
    [true, false, false, false],
  );
});

test("the week's dimension is its focus, else the program's primary", () => {
  const w = boardWeeks(program, 1, false, []);
  assert.deepEqual(
    w.map((x) => x.dimensionId),
    ["presence", "curiosity", "presence", "presence"],
  );
});

test("a week with no outcome yields none, and a missing dimension is null", () => {
  const bare = {
    ...program,
    primaryDimension: "",
    weeks: [week(1, { outcome: undefined })],
  };
  const [w] = boardWeeks(bare, 1, false, []);
  assert.equal(w.outcome, null);
  assert.equal(w.dimensionId, null);
});

test("day 5 kept today is still week 1", () => {
  const w = boardWeeks(program, 5, true, []);
  assert.equal(w[0].state, "now");
  assert.equal(w[1].state, "future");
});
