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
  /**
   * Catalogue §1.4's scales and alphas. `markerFrom`: `select-mark`'s marker
   * start (peaks about 1.15 on `spring.pop`). `popFrom`: the star, the
   * mini-track discs, a kept-tile pop. `squash`: `streak-roll`'s piece.
   * `ringPulse`: `today-ring-pulse`'s ring at its widest.
   */
  scale: { markerFrom: 0.3, popFrom: 0.4, squash: 0.9, ringPulse: 1.22 },
  /** `alpha-skeleton-low` (the pulse's floor); `ringPulse`: the emanating ring's start. */
  alpha: { skeletonLow: 0.45, ringPulse: 0.5 },
  /**
   * `results-reveal` / `score-bars-grow` / `start-here-highlight`, ms after the
   * scores mount: row *i*'s bar starts at `barsAt` + min(`stagger.base` × i,
   * `staggerCap`); a low row's wash at `washAt` + the same; its star
   * `starAfter` after its wash.
   */
  reveal: { barsAt: 400, washAt: 1000, starAfter: 100, staggerCap: 320 },
  /** `today-ring-pulse`: after the tile appears. */
  ringPulse: { at: 420 },
  /** `streak-roll`: the number's travel, and the new one's start after the old. */
  roll: { distance: 20, lag: 60 },
  /**
   * `sheet-drag`: upward drag is rubber-banded at `rubber`; a release past
   * `dismissAt` of the sheet's height, or faster than `dismissVelocity` pt/s,
   * dismisses.
   */
  sheet: { rubber: 0.15, dismissAt: 0.3, dismissVelocity: 800 },
  /** Reduce Motion's Fade form: opacity only. */
  reduce: { fade: 100 },
} as const;
