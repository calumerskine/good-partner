import { useQuery } from '@tanstack/react-query'
import { actionsQueryKey, fetchActions } from '@/utils/sanity/api/actions'
import { retryUnlessContent } from '@/utils/sanity/retry'

/** Every action (107), by `actionId`. */
export function useActions() {
  return useQuery({ queryKey: actionsQueryKey, queryFn: fetchActions, retry: retryUnlessContent })
}
