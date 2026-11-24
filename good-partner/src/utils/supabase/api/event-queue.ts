import { supabase } from '@/utils/supabase/client'

export const eventQueueQueryKey = ['event-queue'] as const

export async function fetchEventQueue() {
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) return []

  const { data, error } = await supabase
    .from('user_event_queue')
    .select('*')
    .is('processed_at', null)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function acknowledgeEvent(id: string) {
  const { error } = await supabase
    .from('user_event_queue')
    .update({ processed_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw error
}

/** One update for a whole plan's worth of rows — recovery acknowledges several at once. */
export async function acknowledgeEvents(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const { error } = await supabase
    .from('user_event_queue')
    .update({ processed_at: new Date().toISOString() })
    .in('id', ids)

  if (error) throw error
}
