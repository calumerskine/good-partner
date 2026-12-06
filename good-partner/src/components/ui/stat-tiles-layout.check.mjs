// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/stat-tiles-layout.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { statTileWidth } from "./stat-tiles-layout.ts";

// The lab's `.stats-r1` is `grid-template-columns: auto auto 1fr`: the tiles before the last size to their content,
// the last takes what is left (review me I1).
test("only the last of three tiles fills the row", () => {
  assert.deepEqual(
    [0, 1, 2].map((i) => statTileWidth(i, 3).flexGrow === 1),
    [false, false, true],
  );
});

test("a single tile fills the row", () => {
  assert.equal(statTileWidth(0, 1).flexGrow, 1);
});

// Review 17 I1: at large text sizes a content-sized tile must give way, not push the focus tile out of the card.
test("the content-sized tiles may shrink below their content, so a long label truncates", () => {
  for (const i of [0, 1]) {
    const w = statTileWidth(i, 3);
    assert.equal(w.flexShrink, 1);
    assert.equal(w.flexBasis, "auto");
    assert.equal(w.minWidth, 0);
  }
});

test("the filling tile keeps a floor, so it never goes to zero", () => {
  const w = statTileWidth(2, 3);
  assert.equal(w.flexShrink, 0);
  assert.ok(typeof w.flexBasis === "string" && parseFloat(w.flexBasis) >= 25, `floor ${w.flexBasis}`);
});
