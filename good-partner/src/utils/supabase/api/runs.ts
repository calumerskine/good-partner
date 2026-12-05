import type { DayKey, ProfileKey } from '@/types/domain'
import { supabase } from '@/utils/supabase/client'
import { DB_ERROR } from './errors'
import { toRunRow, type RunRow } from './rows'

export type { RunRow } from './rows'

export const runsQueryKey = (userId: string): readonly unknown[] => ['db', 'runs', userId] as const

/** Every run of the user, oldest first. */
export async function fetchRuns(userId: string): Promise<RunRow[]> {
  const { data, error } = await supabase
    .from('user_programs')
    .select('*')
    .eq('user_id', userId)
    .order('enrolled_at', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw error
  return data.map(toRunRow)
}

/**
 * Starts a run (status active by default). A retried enrolment resolves to the
 * run it made: on 23505 the user's active run is returned when its program and
 * day match the input; anything else throws the original error.
 */
export async function insertRun(input: {
  userId: string
  programId: number
  programName: string
  profile: ProfileKey
  sequence: string[]
  enrolledOn: DayKey
}): Promise<RunRow> {
  const { data, error } = await supabase
    .from('user_programs')
    .insert({
      user_id: input.userId,
      program_id: input.programId,
      program_name: input.programName,
      profile: input.profile,
      sequence: input.sequence,
      enrolled_on: input.enrolledOn,
    })
    .select()
    .single()
  if (!error) return toRunRow(data)
  if (error.code !== DB_ERROR.repeat) throw error

  const { data: active, error: readError } = await supabase
    .from('user_programs')
    .select('*')
    .eq('user_id', input.userId)
    .eq('status', 'active')
    .maybeSingle()
  if (readError) throw readError
  if (active && active.program_id === input.programId && active.enrolled_on === input.enrolledOn) {
    return toRunRow(active)
  }
  throw error
}
