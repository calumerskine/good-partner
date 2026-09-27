import { MutationCache, QueryClient, type QueryKey } from "@tanstack/react-query";

/** Real CMS content, fetched once by the gallery and copied into every sandbox. */
export type CaptureContent = [QueryKey, unknown][];

/**
 * A closed world for one capture scenario.
 *
 * - `enabled: false` by default: a hook with no `enabled` of its own (progress,
 *   event queue, pages) never fetches — it shows only what was seeded, and an
 *   `invalidateQueries` cannot pull the developer's real data back in. Hooks
 *   that set `enabled` themselves (action, completions, offering) either get
 *   seeded or fetch read-only Sanity content, which is what we want.
 * - Every mutation throws before its `mutationFn` runs, so "Mark as done",
 *   a reflection pill or "Purchase" in the gallery can never write.
 *
 * Not covered, because they are not mutations: the Profile reminder switch
 * writes the device's real AsyncStorage preference and reschedules its real
 * notifications. Direct Supabase calls are kept out by the fixtures instead —
 * see `captureAnswers` and the paywall seeds in `capture-scenarios.tsx`.
 */
export function createCaptureClient(
  content: CaptureContent,
  seed?: (qc: QueryClient) => void,
) {
  const qc = new QueryClient({
    mutationCache: new MutationCache({
      onMutate: () => {
        throw new Error("UI capture: writes are disabled");
      },
    }),
    defaultOptions: {
      queries: {
        enabled: false,
        staleTime: Infinity,
        gcTime: Infinity,
        retry: false,
      },
    },
  });
  for (const [key, data] of content) qc.setQueryData(key, data);
  seed?.(qc);
  return qc;
}

/** Holds `key` in its loading state forever. */
export function pending(qc: QueryClient, queryKey: QueryKey) {
  qc.removeQueries({ queryKey, exact: true });
  void qc.prefetchQuery({ queryKey, queryFn: () => new Promise(() => {}) });
}

/** Puts `key` in its error state. */
export function failed(qc: QueryClient, queryKey: QueryKey) {
  qc.removeQueries({ queryKey, exact: true });
  void qc.prefetchQuery({
    queryKey,
    queryFn: () => Promise.reject(new Error("UI capture: forced error")),
  });
}
