import { useQuery } from "@tanstack/react-query";
import { useActionSummaries } from "@/hooks/use-action";
import { feltSummary, FELT_MIN, type FeltSummary } from "@/utils/profile/profile-facts";
import {
  fetchReflectionCounts,
  reflectionCountsQueryKey,
} from "@/utils/supabase/api/completions";

/**
 * Profile's "how it's felt" across every program: the counts per word, a
 * pattern when there is one, and how many lines are written. `felt` is null
 * under five reflections, and while or if the read fails: those sections are
 * simply absent, never an error. The lines are a number only; their text is
 * never fetched.
 */
export function useReflectionCounts(): {
  felt: FeltSummary | null;
  lines: number;
  isFetching: boolean;
} {
  const counts = useQuery({
    queryKey: reflectionCountsQueryKey,
    queryFn: fetchReflectionCounts,
  });
  const days = counts.data?.days ?? [];
  // The dimension of each action only matters for the pattern, which needs
  // five reflections first: below that, no Sanity read is made.
  const ids = days.length >= FELT_MIN ? [...new Set(days.map((d) => d.actionId))] : [];
  const summaries = useActionSummaries(ids);
  const felt = feltSummary(
    days.map((d) => ({
      reflection: d.reflection,
      dimensionId: summaries.data?.[d.actionId]?.dimension ?? null,
    })),
  );
  return {
    felt,
    lines: counts.data?.lines ?? 0,
    isFetching: counts.isFetching,
  };
}
