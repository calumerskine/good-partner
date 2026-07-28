import { useQuery } from "@tanstack/react-query";
import {
  fetchOnboardingFlow,
  onboardingFlowQueryKey,
} from "@/utils/sanity/api/onboarding-steps";

export function useOnboardingFlow() {
  return useQuery({
    queryKey: onboardingFlowQueryKey,
    queryFn: fetchOnboardingFlow,
    staleTime: 1000 * 60 * 1,
    retry: 2,
  });
}
