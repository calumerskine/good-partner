import type { ComponentType } from 'react'
import { ScreenShell } from './screen-shell'
import { ThemedText } from '@/components/themed-text'
import type { StepScreenProps } from './step-types'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'
import { WelcomeStepScreen } from './steps/welcome-step'
import { QuizStepScreen } from './steps/quiz-step'
import { ResultsStepScreen } from './steps/results-step'
import { ProgramOverviewStepScreen } from './steps/program-overview-step'
import { AccountCreationStepScreen } from './steps/account-creation-step'
import { PaywallStepScreen } from './steps/paywall-step'

function PlaceholderStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <ThemedText type="subtitle">Unknown Step</ThemedText>
      <ThemedText type="small">
        [Unknown step type: {(step as any)._type}]
      </ThemedText>
    </ScreenShell>
  )
}

const STEP_REGISTRY: Record<OnboardingStep['_type'], ComponentType<StepScreenProps>> = {
  welcomeStep: WelcomeStepScreen,
  quizStep: QuizStepScreen,
  resultsStep: ResultsStepScreen,
  programOverviewStep: ProgramOverviewStepScreen,
  accountCreationStep: AccountCreationStepScreen,
  paywallStep: PaywallStepScreen,
}

export function getStepComponent(type: string): ComponentType<StepScreenProps> {
  return STEP_REGISTRY[type as OnboardingStep['_type']] ?? PlaceholderStepScreen
}
