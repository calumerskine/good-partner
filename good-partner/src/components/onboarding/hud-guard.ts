// Pure, with no `@/` imports: `wizard-trail.check.mjs` loads it in plain Node.

/**
 * Whether a HUD press counts. The HUD outlives the step under it, so the
 * second tap of a double tap would otherwise land on the next step's footer
 * and skip it (onboarding flow §2.1: "a double Continue cannot skip a step").
 * `armedAt` is when the current step's HUD first appeared, or null before any.
 */
export function acceptsPress(now: number, armedAt: number | null, window: number): boolean {
  return armedAt === null || now - armedAt >= window;
}
