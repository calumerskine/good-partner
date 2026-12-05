import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { fetchProfile, profileQueryKey } from "@/utils/supabase/api/profile";
import { fetchRuns, runsQueryKey } from "@/utils/supabase/api/runs";

/** The signed-in user's profile row; `data` is null when the row does not exist (a deleted account). */
export function useProfile() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: profileQueryKey(userId ?? ""),
    queryFn: () => fetchProfile(userId as string),
    enabled: !!userId,
  });
}

/** Every run of the user, oldest first. */
export function useRuns() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: runsQueryKey(userId ?? ""),
    queryFn: () => fetchRuns(userId as string),
    enabled: !!userId,
  });
}
