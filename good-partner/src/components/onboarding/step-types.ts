// src/components/onboarding/step-types.ts
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

export type TransitionDirection = 'forward' | 'back'

export type StepScreenProps = {
  step: OnboardingStep
  dimensions: AppDimension[]
  answers: Record<string, any>
  onAnswer: (key: string, value: any) => void
  onNext: () => void
  onBack: () => void
  onComplete: () => void
  isFirst: boolean
  isLast: boolean
  transitionDirection: TransitionDirection
}
