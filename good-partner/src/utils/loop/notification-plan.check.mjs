// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/notification-plan.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { canRemindLater, EVENING_FLOOR, MORNINGS, notificationOpens, notificationPlan, purchaseSequence, sequenceAnchor } from "./notification-plan.ts";
import { paywallVariant } from "./paywall.ts";
import { addDays, clockOf } from "./time.ts";
import { at, card, done, locked, row, run, S, upTo } from "./fixtures.mjs";

// A zone with a three-quarter-hour offset: a local getter slipped into a rule fails here.
process.env.TZ = "Pacific/Chatham";

const planOf = (o) => notificationPlan({ enrolledOn: "2026-12-01", allowed: true, sentToday: 0, lock: null, settings: S, row: row(), ...o });

test("notifications: what the day's state schedules", () => {
  const key = "2026-12-02", now = at("2026-12-02T10:00");
  // One morning ahead is enough to read the day's own rules; the window has its own check below.
  const plan = (view, r, extra = {}) => upTo(planOf({ now, key, view, row: row(r), ...extra }), 1).map((n) => n.type);
  // Waiting: nothing today (no guilt trip), tomorrow's morning only.
  assert.deepEqual(plan(card(2, "waiting"), { state: "waiting" }), ["morning"]);
  // Active, no reminder: the evening check.
  assert.deepEqual(plan(card(2, "active"), { state: "active" }), ["evening", "morning"]);
  // Active with a reminder: the reminder replaces the evening check.
  assert.deepEqual(plan(card(2, "active"), { state: "active", remindAt: at("2026-12-02T18:30") }), ["reminder", "morning"]);
  // Done and Closed: nothing more today.
  assert.deepEqual(plan(done(2), {}), ["morning"]);
  assert.deepEqual(plan(card(2, "closed"), { state: "closed" }), ["morning"]);
  // At most two a day: the morning and a reminder already went out, so the pulled card gets none.
  assert.deepEqual(plan(card(2, "active"), { state: "active" }, { sentToday: 2 }), ["morning"]);
  // Locked out or finished: no card tomorrow, so no morning. Refused: nothing at all.
  assert.deepEqual(plan(locked(6), {}), []);
  assert.deepEqual(plan(done(5, { opensPaywall: true }), {}), []);
  assert.deepEqual(plan(done(20, { final: true }), {}), []);
  assert.deepEqual(planOf({ now, key, view: card(2, "active"), row: row({ state: "active" }), allowed: false }), []);
});

test("notifications: two weeks are set ahead, thinning out to one last line, then nothing", () => {
  const key = "2026-12-02", now = at("2026-12-02T10:00");
  const plan = planOf({ now, key, view: card(3, "waiting"), row: row() });
  // The Today spec's own proposal: daily for five days nobody comes, then every other day, then one last line.
  assert.deepEqual(plan.map((n) => n.type), [...Array(9).fill("morning"), "stillHere"]);
  assert.deepEqual(plan.map((n) => n.key.slice(8)), ["03", "04", "05", "06", "07", "09", "11", "13", "15", "17"]);
  assert.ok(plan.every((n) => clockOf(n.at) === "9:00"));
  assert.equal(MORNINGS, 9);
  assert.equal(notificationOpens("stillHere"), "today");
  // Each on its own day key, so the two-a-day cap counts them like any other.
  assert.equal(new Set(plan.map((n) => n.key)).size, 10);
  // Before the morning time the day key is still yesterday's, and the first one is this morning's.
  const early = planOf({ now: at("2026-12-03T07:30"), key: "2026-12-02", view: done(2) });
  assert.equal(early[0].at, at("2026-12-03T09:00"));
  // The last line belongs to an open card only: locked out or finished, there is none.
  for (const view of [locked(6), done(20, { final: true })]) assert.ok(!planOf({ now, key, view }).some((n) => n.type === "stillHere"));
});

