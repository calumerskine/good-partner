// §4.6 Program ranking (data model M §4.6), the one reason, Start here and the next-program lists (design §12).
import type { DimensionId, RelationshipState, Scores } from "@/types/domain";
import type { NextProgramsResult, ProgramShape, ReasonCopy } from "./types.ts";

/** Lowest score on the primary dimension first, ties by the supporting dimension, then by program number. A strained
 *  user's candidates are only 2 and 7. prefer: the finished program's `nextPrograms`, in the owner's order. After a
 *  program it breaks a tie before the supporting dimension does; it never lifts a program over one with a lower
 *  score. Generic, so the caller's own program objects come back. */
export function rankPrograms<P extends ProgramShape>({ programs, state, scores, completedIds = [], prefer = [] }: {
  programs: P[];
  state: RelationshipState;
  scores: Scores;
  completedIds?: number[];
  prefer?: number[];
}): P[] {
  const order = (p: P) => (prefer.includes(p.id) ? prefer.indexOf(p.id) : prefer.length);
  return programs
    .filter((p) => p.eligibility.includes(state) && (p.minCompleted ?? 0) <= completedIds.length && !completedIds.includes(p.id))
    .sort((a, b) => scores[a.primary] - scores[b.primary] || order(a) - order(b) || scores[a.supporting] - scores[b.supporting] || a.id - b.id);
}

/** The one reason (FB 2). Strained: the program's own, since the state picked it. Otherwise the score line, which
 *  only ever names the program's primary dimension. "The most room to grow" is said only where it is true: on the
 *  recommended program and any other built on an equally low score. An empty ranking counts as lowest. */
export function programReason<P extends ProgramShape>({ program, state, ranked, scores, copy, nameOf }: {
  program: P;
  state: RelationshipState;
  ranked: P[];
  scores: Scores;
  copy: ReasonCopy;
  nameOf: (d: DimensionId) => string;
}): string {
  if (state === "strained" && program.reason) return program.reason;
  const lowest = !ranked.length || scores[program.primary] === scores[ranked[0].primary];
  return (lowest ? copy.scoreReason : copy.otherReason).replace("{dimension}", nameOf(program.primary));
}

/** Results' one Start here marker: always the recommended program's primary dimension (FB 3). */
export function startHere(ranked: ProgramShape[]): DimensionId | null {
  return ranked.length ? ranked[0].primary : null;
}

/** The next-program screen: the programs open to the state, ranked on today's scores (§4.6), and the ones the state
 *  allows that still wait on a count of finished programs, with how many are left to do. */
export function nextPrograms<P extends ProgramShape>({ programs, state, scores, completedIds = [], after = [] }: {
  programs: P[];
  state: RelationshipState;
  scores: Scores;
  completedIds?: number[];
  after?: number[];
}): NextProgramsResult<P> {
  const ranked = rankPrograms({ programs, state, scores, completedIds, prefer: after });
  const locked = programs
    .filter((p) => p.eligibility.includes(state) && !completedIds.includes(p.id) && (p.minCompleted ?? 0) > completedIds.length)
    .map((p) => ({ program: p, toGo: p.minCompleted - completedIds.length }));
  return { ranked, locked };
}
