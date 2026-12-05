// S3a's own motion numbers (09 §4.3, §4.4, §4.7) and the two timelines that read them. Plain numbers, no imports,
// so motion.check.mjs reads them in Node; each names the shared token (`constants/motion.ts`) it mirrors. The
// shared tokens are read from `Motion` in the components.
import type { OnboardingStep } from "@/utils/loop/types";

export const ONB = {
  /** The question swap: plain and quick, seen 13 times in a row, so below the design system's step-advance
   *  (250). `Motion.duration.fast`, `Motion.distance.slide`. */
  swap: { ms: 150, dx: 24 },
  /** Any other forward step: `content-rise`, `Motion.duration.base`, `Motion.distance.rise`. */
  rise: { ms: 250, dy: 12 },
  /** Any other step back: `step-back`'s arrival, `Motion.duration.base`, `Motion.distance.slide`. */
  back: { ms: 250, dx: 24 },
  /** Forward from Welcome: the rise starts this far in, while the ground turns to paper (`night-exit`). */
  afterNight: 150,
  /** Reduce Motion: a fade, `Motion.reduce.fade`. */
  reduceFade: 100,
  /** The Intro's line cross-fades when another token is picked (the lab's `.dimline.fx-swap`). */
  dimLine: 160,
  /** The analysis text rises in on Results (`Motion.duration.base`, `Motion.distance.rise`). */
  analysisRise: { ms: 250, dy: 12 },
  /** Welcome's art (§4.4): the box, the ring and its tokens, the logo at 75% of 216. The box stands `artTop` under the
   *  content's top and `artBelow` over the copy, which is a further `Spacing.lg` down (the lab's `.stage` padding and
   *  `.wart:has(.wring)` margins: Welcome's art sits at the top, not centred). The ring's outline is `navyMuted` at
   *  `lineAlpha` (`.wring polygon`). */
  welcome: { art: 300, ring: 330, token: 40, logo: 162, inset: 4, artTop: 14, artBelow: 14, lineAlpha: 0.3 },
  /** Results' graph, clamped to the screen width less two gutters. */
  graph: 330,
  /** Welcome's ring (§4.7): the outline draws over `draw`; token i lands from `tokenAt + tokenApart * i` over
   *  `tokenMs`, through `peak` at 60% and `dip` at 80% to 1; all at rest by `end`. */
  ring: { draw: 800, tokenAt: 240, tokenApart: 80, tokenMs: 420, peak: 1.12, dip: 0.97, end: 1060 },
} as const;

export type Entrance = { ms: number; delay: number; dx: number; dy: number } | null;

/** How the step on screen arrives (§4.3's table). `from` is the step that was on screen before, null on the first
 *  frame. A move between two question cards is the cross-slide and nothing else. */
export function entranceFor(i: {
  from: OnboardingStep["kind"] | "signIn" | null;
  to: OnboardingStep["kind"] | "signIn";
  dir: "forward" | "back" | "jump";
  reduced: boolean;
}): Entrance {
  if (i.dir === "jump" || i.from === null) return null;
  if (i.reduced) return { ms: ONB.reduceFade, delay: 0, dx: 0, dy: 0 };
  const forward = i.dir === "forward";
  if (i.from === "question" && i.to === "question") {
    return { ms: ONB.swap.ms, delay: 0, dx: forward ? ONB.swap.dx : -ONB.swap.dx, dy: 0 };
  }
  if (!forward) return { ms: ONB.back.ms, delay: 0, dx: -ONB.back.dx, dy: 0 };
  return { ms: ONB.rise.ms, delay: i.from === "welcome" ? ONB.afterNight : 0, dx: 0, dy: ONB.rise.dy };
}

/** `Motion.easing.out`: cubic-bezier(0.33, 1, 0.68, 1) is the cubic ease-out. */
function easeOut(u: number): number {
  "worklet";
  const c = Math.min(1, Math.max(0, u));
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

/** A token's scale `u` of the way through its landing: 0 to the peak, down to the dip, up to 1. */
function landing(u: number): number {
  "worklet";
  const R = ONB.ring;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u <= 0.6) return R.peak * easeOut(u / 0.6);
  if (u <= 0.8) return R.peak + (R.dip - R.peak) * ((u - 0.6) / 0.2);
  return R.dip + (1 - R.dip) * ((u - 0.8) / 0.2);
}

/** Welcome's ring at `t` ms: the outline drawn (0 to 1) and each token's scale, in config order. Reduce Motion is
 *  at rest from frame 0. */
export function ringPose(t: number, reduced: boolean): { outline: number; tokens: number[] } {
  "worklet";
  const R = ONB.ring;
  if (reduced || t >= R.end) return { outline: 1, tokens: [1, 1, 1, 1, 1, 1] };
  const tokens: number[] = [];
  for (let i = 0; i < 6; i++) tokens.push(landing((t - (R.tokenAt + R.tokenApart * i)) / R.tokenMs));
  return { outline: easeOut(t / R.draw), tokens };
}
