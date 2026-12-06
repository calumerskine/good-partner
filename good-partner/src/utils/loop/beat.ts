// Did it: the beat before the Feedback (feedback round 3, §3). The cue timeline is S1's (stamp-pose.ts).
import type { Beat } from "./types.ts";

/** The first completion of a day gets the full beat; a second one the same day (One more today) the short form:
 *  a motion seen twice in a day is kept quick. The value is ms until the Feedback rises. */
export const BEATS = { full: 1200, short: 600 } as const;

export function beatOf({ oneMore = false }: { oneMore?: boolean } = {}): Beat {
  return oneMore ? "short" : "full";
}
