import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

export const userProgressQueryKey = ["user-progress"] as const;

async function ensureDevSession() {
  // Hardcoded test credentials must never be used in a release build.
  if (!__DEV__) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    await supabase.auth.signInWithPassword({
      email: "test@goodpartner.local",
      password: "password123",
    });
  }
}

export async function fetchUserProgress(): Promise<UserProgress | null> {
  await ensureDevSession();
  const enrollment = await supabase
    .from("user_programs")
    .select(
      "user_id, program_id, program_name, current_day, total_days",
    )
    .eq("status", "active")
    .maybeSingle();

  if (enrollment.error) throw enrollment.error;
  if (!enrollment.data) return null;

  const { user_id, program_id, program_name, current_day, total_days } =
    enrollment.data;

  const { count, error: countError } = await supabase
    .from("user_action_completions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user_id)
    .eq("program_id", program_id);

  if (countError) throw countError;

  const { data: lastCompletion, error: lastError } = await supabase
    .from("user_action_completions")
    .select("completed_at")
    .eq("user_id", user_id)
    .eq("program_id", program_id)
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastError) throw lastError;

  return {
    programId: program_id,
    programName: program_name,
    currentDay: current_day,
    completedActions: count ?? 0,
    totalActions: total_days,
    lastCompletedAt: lastCompletion?.completed_at ?? null,
  };
}
