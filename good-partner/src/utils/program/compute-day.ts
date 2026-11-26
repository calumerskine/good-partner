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
  /** The day's action: the swapped sibling when the enrolment holds one. */
  actionId: string | null;
  /** The action the program's week authors for this day, swap or not. */
  authoredActionId: string | null;
};

/**
 * `swaps` is the enrolment's `{ day: actionId }` (spec §6.2): a day it names is
 * dealt that action instead of the authored one. Absent or null: as authored.
 */
export function computeCurrentDayInfo(
  currentDay: number,
  program: Program,
  swaps?: Record<string, string> | null,
): CurrentDayInfo {
  const totalDays = program.weeks.length * DAYS_PER_WEEK;
  const clampedDay = Math.min(Math.max(1, currentDay), totalDays);
  const weekIndex = Math.floor((clampedDay - 1) / DAYS_PER_WEEK);
  const dayInWeek = ((clampedDay - 1) % DAYS_PER_WEEK) + 1;
  const week = program.weeks[weekIndex];

  const authoredActionId =
    (week?.actions?.[dayInWeek - 1] ?? null)?.replace(/^action-/, '') ?? null;

  return {
    weekNumber: weekIndex + 1,
    weekTheme: week?.theme ?? "",
    dayInWeek,
    dayNumber: clampedDay,
    // A swap only replaces a day that has an authored action: never a card on an empty day.
    actionId: authoredActionId ? (swaps?.[String(clampedDay)] ?? authoredActionId) : null,
    authoredActionId,
  };
}
