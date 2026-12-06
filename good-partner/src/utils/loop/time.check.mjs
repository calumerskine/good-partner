// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/time.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, clock, clockOf, fromWall, keyOf, mondayOf, msOfKey, toWall } from "./time.ts";

// Imports are hoisted, so this is the first thing that runs; nothing reads the zone at import.
process.env.TZ = "Europe/London";

const at = (iso) => Date.parse(iso + ":00Z");

test("toWall reads the device's clock", () => {
  assert.equal(toWall(new Date("2026-07-01T08:00:00Z")), Date.parse("2026-07-01T09:00:00Z")); // BST
  assert.equal(toWall(new Date("2026-01-15T08:00:00Z")), Date.parse("2026-01-15T08:00:00Z")); // GMT
});

test("fromWall is its inverse", () => {
  assert.equal(fromWall(Date.parse("2026-07-01T09:00:00Z")).toISOString(), "2026-07-01T08:00:00.000Z");
  for (let m = 1; m <= 12; m++)
    for (const t of ["09:00", "23:30"]) {
      const w = at(`2026-${String(m).padStart(2, "0")}-01T${t}`);
      assert.equal(toWall(fromWall(w)), w, `${m} ${t}`);
    }
});

test("the spring gap moves forward an hour", () => {
  const instant = fromWall(at("2026-03-29T01:30"));
  assert.equal(instant.toISOString(), "2026-03-29T01:30:00.000Z");
  assert.equal(toWall(instant), at("2026-03-29T02:30"));
});

test("the autumn overlap takes the earlier", () => {
  assert.equal(fromWall(at("2026-10-25T01:30")).toISOString(), "2026-10-25T00:30:00.000Z");
});

test("toWall in a zone three-quarters of an hour off", () => {
  process.env.TZ = "Pacific/Chatham";
  try {
    assert.equal(toWall(new Date("2026-07-01T08:00:00Z")), at("2026-07-01T20:45"));
    assert.equal(fromWall(at("2026-07-01T20:45")).toISOString(), "2026-07-01T08:00:00.000Z");
  } finally {
    process.env.TZ = "Europe/London";
  }
});

test("day keys, Mondays and clock times", () => {
  assert.equal(keyOf(at("2026-12-02T23:59")), "2026-12-02");
  assert.equal(msOfKey("2026-12-02"), at("2026-12-02T00:00"));
  assert.equal(addDays("2026-11-30", 1), "2026-12-01");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-01-01", -1), "2026-12-31");
  assert.equal(addDays("2026-03-28", 2), "2026-03-30"); // the clocks change on the 29th; keys do not notice
  assert.equal(mondayOf("2026-12-06"), "2026-11-30");
  assert.equal(mondayOf("2026-11-30"), "2026-11-30");
  assert.equal(clock("09:00"), "9:00");
  assert.equal(clock("18:30"), "18:30");
  assert.equal(clockOf(at("2026-12-02T07:15")), "7:15");
});

test("one time formatter (the walk, D7): every shown time is clock()'s 24-hour H:MM, the lab's form", async () => {
  const { clockAt } = await import("./time.ts");
  const ms = at("2026-12-02T04:55");
  assert.equal(clockAt(ms), "04:55");
  assert.equal(clockOf(ms), clock(clockAt(ms)));
  assert.equal(clockOf(ms), "4:55");
  assert.equal(clock("18:30"), "18:30");
  assert.equal(clock("09:00"), "9:00");
  // No other file builds a time of day from hours and minutes.
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const root = new URL("../../", import.meta.url).pathname;
  const builders = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(f) && !/check/.test(f)) {
        if (/get(UTC)?Hours\(\)\)?\}?:\$\{|\$\{pad\(\w*\.?get(UTC)?Hours/.test(readFileSync(p, "utf8"))) builders.push(p.slice(root.length));
      }
    }
  };
  walk(root);
  assert.deepEqual(builders.filter((p) => p !== "utils/loop/time.ts" && !p.startsWith("components/dev/")), []);
});
