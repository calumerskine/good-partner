import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  eventQueueQueryKey,
  fetchEventQueue,
  acknowledgeEvent,
  acknowledgeEvents,
} from '@/utils/supabase/api/event-queue'
import { userProgressQueryKey } from '@/utils/supabase/api/user-progress'
import { planFromQueue } from '@/utils/program/celebration-plan'

export function useEventQueue() {
  return useQuery({
    queryKey: eventQueueQueryKey,
    queryFn: fetchEventQueue,
  })
}

/** The unacknowledged queue as a plan: tiers in rank order, and every id to acknowledge. */
export function useQueuePlan() {
  return useQuery({
    queryKey: eventQueueQueryKey,
    queryFn: fetchEventQueue,
    select: (rows) => planFromQueue(rows),
  })
}

export function useAcknowledgeEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: acknowledgeEvent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: eventQueueQueryKey })
      queryClient.invalidateQueries({ queryKey: userProgressQueryKey })
    },
  })
}

export function useAcknowledgeEvents() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: acknowledgeEvents,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: eventQueueQueryKey })
    },
  })
}
