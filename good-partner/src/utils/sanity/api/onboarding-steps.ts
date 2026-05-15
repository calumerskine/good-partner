import { client } from '@/utils/sanity/client';
import { onboardingFlowsQuery } from '@/utils/sanity/queries/onboarding';
import type { OnboardingFlow } from '@/utils/sanity/types/onboarding';

export const onboardingFlowsQueryKey = ['onboarding-flows'] as const;

export async function fetchOnboardingFlows(): Promise<OnboardingFlow[]> {
  return client.fetch<OnboardingFlow[]>(onboardingFlowsQuery);
}
