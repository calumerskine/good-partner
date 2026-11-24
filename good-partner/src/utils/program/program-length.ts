// `import type` is load-bearing: it is erased before resolution, so this module
// can be loaded in plain Node — which cannot resolve the `@/` alias.
import type { Program } from "@/utils/sanity/types/program";

/**
 * Weeks and daily actions in a program — the variables for the CMS
 * `chrome.programWeeksLabel` and `chrome.programActionsLabel` templates. Shared
 * by the program card, the overview and the bridge so no two screens count the
 * same program differently.
 *
 * ponytail: the templates have no plural form, so a one-week program reads
 * "1 weeks". Every published program is four weeks; add a singular field if
 * that ever changes.
 */
export function programCounts(program: Program) {
  return {
    weeks: program.weeks.length,
    actions: program.weeks.reduce((n, w) => n + (w.actions?.length ?? 0), 0),
  };
}
