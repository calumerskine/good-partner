import { client } from '@/utils/sanity/client'
import { libraryQuery } from '@/utils/sanity/queries/library'
import type { LibraryAction } from '@/utils/sanity/types/library'

export const libraryQueryKey = ['sanity', 'library'] as const

/** An action with no living-situation or state tags is untargeted: `["all"]`, as the Action type says. */
export async function fetchLibrary(): Promise<LibraryAction[]> {
  const rows = await client.fetch<
    (Omit<LibraryAction, 'livingSituationTags' | 'relationshipStateTags'> & {
      livingSituationTags?: LibraryAction['livingSituationTags'] | null
      relationshipStateTags?: LibraryAction['relationshipStateTags'] | null
    })[]
  >(libraryQuery)
  return (rows ?? []).map((r) => ({
    ...r,
    livingSituationTags: r.livingSituationTags ?? ['all'],
    relationshipStateTags: r.relationshipStateTags ?? ['all'],
  }))
}
