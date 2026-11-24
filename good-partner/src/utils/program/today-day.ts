// Pure: `today-day.check.mjs` loads this in plain Node.
import { isTodaysActionDone } from "./done-today.ts";

export type TodayDay = {
  /** The day Today shows: the open day, or the one just kept. At least 1. */
  day: number;
  /** Today's action is kept (the 4-hour grace included). */
  keptToday: boolean;
  /** Every day of the program is kept. */
  complete: boolean;
  /** The day the next write would keep, or null when there is nothing to
   *  write today (kept already, or the program is over). */
  openDay: number | null;
};

/**
 * The one derivation of Today's day-number, shared by the screen, the write
 * (`useCompleteDay`) and the arrival (`useDayArrival`), so the three can never
 * disagree. Counted from the completions, not `current_day`: the write keeps
 * `completedActions + 1`, and a kept day shows `completedActions`.
 */
export function todayDay(
  p: { completedActions: number; totalActions: number; lastCompletedAt: string | null },
  now: Date = new Date(),
): TodayDay {
  const complete = p.totalActions > 0 && p.completedActions >= p.totalActions;
  const keptToday = p.completedActions > 0 && isTodaysActionDone(p.lastCompletedAt, now);
  const openDay = complete || keptToday ? null : p.completedActions + 1;
  return {
    day: openDay ?? Math.max(p.completedActions, 1),
    keptToday,
    complete,
    openDay,
  };
}
