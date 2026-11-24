/**
 * The day's cascade as pure maths: `celebrate-action` (`cascadeClip`,
 * `burstClip`, `chipClip`, `counters` in `docs/design/ledge/effects-table.js`).
 * T0 is the card landing on today's tile. Every value is a function of the
 * cascade's clock `t`, so a skip lands on the end state and nothing is a
 * timer. Worklet-safe and covered by `cascade-pose.check.mjs`. Values come in
 * as arguments (`Motion` in the app, literals in the check).
 */
import { bezierAt, springAt, type Bezier, type SpringCfg } from "./deal-pose.ts";

export type CascadeShape = {
  press: number;
  shock: { ms: number; to: number; alpha: number };
  plaqueAt: number;
  plaqueFrom: number;
  plaqueTurn: number;
  footprintOut: { at: number; ms: number };
  chips: { arrive: readonly number[]; flight: number; apart: number; perGroup: number };
  roll: number;
  counterPop: number;
  newPop: number;
  promptAt: number;
  pills: { at: number; apart: number; rise: number; turn: readonly number[]; from: number };
  lean: { in: number; outAt: number; out: number };
  end: number;
};

export type Curves = { out: Bezier; in: Bezier; inOut: Bezier };
export type Point = { x: number; y: number };

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

const lerp = (a: number, b: number, u: number) => {
  "worklet";
  return a + (b - a) * u;
};

/** A spring from rest that has not started yet is 0. */
const spx = (c: SpringCfg, t: number) => {
  "worklet";
  return t <= 0 ? 0 : springAt(c, t);
};

// ── The tile ────────────────────────────────────────────────────────────

/** Today's tile, pressed in at T0 (held through the hit-stop), released on `pop`. */
export function tileScaleAt(t: number, s: CascadeShape, pop: SpringCfg): number {
  "worklet";
  return lerp(s.press, 1, spx(pop, t));
}

/** The mint ring the landing sends out over the table. */
export function shockAt(t: number, s: CascadeShape, curves: Curves): { scale: number; opacity: number } {
  "worklet";
  if (t <= 0 || t >= s.shock.ms) return { scale: 1, opacity: 0 };
  const e = bezierAt(curves.out, clamp01(t / s.shock.ms));
  return { scale: lerp(1, s.shock.to, e), opacity: s.shock.alpha * (1 - e) };
}

// ── The plaque, the footprint, the pills, the prompt ─────────────────────

/**
 * The plaque, dealt from the tile into the footprint: `from` is the tile's
 * centre less the plaque's, so it starts small on the tile and turned.
 */
export function plaqueAt(
  t: number,
  s: CascadeShape,
  bounce: SpringCfg,
  from: Point,
): { x: number; y: number; scale: number; rotate: number; opacity: number } {
  "worklet";
  const v = spx(bounce, t - s.plaqueAt);
  return {
    x: from.x * (1 - v),
    y: from.y * (1 - v),
    scale: lerp(s.plaqueFrom, 1, v),
    rotate: s.plaqueTurn * (1 - v),
    opacity: Math.min(1, v * 6),
  };
}

export function footprintAt(t: number, s: CascadeShape): number {
  "worklet";
  return 1 - clamp01((t - s.footprintOut.at) / s.footprintOut.ms);
}

export function promptAt(t: number, s: CascadeShape, fadeMs: number): number {
  "worklet";
  return clamp01((t - s.promptAt) / fadeMs);
}

/** Reflection pill `i`, dealt like a small card. */
export function pillAt(
  t: number,
  i: number,
  s: CascadeShape,
  card: SpringCfg,
): { y: number; rotate: number; scale: number; opacity: number } {
  "worklet";
  const v = spx(card, t - (s.pills.at + i * s.pills.apart));
  const turn = s.pills.turn[i % s.pills.turn.length] ?? 0;
  return {
    y: -s.pills.rise * (1 - v),
    rotate: turn * (1 - v),
    scale: lerp(s.pills.from, 1, v),
    opacity: Math.min(1, v * 5),
  };
}

// ── The counters ─────────────────────────────────────────────────────────

/**
 * A counter as its group of chips lands: the old figure rolls up out of a
 * clip one line high as the new one rolls in (`u` 0 → 1), and the holder pops
 * from `counterPop` (or, brought in by its first day, from `newPop`).
 */
export function counterAt(
  t: number,
  arrive: number,
  s: CascadeShape,
  curves: Curves,
  pop: SpringCfg,
  isNew = false,
): { u: number; scale: number; opacity: number } {
  "worklet";
  const u = bezierAt(curves.inOut, clamp01((t - arrive) / s.roll));
  if (t < arrive) return { u: 0, scale: 1, opacity: isNew ? 0 : 1 };
  const v = spx(pop, t - arrive);
  return {
    u,
    scale: lerp(isNew ? s.newPop : s.counterPop, 1, v),
    opacity: isNew ? Math.min(1, v * 4) : 1,
  };
}

