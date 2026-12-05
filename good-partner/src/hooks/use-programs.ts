import { useQuery } from '@tanstack/react-query'
import { fetchPrograms, programsQueryKey } from '@/utils/sanity/api/programs'
import { retryUnlessContent } from '@/utils/sanity/retry'

/** The eight programs, by `programId`. */
export function usePrograms() {
  return useQuery({ queryKey: programsQueryKey, queryFn: fetchPrograms, retry: retryUnlessContent })
}
