import type { Program } from "@/utils/sanity/types/program";

/**
 * Days in a program week. The day-advance trigger assumes it, `check:content`
 * asserts every authored week holds exactly this many, and the ruler draws its
 * week ends on it — so it is a fact about the whole system, not a local literal.
 */
export const DAYS_PER_WEEK = 5;

export type CurrentDayInfo = {
  weekNumber: number;
  weekTheme: string;
  /** 1-based day within the week (1–5). */
  dayInWeek: number;
  /** 1-based day across the whole program, clamped to its length. */
  dayNumber: number;
  actionId: string | null;
};

export function computeCurrentDayInfo(
  currentDay: number,
  program: Program,
): CurrentDayInfo {
  const totalDays = program.weeks.length * DAYS_PER_WEEK;
  const clampedDay = Math.min(Math.max(1, currentDay), totalDays);
  const weekIndex = Math.floor((clampedDay - 1) / DAYS_PER_WEEK);
  const dayInWeek = ((clampedDay - 1) % DAYS_PER_WEEK) + 1;
  const week = program.weeks[weekIndex];

  return {
    weekNumber: weekIndex + 1,
    weekTheme: week?.theme ?? "",
    dayInWeek,
    dayNumber: clampedDay,
    actionId: (week?.actions?.[dayInWeek - 1] ?? null)?.replace(/^action-/, '') ?? null,
  };
}
