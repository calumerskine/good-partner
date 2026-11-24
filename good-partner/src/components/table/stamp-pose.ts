/**
 * The commit as pure maths: `mark-done-commit` (`stampClip` in
 * `docs/design/ledge/effects-table.js`), ported so the card on a device
 * follows the reference's curve. Every value is a function of the commit's
 * clock `t` — the clip's own time, its hit-stop already a freeze of that
 * clock — so `useClip` drives it, its gate holds it at `waitAt` while the
 * write is pending, and a failed write plays it backwards. Worklet-safe and
 * covered by `stamp-pose.check.mjs`. Values come in as arguments (`Motion` in
 * the app, literals in the check).
 */
import { bezierAt, jolt, springAt, type Bezier, type SpringCfg } from "./deal-pose.ts";

export type StampShape = {
  lift: { ms: number; y: number; scale: number };
  slam: { ms: number; y: number; scale: number };
  thudY: number;
  mint: { ms: number };
  checkAt: number;
  ink: { ms: number; grow: number; alpha: number };
  dip: { px: number; tau: number; period: number };
  waitAt: number;
  toss: { ms: number; arc: number; rx: number };
  footprint: number;
  shadow: { rest: number; peak: number; liftAtPress: number };
};

/**
 * Where the card goes, relative to where it is: today's tile's centre minus
 * the card's, and the tile's size over the card's.
 */
export type StampGeom = { dx: number; dy: number; sx: number; sy: number };

export type StampPose = {
  /** The card, about its centre: px, degrees, scale. */
  x: number;
  y: number;
  rx: number;
  sx: number;
  sy: number;
  /** The card is on the table (1) or gone into the tile (0). */
  opacity: number;
  /** How far it is off the table, 0..1, for its shadow. */
  air: number;
  /** The shadow's own drop: the card's travel, without the arc. */
  groundY: number;
  /** The mint face over the card, 0..1, and its check's scale. */
  mint: number;
  check: number;
  /** The ink ring on the table where the card hit. */
  inkOpacity: number;
  inkScale: number;
  /** The dashed footprint the card leaves in its slot. */
  footprint: number;
};

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

const lerp = (a: number, b: number, u: number) => {
  "worklet";
  return a + (b - a) * u;
};

/** The commit's beats on its clock: contact (the slam's end), the gate, the landing. */
export function stampTimes(s: StampShape): { contact: number; wait: number; land: number } {
  "worklet";
  const contact = s.lift.ms + s.slam.ms;
  return { contact, wait: s.waitAt, land: s.waitAt + s.toss.ms };
}

/**
 * The card at `t` on the commit's clock. The press lifts it, the slam drives
 * it into the table, and from contact it is mint, rocking on `thud`, until
 * the toss carries it — on an arc, tipping, shrinking — onto today's tile.
 */
export function stampPose(
  t: number,
  s: StampShape,
  springs: { thud: SpringCfg; pop: SpringCfg },
  curves: { out: Bezier; in: Bezier; inOut: Bezier },
  g: StampGeom,
): StampPose {
  "worklet";
  const { contact, wait, land } = stampTimes(s);
  const l = bezierAt(curves.out, clamp01(t / s.lift.ms));
  const sl = bezierAt(curves.in, clamp01((t - s.lift.ms) / s.slam.ms));
  const p = bezierAt(curves.inOut, clamp01((t - wait) / s.toss.ms));
  const arc = Math.sin(Math.PI * p);
  const th = t >= contact && t < wait ? 1 - springAt(springs.thud, t - contact) : 0;
  const sc = 1 + s.lift.scale * l - s.slam.scale * sl;
  const inkQ = clamp01((t - contact) / s.ink.ms);
  return {
    x: g.dx * p,
    y: -s.lift.y * l + s.slam.y * sl + s.thudY * th + g.dy * p - s.toss.arc * arc,
    rx: s.toss.rx * arc,
    sx: lerp(sc, g.sx, p),
    sy: lerp(sc, g.sy, p),
    opacity: t >= land ? 0 : 1,
    air: Math.max(s.shadow.liftAtPress * l * (1 - sl), arc),
    groundY: 4 * sl + g.dy * p,
    mint: clamp01((t - contact) / s.mint.ms),
    check: t < s.checkAt ? 0 : springAt(springs.pop, t - s.checkAt),
    inkOpacity: t < contact ? 0 : s.ink.alpha * (1 - inkQ),
    inkScale: 1 + s.ink.grow * bezierAt(curves.out, inkQ),
    footprint: clamp01((t - wait) / s.footprint),
  };
}

/** The whole table's dip from contact: one jolt, `dip.px` down, dying away. */
export function stampDip(t: number, s: StampShape): number {
  "worklet";
  const { contact } = stampTimes(s);
  return jolt(t - contact, s.dip.px, s.dip.tau, s.dip.period);
}
