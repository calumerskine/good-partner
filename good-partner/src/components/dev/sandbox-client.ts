import { MutationCache, QueryClient, type QueryKey } from "@tanstack/react-query";
import type { Fixture, FixtureContent } from "./fixtures.ts";

/**
 * A closed world for one gallery scenario (the port of `capture-client`).
 * Queries never fetch: every query's options are forced to `enabled: false`
 * and a `queryFn` that rejects, over whatever the hook passed (a hook's own
 * `enabled` or `queryFn` would otherwise win over a client default), so a hook
 * shows only what was seeded and neither an invalidation nor a `fetchQuery`
 * can pull real data in. Every mutation throws before its `mutationFn` runs.
 * Content is seeded under F3's keys, the user's rows under F1's for
 * `fixture.userId`, and the store's two queries with null.
 */
/**
 * F3's content keys and F1's row keys, spelled out here so this module runs in Node without their clients.
 * `sandbox-client.check.mjs` reads the sources and fails if any of them is renamed.
 */
export const SANDBOX_KEYS = {
  copy: ["sanity", "copy"] as QueryKey,
  programs: ["sanity", "programs"] as QueryKey,
  actions: ["sanity", "actions"] as QueryKey,
  appConfig: ["sanity", "app-config"] as QueryKey,
  onboarding: ["sanity", "onboarding"] as QueryKey,
  sequences: (programId: number): QueryKey => ["sanity", "sequences", programId],
  profile: (userId: string): QueryKey => ["db", "profile", userId],
  runs: (userId: string): QueryKey => ["db", "runs", userId],
  completions: (userId: string): QueryKey => ["db", "completions", userId],
  events: (userId: string): QueryKey => ["db", "events", userId],
  days: (runId: string): QueryKey => ["db", "days", runId],
  swaps: (runId: string): QueryKey => ["db", "swaps", runId],
  customerInfo: ["revenuecat", "customer-info"] as QueryKey,
  offerings: ["revenuecat", "offerings"] as QueryKey,
};

/** What a sandboxed query rejects with if anything asks it to fetch. */
export const SANDBOX_FETCH = "sandbox: nothing fetches";

/** Set while `pending` and `failed` build their own states. */
let building = false;

export function createSandboxClient(fixture: Fixture, content: FixtureContent): QueryClient {
  const keys = SANDBOX_KEYS;
  const qc = new QueryClient({
    mutationCache: new MutationCache({
      onMutate: () => {
        throw new Error("sandbox: writes are disabled");
      },
    }),
    defaultOptions: {
      queries: { enabled: false, staleTime: Infinity, gcTime: Infinity, retry: false },
      mutations: { retry: false },
    },
  });
  const base = qc.defaultQueryOptions.bind(qc);
  qc.defaultQueryOptions = ((options) => {
    const o = base(options);
    if (building) return o;
    return { ...o, enabled: false, queryFn: () => Promise.reject(new Error(SANDBOX_FETCH)) };
  }) as typeof qc.defaultQueryOptions;

  const seed = (key: QueryKey, data: unknown) => qc.setQueryData(key, data);
  seed(keys.customerInfo, null);
  seed(keys.offerings, null);
  seed(keys.copy, content.copy);
  seed(keys.programs, content.programs);
  seed(keys.actions, content.actions);
  seed(keys.appConfig, content.config);
  if (content.onboarding) seed(keys.onboarding, content.onboarding);
  for (const [id, docs] of Object.entries(content.sequences)) seed(keys.sequences(Number(id)), docs);

  const uid = fixture.userId;
  seed(keys.profile(uid), fixture.profile);
  seed(keys.runs(uid), fixture.runs);
  seed(keys.completions(uid), fixture.completions);
  seed(keys.events(uid), fixture.events);
  const active = fixture.runs.filter((r) => r.status === "active");
  const completed = fixture.runs.filter((r) => r.status === "completed");
  const inHand = active[active.length - 1] ?? completed[completed.length - 1];
  if (inHand) {
    seed(keys.days(inHand.id), fixture.days.filter((d) => d.runId === inHand.id));
    seed(keys.swaps(inHand.id), fixture.swaps.filter((s) => s.runId === inHand.id));
  }
  return qc;
}

/** Holds `key` in its loading state forever. */
export function pending(qc: QueryClient, queryKey: QueryKey): void {
  qc.removeQueries({ queryKey, exact: true });
  building = true;
  void qc.prefetchQuery({ queryKey, queryFn: () => new Promise(() => {}) });
  building = false;
}

/** Puts `key` in its error state. */
export function failed(qc: QueryClient, queryKey: QueryKey): void {
  qc.removeQueries({ queryKey, exact: true });
  building = true;
  void qc.prefetchQuery({ queryKey, queryFn: () => Promise.reject(new Error("sandbox: forced error")) });
  building = false;
}
