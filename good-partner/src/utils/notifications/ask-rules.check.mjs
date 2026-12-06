// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/notifications/ask-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { askDue, MAX_ASKS } from "./ask-rules.ts";

test("ask: not asked, no Not now or one: due", () => {
  assert.equal(askDue({ status: "undetermined", asks: 0, profileLoaded: true }), true);
  assert.equal(askDue({ status: "undetermined", asks: 1, profileLoaded: true }), true);
});

test("ask: two Not nows: never again", () => {
  assert.equal(MAX_ASKS, 2);
  assert.equal(askDue({ status: "undetermined", asks: 2, profileLoaded: true }), false);
  assert.equal(askDue({ status: "undetermined", asks: 5, profileLoaded: true }), false);
});

test("ask: the system already answered: not due", () => {
  assert.equal(askDue({ status: "granted", asks: 0, profileLoaded: true }), false);
  assert.equal(askDue({ status: "denied", asks: 0, profileLoaded: true }), false);
});

test("ask: no profile: not due", () => {
  assert.equal(askDue({ status: "undetermined", asks: 0, profileLoaded: false }), false);
});
