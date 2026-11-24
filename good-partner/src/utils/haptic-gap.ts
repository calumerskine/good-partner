/** `gap-haptic-min` — `Motion.delay.hapticGap`. Kept literal here: this module
 *  is imported by a node check and so takes no `@/` value imports. */
const HAPTIC_GAP_MS = 80;

/**
 * Whether a haptic may fire now. Two separate haptics inside the gap blur into
 * one buzz, so the second is dropped; a ladder step inside a sequence is
 * forced through because the sequence is the point.
 */
export function allowHaptic(
  now: number,
  lastAt: number,
  force: boolean,
): boolean {
  return force || now - lastAt >= HAPTIC_GAP_MS;
}
