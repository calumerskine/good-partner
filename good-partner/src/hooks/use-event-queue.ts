import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  acknowledgeEvents,
  eventQueueQueryKey,
  fetchEventQueue,
} from '@/utils/supabase/api/event-queue'

/**
 * The unacknowledged event queue. Read by the celebrations' host once, at
 * launch, to recover a celebration the app was killed before finishing; it is
 * never what a live completion plays from.
 */
export function useEventQueue() {
  return useQuery({
    queryKey: eventQueueQueryKey,
    queryFn: fetchEventQueue,
  })
}

/**
 * Acknowledges a played celebration in one request. Ids for a recovered plan;
 * `"all"` for a live completion, whose rows the trigger wrote in the same
 * transaction as the day — read at the moment of acknowledging, never before.
 * Retried, then left: an unacknowledged row is recovered on a later launch.
 */
export function useAcknowledgeEvents() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (ids: string[] | 'all') =>
      acknowledgeEvents(ids === 'all' ? (await fetchEventQueue()).map((r) => r.id) : ids),
    retry: 2,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: eventQueueQueryKey })
    },
  })
}
