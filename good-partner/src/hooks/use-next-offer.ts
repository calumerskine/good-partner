import { useQueries } from "@tanstack/react-query";
import type { DimensionId, RelationshipState, Scores } from "@/types/domain";
import { fetchSequences, sequencesQueryKey } from "@/utils/sanity/api/sequences";
import { ContentError } from "@/utils/sanity/normalise";
import { retryUnlessContent } from "@/utils/sanity/retry";
import { nextOfferOf, type NextOffer } from "./next-offer-of";
import { useOverrides } from "./overrides";
import { useAppConfig } from "./use-app-config";
import { useCopy } from "./use-copy";
import { useLoop } from "./use-loop";
import { usePrograms } from "./use-programs";

export type { NextOffer } from "./next-offer-of";

/** With no answer yet (never after onboarding), the state that bars the fewest programs. */
const NO_STATE: RelationshipState = "thriving";
/** With no baseline (never after onboarding), every dimension level: the ranking falls to its tie-breaks. */
const LEVEL: Scores = { presence: 0, expression: 0, initiative: 0, resilience: 0, curiosity: 0, reliability: 0 };

/**
 * The programs open next, ranked on today's scores (06 §4.12). A program whose sequences fail with `ContentError`
 * cannot start and is left out of every list, never an error. `status` is `loading` while a needed query is
 * pending, `error` when one failed with anything else; while not ready the lists are empty.
 *
 * The sequences are read only when the offer can be shown: the run in hand is completed, or the caller names a
 * state. Otherwise (an active run, a guest in onboarding) nothing is fetched and the status stays `loading`; the
 * region is mounted for the app's life and would otherwise ask Sanity for every program at each launch.
 */
export function useNextOffer(state?: RelationshipState): NextOffer {
  const o = useOverrides();
  const loop = useLoop();
  const programs = usePrograms();
  const config = useAppConfig();
  const copy = useCopy();

  const finished = [...loop.history, ...(loop.run?.status === "completed" ? [loop.run] : [])];
  const completedIds = finished.map((r) => r.programId);
  const wanted = state !== undefined || loop.run?.status === "completed";
  const open = o ? [] : (programs.data ?? []).filter((p) => !completedIds.includes(p.programId));
  const sequences = useQueries({
    queries: open.map((p) => ({
      queryKey: sequencesQueryKey(p.programId),
      queryFn: () => fetchSequences(p.programId),
      retry: retryUnlessContent,
      enabled: wanted,
    })),
  });

  const s = state ?? loop.profile?.relationshipState ?? NO_STATE;
  const empty: NextOffer = { status: "loading", state: s, recommended: null, others: [], locked: [] };
  // An error counts only with no data: a failed background refetch keeps what was cached (react-query v5 sets
  // the error beside it).
  const lost = (q: { isError: boolean; data: unknown }) => q.isError && q.data === undefined;
  const otherError = sequences.some((q) => lost(q) && !(q.error instanceof ContentError));
  if (loop.status === "error" || lost(programs) || lost(config) || otherError) return { ...empty, status: "error" };
  if (!o && !wanted) return empty;
  if (loop.status !== "ready" || !programs.data || !config.data || sequences.some((q) => q.isPending)) return empty;

  const cannotStart = o
    ? o.cannotStart
    : open.filter((_, i) => lost(sequences[i]) && sequences[i].error instanceof ContentError).map((p) => p.programId);
  const last = finished.at(-1);
  const after = programs.data.find((p) => p.programId === last?.programId)?.nextPrograms ?? [];
  const names = new Map(config.data.dimensions.map((d) => [d.id, d.name]));
  return {
    status: "ready",
    ...nextOfferOf({
      programs: programs.data,
      state: s,
      scores: loop.scores ?? LEVEL,
      completedIds,
      after,
      cannotStart,
      copy: copy.today.programScreen,
      nameOf: (d: DimensionId) => names.get(d) ?? d,
    }),
  };
}
