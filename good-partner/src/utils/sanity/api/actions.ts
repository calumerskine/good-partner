import { client } from '@/utils/sanity/client'
import { toActions } from '@/utils/sanity/normalise'
import { actionsQuery } from '@/utils/sanity/queries/actions'
import type { Action } from '@/utils/sanity/types/action'

export const actionsQueryKey = ['sanity', 'actions'] as const

/** Every published action, by `actionId`. */
export async function fetchActions(): Promise<Record<string, Action>> {
  return toActions(await client.fetch<unknown>(actionsQuery))
}
