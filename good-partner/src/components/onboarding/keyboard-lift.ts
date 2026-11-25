/**
 * How far the HUD's footer rises over the keyboard, so the footer rides above
 * it (§6.5, §7 "the note with the keyboard open"; acceptance 11).
 *
 * `contentBottom`: the window y of the footer's content with no lift.
 * `keyboardTop`: the window y of the keyboard's top, null while it is down.
 * The content then sits `gap` above the keyboard. 0 when the keyboard does
 * not reach that far — a keyboard that is down, or a window that already
 * resized for it. Whole points, so a sub-point change re-lays nothing out.
 *
 * No imports: `keyboard-lift.check.mjs` loads it under plain Node.
 */
export function keyboardLift(contentBottom: number, keyboardTop: number | null, gap: number): number {
  if (keyboardTop === null) return 0;
  return Math.max(0, Math.ceil(contentBottom + gap - keyboardTop));
}
