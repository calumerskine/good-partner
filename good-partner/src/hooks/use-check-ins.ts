import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import {
  checkInsQueryKey,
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

/** Writes a week's check-in, then refreshes the program's check-ins. */
export function useInsertCheckIn() {
  const queryClient = useQueryClient();
  const userId = useAuth().session?.user?.id;
  return useMutation({
    mutationFn: insertCheckIn,
    onSuccess: (_row, { programId }) =>
      queryClient.invalidateQueries({
        queryKey: checkInsQueryKey(userId, programId),
      }),
  });
}
