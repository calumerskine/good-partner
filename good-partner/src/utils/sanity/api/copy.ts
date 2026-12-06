import { COPY_BOUNDS, COPY_FALLBACK, COPY_LISTS, type Copy } from '@/constants/copy'
import { client } from '@/utils/sanity/client'
import { COPY_CEILINGS, mergeCopy } from '@/utils/sanity/merge-copy'
import { copyQuery } from '@/utils/sanity/queries/copy'

export const copyQueryKey = ['sanity', 'copy'] as const

/** Every UI line: the CMS's, merged leaf by leaf over the schema's own fallbacks. */
export async function fetchCopy(): Promise<Copy> {
  return mergeCopy(COPY_FALLBACK, await client.fetch<unknown>(copyQuery), {
    bounds: COPY_BOUNDS,
    lists: COPY_LISTS,
    ceilings: COPY_CEILINGS,
  })
}
