import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

export type StepScreenProps = {
  step: OnboardingStep
  answers: Record<string, any>
  onAnswer: (key: string, value: any) => void
  onNext: () => void
  onBack: () => void
  isFirst: boolean
  isLast: boolean
}
