// `import type` is load-bearing: weakest.check.mjs loads this module in plain Node,
// which erases type imports but cannot resolve the `@/` alias at runtime.
import type { AppDimension } from "@/utils/sanity/types/app-config";

/**
 * The two dimensions the user scored lowest on, weakest first. Shared by the
 * results step and the first-run bridge so they never disagree about which
 * dimension is "weakest".
 *
 * `Array.prototype.sort` is spec-guaranteed stable, which is what makes a tie
 * resolve to config order instead of arbitrarily — don't "fix" a tie with a
 * secondary sort key.
 */
export function weakestTwo(
  scores: Record<string, number>,
  dimensions: AppDimension[],
) {
  return dimensions
    .map((d) => ({ id: d.id, name: d.name, score: scores[d.id] ?? 0 }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 2);
}
