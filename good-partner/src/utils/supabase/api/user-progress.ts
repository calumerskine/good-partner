import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

export const userProgressQueryKey = ["user-progress"] as const;

async function ensureDevSession() {
  // if (!__DEV__) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    const res = await supabase.auth.signInWithPassword({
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
      "user_id, program_id, program_name, current_day, week_theme, total_days",
    )
    .eq("status", "active")
    .maybeSingle();

  if (enrollment.error) throw enrollment.error;
  if (!enrollment.data) return null;

  const {
    user_id,
    program_id,
    program_name,
    current_day,
    week_theme,
    total_days,
  } = enrollment.data;

  const { count, error: countError } = await supabase
    .from("user_action_completions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user_id)
    .eq("program_id", program_id);

  if (countError) throw countError;

  return {
    programId: program_id,
    programName: program_name,
    currentWeek: Math.max(1, Math.ceil(current_day / 5)),
    weekTheme: week_theme,
    completedActions: count ?? 0,
    totalActions: total_days,
    todayActionId: "share-a-good-memory", // TODO: resolve from Sanity once program documents include ordered daily action lists
  };
}
