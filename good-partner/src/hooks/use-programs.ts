import { useQuery } from 'react-query'
import { programsQueryKey, fetchPrograms } from '@/utils/sanity/api/programs'

export function usePrograms() {
  return useQuery(programsQueryKey, fetchPrograms)
}
