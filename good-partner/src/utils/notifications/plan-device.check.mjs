// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/notifications/plan-device.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { COPY_FALLBACK } from "../../constants/copy/generated.ts";
import { at, card, done, locked, row, S } from "../loop/fixtures.mjs";
import { addDays, DAY, msOfKey } from "../loop/time.ts";
import { pruneDeviceList } from "./device-list.ts";
import { diffPlan } from "./diff-plan.ts";
import { itemId, linesOf, longDate, signatureOf, textOf, toDeviceItems, wantedPlan } from "./plan-device.ts";

const TYPES = ["morning", "reminder", "evening", "stillHere", "day1", "day3", "day7", "day30", "launchEnding"];
const LINES = linesOf(COPY_FALLBACK);
const LONG = (key) => longDate(key, "en-GB");
/** In the checks a wall time is its own instant (a UTC device). */
const DEVICE = { fireAt: (ms) => ms, longDate: LONG };
const H = 3_600_000;

const completions = (n, from = "2026-12-01") => Array.from({ length: n }, (_, i) => ({ slot: i + 1, dayKey: addDays(from, i) }));
const RUN = { enrolledOn: "2026-12-01", completions: completions(1) };
const base = (o = {}) => ({
  now: at("2026-12-02T10:00"),
  key: "2026-12-02",
  view: card(2, "waiting"),
  row: row(),
  settings: { ...S, offers: false },
  run: RUN,
  allowed: true,
  everPurchased: false,
  launch: false,
  launchEnds: null,
  items: [],
  nowEpoch: at("2026-12-02T10:00"),
  remindersNeedOffers: false,
  ...o,
});
const device = (plan) => toDeviceItems(plan, LINES, DEVICE);
const types = (plan) => plan.map((p) => p.type);

test("plan 1: a line for each of the nine types", () => {
  for (const t of TYPES) assert.ok(typeof LINES[t] === "string" && LINES[t].length > 0, t);
  assert.equal(Object.keys(LINES).length, 9);
});

test("plan 2: {date} is filled for the price notice only", () => {
  const notice = textOf({ type: "launchEnding", at: 0, key: "2026-12-10", date: "2026-12-13" }, LINES, LONG);
  assert.ok(notice.includes("13 December"), notice);
  assert.ok(!notice.includes("{date}"));
  assert.equal(textOf({ type: "morning", at: 0, key: "2026-12-10" }, LINES, LONG), LINES.morning);
  const odd = { ...LINES, day1: "Ends {date}" };
  assert.equal(textOf({ type: "day1", at: 0, key: "2026-12-10", date: "2026-12-13" }, odd, LONG), "Ends {date}");
});

test("plan 3: itemId is stable, and differs by type, key and time", () => {
  assert.equal(itemId("morning", "2026-12-03", 5), itemId("morning", "2026-12-03", 5));
  assert.equal(itemId("morning", "2026-12-03", 5), "gp.morning.2026-12-03.5");
  const ids = new Set([itemId("morning", "2026-12-03", 5), itemId("evening", "2026-12-03", 5), itemId("morning", "2026-12-04", 5), itemId("morning", "2026-12-03", 6)]);
  assert.equal(ids.size, 4);
});

test("plan 4: only the evening item carries the evening category", () => {
  const items = device(wantedPlan(base({ view: card(2, "active"), row: row({ state: "active" }) })));
  assert.ok(items.some((i) => i.type === "evening"));
  for (const i of items) assert.equal(i.category, i.type === "evening" ? "evening" : null, i.type);
});

test("plan 5: no run, or notifications not allowed: nothing", () => {
  assert.deepEqual(wantedPlan(base({ run: null })), []);
  assert.deepEqual(wantedPlan(base({ allowed: false })), []);
});

test("plan 6: a reminder asked for is set; what went out today counts against the two", () => {
  const remindAt = at("2026-12-02T18:30");
  const active = { view: card(2, "active", { remindAt }), row: row({ state: "active", remindAt }) };
  assert.ok(types(wantedPlan(base(active))).includes("reminder"));
  const today = (p) => p.filter((i) => i.key === "2026-12-02");
  const morning = device([{ type: "morning", at: at("2026-12-02T09:00"), key: "2026-12-02" }]);
  assert.equal(today(wantedPlan(base({ ...active, items: morning }))).length, 1);
  const earlier = device([{ type: "reminder", at: at("2026-12-02T09:30"), key: "2026-12-02" }]);
  assert.deepEqual(today(wantedPlan(base({ ...active, items: [...morning, ...earlier] }))), []);
  // The evening check, with one gone out: still at most one more.
  const evening = { view: card(2, "active"), row: row({ state: "active" }), items: morning };
  assert.deepEqual(types(today(wantedPlan(base(evening)))), ["evening"]);
});

const STAGE_ONE = {
  now: at("2026-12-05T10:00"),
  key: "2026-12-05",
  view: done(5, { opensPaywall: true }),
  run: { enrolledOn: "2026-12-01", completions: completions(5) },
  nowEpoch: at("2026-12-05T10:00"),
};

