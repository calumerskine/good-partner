import type { Action } from "./action";

/** One library action as the swap and the side deck read it: the tags, not the copy. */
export type LibraryAction = Pick<
  Action,
  | "primaryDimensionTag"
  | "livingSituationTags"
  | "relationshipStateTags"
  | "momentTag"
  | "intensityLevel"
  | "estimatedMinutes"
> & {
  /** The action's `actionId`, without the `action-` prefix. */
  id: string;
};
