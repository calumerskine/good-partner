import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import {
  extrasQueryKey,
  fetchExtras,
  insertExtra,
  type Extra,
} from "@/utils/supabase/api/extras";

/**
 * The user's extras (spec §6.5): the side deck's done card and the diary's
 * "+1 extra". Optional: it never holds Today, and a failing read gives up
 * after one retry (the diary simply shows no extras).
 */
export function useExtras() {
  const userId = useAuth().session?.user?.id;
  return useQuery({
    queryKey: extrasQueryKey(userId),
    queryFn: () => fetchExtras(userId!),
    enabled: !!userId,
    retry: 1,
  });
}

/** "Did it" on an extra: the row the server kept goes into the cache. */
export function useInsertExtra() {
  const queryClient = useQueryClient();
  const userId = useAuth().session?.user?.id;
  return useMutation({
    mutationFn: insertExtra,
    onSuccess: (row) =>
      queryClient.setQueryData<Extra[]>(extrasQueryKey(userId), (rows) => [
        ...(rows ?? []).filter((r) => r.day !== row.day),
        row,
      ]),
  });
}
