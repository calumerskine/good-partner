/**
 * `celebrate-program` as pure maths (`DEFS["celebrate-program"]` in
 * `docs/design/ledge/effects-table.js`). The clip starts with the camera's
 * pull-out (the stage's `go("board", { kind: "pull-out" })`, 0–1100 ms) and
 * the night coming down; then a closed navy book rises, the board's twenty
 * kept tiles fly into it row by row (`tick(0..3)`), the cover opens and a page
 * turns for each week, and on the last spread the emblem stands up out of the
 * fold (`heavy`, `heavy`), the six faces stand round it, confetti falls once,
 * and the board is laid back out. Every value is a function of the clip's
 * clock `t`, so a skip lands on the end state — Task 18's `ProgramEnd` — and
 * nothing is a timer. Worklet-safe; covered by `program-pose.check.mjs`.
 * Values come in as arguments (`Motion.program` in the app, literals in the
 * check).
 *
 * Text never rotates: only paper pieces turn, stand or hinge. The caption
 * under the book counts the weeks by swapping, never by turning.
 */
import { NOTE } from "../../constants/motion-rounds.ts";
import { bezierAt, springAt, type Bezier, type SpringCfg } from "./deal-pose.ts";

export type ProgramShape = {
  night: { at: number; ms: number };
  rise: number;
  open: number;
  coverMs: number;
  turns: readonly number[];
  turnMs: number;
  fin: number;
  book: { y: number; from: number; slide: number; slideMs: number; baseAt: number };
  gather: {
    at: number;
    row: number;
    col: number;
    ms: number;
    arc: number;
    tilt: number;
    to: number;
    swell: number;
    fadeFrom: number;
  };
  ticks: { at: number; apart: number };
  caption: { inAt: number; inMs: number; outAt: number; outMs: number };
  emblem: { from: number; fade: number };
  faces: { at: number; apart: number; from: number; fade: number };
  heavy: readonly number[];
  text: { title: number; line: number; ms: number; rise: number };
  lay: { at: number; row: number; from: number; fade: number };
  cta: number;
  confetti: {
    count: number;
    at: number;
    groups: number;
    apart: number;
    ms: number;
    from: number;
    fall: number;
    spin: number;
    fadeIn: number;
    fadeOut: number;
  };
  end: number;
  style: "book" | "emblem";
};

/** The full set the reference lays out; a smaller `count` takes an even spread of it. */
export const CONFETTI_LAYOUT = 54;

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

const lerp = (a: number, b: number, u: number) => {
  "worklet";
  return a + (b - a) * u;
};

/** The reference's `spx`: a spring that has not started yet is 0. */
const spx = (c: SpringCfg, t: number) => {
  "worklet";
  return t <= 0 ? 0 : springAt(c, t);
};

/** The reference's `q01`: progress through `[at, at + ms]`. */
const q01 = (t: number, at: number, ms: number) => {
  "worklet";
  return clamp01((t - at) / ms);
};

/**
 * The closed book: it rises at `rise` on `spring.bounce` from below and
 * small, sat left so its cover (the right half) is centred, and slides to
 * centre as the cover opens. `base` is the left page under the cover, shown
 * once the cover has started to open.
 */
export function bookAt(
  t: number,
  s: ProgramShape,
  bounce: SpringCfg,
  inOut: Bezier,
): { opacity: number; x: number; y: number; scale: number; base: number } {
  "worklet";
  const p = spx(bounce, t - s.rise);
  const o = bezierAt(inOut, q01(t, s.open, s.book.slideMs));
  return {
    opacity: t < s.rise ? 0 : 1,
    x: -s.book.slide * (1 - o),
    y: s.book.y * (1 - p),
    scale: lerp(s.book.from, 1, p),
    base: t >= s.open + s.book.baseAt ? 1 : 0,
  };
}

/**
 * How far leaf `k` has turned, 0..180°: the cover (`k` 0) at `open`, then one
 * page per week. A leaf's front is on the right half until 90°; past it, its
 * back is on the left half.
 */
export function leafAt(t: number, k: number, s: ProgramShape, inOut: Bezier): number {
  "worklet";
  const at = k === 0 ? s.open : (s.turns[k - 1] ?? s.open);
  const ms = k === 0 ? s.coverMs : s.turnMs;
  return 180 * bezierAt(inOut, q01(t, at, ms));
}

/** The week the caption under the book names, 1..4: a page past halfway shows the next. */
export function captionWeek(t: number, s: ProgramShape): number {
  "worklet";
  let w = 1;
  for (let k = 1; k < s.turns.length; k++) {
    if (t >= (s.turns[k - 1] ?? 0) + s.turnMs / 2) w = k + 1;
  }
  return w;
}

/** The caption's opacity: in as the cover opens, out just before the last spread. */
export function captionAt(t: number, s: ProgramShape): number {
  "worklet";
  return (
    q01(t, s.open + s.caption.inAt, s.caption.inMs) *
    (1 - q01(t, s.fin - s.caption.outAt, s.caption.outMs))
  );
}

/**
 * Board tile `i` (0..19): at rest on the board, then lifted with its row and
 * flown into the book's spine (`from` is the spine's centre less the tile's,
 * in px), gone as it lands; then, from the last spread, laid back out on the
 * board standing up from flat (`spring.pop`). Under the `emblem` style the
 * board is never gathered and stays at rest.
 */
