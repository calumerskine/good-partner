/**
 * The welcome field as pure maths (`welcome-ambient`; `wfield` and `.wf-life`
 * in `docs/design/ledge/screens-v2.js` and `ledge.css`). The layout is the
 * reference's, draw for draw — the same generator and the same order of
 * draws, so seed 9 lays out the field the review chose — except that the quiet
 * zone is the copy block as measured on the device, not a band of an 800px
 * frame. Worklet-safe (`lifeAt` runs every frame) and covered by
 * `welcome-field-layout.check.mjs`. Values come in as arguments.
 */
import { bezierAt, type Bezier } from "./deal-pose.ts";

export type FieldShape = "circle" | "square" | "ring";

export type FieldPiece = {
  x: number;
  y: number;
  size: number;
  shape: FieldShape;
  /** Its turn at rest, in degrees. */
  rot: number;
  /** How far it drifts over a life, px. */
  dx: number;
  dy: number;
  /** One life, fade in to fade out, ms. */
  life: number;
  /** Where in its life it starts, 0..1: the field is already alive. */
  phase: number;
};

/** The reference's generator (`wrng`): Park–Miller, 0..1. */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** No more tries than this to find a place clear of the copy. */
const TRIES = 60;
/** The most a shape drifts up or down over its life (`dy` is ±16). */
const DRIFT = 16;

export function fieldLayout(o: {
  w: number;
  h: number;
  /** The copy block: nothing is placed behind it. */
  quiet: { y: number; height: number } | null;
  n: number;
  seed: number;
  min: number;
  max: number;
  /** A life at the chosen tempo, ms; each shape's is ± `spread` of it. */
  tempo: number;
  spread: number;
  /** Clear space kept above and below the copy, past the drift. */
  pad: number;
}): FieldPiece[] {
  const r = rng(o.seed);
  const out: FieldPiece[] = [];
  for (let i = 0; i < o.n; i++) {
    const size = Math.round(o.min + r() * (o.max - o.min));
    const x = ((r() * 108 - 6) / 100) * o.w;
    let y = 0;
    for (let k = 0; k < TRIES; k++) {
      y = ((r() * 104 - 4) / 100) * o.h;
      if (!o.quiet) break;
      const clearAbove = y + size + DRIFT + o.pad <= o.quiet.y;
      const clearBelow = y - DRIFT - o.pad >= o.quiet.y + o.quiet.height;
      if (clearAbove || clearBelow) break;
      // Out of tries: put it above the copy rather than behind it.
      if (k === TRIES - 1) y = Math.max(-size, o.quiet.y - size - DRIFT - o.pad);
    }
    const life = o.tempo * (1 - o.spread + r() * o.spread * 2);
    const rot = Math.round(r() * 60 - 30);
    r(); // the reference's `--dur` (the old drift; unused by a life)
    r(); // and its `--delay`
    const dx = Math.round(r() * 28 - 14);
    const dy = Math.round(r() * 32 - 16);
    const phase = r();
    const shape = (["circle", "square", "ring"] as const)[Math.floor(r() * 3)];
    out.push({ x, y, size, shape, rot, dx, dy, life, phase });
  }
  return out;
}

/**
 * A shape at `q` (0..1) of its life (`@keyframes wfLife`): it fades and grows
 * in to `inAt`, holds until `outAt` while it drifts, and fades out by the end,
 * having travelled its whole drift and turned (`turn` 0..1 of its 14°). Each
 * leg is eased on `ease`.
 */
export function lifeAt(
  q: number,
  inAt: number,
  outAt: number,
  ease: Bezier,
): { opacity: number; travel: number; scale: number; turn: number } {
  "worklet";
  if (q <= inAt) {
    const u = bezierAt(ease, inAt > 0 ? q / inAt : 1);
    return { opacity: u, travel: 0.3 * u, scale: 0.7 + 0.3 * u, turn: 0 };
  }
  const v = bezierAt(ease, (q - inAt) / (1 - inAt));
  const opacity = q <= outAt ? 1 : 1 - bezierAt(ease, (q - outAt) / (1 - outAt));
  return { opacity, travel: 0.3 + 0.7 * v, scale: 1 - 0.08 * v, turn: v };
}
