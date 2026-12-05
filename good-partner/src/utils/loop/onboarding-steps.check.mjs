// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/onboarding-steps.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { leftCount, onboardingSteps, QUIZ_ADVANCE, quizAdvances } from "./onboarding-steps.ts";
import { QUIZ } from "./fixtures.mjs";

test("the count: 15 on Setup, 1 on the last question, hidden on the free text", () => {
  const steps = onboardingSteps(QUIZ);
  const left = (kind, n = 0) => leftCount(steps, steps.findIndex((s) => s.kind === kind && (s.index ?? 0) === n));
  assert.equal(steps.filter((s) => s.kind === "question").length, 13);
  assert.equal(left("welcome"), 0);
  assert.equal(left("setup"), 15); // the intro, 13 questions and the free text
  assert.equal(left("intro"), 14);
  assert.equal(left("question", 0), 13);
  assert.equal(left("question", 12), 1);
  assert.equal(left("text"), 0);
  assert.equal(left("results"), 0);
  // It follows the list: a flow with one question fewer counts one fewer everywhere.
  const shorter = onboardingSteps(QUIZ.slice(1));
  assert.equal(leftCount(shorter, 1), 14);
});

test("the count: a list that carries the free text counts it once", () => {
  const steps = onboardingSteps([...QUIZ, { key: "open", isOpenText: true }]);
  assert.equal(steps.filter((s) => s.kind === "question").length, 13);
  assert.equal(steps.filter((s) => s.kind === "text").length, 1);
  assert.equal(leftCount(steps, steps.findIndex((s) => s.kind === "setup")), 15);
  assert.ok(!steps.some((s) => s.key === "open"));
});

test("round 3: one tap moves on, the beat of Did it, and the soft offer's wait · onboarding-steps", () => {
  // A pick moves on by itself on a question, and only there; never with a screen reader, where Continue is the way.
  const question = { kind: "question", index: 0, key: "presence_1" };
  assert.equal(QUIZ_ADVANCE, 350);
  assert.equal(quizAdvances({ step: question }), true);
  assert.equal(quizAdvances({ step: question, screenReader: true }), false);
  assert.equal(quizAdvances({ step: { kind: "text" } }), false);
  assert.equal(quizAdvances({ step: null }), false);
});
