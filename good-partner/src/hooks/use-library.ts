import { useQuery } from '@tanstack/react-query'
import { fetchLibrary, libraryQueryKey } from '@/utils/sanity/api/library'

/**
 * The library's tags (every action, no copy). Never on Today's first-load
 * path: only an optional block (the side deck) reads it, and it is `enabled`
 * only when asked. One stable key, so every caller shares the one fetch.
 */
export function useLibrary(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: libraryQueryKey,
    queryFn: fetchLibrary,
    enabled: options?.enabled ?? true,
    retry: 1,
    staleTime: 1000 * 60 * 60,
  })
}
