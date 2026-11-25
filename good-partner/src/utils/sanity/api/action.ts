import { client } from '@/utils/sanity/client'
import { actionQuery, actionSummariesQuery } from '@/utils/sanity/queries/action'
import type { Action } from '@/utils/sanity/types/action'

export const actionQueryKey = (actionId: string) =>
  ['sanity', 'action', actionId] as const

export async function fetchAction(actionId: string): Promise<Action | null> {
  return client.fetch<Action | null>(actionQuery, { actionId })
}

export const actionSummariesQueryKey = (actionIds: string[]) =>
  ['sanity', 'action-summaries', [...actionIds].sort().join(',')] as const

/** What the log and the kept-day sheet show of a kept day's action. */
export type ActionSummary = {
  title: string
  /** The dimension's id, or null when the action has none. */
  dimension: string | null
  /** The action's estimate; absent when it has none. */
  minutes?: number
  /** Why it works; absent on older action docs. */
  rationale?: string
  /** `;`-separated citations; absent or empty on older action docs. */
  sources?: string
}

/** Maps actionId → summary. Ids with no published action are simply absent. */
export async function fetchActionSummaries(
  actionIds: string[],
): Promise<Record<string, ActionSummary>> {
  if (actionIds.length === 0) return {}
  const rows = await client.fetch<
    {
      actionId: string
      title: string
      primaryDimensionTag?: string | null
      estimatedMinutes?: number | null
      rationale?: string | null
      sources?: string | null
    }[]
  >(actionSummariesQuery, {actionIds})
  return Object.fromEntries(
    (rows ?? []).map((r) => [
      r.actionId,
      {
        title: r.title,
        dimension: r.primaryDimensionTag ?? null,
        minutes: r.estimatedMinutes ?? undefined,
        rationale: r.rationale ?? undefined,
        sources: r.sources ?? undefined,
      },
    ]),
  )
}
