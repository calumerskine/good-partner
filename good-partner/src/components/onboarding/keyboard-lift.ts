/**
 * The keyboard and the onboarding HUD's footer (§6.5, §7 "the note with the
 * keyboard open"; acceptance 11). No imports: `keyboard-lift.check.mjs` loads
 * it under plain Node.
 */

/**
 * Who makes room for the keyboard, one or the other, never both. A step that
 * asks for it (the note: `StepHud.footer.liftWithKeyboard`) has the footer
 * lifted over the keyboard, so the body shrinks to end above it — and then
 * the body's scroll view must not also inset itself for the keyboard (iOS's
 * `automaticallyAdjustKeyboardInsets` sets its inset once, against the frame
 * before the lift, and keeps it: the room would be counted twice and a
 * scroll to the end would overshoot). Every other step keeps the shipped
 * behaviour: the footer stays put and the scroll view insets itself.
 */
export function keyboardPlan(footerRidesKeyboard: boolean): {
  liftFooter: boolean;
  scrollInsets: boolean;
} {
  return { liftFooter: footerRidesKeyboard, scrollInsets: !footerRidesKeyboard };
}

/**
 * How far the footer rises over the keyboard. `contentBottom`: the window y
 * of the footer's content with no lift. `keyboardTop`: the window y of the
 * keyboard's top, null while it is down. The content then sits `gap` above
 * the keyboard. 0 when the keyboard does not reach that far — a keyboard
 * that is down, or a window that already resized for it. Whole points, so a
 * sub-point change re-lays nothing out.
 */
export function keyboardLift(contentBottom: number, keyboardTop: number | null, gap: number): number {
  if (keyboardTop === null) return 0;
  return Math.max(0, Math.ceil(contentBottom + gap - keyboardTop));
}

/**
 * The lift for the footer's room as measured in the window. The room sits at the bottom of the HUD, which is anchored
 * to the screen's bottom, so its padding grows it upward and its bottom edge (`y + h`) is where the content ends with
 * no lift, whatever lift it has now. (The walk's D3: subtracting the current lift collapsed it to 0 on the keyboard's
 * second frame change, which a first keystroke makes, and Continue went back under the keyboard.)
 */
export function roomLift(room: { y: number; h: number }, keyboardTop: number | null, gap: number): number {
  return keyboardLift(room.y + room.h, keyboardTop, gap);
}
