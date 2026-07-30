import { client } from '@/utils/sanity/client'
import { actionQuery, actionTitlesQuery } from '@/utils/sanity/queries/action'
import type { Action } from '@/utils/sanity/types/action'

export const actionQueryKey = (actionId: string) =>
  ['sanity', 'action', actionId] as const

export async function fetchAction(actionId: string): Promise<Action | null> {
  return client.fetch<Action | null>(actionQuery, { actionId })
}

export const actionTitlesQueryKey = (actionIds: string[]) =>
  ['sanity', 'action-titles', [...actionIds].sort().join(',')] as const

/** Maps actionId → title. Ids with no published action are simply absent. */
export async function fetchActionTitles(
  actionIds: string[],
): Promise<Record<string, string>> {
  if (actionIds.length === 0) return {}
  const rows = await client.fetch<{actionId: string; title: string}[]>(
    actionTitlesQuery,
    {actionIds},
  )
  return Object.fromEntries((rows ?? []).map((r) => [r.actionId, r.title]))
}
