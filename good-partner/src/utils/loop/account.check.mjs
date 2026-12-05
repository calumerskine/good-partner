// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/account.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { emailOk, hiddenEmail, needsConfirm } from "./account.ts";

test("the Me tab: an address Apple has hidden is not shown", () => {
  assert.equal(hiddenEmail({ via: "apple", email: "x7k2m9qd4f@privaterelay.appleid.com" }), true);
  assert.equal(hiddenEmail({ via: "apple", email: "sam@icloud.com" }), false);
  assert.equal(hiddenEmail({ via: "email", email: "sam@privaterelay.appleid.com" }), false); // typed by hand: theirs
  assert.equal(hiddenEmail(null), false);
});
test("email: enough of an address to send a link to", () => {
  assert.equal(emailOk(" sam@example.com "), true);
  for (const bad of ["", "sam", "sam@", "sam@example", "sam @example.com"]) assert.equal(emailOk(bad), false, bad);
  assert.equal(emailOk(null), false);
});
test("the confirm row: only an email account whose link has not been opened", () => {
  assert.equal(needsConfirm({ via: "email", confirmed: false }), true);
  assert.equal(needsConfirm({ via: "email", confirmed: true }), false);
  assert.equal(needsConfirm({ via: "apple", confirmed: true }), false);
  assert.equal(needsConfirm(undefined), false);
});
