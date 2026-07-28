import { useQuery } from "@tanstack/react-query";
import {
  completedActionsQueryKey,
  fetchCompletedActions,
} from "@/utils/supabase/api/completions";

export function useCompletedActions(programId: number | undefined) {
  return useQuery({
    queryKey: completedActionsQueryKey(programId ?? 0),
    queryFn: () => fetchCompletedActions(programId!),
    enabled: programId != null,
  });
}
