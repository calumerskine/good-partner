// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/notifications/tap-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { card, done, locked } from "../loop/fixtures.mjs";
import { readResponse, recordFate, routeTap, tapExpired } from "./tap-rules.ts";

const DEFAULT = "expo.modules.notifications.actions.DEFAULT";
const KEY = "2026-12-02";
const U = "user-a";
const res = (actionIdentifier, data, o = {}) => ({ requestId: "gp.evening.2026-12-02.1", actionIdentifier, date: 1000, data, ...o });

test("taps: a response is read into its type, key and action", () => {
  assert.deepEqual(readResponse(res(DEFAULT, { type: "day3", key: KEY, uid: U }), DEFAULT), {
    id: "gp.evening.2026-12-02.1|open|1000",
    type: "day3",
    key: KEY,
    action: "open",
    uid: U,
  });
  assert.equal(readResponse(res("didIt", { type: "evening", key: KEY }), DEFAULT).action, "didIt");
  assert.equal(readResponse(res("notToday", { type: "evening", key: KEY }), DEFAULT).action, "notToday");
  assert.equal(readResponse(res("something.else", { type: "evening", key: KEY }), DEFAULT).action, "open");
});

test("taps: an old notification with no data opens Today; a bad key is no key", () => {
  assert.deepEqual(readResponse(res(DEFAULT, undefined), DEFAULT), { id: "gp.evening.2026-12-02.1|open|1000", type: "morning", key: null, action: "open", uid: null });
  assert.equal(readResponse(res(DEFAULT, { type: "weekly", key: "yesterday" }), DEFAULT).type, "morning");
  assert.equal(readResponse(res(DEFAULT, { type: "evening", key: "yesterday" }), DEFAULT).key, null);
});

test("taps: the id tells the plain tap, the action and a second delivery apart", () => {
  const ids = new Set([
    readResponse(res(DEFAULT, {}), DEFAULT).id,
    readResponse(res("didIt", {}), DEFAULT).id,
    readResponse(res(DEFAULT, {}, { date: 2000 }), DEFAULT).id,
  ]);
  assert.equal(ids.size, 3);
  assert.equal(readResponse(res(DEFAULT, {}), DEFAULT).id, readResponse(res(DEFAULT, {}), DEFAULT).id);
});

const tap = (action, o = {}) => ({ id: "t", type: "evening", key: KEY, action, uid: U, ...o });
const active = { key: KEY, view: card(2, "active"), userId: U };

test("taps: a plain tap opens what its type opens", () => {
  assert.deepEqual(routeTap(tap("open", { type: "day1" }), active), { kind: "open", type: "day1" });
  assert.deepEqual(routeTap(tap("open", { type: "morning", key: null }), active), { kind: "open", type: "morning" });
});

test("taps: Did it on today's open card hands Today the intent", () => {
  assert.deepEqual(routeTap(tap("didIt"), active), { kind: "didIt" });
  assert.deepEqual(routeTap(tap("didIt"), { key: KEY, view: card(2, "waiting"), userId: U }), { kind: "didIt" });
});

test("taps: Did it tapped the next morning opens Today, with no intent", () => {
  assert.deepEqual(routeTap(tap("didIt"), { key: "2026-12-03", view: card(3, "waiting"), userId: U }), { kind: "open", type: "evening" });
  assert.deepEqual(routeTap(tap("didIt"), { key: KEY, view: done(2), userId: U }), { kind: "open", type: "evening" });
});

test("taps: Not today on today's open card closes the day", () => {
  assert.deepEqual(routeTap(tap("notToday"), active), { kind: "notToday" });
});

test("taps: Not today anywhere else is ignored: a done card, a closed one, the next day, locked", () => {
  assert.deepEqual(routeTap(tap("notToday"), { key: KEY, view: done(2), userId: U }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday"), { key: KEY, view: card(2, "closed"), userId: U }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday"), { key: "2026-12-03", view: card(3, "waiting"), userId: U }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday"), { key: KEY, view: locked(6), userId: U }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday", { key: null }), active), { kind: "ignore" });
});

test("taps: a notification set for another user does nothing, whatever is pressed", () => {
  // A's evening check left in the shade after A signed out; B is signed in with today's card open.
  const b = { ...active, userId: "user-b" };
  assert.deepEqual(routeTap(tap("notToday"), b), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("didIt"), b), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("open", { type: "day1" }), b), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday"), { ...active, userId: null }), { kind: "ignore" });
  assert.equal(readResponse(res("notToday", { type: "evening", key: KEY, uid: U }), DEFAULT).uid, U);
});

test("taps: with no user on it, only a plain tap (the old app's) still opens Today", () => {
  assert.deepEqual(routeTap(tap("open", { type: "morning", uid: null }), active), { kind: "open", type: "morning" });
  assert.deepEqual(routeTap(tap("notToday", { uid: null }), active), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("didIt", { uid: null }), active), { kind: "ignore" });
});

test("taps: one that waited longer than the nav would hold it is dropped, a Not today never", () => {
  const t0 = 1_000_000;
  assert.equal(tapExpired(tap("open", { type: "day1" }), t0, t0 + 10_000), false);
  assert.equal(tapExpired(tap("open", { type: "day1" }), t0, t0 + 10_001), true);
  assert.equal(tapExpired(tap("didIt"), t0, t0 + 60_000), true);
  assert.equal(tapExpired(tap("notToday"), t0, t0 + 60 * 60_000), false);
});

test("taps: the stored Not today is judged on its own record, never removed by another ignored tap", () => {
  const today = { key: KEY, uid: U };
  // Yesterday's Not today (ignored) and today's landed in one drain: today's record still stands and is sent.
  assert.deepEqual(routeTap(tap("notToday", { key: "2026-12-01" }), active), { kind: "ignore" });
  assert.equal(recordFate(today, active, false), "send");
  assert.equal(recordFate(today, active, true), "keep");
  assert.equal(recordFate({ key: "2026-12-01", uid: U }, active, false), "remove");
  assert.equal(recordFate(today, { key: KEY, view: card(2, "closed"), userId: U }, false), "remove");
  assert.equal(recordFate(today, { ...active, userId: "user-b" }, false), "remove");
  assert.equal(recordFate({ key: KEY, uid: null }, active, false), "remove");
});
