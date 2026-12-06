// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/spoken.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { spokenJoin } from "./spoken.ts";

test("spokenJoin: one full stop between sentences, never two (the walk, D9)", () => {
  assert.equal(
    spokenJoin(["First one, done. The hardest one is behind you.", "Plan Something", "Done"]),
    "First one, done. The hardest one is behind you. Plan Something. Done",
  );
  assert.equal(spokenJoin(["A", "B"]), "A. B");
  assert.equal(spokenJoin(["Really?", "Yes!", "Wait…", "Go"]), "Really? Yes! Wait… Go");
  assert.equal(spokenJoin(["A. ", "  ", "", "B"]), "A. B");
  assert.equal(spokenJoin([]), "");
});
