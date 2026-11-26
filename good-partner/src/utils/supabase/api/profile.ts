import { supabase } from "@/utils/supabase/client";
import type { LivingSituation } from "@/utils/sanity/types/pages";
import type { Database, DimensionScores } from "@/utils/supabase/types/database";

export type ProfileRow = {
  dimension_scores: DimensionScores | null;
  living_situation: LivingSituation | null;
  /** The state the next-program screen preselects: the quiz's answer, or the
   *  one saved when the last program was started. The side deck's pool fits
   *  it too (spec §6.5). */
  relationship_state: Database["public"]["Tables"]["profiles"]["Row"]["relationship_state"];
  /** The dimension the player named as their blind spot at onboarding. */
  blindspot_dimension: string | null;
  /** How long they had been together when they onboarded. */
  relationship_age_months: number | null;
  onboarding_completed_at: string | null;
};

export const profileRowQueryKey = (userId: string | undefined) =>
  ["profile-row", userId] as const;

/**
 * The user's scores, living situation, relationship state, blind spot and how
 * long they have been together. Throws on a Supabase error: a failed read must
 * not look like "no scores yet", which sends the user back to take the quiz
 * again.
 */
export async function fetchProfileRow(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "dimension_scores, living_situation, relationship_state, blindspot_dimension, relationship_age_months, onboarding_completed_at",
    )
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}
