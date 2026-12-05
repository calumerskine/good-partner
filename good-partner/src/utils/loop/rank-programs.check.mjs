// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/rank-programs.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextPrograms, programReason, rankPrograms, startHere } from "./rank-programs.ts";
import { COPY, DIMS6, nameOf, PROGRAMS, SC, STEADY } from "./fixtures.mjs";

const rank = (state, scores = SC, completedIds = []) => rankPrograms({ programs: PROGRAMS, state, scores, completedIds });

test("ranking: who is offered what, lowest primary score first", () => {
  // Strained: only 2 and 7. Both are built on Resilience, so the supporting dimension decides: Expression 41 < Presence 60.
  assert.deepEqual(rank("strained").map((p) => p.id), [7, 2]);
  // Thriving: 1, 3, 4, 5, 6. Never 2 or 7, and 8 only after two completed programs.
  // Expression and Curiosity tie at 41: program 3's supporting (Presence 60) loses to program 5's (Expression 41).
  assert.deepEqual(rank("thriving").map((p) => p.id), [5, 3, 4, 1, 6]);
  // A thriving user's lowest score is Resilience here, and no program open to them is built on it.
  assert.equal(rank("thriving")[0].primary, "curiosity");
  // Drifting: all seven, so the low Resilience does lead.
  assert.deepEqual(rank("drifting").map((p) => p.id), [7, 2, 5, 3, 4, 1, 6]);
  // A full tie falls to the program number.
  const flat = Object.fromEntries(DIMS6.map((d) => [d, 50]));
  assert.deepEqual(rank("thriving", flat).map((p) => p.id), [1, 3, 4, 5, 6]);
  // The next program: completed ones leave, and 8 opens after two.
  assert.deepEqual(rank("thriving", SC, [5, 3]).map((p) => p.id), [8, 4, 1, 6]);
  // The caller's own objects come back, extra fields and all.
  assert.equal(rank("thriving")[0], PROGRAMS[4]);
});

test("the one reason never cites a dimension the program does not work on", () => {
  const reason = (state, program, ranked = rank(state)) => programReason({ program, state, ranked, scores: SC, copy: COPY, nameOf });
  // Strained: the state picked it, so the reason is the program's own and names no score.
  for (const p of rank("strained")) assert.equal(reason("strained", p), STEADY);
  // Otherwise: the program's own primary dimension, whatever the user's lowest score is.
  const thriving = rank("thriving");
  assert.equal(reason("thriving", thriving[0]), "Built around Curiosity, where you have the most room to grow.");
  assert.ok(!reason("thriving", thriving[0]).includes("Resilience"));
  // Program 3 is built on an equally low score, so the same claim is true of it. Program 6 is not, so it makes none.
  assert.equal(reason("thriving", PROGRAMS[2], thriving), "Built around Expression, where you have the most room to grow.");
  assert.equal(reason("thriving", PROGRAMS[5], thriving), "Built around Reliability.");
  for (const p of thriving) assert.ok(reason("thriving", p, thriving).includes(nameOf(p.primary)));
  // A drifting user can land on 2 or 7 through a score: then the reason is the score, not the state.
  assert.equal(reason("drifting", rank("drifting")[0]), "Built around Resilience, where you have the most room to grow.");
});

test("the one reason: an empty ranking takes the score line", () => {
  assert.equal(programReason({ program: PROGRAMS[5], state: "thriving", ranked: [], scores: SC, copy: COPY, nameOf }), "Built around Reliability, where you have the most room to grow.");
});

test("Start here sits on the recommended program's primary dimension, always", () => {
  for (const state of ["thriving", "drifting", "strained"]) assert.equal(startHere(rank(state)), rank(state)[0].primary);
  assert.equal(startHere(rank("strained")), "resilience");
  assert.equal(startHere([]), null);
});

test("the next program: ranked on today's scores, the finished program's order breaks a tie", () => {
  const scores = { presence: 50, expression: 50, initiative: 60, resilience: 70, curiosity: 50, reliability: 60 };
  const ids = (o) => rankPrograms({ programs: PROGRAMS, state: "thriving", scores, completedIds: [1], ...o }).map((p) => p.id);
  assert.deepEqual(ids({}), [3, 5, 4, 6]); // 3 and 5 tie on 50, and so do their supporting dimensions: the number decides
  assert.deepEqual(ids({ prefer: [5, 6] }), [5, 3, 6, 4]); // program 1 names 5, then 6: each wins its own tie
  const lower = { ...scores, expression: 40 };
  assert.deepEqual(rankPrograms({ programs: PROGRAMS, state: "thriving", scores: lower, completedIds: [1], prefer: [5] }).map((p) => p.id), [3, 5, 4, 6]); // never over a lower score
});

test("the next program: who is offered what after a finished one", () => {
  const scores = { presence: 50, expression: 45, initiative: 60, resilience: 70, curiosity: 55, reliability: 60 };
  const next = (state, completedIds) => {
    const n = nextPrograms({ programs: PROGRAMS, state, scores, completedIds });
    return [n.ranked.map((p) => p.id), n.locked.map((x) => [x.program.id, x.toGo])];
  };
  assert.deepEqual(next("thriving", [1]), [[3, 5, 4, 6], [[8, 1]]]); // 8 waits on one more program
  assert.deepEqual(next("thriving", [1, 3]), [[5, 8, 4, 6], []]); // and opens after two
  assert.deepEqual(next("strained", [2]), [[7], []]);
  assert.deepEqual(next("strained", [2, 7]), [[], []]); // nothing left that fits: the empty state
  assert.deepEqual(next("drifting", [2]), [[3, 1, 5, 4, 6, 7], []]); // a better state opens the everyday programs; 8 is not for drifting
});
