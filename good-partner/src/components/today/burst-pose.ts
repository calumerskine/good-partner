// The burst of Did it (07 §5.3; parts.js `burstR1`, ledge.css `burst`): 24 pieces fanned up and to the right of the
// stamp, then a drop and a fade. Pure and worklet-safe; checked by burst-pose.check.mjs.
import { bezierAt, type Bezier } from "../table/deal-pose.ts";

export type PieceHue = "mintFace" | "mintLedge" | "accent" | "white";
export type Piece = {
  x: number;
  y: number;
  r: number;
  s: number;
  hue: PieceHue;
};

const HUES: PieceHue[] = [
  "mintFace",
  "mintLedge",
  "accent",
  "mintLedge",
  "white",
  "accent",
];
/** How far left of the stamp a piece may land: the stamp sits at the card's left, by the phone's edge. */
const LEFT = -52;

/** The lab's seeded noise: the same pieces every time. */
const sc = (i: number, k: number) => {
  const x = Math.sin(i * k + k) * 43758.5453;
  return x - Math.floor(x);
};

/** `burstR1`'s maths: angles from −128° over 150°, 80 to 180 out; a piece that would leave on the left flies a
 *  shorter way on the same angle. */
export function burstPieces(n = 24): Piece[] {
  return Array.from({ length: n }, (_, i) => {
    const a =
      ((-128 + (i / (n - 1)) * 150 + (sc(i, 12.9898) - 0.5) * 14) * Math.PI) /
      180;
    let far = 80 + sc(i, 78.233) * 100;
    let x = Math.cos(a) * far;
    if (x < LEFT) {
      far = LEFT / Math.cos(a);
      x = LEFT;
    }
    return {
      x,
      y: Math.sin(a) * far,
      r: Math.round(sc(i, 37.719) * 540 - 270),
      s: 1 + sc(i, 4.1414) * 0.5,
      hue: HUES[i % HUES.length],
    };
  });
}

export type BurstTiming = {
  out: number;
  fall: number;
  fade: number;
  drop: number;
  curves: { out: Bezier; fall: Bezier };
};

/** The lab's numbers: out over 420 ms, fully in by 50, then a 60 pt drop and a fade by 840. */
export const BURST: BurstTiming = {
  out: 420,
  fall: 420,
  fade: 50,
  drop: 60,
  curves: { out: [0.1, 0.7, 0.3, 1], fall: [0.5, 0, 0.9, 0.6] },
};

/** A piece at `t` ms after the burst's cue. `BURST` is read in the body, not as a default: the worklet runtime
 *  only captures what the body names (worklet-defaults.check.mjs). */
export function burstPose(
  t: number,
  p: Piece,
  timing?: BurstTiming,
): { x: number; y: number; rotate: number; scale: number; opacity: number } {
  "worklet";
  const b = timing ?? BURST;
  if (t <= 0) return { x: 0, y: 0, rotate: 0, scale: 0.3, opacity: 0 };
  if (t < b.out) {
    const k = bezierAt(b.curves.out, t / b.out);
    return {
      x: p.x * k,
      y: p.y * k,
      rotate: p.r * k,
      scale: 0.3 + (p.s - 0.3) * k,
      opacity: Math.min(1, t / b.fade),
    };
  }
  const k = bezierAt(b.curves.fall, Math.min(1, (t - b.out) / b.fall));
  return {
    x: p.x,
    y: p.y + b.drop * k,
    rotate: p.r * (1 + 0.6 * k),
    scale: p.s * (1 - 0.1 * k),
    opacity: 1 - k,
  };
}
