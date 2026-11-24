/**
 * `celebrate-week` as pure maths (`DEFS["celebrate-week"]` in
 * `docs/design/ledge/effects-table.js`). The clip starts with the camera's
 * drop to the board (the stage's `go("board", { kind: "drop" })`, 0–560 ms);
 * then the closed mint page rises out of the week's row, its two halves hinge
 * open, the program's lead tile pops forward on a growing slab with a ring
 * (`success`), seven paper figures stand up behind it back to front, one light
 * sweep crosses the layers, the week's five tiles are filed into its row
 * (`tick(0..4)`) and the badge drops. Every value is a function of the clip's
 * clock `t`, so a skip lands on the end state — Task 18's `WeekEnd` — and
 * nothing is a timer. Worklet-safe; covered by `week-pose.check.mjs`. Values
 * come in as arguments (`Motion.week` in the app, literals in the check).
 *
 * Text never rotates: only the paper pieces turn, stand or hinge.
 */
import { bezierAt, springAt, type Bezier, type SpringCfg } from "./deal-pose.ts";

export type WeekShape = {
  /** The closed page starts rising out of the week's row. */
  rise: number;
  /** Its halves start to hinge open. */
  open: number;
  /** The lead tile pops (`success`). */
  pop: number;
  /** The light sweep's first layer. */
  sweep: number;
  /** The first of the week's five tiles is filed (`tick(0)`). */
  file: number;
  /** The week badge drops. */
  badge: number;
  /** At rest. */
  end: number;
  /** The closed page's scale on the row. */
  from: number;
  /** It swells by `bob` at `bobAt` ms into the rise, over `bobMs`. */
  bob: number;
  bobAt: number;
  bobMs: number;
  /** The open doors fade `doorsOut.at` ms after they start to open. */
  doorsOut: { at: number; ms: number };
  /** How far each half swings out, in degrees. */
  door: number;
  /** The tile's scale before its pop; it shows `tileAt` ms after the doors open. */
  tileFrom: number;
  tileAt: number;
  /** The slab under the tile grows to `slab.y` px and back over `slab.ms`. */
  slab: { ms: number; y: number };
  ring: { ms: number; from: number; to: number; alpha: number };
  /** Figure `i` stands at `open + at + apart * i`, from `from`° flat, visible over `fade`. */
  figures: { at: number; apart: number; from: number; fade: number };
  /**
   * Layer `i` of `n` sweeps from `sweep + apart * i` for `ms - less * i`
   * (the tile, the last layer, for `last`): back layers slower. `from`/`to`
   * are the stripe's travel in stripe widths.
   */
  sweeps: { apart: number; ms: number; less: number; last: number; from: number; to: number };
  /** Tile `i` is filed at `file + apart * i`, from `rise` px above and `from` scale. */
  files: { apart: number; rise: number; from: number };
  /** `content-rise` of the heading and the line, after the pop. */
  text: { title: number; line: number; ms: number; rise: number };
};

export type Curves = { out: Bezier; in: Bezier; inOut: Bezier };

/** Each figure's parallax drift as it stands, px (`FIGS_WEEK[i][7]`). */
export const FIGURE_DRIFT = [0, 10, 16, 14, 6, 8, 12] as const;

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

const lerp = (a: number, b: number, u: number) => {
  "worklet";
  return a + (b - a) * u;
};

/** The reference's `spx`: a spring from rest that has not started yet is 0. */
const spx = (c: SpringCfg, t: number) => {
  "worklet";
  return t <= 0 ? 0 : springAt(c, t);
};

/** The reference's `q01`: progress through `[at, at + ms]`. */
const q01 = (t: number, at: number, ms: number) => {
  "worklet";
  return clamp01((t - at) / ms);
};

/** The reference's `sinB`: one half-sine bump over 0..1, 0 outside it. */
const sinB = (x: number) => {
  "worklet";
  return Math.max(0, Math.sin(Math.PI * clamp01(x)));
};

/**
 * The closed page (the doors): it rises out of the week's row — `from` is the
 * row's tile centre less the page's — swelling a little on the way, and fades
 * once its halves have swung open.
 */
export function doorsAt(
  t: number,
  s: WeekShape,
  bounce: SpringCfg,
  from: { dx: number; dy: number },
): { opacity: number; x: number; y: number; scale: number } {
  "worklet";
  const p = spx(bounce, t - s.rise);
  const swell = sinB((t - s.rise - s.bobAt) / s.bobMs);
  return {
    opacity: t < s.rise ? 0 : 1 - q01(t, s.open + s.doorsOut.at, s.doorsOut.ms),
    x: from.dx * (1 - p),
    y: from.dy * (1 - p),
    scale: (s.from + (1 - s.from) * p) * (1 + s.bob * swell),
  };
}

