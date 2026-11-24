/**
 * Which of five states a day's tile is in, and which week a day belongs to.
 * Pure: `tile-state.check.mjs` loads this in plain Node.
 */

/** Days in a program week — the same fact as `DAYS_PER_WEEK` in `compute-day.ts`,
 *  kept local so this module has no imports. */
const WEEK = 5;
/** The default program is four weeks. */
const DEFAULT_TOTAL_DAYS = 20;

export type TileState = "kept" | "today" | "just" | "next" | "future";

/**
 * Day `n` of a program whose current day is `day`.
 *
 * `kept`: before today. `today`: the open day. `just`: today, once done.
 * `next`: the day after a kept today (it opens tomorrow). `future`: the rest.
 * `day` past the end of the program (all kept) makes every tile `kept`.
 */
export function tileState(n: number, day: number, keptToday: boolean): TileState {
  if (n < day) return "kept";
  if (n === day) return keptToday ? "just" : "today";
  if (n === day + 1 && keptToday) return "next";
  return "future";
}

/** 1-based week of a day, clamped to the program: day 21 of 20 is week 4. */
export function weekOf(day: number, totalDays: number = DEFAULT_TOTAL_DAYS): number {
  const weeks = Math.max(1, Math.ceil(totalDays / WEEK));
  const clamped = Math.min(Math.max(day, 1), Math.max(totalDays, 1));
  return Math.min(weeks, Math.ceil(clamped / WEEK));
}

/** The five day-numbers of the week `day` is in. */
export function weekDays(day: number, totalDays: number = DEFAULT_TOTAL_DAYS): number[] {
  const first = (weekOf(day, totalDays) - 1) * WEEK + 1;
  return Array.from({ length: WEEK }, (_, i) => first + i);
}
