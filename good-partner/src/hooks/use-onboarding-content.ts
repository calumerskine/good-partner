import { useQuery } from '@tanstack/react-query'
import { fetchOnboardingContent, onboardingQueryKey } from '@/utils/sanity/api/onboarding'

/** The 13 question cards, then the free text, and the keys each answer is stored under. */
export function useOnboardingContent() {
  return useQuery({ queryKey: onboardingQueryKey, queryFn: fetchOnboardingContent })
}
