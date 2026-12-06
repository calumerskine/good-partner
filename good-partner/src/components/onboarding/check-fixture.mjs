// The checks' content (flow.check.mjs, derive.check.mjs): the revision dataset's shape as the lab exports it
// (v1-revision-lab-data.js). Two questions per dimension scored rarely 10, sometimes 35, often 62, almost always
// 90, then the blind spot, whose option values are the six dimension ids (review B, 09 row 9).

const SCALE = [
  ["rarely", "Rarely", 10],
  ["sometimes", "Sometimes", 35],
  ["often", "Often", 62],
  ["almost_always", "Almost always", 90],
];
const ORDER_OF_CARDS = ["presence", "expression", "initiative", "curiosity", "reliability", "resilience"];

/** The config's order, which the ranking's and the strongest's ties follow (review B, 09 row 8). */
export const ORDER = ["presence", "expression", "initiative", "curiosity", "reliability", "resilience"];

export const QUESTIONS13 = [
  ...ORDER_OF_CARDS.flatMap((d) =>
    [1, 2].map((n) => ({
      key: `${d}_${n}`,
      title: `${d} ${n}`,
      dimension: d,
      isBlindSpot: false,
      isOpenText: false,
      options: SCALE.map(([value, label, score]) => ({ value, label, score, mapsToDimension: null })),
    })),
  ),
  {
    key: "blind_spot",
    title: "blind spot",
    dimension: null,
    isBlindSpot: true,
    isOpenText: false,
    options: ORDER.map((d) => ({ value: d, label: d, score: null, mapsToDimension: d })),
  },
];

/** The free text, last in the CMS's list; `onboardingSteps` drops it from the cards. */
export const OPEN_TEXT = { key: "open_text", title: "open", dimension: null, isBlindSpot: false, isOpenText: true, options: [] };

const stage = { theme: "t", intent: "i", intensity: "easy" };
const program = (programId, primaryDimension, supportingDimension, eligibilityCriteria, minCompletedPrograms, reason) => ({
  programId,
  name: `Program ${programId}`,
  primaryDimension,
  supportingDimension,
  eligibilityCriteria,
  minCompletedPrograms,
  nextPrograms: [],
  reasonInDifficulty: reason ? `Program ${programId}'s own reason.` : null,
  stages: [stage, stage, stage, stage],
});

/** The eight programs of the revision dataset: id, primary, supporting, eligibility, the count to unlock, and
 *  whether it carries a reason of its own. */
export const PROGRAMS = [
  program(1, "presence", "initiative", ["thriving", "drifting"], 0, false),
  program(2, "resilience", "presence", ["strained", "drifting"], 0, true),
  program(3, "expression", "presence", ["thriving", "drifting"], 0, false),
  program(4, "initiative", "reliability", ["thriving", "drifting"], 0, false),
  program(5, "curiosity", "expression", ["thriving", "drifting"], 0, false),
  program(6, "reliability", "initiative", ["thriving", "drifting"], 0, false),
  program(7, "resilience", "expression", ["strained", "drifting"], 0, true),
  program(8, "curiosity", "reliability", ["thriving"], 2, false),
];
