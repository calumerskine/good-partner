import { useMutation, useQueryClient } from "@tanstack/react-query";
import { actionQueryKey, fetchAction } from "@/utils/sanity/api/action";
import { saveSwaps } from "@/utils/supabase/api/swaps";
import { latestProgramQueryKey, userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

type ShuffleVariables = {
  programId: number;
  swaps: Record<string, string>;
  /** Today's new card: in the cache before the swaps land, so Today never
   *  drops to its skeleton waiting for it. */
  actionId: string;
};

/**
 * Today's shuffle: today's card exchanged with a later day's in the same week.
 * The new card is fetched first, then the swaps are written; on success the
 * enrolment in the cache is patched at once and refetched to agree with the
 * server. A failure leaves the cache alone.
 */
export function useShuffleDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ programId, swaps, actionId }: ShuffleVariables) => {
      await queryClient.fetchQuery({
        queryKey: actionQueryKey(actionId),
        queryFn: () => fetchAction(actionId),
      });
      await saveSwaps({ programId, swaps });
    },
    onSuccess: (_data, { programId, swaps }) => {
      const patch = (p: UserProgress | null | undefined) =>
        p && p.programId === programId ? { ...p, swaps } : p;
      queryClient.setQueryData<UserProgress | null>(latestProgramQueryKey, patch);
      queryClient.setQueryData<UserProgress | null>(userProgressQueryKey, patch);
      void queryClient.invalidateQueries({ queryKey: latestProgramQueryKey });
      void queryClient.invalidateQueries({ queryKey: userProgressQueryKey });
    },
  });
}
