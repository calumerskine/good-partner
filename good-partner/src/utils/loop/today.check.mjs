// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/today.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { today } from "./today.ts";
import { daysTaken } from "./position.ts";
import { notificationPlan, sequenceAnchor } from "./notification-plan.ts";
import { A, at, open, row, run, S, seq } from "./fixtures.mjs";

// A zone with a three-quarter-hour offset: a local getter slipped into a rule fails here.
process.env.TZ = "Pacific/Chatham";

test("today: nothing done shows the next card in the day's state", () => {
  const key = "2026-12-02";
  assert.deepEqual(today({ run: run(1), days: {}, key, access: open }), { kind: "card", slot: 2, state: "waiting", remindAt: null, carried: false, pulled: false });
  assert.equal(today({ run: run(1), days: { [key]: row({ state: "active", remindAt: 5 }) }, key, access: open }).state, "active");
  assert.equal(today({ run: run(1), days: { [key]: row({ state: "closed" }) }, key, access: open }).state, "closed");
  assert.equal(today({ run: null, days: {}, key, access: open }).kind, "no-program");
});
test("today: one done is Done, with One more unless the next action is vulnerable", () => {
  const key = "2026-12-03";
  const done = today({ run: run(3), days: {}, key, access: open });
  assert.deepEqual([done.kind, done.slot, done.canOneMore], ["done", 3, true]);
  assert.deepEqual(done, { kind: "done", slot: 3, canOneMore: true, opensPaywall: false, nextSlot: 4, final: false });
  // Getting through this: slot 4 is Identify Your Part, vulnerable.
  assert.equal(today({ run: run(3, { sequence: seq({ 4: A("vulnerable") }) }), days: {}, key, access: open }).canOneMore, false);
});
test("today: One more deals the next card; two done ends the day", () => {
  const key = "2026-12-03";
  const pulled = today({ run: run(3), days: { [key]: row({ oneMore: true }) }, key, access: open });
  assert.deepEqual([pulled.kind, pulled.slot, pulled.state, pulled.pulled], ["card", 4, "waiting", true]);
  const two = today({ run: run(4, { sameDay: 2, lastKey: key }), days: { [key]: row({ oneMore: true }) }, key, access: open });
  assert.deepEqual([two.kind, two.slot, two.canOneMore], ["done", 4, false]);
  assert.deepEqual(two, { kind: "done", slot: 4, canOneMore: false, opensPaywall: false, nextSlot: 5, final: false });
});
test("today: carry-over. A card left open is simply yesterday's, and a pulled card left undone is tomorrow's", () => {
  // Slot 2 opened on the 2nd; it is now the 4th.
  assert.equal(today({ run: run(1), days: {}, key: "2026-12-04", access: open }).carried, true);
  assert.equal(today({ run: run(1), days: {}, key: "2026-12-02", access: open }).carried, false);
  // Slot 1 enrolled before today.
  assert.equal(today({ run: run(0), days: {}, key: "2026-12-02", access: open }).carried, true);
  // Slot 4 was pulled on the 3rd and not done: on the 4th it is carried.
  const days = { "2026-12-03": row({ oneMore: true }) };
  assert.equal(today({ run: run(3), days, key: "2026-12-04", access: open }).carried, true);
  // Without the pull, slot 4 opens on the 4th and is fresh.
  assert.equal(today({ run: run(3), days: {}, key: "2026-12-04", access: open }).carried, false);
});
test("today: the paywall line. Action 6 without access is the locked card; unknown access waits", () => {
  const key = "2026-12-06";
  const locked = (slot) => (slot >= 6 ? "locked" : "open");
  assert.deepEqual(today({ run: run(5), days: {}, key, access: locked }), { kind: "locked", slot: 6, doneSlot: 5 });
  assert.equal(today({ run: run(5), days: {}, key, access: (s) => (s >= 6 ? "pending" : "open") }).kind, "pending");
  // On action 5's own day the Done state stands, and One more opens the paywall.
  const done5 = today({ run: run(5), days: {}, key: "2026-12-05", access: locked });
  assert.deepEqual([done5.kind, done5.slot, done5.canOneMore, done5.opensPaywall], ["done", 5, true, true]);
  // Stage 1 never asks: the store may still be loading.
  assert.equal(today({ run: run(2), days: {}, key: "2026-12-03", access: () => "pending" }).kind, "card");
});
test("today: action 20 ends the run", () => {
  const r = run(20);
  assert.deepEqual(today({ run: r, days: {}, key: "2026-12-20", access: open }), { kind: "done", slot: 20, canOneMore: false, opensPaywall: false, nextSlot: null, final: true });
  assert.equal(today({ run: r, days: {}, key: "2026-12-21", access: open }).kind, "complete");
  assert.equal(daysTaken(r), 20);
});

// Added by the rules spec (§4.6): the lab left opensPaywall unset on the two-done branch.
test("today: two done before a locked action still opens the paywall", () => {
  const key = "2026-12-04";
  const r = run(5, { sameDay: 2 }); // actions 4 and 5 on 4 December
  const locked = (slot) => (slot >= 6 ? "locked" : "open");
  const view = today({ run: r, days: { [key]: row({ oneMore: true }) }, key, access: locked });
  assert.deepEqual(view, { kind: "done", slot: 5, canOneMore: false, opensPaywall: true, nextSlot: 6, final: false });
  // No card tomorrow, so no morning and no last line; the purchase sequence counts from that day.
  const plan = notificationPlan({ now: at("2026-12-04T14:00"), key, view, row: row({ oneMore: true }), settings: S, enrolledOn: r.enrolledOn, allowed: true, sentToday: 0, lock: null });
  assert.ok(!plan.some((p) => p.type === "morning" || p.type === "stillHere"), JSON.stringify(plan));
  assert.equal(sequenceAnchor({ view, completions: r.completions, everPurchased: false }), "2026-12-04");
});