// ── The chips ────────────────────────────────────────────────────────────

/**
 * Chip `i` of a group of `n`, flying from the tile to a counter on a
 * quadratic arc and arriving with the last of its group at `arrive`: they
 * leave `apart` ms apart, the first first.
 */
export function chipAt(
  t: number,
  i: number,
  arrive: number,
  from: Point,
  to: Point,
  s: CascadeShape,
  curves: Curves,
): { x: number; y: number; scale: number; opacity: number } {
  "worklet";
  const n = s.chips.perGroup;
  const dep = arrive - s.chips.flight - (n - 1 - i) * s.chips.apart;
  const q = (t - dep) / s.chips.flight;
  if (q <= 0 || q >= 1) return { x: to.x, y: to.y, scale: 0, opacity: 0 };
  const u = bezierAt(curves.inOut, q);
  const side = i % 2 ? 1 : -1;
  const mx = (from.x + to.x) / 2 - 36 * side + (i - 1.5) * 8;
  const my = Math.min(from.y, to.y) - 40 - (i % 2) * 22;
  const a = (1 - u) * (1 - u);
  const b = 2 * (1 - u) * u;
  const d = u * u;
  return {
    x: a * from.x + b * mx + d * to.x,
    y: a * from.y + b * my + d * to.y,
    scale: Math.min(1, q * 8) * lerp(1, 0.6, q),
    opacity: Math.min(1, q * 10) * (q > 0.93 ? (1 - q) / 0.07 : 1),
  };
}

// ── The camera ───────────────────────────────────────────────────────────

/** The camera's lean toward the track: in over `lean.in`, back from `lean.outAt`. */
export function leanAt(t: number, k0: number, s: CascadeShape, curves: Curves): number {
  "worklet";
  if (t <= 0) return 1;
  const inQ = bezierAt(curves.out, Math.min(1, t / s.lean.in));
  const outQ = bezierAt(curves.inOut, clamp01((t - s.lean.outAt) / s.lean.out));
  return 1 + (k0 - 1) * inQ * (1 - outQ);
}

// ── The figures ──────────────────────────────────────────────────────────

/** Each dimension's own vocabulary (`BURST` in the reference). */
export type BurstKind = "rings" | "fan" | "shoot" | "heavy" | "spiral" | "rows";

export const BURST: Record<string, BurstKind> = {
  presence: "rings",
  expression: "fan",
  initiative: "shoot",
  resilience: "heavy",
  curiosity: "spiral",
  reliability: "rows",
};

/** One figure: its shape, size, colour (0 face, 1 figure, 2 mint), start, length and its own constants. */
export type BurstPiece = {
  shape: "ring" | "dot" | "pill" | "bolt" | "square";
  w: number;
  h: number;
  colour: 0 | 1 | 2;
  at: number;
  ms: number;
  a: number;
  v: number;
  extra: number;
  i: number;
};

/** The reference's `seeded`: a Park–Miller generator. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const TAU = Math.PI * 2;
const col = (i: number) => (i % 3) as 0 | 1 | 2;

/**
 * The figures a dimension's tile throws, in the reference's order so its
 * seeded randomness lands the same (seed: the id's length × 977 + 13).
 */
