import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { eventQueueQueryKey, fetchEventQueue, acknowledgeEvent } from '@/utils/supabase/api/event-queue'
import { userProgressQueryKey } from '@/utils/supabase/api/user-progress'

export function useEventQueue() {
  return useQuery({
    queryKey: eventQueueQueryKey,
    queryFn: fetchEventQueue,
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
