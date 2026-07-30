// `import type` is load-bearing: match-program.check.mjs loads this module in plain Node,
// which erases type imports but cannot resolve the `@/` alias at runtime.
import type { Program } from "@/utils/sanity/types/program";

export type RankedProgram = {
  program: Program;
  score: number;
  eligible: boolean;
};

export function rankPrograms(params: {
  dimensionScores: Record<string, number>;
  relationshipState: string;
  programs: Program[];
}): RankedProgram[] {
  const { dimensionScores, relationshipState, programs } = params;

  const sortedDimensions = Object.entries(dimensionScores).sort(
    ([, a], [, b]) => a - b,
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

    return { program, score, eligible };
  });

  return scored.sort((a, b) => b.score - a.score);
}
