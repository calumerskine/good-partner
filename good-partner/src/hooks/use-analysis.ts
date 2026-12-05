import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { analysisKey, analysisView, type View } from "@/components/onboarding/account/analysis-view";
import type { DimensionId, LivingSituation, RelationshipState, Scores } from "@/types/domain";
import { analysisAccepts } from "@/utils/loop/analysis";
import { fetchAnalysis } from "@/utils/supabase/api/analysis";

export type AnalysisInput = {
  scores: Scores;
  state: RelationshipState;
  living: LivingSituation;
  freeText: string | null;
  answers: { question: string; answer: string; dimension: DimensionId | null }[];
  blindSpot: DimensionId | null;
  togetherMonths: number;
  primary: DimensionId;
  top: DimensionId;
  fallback: string;
  programNames: string[];
  timeoutMs: number;
};

/** The first view that left `loading`, per input, for this run of the app: a return to Results shows exactly it. */
const settled = new Map<string, View>();

/**
 * The analysis on Results (10 §4.8). `input` is null until the quiz is complete; `cached` is the text stored with
 * the answers. Asks the function once per input, under the guest session, and shows the fallback when it fails,
 * refuses, or takes longer than `timeoutMs`. Once a view leaves `loading` it never changes in this run.
 */
export function useAnalysis(
  input: AnalysisInput | null,
  cached?: string | null,
): { status: "loading" | "ready" | "fallback"; text: string } {
  const key = input ? analysisKey(input) : null;
  const done = key ? settled.get(key) : undefined;
  const timeoutMs = input?.timeoutMs ?? 0;
  const q = useQuery({
    queryKey: ["analysis", key],
    // No `signal`: react-query would abort the request when Results unmounts and ask again on the way back, a
    // second model call for the same input (code review 10, finding 7). `timeoutMs` already bounds the request,
    // and its answer lands in the cache for the return.
    queryFn: () => {
      if (!input) throw new Error("analysis: no input");
      const { timeoutMs: ms, ...body } = input;
      return fetchAnalysis(body, undefined, ms);
    },
    enabled: input != null && !cached && !done,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const [timedOutKey, setTimedOutKey] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    const t = setTimeout(() => setTimedOutKey(key), timeoutMs);
    return () => clearTimeout(t);
  }, [key, timeoutMs]);

  const view = analysisView({
    input,
    cached,
    settled: done,
    data: q.data,
    error: q.isError,
    timedOut: timedOutKey !== null && timedOutKey === key,
    accepts: analysisAccepts,
  });

  useEffect(() => {
    if (key && view.status !== "loading" && !settled.has(key)) settled.set(key, view);
  }, [key, view]);

  return view;
}
