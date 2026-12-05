// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/account-of.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { accountOf } from "./account-of.ts";

test("accountOf: no user is null", () => {
  assert.equal(accountOf(null), null);
});
test("accountOf: a bare guest", () => {
  assert.deepEqual(accountOf({ is_anonymous: true, email: "", new_email: null }), { via: "guest", email: null, confirmed: false, hidden: false });
});
test("accountOf: a guest with new_email is an unconfirmed email account at that address", () => {
  assert.deepEqual(accountOf({ is_anonymous: true, new_email: "sam@example.com" }), { via: "email", email: "sam@example.com", confirmed: false, hidden: false });
});
test("accountOf: Apple is confirmed, and hidden behind the private relay as F2's hiddenEmail says", () => {
  const relay = accountOf({ email: "x1@privaterelay.appleid.com", app_metadata: { providers: ["apple"] } });
  assert.deepEqual(relay, { via: "apple", email: "x1@privaterelay.appleid.com", confirmed: true, hidden: true });
  assert.equal(accountOf({ email: "sam@icloud.com", app_metadata: { providers: ["apple"] } }).hidden, false);
});
test("accountOf: Google is confirmed and never hidden", () => {
  assert.deepEqual(accountOf({ email: "x1@privaterelay.appleid.com", app_metadata: { providers: ["google"] } }), {
    via: "google",
    email: "x1@privaterelay.appleid.com",
    confirmed: true,
    hidden: false,
  });
});
test("accountOf: an email account, confirmed or not", () => {
  assert.deepEqual(accountOf({ email: "sam@example.com", email_confirmed_at: "2026-12-01T10:00:00Z", app_metadata: { providers: ["email"] } }), { via: "email", email: "sam@example.com", confirmed: true, hidden: false });
  assert.equal(accountOf({ email: "sam@example.com", email_confirmed_at: null, app_metadata: { providers: ["email"] } }).confirmed, false);
});
