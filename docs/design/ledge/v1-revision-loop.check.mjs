// node --test docs/design/ledge/v1-revision-loop.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const L = createRequire(import.meta.url)("./v1-revision-loop.js");

const at = (iso) => Date.parse(iso + ":00Z");
const S = { morning: "09:00", evening: "20:00" };
const A = (i = "easy", f = "reaction", d = "presence") => ({ i, f, d });
const seq = (over = {}) => Array.from({ length: 20 }, (_, n) => over[n + 1] ?? A());
const run = (done, { enrolledOn = "2026-12-01", lastKey, sequence = seq(), sameDay = 1 } = {}) => ({
  programId: 2, enrolledOn, sequence,
  // one a day from enrolment, unless told the last `sameDay` share a day
  completions: Array.from({ length: done }, (_, i) => ({ slot: i + 1, dayKey: i >= done - sameDay ? (lastKey ?? L.addDays(enrolledOn, done - sameDay)) : L.addDays(enrolledOn, i) })),
});
const open = () => "open";

test("day key: a day runs from one morning time to the next", () => {
  assert.equal(L.dayKey(at("2026-12-02T01:00"), S), "2026-12-01"); // 1am still belongs to yesterday
  assert.equal(L.dayKey(at("2026-12-02T08:59"), S), "2026-12-01");
  assert.equal(L.dayKey(at("2026-12-02T09:00"), S), "2026-12-02");
});
test("day key: the first day is never short", () => {
  // Finishing onboarding at 07:00 on Tuesday is Tuesday's card until Wednesday 09:00.
  assert.equal(L.dayKey(at("2026-12-01T07:00"), S, "2026-12-01"), "2026-12-01");
  assert.equal(L.nextMorning(at("2026-12-01T07:00"), S, "2026-12-01"), at("2026-12-02T09:00"));
});
test("day key: a new morning time starts tomorrow", () => {
  // 9:00 moved to 16:00 at three in the afternoon must not turn today back into yesterday.
  const changed = { morning: "16:00", evening: "20:00", morningPrev: "09:00", morningChangedOn: "2026-12-02" };
  assert.equal(L.dayKey(at("2026-12-02T15:00"), changed), "2026-12-02");
  assert.equal(L.nextMorning(at("2026-12-02T15:00"), changed), at("2026-12-03T16:00"));
  assert.equal(L.dayKey(at("2026-12-03T16:00"), changed), "2026-12-03");
});

test("profile key", () => {
  const all = () => true, p8 = (k) => !k.includes("drifting");
  assert.equal(L.profileKey("cohabitants", "thriving", all), "canonical");
  assert.equal(L.profileKey("cohabitants", "strained", all), "canonical");
  assert.equal(L.profileKey("cohabitants", "drifting", all), "drifting");
  assert.equal(L.profileKey("ldr", "drifting", all), "ldr-drifting");
  assert.equal(L.profileKey("separated", "drifting", p8), "separated"); // program 8: drop the drifting part
});

test("access: stage 1 is open, action 6 needs an entitlement, unknown is its own answer", () => {
  const acc = (slot, e) => L.resolveAccess({ slot, programId: 2, entitlements: e });
  assert.equal(acc(5, { loading: true }), "open");
  assert.equal(acc(6, { loading: true }), "pending");
  assert.equal(acc(6, {}), "locked");
  assert.equal(acc(6, { premium: true }), "open");
  assert.equal(acc(6, { programs: [2] }), "open");
  assert.equal(acc(6, { programs: [3] }), "locked");
});

