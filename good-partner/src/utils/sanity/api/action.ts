import { client } from '@/utils/sanity/client'
import { actionQuery } from '@/utils/sanity/queries/action'
import type { Action } from '@/utils/sanity/types/action'

export const actionQueryKey = (id: string) => ['action', id] as const

export async function fetchAction(id: string): Promise<Action | null> {
  return client.fetch<Action | null>(actionQuery, { id })
}
