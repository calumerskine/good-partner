// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/stat-tiles-layout.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { statTileFills } from "./stat-tiles-layout.ts";

// The lab's `.stats-r1` is `grid-template-columns: auto auto 1fr`: the tiles before the last size to their content,
// the last takes what is left (review me I1).
test("only the last of three tiles fills the row", () => {
  assert.deepEqual([0, 1, 2].map((i) => statTileFills(i, 3)), [false, false, true]);
});

test("a single tile fills the row", () => {
  assert.equal(statTileFills(0, 1), true);
});
