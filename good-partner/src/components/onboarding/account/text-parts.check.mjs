// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/account/text-parts.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { splitAround } from "./text-parts.ts";

const B = (text) => ({ text, bold: true });
const P = (text) => ({ text, bold: false });

test("no token: one plain part", () => {
  assert.deepEqual(splitAround("Check your email", "email", "sam@example.com"), [P("Check your email")]);
});
test("the token at the start, in the middle, at the end", () => {
  assert.deepEqual(splitAround("{email} has an account.", "email", "sam@x.io"), [B("sam@x.io"), P(" has an account.")]);
  assert.deepEqual(splitAround("We sent it to {email}. Open it.", "email", "sam@x.io"), [P("We sent it to "), B("sam@x.io"), P(". Open it.")]);
  assert.deepEqual(splitAround("Sent to {email}", "email", "sam@x.io"), [P("Sent to "), B("sam@x.io")]);
});
test("two occurrences", () => {
  assert.deepEqual(splitAround("{email} or {email}", "email", "a@b.co"), [B("a@b.co"), P(" or "), B("a@b.co")]);
});
test("an empty value still gives a bold part", () => {
  assert.deepEqual(splitAround("To {email}.", "email", ""), [P("To "), B(""), P(".")]);
});
