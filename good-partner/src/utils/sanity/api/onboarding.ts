import { client } from '@/utils/sanity/client'
import { toOnboarding } from '@/utils/sanity/normalise'
import { onboardingQuery } from '@/utils/sanity/queries/onboarding'
import type { OnboardingContent } from '@/utils/sanity/types/onboarding'

export const onboardingQueryKey = ['sanity', 'onboarding'] as const

/** The 13 question cards, then the free text, and where each answer is stored. */
export async function fetchOnboardingContent(): Promise<OnboardingContent> {
  return toOnboarding(await client.fetch<unknown>(onboardingQuery))
}
