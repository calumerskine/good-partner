import { useQuery } from "@tanstack/react-query";
import {
  completedProgramsQueryKey,
  fetchCompletedPrograms,
} from "@/utils/supabase/api/next-program";

/** Programs the user has finished, newest first, with `last` the one just done. */
export function useCompletedPrograms() {
  return useQuery({
    queryKey: completedProgramsQueryKey,
    queryFn: fetchCompletedPrograms,
  });
}
