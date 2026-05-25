import { supabase } from "@/utils/supabase/client";
import type { DimensionScores } from "@/utils/supabase/types/database";
import type { Program } from "@/utils/sanity/types/program";

export async function saveOnboardingResults(
  userId: string,
  results: {
    dimensionScores: DimensionScores;
    blindspotDimension: string | null;
    livingSituation: string | null;
    relationshipState: string | null;
  }
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({
      dimension_scores: results.dimensionScores,
      blindspot_dimension: results.blindspotDimension,
      living_situation: results.livingSituation as any,
      relationship_state: results.relationshipState as any,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) throw error;
}

export async function enrollInProgram(
  userId: string,
  program: Program,
  context: {
    livingSituation: string | null;
    relationshipState: string | null;
  }
): Promise<void> {
  const { error } = await supabase.from("user_programs").insert({
    user_id: userId,
    program_id: program.programId,
    program_name: program.name,
    week_theme: program.weeks[0]?.theme ?? null,
    total_days: program.weeks.length * 7,
    status: "active",
  });

  if (error) throw error;
}
