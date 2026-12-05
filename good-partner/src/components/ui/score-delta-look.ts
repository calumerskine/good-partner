// What a score delta shows for each value of `play` (amendments §3.3). Pure, checked in plain Node.

export type DeltaLook = {
  /** The arrow is drawn (its room is kept either way). */
  arrow: boolean;
  /** `rest`: `to` is there. `hidden`: not drawn, its room kept. `lands`: it arrives after the delay. */
  to: "rest" | "hidden" | "lands";
};

/** `play` omitted: the whole delta at rest. `false`: the name and `from` only. True: the arrow, and `to` lands
 *  (Reduce Motion: it is simply there). */
export function deltaLook(play: boolean | undefined, reduceMotion: boolean): DeltaLook {
  if (play === undefined) return { arrow: true, to: "rest" };
  if (!play) return { arrow: false, to: "hidden" };
  return { arrow: true, to: reduceMotion ? "rest" : "lands" };
}

/** A score as printed: a whole number. */
export function deltaFigure(n: number): string {
  return String(Math.round(n));
}
