import type { Action } from "@/utils/sanity/types/action";

export type MomentKey = "solo" | "presence" | "conversation";
export type EffortKey = NonNullable<Action["intensityLevel"]>;

export type ActionTagLabels = {
  minutesUnit: string;
  moments: Record<MomentKey, string>;
  effort: Record<EffortKey, string>;
};

export type ActionTagsData = {
  /** "15 min"; `null` when the action has no estimate. */
  minutes: string | null;
  /** `null` for `all`, and for a missing or unknown tag: "any moment" says nothing. */
  moment: { icon: "user" | "pair" | "chat"; label: string } | null;
  /** The bar count and its word (the word is spoken, not drawn). `null` when
   *  the action has no (or an unknown) intensity: no bars, no word. */
  effort: { level: 1 | 2 | 3; word: string } | null;
  /** Appended to the card's accessibility label: ", 15 minutes, A conversation, Vulnerable". */
  a11y: string;
};

const MOMENT_ICON = { solo: "user", presence: "pair", conversation: "chat" } as const;
const LEVEL = { easy: 1, moderate: 2, vulnerable: 3 } as const;

/**
 * What the card says about when and how hard, from the action's own fields.
 * Pure: the labels come in, so the CMS words and their fallbacks stay at the
 * call site.
 */
export function actionTags(
  action: Pick<Action, "estimatedMinutes" | "momentTag" | "intensityLevel">,
  labels: ActionTagLabels,
): ActionTagsData {
  // Both tags are optional in the CMS, whatever the types once promised: a
  // missing or unrecognised one is simply not shown.
  const n = action.estimatedMinutes;
  const hasMinutes = n !== undefined && n > 0;
  const momentKey =
    action.momentTag !== undefined && action.momentTag in MOMENT_ICON
      ? (action.momentTag as MomentKey)
      : null;
  const moment =
    momentKey === null
      ? null
      : { icon: MOMENT_ICON[momentKey], label: labels.moments[momentKey] };
  const effortKey =
    action.intensityLevel !== undefined && action.intensityLevel in LEVEL
      ? action.intensityLevel
      : null;
  const effort =
    effortKey === null
      ? null
      : { level: LEVEL[effortKey], word: labels.effort[effortKey] };
  return {
    minutes: hasMinutes ? `${n} ${labels.minutesUnit}` : null,
    moment,
    effort,
    // The spoken minutes are always "minutes": the visible unit is an
    // abbreviation ("min") that a screen reader would say as a word.
    a11y: [hasMinutes ? `${n} minutes` : null, moment?.label, effort?.word]
      .filter((part): part is string => part != null && part !== "")
      .map((part) => `, ${part}`)
      .join(""),
  };
}
