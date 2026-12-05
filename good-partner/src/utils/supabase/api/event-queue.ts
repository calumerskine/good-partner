import { supabase } from '@/utils/supabase/client'
import { toMilestoneEvent, type MilestoneEvent } from './rows'

export type { MilestoneEvent } from './rows'

export const eventsQueryKey = (userId: string): readonly unknown[] => ['db', 'events', userId] as const

/** Milestones not yet played, oldest first. A row that does not map is skipped, never thrown. */
export async function fetchPendingEvents(userId: string): Promise<MilestoneEvent[]> {
  const { data, error } = await supabase
    .from('user_event_queue')
    .select('*')
    .eq('user_id', userId)
    .is('processed_at', null)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map(toMilestoneEvent).filter((e): e is MilestoneEvent => e !== null)
}

/** Marks events played. An empty list makes no call. */
export async function acknowledgeEvents(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const { error } = await supabase
    .from('user_event_queue')
    .update({ processed_at: new Date().toISOString() })
    .in('id', ids)
  if (error) throw error
}
