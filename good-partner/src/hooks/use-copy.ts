import { useQuery } from '@tanstack/react-query'
import { COPY_FALLBACK, type Copy } from '@/constants/copy'
import { copyQueryKey, fetchCopy } from '@/utils/sanity/api/copy'

/** Every UI line, never undefined: while loading, on error and in an empty cache it is the fallback, which equals
 *  the CMS's first values. Find a line by its CMS path (`useCopy().today.states.didIt`). */
export function useCopy(): Copy {
  const { data } = useQuery({ queryKey: copyQueryKey, queryFn: fetchCopy })
  return data ?? COPY_FALLBACK
}
