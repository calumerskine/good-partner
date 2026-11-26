import { supabase } from "@/utils/supabase/client";
import type { Json } from "@/utils/supabase/types/database";
import { NO_SESSION } from "@/utils/program/write-outcome";

/** One weekly check-in: which dimension, and the score it came to. */
export type CheckIn = {
  id: string;
  programId: number;
  weekNumber: number;
  dimension: string;
  score: number;
  created_at: string;
};

export const checkInsQueryKey = (userId: string | undefined, programId: number) =>
  ["check-ins", userId, programId] as const;

/** Every program's check-ins for the user: Profile's "now" scores (`useAllCheckIns`). */
export const allCheckInsQueryKey = (userId: string | undefined) =>
  ["check-ins", userId, "all"] as const;

/** Postgres `unique_violation`: that week's check-in already exists. */
const DUPLICATE_KEY = "23505";

// The answers are never selected back: only what the results need.
const CHECK_IN_COLUMNS = "id, program_id, week_number, dimension, score, created_at";

type Row = {
  id: string;
  program_id: number;
  week_number: number;
  dimension: string;
  score: number;
  created_at: string;
};

const toCheckIn = (row: Row): CheckIn => ({
  id: row.id,
  programId: row.program_id,
  weekNumber: row.week_number,
  dimension: row.dimension,
  score: row.score,
  created_at: row.created_at,
});

/** The signed-in user's check-ins for one program, oldest week first. Throws on a Supabase error. */
export async function fetchCheckIns(
  userId: string,
  programId: number,
): Promise<CheckIn[]> {
  const { data, error } = await supabase
    .from("user_check_ins")
    .select(CHECK_IN_COLUMNS)
    .eq("user_id", userId)
    .eq("program_id", programId)
    .order("week_number", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(toCheckIn);
}

/** What "now" needs of a check-in: never the answers. */
export type CheckInScore = { dimension: string; score: number; created_at: string };

/**
 * The signed-in user's check-ins across every program, as scores only (never
 * the answers). Owner-scoped by RLS as well as by the filter. Throws on a
 * Supabase error.
 */
export async function fetchAllCheckIns(userId: string): Promise<CheckInScore[]> {
  const { data, error } = await supabase
    .from("user_check_ins")
    .select("dimension, score, created_at")
    .eq("user_id", userId);
  if (error) throw error;
  return data ?? [];
}

/**
 * The week's write. Never optimistic: the result is what the server kept. A
 * `23505` means an earlier attempt already landed, so the stored row is read
 * back and returned and a retry resolves. The answers go only to this insert;
 * they are not logged or sent anywhere else.
 */
export async function insertCheckIn(input: {
  programId: number;
  weekNumber: number;
  dimension: string;
  answers: Record<string, string>;
  score: number;
}): Promise<CheckIn> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error("no session"), { code: NO_SESSION });
  const userId = session.user.id;

  const { data, error } = await supabase
    .from("user_check_ins")
    .insert({
      user_id: userId,
      program_id: input.programId,
      week_number: input.weekNumber,
      dimension: input.dimension,
      answers: input.answers as Json,
      score: input.score,
    })
    .select(CHECK_IN_COLUMNS)
    .single();

  if (!error) return toCheckIn(data);

  if (error.code === DUPLICATE_KEY) {
    const { data: existing, error: readError } = await supabase
      .from("user_check_ins")
      .select(CHECK_IN_COLUMNS)
      .eq("user_id", userId)
      .eq("program_id", input.programId)
      .eq("week_number", input.weekNumber)
      .maybeSingle();
    if (!readError && existing) return toCheckIn(existing);
  }
  throw error;
}
