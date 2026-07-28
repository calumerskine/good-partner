import { useQuery } from '@tanstack/react-query'
import { programsQueryKey, fetchPrograms } from '@/utils/sanity/api/programs'

export function usePrograms() {
  return useQuery({ queryKey: programsQueryKey, queryFn: fetchPrograms })
}
