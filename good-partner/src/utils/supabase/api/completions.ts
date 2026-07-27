import { supabase } from "@/utils/supabase/client";
import type { CompletedAction } from "@/utils/supabase/types/completions";
import type { Reflection } from "@/utils/supabase/types/database";

export const completedActionsQueryKey = (programId: number) =>
  ["completed-actions", programId] as const;

export async function fetchCompletedActions(
  programId: number,
): Promise<CompletedAction[]> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return [];

  const { data, error } = await supabase
    .from("user_action_completions")
    .select("*")
    .eq("user_id", session.user.id)
    .eq("program_id", programId)
    .order("day_number", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    programId: row.program_id,
    dayNumber: row.day_number,
    actionId: row.action_id,
    completedAt: row.completed_at,
    reflection: row.reflection,
  }));
}

/**
 * Records how the day's action felt. Keyed by (program, day) rather than row id
 * because that's what the action_complete event payload carries.
 */
export async function saveReflection(input: {
  programId: number;
  dayNumber: number;
  reflection: Reflection;
}): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;

  const { error } = await supabase
    .from("user_action_completions")
    .update({ reflection: input.reflection })
    .eq("user_id", session.user.id)
    .eq("program_id", input.programId)
    .eq("day_number", input.dayNumber);

  if (error) throw error;
}
