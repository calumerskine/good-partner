/**
 * The beat of Did it as pure maths (07 §5.3; ledge.css `stampBeat`, `dropIn`, `stampWave`, `dip`, `riseIn`). Every
 * value is a function of the beat's clock `t` from the press: `useClip` drives it, and its gate holds it at the top of
 * the lift while the write is out, so everything from the slam waits with it. Worklet-safe; the numbers come in as a
 * `BeatShape` (`TodayMotion`'s in the app, literals in `stamp-pose.check.mjs`).
 */
import { bezierAt, type Bezier } from "./deal-pose.ts";

export type BeatShape = {
  /** The lift's top, reached ease-out by `at` (stampBeat 19%). */
  lift: { at: number; scale: number; y: number };
  /** The slam, reached ease-in by `at`: the card turns mint here (24%). */
  slam: { at: number; scale: number; y: number };
  /** Hit-stop: the slam's pose holds until here (39%), then settles to rest by `rest` on `settle`'s overshoot. */
  holdTo: number;
  rest: number;
  /** The check's drop into the ring (`dropIn`). */
  check: { at: number; ms: number };
  /** The mint ring leaving the stamp (`stampWave`), full only. */
  ring: { at: number; ms: number; scale: number; opacity: number };
  /** The status and line rise into place, and the title under the rule fades in. */
  line: { full: number; short: number; ms: number; y: number };
  title: { full: number; short: number; ms: number };
  /** The page dips `px` and comes back over `ms` from `at` (`dip`: down by 15%, held to 45%). */
  dip: { at: number; ms: number; px: number };
  curves: { out: Bezier; in: Bezier; settle: Bezier; drop: Bezier };
};

export type BeatPose = {
  scale: number;
  y: number;
  /** 0 navy, 1 mint. */
  mint: number;
  /** The check's scale, 0 to 1 with its overshoot. */
  check: number;
  ringScale: number;
  ringOpacity: number;
  lineY: number;
  lineOpacity: number;
  titleOpacity: number;
  pageY: number;
};

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};
const mix = (a: number, b: number, k: number) => {
  "worklet";
  return a + (b - a) * k;
};

export const BEAT_REST: BeatPose = {
  scale: 1,
  y: 0,
  mint: 1,
  check: 1,
  ringScale: 1,
  ringOpacity: 0,
  lineY: 0,
  lineOpacity: 1,
  titleOpacity: 1,
  pageY: 0,
};

/** The pose at `t` ms after the press. Reduced is the pose at rest, mint, from the first frame. */
export function beatPose(
  t: number,
  form: "full" | "short" | "reduced",
  s: BeatShape,
): BeatPose {
  "worklet";
  if (form === "reduced") return BEAT_REST;
  const c = s.curves;

  // The card: lift, slam, hold, settle.
  let scale = 1;
  let y = 0;
  if (t <= 0) {
    scale = 1;
    y = 0;
  } else if (t < s.lift.at) {
    const k = bezierAt(c.out, t / s.lift.at);
    scale = mix(1, s.lift.scale, k);
    y = mix(0, s.lift.y, k);
  } else if (t < s.slam.at) {
    // At the top until the gate opens; the clock waits there, so this span is the fall.
    const k = bezierAt(c.in, (t - s.lift.at) / (s.slam.at - s.lift.at));
    scale = mix(s.lift.scale, s.slam.scale, k);
    y = mix(s.lift.y, s.slam.y, k);
  } else if (t < s.holdTo) {
    scale = s.slam.scale;
    y = s.slam.y;
  } else if (t < s.rest) {
    const k = bezierAt(c.settle, (t - s.holdTo) / (s.rest - s.holdTo));
    scale = mix(s.slam.scale, 1, k);
    y = mix(s.slam.y, 0, k);
  }
  const mint = t >= s.slam.at ? 1 : 0;

  const check =
    t < s.check.at ? 0 : bezierAt(c.drop, (t - s.check.at) / s.check.ms);

  let ringScale = 1;
  let ringOpacity = 0;
  if (form === "full" && t >= s.ring.at && t < s.ring.at + s.ring.ms) {
    const k = (t - s.ring.at) / s.ring.ms;
    ringScale = mix(1, s.ring.scale, k);
    ringOpacity = mix(s.ring.opacity, 0, k);
  }

  const lineAt = form === "full" ? s.line.full : s.line.short;
  const lk = bezierAt(c.out, clamp01((t - lineAt) / s.line.ms));
  const titleAt = form === "full" ? s.title.full : s.title.short;
  const tk = clamp01((t - titleAt) / s.title.ms);

  let pageY = 0;
  const d = (t - s.dip.at) / s.dip.ms;
  if (d > 0 && d < 1)
    pageY =
      d < 0.15
        ? s.dip.px * (d / 0.15)
        : d < 0.45
          ? s.dip.px
          : s.dip.px * (1 - (d - 0.45) / 0.55);

  return {
    scale,
    y,
    mint,
    check,
    ringScale,
    ringOpacity,
    lineY: mix(s.line.y, 0, lk),
    lineOpacity: lk,
    titleOpacity: tk,
    pageY,
  };
}
