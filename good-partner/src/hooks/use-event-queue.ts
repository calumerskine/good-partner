import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/use-auth'
import {
  acknowledgeEvents,
  eventQueueQueryKey,
  fetchEventQueue,
  userEventQueueQueryKey,
} from '@/utils/supabase/api/event-queue'

/**
 * The signed-in user's unacknowledged event queue. Read by the celebrations'
 * host once, at launch, to recover a celebration the app was killed before
 * finishing; it is never what a live completion plays from.
 *
 * Not fetched without a session, and keyed by the user: the home scene's hooks
 * run through onboarding too, and an anonymous read (empty through RLS) cached
 * under a shared key would let the recovery latch on "nothing to recover" for
 * a user who then signs in to an account with an unfinished celebration.
 */
export function useEventQueue() {
  const userId = useAuth().session?.user?.id ?? ''
  return useQuery({
    queryKey: userEventQueueQueryKey(userId),
    queryFn: fetchEventQueue,
    enabled: userId !== '',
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
