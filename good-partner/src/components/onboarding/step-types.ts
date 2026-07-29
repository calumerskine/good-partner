// src/components/onboarding/step-types.ts
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion, OnboardingStep } from '@/utils/sanity/types/onboarding'

export type TransitionDirection = 'forward' | 'back'

export type StepScreenProps = {
  step: OnboardingStep
  dimensions: AppDimension[]
  allQuestions: OnboardingQuestion[]
  answers: Record<string, any>
  onAnswer: (key: string, value: any) => void
  onNext: () => void
  onBack?: () => void
  onComplete: () => void | Promise<void>
  onSkipToSignIn?: () => void
  onGoToStart?: () => void
  isFirst: boolean
  isLast: boolean
  transitionDirection: TransitionDirection
}
