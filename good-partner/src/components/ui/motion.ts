/**
 * F5's own motion numbers (05 §5.3). Everything else a part moves by comes
 * from the frozen `Motion` (`constants/motion.ts`): `Motion.spider` for the
 * draw, `Motion.spring.pop` and `Motion.scale.popFrom` for every landing,
 * `Motion.duration` and `Motion.easing` for the rest. Plain numbers, no
 * imports, so `spider-geometry.check.mjs` reads them in Node.
 */
export const PartsMotion = {
  spider: {
    /** The moved point travels over `ms` (its printed score counts with it), the vertex turns mint and pops at
     *  `popAt`, and its ring leaves at `ringAt`, growing to `ringScale` and fading over `ringMs`. The lab's
     *  `.fx-step` offsets (0, 220, 260 after the cue). */
    step: { ms: 500, popAt: 220, ringAt: 260, ringMs: 600, ringScale: 3.4 },
    /** The Start here ring and flag rise `rise` and fade in over `ms`, at `at` into the draw (`.sp-mark`). */
    mark: { at: 820, ms: 320, rise: 12 },
    /** The draw's shape lands on a spring tuned to the lab's `spDraw` (`cubic-bezier(.3, 1.3, .5, 1)`):
     *  damping ratio 0.65, about 7% over at ~320 ms, settled by ~500. Overshoot comes from springs only. The
     *  four phases' start times stay `Motion.spider`'s. */
    land: { damping: 17, stiffness: 170, mass: 1 },
  },
  /** The just-done tile's check drops in this long after the tile pops (the lab's `dropIn` delay). */
  tile: { tickAt: 140 },
  /** A notice rises `rise` and fades in over `ms` (the lab's `riseIn` 250). */
  notice: { ms: 250, rise: 12 },
  /** Holding a number stepper's button: a second step after `after`, then one every `every` (the lab's hold). */
  stepper: { hold: { after: 350, every: 70 } },
} as const;