test("notifications: the evening check keeps an hour's distance from “I'm on it”", () => {
  const key = "2026-12-02", view = card(2, "active");
  const types = (now, onItAt) => upTo(planOf({ now: at(now), key, view, row: row({ state: "active", onItAt: onItAt && at(onItAt) }) }), 1).map((n) => n.type);
  assert.equal(EVENING_FLOOR, 60);
  assert.deepEqual(types("2026-12-02T19:50", "2026-12-02T19:50"), ["morning"]); // ten minutes before the check: none
  assert.deepEqual(types("2026-12-02T19:01", "2026-12-02T19:01"), ["morning"]);
  assert.deepEqual(types("2026-12-02T19:00", "2026-12-02T19:00"), ["evening", "morning"]); // a full hour: asked
  assert.deepEqual(types("2026-12-02T19:30", "2026-12-02T12:00"), ["evening", "morning"]); // said at noon, planned again later
  assert.deepEqual(types("2026-12-02T19:30", null), ["evening", "morning"]); // a row from before the rule
});

test("purchase sequence: who it is for, and the day it counts from", () => {
  const completions = run(5).completions; // action 5 on 5 December
  const justDone = done(5, { canOneMore: true, opensPaywall: true });
  assert.equal(sequenceAnchor({ view: locked(6), completions, everPurchased: false }), "2026-12-05");
  // It is planned the moment action 5 lands, so it reaches someone who never opens the app again.
  assert.equal(sequenceAnchor({ view: justDone, completions, everPurchased: false }), "2026-12-05");
  // Not while a card is open, and never for someone who has paid before: a lapsed subscriber gets silence.
  assert.equal(sequenceAnchor({ view: card(5, "waiting"), completions: run(4).completions, everPurchased: false }), null);
  assert.equal(sequenceAnchor({ view: locked(12), completions: run(11).completions, everPurchased: true }), null);
  assert.equal(sequenceAnchor({ view: { kind: "complete" }, completions: run(20).completions, everPurchased: true }), null);
});

test("purchase sequence: the mornings of days 1, 3, 7 and 30, each once", () => {
  const base = { anchorKey: "2026-12-05", settings: S };
  const seq = (o) => purchaseSequence({ ...base, ...o }).map((n) => [n.type, n.key]);
  assert.deepEqual(seq({ now: at("2026-12-05T14:00") }), [["day1", "2026-12-06"], ["day3", "2026-12-08"], ["day7", "2026-12-12"], ["day30", "2027-01-04"]]);
  // Always at the morning time now set, never in the evening.
  assert.ok(purchaseSequence({ ...base, now: at("2026-12-05T14:00"), settings: { ...S, morning: "07:15" } }).every((n) => clockOf(n.at) === "7:15"));
  // What has gone out does not go out again, and what has passed is not sent late.
  assert.deepEqual(seq({ now: at("2026-12-08T09:30"), sent: ["day1", "day3"] }).map(([t]) => t), ["day7", "day30"]);
  assert.deepEqual(seq({ now: at("2026-12-08T09:30") }).map(([t]) => t), ["day7", "day30"]);
  // A morning time moved later on the day one went out does not send it twice.
  assert.deepEqual(purchaseSequence({ ...base, now: at("2026-12-08T10:00"), settings: { ...S, morning: "16:00" }, sent: ["day1", "day3"] }).map((n) => n.type), ["day7", "day30"]);
  // After day 30: silence.
  assert.deepEqual(seq({ now: at("2027-01-04T09:01") }), []);
});

