/**
 * The daily deal as pure maths: `deal-in` (`dealClip` in
 * `docs/design/ledge/effects-table.js`), ported line for line so the card on a
 * device follows the reference's curve. Every value is a function of the
 * deal's clock `t` (ms from the wind-up), so `useClip` can drive it, a skip can
 * jump to its end and nothing in it is a timer. Worklet-safe — the card's
 * animated style calls `dealPose` every frame — and covered by
 * `deal-pose.check.mjs`. Values come in as arguments (from `Motion` in the
 * app, literals in the check), so this file imports nothing.
 */

export type SpringCfg = { damping: number; stiffness: number; mass: number };
export type Bezier = readonly [number, number, number, number];

export type DealShape = {
  wind: number;
  flight: number;
  arc: number;
  sway: number;
  tilt: number;
  lift: number;
  flipBy: number;
  squash: number;
  press: number;
  rock: number;
  settle: number;
};

/** Where the card starts, relative to its slot: the deck card's centre offset and its scale. */
export type DealFrom = { dx: number; dy: number; sx: number; sy: number };

/** The card's transform, applied about its centre: px, degrees, scale; `lift` 0..1 for its shadow. */
export type DealPose = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  lift: number;
};

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

const lerp = (a: number, b: number, u: number) => {
  "worklet";
  return a + (b - a) * u;
};

/**
 * A spring's progress from 0 toward 1 after `ms`, released from rest (the
 * reference's `SP(name).x`). Underdamped springs overshoot 1.
 */
export function springAt(c: SpringCfg, ms: number): number {
  "worklet";
  if (ms <= 0) return 0;
  const t = ms / 1000;
  const w0 = Math.sqrt(c.stiffness / c.mass);
  const z = c.damping / (2 * Math.sqrt(c.stiffness * c.mass));
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  }
  if (z === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  // Overdamped: two real roots.
  const s = w0 * Math.sqrt(z * z - 1);
  const r1 = -z * w0 + s;
  const r2 = -z * w0 - s;
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

/** A CSS cubic-bezier at `x` (the reference's `bez`): solve x for s by bisection, return y. */
export function bezierAt(b: Bezier, x: number): number {
  "worklet";
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const [x1, y1, x2, y2] = b;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  let lo = 0;
  let hi = 1;
  let s = x;
  for (let i = 0; i < 30; i++) {
    const v = ((ax * s + bx) * s + cx) * s;
    if (Math.abs(v - x) < 1e-5) break;
    if (v < x) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return ((ay * s + by) * s + cy) * s;
}

/** A damped kick (the reference's `jolt`): 0 before it starts, dying away after. */
export function jolt(t: number, amp: number, tau = 90, period = 38): number {
  "worklet";
  return t <= 0 ? 0 : amp * Math.exp(-t / tau) * Math.sin(t / period);
}

/** When the card touches the table, on the deal's clock: the end of its flight. */
export function dealContact(s: DealShape): number {
  "worklet";
  return s.wind + s.flight;
}

/**
 * The card at `t` ms into the deal. Wind-up at the deck (it rises, turns a
 * little more), a flight on an arc with a tilt and a sway that turns it face
 * up by `flipBy` of the way, then contact: a dip and a squash released on
 * `thud`, and a rock that dies away on `wobble`.
 */
export function dealPose(
  t: number,
  s: DealShape,
  springs: { thud: SpringCfg; wobble: SpringCfg },
  curves: { out: Bezier; inOut: Bezier; flight: Bezier },
  from: DealFrom,
): DealPose {
  "worklet";
  const tc = s.wind + s.flight;
  if (t < tc) {
    if (t <= s.wind) {
      const w = bezierAt(curves.out, clamp01(t / s.wind));
      return {
        x: from.dx + 7 * w,
        y: from.dy - 9 * w,
        rx: 0,
        ry: 180,
        rz: 9 + 5 * w,
        sx: from.sx * (1 + 0.04 * w),
        sy: from.sy * (1 + 0.04 * w),
        lift: 0.15 * w,
      };
    }
    const q = clamp01((t - s.wind) / s.flight);
    const u = bezierAt(curves.flight, q);
    const air = Math.sin(Math.PI * q);
    const up = Math.sin(Math.PI * Math.pow(q, 0.8));
    return {
      x: lerp(from.dx + 7, 0, u),
      y: lerp(from.dy - 9, 0, u) - s.arc * air,
      rx: s.tilt * air,
      ry: 180 * (1 - bezierAt(curves.inOut, clamp01(q / s.flipBy))),
      rz: lerp(14, 0, u) - s.sway * air,
      sx: lerp(from.sx * 1.04, 1, u) * (1 + s.lift * up),
      sy: lerp(from.sy * 1.04, 1, u) * (1 + s.lift * up),
      lift: up,
    };
  }
  const r = t - tc;
  const d = 1 - springAt(springs.thud, r);
  const w = 1 - springAt(springs.wobble, Math.max(0, r - 40));
  return {
    x: 0,
    y: s.press * d,
    rx: 0,
    ry: 0,
    rz: s.rock * w * Math.cos(r / 55),
    sx: 1 + s.squash * d,
    sy: 1 - s.squash * 1.5 * d,
    lift: 0,
  };
}

/**
 * A week-track tile's hop at `t`: a jolt of `nudge` px from `contact`, later
 * by `lag` ms for every `lagPer` px between the tile's centre and the card's,
 * so the tiles nearest the card move first. Nothing outside its `ms`.
 */
export function hopAt(
  t: number,
  contact: number,
  distancePx: number,
  hop: { nudge: number; lag: number; lagPer: number; tau: number; period: number; ms: number },
): number {
  "worklet";
  const local = t - contact - (distancePx / hop.lagPer) * hop.lag;
  if (local <= 0 || local > hop.ms) return 0;
  return jolt(local, -hop.nudge, hop.tau, hop.period);
}
