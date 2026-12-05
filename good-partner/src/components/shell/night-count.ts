/**
 * How many night frames are mounted. The ground goes night with the first and
 * back to day only when the last one leaves, so it stays night while
 * `LetterReturn` rises over `ProgramMoment` (both are mounted for the length
 * of the entrance).
 */
let count = 0;

/** Counts one night frame in; the returned function counts it out. `setNight`
 *  is the stage's, absent off a stage (the gallery). */
export function holdNight(setNight: ((on: boolean) => void) | null): () => void {
  count += 1;
  if (count === 1) setNight?.(true);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    count -= 1;
    if (count === 0) setNight?.(false);
  };
}

/** For checks and the dev panel's readout. */
export function nightCount(): number {
  return count;
}