test("plan 7: stage 1 done, free, never bought: the four reminders and no morning; bought once: nothing", () => {
  assert.deepEqual(types(wantedPlan(base(STAGE_ONE))), ["day1", "day3", "day7", "day30"]);
  assert.deepEqual(wantedPlan(base({ ...STAGE_ONE, everPurchased: true })), []);
});

test("plan 8: reminders that need offers: none with offers off, all four with them on", () => {
  assert.deepEqual(wantedPlan(base({ ...STAGE_ONE, remindersNeedOffers: true })), []);
  const on = { ...STAGE_ONE, remindersNeedOffers: true, settings: { ...S, offers: true } };
  assert.deepEqual(types(wantedPlan(base(on))), ["day1", "day3", "day7", "day30"]);
});

test("plan 9: a day1 that went out is not wanted again", () => {
  const sent = device([{ type: "day1", at: at("2026-12-06T09:00"), key: "2026-12-06" }]);
  const later = { ...STAGE_ONE, view: locked(6), now: at("2026-12-07T10:00"), key: "2026-12-07", nowEpoch: at("2026-12-07T10:00"), items: sent };
  assert.deepEqual(types(wantedPlan(base(later))), ["day3", "day7", "day30"]);
});

/**
 * A scripted device: each pass plans, diffs against what is pending, applies, and writes the pruned list; then the
 * clock moves on and every pending item whose time has come is delivered.
 */
function walk({ days, openOn, state, settings = { ...S, offers: false }, launch = false, launchEnds = null }) {
  const pending = new Map();
  let list = [];
  const delivered = [];
  const deliverUpTo = (t) => {
    for (const [id, i] of [...pending].sort((a, b) => a[1].fireAt - b[1].fireAt))
      if (i.fireAt <= t) {
        delivered.push(i);
        pending.delete(id);
      }
  };
  for (let d = 0; d <= days; d++) {
    const s = state(d);
    deliverUpTo(s.now);
    if (!openOn(d)) continue;
    const wanted = device(
      wantedPlan(base({ ...s, settings, launch, launchEnds, items: list, nowEpoch: s.now })),
    );
    const diff = diffPlan({ items: list, pendingIds: [...pending.keys()] }, wanted, s.now);
    for (const id of diff.cancel) pending.delete(id);
    for (const i of diff.schedule) pending.set(i.id, i);
    list = pruneDeviceList(diff.next, s.now, s.key);
  }
  return { delivered, pending: [...pending.values()] };
}

test("plan 10: thirty-five days, opened every morning: each purchase reminder once, on its morning", () => {
  const anchor = "2026-12-05";
  const launchEnds = addDays(anchor, 15);
  const state = (d) => {
    const key = addDays(anchor, d);
    return {
      now: msOfKey(key) + 10 * H,
      key,
      view: d === 0 ? done(5, { opensPaywall: true }) : locked(6),
      run: { enrolledOn: "2026-12-01", completions: completions(5) },
    };
  };
  const { delivered } = walk({ days: 35, openOn: () => true, state, settings: { ...S, offers: true }, launch: true, launchEnds });
  const morningOf = (n) => msOfKey(addDays(anchor, n)) + 9 * H;
  for (const [type, n] of [["day1", 1], ["day3", 3], ["day7", 7], ["day30", 30]]) {
    const got = delivered.filter((i) => i.type === type);
    assert.equal(got.length, 1, type);
    assert.equal(got[0].fireAt, morningOf(n), type);
  }
  const notice = delivered.filter((i) => i.type === "launchEnding");
  assert.equal(notice.length, 1);
  assert.equal(notice[0].fireAt, morningOf(12));
  assert.ok(notice[0].body.includes("20 December"), notice[0].body);
  assert.deepEqual(delivered.filter((i) => !["day1", "day3", "day7", "day30", "launchEnding"].includes(i.type)), []);
});

test("plan 11: sixteen days away after action 3: nine mornings, the last line, then nothing", () => {
  const start = "2026-12-03";
  const state = (d) => {
    const key = addDays(start, d);
    return { now: msOfKey(key) + 10 * H, key, view: done(3), run: { enrolledOn: "2026-12-01", completions: completions(3) } };
  };
  const { delivered, pending } = walk({ days: 20, openOn: (d) => d === 0, state });
  const on = (type) => delivered.filter((i) => i.type === type).map((i) => Math.round((i.fireAt - msOfKey(start)) / DAY - 9 / 24));
  assert.deepEqual(on("morning"), [1, 2, 3, 4, 5, 7, 9, 11, 13]);
  assert.deepEqual(on("stillHere"), [15]);
  assert.equal(delivered.length, 10);
  assert.deepEqual(pending, []);
});

test("plan: the signature moves with an id or a word, and only then", () => {
  const items = device(wantedPlan(base({ view: card(2, "active"), row: row({ state: "active" }) })));
  assert.equal(signatureOf(items), signatureOf(device(wantedPlan(base({ view: card(2, "active"), row: row({ state: "active" }) })))));
  assert.notEqual(signatureOf(items), signatureOf(items.slice(1)));
  assert.notEqual(signatureOf(items), signatureOf([{ ...items[0], body: "edited" }, ...items.slice(1)]));
  assert.notEqual(signatureOf(items), signatureOf(device(wantedPlan(base({ view: card(2, "waiting") })))));
});
