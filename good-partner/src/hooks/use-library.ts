import { useQuery } from '@tanstack/react-query'
import { libraryQueryOptions } from '@/utils/sanity/api/library'

/**
 * The library's tags (every action, no copy). Never on Today's first-load
 * path: only an optional block (the side deck) and the onboarding bridge read
 * it, and it is `enabled` only when asked. One stable key (shared with
 * enrolment's `fetchQuery`), so every caller shares the one fetch.
 */
export function useLibrary(options?: { enabled?: boolean }) {
  return useQuery({
    ...libraryQueryOptions,
    enabled: options?.enabled ?? true,
    retry: 1,
  })
}
