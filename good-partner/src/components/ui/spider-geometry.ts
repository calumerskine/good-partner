// The spider's geometry and its timeline, as the lab draws them (`spiderR1`, parts.js; `.spider-r1`, ledge.css).
// Pure: no React, no Reanimated, so `spider-geometry.check.mjs` loads it in plain Node. The functions the chart
// calls on the UI thread carry the "worklet" directive, which plain Node reads as a string and ignores.

export type Point = { x: number; y: number };

/** The web's radius in a box `width` wide: 30% of it with names round the points, 42% without. */
export function webRadius(width: number, labels: boolean): number {
  "worklet";
  return width * (labels ? 0.3 : 0.42);
}

/** Point `i` of six at radius `r` from a centre at (c, c): point 0 straight up, then clockwise 60° apart. */
export function pointAt(i: number, r: number, c: number): Point {
  "worklet";
  const a = -Math.PI / 2 + (i * Math.PI) / 3;
  return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) };
}

/** A score held to the web: 0 to 100 (anything else, NaN included, lands on the nearest edge or 0). */
export function clampScore(v: number): number {
  "worklet";
  if (!(v > 0)) return 0;
  return v > 100 ? 100 : v;
}

/** The polygon on `values` (0 to 100, clamped, in drawing order): a score `s` sits at `R·s/100`. */
export function polygon(values: number[], width: number, labels: boolean): Point[] {
  "worklet";
  const c = width / 2;
  const R = webRadius(width, labels);
  const out: Point[] = [];
  for (let i = 0; i < values.length; i++) out.push(pointAt(i, (R * clampScore(values[i])) / 100, c));
  return out;
}

/** `values` with the one at `index` part way from `from` to `to` (`p` 0 to 1); the others untouched. Every value
 *  is held to 0 to 100. */
export function stepValues(values: number[], index: number, from: number, to: number, p: number): number[] {
  "worklet";
  const out: number[] = [];
  for (let i = 0; i < values.length; i++) out.push(clampScore(i === index ? from + (to - from) * p : values[i]));
  return out;
}

/** Where point `i`'s name and printed score are centred: 34 beyond the web when the score is printed, else 26.
 *  The name sits 8 above this anchor when printed, the score 9 below it. */
export function nameAnchor(i: number, width: number, printed: boolean): Point {
  return pointAt(i, webRadius(width, true) + (printed ? 34 : 26), width / 2);
}

/** The Start here flag sits above the name on the upper three points (0, 1, 5), under the score on the lower three. */
export function flagAbove(i: number): boolean {
  return i === 0 || i === 1 || i === 5;
}

/** The flag's centre: on the point at `R + 34`, moved 31 up or 33 down. */
export function flagAnchor(i: number, width: number): Point {
  const p = pointAt(i, webRadius(width, true) + 34, width / 2);
  return { x: p.x, y: p.y + (flagAbove(i) ? -31 : 33) };
}

/** A vertex's dot: 6 with names, 4 on the small chart. */
export function vertexRadius(labels: boolean): number {
  return labels ? 6 : 4;
}

export type SpiderDrawTimes = { axes: number; labels: number; line: number; fill: number; labelsAt: number; lineAt: number; fillAt: number };
export type SpiderStepTimes = { ms: number; popAt: number; ringAt: number; ringMs: number };
export type SpiderMarkTimes = { at: number; ms: number };

/** When each part of the chart starts, in ms after `active` turns true. `null`: that part does not play. */
export type SpiderCues = {
  axes: number | null; labels: number | null; line: number | null; fill: number | null; mark: number | null
  step: number | null; pop: number | null; ring: number | null
}

/**
 * The chart's one timeline (05 §4.5, amendments §3.3). The draw runs its four phases from `delay`, the mark rises
 * at its own cue; the step starts at `delay`, or, with a draw, once the draw's shape has landed (`lineAt + line`,
 * T + 800), and pops and sends its ring at its offsets.
 */
export function spiderCues(
  { draw, step, mark, delay }: { draw: boolean; step: boolean; mark: boolean; delay: number },
  d: SpiderDrawTimes,
  s: SpiderStepTimes,
  m: SpiderMarkTimes,
): SpiderCues {
  const stepAt = !step ? null : delay + (draw ? d.lineAt + d.line : 0);
  return {
    axes: draw ? delay : null,
    labels: draw ? delay + d.labelsAt : null,
    line: draw ? delay + d.lineAt : null,
    fill: draw ? delay + d.fillAt : null,
    mark: draw && mark ? delay + m.at : null,
    step: stepAt,
    pop: stepAt === null ? null : stepAt + s.popAt,
    ring: stepAt === null ? null : stepAt + s.ringAt,
  };
}

/** When the last cue has finished (ms after `active`): the ring outlasts the pop's spring, so it bounds the step. */
export function spiderEnd(c: SpiderCues, d: SpiderDrawTimes, s: SpiderStepTimes, m: SpiderMarkTimes): number {
  const ends = [
    c.axes === null ? 0 : c.axes + d.axes,
    c.labels === null ? 0 : c.labels + d.labels,
    c.line === null ? 0 : c.line + d.line,
    c.fill === null ? 0 : c.fill + d.fill,
    c.mark === null ? 0 : c.mark + m.ms,
    c.step === null ? 0 : c.step + s.ms,
    c.ring === null ? 0 : c.ring + s.ringMs,
  ];
  return Math.max(...ends);
}

/**
 * What one part of the chart (its draw, or its step) does when the chart is active: `play` it, `land` it at its
 * end state at once, or do `none` (not asked for, or this chart has already handled this key). A key already
 * played this session, by this chart or any other, lands: it is never left at its start.
 */
export type SpiderPlan = "play" | "land" | "none";
export function spiderPlan({ wanted, key, startedKey, played, reduceMotion }: {
  wanted: boolean; key: string; startedKey: string | null; played: { has(k: string): boolean }; reduceMotion: boolean
}): SpiderPlan {
  if (!wanted || startedKey === key) return "none";
  if (reduceMotion || played.has(key)) return "land";
  return "play";
}

/** A spring's damping ratio: below 1 it overshoots, by `exp(-ζπ/√(1-ζ²))`. */
export function dampingRatio({ damping, stiffness, mass }: { damping: number; stiffness: number; mass: number }): number {
  return damping / (2 * Math.sqrt(stiffness * mass));
}

/** What a draw is remembered by for the session: the scores in drawing order, `id:score` joined. */
export function drawSignature(ids: string[], values: number[]): string {
  return ids.map((id, i) => `${id}:${values[i] ?? 0}`).join(",");
}

/** What a step is remembered by for the session. */
export function stepSignature(dimension: string, from: number, to: number): string {
  return `${dimension}:${from}:${to}`;
}
