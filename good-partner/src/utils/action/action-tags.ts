import type { Action } from "@/utils/sanity/types/action";

export type MomentKey = "solo" | "presence" | "conversation";
export type EffortKey = Action["intensityLevel"];

export type ActionTagLabels = {
  minutesUnit: string;
  moments: Record<MomentKey, string>;
  effort: Record<EffortKey, string>;
};

export type ActionTagsData = {
  /** "15 min"; `null` when the action has no estimate. */
  minutes: string | null;
  /** `null` for `all`: "any moment" says nothing. */
  moment: { icon: "user" | "pair" | "chat"; label: string } | null;
  /** The bar count and its word. The word is spoken, not drawn. */
  effort: { level: 1 | 2 | 3; word: string };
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
  const n = action.estimatedMinutes;
  const hasMinutes = n !== undefined && n > 0;
  const moment =
    action.momentTag === "all"
      ? null
      : {
          icon: MOMENT_ICON[action.momentTag],
          label: labels.moments[action.momentTag],
        };
  const word = labels.effort[action.intensityLevel];
  return {
    minutes: hasMinutes ? `${n} ${labels.minutesUnit}` : null,
    moment,
    effort: { level: LEVEL[action.intensityLevel], word },
    // The spoken minutes are always "minutes": the visible unit is an
    // abbreviation ("min") that a screen reader would say as a word.
    a11y: [hasMinutes ? `${n} minutes` : null, moment?.label ?? null, word]
      .filter((part) => part !== null)
      .map((part) => `, ${part}`)
      .join(""),
  };
}
