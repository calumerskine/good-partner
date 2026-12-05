// The lab check's fixtures (docs/design/ledge/v1-revision-loop.check.mjs), ported to the app's types as
// 03-rules §4.3 sets out. Shared by the loop's checks; not a check itself.
import { addDays } from "./time.ts";

/** "2026-12-02T09:00" as WallMs. */
export const at = (iso) => Date.parse(iso + ":00Z");
export const S = { morning: "09:00", evening: "20:00", morningChangedOn: null };

let ids = 0;
/** A LoopAction. The lab's `A(i, f, d)`. */
export const A = (intensity = "easy", feedbackType = "reaction", dimension = "presence") => ({ id: `a${++ids}`, intensity, feedbackType, dimension });
export const seq = (over = {}) => Array.from({ length: 20 }, (_, n) => over[n + 1] ?? A());
/** A LoopRun with `done` completions, one a day from enrolment, unless the last `sameDay` share a day. */
export const run = (done, { enrolledOn = "2026-12-01", lastKey, sequence = seq(), sameDay = 1 } = {}) => ({
  programId: 2,
  enrolledOn,
  sequence,
  completions: Array.from({ length: done }, (_, i) => ({
    slot: i + 1,
    dayKey: i >= done - sameDay ? (lastKey ?? addDays(enrolledOn, done - sameDay)) : addDays(enrolledOn, i),
    dimension: "presence",
  })),
});
export const open = () => "open";

/** A DayRow. */
export const row = (o = {}) => ({ state: "waiting", remindAt: null, onItAt: null, oneMore: false, ...o });
/** Entitlements. */
export const ent = (o = {}) => ({ loading: false, premium: false, programs: [], everPurchased: false, ...o });

/** TodayView shapes, every field present. */
export const card = (slot, state = "waiting", o = {}) => ({ kind: "card", slot, state, remindAt: null, carried: false, pulled: false, ...o });
export const done = (slot, o = {}) => ({
  kind: "done",
  slot,
  canOneMore: false,
  opensPaywall: false,
  nextSlot: o.final ? null : slot + 1,
  final: false,
  ...o,
});
export const locked = (slot, o = {}) => ({ kind: "locked", slot, doneSlot: slot - 1, ...o });

/** The lab's `mornings: n`: every item that is not a morning or the last line, plus the first `n` mornings. */
export const upTo = (plan, n) => {
  let mornings = 0;
  return plan.filter((p) => (p.type === "morning" ? ++mornings <= n : p.type !== "stillHere"));
};

// ── Onboarding ──
export const DIMS6 = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];
export const Q = (key, dimension, scores = [10, 35, 62, 90]) => ({ key, dimension, options: scores.map((score, i) => ({ value: `${key}-${i}`, score })) });
export const BLIND = { key: "blind_spot", isBlindSpot: true, options: DIMS6.map((d) => ({ value: d, mapsToDimension: d })) };
export const QUIZ = [...DIMS6.flatMap((d) => [Q(`${d}_1`, d), Q(`${d}_2`, d)]), BLIND];

// ── Programs: the eight programs' routing fields, as imported (data-model §2.2) ──
const P = (id, primary, supporting, eligibility, minCompleted = 0, reason = null) => ({
  id,
  name: `Program ${"ABCDEFGH"[id - 1]}`,
  primary,
  supporting,
  eligibility,
  minCompleted,
  reason,
});
const BOTH = ["thriving", "drifting"];
const HARD = ["strained", "drifting"];
export const STEADY = "Things are hard right now, so we start by steadying you.";
export const PROGRAMS = [
  P(1, "presence", "initiative", BOTH),
  P(2, "resilience", "presence", HARD, 0, STEADY),
  P(3, "expression", "presence", BOTH),
  P(4, "initiative", "reliability", BOTH),
  P(5, "curiosity", "expression", BOTH),
  P(6, "reliability", "initiative", BOTH),
  P(7, "resilience", "expression", HARD, 0, STEADY),
  P(8, "curiosity", "reliability", ["thriving"], 2),
];
export const SC = { presence: 60, expression: 41, initiative: 55, resilience: 30, curiosity: 41, reliability: 70 };
export const COPY = {
  scoreReason: "Built around {dimension}, where you have the most room to grow.",
  otherReason: "Built around {dimension}.",
  analysisFallback: "Your strongest area is {top}. {dimension} is where you have the most room to grow.",
  analysisFallbackInDifficulty: "Things are hard right now. Your strongest area is {top}.",
};
export const nameOf = (d) => d[0].toUpperCase() + d.slice(1);

// ── The Me tab ──
export const ORDER = ["presence", "expression", "initiative", "curiosity", "reliability", "resilience"];
