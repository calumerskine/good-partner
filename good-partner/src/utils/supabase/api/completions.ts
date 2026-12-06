import type { Feedback } from '@/types/domain'
import { supabase } from '@/utils/supabase/client'
import { DB_ERROR } from './errors'
import { toCompletionPatch, toCompletionRow, type CompletionRow } from './rows'

export type { CompletionRow } from './rows'

export const completionsQueryKey = (userId: string): readonly unknown[] =>
  ['db', 'completions', userId] as const

/** Every completion of the user, across every run. */
export async function fetchCompletions(userId: string): Promise<CompletionRow[]> {
  const { data, error } = await supabase
    .from('user_action_completions')
    .select('*')
    .eq('user_id', userId)
    .order('completed_at', { ascending: true })
    .order('slot', { ascending: true })
  if (error) throw error
  return data.map(toCompletionRow)
}

/**
 * Records an action done. `user_id` is the caller (the column's default). A
 * repeat (23505) reads the row back and returns it when it holds the same
 * action; every other error, and a different action, throws.
 */
export async function insertCompletion(
  input: Pick<
    CompletionRow,
    'runId' | 'slot' | 'actionId' | 'dimension' | 'dayKey' | 'pulledForward' | 'celebrationLine'
  >,
): Promise<CompletionRow> {
  const { data, error } = await supabase
    .from('user_action_completions')
    .insert({
      user_program_id: input.runId,
      slot: input.slot,
      action_id: input.actionId,
      dimension: input.dimension,
      day_key: input.dayKey,
      pulled_forward: input.pulledForward,
      celebration_line: input.celebrationLine,
    })
    .select()
    .single()
  if (!error) return toCompletionRow(data)
  if (error.code !== DB_ERROR.repeat) throw error

  const { data: existing, error: readError } = await supabase
    .from('user_action_completions')
    .select('*')
    .eq('user_program_id', input.runId)
    .eq('slot', input.slot)
    .maybeSingle()
  if (readError) throw readError
  if (existing && existing.action_id === input.actionId) return toCompletionRow(existing)
  throw error
}

/** Feedback and note only. An empty patch makes no call. */
export async function updateCompletion(
  id: string,
  patch: { feedback?: Feedback | null; note?: string | null },
): Promise<void> {
  const update = toCompletionPatch(patch)
  if (Object.keys(update).length === 0) return
  const { data, error } = await supabase
    .from('user_action_completions')
    .update(update)
    .eq('id', id)
    .select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('completion not found')
}
