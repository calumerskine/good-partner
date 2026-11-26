import { supabase } from "@/utils/supabase/client";
import { enrollInProgram, toRelationshipState } from "@/utils/supabase/api/onboarding";
import type { Program } from "@/utils/sanity/types/program";
import type { Database } from "@/utils/supabase/types/database";

type RelationshipState = Database["public"]["Tables"]["profiles"]["Row"]["relationship_state"];

export const completedProgramsQueryKey = ["completed-programs"] as const;

export type CompletedPrograms = {
  /** `program_id` of every completed enrolment, most recently completed first. */
  ids: number[];
  /** The most recently completed program: the one the user is moving on from. */
  last?: number;
};

/**
 * The signed-in user's completed programs, newest first. `last` is the one just
 * finished, which the next-program offer is matched against. Empty with no
 * session.
 */
export async function fetchCompletedPrograms(): Promise<CompletedPrograms> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return { ids: [] };

  const { data, error } = await supabase
    .from("user_programs")
    .select("program_id")
    .eq("user_id", session.user.id)
    .eq("status", "completed")
    .order("completed_at", { ascending: false, nullsFirst: false });

  if (error) throw error;

  const ids = (data ?? []).map((row) => row.program_id);
  return { ids, last: ids[0] };
}

/**
 * Save the relationship state the user chose for their next program, then
 * enrol them in it. Safe to call again: the profile write is an update and
 * `enrollInProgram` no-ops once the program is active. A state outside the
 * three known values throws before anything is written.
 */
export async function startNextProgram(input: {
  userId: string;
  program: Program;
  relationshipState: RelationshipState;
}): Promise<void> {
  const relationshipState = toRelationshipState(input.relationshipState);
  if (!relationshipState) {
    throw new Error(`Unknown relationship state: ${String(input.relationshipState)}`);
  }

  const { error } = await supabase
    .from("profiles")
    .update({ relationship_state: relationshipState })
    .eq("id", input.userId);
  if (error) throw error;

  await enrollInProgram(input.userId, input.program);
}
