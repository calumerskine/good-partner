import { Easing } from "react-native-reanimated";

/**
 * The motion vocabulary. Source: `docs/design/ledge/feel/effects-catalog.md`
 * §1.5. Every duration, delay, curve, spring, stagger and distance in the app
 * comes from here — components never carry literals.
 *
 * Overshoot comes from springs only; no `Easing.back`.
 */
export const Motion = {
  duration: {
    instant: 0, press: 90, fast: 150, base: 250, slow: 400, xslow: 600,
    spin: 800, flipOut: 120, flipIn: 160, sheetOut: 220, fall: 2400, skeleton: 1400, ambientLife: 8000, glow: [14000, 17000, 20000],
  },
  // `stepGuard`: catalogue rule 15's arrival guard, applied to the wizard — the
  // finger that moved the step on is still on the footer, so the next step's
  // HUD ignores presses for its own arrival (`dur-base`). Input only.
  // `deal`: where Today's `deal-in` starts (flows/today.md §3.1, two `stagger.base`
  // steps in) — the moment `lastDealtDay` is written.
  // `triumph`: the gap between the finale's two heavies (catalogue `triumph`).
  delay: { advance: 350, spinner: 150, holdPressMin: 60, hapticGap: 80, stepGuard: 250, deal: 160, triumph: 140 },
  easing: {
    out: Easing.bezier(0.33, 1, 0.68, 1),
    in: Easing.bezier(0.32, 0, 0.67, 0),
    inOut: Easing.bezier(0.37, 0, 0.63, 1),
    fall: Easing.bezier(0.2, 0.6, 0.4, 1),
    linear: Easing.linear,
  },
  spring: {
    settle: { damping: 20, stiffness: 180, mass: 1 },
    bounce: { damping: 16, stiffness: 200, mass: 1 },
    pop:    { damping: 16, stiffness: 340, mass: 1 },
    card:   { damping: 18, stiffness: 170, mass: 1 },
    glide:  { damping: 26, stiffness: 240, mass: 1, overshootClamping: true },
    thud:   { damping: 13, stiffness: 520, mass: 1 },
    wobble: { damping: 9,  stiffness: 230, mass: 1 },
    stand:  { damping: 15, stiffness: 190, mass: 1 },
    hinge:  { damping: 17, stiffness: 150, mass: 1 },
  },
  stagger: { item: 30, row: 60, base: 80, tile: 90, stand: 40 },
  distance: { rise: 12, nudge: 8, slide: 24, deal: 48 },
  camera: {
    lean: 1.045,
    pan: { ms: 560, pull: 0.06 },
    handoff: { ms: 600, pull: 0.06 },
    tabPan: { ms: 460, pull: 0.04 },
    drop: { ms: 560, pull: 0.08 },
    hitStop: 70,
  },
  /**
   * `spider-draw` (catalogue): axes, labels and the line overlap into about one
   * second. `*At` is where a phase starts after T0; the fill fades in as the
   * line lands.
   */
  spider: { axes: 250, labels: 300, line: 600, fill: 250, labelsAt: 150, lineAt: 200, fillAt: 600 },
  /** Reduce Motion's Fade form: opacity only. */
  reduce: { fade: 100 },
} as const;
