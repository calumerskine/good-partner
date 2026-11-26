// `import type` is load-bearing: match-program.check.mjs loads this module in plain Node,
// which erases type imports but cannot resolve the `@/` alias at runtime.
import type { Program } from "@/utils/sanity/types/program";

export type RankedProgram = {
  program: Program;
  score: number;
  eligible: boolean;
  /** The user has already finished this program. */
  completed: boolean;
  /** Not enough programs finished yet: `minCompletedPrograms` exceeds how many are done. */
  locked: boolean;
};

export function rankPrograms(params: {
  dimensionScores: Record<string, number>;
  relationshipState: string;
  programs: Program[];
  completedProgramIds?: number[];
  /**
   * The app config's dimension ids, in order. Breaks a tie between equal
   * scores the way `weakestTwo` does, so the ranking and the "your lowest
   * score" copy agree on which tied dimension is the weakest. Without it a tie
   * falls to the scores' key order, which differs between a fresh quiz and
   * the same scores read back from jsonb.
   */
  order?: string[];
}): RankedProgram[] {
  const { dimensionScores, relationshipState, programs } = params;
  const completedProgramIds = params.completedProgramIds ?? [];
  const order = params.order ?? [];
  // A dimension the order does not name sorts after those it does.
  const place = (id: string) => {
    const i = order.indexOf(id);
    return i === -1 ? order.length : i;
  };

  const sortedDimensions = Object.entries(dimensionScores).sort(
    ([idA, a], [idB, b]) => a - b || place(idA) - place(idB),
  );
  const weakestDimension = sortedDimensions[0]?.[0];
  const secondWeakestDimension = sortedDimensions[1]?.[0];

  const scored: RankedProgram[] = programs.map((program) => {
    const eligible =
      !program.eligibilityCriteria?.length ||
      program.eligibilityCriteria.some((c) => c === relationshipState);

    let score = eligible ? 0 : -10;

    if (weakestDimension) {
      if (program.primaryDimension === weakestDimension) {
        score += 2;
      } else if (program.supportingDimension === weakestDimension) {
        score += 1;
      }
    }

    if (
      secondWeakestDimension &&
      program.primaryDimension === secondWeakestDimension
    ) {
      score += 1;
    }

    // Sanity returns null, not undefined, for a missing field.
    const locked = (program.minCompletedPrograms ?? 0) > completedProgramIds.length;
    const completed = completedProgramIds.includes(program.programId);

    return { program, score, eligible, completed, locked };
  });

  return scored.sort((a, b) => b.score - a.score);
}

export type ProgramOffer = {
  best?: RankedProgram;
  alternatives: RankedProgram[];
  locked: RankedProgram[];
};

/**
 * What a user is offered from a ranking: one best program, a few alternatives, and the
 * programs they would be offered if a lock were open. Only eligible programs are ever
 * offered or listed as locked, and a finished program is never either.
 *
 * `after` is the finished program's `nextPrograms`. The best-scoring one still available
 * wins (ties keep `after` order); when none is available the plain score ranking decides.
 */
export function programOffer(
  ranked: RankedProgram[],
  opts: { alternatives?: number; after?: number[] } = {},
): ProgramOffer {
  const available = ranked.filter((r) => r.eligible && !r.locked && !r.completed);
  const after = [...new Set(opts.after ?? [])];

  // `after` order is the tiebreak, and Array.prototype.sort is stable.
  const candidates = after
    .map((id) => available.find((r) => r.program.programId === id))
    .filter((r): r is RankedProgram => r !== undefined)
    .sort((a, b) => b.score - a.score);

  const best = candidates[0] ?? available[0];
  const rest = [
    ...candidates.slice(1),
    ...available.filter((r) => !candidates.includes(r) && r !== best),
  ];

  return {
    best,
    alternatives: rest.slice(0, opts.alternatives ?? 1),
    locked: ranked.filter((r) => r.eligible && r.locked && !r.completed),
  };
}

/** How many of the two weakest dimensions a program's own two dimensions cover. */
export function matchCoverage(
  program: Program,
  weakestIds: string[],
): "both" | "one" | "none" {
  const own = [program.primaryDimension, program.supportingDimension];
  const hits = weakestIds.filter((id) => own.includes(id)).length;
  return hits >= 2 ? "both" : hits === 1 ? "one" : "none";
}
