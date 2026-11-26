import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

export const userProgressQueryKey = ["user-progress"] as const;
export const latestProgramQueryKey = ["latest-program"] as const;

const ENROLLMENT_COLUMNS = "user_id, program_id, program_name, current_day, total_days, swaps";

type EnrollmentRow = {
  user_id: string;
  program_id: number;
  program_name: string;
  current_day: number;
  total_days: number;
  swaps: Record<string, string> | null;
};

async function withCompletions(e: EnrollmentRow): Promise<UserProgress> {
  const { count, error: countError } = await supabase
    .from("user_action_completions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", e.user_id)
    .eq("program_id", e.program_id);

  if (countError) throw countError;

  const { data: lastCompletion, error: lastError } = await supabase
    .from("user_action_completions")
    .select("completed_at")
    .eq("user_id", e.user_id)
    .eq("program_id", e.program_id)
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastError) throw lastError;

  return {
    programId: e.program_id,
    programName: e.program_name,
    currentDay: e.current_day,
    completedActions: count ?? 0,
    totalActions: e.total_days,
    lastCompletedAt: lastCompletion?.completed_at ?? null,
    swaps: e.swaps,
  };
}

async function fetchActiveEnrollment(): Promise<EnrollmentRow | null> {
  const { data, error } = await supabase
    .from("user_programs")
    .select(ENROLLMENT_COLUMNS)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** The active program, or null — including once the last day is kept. */
export async function fetchUserProgress(): Promise<UserProgress | null> {
  const enrollment = await fetchActiveEnrollment();
  return enrollment ? withCompletions(enrollment) : null;
}

/**
 * The active program, else the most recently completed one. Day 20 flips the
 * enrollment to `completed`, so `fetchUserProgress` reads null from then on;
 * Today's program-complete state and Profile read this instead.
 */
export async function fetchLatestProgram(): Promise<UserProgress | null> {
  const active = await fetchActiveEnrollment();
  if (active) return withCompletions(active);

  const { data, error } = await supabase
    .from("user_programs")
    .select(ENROLLMENT_COLUMNS)
    .eq("status", "completed")
    .order("completed_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? withCompletions(data) : null;
}
