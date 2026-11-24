import assert from "node:assert/strict";
import test from "node:test";
import { todayKind } from "./today-kind.ts";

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
