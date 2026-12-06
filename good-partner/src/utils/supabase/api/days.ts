import { supabase } from '@/utils/supabase/client'
import { toDayPatch, toDayRow, type DayRowDb } from './rows'

export type { DayRowDb } from './rows'

export const daysQueryKey = (runId: string): readonly unknown[] => ['db', 'days', runId] as const

export async function fetchDays(runId: string): Promise<DayRowDb[]> {
  const { data, error } = await supabase
    .from('user_days')
    .select('*')
    .eq('user_program_id', runId)
    .order('day_key', { ascending: true })
  if (error) throw error
  return data.map(toDayRow)
}

/**
 * Writes one day of a run. `undefined` fields are left out (unchanged on
 * update, the default on insert); `null` fields clear the column.
 */
export async function upsertDay(
  row: Partial<DayRowDb> & Pick<DayRowDb, 'runId' | 'dayKey' | 'slot'>,
): Promise<DayRowDb> {
  const { data, error } = await supabase
    .from('user_days')
    .upsert(toDayPatch(row), { onConflict: 'user_program_id,day_key' })
    .select()
    .single()
  if (error) throw error
  return toDayRow(data)
}
