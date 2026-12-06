// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/notifications/device-list.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { canRemindLater } from "../loop/notification-plan.ts";
import { listOwner, parseDeviceList, sessionLossClears, pruneDeviceList, scheduledToday, sentToday, sentTypes, serializeDeviceList } from "./device-list.ts";

const H = 3_600_000;
const TODAY = "2026-12-02";
const NOW = Date.parse(`${TODAY}T10:00:00Z`);
const item = (type, h, key = TODAY, o = {}) => {
  const fireAt = NOW + h * H;
  return { id: `gp.${type}.${key}.${fireAt}`, type, key, at: fireAt, fireAt, body: `${type} line`, category: null, ...o };
};

const morning = item("morning", -1);
const reminder = item("reminder", 8);
const evening = item("evening", 10, TODAY, { category: "evening" });
const notice = item("launchEnding", 23, "2026-12-03", { date: "2026-12-06" });

test("list: nothing, junk, another version and another user's all read as empty", () => {
  assert.deepEqual(parseDeviceList(null, "u1"), []);
  assert.deepEqual(parseDeviceList("", "u1"), []);
  assert.deepEqual(parseDeviceList("{not json", "u1"), []);
  assert.deepEqual(parseDeviceList(JSON.stringify({ v: 2, userId: "u1", items: [morning] }), "u1"), []);
  assert.deepEqual(parseDeviceList(serializeDeviceList("u2", [morning]), "u1"), []);
  assert.deepEqual(parseDeviceList(JSON.stringify({ v: 1, userId: "u1", items: [{ id: 3 }] }), "u1"), []);
  assert.deepEqual(parseDeviceList(JSON.stringify({ v: 1, userId: "u1", items: [{ ...morning, type: "weekly" }] }), "u1"), []);
});

test("list: a round trip returns the items, and names its owner", () => {
  const items = [morning, reminder, evening, notice];
  const raw = serializeDeviceList("u1", items);
  assert.deepEqual(parseDeviceList(raw, "u1"), items);
  assert.equal(listOwner(raw), "u1");
  assert.equal(listOwner(null), null);
  assert.equal(listOwner("[]"), null);
});

test("list: prune drops yesterday's passed morning and keeps a passed day1 from a month ago", () => {
  const yesterday = item("morning", -25, "2026-12-01");
  const day1 = item("day1", -24 * 30, "2026-11-02");
  const older = item("day1", -24 * 31, "2026-11-01");
  const out = pruneDeviceList([older, day1, yesterday, morning, reminder], NOW, TODAY);
  assert.deepEqual(out, [day1, morning, reminder]);
});

test("list: sentToday and scheduledToday count by key and by now", () => {
  const items = [item("morning", -25, "2026-12-01"), morning, reminder, item("morning", 23, "2026-12-03")];
  assert.equal(sentToday(items, NOW, TODAY), 1);
  assert.equal(scheduledToday(items, NOW, TODAY), 1);
  assert.equal(sentToday(items, NOW + 9 * H, TODAY), 2);
  assert.equal(scheduledToday(items, NOW + 9 * H, TODAY), 0);
  assert.equal(sentToday(items, NOW, "2026-12-01"), 1);
});

test("list: today's morning passed and a reminder pending: no Later today for a pulled card", () => {
  const items = [morning, reminder];
  assert.equal(canRemindLater({ sentToday: sentToday(items, NOW, TODAY), scheduledToday: scheduledToday(items, NOW, TODAY) }), false);
  assert.equal(canRemindLater({ sentToday: sentToday([morning], NOW, TODAY), scheduledToday: scheduledToday([morning], NOW, TODAY) }), true);
});

test("list: sentTypes names each type that went out, once", () => {
  const items = [item("day1", -48, "2026-11-30"), item("day1", -47, "2026-11-30"), morning, reminder];
  assert.deepEqual(sentTypes(items, NOW).sort(), ["day1", "morning"]);
});

// Final review M3: a session lost without sign-out (a refresh token refused) leaves no reminders of the old user.
test("session loss: a user's session going to none clears the device", () => {
  assert.equal(sessionLossClears({ before: "u1", after: null, halted: false }), true);
});
test("session loss: a sign-out or delete already cleared it; a cold start, a switch or a stay clear nothing", () => {
  assert.equal(sessionLossClears({ before: "u1", after: null, halted: true }), false);
  assert.equal(sessionLossClears({ before: null, after: null, halted: false }), false);
  assert.equal(sessionLossClears({ before: "u1", after: "u2", halted: false }), false);
  assert.equal(sessionLossClears({ before: "u1", after: "u1", halted: false }), false);
});
