import { useQuery } from "react-query";
import {
  completedActionsQueryKey,
  fetchCompletedActions,
} from "@/utils/supabase/api/completions";

export function useCompletedActions(programId: number | undefined) {
  return useQuery(
    completedActionsQueryKey(programId ?? 0),
    () => fetchCompletedActions(programId!),
    { enabled: programId != null },
  );
}
