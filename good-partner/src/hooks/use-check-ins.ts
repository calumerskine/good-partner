import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import {
  checkInsQueryKey,
  fetchCheckIns,
  insertCheckIn,
} from "@/utils/supabase/api/check-ins";

/**
 * The program's check-ins and the weeks already taken. No session or no
 * program is simply no check-ins; a failed read leaves `data` undefined and
 * `taken` empty, so an offer may show for a week already taken and the insert's
 * duplicate handling resolves it.
 */
export function useCheckIns(programId: number | undefined) {
  const userId = useAuth().session?.user?.id;
  const query = useQuery({
    queryKey: checkInsQueryKey(userId, programId ?? 0),
    queryFn: () => fetchCheckIns(userId!, programId!),
    enabled: !!userId && programId != null,
  });
  const taken = query.data?.map((c) => c.weekNumber) ?? [];
  return { data: query.data, taken, isError: query.isError };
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
