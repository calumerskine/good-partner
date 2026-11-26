import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import {
  allCheckInsQueryKey,
  checkInsQueryKey,
  fetchAllCheckIns,
  fetchCheckIns,
  insertCheckIn,
} from "@/utils/supabase/api/check-ins";

/**
 * The program's check-ins and the weeks already taken. `isPending` is true
 * until the read has settled (and while there is no session or program yet), so
 * a consumer waits on it rather than offering a week that is already taken. A
 * failed read leaves `data` undefined and `taken` empty with `isPending` false
 * and `isError` true; the insert's duplicate handling then resolves a retaken
 * week. `taken` is memoised: the same array until the data changes.
 */
export function useCheckIns(programId: number | undefined) {
  const userId = useAuth().session?.user?.id;
  const query = useQuery({
    queryKey: checkInsQueryKey(userId, programId ?? 0),
    queryFn: () => fetchCheckIns(userId!, programId!),
    enabled: !!userId && programId != null,
  });
  const data = query.data;
  const taken = useMemo(() => data?.map((c) => c.weekNumber) ?? [], [data]);
  return { data, taken, isPending: query.isPending, isError: query.isError };
}

/**
 * The user's check-in scores across every program, for Profile's "now" and its
 * ghost. A failed read leaves `data` undefined: Profile then shows day 1 alone.
 */
export function useAllCheckIns() {
  const userId = useAuth().session?.user?.id;
  return useQuery({
    queryKey: allCheckInsQueryKey(userId),
    queryFn: () => fetchAllCheckIns(userId!),
    enabled: !!userId,
    // Optional data: one retry, then Profile shows day 1 alone.
    retry: 1,
  });
}

/** Writes a week's check-in, then refreshes the program's check-ins and Profile's. */
export function useInsertCheckIn() {
  const queryClient = useQueryClient();
  const userId = useAuth().session?.user?.id;
  return useMutation({
    mutationFn: insertCheckIn,
    // Not awaited: the result shows the server's score, not the refetches.
    onSuccess: (_row, { programId }) => {
      void queryClient.invalidateQueries({ queryKey: checkInsQueryKey(userId, programId) });
      void queryClient.invalidateQueries({ queryKey: allCheckInsQueryKey(userId) });
    },
  });
}
