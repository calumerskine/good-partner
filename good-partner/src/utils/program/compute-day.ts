import type { Program } from "@/utils/sanity/types/program";

export type CurrentDayInfo = {
  weekNumber: number;
  weekTheme: string;
  dayInWeek: number;
  actionId: string | null;
};

export function computeCurrentDayInfo(
  currentDay: number,
  program: Program,
): CurrentDayInfo {
  const totalDays = program.weeks.length * 5;
  const clampedDay = Math.min(Math.max(1, currentDay), totalDays);
  const weekIndex = Math.floor((clampedDay - 1) / 5);
  const dayInWeek = ((clampedDay - 1) % 5) + 1;
  const week = program.weeks[weekIndex];

  return {
    weekNumber: weekIndex + 1,
    weekTheme: week?.theme ?? "",
    dayInWeek,
    actionId: (week?.actions?.[dayInWeek - 1] ?? null)?.replace(/^action-/, '') ?? null,
  };
}
