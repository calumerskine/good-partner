/**
 * The program moment as pure maths (14 §5.1, the lab's beat table in section `end` and `.fx-moment`): the four
 * stage ticks drop in and their names rise, the graph arrives whole with the outline of where the program
 * started, the bonus line rises with the old score alone, the bonus lands (the peak), confetti falls once from the
 * landing, and the title and the days rise. Every value is a function of the clip's clock `t` (ms from mount), so a
 * skip lands on the end and nothing in it is a timer. At `end` the pose is the Reduce Motion form: everything at
 * rest, no confetti.
 *
 * Worklet-safe (the moment's animated styles call it every frame) and covered by `program-pose.check.mjs`. Values,
 * curves and springs come in as arguments (`MOMENT` in `components/ending/motion.ts`, literals in the check), so
 * this file imports only `deal-pose.ts`. Numbers are `+ 0`-normalised: no `-0`.
 */
import { bezierAt, springAt, type Bezier, type SpringCfg } from "./deal-pose.ts";

export type MomentShape = {
  /** Tick dot i starts at `at + apart·i`, lands `land` later (its haptic), pops from `from` on `spring.pop`, fades in over `fade`. */
  ticks: { at: number; apart: number; land: number; from: number; fade: number };
  /** Stage name i rises `rise` px over `ms` from `at + apart·i`. */
  names: { at: number; apart: number; ms: number; rise: number };
  /** The graph, whole: from `from` scale on `spring.bounce`, opacity over `fade`. */
  graph: { at: number; from: number; fade: number };
  /** The dimension and its old score, alone. */
  bonusLine: { at: number; ms: number; rise: number };
  /** The peak: the point steps out and lands mint, the new number drops in. */
  bonus: { at: number };
  title: { at: number; ms: number; rise: number };
  /** `count` pieces fall once from `bonus.at`, piece i `spread`·d(i) later, for `ms` each, from `from` px to `fall` of the height, turning `spin`°; seen between `fadeIn` and `fadeOut` of its fall. */
  confetti: { count: 54 | 27; spread: number; ms: number; from: number; fall: number; spin: number; fadeIn: number; fadeOut: number };
  /** Everything but the confetti at rest. */
  settled: number;
  /** The last piece gone. */
  end: number;
  /** Catalogue rule 15: touches inside this are ignored. */
  guard: number;
};

/** The full set the lab lays out; a smaller `count` takes an even spread of it. */
export const CONFETTI_LAYOUT = 54;

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

const lerp = (a: number, b: number, u: number) => {
  "worklet";
  if (u === 1) return b + 0;
  return a + (b - a) * u + 0;
};

/** Progress through `[at, at + ms]`. */
const q01 = (t: number, at: number, ms: number) => {
  "worklet";
  if (t <= at) return 0;
  return ms <= 0 || t >= at + ms ? 1 : (t - at) / ms;
};

/** The lab's `sc`: scattered, and the same every time. */
const sc = (i: number, k: number) => {
  "worklet";
  const x = Math.sin(i * k + k) * 43758.5453;
  return x - Math.floor(x);
};

/** Where tick i starts. */
const tickStart = (i: number, s: MomentShape) => {
  "worklet";
  return s.ticks.at + s.ticks.apart * i;
};

/** The clip's cues: a tick as each dot lands, the graph, the bonus (the one peak), and the settle. In time order. */
export function momentCues(s: MomentShape): { at: number; id: string }[] {
  const ticks = [0, 1, 2, 3].map((i) => ({ at: tickStart(i, s) + s.ticks.land, id: `tick${i}` }));
  return [
    ...ticks,
    { at: s.graph.at, id: "graph" },
    { at: s.bonus.at, id: "bonus" },
    { at: s.settled, id: "settled" },
  ].sort((a, b) => a.at - b.at);
}

/** Tick dot i: unseen before its start, then it drops in from `ticks.from` on `pop` and lands. At rest from `settled`. */
export function tickAt(t: number, i: number, s: MomentShape, pop: SpringCfg): { opacity: number; scale: number } {
  "worklet";
  if (t >= s.settled) return { opacity: 1, scale: 1 };
  const at = tickStart(i, s);
  if (t <= at) return { opacity: 0, scale: s.ticks.from };
  return { opacity: q01(t, at, s.ticks.fade) + 0, scale: lerp(s.ticks.from, 1, springAt(pop, t - at)) };
}

/** `content-rise` from `at`: `rise` px low and unseen before, at rest from `at + ms`. Text only rises. */
export function riseAt(t: number, at: number, ms: number, rise: number, out: Bezier): { opacity: number; y: number } {
  "worklet";
  const u = bezierAt(out, q01(t, at, ms));
  return { opacity: u + 0, y: rise * (1 - u) + 0 };
}

/** The graph, whole and its ghost with it: unseen before `graph.at`, then from `graph.from` scale on `bounce`. */
export function graphAt(t: number, s: MomentShape, bounce: SpringCfg): { opacity: number; scale: number } {
  "worklet";
  if (t >= s.settled) return { opacity: 1, scale: 1 };
  if (t <= s.graph.at) return { opacity: 0, scale: s.graph.from };
  return {
    opacity: q01(t, s.graph.at, s.graph.fade) + 0,
    scale: lerp(s.graph.from, 1, springAt(bounce, t - s.graph.at)),
  };
}

/** Whether the bonus has landed. */
export function bonusLanded(t: number, s: MomentShape): boolean {
  "worklet";
  return t >= s.bonus.at;
}

/**
 * Confetti piece `i` of `count`, started by the landing: where it falls from (`x` a fraction of the width, `y` px
 * from the top of a fall `height` px tall), its turn, its opacity, and which of the six faces it wears. A `count`
 * of 27 takes an even spread of the 54 pieces' layout, so the screen is still covered.
 */
export function confettiAt(
  t: number,
  i: number,
  height: number,
  s: MomentShape,
  fall: Bezier,
): { x: number; y: number; rotate: number; opacity: number; hue: number } {
  "worklet";
  const c = s.confetti;
  const j = Math.floor((i * CONFETTI_LAYOUT) / c.count);
  const x = sc(j, 12.9898);
  const top = (sc(j, 78.233) * 0.34 - 0.08) * height;
  const at = s.bonus.at + Math.round(sc(j, 37.719) * c.spread);
  const p = t < at ? 0 : bezierAt(fall, clamp01((t - at) / c.ms));
  const opacity = t < at ? 0 : p < c.fadeIn ? p / c.fadeIn : p <= c.fadeOut ? 1 : (1 - p) / (1 - c.fadeOut);
  return {
    x: x + 0,
    y: top + lerp(c.from, c.fall * height, p),
    rotate: ((j * 47) % 180) + c.spin * p + 0,
    opacity: Math.max(0, opacity) + 0,
    hue: j % 6,
  };
}
