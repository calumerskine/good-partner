// §4.4 Scores (data model M §4.4), and the two readings of them the screens name: the strongest and the lowest.
import type { DimensionId, Scores } from "@/types/domain";

/** It never goes down. completions carry the dimension of the action that was done. */
export function scores({ baseline, completions, steps, completedPrimaries }: {
  baseline: Scores;
  completions: { dimension: DimensionId }[];
  steps: { perAction: number; completionBonus: number };
  completedPrimaries: DimensionId[];
}): Scores {
  const out = {} as Scores;
  for (const d of Object.keys(baseline) as DimensionId[])
    out[d] = Math.min(
      100,
      baseline[d] + steps.perAction * completions.filter((c) => c.dimension === d).length + steps.completionBonus * completedPrimaries.filter((p) => p === d).length,
    );
  return out;
}

/** What each score has gained since the quiz (FB 25). A dimension that has not moved is left out: nothing is
 *  shown at zero, and a score never goes down. */
export function gains(scores: Scores, baseline: Scores): Partial<Scores> {
  const out: Partial<Scores> = {};
  for (const d of Object.keys(scores) as DimensionId[]) if (scores[d] > baseline[d]) out[d] = scores[d] - baseline[d];
  return out;
}

/** The strength the analysis names first: the highest score that is not the dimension the program works on. */
export function strongest(scores: Partial<Scores>, order: DimensionId[], except: DimensionId | null = null): DimensionId | null {
  return order.filter((d) => d !== except && d in scores).sort((a, b) => scores[b]! - scores[a]! || order.indexOf(a) - order.indexOf(b))[0] ?? null;
}

/** Where to grow: the lowest score. A tie goes to the config order, as Strongest does. */
export function lowest(scores: Partial<Scores>, order: DimensionId[]): DimensionId | null {
  return order.filter((d) => d in scores).sort((a, b) => scores[a]! - scores[b]! || order.indexOf(a) - order.indexOf(b))[0] ?? null;
}
