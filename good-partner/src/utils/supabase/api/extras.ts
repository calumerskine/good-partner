import { supabase } from "@/utils/supabase/client";
import { NO_SESSION } from "@/utils/program/write-outcome";

/** An extra done on a kept day (spec §6.5). `day` is the done-today day, `YYYY-MM-DD`. */
export type Extra = { id: string; actionId: string; day: string };

export const extrasQueryKey = (userId: string | undefined) => ["extras", userId] as const;

/** Postgres `unique_violation`: the day's extra already exists. */
const DUPLICATE_KEY = "23505";

const EXTRA_COLUMNS = "id, action_id, day";

type Row = { id: string; action_id: string; day: string };

const toExtra = (row: Row): Extra => ({ id: row.id, actionId: row.action_id, day: row.day });

/**
 * The signed-in user's extras, one per day at most: the side deck's done card
 * and the diary's "+1 extra". Owner-scoped by RLS as well as by the filter.
 * Throws on a Supabase error.
 */
export async function fetchExtras(userId: string): Promise<Extra[]> {
  const { data, error } = await supabase
    .from("user_extra_completions")
    .select(EXTRA_COLUMNS)
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).map(toExtra);
}

/**
 * "Did it" on an extra. Never optimistic: the result is what the server kept.
 * A `23505` means the day already holds one (an earlier attempt landed, or
 * another device), so the stored row is read back and returned.
 */
export async function insertExtra(input: { actionId: string; day: string }): Promise<Extra> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error("no session"), { code: NO_SESSION });
  const userId = session.user.id;

  const { data, error } = await supabase
    .from("user_extra_completions")
    .insert({
      user_id: userId,
      action_id: input.actionId,
      day: input.day,
      done_at: new Date().toISOString(),
    })
    .select(EXTRA_COLUMNS)
    .single();

  if (!error) return toExtra(data);

  if (error.code === DUPLICATE_KEY) {
    const { data: existing, error: readError } = await supabase
      .from("user_extra_completions")
      .select(EXTRA_COLUMNS)
      .eq("user_id", userId)
      .eq("day", input.day)
      .maybeSingle();
    if (!readError && existing) return toExtra(existing);
  }
  throw error;
}