export function gatherAt(
  t: number,
  i: number,
  from: { dx: number; dy: number },
  s: ProgramShape,
  pop: SpringCfg,
  inOut: Bezier,
): { opacity: number; x: number; y: number; rotate: number; scale: number; rotateX: number } {
  "worklet";
  const rest = { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, rotateX: 0 };
  if (s.style === "emblem") return rest;
  const r = Math.floor(i / 5);
  const c = i % 5;
  const lay = s.fin + s.lay.at + s.lay.row * r;
  if (t >= lay) {
    const v = spx(pop, t - lay);
    return { ...rest, opacity: Math.min(1, v * s.lay.fade), rotateX: s.lay.from * (1 - v) };
  }
  const at = s.gather.at + s.gather.row * r + s.gather.col * c;
  if (t < at) return rest;
  const q = q01(t, at, s.gather.ms);
  const u = bezierAt(inOut, q);
  const air = Math.sin(Math.PI * q);
  const g = s.gather;
  return {
    opacity: q > g.fadeFrom ? (1 - q) / (1 - g.fadeFrom) : 1,
    x: from.dx * u,
    y: from.dy * u - g.arc * air,
    rotate: (c - 2) * g.tilt * air,
    scale: lerp(1, g.to, u) * (1 + g.swell * air),
    rotateX: 0,
  };
}

/** The emblem standing up out of the fold (`spring.stand`), about its bottom edge. */
export function emblemAt(t: number, s: ProgramShape, stand: SpringCfg): { opacity: number; rotateX: number } {
  "worklet";
  const v = spx(stand, t - s.fin);
  return { opacity: Math.min(1, v * s.emblem.fade), rotateX: s.emblem.from * (1 - v) };
}

/** Face `i` (0..5) standing round the book (`standUp`), about its bottom edge. */
export function faceAt(
  t: number,
  i: number,
  s: ProgramShape,
  stand: SpringCfg,
): { opacity: number; rotateX: number } {
  "worklet";
  const at = s.fin + s.faces.at + s.faces.apart * i;
  return {
    opacity: q01(t, at, s.faces.fade),
    rotateX: s.faces.from * (1 - spx(stand, t - at)),
  };
}

/** `content-rise` from `at`: a line of text only rises, it never turns. */
export function textAt(t: number, at: number, s: ProgramShape, out: Bezier): { opacity: number; y: number } {
  "worklet";
  const e = bezierAt(out, q01(t, at, s.text.ms));
  return { opacity: e, y: s.text.rise * (1 - e) };
}

/**
 * Confetti piece `i` of `count`: where it falls from (`x` as a fraction of the
 * width, `y` in px from the top), its turn, and its opacity, on a fall of
 * `height` px. A count below the reference's 54 takes an even spread of its
 * layout, so 27 pieces still cover the screen.
 */
export function confettiAt(
  t: number,
  i: number,
  height: number,
  s: ProgramShape,
  fall: Bezier,
): { x: number; y: number; rotate: number; opacity: number; hue: number } {
  "worklet";
  const c = s.confetti;
  const j = Math.floor((i * CONFETTI_LAYOUT) / c.count);
  const x = ((j * 37) % 100) / 100;
  const top = (((j * 53) % 30) / 100) * height;
  const r0 = (j * 47) % 180;
  const at = s.fin + c.at + (j % c.groups) * c.apart;
  const p = t < at ? 0 : bezierAt(fall, q01(t, at, c.ms));
  const opacity =
    t < at ? 0 : p < c.fadeIn ? p / c.fadeIn : p <= c.fadeOut ? 1 : (1 - p) / (1 - c.fadeOut);
  return {
    x,
    y: top + lerp(c.from, c.fall * height, p),
    rotate: r0 + c.spin * p,
    opacity: Math.max(0, opacity),
    hue: j % 6,
  };
}

/** The CTA rising in (hidden and inert until `fin + cta`). */
export function ctaAt(t: number, s: ProgramShape, out: Bezier): { opacity: number; y: number } {
  "worklet";
  return textAt(t, s.fin + s.cta, s, out);
}

/**
 * The clip's cues: the night coming down, a tick as each row of tiles lands
 * (not under the `emblem` style: nothing is gathered), the emblem's two
 * heavies — two cues of one peak, so a skip fires one and an unmount cancels
 * the second — and the CTA going live. With a note to return (§6.7), `note`
 * at `fin` + `NOTE.arrive.at`, after the CTA, whose cue never moves for it:
 * the sealed envelope slides out from behind the book; and `noteSettled`
 * when that slide has ended (`NOTE.arrive.ms` later), from which it is a
 * button. Neither is a peak, so a skip never fires them; the envelope is
 * simply at rest, sealed, and live.
 */
export function programCues(s: ProgramShape, withNote = false): { at: number; id: string }[] {
  const ticks =
    s.style === "book"
      ? [0, 1, 2, 3].map((r) => ({ at: s.ticks.at + s.ticks.apart * r, id: `tick${r}` }))
      : [];
  return [
    { at: s.night.at, id: "night" },
    ...ticks,
    ...s.heavy.map((h) => ({ at: s.fin + h, id: "heavy" })),
    { at: s.fin + s.cta, id: "cta" },
    ...(withNote
      ? [
          { at: s.fin + NOTE.arrive.at, id: "note" },
          { at: s.fin + NOTE.arrive.at + NOTE.arrive.ms, id: "noteSettled" },
        ]
      : []),
  ];
}
