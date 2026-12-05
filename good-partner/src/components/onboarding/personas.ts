// The lab's three people (v1-revision-onboarding.js `PERSONAS`, `filled`): their setup, their answer patterns and
// their free text, as data. Used by the gallery's stills and derive.check.mjs only; no UI line is retyped here.
// Pure: imports `@/` only as types.
import type { DimensionId, LivingSituation, RelationshipState } from "@/types/domain";
import type { FlowState } from "./flow";

export type PersonaKey = "thriving" | "drifting" | "strained";

type Persona = {
  living: LivingSituation;
  state: RelationshipState;
  years: number;
  months: number;
  /** The blind spot they pick: the option whose value is this dimension. */
  blind: DimensionId;
  /** Per dimension, which of the four answers (0 rarely … 3 almost always) each of its two questions gets. */
  pattern: Record<DimensionId, [number, number]>;
  text: string;
};

export const PERSONAS: Record<PersonaKey, Persona> = {
  // Lowest on Curiosity, their blind spot. Typed a line.
  thriving: {
    living: "cohabitants",
    state: "thriving",
    years: 6,
    months: 4,
    blind: "curiosity",
    pattern: { presence: [2, 3], expression: [2, 2], initiative: [2, 1], resilience: [3, 2], curiosity: [1, 2], reliability: [3, 3] },
    text: "More curiosity about each other, the way it was when we first met.",
  },
  // Lowest on Expression. Skipped the free text.
  drifting: {
    living: "ldr",
    state: "drifting",
    years: 2,
    months: 9,
    blind: "presence",
    pattern: { presence: [1, 2], expression: [0, 1], initiative: [2, 2], resilience: [1, 2], curiosity: [2, 3], reliability: [2, 2] },
    text: "",
  },
  // The state picks the program, not a score.
  strained: {
    living: "separated",
    state: "strained",
    years: 11,
    months: 0,
    blind: "initiative",
    pattern: { presence: [1, 1], expression: [1, 2], initiative: [1, 1], resilience: [0, 1], curiosity: [2, 2], reliability: [2, 3] },
    text: "Being able to talk without it turning into a fight.",
  },
};

type Card = { key: string; dimension: DimensionId | null; isBlindSpot: boolean; options: { value: string }[] };

/** A person's setup and their answers to the first `upTo` cards (all 13 by default), as the flow holds them. */
export function filled(
  k: PersonaKey,
  questions13: Card[],
  upTo = questions13.length,
): Pick<FlowState, "living" | "state" | "years" | "months" | "answers" | "text"> {
  const p = PERSONAS[k];
  const seen: Partial<Record<DimensionId, number>> = {};
  const answers: Record<string, string> = {};
  for (const q of questions13.slice(0, upTo)) {
    if (q.isBlindSpot) {
      answers[q.key] = q.options.find((o) => o.value === p.blind)?.value ?? p.blind;
      continue;
    }
    if (!q.dimension) continue;
    const n = (seen[q.dimension] = (seen[q.dimension] ?? -1) + 1);
    const pick = q.options[p.pattern[q.dimension][Math.min(n, 1)]];
    if (pick) answers[q.key] = pick.value;
  }
  return { living: p.living, state: p.state, years: p.years, months: p.months, answers, text: p.text };
}
