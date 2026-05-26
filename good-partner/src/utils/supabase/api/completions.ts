import { supabase } from "@/utils/supabase/client";
import type { CompletedAction } from "@/utils/supabase/types/completions";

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
  }));
}
