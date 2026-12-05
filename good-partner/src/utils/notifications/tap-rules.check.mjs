// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/notifications/tap-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { card, done, locked } from "../loop/fixtures.mjs";
import { readResponse, routeTap } from "./tap-rules.ts";

const DEFAULT = "expo.modules.notifications.actions.DEFAULT";
const KEY = "2026-12-02";
const res = (actionIdentifier, data, o = {}) => ({ requestId: "gp.evening.2026-12-02.1", actionIdentifier, date: 1000, data, ...o });

test("taps: a response is read into its type, key and action", () => {
  assert.deepEqual(readResponse(res(DEFAULT, { type: "day3", key: KEY }), DEFAULT), {
    id: "gp.evening.2026-12-02.1|open|1000",
    type: "day3",
    key: KEY,
    action: "open",
  });
  assert.equal(readResponse(res("didIt", { type: "evening", key: KEY }), DEFAULT).action, "didIt");
  assert.equal(readResponse(res("notToday", { type: "evening", key: KEY }), DEFAULT).action, "notToday");
  assert.equal(readResponse(res("something.else", { type: "evening", key: KEY }), DEFAULT).action, "open");
});

test("taps: an old notification with no data opens Today; a bad key is no key", () => {
  assert.deepEqual(readResponse(res(DEFAULT, undefined), DEFAULT), { id: "gp.evening.2026-12-02.1|open|1000", type: "morning", key: null, action: "open" });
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

const tap = (action, o = {}) => ({ id: "t", type: "evening", key: KEY, action, ...o });
const active = { key: KEY, view: card(2, "active") };

test("taps: a plain tap opens what its type opens", () => {
  assert.deepEqual(routeTap(tap("open", { type: "day1" }), active), { kind: "open", type: "day1" });
  assert.deepEqual(routeTap(tap("open", { type: "morning", key: null }), active), { kind: "open", type: "morning" });
});

test("taps: Did it on today's open card hands Today the intent", () => {
  assert.deepEqual(routeTap(tap("didIt"), active), { kind: "didIt" });
  assert.deepEqual(routeTap(tap("didIt"), { key: KEY, view: card(2, "waiting") }), { kind: "didIt" });
});

test("taps: Did it tapped the next morning opens Today, with no intent", () => {
  assert.deepEqual(routeTap(tap("didIt"), { key: "2026-12-03", view: card(3, "waiting") }), { kind: "open", type: "evening" });
  assert.deepEqual(routeTap(tap("didIt"), { key: KEY, view: done(2) }), { kind: "open", type: "evening" });
});

test("taps: Not today on today's open card closes the day", () => {
  assert.deepEqual(routeTap(tap("notToday"), active), { kind: "notToday" });
});

test("taps: Not today anywhere else is ignored: a done card, a closed one, the next day, locked", () => {
  assert.deepEqual(routeTap(tap("notToday"), { key: KEY, view: done(2) }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday"), { key: KEY, view: card(2, "closed") }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday"), { key: "2026-12-03", view: card(3, "waiting") }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday"), { key: KEY, view: locked(6) }), { kind: "ignore" });
  assert.deepEqual(routeTap(tap("notToday", { key: null }), active), { kind: "ignore" });
});
