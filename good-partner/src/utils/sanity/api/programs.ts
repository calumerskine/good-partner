import { client } from '@/utils/sanity/client'
import { programsQuery } from '@/utils/sanity/queries/programs'
import type { Program } from '@/utils/sanity/types/program'

export const programsQueryKey = ['sanity', 'programs'] as const

export async function fetchPrograms(): Promise<Program[]> {
  return client.fetch<Program[]>(programsQuery)
}
