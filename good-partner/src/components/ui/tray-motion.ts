// The tray's decisions, as pure functions of its state: which socket wears the ring, how a new
// ring fades in, which spring a landing pops on, and when the tray is hidden from assistive
// tech. Covered by tray-motion.check.mjs, which loads this module in plain Node: it imports
// nothing, and every number comes in from `Motion` at the call.

/** The tray's contents, as `TrayState` plus the socket a token is landing in. */
export type TrayShape = { filled: number; now: number | null; landing: number | null }

/**
 * Socket `i` wears the dashed ring when it is the current round's, and also while a token is
 * landing in it and has not yet shown: the ring leaves on the landing frame (§6.3).
 */
export function ringOn(i: number, tray: TrayShape, landed: boolean): boolean {
  return tray.now === i || (tray.landing === i && !landed)
}

/** A move backwards: a token left the tray, or the ring stepped back a socket (§6.4). */
export function isBack(prev: TrayShape, next: TrayShape): boolean {
  if (next.filled < prev.filled) return true
  return prev.now !== null && next.now !== null && next.now < prev.now
}

export type RingTimes = {
  /** `Motion.table.round.ring`: a round opening fades its ring in from `at` over `ms`. */
  ring: { at: number; ms: number }
  /** `Motion.duration.fast`: round 1's ring, the first one, with nothing to wait for. */
  fast: number
  /** `Motion.reduce.fade`. */
  reduce: number
}

/**
 * How a ring arriving on socket `i` fades in. Round 1's is the first, at once over `fast` (§5);
 * every later round's waits for its hand to be drawn (`ring.at`, §6.1). Back, the ring moves at
 * once, inside the 250 ms cap on a back move (§6.4). Reduce Motion: a plain fade, no wait.
 */
export function ringIn(
  i: number,
  back: boolean,
  reduced: boolean,
  t: RingTimes,
): { delay: number; ms: number } {
  if (reduced) return { delay: 0, ms: t.reduce }
  if (i === 0) return { delay: 0, ms: t.fast }
  if (back) return { delay: 0, ms: t.ring.ms }
  return { delay: t.ring.at, ms: t.ring.ms }
}

/** The first and the last landing teach and finish the set: the full pop. The rest are low. */
export function popKind(i: number, sockets: number): 'full' | 'low' {
  return i === 0 || i === sockets - 1 ? 'full' : 'low'
}

/** Before round 1 the tray is six empty sockets with nothing to say: hidden from assistive tech. */
export function trayA11yHidden(tray: { filled: number; now: number | null }): boolean {
  return tray.filled === 0 && tray.now === null
}
