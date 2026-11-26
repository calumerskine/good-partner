import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { fetchProfileRow, profileRowQueryKey } from "@/utils/supabase/api/profile";

/**
 * The signed-in user's scores, living situation and relationship state. A
 * failed read is an error, not "no scores". `enabled: false` holds the read
 * (a prefetch that waits for its moment).
 */
export function useProfileRow({ enabled = true }: { enabled?: boolean } = {}) {
  const userId = useAuth().session?.user?.id;
  return useQuery({
    queryKey: profileRowQueryKey(userId),
    queryFn: () => fetchProfileRow(userId!),
    enabled: enabled && !!userId,
  });
}
