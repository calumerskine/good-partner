import { Motion } from "@/constants/motion";

/**
 * The paywall's own numbers (13 §4.4, risks 11 and 12). The scrim's colour is the `scrim` token, the same as a
 * `Sheet`'s; everything else that moves is a `Motion` token.
 */
export const PAYWALL = {
  /** The return baseline's spider (`baselineR1`). */
  baselineSize: 84,
  /** The legal row's links are 32 pt tall; this brings each reach to 44. */
  legalSlop: { top: 6, bottom: 6, left: 8, right: 8 },
  /** The soft layer's panel starts this far under the safe area, so a strip of dimmed Today shows above it. */
  overTopGap: 8,
  /** The soft layer: in, the panel rises on `spring.glide` and the scrim fades in over `duration.base`; out, both
   *  leave over `duration.sheetOut`, ease-in. Reduce Motion: a fade at `reduce.fade`, no slide. */
  over: { scrimInMs: Motion.duration.base, outMs: Motion.duration.sheetOut, reduceMs: Motion.reduce.fade },
  /** How long after mount the headline takes the screen reader's focus: past the host's rise and iOS's own
   *  screen-change focus, which would otherwise take it back. Tuned on a device. */
  focusAfterMs: Motion.duration.base,
} as const;
