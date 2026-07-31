// `import type` is load-bearing: it is erased before resolution, so this module
// can be loaded in plain Node — which cannot resolve the `@/` alias.
import type { Program } from "@/utils/sanity/types/program";

/**
 * "4 weeks · 20 daily actions". Shared by the results step and the first-run
 * bridge so the two screens cannot describe the same program differently.
 *
 * Counts the real `actions` arrays rather than assuming five a week, which is
 * what the ruler's `weeks * 5` does — `check:content` asserts every week holds
 * exactly five, so the two agree on any published program.
 */
export function programLength(program: Program) {
  const weeks = program.weeks.length;
  const actions = program.weeks.reduce((n, w) => n + (w.actions?.length ?? 0), 0);
  return `${weeks} ${weeks === 1 ? "week" : "weeks"} · ${actions} daily actions`;
}
