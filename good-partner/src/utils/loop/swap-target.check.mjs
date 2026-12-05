// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/swap-target.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { swapTarget } from "./swap-target.ts";

test("swap target: the backup, or the alternate when an earlier swap already used it", () => {
  const entry = { backup: "b", alternate: "x" };
  assert.equal(swapTarget(entry, ["a", "c"]), "b");
  assert.equal(swapTarget(entry, ["a", "b"]), "x");
  assert.equal(swapTarget(entry, ["b", "x"]), null);
});
