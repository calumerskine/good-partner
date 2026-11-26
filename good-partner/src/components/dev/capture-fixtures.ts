// Type-only `@/` imports: this runs under plain Node in `npm run check`, which
// cannot resolve the alias — type imports are erased before resolution.
import type { Program, RelationshipState } from "@/utils/sanity/types/program";
import type { CompletedAction } from "@/utils/supabase/types/completions";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

export type TodayKind =
  | "first-run"
  | "mid-program"
  | "done-today"
  | "week-kept"
  | "program-complete";

const KEPT: Record<TodayKind, (total: number) => number> = {
  "first-run": () => 0,
  "mid-program": () => 7,
  "done-today": () => 8,
  // Day 10 kept today: the second week just filed.
  "week-kept": () => 10,
  "program-complete": (total) => total,
};

const REFLECTIONS = ["easy", "insightful", "challenging", null] as const;

/**
 * User state that puts Today in exactly one of its branches. Completions are one
 * a day ending yesterday — or ending today for the "kept today" kinds — so
 * the streak and the done-today check agree with the kind's name.
 */
export function todayFixture(
  kind: TodayKind,
  program: Program,
  now = new Date(),
): { progress: UserProgress; completions: CompletedAction[] } {
  const actionIds = program.weeks
    .flatMap((w) => w.actions ?? [])
    .map((id) => id.replace(/^action-/, ""));
  const total = actionIds.length;
  const kept = KEPT[kind](total);
  const endsToday = kind === "done-today" || kind === "week-kept" || kind === "program-complete";
  const dayAt = (daysAgo: number) =>
    new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - daysAgo,
      9,
    ).toISOString();

  const completions: CompletedAction[] = Array.from({ length: kept }, (_, i) => ({
    id: `capture-${i + 1}`,
    userId: "capture",
    programId: program.programId,
    dayNumber: i + 1,
    actionId: actionIds[i] ?? "",
    completedAt: dayAt(kept - i - (endsToday ? 1 : 0)),
    reflection: REFLECTIONS[i % REFLECTIONS.length],
    note: null,
  }));

  const progress: UserProgress = {
    programId: program.programId,
    programName: program.name,
    currentDay: Math.min(kept + 1, total),
    totalActions: total,
    completedActions: kept,
    lastCompletedAt: completions.at(-1)?.completedAt ?? null,
  };
  return { progress, completions };
}

/**
 * The eight programs as published (2026-11-25), with the plan's locks and the
 * owner's recommended transitions: only what the offer reads. Their weeks are
 * the real program the gallery was handed, so Today can be drawn on any of them.
 */
const PROGRAM_SHAPES: Pick<
  Program,
  | "programId"
  | "name"
  | "primaryDimension"
  | "supportingDimension"
  | "eligibilityCriteria"
  | "minCompletedPrograms"
  | "nextPrograms"
>[] = [
  { programId: 1, name: "Showing up fully", primaryDimension: "presence", supportingDimension: "initiative", eligibilityCriteria: ["thriving", "drifting"], minCompletedPrograms: 0, nextPrograms: [5, 6] },
  { programId: 2, name: "Getting through this", primaryDimension: "resilience", supportingDimension: "presence", eligibilityCriteria: ["strained", "drifting"], minCompletedPrograms: 0, nextPrograms: [3, 1] },
  { programId: 3, name: "Saying it out loud", primaryDimension: "expression", supportingDimension: "presence", eligibilityCriteria: ["thriving", "drifting"], minCompletedPrograms: 0, nextPrograms: [5] },
  { programId: 4, name: "Taking ownership", primaryDimension: "initiative", supportingDimension: "reliability", eligibilityCriteria: ["thriving", "drifting"], minCompletedPrograms: 0, nextPrograms: [5] },
  { programId: 5, name: "Staying curious", primaryDimension: "curiosity", supportingDimension: "expression", eligibilityCriteria: ["thriving", "drifting"], minCompletedPrograms: 0, nextPrograms: [8] },
  { programId: 6, name: "Someone they can count on", primaryDimension: "reliability", supportingDimension: "initiative", eligibilityCriteria: ["thriving", "drifting"], minCompletedPrograms: 0, nextPrograms: [] },
  { programId: 7, name: "Warmth under pressure", primaryDimension: "resilience", supportingDimension: "expression", eligibilityCriteria: ["strained", "drifting"], minCompletedPrograms: 0, nextPrograms: [] },
  { programId: 8, name: "Going further together", primaryDimension: "curiosity", supportingDimension: "reliability", eligibilityCriteria: ["thriving"], minCompletedPrograms: 2, nextPrograms: [] },
];

/** The eight programs' shapes on `base`'s weeks, for the next-program captures. */
export function nextProgramFixtures(base: Program): Program[] {
  return PROGRAM_SHAPES.map((shape) => ({
    ...base,
    ...shape,
    _id: `capture-program-${shape.programId}`,
  }));
}

/**
 * The next-program screen's captures: who has finished what (newest first),
 * and how the relationship is now. Scored with `FIXTURE_SCORES` (curiosity,
 * then presence, lowest).
 *
 * - `offer` (and `error`): after P1, thriving. Its transitions are 5 and 6;
 *   P5 scores higher and leads, P6 heads "Or start with" with P3, and P8 is
 *   one program away. The lab's own example.
 * - `locked`: after P5, thriving. Its one transition, P8, is still locked
 *   (one done of two), so the plain score ranking decides: P1.
 * - `empty`: strained after P2 and P7, the only strained programs. Nothing
 *   left to offer, and P8 is not for a strained relationship.
 */
export const NEXT_PROGRAM_CASES = {
  offer: { ids: [1], state: "thriving" },
  locked: { ids: [5], state: "thriving" },
  empty: { ids: [7, 2], state: "strained" },
} as const satisfies Record<string, { ids: readonly number[]; state: RelationshipState }>;

export const FIXTURE_SCORES = {
  presence: 42,
  expression: 68,
  initiative: 55,
  resilience: 71,
  curiosity: 38,
  reliability: 60,
};

/**
 * Onboarding answers for a step capture. The account step is the exception: on
 * mount with a session it syncs any quiz answers straight to Supabase
 * (`saveOnboardingAnswers`, `enrollInProgram` — not mutations, so the sandbox
 * cannot block them). Without scores or a program it has nothing to save.
 */
export function captureAnswers(program: Program | null, stepType: string) {
  const answers: Record<string, unknown> = {
    living_situation: "cohabitants",
    relationship_state: "drifting",
    relationship_age_months: 18,
    dimensionScores: FIXTURE_SCORES,
    selectedProgram: program,
    blind_spot: "curiosity",
    open_text: "More presence, fewer phones at dinner.",
  };
  if (stepType === "accountCreationStep") {
    delete answers.dimensionScores;
    delete answers.selectedProgram;
  }
  return answers;
}

/** Just the fields `mergePaywallPackages` and the paywall rows read. */
export function fakeOffering() {
  const pkg = (identifier: string, title: string, priceString: string) => ({
    identifier,
    product: { title, priceString },
  });
  return {
    availablePackages: [
      pkg("$rc_annual", "Yearly", "£39.99"),
      pkg("$rc_monthly", "Monthly", "£5.99"),
    ],
  };
}
