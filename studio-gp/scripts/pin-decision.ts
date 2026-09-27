export type PinDecision =
  | {action: 'done'}
  | {action: 'create'}
  | {action: 'move'; from: string}
  | {action: 'refuse'; reason: string}

/**
 * What to do with a singleton type, given every `_id` of that type (drafts
 * included). Refuses rather than guesses: any draft, or any document beside the
 * one that should exist, is an editor's call — filling the pinned doc then
 * would orphan the real copy, and publishing a draft later would overwrite the
 * fill. Pure, so `pin-decision.check.mjs` can pin it down.
 */
export function pinDecision(type: string, ids: string[]): PinDecision {
  if (ids.some((id) => id.startsWith('drafts.')))
    return {action: 'refuse', reason: 'has an unpublished draft — publish or discard it in the Studio'}
  const strays = ids.filter((id) => id !== type)
  if (ids.includes(type))
    return strays.length === 0
      ? {action: 'done'}
      : {action: 'refuse', reason: `${strays.length} unpinned duplicate(s) beside the pinned doc — delete by hand`}
  if (ids.length === 0) return {action: 'create'}
  if (ids.length > 1) return {action: 'refuse', reason: `${ids.length} documents — delete the extras by hand`}
  return {action: 'move', from: ids[0]}
}
