import { supabase } from "@/utils/supabase/client";
import type { CompletedAction } from "@/utils/supabase/types/completions";
import type { Reflection } from "@/utils/supabase/types/database";
import type { CompletionRow } from "@/utils/program/celebration-plan";
import { computeStreak } from "@/utils/program/streak";
import { NO_SESSION } from "@/utils/program/write-outcome";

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
    note: row.note,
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

/** Postgres `unique_violation` — the (user, program, day) row already exists. */
const DUPLICATE_KEY = "23505";

const COMPLETION_COLUMNS = "program_id, day_number, action_id";

/** The server's row for a day, or null if the day is not kept. Throws on a Supabase error. */
export async function fetchCompletion(
  programId: number,
  dayNumber: number,
  signal?: AbortSignal,
): Promise<CompletionRow | null> {
  const query = supabase
    .from("user_action_completions")
    .select(COMPLETION_COLUMNS)
    .eq("program_id", programId)
    .eq("day_number", dayNumber);
  const { data, error } = await (signal ? query.abortSignal(signal) : query).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * The day's write. Returns the row the server kept, which is what the
 * celebration is built from. A `23505` means an earlier attempt already landed:
 * the existing row is read back and returned, so a retry resolves rather than
 * throws.
 */
export async function insertCompletion(
  input: {
    programId: number;
    dayNumber: number;
    actionId: string;
  },
  signal?: AbortSignal,
): Promise<CompletionRow> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error("no session"), { code: NO_SESSION });

  const insert = supabase
    .from("user_action_completions")
    .insert({
      user_id: session.user.id,
      program_id: input.programId,
      day_number: input.dayNumber,
      action_id: input.actionId,
    })
    .select(COMPLETION_COLUMNS);
  const { data, error } = await (signal ? insert.abortSignal(signal) : insert).single();

  if (!error) return data;

  if (error.code === DUPLICATE_KEY) {
    const existing = await fetchCompletion(input.programId, input.dayNumber, signal);
    if (existing) return existing;
  }
  throw error;
}

export const lifetimeStatsQueryKey = ["lifetime-stats"] as const;

/**
 * Profile's figures across every program the user has run: how many days they
 * have kept, and the live streak. RLS scopes the read to the signed-in user.
 */
export async function fetchLifetimeStats(): Promise<{ kept: number; streak: number }> {
  const { data, error, count } = await supabase
    .from("user_action_completions")
    .select("completed_at", { count: "exact" })
    .order("completed_at", { ascending: false })
    .limit(1000);

  if (error) throw error;
  const rows = data ?? [];
  return {
    kept: count ?? rows.length,
    streak: computeStreak(rows.map((r) => r.completed_at)),
  };
}

export const reflectionCountsQueryKey = ["reflection-counts"] as const;

/** One reflected day: how it felt, and which action it was. Never the line. */
export type ReflectedDay = { reflection: Reflection; actionId: string };

/**
 * What Profile counts across every program: each reflected day (word and
 * action, for "how it's felt") and how many days carry a line. The lines are
 * only counted, by a head request that returns no rows, so no line's text ever
 * reaches the client here. RLS scopes both reads to the signed-in user.
 */
export async function fetchReflectionCounts(): Promise<{
  days: ReflectedDay[];
  lines: number;
}> {
  const [reflected, written] = await Promise.all([
    supabase
      .from("user_action_completions")
      .select("reflection, action_id")
      .not("reflection", "is", null)
      .limit(1000),
    supabase
      .from("user_action_completions")
      .select("id", { count: "exact", head: true })
      .not("note", "is", null),
  ]);
  if (reflected.error) throw reflected.error;
  if (written.error) throw written.error;
  return {
    days: (reflected.data ?? []).flatMap((row) =>
      row.reflection ? [{ reflection: row.reflection, actionId: row.action_id }] : [],
    ),
    lines: written.count ?? 0,
  };
}
