export type TickState = "past" | "current" | "future";

export type Tick = {
  /** 1-based day number. */
  day: number;
  state: TickState;
  /** Last day of a week — drawn taller, because the week is a real unit here
   *  (week themes, week_complete events), not decoration. */
  weekEnd: boolean;
};

/**
 * One tick per day of the program, marked past / current / future.
 *
 * `current` is the day being *shown*, which is not always the day the user is
 * on: Today shows the day just finished until tomorrow. Once the program is
 * complete `current` runs past `total` and every tick reads as past — no
 * current tick, which is the correct picture of a finished ruler.
 */
export function rulerTicks(
  current: number,
  total: number,
  weekLength = 5,
): Tick[] {
  if (!Number.isFinite(total) || total < 1) return [];
  return Array.from({ length: Math.floor(total) }, (_, i) => {
    const day = i + 1;
    return {
      day,
      state: day < current ? "past" : day === current ? "current" : "future",
      weekEnd: weekLength > 0 && day % weekLength === 0,
    };
  });
}
