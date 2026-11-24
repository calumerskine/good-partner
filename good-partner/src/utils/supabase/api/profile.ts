import { supabase } from "@/utils/supabase/client";
import type { LivingSituation } from "@/utils/sanity/types/pages";
import type { DimensionScores } from "@/utils/supabase/types/database";

export type ProfileRow = {
  dimension_scores: DimensionScores | null;
  living_situation: LivingSituation | null;
};

export const profileRowQueryKey = (userId: string | undefined) =>
  ["profile-row", userId] as const;

/**
 * The user's scores and living situation. Throws on a Supabase error: a failed
 * read must not look like "no scores yet", which sends the user back to take the
 * quiz again.
 */
export async function fetchProfileRow(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("dimension_scores, living_situation")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}
