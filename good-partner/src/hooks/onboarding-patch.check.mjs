// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/onboarding-patch.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { together } from "../utils/loop/me-facts.ts";
import { completeOnboardingSteps, OnboardingError, onboardingProfilePatch, TOGETHER_MONTHS_MAX } from "./onboarding-patch.ts";

const SCORES = { presence: 42, expression: 38, initiative: 51, resilience: 60, curiosity: 55, reliability: 47 };
const R = { scores: SCORES, blindspot: "expression", living: "cohabitants", state: "strained", togetherMonths: 76, freeText: "  hello  ", programId: 2 };
const NONE = { baselineScores: null };
const throws = (r, reason) => assert.throws(() => onboardingProfilePatch({ ...R, ...r }, NONE), (e) => e instanceof OnboardingError && e.reason === reason);

test("onboardingProfilePatch: a full result writes exactly the six baseline ids, with the rest", () => {
  const p = onboardingProfilePatch(R, NONE);
  assert.deepEqual(Object.keys(p.baselineScores).sort(), Object.keys(SCORES).sort());
  assert.deepEqual(p.baselineScores, SCORES);
  assert.equal(p.relationshipAgeMonths, 76);
  assert.equal(p.livingSituation, "cohabitants");
  assert.equal(p.relationshipState, "strained");
  assert.equal(p.blindspotDimension, "expression");
  assert.equal(p.onboardingFreeText, "hello");
});
test("#42, #51: missing curiosity, {}, NaN and 101 each throw scores-incomplete (master returned silently and stamped)", () => {
  const { curiosity, ...missing } = SCORES;
  void curiosity;
  throws({ scores: missing }, "scores-incomplete");
  throws({ scores: {} }, "scores-incomplete");
  throws({ scores: { ...SCORES, presence: NaN } }, "scores-incomplete");
  throws({ scores: { ...SCORES, presence: 101 } }, "scores-incomplete");
});
test('"120 years": 1440, 0 and 12.5 months throw together-out-of-range; 1 and 1200 pass', () => {
  throws({ togetherMonths: 1440 }, "together-out-of-range");
  throws({ togetherMonths: 0 }, "together-out-of-range");
  throws({ togetherMonths: 12.5 }, "together-out-of-range");
  assert.equal(onboardingProfilePatch({ ...R, togetherMonths: 1 }, NONE).relationshipAgeMonths, 1);
  assert.equal(onboardingProfilePatch({ ...R, togetherMonths: TOGETHER_MONTHS_MAX }, NONE).relationshipAgeMonths, 1200);
});
test('"120 years": 120 months reads as 10 years through F2\'s together', () => {
  const months = onboardingProfilePatch({ ...R, togetherMonths: 120 }, NONE).relationshipAgeMonths;
  assert.deepEqual(together({ months, sinceKey: "2026-12-01", nowKey: "2026-12-01" }), { n: 10, unit: "years" });
});
test("onboardingProfilePatch: an existing baseline is left out; the rest is still written", () => {
  const p = onboardingProfilePatch(R, { baselineScores: SCORES });
  assert.equal("baselineScores" in p, false);
  assert.equal(p.relationshipAgeMonths, 76);
  assert.equal(p.livingSituation, "cohabitants");
});
test("onboardingProfilePatch: free text of spaces is null; 1200 characters are cut to 1000", () => {
  assert.equal(onboardingProfilePatch({ ...R, freeText: "    " }, NONE).onboardingFreeText, null);
  assert.equal(onboardingProfilePatch({ ...R, freeText: "x".repeat(1200) }, NONE).onboardingFreeText.length, 1000);
});
test("completeOnboardingSteps: the four inputs; stamp is always last and never before enrol", () => {
  assert.deepEqual(completeOnboardingSteps({ anyRun: false, onboarded: false }), ["answers", "enrol", "stamp"]);
  assert.deepEqual(completeOnboardingSteps({ anyRun: false, onboarded: true }), ["answers", "enrol", "stamp"]);
  assert.deepEqual(completeOnboardingSteps({ anyRun: true, onboarded: false }), ["stamp"]);
  assert.deepEqual(completeOnboardingSteps({ anyRun: true, onboarded: true }), []);
  for (const anyRun of [true, false]) for (const onboarded of [true, false]) {
    const s = completeOnboardingSteps({ anyRun, onboarded });
    if (s.length) assert.equal(s.at(-1), "stamp");
  }
});
