import { client } from '@/utils/sanity/client'
import { onboardingFlowQuery } from '@/utils/sanity/queries/onboarding'
import type { OnboardingFlow } from '@/utils/sanity/types/onboarding'

export const onboardingFlowQueryKey = ['sanity', 'onboarding-flow'] as const

export async function fetchOnboardingFlow(): Promise<OnboardingFlow | null> {
  return client.fetch<OnboardingFlow | null>(onboardingFlowQuery)
}
