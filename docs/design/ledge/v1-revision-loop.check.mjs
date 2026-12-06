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
  const changed = { morning: "16:00", evening: "20:00", morningChangedOn: "2026-12-02" };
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

test("position: the stage and its tiles belong to the card on screen", () => {
  const key = "2026-12-02", states = (p) => p.tiles.map((t) => t.state), numbers = (p) => p.tiles.map((t) => t.n);
  const pos = (r, k, view = L.today({ run: r, days: {}, key: k, access: open })) => L.position({ view, run: r, key: k });
  // Action 1, nothing done: stage 1, tiles 1 to 5, the first current.
  const p1 = pos(run(0), "2026-12-01");
  assert.deepEqual([p1.stage, numbers(p1), states(p1)], [1, [1, 2, 3, 4, 5], ["current", "later", "later", "later", "later"]]);
  // Action 2 with one done: one mint, one current, three later.
  const p = pos(run(1), key);
  assert.deepEqual([p.n, p.stage, states(p)], [2, 1, ["done", "current", "later", "later", "later"]]);
  // The Done card for action 5 keeps stage 1: five mint tiles, and none current until the next card is dealt.
  const r5 = run(5), d = pos(r5, "2026-12-05");
  assert.deepEqual([d.n, d.stage, states(d)], [5, 1, ["done", "done", "done", "done", "done"]]);
  // Action 6 is stage 2's first tile, and stage 2 reads 6 to 10 (FB 8).
  const p6 = pos(r5, "2026-12-06");
  assert.deepEqual([p6.n, p6.stage, numbers(p6), states(p6)], [6, 2, [6, 7, 8, 9, 10], ["current", "later", "later", "later", "later"]]);
  // Locked at action 6: the finished stage, all done, above the locked card.
  const l6 = pos(r5, "2026-12-06", L.today({ run: r5, days: {}, key: "2026-12-06", access: () => "locked" }));
  assert.deepEqual([l6.stage, numbers(l6), states(l6)], [1, [1, 2, 3, 4, 5], ["done", "done", "done", "done", "done"]]);
  // A closed day leaves no mark: the card's tile stays current.
  const closed = pos(run(1), key, L.today({ run: run(1), days: { [key]: { state: "closed" } }, key, access: open }));
  assert.deepEqual(states(closed), ["done", "current", "later", "later", "later"]);
  // Action 20: stage 4, tiles 16 to 20, the last current; done and the morning after, five mint.
  const r19 = run(19), p20 = pos(r19, "2026-12-20");
  assert.deepEqual([p20.stage, numbers(p20), states(p20)], [4, [16, 17, 18, 19, 20], ["done", "done", "done", "done", "current"]]);
  for (const k of ["2026-12-20", "2026-12-21"]) assert.deepEqual([pos(run(20), k).stage, states(pos(run(20), k))], [4, ["done", "done", "done", "done", "done"]]);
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
  // One morning ahead is enough to read the day's own rules; the window has its own check below.
  const plan = (view, row, extra = {}) => L.notificationPlan({ now, key, view, row, settings: S, allowed: true, mornings: 1, ...extra }).map((n) => n.type);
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

test("notifications: two weeks are set ahead, thinning out to one last line, then nothing", () => {
  const key = "2026-12-02", now = at("2026-12-02T10:00");
  const plan = L.notificationPlan({ now, key, view: { kind: "card", slot: 3, state: "waiting" }, row: { state: "waiting" }, settings: S, allowed: true });
  // The Today spec's own proposal: daily for five days nobody comes, then every other day, then one last line.
  assert.deepEqual(plan.map((n) => n.type), [...Array(9).fill("morning"), "stillHere"]);
  assert.deepEqual(plan.map((n) => n.key.slice(8)), ["03", "04", "05", "06", "07", "09", "11", "13", "15", "17"]);
  assert.ok(plan.every((n) => L.clockOf(n.at) === "9:00"));
  assert.equal(L.MORNINGS, 9);
  assert.equal(L.notificationOpens("stillHere"), "today");
  // Each on its own day key, so the two-a-day cap counts them like any other.
  assert.equal(new Set(plan.map((n) => n.key)).size, 10);
  // Before the morning time the day key is still yesterday's, and the first one is this morning's.
  const early = L.notificationPlan({ now: at("2026-12-03T07:30"), key: "2026-12-02", view: { kind: "done", slot: 2 }, row: {}, settings: S, allowed: true });
  assert.equal(early[0].at, at("2026-12-03T09:00"));
  // The last line belongs to an open card only: locked out or finished, there is none.
  for (const view of [{ kind: "locked", slot: 6 }, { kind: "done", slot: 20, final: true }])
    assert.ok(!L.notificationPlan({ now, key, view, row: {}, settings: S, allowed: true }).some((n) => n.type === "stillHere"));
});

test("notifications: the evening check keeps an hour's distance from “I'm on it”", () => {
  const key = "2026-12-02", view = { kind: "card", slot: 2, state: "active" };
  const types = (now, onItAt) => L.notificationPlan({ now: at(now), key, view, row: { state: "active", onItAt: onItAt && at(onItAt) }, settings: S, allowed: true, mornings: 1 }).map((n) => n.type);
  assert.equal(L.EVENING_FLOOR, 60);
  assert.deepEqual(types("2026-12-02T19:50", "2026-12-02T19:50"), ["morning"]); // ten minutes before the check: none
  assert.deepEqual(types("2026-12-02T19:01", "2026-12-02T19:01"), ["morning"]);
  assert.deepEqual(types("2026-12-02T19:00", "2026-12-02T19:00"), ["evening", "morning"]); // a full hour: asked
  assert.deepEqual(types("2026-12-02T19:30", "2026-12-02T12:00"), ["evening", "morning"]); // said at noon, planned again later
  assert.deepEqual(types("2026-12-02T19:30", null), ["evening", "morning"]); // a row from before the rule
});

test("round 3: one tap moves on, the beat of Did it, and the soft offer's wait", () => {
  // A pick moves on by itself on a question, and only there; never with a screen reader, where Continue is the way.
  assert.equal(L.QUIZ_ADVANCE, 350);
  assert.equal(L.quizAdvances({ step: { kind: "question" } }), true);
  assert.equal(L.quizAdvances({ step: { kind: "question" }, screenReader: true }), false);
  assert.equal(L.quizAdvances({ step: { kind: "freeText" } }), false);
  assert.equal(L.quizAdvances({ step: null }), false);
  // The day's first completion plays the whole beat; a second the same day plays the short form.
  assert.equal(L.beatOf(), "full");
  assert.equal(L.beatOf({ oneMore: true }), "short");
  assert.deepEqual(L.BEATS, { full: 1200, short: 600 });
  // The soft offer waits 4 s (round 4: "halfway" from round 3's 8 s), and only on action 1's Done card: not on a later
  // one, not on the last, not on a card. The CMS's seconds win; anything unusable falls back to 4 s.
  assert.equal(L.SOFT_OFFER_WAIT, 4000);
  assert.equal(L.softOfferWait(4), 4000);
  assert.equal(L.softOfferWait(6), 6000);
  assert.equal(L.softOfferWait(2.5), 2500);
  for (const bad of [undefined, null, 0, -3, NaN, Infinity, "4"]) assert.equal(L.softOfferWait(bad), 4000);
  assert.equal(L.softOfferWindow({ view: { kind: "done", slot: 1 } }), true);
  assert.equal(L.softOfferWindow({ view: { kind: "done", slot: 2 } }), false);
  assert.equal(L.softOfferWindow({ view: { kind: "card", slot: 2, state: "waiting" } }), false);
  assert.equal(L.softOfferWindow({ view: { kind: "done", slot: 1, final: true } }), false);
});

test("the Me tab: an address Apple has hidden is not shown", () => {
  assert.equal(L.hiddenEmail({ via: "apple", email: "x7k2m9qd4f@privaterelay.appleid.com" }), true);
  assert.equal(L.hiddenEmail({ via: "apple", email: "sam@icloud.com" }), false);
  assert.equal(L.hiddenEmail({ via: "email", email: "sam@privaterelay.appleid.com" }), false); // typed by hand: theirs
  assert.equal(L.hiddenEmail(null), false);
});

test("purchase sequence: who it is for, and the day it counts from", () => {
  const completions = run(5).completions; // action 5 on 5 December
  const locked = { kind: "locked", slot: 6, doneSlot: 5 }, justDone = { kind: "done", slot: 5, opensPaywall: true };
  assert.equal(L.sequenceAnchor({ view: locked, completions, everPurchased: false }), "2026-12-05");
  // It is planned the moment action 5 lands, so it reaches someone who never opens the app again.
  assert.equal(L.sequenceAnchor({ view: justDone, completions, everPurchased: false }), "2026-12-05");
  // Not while a card is open, and never for someone who has paid before: a lapsed subscriber gets silence.
  assert.equal(L.sequenceAnchor({ view: { kind: "card", slot: 5, state: "waiting" }, completions: run(4).completions, everPurchased: false }), null);
  assert.equal(L.sequenceAnchor({ view: { kind: "locked", slot: 12, doneSlot: 11 }, completions: run(11).completions, everPurchased: true }), null);
  assert.equal(L.sequenceAnchor({ view: { kind: "complete" }, completions: run(20).completions, everPurchased: true }), null);
});

test("purchase sequence: the mornings of days 1, 3, 7 and 30, each once", () => {
  const base = { anchorKey: "2026-12-05", settings: S };
  const seq = (o) => L.purchaseSequence({ ...base, ...o }).map((n) => [n.type, n.key]);
  assert.deepEqual(seq({ now: at("2026-12-05T14:00") }), [["day1", "2026-12-06"], ["day3", "2026-12-08"], ["day7", "2026-12-12"], ["day30", "2027-01-04"]]);
  // Always at the morning time now set, never in the evening.
  assert.ok(L.purchaseSequence({ ...base, now: at("2026-12-05T14:00"), settings: { morning: "07:15", evening: "20:00" } }).every((n) => L.clockOf(n.at) === "7:15"));
  // What has gone out does not go out again, and what has passed is not sent late.
  assert.deepEqual(seq({ now: at("2026-12-08T09:30"), sent: ["day1", "day3"] }).map(([t]) => t), ["day7", "day30"]);
  assert.deepEqual(seq({ now: at("2026-12-08T09:30") }).map(([t]) => t), ["day7", "day30"]);
  // A morning time moved later on the day one went out does not send it twice.
  assert.deepEqual(L.purchaseSequence({ ...base, now: at("2026-12-08T10:00"), settings: { morning: "16:00", evening: "20:00" }, sent: ["day1", "day3"] }).map((n) => n.type), ["day7", "day30"]);
  // After day 30: silence.
  assert.deepEqual(seq({ now: at("2027-01-04T09:01") }), []);
});

test("purchase sequence: the price notice needs the tick, launch pricing and a date", () => {
  const base = { anchorKey: "2026-12-05", settings: S, now: at("2026-12-05T14:00"), offers: true, launch: true };
  const notice = (o) => L.purchaseSequence({ ...base, ...o }).find((n) => n.type === "launchEnding");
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
  for (let d = 1; d <= 40; d++) { const keys = L.purchaseSequence({ ...base, launchEnds: L.addDays("2026-12-05", d) }).map((n) => n.key); assert.equal(new Set(keys).size, keys.length); }
});

test("notifications: the sequence stands where the mornings were, and counts toward the day's two", () => {
  const lock = { anchorKey: "2026-12-05", offers: false, launch: true, launchEnds: null, sent: [] };
  const args = { now: at("2026-12-05T14:00"), key: "2026-12-05", row: {}, settings: S, allowed: true };
  const types = (o) => L.notificationPlan({ ...args, ...o }).map((n) => n.type);
  // Action 5 just done by a free user: no morning tomorrow; day 1 is in its place, at the same minute.
  const plan = L.notificationPlan({ ...args, view: { kind: "done", slot: 5, opensPaywall: true }, lock });
  assert.deepEqual(plan.map((n) => n.type), ["day1", "day3", "day7", "day30"]);
  assert.equal(plan[0].at, at("2026-12-06T09:00"));
  // No lock handed over (someone who paid before): nothing. Notifications refused: nothing.
  assert.deepEqual(types({ view: { kind: "locked", slot: 6 }, lock: null }), []);
  assert.deepEqual(types({ view: { kind: "locked", slot: 6 }, lock, allowed: false }), []);
  // A card is open again (they bought): the lock is ignored and the mornings are back.
  assert.deepEqual(types({ view: { kind: "card", slot: 6, state: "waiting" }, lock, mornings: 2 }), ["morning", "morning"]);
});

test("notifications: what a tap opens", () => {
  assert.deepEqual(["morning", "reminder", "evening"].map(L.notificationOpens), ["today", "today", "today"]);
  assert.deepEqual(["day1", "day3", "day7", "day30", "launchEnding"].map(L.notificationOpens), ["paywall", "return", "return", "return", "paywall"]);
  // Day 3, 7 and 30 open Return even for someone who has never seen the paywall; day 1 follows the usual rule.
  assert.equal(L.paywallVariant({ trigger: "reminder", launch: true, firstSeenOn: null, key: "2026-12-08" }), "return");
  assert.equal(L.paywallVariant({ trigger: "gate", launch: true, firstSeenOn: null, key: "2026-12-06" }), "launch");
  assert.equal(L.paywallVariant({ trigger: "gate", launch: true, firstSeenOn: "2026-12-05", key: "2026-12-06" }), "return");
});

// ── Onboarding (design §7) ───────────────────────────────────────────────
const Q = (key, dimension, scores = [10, 35, 62, 90]) => ({ key, dimension, options: scores.map((score, i) => ({ value: `${key}-${i}`, score })) });
const DIMS6 = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];
const BLIND = { key: "blind_spot", isBlindSpot: true, options: DIMS6.map((d) => ({ value: d, mapsToDimension: d })) };
const QUIZ = [...DIMS6.flatMap((d) => [Q(`${d}_1`, d), Q(`${d}_2`, d)]), BLIND];

test("the count: 15 on Setup, 1 on the last question, hidden on the free text", () => {
  const steps = L.onboardingSteps(QUIZ);
  const left = (kind, n = 0) => L.leftCount(steps, steps.findIndex((s) => s.kind === kind && (s.index ?? 0) === n));
  assert.equal(steps.filter((s) => s.kind === "question").length, 13);
  assert.equal(left("welcome"), 0);
  assert.equal(left("setup"), 15); // the intro, 13 questions and the free text
  assert.equal(left("intro"), 14);
  assert.equal(left("question", 0), 13);
  assert.equal(left("question", 12), 1);
  assert.equal(left("text"), 0);
  assert.equal(left("results"), 0);
  // It follows the list: a flow with one question fewer counts one fewer everywhere.
  const shorter = L.onboardingSteps(QUIZ.slice(1));
  assert.equal(L.leftCount(shorter, 1), 14);
});

test("setup: the steppers stop at their bounds, and Continue waits for all three", () => {
  const step = (t, f, d) => L.stepTogether(t, f, d, 70);
  assert.deepEqual(step({ years: 0, months: 0 }, "years", -1), { years: 0, months: 0 });
  assert.deepEqual(step({ years: 70, months: 3 }, "years", 1), { years: 70, months: 3 }); // never "120 years"
  assert.deepEqual(step({ years: 2, months: 11 }, "months", 1), { years: 2, months: 11 }); // months do not roll into years
  assert.deepEqual(step({ years: 2, months: 0 }, "months", -1), { years: 2, months: 0 });
  assert.equal(L.togetherMonths({ years: 6, months: 4 }), 76); // stored as months
  assert.equal(L.setupComplete({ living: "ldr", state: "drifting", years: 0, months: 0 }), false);
  assert.equal(L.setupComplete({ living: "ldr", state: null, years: 2, months: 0 }), false);
  assert.equal(L.setupComplete({ living: "ldr", state: "drifting", years: 0, months: 3 }), true);
});

test("scoring: the app's calculate-scores, unchanged", () => {
  const all = (i) => Object.fromEntries(QUIZ.filter((q) => !q.isBlindSpot).map((q) => [q.key, `${q.key}-${i}`]));
  // Two answers average, and the average is rounded: (35 + 62) / 2 = 48.5 → 49.
  const mixed = L.quizScores({ questions: QUIZ, answers: { ...all(1), presence_2: "presence_2-2" } });
  assert.equal(mixed.dimensionScores.presence, 49);
  assert.equal(mixed.dimensionScores.curiosity, 35);
  assert.equal(mixed.blindspotDimension, null);
  // The blind spot takes 15 off its dimension, with a floor of 10.
  assert.equal(L.quizScores({ questions: QUIZ, answers: { ...all(2), blind_spot: "curiosity" } }).dimensionScores.curiosity, 47);
  assert.equal(L.quizScores({ questions: QUIZ, answers: { ...all(0), blind_spot: "curiosity" } }).dimensionScores.curiosity, 10);
  // An unanswered question is skipped, not scored as 0; an answer matching no option is skipped too.
  assert.deepEqual(L.quizScores({ questions: [Q("a", "presence"), Q("b", "presence")], answers: { a: "a-3" } }).dimensionScores, { presence: 90 });
  assert.deepEqual(L.quizScores({ questions: [Q("a", "presence")], answers: { a: "stale" } }).dimensionScores, {});
  // The free text and the blind spot never score.
  assert.deepEqual(L.quizScores({ questions: [{ ...Q("t", "presence"), isOpenText: true }], answers: { t: "t-3" } }).dimensionScores, {});
});

// The eight programs' routing fields, as imported (data-model §2.2).
const P = (id, primary, supporting, eligibility, minCompleted = 0, reason = null) => ({ id, name: `Program ${"ABCDEFGH"[id - 1]}`, primary, supporting, eligibility, minCompleted, reason });
const BOTH = ["thriving", "drifting"], HARD = ["strained", "drifting"], STEADY = "Things are hard right now, so we start by steadying you.";
const PROGRAMS = [P(1, "presence", "initiative", BOTH), P(2, "resilience", "presence", HARD, 0, STEADY), P(3, "expression", "presence", BOTH), P(4, "initiative", "reliability", BOTH),
  P(5, "curiosity", "expression", BOTH), P(6, "reliability", "initiative", BOTH), P(7, "resilience", "expression", HARD, 0, STEADY), P(8, "curiosity", "reliability", ["thriving"], 2)];
const SC = { presence: 60, expression: 41, initiative: 55, resilience: 30, curiosity: 41, reliability: 70 };
const COPY = { scoreReason: "Built around {dimension}, where you have the most room to grow.", otherReason: "Built around {dimension}.",
  analysisFallback: "Your strongest area is {top}. {dimension} is where you have the most room to grow.", analysisFallbackInDifficulty: "Things are hard right now. Your strongest area is {top}." };
const nameOf = (d) => d[0].toUpperCase() + d.slice(1);
const rank = (state, scores = SC, completedIds = []) => L.rankPrograms({ programs: PROGRAMS, state, scores, completedIds });

test("ranking: who is offered what, lowest primary score first", () => {
  // Strained: only 2 and 7. Both are built on Resilience, so the supporting dimension decides: Expression 41 < Presence 60.
  assert.deepEqual(rank("strained").map((p) => p.id), [7, 2]);
  // Thriving: 1, 3, 4, 5, 6. Never 2 or 7, and 8 only after two completed programs.
  // Expression and Curiosity tie at 41: program 3's supporting (Presence 60) loses to program 5's (Expression 41).
  assert.deepEqual(rank("thriving").map((p) => p.id), [5, 3, 4, 1, 6]);
  // A thriving user's lowest score is Resilience here, and no program open to them is built on it.
  assert.equal(rank("thriving")[0].primary, "curiosity");
  // Drifting: all seven, so the low Resilience does lead.
  assert.deepEqual(rank("drifting").map((p) => p.id), [7, 2, 5, 3, 4, 1, 6]);
  // A full tie falls to the program number.
  const flat = Object.fromEntries(DIMS6.map((d) => [d, 50]));
  assert.deepEqual(rank("thriving", flat).map((p) => p.id), [1, 3, 4, 5, 6]);
  // The next program: completed ones leave, and 8 opens after two.
  assert.deepEqual(rank("thriving", SC, [5, 3]).map((p) => p.id), [8, 4, 1, 6]);
});

test("the one reason never cites a dimension the program does not work on", () => {
  const reason = (state, program, ranked = rank(state)) => L.programReason({ program, state, ranked, scores: SC, copy: COPY, nameOf });
  // Strained: the state picked it, so the reason is the program's own and names no score.
  for (const p of rank("strained")) assert.equal(reason("strained", p), STEADY);
  // Otherwise: the program's own primary dimension, whatever the user's lowest score is.
  const thriving = rank("thriving");
  assert.equal(reason("thriving", thriving[0]), "Built around Curiosity, where you have the most room to grow.");
  assert.ok(!reason("thriving", thriving[0]).includes("Resilience"));
  // Program 3 is built on an equally low score, so the same claim is true of it. Program 6 is not, so it makes none.
  assert.equal(reason("thriving", PROGRAMS[2], thriving), "Built around Expression, where you have the most room to grow.");
  assert.equal(reason("thriving", PROGRAMS[5], thriving), "Built around Reliability.");
  for (const p of thriving) assert.ok(reason("thriving", p, thriving).includes(nameOf(p.primary)));
  // A drifting user can land on 2 or 7 through a score: then the reason is the score, not the state.
  assert.equal(reason("drifting", rank("drifting")[0]), "Built around Resilience, where you have the most room to grow.");
});

test("Start here sits on the recommended program's primary dimension, always", () => {
  for (const state of ["thriving", "drifting", "strained"]) assert.equal(L.startHere(rank(state)), rank(state)[0].primary);
  assert.equal(L.startHere(rank("strained")), "resilience");
  assert.equal(L.startHere([]), null);
});

test("the strength named first is never the dimension the program works on", () => {
  assert.equal(L.strongest(SC, DIMS6), "reliability");
  assert.equal(L.strongest(SC, DIMS6, "reliability"), "presence");
  // A flat profile: the first dimension in order, skipping the program's own.
  const flat = Object.fromEntries(DIMS6.map((d) => [d, 50]));
  assert.equal(L.strongest(flat, DIMS6, "presence"), "expression");
});

test("the analysis: what is accepted from the model, and the fallback", () => {
  const ok = "You follow through, and it shows. Where your answers get quieter is the asking. Small questions, asked daily, will close the gap.";
  const NAMES = PROGRAMS.map((p) => p.name);
  assert.equal(L.analysisAccepts(ok), true); assert.equal(L.analysisAccepts(ok, NAMES), true);
  // Results is about the person: nothing about the program, by name or by the word (feedback round 2).
  assert.equal(L.analysisAccepts("Your program starts with Curiosity. Reliability is already a strength.", NAMES), false);
  assert.equal(L.analysisAccepts("We have picked the right Programme for you. Reliability is already a strength.", NAMES), false);
  assert.equal(L.analysisAccepts("Program E is built around Curiosity. Reliability is already a strength.", NAMES), false);
  assert.equal(L.analysisAccepts("You would do well with program e. Reliability is already a strength.".replace("program e", "PROGRAM E"), NAMES), false);
  assert.equal(L.analysisAccepts("Staying curious suits you. Reliability is already a strength.", ["Staying curious"]), false); // a name with no "program" in it
  assert.equal(L.analysisAccepts("One sentence is not enough."), false);
  assert.equal(L.analysisAccepts("One. Two. Three. Four."), false);
  assert.equal(L.analysisAccepts("Your Curiosity score is 41. That is the place to start."), false); // the graph carries the numbers
  assert.equal(L.analysisAccepts("Curiosity is low — start there. Reliability is a strength."), false);
  assert.equal(L.analysisAccepts(`${"word ".repeat(59)}end. Two.`), false); // 61 words
  assert.equal(L.analysisAccepts(""), false);
  const fb = (state, program) => L.analysisFallback({ state, copy: COPY, top: "Reliability", dimension: nameOf(program.primary) });
  assert.equal(fb("thriving", PROGRAMS[4]), "Your strongest area is Reliability. Curiosity is where you have the most room to grow.");
  // Strained: it opens by saying things are hard and claims nothing about a score (FB 3).
  assert.equal(fb("strained", PROGRAMS[1]), "Things are hard right now. Your strongest area is Reliability.");
  // Both fallbacks pass the rules they stand in for, the new one included: neither names a program.
  assert.ok(L.analysisAccepts(fb("thriving", PROGRAMS[4]), NAMES) && L.analysisAccepts(fb("strained", PROGRAMS[1]), NAMES));
});

test("email: enough of an address to send a link to", () => {
  assert.equal(L.emailOk(" sam@example.com "), true);
  for (const bad of ["", "sam", "sam@", "sam@example", "sam @example.com"]) assert.equal(L.emailOk(bad), false, bad);
});

test("paywall: which variant a showing is", () => {
  const v = (o) => L.paywallVariant({ launch: true, key: "2026-12-06", ...o });
  assert.equal(v({ trigger: "soft" }), "soft");
  assert.equal(v({ trigger: "soft", firstSeenOn: "2026-12-01" }), "soft");
  assert.equal(v({ trigger: "gate" }), "launch");
  assert.equal(v({ trigger: "gate", launch: false }), "standard");
  // "Continue my program" reopens the current screen on the day the paywall was first shown, Return on any later day.
  assert.equal(v({ trigger: "gate", firstSeenOn: "2026-12-06" }), "launch");
  assert.equal(v({ trigger: "gate", firstSeenOn: "2026-12-05" }), "return");
  assert.equal(v({ trigger: "gate", firstSeenOn: "2026-09-01", launch: false }), "return"); // days to months later
  // A finished program and no subscription is the upgrade screen, whatever was seen before.
  assert.equal(v({ trigger: "finished", firstSeenOn: "2026-12-01" }), "upgrade");
});

test("paywall: the price is the active one, and a block shows only when its content exists", () => {
  const b = (o) => L.paywallBlocks({ variant: "launch", launch: true, ...o });
  assert.deepEqual(b({}), { pricing: "launch", mathsBox: false, baseline: false, dismiss: false, quotes: false, otherOptions: false });
  assert.equal(b({ variant: "standard", launch: false }).pricing, "standard");
  // The soft offer is screen 1 or 2 at the same price, with its own way out.
  assert.deepEqual([b({ variant: "soft" }).pricing, b({ variant: "soft", launch: false }).pricing, b({ variant: "soft" }).dismiss], ["launch", "standard", true]);
  // Return shows the active price, during launch too, and the saved baseline.
  assert.deepEqual([b({ variant: "return" }).pricing, b({ variant: "return" }).baseline], ["launch", true]);
  assert.equal(b({ quotes: [{ quote: "q", attribution: "a" }] }).quotes, true);
  assert.equal(b({ offering: { monthly: true } }).otherOptions, true);
  assert.equal(b({ variant: "upgrade", offering: { monthly: true } }).otherOptions, false); // screen 4 has no other options
  // The credit: only for a holder of the one-shot, and only once the store has the package.
  const up = (o) => L.paywallBlocks({ variant: "upgrade", launch: false, ...o });
  assert.deepEqual([up({ holdsOneShot: true, offering: { upgrade: true } }).pricing, up({ holdsOneShot: true, offering: { upgrade: true } }).mathsBox], ["upgrade", true]);
  assert.deepEqual([up({ holdsOneShot: true }).pricing, up({ holdsOneShot: true }).mathsBox], ["standard", false]);
  assert.deepEqual([up({ offering: { upgrade: true } }).pricing, up({ offering: { upgrade: true } }).mathsBox], ["standard", false]); // a lapsed subscriber
  assert.equal(up({ launch: true }).pricing, "launch");
});

test("paywall: the soft offer comes once, after action 1, to a user who has bought nothing", () => {
  const due = (o) => L.softOfferDue({ slot: 1, shown: false, entitlements: {}, ...o });
  assert.equal(due({}), true);
  assert.equal(due({ shown: true }), false);
  assert.equal(due({ slot: 2 }), false);
  assert.equal(due({ entitlements: { premium: true } }), false);
  assert.equal(due({ entitlements: { programs: [2] } }), false);
  assert.equal(due({ entitlements: { loading: true } }), false); // never sell to someone who may already have paid
});

test("the sealed letter: once, after any purchase, and only something written can be sealed", () => {
  assert.equal(L.afterPurchase({ letterAsked: false }), "letter");
  assert.equal(L.afterPurchase({ letterAsked: true }), "today"); // a one-shot holder who upgrades later is not asked again
  assert.equal(L.letterOk("Because she still laughs at my jokes."), true);
  assert.equal(L.letterOk("   "), false);
  assert.equal(L.letterOk("x".repeat(160)), true);
  assert.equal(L.letterOk("x".repeat(161)), false);
  assert.equal(L.letterOk("x".repeat(41), 40), false);
});

// ── The end of a program (design §12) ────────────────────────────────────
test("starting a program: the first is free, a later one needs the subscription or that program", () => {
  const free = { premium: false, programs: [] };
  assert.equal(L.canStart({ programId: 3, priorRuns: 0, entitlements: free }), "open");
  assert.equal(L.canStart({ programId: 3, priorRuns: 0, entitlements: { loading: true } }), "open"); // nothing to wait for
  assert.equal(L.canStart({ programId: 3, priorRuns: 1, entitlements: free }), "locked");
  assert.equal(L.canStart({ programId: 3, priorRuns: 1, entitlements: { premium: true } }), "open");
  assert.equal(L.canStart({ programId: 3, priorRuns: 1, entitlements: { programs: [3] } }), "open");
  assert.equal(L.canStart({ programId: 3, priorRuns: 1, entitlements: { programs: [2] } }), "locked"); // the finished one does not open the next
  assert.equal(L.canStart({ programId: 3, priorRuns: 1, entitlements: { loading: true } }), "pending");
});
test("after action 20: the moment, the letter if one waits, then what comes next by entitlement", () => {
  const sub = { premium: true }, step = (o) => L.programEndStep({ momentSeen: true, entitlements: sub, completedIds: [2], ...o });
  assert.deepEqual(L.programEndStep({ momentSeen: false, letter: { sealed: true }, entitlements: sub }), { step: "moment" });
  assert.deepEqual(step({ letter: { sealed: true, opened: false } }), { step: "letter" });
  assert.deepEqual(step({ letter: { sealed: true, opened: true } }), { step: "choose" }); // opened once, never again
  assert.deepEqual(step({ letter: { sealed: false } }), { step: "choose" }); // skipped: nothing to open
  assert.deepEqual(step({ entitlements: { programs: [2] } }), { step: "upgrade" }); // bought the finished one on its own
  assert.deepEqual(step({ entitlements: { premium: false, programs: [] } }), { step: "upgrade" }); // a lapsed subscriber
  assert.deepEqual(step({ entitlements: { programs: [2, 7] } }), { step: "start", programId: 7 }); // bought the next one already
  assert.deepEqual(step({ entitlements: { loading: true } }), { step: "pending" });
  assert.deepEqual(step({ letter: { sealed: true }, entitlements: { loading: true } }), { step: "letter" }); // the letter needs no store
});
test("the next program: ranked on today's scores, the finished program's order breaks a tie", () => {
  const scores = { presence: 50, expression: 50, initiative: 60, resilience: 70, curiosity: 50, reliability: 60 };
  const ids = (o) => L.rankPrograms({ programs: PROGRAMS, state: "thriving", scores, completedIds: [1], ...o }).map((p) => p.id);
  assert.deepEqual(ids({}), [3, 5, 4, 6]); // 3 and 5 tie on 50, and so do their supporting dimensions: the number decides
  assert.deepEqual(ids({ prefer: [5, 6] }), [5, 3, 6, 4]); // program 1 names 5, then 6: each wins its own tie
  const lower = { ...scores, expression: 40 };
  assert.deepEqual(L.rankPrograms({ programs: PROGRAMS, state: "thriving", scores: lower, completedIds: [1], prefer: [5] }).map((p) => p.id), [3, 5, 4, 6]); // never over a lower score
});
test("the next program: who is offered what after a finished one", () => {
  const scores = { presence: 50, expression: 45, initiative: 60, resilience: 70, curiosity: 55, reliability: 60 };
  const next = (state, completedIds) => { const n = L.nextPrograms({ programs: PROGRAMS, state, scores, completedIds }); return [n.ranked.map((p) => p.id), n.locked.map((x) => [x.program.id, x.toGo])]; };
  assert.deepEqual(next("thriving", [1]), [[3, 5, 4, 6], [[8, 1]]]); // 8 waits on one more program
  assert.deepEqual(next("thriving", [1, 3]), [[5, 8, 4, 6], []]); // and opens after two
  assert.deepEqual(next("strained", [2]), [[7], []]);
  assert.deepEqual(next("strained", [2, 7]), [[], []]); // nothing left that fits: the empty state
  assert.deepEqual(next("drifting", [2]), [[3, 1, 5, 4, 6, 7], []]); // a better state opens the everyday programs; 8 is not for drifting
});
test("this week counts across runs", () => {
  const earlier = [{ slot: 19, dayKey: "2026-12-07" }, { slot: 20, dayKey: "2026-12-08" }, { slot: 18, dayKey: "2026-12-04" }];
  const second = { programId: 3, enrolledOn: "2026-12-08", sequence: seq(), completions: [{ slot: 1, dayKey: "2026-12-09" }] };
  const view = L.today({ run: second, days: {}, key: "2026-12-10", access: open });
  assert.equal(L.position({ view, run: second, key: "2026-12-10", earlier }).thisWeek, 3); // Monday 7th on
  assert.equal(L.position({ view, run: second, key: "2026-12-10" }).thisWeek, 1);
});
test("repeats: how much of a program was already done", () => {
  assert.equal(L.repeats([1, 2, 3, 4], [2, 4, 9]), 2);
  assert.equal(L.repeats([1, 2], []), 0);
});

// ── The Me tab (design §13) ──
const ORDER = ["presence", "expression", "initiative", "curiosity", "reliability", "resilience"];
test("gains: what a score has grown by since the quiz, and nothing at zero", () => {
  const baseline = { presence: 61, expression: 57, resilience: 38 };
  assert.deepEqual(L.gains({ presence: 61, expression: 60, resilience: 55 }, baseline), { expression: 3, resilience: 17 });
  assert.deepEqual(L.gains(baseline, baseline), {}); // a new user: no gain is shown anywhere
});
test("time together: months under a year, whole years after, never months read as years", () => {
  const t = (months, sinceKey, nowKey) => L.together({ months, sinceKey, nowKey });
  assert.deepEqual(t(120), { n: 10, unit: "years" }); // 10 years stored as 120 months: the build read "120 years"
  assert.deepEqual(t(1), { n: 1, unit: "month" });
  assert.deepEqual(t(11), { n: 11, unit: "months" });
  assert.deepEqual(t(12), { n: 1, unit: "year" });
  assert.deepEqual(t(23), { n: 1, unit: "year" });
  assert.deepEqual(t(24), { n: 2, unit: "years" });
  assert.equal(t(0), null); assert.equal(t(undefined), null); assert.equal(t(null), null);
  // It grows with the calendar from the day it was given.
  assert.deepEqual(t(11, "2026-12-01", "2026-12-31"), { n: 11, unit: "months" });
  assert.deepEqual(t(11, "2026-12-01", "2027-01-01"), { n: 1, unit: "year" });
  assert.deepEqual(t(33, "2026-12-15", "2027-03-14"), { n: 2, unit: "years" }); // two whole months later: 35
  assert.deepEqual(t(33, "2026-12-15", "2027-03-15"), { n: 3, unit: "years" });
  assert.equal(L.monthsBetween("2026-12-10", "2026-12-01"), 0); // a clock set back takes nothing away
});
test("where to grow and the blind spot", () => {
  const scores = { presence: 61, expression: 44, initiative: 54, curiosity: 44, reliability: 58, resilience: 63 };
  assert.equal(L.lowest(scores, ORDER), "expression"); // a tie goes to the config order
  assert.equal(L.strongest(scores, ORDER), "resilience");
  assert.deepEqual(L.blindSpotFact("curiosity", scores, ORDER), { kind: "match", picked: "curiosity", lowest: "curiosity" }); // tied with the lowest: never a mismatch
  assert.deepEqual(L.blindSpotFact("presence", scores, ORDER), { kind: "differ", picked: "presence", lowest: "expression" });
  assert.equal(L.blindSpotFact(null, scores, ORDER), null);
  assert.equal(L.blindSpotFact("warmth", scores, ORDER), null);
});
test("the band a score falls in", () => {
  const bands = [{ min: 0, max: 39, copy: "low" }, { min: 40, max: 60, copy: "mid" }, { min: 61, max: 100, copy: "high" }];
  assert.equal(L.bandOf(bands, 39).copy, "low"); assert.equal(L.bandOf(bands, 40).copy, "mid"); assert.equal(L.bandOf(bands, 100).copy, "high");
  assert.equal(L.bandOf(undefined, 50), null); assert.equal(L.bandOf(bands, 101), null);
});
test("typing a number into a stepper: digits, two at most, held to the bounds", () => {
  const type = (t, f, v) => L.typeTogether(t, f, v, 70);
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "12"), { years: 12, months: 3 });
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "99"), { years: 70, months: 3 }); // never past the limit
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "123"), { years: 12, months: 3 }); // the third digit is not taken
  assert.deepEqual(type({ years: 2, months: 3 }, "months", "40"), { years: 2, months: 11 }); // months do not roll into years
  assert.deepEqual(type({ years: 2, months: 3 }, "months", "0"), { years: 2, months: 0 });
  assert.deepEqual(type({ years: 2, months: 3 }, "years", ""), { years: 2, months: 3 }); // left empty: what it held
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "x"), { years: 2, months: 3 });
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "07"), { years: 7, months: 3 });
});
test("typing a time: an hour, or an hour and minutes, on the 24-hour clock", () => {
  assert.equal(L.parseClock("7"), "07:00"); assert.equal(L.parseClock("19"), "19:00"); assert.equal(L.parseClock("0"), "00:00");
  assert.equal(L.parseClock("730"), "07:30"); assert.equal(L.parseClock("1830"), "18:30"); assert.equal(L.parseClock("7:30"), "07:30"); assert.equal(L.parseClock("0005"), "00:05");
  assert.equal(L.parseClock("24"), null); assert.equal(L.parseClock("2400"), null); assert.equal(L.parseClock("760"), null); assert.equal(L.parseClock("1260"), null);
  assert.equal(L.parseClock(""), null); assert.equal(L.parseClock("12345"), null); assert.equal(L.parseClock("abc"), null);
  // A setting's time: one that does not exist puts the old one back, and so does the other setting's minute.
  assert.equal(L.typedClock("730", "09:00"), "07:30");
  assert.equal(L.typedClock("2575", "09:00"), "09:00");
  assert.equal(L.typedClock("", "09:00"), "09:00");
  assert.equal(L.typedClock("2000", "09:00", "20:00"), "09:00"); // the morning time cannot sit on the evening check
  assert.equal(L.typedClock("2015", "20:00", "09:00"), "20:15");
  // Later today's own time: the next time the clock reads it, and never past the sheet's limit.
  const now = Date.parse("2026-03-02T14:10:00Z"), end = Date.parse("2026-03-03T08:45:00Z"), held = Date.parse("2026-03-02T16:00:00Z");
  const later = (typed) => L.typedLater({ typed, held, now, end });
  assert.equal(later("1830"), Date.parse("2026-03-02T18:30:00Z"));
  assert.equal(later("7"), Date.parse("2026-03-03T07:00:00Z")); // already gone today: tomorrow's
  assert.equal(later("9"), held); // tomorrow at 9:00 is past the next morning time
  assert.equal(later("1200"), held); // noon has gone, and tomorrow's is past the limit
  assert.equal(later("2599"), held); assert.equal(later(""), held);
});
test("a setting's time steps round the clock and over the other one", () => {
  assert.equal(L.stepClock("09:00", 15), "09:15");
  assert.equal(L.stepClock("00:00", -15), "23:45");
  assert.equal(L.stepClock("23:45", 15), "00:00");
  assert.equal(L.stepClock("19:45", 15, "20:00"), "20:15"); // the evening check never sits on the morning time
  assert.equal(L.stepClock("20:15", -15, "20:00"), "19:45");
});
test("the confirm row: only an email account whose link has not been opened", () => {
  assert.equal(L.needsConfirm({ via: "email", confirmed: false }), true);
  assert.equal(L.needsConfirm({ via: "email", confirmed: true }), false);
  assert.equal(L.needsConfirm({ via: "apple", confirmed: true }), false);
  assert.equal(L.needsConfirm(undefined), false);
});
test("a morning time moved earlier opens tomorrow's action at the new time, not a day late", () => {
  // 9:00 moved to 7:00 in the afternoon: today stays today, and tomorrow starts at 7:00.
  const changed = { morning: "07:00", evening: "20:00", morningChangedOn: "2026-12-02" };
  assert.equal(L.dayKey(at("2026-12-02T15:00"), changed), "2026-12-02");
  assert.equal(L.nextMorning(at("2026-12-02T15:00"), changed), at("2026-12-03T07:00"));
  assert.equal(L.dayKey(at("2026-12-03T06:59"), changed), "2026-12-02");
  assert.equal(L.dayKey(at("2026-12-03T07:00"), changed), "2026-12-03");
  assert.equal(L.nextMorning(at("2026-12-03T07:00"), changed), at("2026-12-04T07:00"));
  // Moved later: the day already started is not turned back, and it runs until the new time tomorrow.
  const later = { morning: "11:00", evening: "20:00", morningChangedOn: "2026-12-02" };
  assert.equal(L.dayKey(at("2026-12-02T10:00"), later), "2026-12-02");
  assert.equal(L.nextMorning(at("2026-12-02T10:00"), later), at("2026-12-03T11:00"));
  // The floor is a day key, so it costs nothing once that day is past.
  assert.equal(L.dayKey(at("2026-12-09T12:00"), later), "2026-12-09");
});
