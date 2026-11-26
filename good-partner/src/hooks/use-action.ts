import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  actionQueryKey,
  actionSummariesQueryKey,
  fetchAction,
  fetchActionSummaries,
} from '@/utils/sanity/api/action'

/** `retry`: for an optional read (tomorrow's card), fewer retries than the
 *  default, so a failing fetch gives up quickly and the card is just absent. */
export function useAction(actionId: string | undefined, options?: { retry?: number }) {
  return useQuery({
    queryKey: actionQueryKey(actionId ?? ''),
    queryFn: () => fetchAction(actionId!),
    enabled: !!actionId,
    ...(options?.retry !== undefined ? { retry: options.retry } : {}),
  })
}

/**
 * Title and dimension of every kept day, in one fetch: the "Kept so far" log
 * and the kept-day sheet both read it. Fetched with the log, so it already
 * holds the current week's kept days before any tile is tapped, and the sheet
 * opens with its content on frame 0 (flows/today.md §3.5, open question T5).
 */
export function useActionSummaries(actionIds: string[]) {
  return useQuery({
    queryKey: actionSummariesQueryKey(actionIds),
    queryFn: () => fetchActionSummaries(actionIds),
    enabled: actionIds.length > 0,
    // A write adds an id and so changes the key: keep the titles already
    // known on screen until the new set lands, rather than dropping every row
    // back to "Day N" for a round trip.
    placeholderData: keepPreviousData,
  })
}
