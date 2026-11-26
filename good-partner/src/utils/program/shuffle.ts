// Pure: `shuffle.check.mjs` loads this in plain Node.
import type { Program } from "@/utils/sanity/types/program";
import { computeCurrentDayInfo, DAYS_PER_WEEK } from "./compute-day.ts";

/** A day later in the open day's week whose card the player can take today. */
export type ShuffleChoice = { day: number; actionId: string };

/**
 * The open day's shuffle: the days after it in its week (never past the
 * program's last day), each with the action it would be dealt. Kept days are
 * behind the open day, so none is offered; the week's last day offers nothing.
 */
export function shuffleChoices(
  day: number,
  totalDays: number,
  program: Program,
  swaps?: Record<string, string> | null,
): ShuffleChoice[] {
  const weekEnd = Math.min(Math.ceil(day / DAYS_PER_WEEK) * DAYS_PER_WEEK, totalDays);
  const today = computeCurrentDayInfo(day, program, swaps).actionId;
  const choices: ShuffleChoice[] = [];
  for (let d = day + 1; d <= weekEnd; d++) {
    const id = computeCurrentDayInfo(d, program, swaps).actionId;
    if (id && id !== today) choices.push({ day: d, actionId: id });
  }
  return choices;
}

/**
 * The enrolment's swaps with two days exchanged: today takes `choice`'s card
 * and `choice`'s day takes today's, so the week still holds every card. A day
 * left on its authored action drops out of the map.
 */
export function exchangeDays(
  day: number,
  choice: ShuffleChoice,
  program: Program,
  swaps?: Record<string, string> | null,
): Record<string, string> {
  const next: Record<string, string> = { ...(swaps ?? {}) };
  const today = computeCurrentDayInfo(day, program, swaps);
  const other = computeCurrentDayInfo(choice.day, program, swaps);
  const set = (d: number, authored: string | null, id: string | null) => {
    if (!id || id === authored) delete next[String(d)];
    else next[String(d)] = id;
  };
  set(day, today.authoredActionId, other.actionId);
  set(choice.day, other.authoredActionId, today.actionId);
  return next;
}

/** The action ids a week authors (no swaps), for telling a shuffle from a
 *  swap made for where the player lives. */
export function weekAuthoredIds(day: number, program: Program): string[] {
  const week = program.weeks[Math.floor((day - 1) / DAYS_PER_WEEK)];
  return (week?.actions ?? []).map((id) => id.replace(/^action-/, ""));
}