test("today: nothing done shows the next card in the day's state", () => {
  const key = "2026-12-02";
  assert.deepEqual(L.today({ run: run(1), days: {}, key, access: open }), { kind: "card", slot: 2, state: "waiting", remindAt: null, carried: false, pulled: false });
  assert.equal(L.today({ run: run(1), days: { [key]: { state: "active", remindAt: 5 } }, key, access: open }).state, "active");
  assert.equal(L.today({ run: run(1), days: { [key]: { state: "closed" } }, key, access: open }).state, "closed");
  assert.equal(L.today({ run: null, days: {}, key, access: open }).kind, "no-program");
});
test("today: one done is Done, with One more unless the next action is vulnerable", () => {
  const key = "2026-12-03";
  const done = L.today({ run: run(3), days: {}, key, access: open });
  assert.deepEqual([done.kind, done.slot, done.canOneMore], ["done", 3, true]);
  // Getting through this: slot 4 is Identify Your Part, vulnerable.
  assert.equal(L.today({ run: run(3, { sequence: seq({ 4: A("vulnerable") }) }), days: {}, key, access: open }).canOneMore, false);
});
test("today: One more deals the next card; two done ends the day", () => {
  const key = "2026-12-03";
  const pulled = L.today({ run: run(3), days: { [key]: { state: "waiting", oneMore: true } }, key, access: open });
  assert.deepEqual([pulled.kind, pulled.slot, pulled.state, pulled.pulled], ["card", 4, "waiting", true]);
  const two = L.today({ run: run(4, { sameDay: 2, lastKey: key }), days: { [key]: { state: "waiting", oneMore: true } }, key, access: open });
  assert.deepEqual([two.kind, two.slot, two.canOneMore], ["done", 4, false]);
});
test("today: carry-over. A card left open is simply yesterday's, and a pulled card left undone is tomorrow's", () => {
  // Slot 2 opened on the 2nd; it is now the 4th.
  assert.equal(L.today({ run: run(1), days: {}, key: "2026-12-04", access: open }).carried, true);
  assert.equal(L.today({ run: run(1), days: {}, key: "2026-12-02", access: open }).carried, false);
  // Slot 1 enrolled before today.
  assert.equal(L.today({ run: run(0), days: {}, key: "2026-12-02", access: open }).carried, true);
  // Slot 4 was pulled on the 3rd and not done: on the 4th it is carried.
  const days = { "2026-12-03": { state: "waiting", oneMore: true } };
  assert.equal(L.today({ run: run(3), days, key: "2026-12-04", access: open }).carried, true);
  // Without the pull, slot 4 opens on the 4th and is fresh.
  assert.equal(L.today({ run: run(3), days: {}, key: "2026-12-04", access: open }).carried, false);
});
test("today: the paywall line. Action 6 without access is the locked card; unknown access waits", () => {
  const key = "2026-12-06";
  const locked = (slot) => (slot >= 6 ? "locked" : "open");
  assert.deepEqual(L.today({ run: run(5), days: {}, key, access: locked }), { kind: "locked", slot: 6, doneSlot: 5 });
  assert.equal(L.today({ run: run(5), days: {}, key, access: (s) => (s >= 6 ? "pending" : "open") }).kind, "pending");
  // On action 5's own day the Done state stands, and One more opens the paywall.
  const done5 = L.today({ run: run(5), days: {}, key: "2026-12-05", access: locked });
  assert.deepEqual([done5.kind, done5.slot, done5.canOneMore, done5.opensPaywall], ["done", 5, true, true]);
  // Stage 1 never asks: the store may still be loading.
  assert.equal(L.today({ run: run(2), days: {}, key: "2026-12-03", access: () => "pending" }).kind, "card");
});
test("today: action 20 ends the run", () => {
  const r = run(20);
  assert.deepEqual(L.today({ run: r, days: {}, key: "2026-12-20", access: open }), { kind: "done", slot: 20, canOneMore: false, final: true });
  assert.equal(L.today({ run: r, days: {}, key: "2026-12-21", access: open }).kind, "complete");
  assert.equal(L.daysTaken(r), 20);
});

test("position: the number and the dots belong to the card on screen", () => {
  const key = "2026-12-02";
  // "2 of 20" with one action done: one filled, one current, three empty.
  const p = L.position({ view: L.today({ run: run(1), days: {}, key, access: open }), run: run(1), key });
  assert.deepEqual([p.n, p.stage, p.dots], [2, 1, ["done", "current", "empty", "empty", "empty"]]);
  // The Done card for action 5 reads 5 of 20, stage 1, all five filled.
  const r5 = run(5), k5 = "2026-12-05";
  const d = L.position({ view: L.today({ run: r5, days: {}, key: k5, access: open }), run: r5, key: k5 });
  assert.deepEqual([d.n, d.stage, d.dots], [5, 1, ["done", "done", "done", "done", "done"]]);
  // Action 6 is stage 2's first dot.
  const p6 = L.position({ view: L.today({ run: r5, days: {}, key: "2026-12-06", access: open }), run: r5, key: "2026-12-06" });
  assert.deepEqual([p6.n, p6.stage, p6.dots[0]], [6, 2, "current"]);
});
test("position: this week counts from Monday and never goes down within the week", () => {
  // 1 Dec 2026 is a Tuesday. Five done Tue to Sat; the next Monday starts at zero.
  assert.equal(L.mondayOf("2026-12-06"), "2026-11-30");
  const r = run(5);
  assert.equal(L.position({ view: { kind: "complete" }, run: r, key: "2026-12-06" }).thisWeek, 5);
  assert.equal(L.position({ view: { kind: "complete" }, run: r, key: "2026-12-07" }).thisWeek, 0);
});

test("scores: one step per action, a bonus on completion, a ceiling at 100", () => {
  const baseline = { presence: 42, resilience: 98 };
  const completions = [{ dimension: "presence" }, { dimension: "resilience" }, { dimension: "resilience" }, { dimension: "resilience" }];
  const steps = { perAction: 1, completionBonus: 5 };
  assert.deepEqual(L.scores({ baseline, completions, steps }), { presence: 43, resilience: 100 });
  assert.equal(L.scores({ baseline, completions: [], steps, completedPrimaries: ["presence"] }).presence, 47);
});

