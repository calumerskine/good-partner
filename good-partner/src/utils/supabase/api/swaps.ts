import type { ProfileKey } from '@/types/domain'
import { supabase } from '@/utils/supabase/client'
import { DB_ERROR } from './errors'
import { toSwapInsert, toSwapRow, type SwapRow } from './rows'

export type { SwapRow } from './rows'

export const swapsQueryKey = (runId: string): readonly unknown[] => ['db', 'swaps', runId] as const

export async function fetchSwaps(runId: string): Promise<SwapRow[]> {
  const { data, error } = await supabase
    .from('user_swaps')
    .select('*')
    .eq('user_program_id', runId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map(toSwapRow)
}

/**
 * Swaps one slot; the server's trigger rewrites the run's sequence. Resetting
 * an Active day to Waiting is the caller's write (useLoopActions.swap). A
 * repeat (23505) returns the existing swap when it has the same replacement.
 */
export async function insertSwap(
  input: Omit<SwapRow, 'createdAt'> & { programId: number; profile: ProfileKey },
): Promise<SwapRow> {
  const { data, error } = await supabase.from('user_swaps').insert(toSwapInsert(input)).select().single()
  if (!error) return toSwapRow(data)
  if (error.code !== DB_ERROR.repeat) throw error

  const { data: existing, error: readError } = await supabase
    .from('user_swaps')
    .select('*')
    .eq('user_program_id', input.runId)
    .eq('slot', input.slot)
    .maybeSingle()
  if (readError) throw readError
  if (existing && existing.replacement_action_id === input.replacementActionId) return toSwapRow(existing)
  throw error
}