export function burstPieces(kind: BurstKind, seed: number): BurstPiece[] {
  const rnd = seeded(seed);
  const out: BurstPiece[] = [];
  const add = (p: Omit<BurstPiece, "extra"> & { extra?: number }) => out.push({ extra: 0, ...p });
  if (kind === "rings") {
    for (let i = 0; i < 3; i++)
      add({ shape: "ring", w: 40, h: 40, colour: i === 1 ? 1 : 0, at: 40 + i * 120, ms: 620, a: 0, v: 0, i });
    for (let i = 0; i < 10; i++)
      add({ shape: "dot", w: 12, h: 12, colour: col(i), at: 60, ms: 620, a: (i / 10) * TAU, v: 0.16 + rnd() * 0.1, i });
  } else if (kind === "fan") {
    for (let i = 0; i < 12; i++) {
      const a = ((-165 + (i / 11) * 150) * Math.PI) / 180;
      const v = 0.5 + rnd() * 0.3;
      add({ shape: "pill", w: 14, h: 30, colour: col(i), at: 20 + (i % 3) * 20, ms: 760, a, v, i });
    }
  } else if (kind === "shoot") {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + rnd() * 0.2;
      const v = 0.7 + rnd() * 0.5;
      const h = 26 + rnd() * 14;
      add({ shape: "bolt", w: 6, h, colour: col(i), at: 0, ms: 460, a, v, i });
    }
  } else if (kind === "heavy") {
    for (let i = 0; i < 14; i++) {
      const a = ((-150 + rnd() * 120) * Math.PI) / 180;
      const v = 0.35 + rnd() * 0.3;
      const sz = 12 + rnd() * 12;
      const floor = 150 + rnd() * 30;
      add({ shape: i % 2 ? "square" : "dot", w: sz, h: sz, colour: col(i), at: (i % 4) * 14, ms: 820, a, v, extra: floor, i });
    }
  } else if (kind === "spiral") {
    for (let i = 0; i < 14; i++) {
      const sz = 9 + (i % 3) * 3;
      add({ shape: "dot", w: sz, h: sz, colour: col(i), at: i * 12, ms: 760, a: (i / 14) * TAU, v: 0.13 + (i % 4) * 0.04, i });
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const cl = i % 6;
      const row = Math.floor(i / 6);
      add({ shape: "square", w: 16, h: 16, colour: col(i), at: 20 + cl * 36 + row * 60, ms: 720, a: 0, v: 0, i });
    }
  }
  return out;
}

export type BurstPose = { x: number; y: number; rotate: number; sx: number; sy: number; opacity: number };

const HIDDEN: BurstPose = { x: 0, y: 0, rotate: 0, sx: 0, sy: 0, opacity: 0 };

/** Figure `p` at `t` on the cascade's clock, relative to the tile's centre. */
export function burstAt(kind: BurstKind, p: BurstPiece, t: number, curves: Curves): BurstPose {
  "worklet";
  const local = t - p.at;
  if (local <= 0 || local >= p.ms) return HIDDEN;
  const q = local / p.ms;
  const tt = local;
  if (kind === "rings") {
    if (p.shape === "ring") {
      const sc = lerp(0.3, 4.4, bezierAt(curves.out, q));
      return { x: 0, y: 0, rotate: 0, sx: sc, sy: sc, opacity: 0.9 * (1 - q) * Math.min(1, q * 8) };
    }
    const r = p.v * q * p.ms;
    const sc = Math.sin(Math.PI * q);
    return { x: Math.cos(p.a) * r, y: Math.sin(p.a) * r, rotate: 0, sx: sc, sy: sc, opacity: 1 };
  }
  if (kind === "fan") {
    const sc = Math.min(1, q * 9) * (1 - Math.pow(q, 3));
    return {
      x: Math.cos(p.a) * p.v * tt,
      y: Math.sin(p.a) * p.v * tt + 0.0009 * tt * tt,
      rotate: p.a * 57.3 + 90,
      sx: sc,
      sy: sc,
      opacity: 1,
    };
  }
  if (kind === "shoot") {
    const r = p.v * tt * (1 - 0.35 * q);
    return {
      x: Math.cos(p.a) * r,
      y: Math.sin(p.a) * r,
      rotate: p.a * 57.3 + 90,
      sx: 1,
      sy: 1 - q * 0.8,
      opacity: Math.min(1, q * 12) * (1 - Math.pow(q, 2.2)),
    };
  }
  if (kind === "heavy") {
    let y = Math.sin(p.a) * p.v * tt + 0.0016 * tt * tt;
    if (y > p.extra) y = p.extra - Math.abs(Math.sin(tt / 58)) * 18 * Math.exp(-(tt - 360) / 200);
    const sc = Math.min(1, q * 10) * (1 - Math.pow(q, 4));
    return { x: Math.cos(p.a) * p.v * tt, y, rotate: tt * 0.3, sx: sc, sy: sc, opacity: 1 };
  }
  if (kind === "spiral") {
    const a = p.a + tt * 0.0058;
    const r = p.v * tt;
    const sc = Math.sin(Math.PI * Math.pow(q, 0.8));
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, rotate: 0, sx: sc, sy: sc, opacity: 1 };
  }
  // rows: twelve squares drop into two tidy rows above the tile.
  const cl = p.i % 6;
  const row = Math.floor(p.i / 6);
  const tx = (cl - 2.5) * 30;
  const ty = -36 - row * 26;
  const fall = Math.min(1, tt / 240);
  const bounce = tt > 240 ? -Math.abs(Math.sin((tt - 240) / 52)) * 10 * Math.exp(-(tt - 240) / 140) : 0;
  const sc = Math.min(1, q * 14) * (1 - Math.pow(q, 5));
  return { x: tx, y: lerp(-170, ty, bezierAt(curves.in, fall)) + bounce, rotate: 0, sx: sc, sy: sc, opacity: 1 };
}
