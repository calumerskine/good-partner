import type { ComponentType } from 'react'
import { ScreenShell } from './screen-shell'
import { ThemedText } from '@/components/themed-text'
import type { StepScreenProps } from './step-types'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'
import { WelcomeStepScreen } from './steps/welcome-step'
import { QuizPreambleStepScreen } from './steps/quiz-preamble-step'
import { QuizStepScreen } from './steps/quiz-step'
import { DimensionsStepScreen } from './steps/dimensions-step'
import { AccountCreationStepScreen } from './steps/account-creation-step'
import { SpiderGraphStepScreen } from './steps/spider-graph-step'
import { ProgramGenerationStepScreen } from './steps/program-generation-step'
import { ProgramDisplayStepScreen } from './steps/program-display-step'
import { CommitmentContractStepScreen } from './steps/commitment-contract-step'
import { PaywallStepScreen } from './steps/paywall-step'
import { CompletionStepScreen } from './steps/completion-step'

function PlaceholderStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <ThemedText type="subtitle">Unknown Step</ThemedText>
      <ThemedText themeColor="textSecondary">
        [Unknown step type: {(step as any)._type}]
      </ThemedText>
    </ScreenShell>
  )
}

const STEP_REGISTRY: Record<OnboardingStep['_type'], ComponentType<StepScreenProps>> = {
  welcomeStep: WelcomeStepScreen,
  quizPreambleStep: QuizPreambleStepScreen,
  quizStep: QuizStepScreen,
  dimensionsStep: DimensionsStepScreen,
  accountCreationStep: AccountCreationStepScreen,
  spiderGraphStep: SpiderGraphStepScreen,
  programGenerationStep: ProgramGenerationStepScreen,
  programDisplayStep: ProgramDisplayStepScreen,
  commitmentContractStep: CommitmentContractStepScreen,
  paywallStep: PaywallStepScreen,
  completionStep: CompletionStepScreen,
}

export function getStepComponent(type: string): ComponentType<StepScreenProps> {
  return STEP_REGISTRY[type as OnboardingStep['_type']] ?? PlaceholderStepScreen
}
