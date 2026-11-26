// Pure: `tomorrow.check.mjs` loads this in plain Node.
import type { Program } from "@/utils/sanity/types/program";
import { computeCurrentDayInfo, DAYS_PER_WEEK } from "./compute-day.ts";

export type TomorrowInfo = {
  /** The day the card opens on: the day just kept, plus one. */
  day: number;
  /** Its action's id, without the `action-` prefix. */
  actionId: string;
  /** "Day {day} · tomorrow", or "Last day" when it is the program's last. */
  overline: "tomorrow" | "last";
  /** On a week's last day kept, the next week's theme for the band
   *  ("New week · {theme}"); otherwise null. Null for an unthemed week too. */
  newWeekTheme: string | null;
};

/**
 * Tomorrow's card, face down (spec §6.3), from the day just kept. Null once
 * the last day is kept (the finale plays) and when tomorrow's action is not in
 * the program: no card, never a placeholder. Goes through
 * `computeCurrentDayInfo`, so whatever decides a day's action decides
 * tomorrow's too.
 */
export function tomorrowInfo(
  day: number,
  totalDays: number,
  program: Program,
  swaps?: Record<string, string> | null,
): TomorrowInfo | null {
  if (day >= totalDays) return null;
  const next = computeCurrentDayInfo(day + 1, program, swaps);
  // Clamped past the program's weeks: not tomorrow's.
  if (next.dayNumber !== day + 1 || !next.actionId) return null;
  return {
    day: day + 1,
    actionId: next.actionId,
    overline: day + 1 === totalDays ? "last" : "tomorrow",
    newWeekTheme: day % DAYS_PER_WEEK === 0 && next.weekTheme ? next.weekTheme : null,
  };
}

/**
 * The card's one spoken element: "Tomorrow: Presence, 15 minutes, Together,
 * Easy". `tags` is `actionTags(…).a11y` (", 15 minutes, …"). Never the title.
 */
export function tomorrowA11y(label: string, dimensionName: string, tags: string): string {
  const rest = [dimensionName, tags.replace(/^, /, "")].filter((s) => s !== "").join(", ");
  return rest ? `${label}: ${rest}` : label;
}
