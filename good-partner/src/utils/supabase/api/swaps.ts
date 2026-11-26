import { supabase } from "@/utils/supabase/client";

/**
 * Stores the active enrolment's swaps (`{ day: actionId }`, spec §6.2). Today's
 * shuffle writes it; the row is the caller's own (RLS). Throws when nothing was
 * written, so the caller can say so.
 */
export async function saveSwaps({
  programId,
  swaps,
}: {
  programId: number;
  swaps: Record<string, string>;
}): Promise<void> {
  const { data, error } = await supabase
    .from("user_programs")
    .update({ swaps })
    .eq("status", "active")
    .eq("program_id", programId)
    .select("program_id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error("No active enrolment to shuffle");
}
