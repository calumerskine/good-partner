// `import type` is load-bearing: it is erased before resolution, so this module
// can be loaded in plain Node — which cannot resolve the `@/` alias.
import type { Program } from "@/utils/sanity/types/program";

/**
 * Weeks and daily actions in a program — the variables for the CMS
 * `chrome.programLengthLabel` template. Shared by the results step and the
 * first-run bridge so the two screens cannot count the same program differently.
 *
 * ponytail: the template has no plural form, so a one-week program reads
 * "1 weeks". Every published program is four weeks; add a singular field if
 * that ever changes.
 */
export function programCounts(program: Program) {
  return {
    weeks: program.weeks.length,
    actions: program.weeks.reduce((n, w) => n + (w.actions?.length ?? 0), 0),
  };
}
