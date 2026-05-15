import { useQuery } from 'react-query'
import { fetchOnboardingFlow, onboardingFlowQueryKey } from '@/utils/sanity/api/onboarding-steps'

export function useOnboardingFlow() {
  return useQuery(onboardingFlowQueryKey, fetchOnboardingFlow)
}
