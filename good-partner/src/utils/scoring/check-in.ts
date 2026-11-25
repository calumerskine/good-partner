import { DAYS_PER_WEEK } from "../program/compute-day.ts";
import { isScoredQuestion } from "./calculate-scores.ts";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";
import type { Program } from "@/utils/sanity/types/program";

/**
 * A week's check-in questions: the dimension's scored questions from the live
 * onboarding quiz, with their original wording. Never the blind-spot or
 * open-text question, and never from the action library.
 */
export function checkInQuestions(
  questions: OnboardingQuestion[],
  dimension: string,
): OnboardingQuestion[] {
  return questions.filter((q) => isScoredQuestion(q, dimension));
}

/**
 * "Now" per dimension: its latest check-in, or its day-1 baseline when it has
 * none. The baseline is never rewritten, and a dimension with only a baseline
 * keeps it.
 */
export function currentScores(
  baseline: Record<string, number>,
  checkIns: { dimension: string; score: number; created_at: string }[],
): Record<string, number> {
  const latest = new Map<string, { score: number; at: number }>();
  for (const c of checkIns) {
    const at = Date.parse(c.created_at);
    const seen = latest.get(c.dimension);
    if (!seen || at > seen.at) latest.set(c.dimension, { score: c.score, at });
  }
  const now = { ...baseline };
  for (const [dimension, { score }] of latest) now[dimension] = score;
  return now;
}

type Offer = { week: number; dimension: string };

/**
 * Where a week's check-in is offered (spec §6.7). `day` is the program day on
 * screen and `keptToday` says that day is kept, so the kept days are
 * `day` or `day - 1`. A week `w` completes when day `5w` is kept. `complete`
 * means the program is finished (its final day kept, on this or an earlier
 * day), so every day counts as kept.
 *
 * - `today`: the day a week before the last was just kept, and not yet taken.
 * - `board`: every such kept week not yet taken, for a later day only (never
 *   the week `today` offers), while the program is still running. It closes
 *   when the final day is kept.
 * - `profileWeek4`: the final week, once the program is complete, until taken.
 */
export function checkInOffers(p: {
  day: number;
  totalDays: number;
  keptToday: boolean;
  complete: boolean;
  program: Program;
  taken: number[];
}): { today: Offer | null; board: number[]; profileWeek4: Offer | null } {
  const { day, totalDays, keptToday, complete, program, taken } = p;
  const lastWeek = Math.floor(totalDays / DAYS_PER_WEEK);
  const keptDays = complete ? totalDays : keptToday ? day : day - 1;
  const offer = (week: number): Offer => ({
    week,
    dimension:
      program.weeks[week - 1]?.focusDimension ?? program.primaryDimension,
  });
  const open = (week: number) => !taken.includes(week);

  const justKept = !complete && keptToday && day % DAYS_PER_WEEK === 0 ? day / DAYS_PER_WEEK : 0;
  const today =
    justKept >= 1 && justKept < lastWeek && open(justKept) ? offer(justKept) : null;

  const running = keptDays < totalDays;
  const board: number[] = [];
  if (running) {
    for (let week = 1; week < lastWeek; week++) {
      if (keptDays >= week * DAYS_PER_WEEK && open(week) && week !== today?.week) {
        board.push(week);
      }
    }
  }

  const profileWeek4 =
    keptDays >= totalDays && lastWeek >= 1 && open(lastWeek) ? offer(lastWeek) : null;

  return { today, board, profileWeek4 };
}
