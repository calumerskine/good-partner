// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/account/control-look.check.mjs
// How each of the account form's controls looks (spec 10 §4.3; screen review program/onboarding I4). While a
// request is out, the control that sent it spins and every other one is off; after a failed save every one is
// off (the user is already signed in). Off means dimmed and announced as disabled, not only inert.
import assert from "node:assert/strict";
import { test } from "node:test";
import { controlLook } from "./control-look.ts";

test("nothing out: every control is live", () => {
  for (const c of ["apple", "google", "email", "field", "signIn"]) {
    assert.equal(controlLook(c, { inert: false, pending: null }), "live");
  }
});

test("a request out: the one that sent it spins, the rest are off", () => {
  const s = { inert: true, pending: "google" };
  assert.equal(controlLook("google", s), "spinning");
  assert.equal(controlLook("apple", s), "off");
  assert.equal(controlLook("email", s), "off");
  assert.equal(controlLook("field", s), "off");
  assert.equal(controlLook("signIn", s), "off");
});

test("an email request out: the email button spins, the field is off", () => {
  const s = { inert: true, pending: "email" };
  assert.equal(controlLook("email", s), "spinning");
  assert.equal(controlLook("field", s), "off");
});

test("a failed save (inert, nothing pending): every control is off", () => {
  for (const c of ["apple", "google", "email", "field", "signIn"]) {
    assert.equal(controlLook(c, { inert: true, pending: null }), "off");
  }
});
