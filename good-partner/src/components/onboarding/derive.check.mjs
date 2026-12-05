// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/derive.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { ORDER, PROGRAMS, QUESTIONS13 } from "./check-fixture.mjs";
import { analysisInput, analysisKey, buildResult, derive, otherRows, reasonOf } from "./derive.ts";
import { fresh } from "./flow.ts";
import { filled } from "./personas.ts";

const COPY = { scoreReason: "Room to grow in {dimension}.", otherReason: "Built around {dimension}." };
const RESULTS = { analysisFallback: "Strongest {top}; grow {dimension}.", analysisFallbackInDifficulty: "Hard now; strongest {top}.", analysisTimeout: 4 };
const nameOf = (id) => id[0].toUpperCase() + id.slice(1);
const person = (k, o = {}) => ({ ...fresh(), ...filled(k, QUESTIONS13), ...o });
const of = (s, programs = PROGRAMS) => derive({ questions13: QUESTIONS13, programs, order: ORDER, s });
const ids = (d) => d.ranked.map((p) => p.id);
const input = (s, d = of(s)) => analysisInput({ questions13: QUESTIONS13, programs: PROGRAMS, s, d, copy: RESULTS, nameOf });

test("1. thriving: the scores, the blind spot, the ranking, Start here and the strongest", () => {
  const d = of(person("thriving"));
  assert.deepEqual(d.scores, { presence: 76, expression: 62, initiative: 49, curiosity: 34, reliability: 90, resilience: 76 });
  assert.equal(d.blindspot, "curiosity");
  assert.equal(d.complete, true);
  assert.deepEqual(ids(d), [5, 4, 3, 1, 6]);
  assert.equal(d.start, "curiosity");
  assert.equal(d.top, "reliability");
  assert.equal(d.program.id, 5);
});

test("2. drifting: Start here on expression, strongest curiosity, program 3 first", () => {
  const d = of(person("drifting"));
  assert.equal(d.start, "expression");
  assert.equal(d.top, "curiosity");
  assert.equal(ids(d)[0], 3);
});

test("3. strained: only 2 and 7, Start here on resilience, and program 2's own reason", () => {
  const s = person("strained");
  const d = of(s);
  assert.deepEqual(ids(d), [2, 7]);
  assert.equal(d.start, "resilience");
  assert.equal(reasonOf({ program: d.program, d, state: s.state, copy: COPY, nameOf }), "Program 2's own reason.");
});

test("4. a program picked from the sheet: a higher primary gets the other reason, an equal lowest the score reason", () => {
  const s = person("thriving", { programId: 4 });
  const d = of(s);
  assert.equal(d.program.id, 4);
  assert.equal(reasonOf({ program: d.program, d, state: s.state, copy: COPY, nameOf }), "Built around Initiative.");
  // A tie on the lowest score: two programs built on curiosity, both open to thriving.
  const twin = { ...PROGRAMS[4], programId: 9, supportingDimension: "presence" };
  const t = of({ ...s, programId: 9 }, [...PROGRAMS, twin]);
  assert.equal(t.program.id, 9);
  assert.equal(t.program.primary, t.recommended.primary);
  assert.equal(reasonOf({ program: t.program, d: t, state: s.state, copy: COPY, nameOf }), "Room to grow in Curiosity.");
});

test("5. the sheet never holds the program on screen, and keeps the ranking's order", () => {
  for (const programId of [null, 4, 6]) {
    const s = person("thriving", { programId });
    const d = of(s);
    const rows = otherRows({ d, programs: PROGRAMS, state: s.state, copy: COPY, nameOf });
    assert.ok(!rows.some((r) => r.program.programId === d.program.id));
    assert.deepEqual(rows.map((r) => r.program.programId), ids(d).filter((id) => id !== d.program.id));
  }
  const s = person("thriving");
  const rows = otherRows({ d: of(s), programs: PROGRAMS, state: s.state, copy: COPY, nameOf });
  assert.equal(rows[0].reason, "Built around Initiative.");
});

test("6. the result: months are years × 12 + months; blank text is null", () => {
  const s = person("thriving");
  const r = buildResult({ d: of(s), s });
  assert.equal(r.togetherMonths, 6 * 12 + 4);
  assert.equal(r.freeText, s.text);
  assert.equal(r.programId, 5);
  assert.equal(r.living, "cohabitants");
  assert.deepEqual(Object.keys(r.scores).sort(), [...ORDER].sort());
  for (const v of Object.values(r.scores)) assert.ok(Number.isInteger(v) && v >= 0 && v <= 100);
  const blank = { ...s, text: "   " };
  assert.equal(buildResult({ d: of(blank), s: blank }).freeText, null);
  const picked = { ...s, programId: 4 };
  assert.equal(buildResult({ d: of(picked), s: picked }).programId, 4);
  const none = { ...s, years: 0, months: 0 };
  assert.equal(buildResult({ d: of(none), s: none }), null);
});

test("7. the key follows the answers, the state, the text and the months, not the timeout", () => {
  const s = person("thriving");
  const k = analysisKey(input(s));
  assert.ok(k.length > 0);
  assert.equal(analysisKey(input({ ...s })), k);
  assert.notEqual(analysisKey(input({ ...s, answers: { ...s.answers, presence_1: "rarely" } })), k);
  assert.notEqual(analysisKey(input({ ...s, state: "drifting" })), k);
  assert.notEqual(analysisKey(input({ ...s, text: "another line" })), k);
  assert.notEqual(analysisKey(input({ ...s, months: 5 })), k);
  const slow = analysisInput({ questions13: QUESTIONS13, programs: PROGRAMS, s, d: of(s), copy: { ...RESULTS, analysisTimeout: 9 }, nameOf });
  assert.equal(slow.timeoutMs, 9000);
  assert.equal(analysisKey(slow), k);
  assert.equal(input(s).timeoutMs, 4000);
  assert.equal(analysisKey(null), "");
});

test("the analysis input: the 13 answers as words, the fallback built from the person's own result", () => {
  const s = person("thriving");
  const a = input(s);
  assert.equal(a.answers.length, 13);
  assert.deepEqual(a.answers[0], { question: "presence 1", answer: "Often", dimension: "presence" });
  assert.equal(a.answers[12].answer, "curiosity");
  assert.equal(a.primary, "curiosity");
  assert.equal(a.top, "reliability");
  assert.equal(a.fallback, "Strongest Reliability; grow Curiosity.");
  assert.equal(a.programNames.length, 8);
  assert.equal(input(person("strained")).fallback, "Hard now; strongest Reliability.");
});

test("8. incomplete answers: not complete, and no analysis input", () => {
  const s = { ...fresh(), ...filled("thriving", QUESTIONS13, 12) };
  const d = of(s);
  assert.equal(d.complete, false);
  assert.deepEqual(d.ranked, []);
  assert.equal(input(s, d), null);
  assert.equal(buildResult({ d, s }), null);
  const stateless = person("thriving", { state: null });
  assert.equal(of(stateless).complete, false);
});
