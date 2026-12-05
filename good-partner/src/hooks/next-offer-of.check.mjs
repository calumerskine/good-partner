// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/next-offer-of.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextOfferOf } from "./next-offer-of.ts";

const prog = (programId, primaryDimension, o = {}) => ({
  programId,
  name: `P${programId}`,
  primaryDimension,
  supportingDimension: "presence",
  eligibilityCriteria: ["thriving", "drifting", "strained"],
  minCompletedPrograms: 0,
  nextPrograms: [],
  reasonInDifficulty: null,
  stages: [],
  ...o,
});
const PROGRAMS = [
  prog(1, "expression"),
  prog(2, "initiative"),
  prog(3, "curiosity"),
  prog(4, "reliability", { minCompletedPrograms: 3 }),
];
const SCORES = { presence: 50, expression: 30, initiative: 40, resilience: 60, curiosity: 55, reliability: 20 };
const COPY = { scoreReason: "Most room in {dimension}.", otherReason: "About {dimension}." };
const base = (o = {}) =>
  nextOfferOf({
    programs: PROGRAMS,
    state: "drifting",
    scores: SCORES,
    completedIds: [],
    after: [],
    cannotStart: [],
    copy: COPY,
    nameOf: (d) => d.toUpperCase(),
    ...o,
  });

test("nextOfferOf: the first of the ranking is recommended, with the score reason; the rest follow in order", () => {
  const o = base();
  assert.equal(o.recommended.program.programId, 1);
  assert.equal(o.recommended.reason, "Most room in EXPRESSION.");
  assert.deepEqual(o.others.map((r) => r.program.programId), [2, 3]);
  assert.equal(o.others[0].reason, "About INITIATIVE.");
  assert.equal(o.state, "drifting");
});

test("nextOfferOf: a finished program is never offered", () => {
  const o = base({ completedIds: [1] });
  assert.equal(o.recommended.program.programId, 2);
  assert.ok(![o.recommended, ...o.others].some((r) => r.program.programId === 1));
});

test("nextOfferOf: an empty ranking gives no recommendation and no others", () => {
  const o = base({ state: "thriving", programs: PROGRAMS.map((p) => ({ ...p, eligibilityCriteria: ["strained"] })) });
  assert.equal(o.recommended, null);
  assert.deepEqual(o.others, []);
});

test("nextOfferOf: locked carries toGo and the CMS program", () => {
  const o = base({ completedIds: [1] });
  assert.equal(o.locked.length, 1);
  assert.equal(o.locked[0].program.programId, 4);
  assert.equal(o.locked[0].program.name, "P4");
  assert.equal(o.locked[0].toGo, 2);
});

test("nextOfferOf: a program in cannotStart is in no list, and the next in the ranking is recommended", () => {
  const o = base({ cannotStart: [1, 4] });
  assert.equal(o.recommended.program.programId, 2);
  const all = [o.recommended, ...o.others, ...o.locked].map((r) => r.program.programId);
  assert.ok(!all.includes(1) && !all.includes(4));
});

test("nextOfferOf: a strained user reads the program's own reason", () => {
  const o = base({
    state: "strained",
    programs: [prog(2, "initiative", { reasonInDifficulty: "Because it is hard." })],
  });
  assert.equal(o.recommended.reason, "Because it is hard.");
});
