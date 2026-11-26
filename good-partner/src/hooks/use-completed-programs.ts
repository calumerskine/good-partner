import { useQuery } from "@tanstack/react-query";
import {
  completedProgramsQueryKey,
  fetchCompletedPrograms,
} from "@/utils/supabase/api/next-program";

/**
 * Programs the user has finished, newest first, with `last` the one just done.
 *
 * Always checked again on mount (`staleTime: 0`): the next-program screen is
 * the only reader, it mounts only when entered, and the app's 5-minute
 * staleTime would otherwise hand it a list from before a program was finished.
 * A cached list still draws at once; the check runs behind it. `enabled:
 * false` holds the read (Today's prefetch for that screen, until a program is
 * complete).
 */
export function useCompletedPrograms({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: completedProgramsQueryKey,
    queryFn: fetchCompletedPrograms,
    staleTime: 0,
    enabled,
  });
}
