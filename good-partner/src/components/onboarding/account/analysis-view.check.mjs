// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/account/analysis-view.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { analysisAccepts } from "../../../utils/loop/analysis.ts";
import { analysisKey, analysisView } from "./analysis-view.ts";

const NAMES = ["Staying curious", "Getting through this"];
const INPUT = {
  scores: { presence: 62, expression: 35, initiative: 50, resilience: 44, curiosity: 41, reliability: 80 },
  state: "thriving",
  living: "cohabitants",
  freeText: "More time together.",
  answers: [{ question: "Q1?", answer: "Often", dimension: "presence" }],
  blindSpot: null,
  togetherMonths: 40,
  primary: "curiosity",
  top: "reliability",
  fallback: "Your strongest area is Reliability. Curiosity is where you have the most room to grow.",
  programNames: NAMES,
  timeoutMs: 4000,
};
const GOOD = "You follow through, and it shows. Where your answers get quieter is the asking.";
const BAD = "Staying curious will help. Reliability is a strength.";
const base = { input: INPUT, cached: null, settled: undefined, data: undefined, error: false, timedOut: false, accepts: analysisAccepts };
const FALLBACK = { status: "fallback", text: INPUT.fallback };

test("no input is loading", () => {
  assert.deepEqual(analysisView({ ...base, input: null, data: { text: GOOD, fallback: false } }), { status: "loading", text: "" });
});
test("a cached text: the fallback reads fallback, an accepted text ready, anything else the fallback", () => {
  assert.deepEqual(analysisView({ ...base, cached: INPUT.fallback }), FALLBACK);
  assert.deepEqual(analysisView({ ...base, cached: GOOD }), { status: "ready", text: GOOD });
  assert.deepEqual(analysisView({ ...base, cached: BAD }), FALLBACK);
  // The cached text wins over a settled view and data.
  assert.deepEqual(analysisView({ ...base, cached: GOOD, settled: FALLBACK, data: { text: BAD, fallback: false } }), { status: "ready", text: GOOD });
});
test("an empty cached text is no cache", () => {
  assert.deepEqual(analysisView({ ...base, cached: "" }), { status: "loading", text: "" });
});
test("a settled view stays", () => {
  const ready = { status: "ready", text: GOOD };
  assert.deepEqual(analysisView({ ...base, settled: ready, error: true }), ready);
});
test("the model's accepted text is ready", () => {
  assert.deepEqual(analysisView({ ...base, data: { text: GOOD, fallback: false } }), { status: "ready", text: GOOD });
});
test("a refused text, the function's fallback, an error, a timeout: the fallback", () => {
  assert.deepEqual(analysisView({ ...base, data: { text: BAD, fallback: false } }), FALLBACK);
  assert.deepEqual(analysisView({ ...base, data: { text: "Something else.", fallback: true } }), FALLBACK);
  assert.deepEqual(analysisView({ ...base, error: true }), FALLBACK);
  assert.deepEqual(analysisView({ ...base, timedOut: true }), FALLBACK);
});
test("waiting is loading", () => {
  assert.deepEqual(analysisView(base), { status: "loading", text: "" });
});
test("a timed-out view stays the fallback when the data arrives later", () => {
  const first = analysisView({ ...base, timedOut: true });
  assert.deepEqual(analysisView({ ...base, settled: first, timedOut: true, data: { text: GOOD, fallback: false } }), FALLBACK);
});
test("analysisKey ignores timeoutMs and key order, and sees the free text", () => {
  const reordered = Object.fromEntries(Object.entries(INPUT).reverse());
  assert.equal(analysisKey({ ...INPUT, timeoutMs: 9000 }), analysisKey(INPUT));
  assert.equal(analysisKey(reordered), analysisKey(INPUT));
  assert.notEqual(analysisKey({ ...INPUT, freeText: "Less arguing." }), analysisKey(INPUT));
  assert.equal(analysisKey(INPUT).includes("timeoutMs"), false);
});
