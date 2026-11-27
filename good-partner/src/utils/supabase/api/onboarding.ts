import { supabase } from "@/utils/supabase/client";
import type { Database, DimensionScores } from "@/utils/supabase/types/database";
import type { Program } from "@/utils/sanity/types/program";
import { noteFields, noteWrite } from "@/utils/onboarding/note";
import { toMonths } from "@/utils/supabase/api/to-months";
import { libraryQueryOptions } from "@/utils/sanity/api/library";
import { queryClient } from "@/utils/query-client";
import { assignProgramSwaps } from "@/utils/program/assign-swaps";

type LivingSituation = Database["public"]["Tables"]["profiles"]["Row"]["living_situation"];
type RelationshipState = Database["public"]["Tables"]["profiles"]["Row"]["relationship_state"];

const LIVING_SITUATIONS: readonly NonNullable<LivingSituation>[] = ["cohabitants", "separated", "ldr"];
const RELATIONSHIP_STATES: readonly NonNullable<RelationshipState>[] = ["thriving", "drifting", "strained"];

export function toLivingSituation(value: string | null): LivingSituation {
  if (value && LIVING_SITUATIONS.includes(value as NonNullable<LivingSituation>)) {
    return value as NonNullable<LivingSituation>;
  }
  return null;
}

export function toRelationshipState(value: string | null): RelationshipState {
  if (value && RELATIONSHIP_STATES.includes(value as NonNullable<RelationshipState>)) {
    return value as NonNullable<RelationshipState>;
  }
  return null;
}

type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];
type UserProgramInsert = Database["public"]["Tables"]["user_programs"]["Insert"];

export async function saveOnboardingResults(
  userId: string,
  results: {
    dimensionScores: DimensionScores;
    blindspotDimension: string | null;
    livingSituation: string | null;
    relationshipState: string | null;
    /** The sealed note and its seal time, from `noteFields`. Both null when skipped. */
    note: ReturnType<typeof noteFields>;
    relationshipAgeMonths?: number | null;
  }
): Promise<void> {
  const update: ProfileUpdate = {
    dimension_scores: results.dimensionScores,
    blindspot_dimension: results.blindspotDimension,
    living_situation: toLivingSituation(results.livingSituation),
    relationship_state: toRelationshipState(results.relationshipState),
    ...noteWrite(results.note),
  };
  // Only written when the quiz gave a usable answer, so a retry or a skipped
  // question never clears an earlier value.
  if (results.relationshipAgeMonths != null) {
    update.relationship_age_months = results.relationshipAgeMonths;
  }
  const { error } = await supabase.from("profiles").update(update).eq("id", userId);

  if (error) throw error;
}

/**
 * Persist the wizard's answer blob. Safe to call more than once — the bridge
 * runs it again when a retry follows a failed `refreshProfile`: the profile
 * write is an update and `enrollInProgram` no-ops on an existing enrollment.
 */
export async function saveOnboardingAnswers(
  userId: string,
  answers: Record<string, unknown>
): Promise<void> {
  const dimensionScores = answers.dimensionScores as DimensionScores | undefined;
  if (!dimensionScores) return;

  await saveOnboardingResults(userId, {
    dimensionScores,
    blindspotDimension: (answers.blindspotDimension as string | null) ?? null,
    livingSituation: (answers.living_situation as string | null) ?? null,
    relationshipState: (answers.relationship_state as string | null) ?? null,
    note: noteFields(answers),
    relationshipAgeMonths: toMonths(answers.relationship_age_months),
  });

  const selectedProgram = answers.selectedProgram as Program | null | undefined;
  if (selectedProgram) {
    await enrollInProgram(userId, selectedProgram);
    await assignAndStoreSwaps(userId, selectedProgram, toLivingSituation(answers.living_situation as string | null));
  }
}

/**
 * Stamp the profile as onboarded. Safe to call more than once: only an
 * unstamped profile is written, so a retry keeps the first completion time
 * (and updating no rows is not an error).
 */
export async function completeOnboarding(userId: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq("id", userId)
    .is("onboarding_completed_at", null);

  if (error) throw error;
}

/** Postgres `unique_violation`. */
const UNIQUE_VIOLATION = "23505";

/**
 * True when the insert lost to the one-active-program index. A violation of any
 * other index (`user_programs_once`: the user already has this program) is a
 * real failure and must not read as "already enrolled".
 */
function isAlreadyActive(error: { code?: string; message?: string }): boolean {
  return (
    error.code === UNIQUE_VIOLATION &&
    (error.message ?? "").includes("user_programs_one_active")
  );
}

/**
 * Enrol the user in a program, unless they already have an active one. Safe to
 * call more than once: a second call finds the active row and stops, and if
 * that read fails (or two calls race past it) the insert hits the
 * one-active-program index and that is counted as already enrolled. Any other
 * unique violation, such as re-enrolling in a program the user has already
 * started or finished (`user_programs_once`), is thrown. Not an upsert, because PostgREST cannot target a partial unique index.
 */
export async function enrollInProgram(
  userId: string,
  program: Program
): Promise<void> {
  const { data: existing, error: readError } = await supabase
    .from("user_programs")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (existing && !readError) return;

  const insert: UserProgramInsert = {
    user_id: userId,
    program_id: program.programId,
    program_name: program.name,
    week_theme: program.weeks[0]?.theme ?? null,
    total_days: program.weeks.length * 5,
    status: "active",
  };
  const { error } = await supabase.from("user_programs").insert(insert);

  if (error && !isAlreadyActive(error)) throw error;
}

/**
 * Swap, for where the player lives, the days of the new enrolment that couldn't
 * be done (spec §6.2), and store the result on the active enrolment. Optional
 * by design: any failure leaves `swaps` null (every day as authored) and never
 * reaches the caller, so enrolment can't be blocked by it. Writes only to a
 * fresh row (day 1) of this program that has no swaps yet, so a retry never
 * re-deals days already kept, and `{}` marks "assigned, nothing to swap".
 */
export async function assignAndStoreSwaps(
  userId: string,
  program: Program,
  livingSituation: LivingSituation,
): Promise<void> {
  if (!livingSituation) return;
  try {
    // The same cached read the bridge uses (bounded by `fetchLibrary`'s own
    // timeout), so the card the bridge dealt and the swaps stored agree. No
    // retry: the global `retry: 2` would stretch the wait inside enrolment
    // well past that bound.
    const library = await queryClient.fetchQuery({ ...libraryQueryOptions, retry: false });
    const swaps = assignProgramSwaps(program, livingSituation, library);
    await supabase
      .from("user_programs")
      .update({ swaps })
      .eq("user_id", userId)
      .eq("status", "active")
      .eq("program_id", program.programId)
      // Only a fresh enrolment: never re-deal a day that may be kept already.
      .eq("current_day", 1)
      .is("swaps", null);
  } catch {
    // Swaps are an improvement, never a requirement: the days stay as authored.
  }
}
