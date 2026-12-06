import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import {
  acknowledgeEvents,
  eventsQueryKey,
  fetchPendingEvents,
  type MilestoneEvent,
} from "@/utils/supabase/api/event-queue";
import { refuseInSandbox, useOverrides } from "./overrides";

/** The pending milestones query, for the hook and for the shell's replay. */
export function eventsQuery(userId: string | null) {
  return queryOptions({
    queryKey: eventsQueryKey(userId ?? ""),
    queryFn: () => fetchPendingEvents(userId as string),
    enabled: !!userId,
  });
}

const NONE: MilestoneEvent[] = [];

/**
 * Milestones not yet played. `acknowledge` marks them played, drops them from
 * the cache and resolves after the refetch; a failure rejects and leaves the
 * cache as it was. Inside a fixture it rejects with `SandboxError`.
 */
export function useMilestones(): { pending: MilestoneEvent[]; acknowledge(ids: string[]): Promise<void> } {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const o = useOverrides();
  const q = useQuery(eventsQuery(userId));
  return {
    pending: q.data ?? NONE,
    async acknowledge(ids) {
      refuseInSandbox(o);
      const key = eventsQueryKey(userId ?? "");
      await acknowledgeEvents(ids);
      qc.setQueryData<MilestoneEvent[]>(key, (rows) => rows?.filter((e) => !ids.includes(e.id)));
      await qc.refetchQueries({ queryKey: key });
    },
  };
}
