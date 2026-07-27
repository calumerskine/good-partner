import { useQuery } from "react-query";
import {
  fetchOnboardingFlow,
  onboardingFlowQueryKey,
} from "@/utils/sanity/api/onboarding-steps";

export function useOnboardingFlow() {
  return useQuery(onboardingFlowQueryKey, fetchOnboardingFlow, {
    staleTime: 1000 * 60 * 1, // 1 minute
    retry: 2,
  });
}
