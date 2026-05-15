import { useQuery } from 'react-query';

import {
  fetchOnboardingFlows,
  onboardingFlowsQueryKey,
} from '@/utils/sanity/api/onboarding-steps';

export function useOnboardingFlows() {
  return useQuery(onboardingFlowsQueryKey, fetchOnboardingFlows);
}
