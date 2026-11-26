import { useQuery } from "@tanstack/react-query";
import {
  fetchOnboardingFlow,
  onboardingFlowQueryKey,
} from "@/utils/sanity/api/onboarding-steps";

/** `enabled: false` holds the read (a prefetch that waits for its moment). */
export function useOnboardingFlow({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: onboardingFlowQueryKey,
    queryFn: fetchOnboardingFlow,
    staleTime: 1000 * 60 * 1,
    retry: 2,
    enabled,
  });
}
