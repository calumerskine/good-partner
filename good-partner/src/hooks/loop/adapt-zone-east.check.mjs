// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/loop/adapt-zone-east.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { keyOfStamp, stampForKey, wallToInstant } from "./adapt.ts";
import { msOfKey } from "../../utils/loop/time.ts";

// UTC+14. The zone is read lazily by Date, so setting it here, before any test runs, is enough.
process.env.TZ = "Pacific/Kiritimati";

const KEYS = ["2027-03-27", "2027-03-28", "2027-10-31", "2026-12-31", "2027-01-01"];

// Final review M2: a day key is stored as its noon in UTC, so a stamp reads back as the same date in any zone.
test("UTC+14: a day key is stamped as its noon in UTC", () => {
  for (const k of KEYS) assert.equal(stampForKey(k), `${k}T12:00:00.000Z`);
});
test("UTC+14: a stamp written in any zone reads back as its own date here", () => {
  for (const k of KEYS) {
    assert.equal(keyOfStamp(stampForKey(k)), k);
    assert.equal(keyOfStamp(`${k}T12:00:00+00:00`), k); // as Postgres returns it
  }
});
test("UTC+14: a row stamped in the old form (local noon, written in this zone) still reads its date", () => {
  for (const k of KEYS) assert.equal(keyOfStamp(wallToInstant(msOfKey(k) + 12 * 60 * 60 * 1000)), k);
});