test("celebration line: precedence", () => {
  const pools = { everyDay: ["e1", "e2"], reaction: ["r1"], feeling: ["f1"], vulnerable: ["v1", "v2"], firstAction: ["first"], stageEnd: ["Stage {n}, done. {5n} actions in."], programEnd: ["end"], backAfterGap: ["back"] };
  const line = (o) => L.celebrationLine({ pools, action: A(), ...o });
  assert.equal(line({ slot: 20, carried: true }).line, "end");
  assert.equal(line({ slot: 10, carried: true }).line, "Stage 2, done. 10 actions in.");
  assert.equal(line({ slot: 1, carried: true }).line, "first");
  assert.equal(line({ slot: 3, carried: true }).line, "back");
  assert.equal(line({ slot: 3, action: A("vulnerable") }).pool, "vulnerable");
  assert.deepEqual(line({ slot: 3, action: A("easy", "feeling") }), { pool: "feeling", line: "f1" });
});
test("celebration line: never one of the last five, and a short pool does not run dry", () => {
  const pools = { everyDay: ["e1", "e2"], reaction: ["r1"], feeling: ["f1"], vulnerable: ["v1", "v2"], firstAction: ["x"], stageEnd: ["x"], programEnd: ["x"], backAfterGap: ["x"] };
  assert.equal(L.celebrationLine({ slot: 3, action: A(), pools, recent: ["r1", "e1"] }).line, "e2");
  // Both vulnerable lines are recent: the one shown longest ago comes back.
  assert.equal(L.celebrationLine({ slot: 3, action: A("vulnerable"), pools, recent: ["v1", "v2"] }).line, "v1");
});

test("swap target: the backup, or the alternate when an earlier swap already used it", () => {
  const entry = { backup: "b", alternate: "x" };
  assert.equal(L.swapTarget(entry, ["a", "c"]), "b");
  assert.equal(L.swapTarget(entry, ["a", "b"]), "x");
  assert.equal(L.swapTarget(entry, ["b", "x"]), null);
});

test("later today: a choice is hidden once its time has passed or falls after the next morning", () => {
  const sheet = { thisEveningTime: "18:30", tonightTime: "21:00" };
  const ids = (iso, enrolledOn) => L.laterOptions({ now: at(iso), settings: S, enrolledOn, sheet }).map((o) => o.id);
  assert.deepEqual(ids("2026-12-02T10:00"), ["inTwoHours", "thisEvening", "tonight"]);
  assert.deepEqual(ids("2026-12-02T19:00"), ["inTwoHours", "tonight"]);
  assert.deepEqual(ids("2026-12-02T22:00"), ["inTwoHours"]);
  // At 8am the card rolls over at 9: nothing later today is left to offer, not even in two hours.
  assert.deepEqual(ids("2026-12-02T08:00"), []);
  // At 1am "this evening" is tomorrow's evening as the user lives it, but the card will have rolled over by then.
  assert.deepEqual(ids("2026-12-02T01:00"), ["inTwoHours"]);
});

test("notifications: what the day's state schedules", () => {
  const key = "2026-12-02", now = at("2026-12-02T10:00");
  const plan = (view, row, extra = {}) => L.notificationPlan({ now, key, view, row, settings: S, allowed: true, ...extra }).map((n) => n.type);
  const card = (state) => ({ kind: "card", slot: 2, state });
  // Waiting: nothing today (no guilt trip), tomorrow's morning only.
  assert.deepEqual(plan(card("waiting"), { state: "waiting" }), ["morning"]);
  // Active, no reminder: the evening check.
  assert.deepEqual(plan(card("active"), { state: "active" }), ["evening", "morning"]);
  // Active with a reminder: the reminder replaces the evening check.
  assert.deepEqual(plan(card("active"), { state: "active", remindAt: at("2026-12-02T18:30") }), ["reminder", "morning"]);
  // Done and Closed: nothing more today.
  assert.deepEqual(plan({ kind: "done", slot: 2 }, {}), ["morning"]);
  assert.deepEqual(plan(card("closed"), { state: "closed" }), ["morning"]);
  // At most two a day: the morning and a reminder already went out, so the pulled card gets none.
  assert.deepEqual(plan(card("active"), { state: "active" }, { sentToday: 2 }), ["morning"]);
  // Locked out or finished: no card tomorrow, so no morning. Refused: nothing at all.
  assert.deepEqual(plan({ kind: "locked", slot: 6 }, {}), []);
  assert.deepEqual(plan({ kind: "done", slot: 5, opensPaywall: true }, {}), []);
  assert.deepEqual(plan({ kind: "done", slot: 20, final: true }, {}), []);
  assert.deepEqual(L.notificationPlan({ now, key, view: card("active"), row: { state: "active" }, settings: S, allowed: false }), []);
});
