import { NO_SESSION } from "@/utils/program/write-outcome";
import { supabase } from "@/utils/supabase/client";

/**
 * Writes (or, with `null`, deletes) the line on a kept day: an owner `update`
 * on the completion row, keyed by (program, day) like `saveReflection`. The
 * text goes nowhere else: not a log, not an event.
 */
export async function saveNote(input: {
  programId: number;
  dayNumber: number;
  note: string | null;
}): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error("no session"), { code: NO_SESSION });

  const { error } = await supabase
    .from("user_action_completions")
    .update({ note: input.note })
    .eq("user_id", session.user.id)
    .eq("program_id", input.programId)
    .eq("day_number", input.dayNumber);

  if (error) throw error;
}
