import type { DimensionId } from '@/types/domain'

export type OnboardingQuestion = {
  key: string
  title: string
  dimension: DimensionId | null
  isBlindSpot: boolean
  isOpenText: boolean
  options: { value: string; label: string; score: number | null; mapsToDimension: DimensionId | null }[]
}

export type OnboardingContent = {
  /** The 13 cards in CMS order, then the free text. The free-text screen's words are `Copy.onboarding.freeText`. */
  questions: OnboardingQuestion[]
  /** Where each answer is stored: the setup's three (`SETUP_KEYS`) and the free text's own key. */
  keys: { living: string; state: string; months: string; openText: string }
}