/** How far each half has swung out, in degrees (`spring-hinge`); the caller signs it. */
export function doorAngleAt(t: number, s: WeekShape, hinge: SpringCfg): number {
  "worklet";
  return s.door * spx(hinge, t - s.open);
}

/** The program's lead tile, revealed as the doors open and popped forward. */
export function tileAt(t: number, s: WeekShape, bounce: SpringCfg): { opacity: number; scale: number } {
  "worklet";
  return {
    opacity: t < s.open + s.tileAt ? 0 : 1,
    scale: s.tileFrom + (1 - s.tileFrom) * spx(bounce, t - s.pop),
  };
}

/** The flat fallback (the first pass's `tile-drop`): the tile scales up from nothing at the pop. */
export function tileDropAt(t: number, s: WeekShape, bounce: SpringCfg): { opacity: number; scale: number } {
  "worklet";
  return { opacity: q01(t, s.pop, 60), scale: spx(bounce, t - s.pop) };
}

/** The slab the tile pops forward on: it grows under it and goes again. */
export function slabAt(t: number, s: WeekShape): { opacity: number; y: number } {
  "worklet";
  const l = sinB((t - s.pop) / s.slab.ms);
  return { opacity: l > 0.02 ? 1 : 0, y: s.slab.y * l };
}

/** The ring in the tile's figure colour, once, from the pop. */
export function ringAt(t: number, s: WeekShape, curves: Curves): { opacity: number; scale: number } {
  "worklet";
  if (t < s.pop || t >= s.pop + s.ring.ms) return { opacity: 0, scale: s.ring.from };
  const e = bezierAt(curves.out, q01(t, s.pop, s.ring.ms));
  return { opacity: s.ring.alpha * (1 - e), scale: lerp(s.ring.from, s.ring.to, e) };
}

/**
 * Paper figure `i` standing up (`spring-stand`) about its bottom edge, from
 * flat on the table, with its parallax drift settling as it rises.
 */
export function figureAt(
  t: number,
  i: number,
  s: WeekShape,
  stand: SpringCfg,
): { opacity: number; rotateX: number; dx: number } {
  "worklet";
  const at = s.open + s.figures.at + s.figures.apart * i;
  const v = spx(stand, t - at);
  return {
    opacity: q01(t, at, s.figures.fade),
    rotateX: s.figures.from * (1 - v),
    dx: (FIGURE_DRIFT[i] ?? 0) * (1 - v),
  };
}

/** Layer `i` of `n`'s light stripe, in stripe widths along the layer (`sweep`). */
export function sweepAt(t: number, i: number, n: number, s: WeekShape, curves: Curves): number {
  "worklet";
  const at = s.sweep + s.sweeps.apart * i;
  const ms = i === n - 1 ? s.sweeps.last : s.sweeps.ms - s.sweeps.less * i;
  return lerp(s.sweeps.from, s.sweeps.to, bezierAt(curves.inOut, q01(t, at, ms)));
}

/** The week's tile `i`, filed into its row (`kept-flip`, `spring-pop`). */
export function fileAt(
  t: number,
  i: number,
  s: WeekShape,
  pop: SpringCfg,
): { filed: boolean; y: number; scale: number } {
  "worklet";
  const at = s.file + s.files.apart * i;
  const v = spx(pop, t - at);
  return { filed: t >= at, y: -s.files.rise * (1 - v), scale: lerp(s.files.from, 1, v) };
}

/** The week badge's drop (`spring-bounce`), as a scale. */
export function badgeAt(t: number, s: WeekShape, bounce: SpringCfg): number {
  "worklet";
  return spx(bounce, t - s.badge);
}

/** `content-rise` for a line of text starting at `at`: it never turns, only rises. */
export function riseAt(t: number, at: number, s: WeekShape, curves: Curves): { opacity: number; y: number } {
  "worklet";
  const e = bezierAt(curves.out, q01(t, at, s.text.ms));
  return { opacity: e, y: s.text.rise * (1 - e) };
}

/** The clip's cues: `success` on the pop, a tick for each tile filed. */
export function weekCues(s: WeekShape): { at: number; id: string }[] {
  return [
    { at: s.pop, id: "success" },
    ...Array.from({ length: 5 }, (_, i) => ({ at: s.file + s.files.apart * i, id: `tick${i}` })),
  ];
}
