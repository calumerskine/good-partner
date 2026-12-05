// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/analysis.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { analysisAccepts, analysisFallback } from "./analysis.ts";
import { COPY, nameOf, PROGRAMS } from "./fixtures.mjs";

test("the analysis: what is accepted from the model, and the fallback", () => {
  const ok = "You follow through, and it shows. Where your answers get quieter is the asking. Small questions, asked daily, will close the gap.";
  const NAMES = PROGRAMS.map((p) => p.name);
  assert.equal(analysisAccepts(ok), true); assert.equal(analysisAccepts(ok, NAMES), true);
  // Results is about the person: nothing about the program, by name or by the word (feedback round 2).
  assert.equal(analysisAccepts("Your program starts with Curiosity. Reliability is already a strength.", NAMES), false);
  assert.equal(analysisAccepts("We have picked the right Programme for you. Reliability is already a strength.", NAMES), false);
  assert.equal(analysisAccepts("Program E is built around Curiosity. Reliability is already a strength.", NAMES), false);
  assert.equal(analysisAccepts("You would do well with program e. Reliability is already a strength.".replace("program e", "PROGRAM E"), NAMES), false);
  assert.equal(analysisAccepts("Staying curious suits you. Reliability is already a strength.", ["Staying curious"]), false); // a name with no "program" in it
  assert.equal(analysisAccepts("One sentence is not enough."), false);
  assert.equal(analysisAccepts("One. Two. Three. Four."), false);
  assert.equal(analysisAccepts("Your Curiosity score is 41. That is the place to start."), false); // the graph carries the numbers
  assert.equal(analysisAccepts("Curiosity is low — start there. Reliability is a strength."), false);
  assert.equal(analysisAccepts(`${"word ".repeat(59)}end. Two.`), false); // 61 words
  assert.equal(analysisAccepts(""), false);
  assert.equal(analysisAccepts(null), false);
  const fb = (state, program) => analysisFallback({ state, copy: COPY, top: "Reliability", dimension: nameOf(program.primary) });
  assert.equal(fb("thriving", PROGRAMS[4]), "Your strongest area is Reliability. Curiosity is where you have the most room to grow.");
  // Strained: it opens by saying things are hard and claims nothing about a score (FB 3).
  assert.equal(fb("strained", PROGRAMS[1]), "Things are hard right now. Your strongest area is Reliability.");
  // Both fallbacks pass the rules they stand in for, the new one included: neither names a program.
  assert.ok(analysisAccepts(fb("thriving", PROGRAMS[4]), NAMES) && analysisAccepts(fb("strained", PROGRAMS[1]), NAMES));
});

test("the analysis: 59 words pass, 60 do not", () => {
  assert.equal(analysisAccepts(`${"word ".repeat(57)}end. Two.`), true); // 59 words
  assert.equal(analysisAccepts(`${"word ".repeat(58)}end. Two.`), false); // 60 words
});
