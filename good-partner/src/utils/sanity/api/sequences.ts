import { client } from '@/utils/sanity/client'
import { toSequences } from '@/utils/sanity/normalise'
import { sequencesQuery } from '@/utils/sanity/queries/sequences'
import type { ProgramSequence } from '@/utils/sanity/types/program'

export const sequencesQueryKey = (programId: number) => ['sanity', 'sequences', programId] as const

/** Every profile's sequence of one program. */
export async function fetchSequences(programId: number): Promise<ProgramSequence[]> {
  return toSequences(await client.fetch<unknown>(sequencesQuery, { programId }))
}
