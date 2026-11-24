/**
 * The clip clock, as pure maths (spec §10 "How an effect is built").
 *
 * Every Table moment is one clip: a single clock `t` that each of its
 * transforms derives from, a list of cues on that clock for haptics and state
 * changes, and hit-stops as freezes of the clock. Hit-stop, skip, the arrival
 * guard and Reduce Motion live in the clip and nowhere else. Pure and
 * worklet-safe — `useClip` runs these on the UI thread every frame — and
 * covered by `clip.check.mjs`.
 */

/** Something that happens at a point on the clip's own clock, in ms. */
export type Cue = { at: number; id: string };

/** A hit-stop: when the clip's clock reaches `at`, it holds for `ms` of real time. */
export type Freeze = { at: number; ms: number };

/**
 * The clip's clock for a real elapsed time. Each freeze holds the clock at its
 * `at` for its `ms`, so everything after it runs that much later in real time.
 */
export function clockAt(realMs: number, freezes: readonly Freeze[]): number {
  "worklet";
  // Walk the freezes in clock order; each one already passed costs its length.
  const sorted = freezes.slice().sort((a, b) => a.at - b.at);
  let held = 0;
  for (const f of sorted) {
    // Real time at which the clock reaches this freeze.
    const reach = f.at + held;
    if (realMs <= reach) return realMs - held;
    if (realMs <= reach + f.ms) return f.at;
    held += f.ms;
  }
  return realMs - held;
}

/**
 * The real time at which the clock first reaches `clock`: the inverse of
 * `clockAt`, counting every freeze that starts before that point. A gate
 * (the commit holding for its write) caps the real clock here.
 */
export function realAt(clock: number, freezes: readonly Freeze[]): number {
  "worklet";
  let held = 0;
  for (const f of freezes) if (f.at < clock) held += f.ms;
  return clock + held;
}

/**
 * The cues crossed going from `prev` to `now` on the clip's clock, in clock
 * order: each fires once, on the frame that crosses it. A frozen clock
 * (`prev === now`) crosses nothing. Start with `prev = -1` so a cue at 0 fires.
 */
export function dueCues(cues: readonly Cue[], prev: number, now: number): string[] {
  "worklet";
  return cues
    .filter((c) => c.at > prev && c.at <= now)
    .sort((a, b) => a.at - b.at)
    .map((c) => c.id);
}

/**
 * What a skip fires: each peak that has not been felt yet, once. A peak counts
 * as felt as soon as any cue carrying its id has fired, so the finale's two
 * `heavy` cues give one heavy on a skip, and none if the first already played.
 * Every other unfired cue is dropped — a skip lands on the end state, it does
 * not replay the moment's beats.
 */
export function skipCues(cues: readonly Cue[], now: number, peaks: readonly string[]): string[] {
  "worklet";
  const out: string[] = [];
  for (const id of peaks) {
    if (out.includes(id)) continue;
    const ofPeak = cues.filter((c) => c.id === id);
    if (ofPeak.length === 0) continue;
    if (ofPeak.some((c) => c.at <= now)) continue;
    out.push(id);
  }
  return out;
}

/**
 * Whether a touch at `realMs` into a moment's arrival is swallowed (catalogue
 * rule 15): the finger that started the moment is often still down.
 */
export function guarded(realMs: number, guardMs: number): boolean {
  "worklet";
  return realMs < guardMs;
}