test("purchase sequence: the price notice needs the tick, launch pricing and a date", () => {
  const base = { anchorKey: "2026-12-05", settings: S, now: at("2026-12-05T14:00"), offers: true, launch: true };
  const notice = (o) => purchaseSequence({ ...base, ...o }).find((n) => n.type === "launchEnding");
  // Three days before the end, at the morning time, carrying the date for its copy.
  assert.deepEqual(notice({ launchEnds: "2026-12-20" }), { type: "launchEnding", key: "2026-12-17", at: at("2026-12-17T09:00"), date: "2026-12-20" });
  // Not without the tick, not once the price is the standard one, not without a date, not twice.
  assert.equal(notice({ launchEnds: "2026-12-20", offers: false }), undefined);
  assert.equal(notice({ launchEnds: "2026-12-20", launch: false }), undefined);
  assert.equal(notice({ launchEnds: null }), undefined);
  assert.equal(notice({ launchEnds: "2026-12-20", sent: ["launchEnding"] }), undefined);
  // One a day at most: day 7 has the morning of the 12th, so the notice takes the 13th.
  assert.equal(notice({ launchEnds: "2026-12-15" }).key, "2026-12-13");
  // Its morning already gone (the lock was met two days before the end, and day 1 has the next): no notice.
  assert.equal(notice({ launchEnds: "2026-12-07" }), undefined);
  // Met three days before: that morning has passed and day 1 has the next, so it goes out the day before the end.
  assert.equal(notice({ launchEnds: "2026-12-08" }).key, "2026-12-07");
  // It can come after the last reminder: the only one that does.
  assert.equal(notice({ launchEnds: "2027-02-01", sent: ["day1", "day3", "day7", "day30"], now: at("2027-01-10T12:00") }).key, "2027-01-29");
  // Never two on one morning, whatever the date.
  for (let d = 1; d <= 40; d++) {
    const keys = purchaseSequence({ ...base, launchEnds: addDays("2026-12-05", d) }).map((n) => n.key);
    assert.equal(new Set(keys).size, keys.length);
  }
});

test("notifications: the sequence stands where the mornings were, and counts toward the day's two", () => {
  const lock = { anchorKey: "2026-12-05", offers: false, launch: true, launchEnds: null, sent: [] };
  const args = { now: at("2026-12-05T14:00"), key: "2026-12-05" };
  const types = (o) => planOf({ ...args, ...o }).map((n) => n.type);
  // Action 5 just done by a free user: no morning tomorrow; day 1 is in its place, at the same minute.
  const plan = planOf({ ...args, view: done(5, { canOneMore: true, opensPaywall: true }), lock });
  assert.deepEqual(plan.map((n) => n.type), ["day1", "day3", "day7", "day30"]);
  assert.equal(plan[0].at, at("2026-12-06T09:00"));
  // No lock handed over (someone who paid before): nothing. Notifications refused: nothing.
  assert.deepEqual(types({ view: locked(6), lock: null }), []);
  assert.deepEqual(types({ view: locked(6), lock, allowed: false }), []);
  // A card is open again (they bought): the lock is ignored and the mornings are back.
  assert.deepEqual(upTo(planOf({ ...args, view: card(6, "waiting"), lock }), 2).map((n) => n.type), ["morning", "morning"]);
});

test("notifications: what a tap opens", () => {
  assert.deepEqual(["morning", "reminder", "evening"].map(notificationOpens), ["today", "today", "today"]);
  assert.deepEqual(["day1", "day3", "day7", "day30", "launchEnding"].map(notificationOpens), ["paywall", "return", "return", "return", "paywall"]);
  // Day 3, 7 and 30 open Return even for someone who has never seen the paywall; day 1 follows the usual rule.
  assert.equal(paywallVariant({ trigger: "reminder", launch: true, firstSeenOn: null, key: "2026-12-08" }), "return");
  assert.equal(paywallVariant({ trigger: "gate", launch: true, firstSeenOn: null, key: "2026-12-06" }), "launch");
  assert.equal(paywallVariant({ trigger: "gate", launch: true, firstSeenOn: "2026-12-05", key: "2026-12-06" }), "return");
});

test("what a tap opens: every type has an answer", () => {
  const types = ["morning", "reminder", "evening", "stillHere", "day1", "day3", "day7", "day30", "launchEnding"];
  for (const t of types) assert.ok(["today", "paywall", "return"].includes(notificationOpens(t)), t);
});

test("later today: a pulled card may ask only while fewer than two are set", () => {
  assert.equal(canRemindLater({ sentToday: 1, scheduledToday: 0 }), true);
  assert.equal(canRemindLater({ sentToday: 1, scheduledToday: 1 }), false);
  assert.equal(canRemindLater({ sentToday: 0, scheduledToday: 2 }), false);
});
