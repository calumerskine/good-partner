import { useQuery } from 'react-query'
import { actionQueryKey, fetchAction } from '@/utils/sanity/api/action'

export function useAction(actionId: string | undefined) {
  return useQuery(
    actionQueryKey(actionId ?? ''),
    () => fetchAction(actionId!),
    { enabled: !!actionId }
  )
}
