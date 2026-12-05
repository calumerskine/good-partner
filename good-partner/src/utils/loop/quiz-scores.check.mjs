// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/quiz-scores.check.mjs
// Every user's dimension scores, program match and results graph come out of this function. The old
// calculate-scores.check.mjs's assertions follow the lab case, one test each, titled by the old message.
import assert from "node:assert/strict";
import { test } from "node:test";
import { quizScores } from "./quiz-scores.ts";
import { Q, QUIZ } from "./fixtures.mjs";

test("scoring: the app's calculate-scores, unchanged", () => {
  const all = (i) => Object.fromEntries(QUIZ.filter((q) => !q.isBlindSpot).map((q) => [q.key, `${q.key}-${i}`]));
  // Two answers average, and the average is rounded: (35 + 62) / 2 = 48.5 → 49.
  const mixed = quizScores({ questions: QUIZ, answers: { ...all(1), presence_2: "presence_2-2" } });
  assert.equal(mixed.dimensionScores.presence, 49);
  assert.equal(mixed.dimensionScores.curiosity, 35);
  assert.equal(mixed.blindspotDimension, null);
  // The blind spot takes 15 off its dimension, with a floor of 10.
  assert.equal(quizScores({ questions: QUIZ, answers: { ...all(2), blind_spot: "curiosity" } }).dimensionScores.curiosity, 47);
  assert.equal(quizScores({ questions: QUIZ, answers: { ...all(0), blind_spot: "curiosity" } }).dimensionScores.curiosity, 10);
  // An unanswered question is skipped, not scored as 0; an answer matching no option is skipped too.
  assert.deepEqual(quizScores({ questions: [Q("a", "presence"), Q("b", "presence")], answers: { a: "a-3" } }).dimensionScores, { presence: 90 });
  assert.deepEqual(quizScores({ questions: [Q("a", "presence")], answers: { a: "stale" } }).dimensionScores, {});
  // The free text and the blind spot never score.
  assert.deepEqual(quizScores({ questions: [{ ...Q("t", "presence"), isOpenText: true }], answers: { t: "t-3" } }).dimensionScores, {});
});

// ── The old calculate-scores cases ──
/** A scored quiz question: one dimension, options whose `value` maps to a `score`. */
const q = (key, dimension, scores) => ({ key, dimension, options: scores.map((score, i) => ({ value: `${key}-${i}`, score })) });
const pick = (key, i) => `${key}-${i}`;
const blindspot = (mapsTo) => ({ key: "bs", isBlindSpot: true, options: [{ value: "bs-0", mapsToDimension: mapsTo }] });
const openText = { key: "ot", isOpenText: true };

test("two answers average", () => {
  const questions = [q("a", "presence", [20, 80]), q("b", "presence", [40, 60])];
  assert.deepEqual(quizScores({ questions, answers: { a: pick("a", 1), b: pick("b", 0) } }).dimensionScores, { presence: 60 });
});
test("average is rounded to an integer", () => {
  // 33.33… must round, not truncate or leak a float into the DB column.
  const questions = [q("a", "presence", [10]), q("b", "presence", [30]), q("c", "presence", [60])];
  assert.equal(quizScores({ questions, answers: { a: pick("a", 0), b: pick("b", 0), c: pick("c", 0) } }).dimensionScores.presence, 33);
});
test("dimensions stay separate", () => {
  const questions = [q("a", "presence", [50]), q("b", "curiosity", [70])];
  assert.deepEqual(quizScores({ questions, answers: { a: pick("a", 0), b: pick("b", 0) } }).dimensionScores, { presence: 50, curiosity: 70 });
});
test("unanswered question skipped", () => {
  // `b` unanswered: it must be skipped, not scored as 0 (which would halve the dimension).
  const questions = [q("a", "presence", [50]), q("b", "presence", [90])];
  assert.deepEqual(quizScores({ questions, answers: { a: pick("a", 0) } }).dimensionScores, { presence: 50 });
});
test("answer matching no option is skipped", () => {
  assert.deepEqual(quizScores({ questions: [q("a", "presence", [50])], answers: { a: "stale-value" } }).dimensionScores, {});
});
test("option with a null score is skipped", () => {
  // A content edit that drops `score` from one option must not score it as 0.
  const questions = [{ ...q("a", "presence", [50]), options: [{ value: "a-0", score: null }] }, q("b", "presence", [90])];
  assert.deepEqual(quizScores({ questions, answers: { a: "a-0", b: pick("b", 0) } }).dimensionScores, { presence: 90 });
});
test("question with no dimension is skipped", () => {
  assert.deepEqual(quizScores({ questions: [{ key: "a", options: [{ value: "x", score: 50 }] }], answers: { a: "x" } }).dimensionScores, {});
});
test("empty flow returns empty, does not throw", () => {
  assert.deepEqual(quizScores({ questions: [], answers: {} }), { dimensionScores: {}, blindspotDimension: null, openText: null });
});
test("blindspot dimension reported", () => {
  const questions = [q("a", "presence", [70]), blindspot("presence")];
  assert.equal(quizScores({ questions, answers: { a: pick("a", 0), bs: "bs-0" } }).blindspotDimension, "presence");
});
test("blindspot costs 15", () => {
  const questions = [q("a", "presence", [70]), blindspot("presence")];
  assert.equal(quizScores({ questions, answers: { a: pick("a", 0), bs: "bs-0" } }).dimensionScores.presence, 55);
});
test("penalty is clamped at 10", () => {
  // The floor keeps the spider graph a shape rather than collapsing an axis to the centre.
  const questions = [q("a", "presence", [12]), blindspot("presence")];
  assert.equal(quizScores({ questions, answers: { a: pick("a", 0), bs: "bs-0" } }).dimensionScores.presence, 10);
});
test("unscored blindspot dimension still reported", () => {
  const questions = [q("a", "presence", [70]), blindspot("curiosity")];
  assert.equal(quizScores({ questions, answers: { a: pick("a", 0), bs: "bs-0" } }).blindspotDimension, "curiosity");
});
test("no phantom dimension is invented", () => {
  // A 0-scored axis would read as "worst dimension" and swing the program match.
  const questions = [q("a", "presence", [70]), blindspot("curiosity")];
  assert.deepEqual(quizScores({ questions, answers: { a: pick("a", 0), bs: "bs-0" } }).dimensionScores, { presence: 70 });
});
test("unanswered blindspot penalises nothing", () => {
  const questions = [q("a", "presence", [70]), blindspot("presence")];
  const { dimensionScores, blindspotDimension } = quizScores({ questions, answers: { a: pick("a", 0) } });
  assert.equal(blindspotDimension, null);
  assert.equal(dimensionScores.presence, 70);
});
test("open text captured", () => {
  assert.equal(quizScores({ questions: [openText], answers: { ot: "we argue about chores" } }).openText, "we argue about chores");
});
test("empty open text is null, not an empty string", () => {
  assert.equal(quizScores({ questions: [openText], answers: { ot: "" } }).openText, null);
});
test("unanswered open text is null", () => {
  assert.equal(quizScores({ questions: [openText], answers: {} }).openText, null);
});
test("open text never scores a dimension", () => {
  assert.deepEqual(quizScores({ questions: [{ ...openText, dimension: "presence" }], answers: { ot: "x" } }).dimensionScores, {});
});
