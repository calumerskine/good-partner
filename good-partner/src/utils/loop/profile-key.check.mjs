// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/profile-key.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { profileKey } from "./profile-key.ts";

test("profile key", () => {
  const all = () => true, p8 = (k) => !k.includes("drifting");
  assert.equal(profileKey("cohabitants", "thriving", all), "canonical");
  assert.equal(profileKey("cohabitants", "strained", all), "canonical");
  assert.equal(profileKey("cohabitants", "drifting", all), "drifting");
  assert.equal(profileKey("ldr", "drifting", all), "ldr-drifting");
  assert.equal(profileKey("separated", "drifting", p8), "separated"); // program 8: drop the drifting part
});
