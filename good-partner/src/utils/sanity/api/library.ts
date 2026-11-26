import { client } from '@/utils/sanity/client'
import { libraryQuery } from '@/utils/sanity/queries/library'
import type { LibraryAction } from '@/utils/sanity/types/library'

export const libraryQueryKey = ['sanity', 'library'] as const

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('library read timed out')), ms)
  })
  return Promise.race([p, late]).finally(() => clearTimeout(timer))
}

/** Shared by `useLibrary` and enrolment (`queryClient.fetchQuery`), so the
 *  bridge and the stored swaps read the same cached library. */
export const libraryQueryOptions = {
  queryKey: libraryQueryKey,
  queryFn: fetchLibrary,
  staleTime: 1000 * 60 * 60,
} as const

/** An action with no living-situation or state tags is untargeted: `["all"]`, as the Action type says. */
/** The library read gives up after this long: it is optional on every path. */
export const LIBRARY_TIMEOUT_MS = 4000

export async function fetchLibrary(): Promise<LibraryAction[]> {
  const rows = await withTimeout(client.fetch<
    (Omit<LibraryAction, 'livingSituationTags' | 'relationshipStateTags'> & {
      livingSituationTags?: LibraryAction['livingSituationTags'] | null
      relationshipStateTags?: LibraryAction['relationshipStateTags'] | null
    })[]
  >(libraryQuery), LIBRARY_TIMEOUT_MS)
  return (rows ?? []).map((r) => ({
    ...r,
    livingSituationTags: r.livingSituationTags ?? ['all'],
    relationshipStateTags: r.relationshipStateTags ?? ['all'],
  }))
}
