// The next-program offer as a pure rule (06 §5.8). Imports `@/` only as types and its siblings by relative path.
import type { DimensionId, RelationshipState, Scores } from "@/types/domain";
import type { ReasonCopy } from "@/utils/loop/types";
import type { Program } from "@/utils/sanity/types/program";
import { nextPrograms, programReason } from "../utils/loop/rank-programs.ts";
import { toShape } from "./loop/adapt.ts";

export type NextOffer = {
  status: "loading" | "error" | "ready";
  state: RelationshipState;
  recommended: { program: Program; reason: string } | null;
  others: { program: Program; reason: string }[];
  locked: { program: Program; toGo: number }[];
};

/**
 * The programs open next, ranked on today's scores: the first is recommended, the rest follow in order, each with
 * its one reason; the ones still waiting on a count of finished programs come last with how many are left. A
 * program in `cannotStart` (no usable sequence) is in no list.
 */
export function nextOfferOf(i: {
  programs: Program[];
  state: RelationshipState;
  scores: Scores;
  completedIds: number[];
  /** The finished program's `nextPrograms`, in the owner's order. */
  after: number[];
  cannotStart: number[];
  copy: ReasonCopy;
  nameOf(d: DimensionId): string;
}): Omit<NextOffer, "status"> {
  const startable = i.programs.filter((p) => !i.cannotStart.includes(p.programId));
  const byId = new Map(startable.map((p) => [p.programId, p]));
  const shapes = startable.map(toShape);
  const { ranked, locked } = nextPrograms({
    programs: shapes,
    state: i.state,
    scores: i.scores,
    completedIds: i.completedIds,
    after: i.after,
  });
  const withReason = ranked.map((shape) => ({
    program: byId.get(shape.id) as Program,
    reason: programReason({ program: shape, state: i.state, ranked, scores: i.scores, copy: i.copy, nameOf: i.nameOf }),
  }));
  return {
    state: i.state,
    recommended: withReason[0] ?? null,
    others: withReason.slice(1),
    locked: locked.map((l) => ({ program: byId.get(l.program.id) as Program, toGo: l.toGo })),
  };
}
