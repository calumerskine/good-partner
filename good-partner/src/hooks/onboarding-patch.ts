// The profile write that ends onboarding, and which steps of it are still owed (06 §4.11, §5.7). Pure: the
// bug cases #42, #51 and "120 years" are held by onboarding-patch.check.mjs.
import type { DimensionId, LivingSituation, RelationshipState, Scores } from "@/types/domain";
import type { ProfileRow } from "@/utils/supabase/api/rows";

/** What onboarding hands the account step: every answer the profile keeps, and the program picked. */
export type OnboardingResult = {
  scores: Scores;
  blindspot: DimensionId | null;
  living: LivingSituation;
  state: RelationshipState;
  togetherMonths: number;
  freeText: string | null;
  programId: number;
};

/** The server's bound on `relationship_age_months`; F4 writes 1 to this. */
export const TOGETHER_MONTHS_MAX = 1200;
/** The free text is cut to this many characters. */
export const FREE_TEXT_MAX = 1000;

export const DIMENSION_IDS: readonly DimensionId[] = [
  "presence",
  "expression",
  "initiative",
  "resilience",
  "curiosity",
  "reliability",
];

export type OnboardingReason = "guest" | "scores-incomplete" | "together-out-of-range" | "write-mismatch";

export class OnboardingError extends Error {
  readonly reason: OnboardingReason;
  constructor(reason: OnboardingReason) {
    super(`onboarding: ${reason}`);
    this.name = "OnboardingError";
    this.reason = reason;
  }
}

/** An integer from 0 to 100. */
function scoreOk(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 100;
}

/**
 * The one profile update that saves onboarding's answers: living situation, state, blind spot, all six baseline
 * scores, months together and the free text, together. Throws on an incomplete or out-of-range result; it never
 * skips (master returned silently on missing scores and still stamped: #42, #51). Leaves `baselineScores` out when
 * one already stands: the server keeps the first and refuses a second.
 */
export function onboardingProfilePatch(
  r: OnboardingResult,
  existing: { baselineScores: Scores | null },
): Partial<ProfileRow> {
  const given = (r.scores ?? {}) as Partial<Record<string, unknown>>;
  if (!DIMENSION_IDS.every((d) => scoreOk(given[d]))) throw new OnboardingError("scores-incomplete");
  const months = r.togetherMonths;
  if (!(typeof months === "number" && Number.isInteger(months) && months >= 1 && months <= TOGETHER_MONTHS_MAX)) {
    throw new OnboardingError("together-out-of-range");
  }
  const text = (r.freeText ?? "").trim();
  const patch: Partial<ProfileRow> = {
    livingSituation: r.living,
    relationshipState: r.state,
    blindspotDimension: r.blindspot,
    relationshipAgeMonths: months,
    onboardingFreeText: text.length === 0 ? null : [...text].slice(0, FREE_TEXT_MAX).join(""),
  };
  if (existing.baselineScores === null) {
    const baseline = {} as Scores;
    for (const d of DIMENSION_IDS) baseline[d] = given[d] as number;
    patch.baselineScores = baseline;
  }
  return patch;
}

/**
 * What `useCompleteOnboarding` still owes, in order (Rulings §4.5). No run: everything. A run without the stamp:
 * the stamp. A run and the stamp: nothing, the existing account wins. `stamp` is always last.
 */
export function completeOnboardingSteps(i: { onboarded: boolean; anyRun: boolean }): ("answers" | "enrol" | "stamp")[] {
  if (!i.anyRun) return ["answers", "enrol", "stamp"];
  return i.onboarded ? [] : ["stamp"];
}
