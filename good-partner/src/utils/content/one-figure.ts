// Type-only `@/` import: `content.check.mjs` and `npm run check` load this in plain Node.
import type { TodayPage } from "@/utils/sanity/types/pages";

/**
 * One figure per screen: the ruler's numeral. Each entry names a Today /
 * celebration field whose copy sits beside that numeral, and the variables that
 * would print the same number again.
 */
const DAY = /\{day\}/;
const DAYS = /\{days\}/;
const TOTAL = /\{total\}/;

const RULES: [string, (p: TodayPage) => string | undefined, RegExp][] = [
  ["stepCaption", (p) => p.stepCaption, DAY],
  ["doneTodayHeading", (p) => p.doneTodayHeading, DAY],
  ["actionCompleteState.heading", (p) => p.actionCompleteState?.heading, DAY],
  ["actionCompleteState.body", (p) => p.actionCompleteState?.body, DAY],
  ["weekCompleteState.heading", (p) => p.weekCompleteState?.heading, DAYS],
  ["weekCompleteState.body", (p) => p.weekCompleteState?.body, DAYS],
  ["programCompleteState.heading", (p) => p.programCompleteState?.heading, TOTAL],
  ["programCompleteState.body", (p) => p.programCompleteState?.body, TOTAL],
];

/** Human-readable problems, empty when the page keeps to one figure. */
export function restatedFigures(page: TodayPage | null | undefined): string[] {
  if (!page) return [];
  return RULES.flatMap(([field, read, pattern]) =>
    pattern.test(read(page) ?? "")
      ? [`todayPage.${field} repeats ${pattern.source.replace(/\\/g, "")} — the ruler numeral already shows it`]
      : [],
  );
}
