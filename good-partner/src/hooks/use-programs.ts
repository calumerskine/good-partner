import { useQuery } from '@tanstack/react-query'
import { fetchPrograms, programsQueryKey } from '@/utils/sanity/api/programs'

/** The eight programs, by `programId`. */
export function usePrograms() {
  return useQuery({ queryKey: programsQueryKey, queryFn: fetchPrograms })
}
