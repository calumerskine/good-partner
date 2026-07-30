import { useQuery } from '@tanstack/react-query'
import {
  actionQueryKey,
  actionTitlesQueryKey,
  fetchAction,
  fetchActionTitles,
} from '@/utils/sanity/api/action'

export function useAction(actionId: string | undefined) {
  return useQuery({
    queryKey: actionQueryKey(actionId ?? ''),
    queryFn: () => fetchAction(actionId!),
    enabled: !!actionId,
  })
}

/** Titles for the completed-days log, in one fetch. */
export function useActionTitles(actionIds: string[]) {
  return useQuery({
    queryKey: actionTitlesQueryKey(actionIds),
    queryFn: () => fetchActionTitles(actionIds),
    enabled: actionIds.length > 0,
  })
}
