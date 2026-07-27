import { Program } from "@/utils/sanity/types/program";

export function matchProgram(params: {
  dimensionScores: Record<string, number>;
  relationshipState: string;
  programs: Program[];
}): {
  program: Program;
  reason: string;
} | null {
  const { dimensionScores, relationshipState, programs } = params;

  // Step 1: Filter eligible programs
  const eligible = programs.filter((program) => {
    if (!program.eligibilityCriteria || program.eligibilityCriteria.length === 0) {
      return true;
    }
    return program.eligibilityCriteria.some((c) => c === relationshipState);
  });

  if (eligible.length === 0) {
    return null;
  }

  // Step 2: Find user's weakest dimensions (sorted by score ascending)
  const sortedDimensions = Object.entries(dimensionScores).sort(
    ([, a], [, b]) => a - b
  );

  const weakestDimension = sortedDimensions[0]?.[0];
  const secondWeakestDimension = sortedDimensions[1]?.[0];

  // Step 3: Score each eligible program
  const scored = eligible.map((program) => {
    let score = 0;

    if (weakestDimension) {
      if (program.primaryDimension === weakestDimension) {
        score += 2;
      } else if (program.supportingDimension === weakestDimension) {
        score += 1;
      }
    }

    if (secondWeakestDimension && program.primaryDimension === secondWeakestDimension) {
      score += 1;
    }

    return { program, score };
  });

  // Step 4: Pick the highest-scored program (stable: first on tie)
  const best = scored.reduce((prev, curr) =>
    curr.score > prev.score ? curr : prev
  );

  // Step 5: Build the reason string
  let reason: string;

  if (weakestDimension && best.program.primaryDimension === weakestDimension) {
    reason = `Matched on primary dimension: ${weakestDimension}`;
  } else if (weakestDimension && best.program.supportingDimension === weakestDimension) {
    reason = `Matched on supporting dimension: ${weakestDimension}`;
  } else if (
    secondWeakestDimension &&
    best.program.primaryDimension === secondWeakestDimension
  ) {
    reason = `Matched on second-weakest dimension: ${secondWeakestDimension}`;
  } else {
    reason = "Best available for your relationship state";
  }

  // Step 6: Return result
  return { program: best.program, reason };
}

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
