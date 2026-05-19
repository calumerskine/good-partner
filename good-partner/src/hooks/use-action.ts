import { useQuery } from 'react-query'
import { actionQueryKey, fetchAction } from '@/utils/sanity/api/action'

export function useAction(id: string | undefined) {
  return useQuery(
    actionQueryKey(id ?? ''),
    () => fetchAction(id!),
    { enabled: !!id }
  )
}
