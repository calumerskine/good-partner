// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/loop/adapt-zone.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { instantToWall, keyOfStamp, stampForKey, wallToInstant } from "./adapt.ts";

// The zone is read lazily by Date, so setting it here, before any test runs, is enough.
process.env.TZ = "Pacific/Chatham";

test("adapt-zone 1: at UTC+13:45 an instant reads as wall midnight on the next day and writes back the same", () => {
  const w = instantToWall("2026-12-02T10:15:00.000Z");
  assert.equal(new Date(w).toISOString().slice(0, 16), "2026-12-03T00:00");
  assert.equal(wallToInstant(w), "2026-12-02T10:15:00.000Z");
});
test("adapt-zone 6: a day key crosses the stamp column and comes back the same", () => {
  for (const k of ["2027-03-27", "2027-03-28", "2027-03-29", "2027-10-31", "2026-12-31"]) assert.equal(keyOfStamp(stampForKey(k)), k);
});
