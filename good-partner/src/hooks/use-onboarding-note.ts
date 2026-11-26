import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { fetchOnboardingNote, onboardingNoteQueryKey } from "@/utils/supabase/api/onboarding-note";

/**
 * The player's sealed note (null: none; undefined: not resolved yet). Its own
 * query, apart from the profile row, so the note sits in no shared cache shape.
 * Prefetch it with `enabled` before the finale mounts.
 */
export function useOnboardingNote(enabled: boolean) {
  const userId = useAuth().session?.user?.id;
  return useQuery({
    queryKey: onboardingNoteQueryKey(userId),
    queryFn: () => fetchOnboardingNote(userId!),
    enabled: enabled && !!userId,
    staleTime: 0,
  });
}
