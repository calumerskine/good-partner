// Pure: `assign-swaps.check.mjs` loads this in plain Node.
import type { LibraryAction } from "@/utils/sanity/types/library";
import type { Program } from "@/utils/sanity/types/program";
import { DAYS_PER_WEEK } from "./compute-day.ts";

export type { LibraryAction };

export type LivingSituation = "cohabitants" | "separated" | "ldr";

const EFFORT = { easy: 1, moderate: 2, vulnerable: 3 } as const;

const effort = (a: LibraryAction) => EFFORT[a.intensityLevel ?? "easy"];

/** The action works for that living situation: tagged with it, or with `all`.
 *  The swap and the side deck's pool share it (spec §6.2, §6.5). */
export const fits = (a: Pick<LibraryAction, "livingSituationTags">, ls: LivingSituation) =>
  a.livingSituationTags.includes("all") || a.livingSituationTags.includes(ls);

/**
 * Swap for where you live (spec §6.2). `programDays` are the program's action
 * ids in day order (no `action-` prefix). Each day whose action doesn't fit the
 * player's living situation takes a sibling from the library: same dimension,
 * fits, no more effort, not one of the program's own days and not already
 * given to an earlier day. Ranked: same moment, nearest minutes, a tag naming
 * the situation over `all`, then id. No candidate: no entry (the authored day
 * stays). Keys are 1-based day numbers as strings.
 */
export function assignSwaps(
  programDays: string[],
  livingSituation: LivingSituation | null,
  library: LibraryAction[],
): Record<string, string> {
  const swaps: Record<string, string> = {};
  if (!livingSituation) return swaps;

  const byId = new Map(library.map((a) => [a.id, a]));
  const used = new Set(programDays);

  programDays.forEach((id, i) => {
    const authored = byId.get(id);
    if (!authored || fits(authored, livingSituation)) return;

    const best = library
      .filter(
        (c) =>
          c.primaryDimensionTag === authored.primaryDimensionTag &&
          fits(c, livingSituation) &&
          effort(c) <= effort(authored) &&
          !used.has(c.id),
      )
      .sort(
        (x, y) =>
          Number(x.momentTag !== authored.momentTag) - Number(y.momentTag !== authored.momentTag) ||
          Math.abs((x.estimatedMinutes ?? 0) - (authored.estimatedMinutes ?? 0)) -
            Math.abs((y.estimatedMinutes ?? 0) - (authored.estimatedMinutes ?? 0)) ||
          Number(x.livingSituationTags.includes("all")) - Number(y.livingSituationTags.includes("all")) ||
          (x.id < y.id ? -1 : x.id > y.id ? 1 : 0),
      )[0];

    if (best) {
      swaps[String(i + 1)] = best.id;
      used.add(best.id);
    }
  });

  return swaps;
}

/**
 * `assignSwaps` for a whole program: the days are slotted by week, five to a
 * week, exactly as `computeCurrentDayInfo` finds them, so a swap's day key is
 * the same day there. A week short of five leaves empty slots (no action, so
 * never swapped); the `action-` prefix is stripped.
 */
export function assignProgramSwaps(
  program: Pick<Program, "weeks">,
  livingSituation: LivingSituation | null,
  library: LibraryAction[],
): Record<string, string> {
  const days = (program.weeks ?? []).flatMap((w) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, i) => w.actions?.[i]?.replace(/^action-/, "") ?? ""),
  );
  return assignSwaps(days, livingSituation, library);
}

/**
 * How many of a program's days don't fit the living situation (`misfit`), and
 * how many of those `assignProgramSwaps` finds no sibling for (`unswappable`;
 * they stay as authored). Counted by the same `fits` and the same assignment
 * that decide the swaps, for `check:content`'s coverage warning (spec §6.2).
 */
export function swapCoverage(
  program: Pick<Program, "weeks">,
  livingSituation: LivingSituation,
  library: LibraryAction[],
): { misfit: number; unswappable: number } {
  const byId = new Map(library.map((a) => [a.id, a]));
  const swaps = assignProgramSwaps(program, livingSituation, library);
  let misfit = 0;
  let unswappable = 0;
  (program.weeks ?? []).forEach((w, wi) => {
    for (let i = 0; i < DAYS_PER_WEEK; i++) {
      const authored = byId.get(w.actions?.[i]?.replace(/^action-/, "") ?? "");
      if (!authored || fits(authored, livingSituation)) continue;
      misfit++;
      if (!swaps[String(wi * DAYS_PER_WEEK + i + 1)]) unswappable++;
    }
  });
  return { misfit, unswappable };
}
