/** How close to a whole side the flip counts as settled. Below a pixel's worth of turn at any card width. */
const SETTLED = 0.001;

/**
 * The card flip's turn, in degrees, from its side value (0 front, 1 back; a spring may overshoot either). While it
 * turns, the container turns by `side × 180` and the back face is pre-turned by 180 so it reads the right way round.
 * Once the flip settles both are 0: at 1 the two half turns cancel, so the face being read is drawn flat rather than
 * in a 3D-transformed layer, which would soften its text. `turning` is false for the Reduce Motion cross-fade.
 */
export function flipTurn(side: number, turning: boolean): { card: number; back: number } {
  "worklet";
  if (!turning || Math.abs(side - Math.round(side)) < SETTLED) return { card: 0, back: 0 };
  return { card: side * 180, back: 180 };
}
