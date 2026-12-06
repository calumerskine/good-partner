// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/beat.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BEATS, beatOf } from "./beat.ts";

test("round 3: one tap moves on, the beat of Did it, and the soft offer's wait · beat", () => {
  // The day's first completion plays the whole beat; a second the same day plays the short form.
  assert.equal(beatOf(), "full");
  assert.equal(beatOf({ oneMore: false }), "full");
  assert.equal(beatOf({ oneMore: true }), "short");
  assert.deepEqual(BEATS, { full: 1200, short: 600 });
});
