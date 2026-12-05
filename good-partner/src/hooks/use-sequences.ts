import { useQuery } from '@tanstack/react-query'
import { fetchSequences, sequencesQueryKey } from '@/utils/sanity/api/sequences'

/** Every profile's sequence of one program. Off while `programId` is null (`data` is undefined). */
export function useSequences(programId: number | null) {
  return useQuery({
    queryKey: sequencesQueryKey(programId ?? -1),
    queryFn: () => fetchSequences(programId as number),
    enabled: programId != null,
  })
}
