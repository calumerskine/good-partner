import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { fetchProfileRow, profileRowQueryKey } from "@/utils/supabase/api/profile";

/** The signed-in user's scores and living situation. A failed read is an error, not "no scores". */
export function useProfileRow(options?: { enabled?: boolean }) {
  const userId = useAuth().session?.user?.id;
  return useQuery({
    queryKey: profileRowQueryKey(userId),
    queryFn: () => fetchProfileRow(userId!),
    enabled: !!userId && (options?.enabled ?? true),
  });
}
