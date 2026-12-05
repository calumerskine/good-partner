// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/me-facts.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { bandOf, blindSpotFact, monthsBetween, together } from "./me-facts.ts";
import { lowest, strongest } from "./scores.ts";
import { ORDER } from "./fixtures.mjs";

test("time together: months under a year, whole years after, never months read as years", () => {
  const t = (months, sinceKey = null, nowKey = null) => together({ months, sinceKey, nowKey });
  assert.deepEqual(t(120), { n: 10, unit: "years" }); // 10 years stored as 120 months: the build read "120 years"
  assert.deepEqual(t(1), { n: 1, unit: "month" });
  assert.deepEqual(t(11), { n: 11, unit: "months" });
  assert.deepEqual(t(12), { n: 1, unit: "year" });
  assert.deepEqual(t(23), { n: 1, unit: "year" });
  assert.deepEqual(t(24), { n: 2, unit: "years" });
  assert.equal(t(0), null); assert.equal(t(undefined), null); assert.equal(t(null), null);
  // It grows with the calendar from the day it was given.
  assert.deepEqual(t(11, "2026-12-01", "2026-12-31"), { n: 11, unit: "months" });
  assert.deepEqual(t(11, "2026-12-01", "2027-01-01"), { n: 1, unit: "year" });
  assert.deepEqual(t(33, "2026-12-15", "2027-03-14"), { n: 2, unit: "years" }); // two whole months later: 35
  assert.deepEqual(t(33, "2026-12-15", "2027-03-15"), { n: 3, unit: "years" });
  assert.equal(monthsBetween("2026-12-10", "2026-12-01"), 0); // a clock set back takes nothing away
});
test("where to grow and the blind spot", () => {
  const scores = { presence: 61, expression: 44, initiative: 54, curiosity: 44, reliability: 58, resilience: 63 };
  assert.equal(lowest(scores, ORDER), "expression"); // a tie goes to the config order
  assert.equal(strongest(scores, ORDER), "resilience");
  assert.deepEqual(blindSpotFact("curiosity", scores, ORDER), { kind: "match", picked: "curiosity", lowest: "curiosity" }); // tied with the lowest: never a mismatch
  assert.deepEqual(blindSpotFact("presence", scores, ORDER), { kind: "differ", picked: "presence", lowest: "expression" });
  assert.equal(blindSpotFact(null, scores, ORDER), null);
  assert.equal(blindSpotFact("warmth", scores, ORDER), null);
});
test("the band a score falls in", () => {
  const bands = [{ min: 0, max: 39, copy: "low" }, { min: 40, max: 60, copy: "mid" }, { min: 61, max: 100, copy: "high" }];
  assert.equal(bandOf(bands, 39).copy, "low"); assert.equal(bandOf(bands, 40).copy, "mid"); assert.equal(bandOf(bands, 100).copy, "high");
  assert.equal(bandOf(undefined, 50), null); assert.equal(bandOf(bands, 101), null);
});
