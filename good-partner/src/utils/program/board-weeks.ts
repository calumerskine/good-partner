import type { Program } from "@/utils/sanity/types/program";
import { DAYS_PER_WEEK } from "./compute-day.ts";
import { weekOf } from "./tile-state.ts";

/** One week's theme line on the board (spec §6.6). */
export type BoardWeek = {
  /** 1-based. */
  week: number;
  theme: string;
  /** What the player does this week. Only for the week the program is in. */
  outcome: string | null;
  state: "kept" | "now" | "future";
  /** The day-number the week opens on. */
  firstDay: number;
  /** The week's focus dimension, else the program's primary one. */
  dimensionId: string | null;
  /** The week's check-in was offered and not taken (spec §6.7). */
  checkIn: boolean;
};

/**
 * The board's theme lines: one per week, in order. `day` is the program's
 * current day, or one past its end once every day is kept (every week `kept`).
 * The week of `day` is `now` and carries its outcome. `keptToday` is part of the
 * signature but moves nothing: Today keeps showing the week of the day just
 * kept until tomorrow, and so does the board.
 * `pendingCheckIns` are the week numbers whose check-in waits to be taken.
 *
 * Pure: `board-weeks.check.mjs` loads this in plain Node.
 */
export function boardWeeks(
  program: Program,
  day: number,
  _keptToday: boolean,
  pendingCheckIns: number[],
): BoardWeek[] {
  const total = program.weeks.length * DAYS_PER_WEEK;
  const complete = day > total;
  const current = complete ? 0 : weekOf(day, total);
  return program.weeks.map((w, i) => {
    const week = i + 1;
    const state =
      complete || week < current ? "kept" : week === current ? "now" : "future";
    return {
      week,
      theme: w.theme,
      outcome: state === "now" ? (w.outcome ?? null) : null,
      state,
      firstDay: i * DAYS_PER_WEEK + 1,
      dimensionId: w.focusDimension ?? (program.primaryDimension || null),
      checkIn: pendingCheckIns.includes(week),
    };
  });
}
