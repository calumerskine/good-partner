import { client } from '@/utils/sanity/client'
import { actionQuery } from '@/utils/sanity/queries/action'
import type { Action } from '@/utils/sanity/types/action'

export const actionQueryKey = (actionId: string) =>
  ['sanity', 'action', actionId] as const

export async function fetchAction(actionId: string): Promise<Action | null> {
  return client.fetch<Action | null>(actionQuery, { actionId })
}
