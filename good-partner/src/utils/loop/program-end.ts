// The end of a program (design §12).
import type { EndStep, Entitlements } from "./types.ts";

/** What follows action 20, one step at a time: the program moment, the sealed letter if one is waiting, then what
 *  comes next by entitlement. A subscriber chooses; someone who already holds a program they have not done starts
 *  it; everyone else meets the upgrade. Asked again from Today's finished state, it skips what has been seen. */
export function programEndStep({ momentSeen, letter, entitlements: e, completedIds }: {
  momentSeen: boolean;
  letter: { sealed: boolean; opened: boolean };
  entitlements: Entitlements;
  completedIds: number[];
}): EndStep {
  if (!momentSeen) return { step: "moment" };
  if (letter.sealed && !letter.opened) return { step: "letter" };
  if (e.loading) return { step: "pending" };
  if (e.premium) return { step: "choose" };
  const held = (e.programs ?? []).find((id) => !completedIds.includes(id));
  return held == null ? { step: "upgrade" } : { step: "start", programId: held };
}

/** How many of a program's 20 actions the user has already done, in any earlier run. Action ids are strings. */
export function repeats(sequenceIds: string[], doneIds: string[]): number {
  return sequenceIds.filter((id) => doneIds.includes(id)).length;
}
