import { useQuery } from '@tanstack/react-query'
import { actionQueryKey, fetchAction } from '@/utils/sanity/api/action'

export function useAction(actionId: string | undefined) {
  return useQuery({
    queryKey: actionQueryKey(actionId ?? ''),
    queryFn: () => fetchAction(actionId!),
    enabled: !!actionId,
  })
}
