// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/position.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { daysTaken, position } from "./position.ts";
import { today } from "./today.ts";
import { mondayOf } from "./time.ts";
import { open, row, run, seq } from "./fixtures.mjs";

const pos = (o) => position({ target: 5, earlier: [], ...o });

test("position: the stage and its tiles belong to the card on screen", () => {
  const key = "2026-12-02", states = (p) => p.tiles.map((t) => t.state), numbers = (p) => p.tiles.map((t) => t.n);
  const at = (r, k, view = today({ run: r, days: {}, key: k, access: open })) => pos({ view, run: r, key: k });
  // Action 1, nothing done: stage 1, tiles 1 to 5, the first current.
  const p1 = at(run(0), "2026-12-01");
  assert.deepEqual([p1.stage, numbers(p1), states(p1)], [1, [1, 2, 3, 4, 5], ["current", "later", "later", "later", "later"]]);
  // Action 2 with one done: one mint, one current, three later.
  const p = at(run(1), key);
  assert.deepEqual([p.n, p.stage, states(p)], [2, 1, ["done", "current", "later", "later", "later"]]);
  // The Done card for action 5 keeps stage 1: five mint tiles, and none current until the next card is dealt.
  const r5 = run(5), d = at(r5, "2026-12-05");
  assert.deepEqual([d.n, d.stage, states(d)], [5, 1, ["done", "done", "done", "done", "done"]]);
  // Action 6 is stage 2's first tile, and stage 2 reads 6 to 10 (FB 8).
  const p6 = at(r5, "2026-12-06");
  assert.deepEqual([p6.n, p6.stage, numbers(p6), states(p6)], [6, 2, [6, 7, 8, 9, 10], ["current", "later", "later", "later", "later"]]);
  // Locked at action 6: the finished stage, all done, above the locked card.
  const l6 = at(r5, "2026-12-06", today({ run: r5, days: {}, key: "2026-12-06", access: () => "locked" }));
  assert.deepEqual([l6.stage, numbers(l6), states(l6)], [1, [1, 2, 3, 4, 5], ["done", "done", "done", "done", "done"]]);
  // A closed day leaves no mark: the card's tile stays current.
  const closed = at(run(1), key, today({ run: run(1), days: { [key]: row({ state: "closed" }) }, key, access: open }));
  assert.deepEqual(states(closed), ["done", "current", "later", "later", "later"]);
  // Action 20: stage 4, tiles 16 to 20, the last current; done and the morning after, five mint.
  const r19 = run(19), p20 = at(r19, "2026-12-20");
  assert.deepEqual([p20.stage, numbers(p20), states(p20)], [4, [16, 17, 18, 19, 20], ["done", "done", "done", "done", "current"]]);
  for (const k of ["2026-12-20", "2026-12-21"]) assert.deepEqual([at(run(20), k).stage, states(at(run(20), k))], [4, ["done", "done", "done", "done", "done"]]);
  // The app's Position has no daysTaken field; that is its own function.
  assert.ok(!("daysTaken" in p));
});
test("position: this week counts from Monday and never goes down within the week", () => {
  // 1 Dec 2026 is a Tuesday. Five done Tue to Sat; the next Monday starts at zero.
  assert.equal(mondayOf("2026-12-06"), "2026-11-30");
  const r = run(5);
  assert.equal(pos({ view: { kind: "complete" }, run: r, key: "2026-12-06" }).thisWeek, 5);
  assert.equal(pos({ view: { kind: "complete" }, run: r, key: "2026-12-07" }).thisWeek, 0);
});
test("this week counts across runs", () => {
  const earlier = [{ slot: 19, dayKey: "2026-12-07", dimension: "presence" }, { slot: 20, dayKey: "2026-12-08", dimension: "presence" }, { slot: 18, dayKey: "2026-12-04", dimension: "presence" }];
  const second = { programId: 3, enrolledOn: "2026-12-08", sequence: seq(), completions: [{ slot: 1, dayKey: "2026-12-09", dimension: "presence" }] };
  const view = today({ run: second, days: {}, key: "2026-12-10", access: open });
  assert.equal(pos({ view, run: second, key: "2026-12-10", earlier }).thisWeek, 3); // Monday 7th on
  assert.equal(pos({ view, run: second, key: "2026-12-10" }).thisWeek, 1);
});
test("days taken: counted from enrolment to action 20, and null before it", () => {
  assert.equal(daysTaken(run(20)), 20);
  assert.equal(daysTaken(run(20, { sameDay: 2 })), 19);
  assert.equal(daysTaken(run(19)), null);
});
