// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/notifications/diff-plan.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { diffPlan, keptAfterApply, MAX_PENDING } from "./diff-plan.ts";
import { sentTypes } from "./device-list.ts";

const H = 3_600_000;
const NOW = Date.parse("2026-12-02T10:00:00Z");
/** A device item `h` hours from now. */
const item = (type, h, o = {}) => {
  const fireAt = NOW + h * H;
  return { id: `gp.${type}.k.${fireAt}`, type, key: "2026-12-02", at: fireAt, fireAt, body: `${type} line`, category: null, ...o };
};
const ids = (xs) => xs.map((x) => x.id ?? x);

const A = item("reminder", 8);
const B = item("morning", 23);
const C = item("morning", 47);

test("diff 1: nothing set, three wanted: three scheduled, nothing cancelled", () => {
  const d = diffPlan({ items: [], pendingIds: [] }, [A, B, C], NOW);
  assert.deepEqual(ids(d.schedule), ids([A, B, C]));
  assert.deepEqual(d.cancel, []);
  assert.deepEqual(ids(d.next), ids([A, B, C]));
});

test("diff 2: the same three wanted again: nothing scheduled, nothing cancelled", () => {
  const d = diffPlan({ items: [A, B, C], pendingIds: ids([A, B, C]) }, [A, B, C], NOW);
  assert.deepEqual(d.schedule, []);
  assert.deepEqual(d.cancel, []);
});

test("diff 3: one no longer wanted: its id cancelled, the other two untouched", () => {
  const d = diffPlan({ items: [A, B, C], pendingIds: ids([A, B, C]) }, [B, C], NOW);
  assert.deepEqual(d.cancel, [A.id]);
  assert.deepEqual(d.schedule, []);
  assert.deepEqual(ids(d.next), ids([B, C]));
});

test("diff 4: a pending id the list does not know (the old app's) is cancelled", () => {
  const d = diffPlan({ items: [B], pendingIds: [B.id, "legacy-uuid"] }, [B], NOW);
  assert.deepEqual(d.cancel, ["legacy-uuid"]);
  assert.deepEqual(d.schedule, []);
});

test("diff 5: a wanted item at or before now is neither scheduled nor kept", () => {
  const past = item("evening", -1);
  const atNow = item("reminder", 0);
  const d = diffPlan({ items: [], pendingIds: [] }, [past, atNow, B], NOW);
  assert.deepEqual(ids(d.schedule), [B.id]);
  assert.deepEqual(ids(d.next), [B.id]);
});

test("diff 6: a passed purchase reminder is never set again", () => {
  const sent = item("day3", -1);
  const later = item("day3", 2); // the morning moved later that day: same type, same key, a later time
  const d = diffPlan({ items: [sent], pendingIds: [] }, [later], NOW);
  assert.deepEqual(d.schedule, []);
  assert.equal(d.next.filter((i) => i.type === "day3").length, 1);
  assert.equal(d.next[0].id, sent.id);
});

test("diff 7: the same id with new words (a CMS edit) is scheduled again, not cancelled", () => {
  const edited = { ...B, body: "new words" };
  const d = diffPlan({ items: [A, B], pendingIds: ids([A, B]) }, [A, edited], NOW);
  assert.deepEqual(ids(d.schedule), [B.id]);
  assert.equal(d.schedule[0].body, "new words");
  assert.deepEqual(d.cancel, []);
});

test("diff 8: a time-zone change: the same type and key at a new instant cancels the old id, schedules the new", () => {
  const moved = item("morning", 24); // an hour later in real time, same wall time
  const d = diffPlan({ items: [B], pendingIds: [B.id] }, [moved], NOW);
  assert.deepEqual(d.cancel, [B.id]);
  assert.deepEqual(ids(d.schedule), [moved.id]);
});

test("diff 9: nothing wanted: every pending id cancelled, passed items kept", () => {
  const went = item("morning", -2);
  const d = diffPlan({ items: [went, A, B], pendingIds: ids([A, B]) }, [], NOW);
  assert.deepEqual(d.cancel.sort(), ids([A, B]).sort());
  assert.deepEqual(d.schedule, []);
  assert.deepEqual(ids(d.next), [went.id]);
});

test("diff 10: with no word from the system, pending is read from the stored list", () => {
  const went = item("morning", -2);
  const d = diffPlan({ items: [went, A, B], pendingIds: null }, [B, C], NOW);
  assert.deepEqual(d.cancel, [A.id]);
  assert.deepEqual(ids(d.schedule), [C.id]);
});

test("diff 11: seventy wanted: sixty scheduled, the earliest", () => {
  const many = Array.from({ length: 70 }, (_, n) => item("morning", 70 - n));
  const d = diffPlan({ items: [], pendingIds: [] }, many, NOW);
  assert.equal(MAX_PENDING, 60);
  assert.equal(d.schedule.length, 60);
  assert.equal(Math.max(...d.schedule.map((i) => i.fireAt)), NOW + 60 * H);
});

test("diff: a repeated id is scheduled once", () => {
  const d = diffPlan({ items: [], pendingIds: [] }, [A, A], NOW);
  assert.deepEqual(ids(d.schedule), [A.id]);
});

test("diff: a schedule call that failed is not kept, so it never counts as gone out", () => {
  const day1 = item("day1", 23);
  const d = diffPlan({ items: [], pendingIds: [] }, [day1, B], NOW);
  const kept = keptAfterApply(d.next, [day1.id]);
  assert.deepEqual(ids(kept), [B.id]);
  // The system cannot say what is pending at the next open, a day later: day1 was never set, so it is not sent.
  assert.deepEqual(sentTypes(kept, NOW + 48 * H), ["morning"]);
  const again = diffPlan({ items: kept, pendingIds: null }, [item("day1", 47)], NOW + 24 * H);
  assert.deepEqual(ids(again.schedule), [item("day1", 47).id]);
  assert.equal(keptAfterApply(d.next, []), d.next);
});
