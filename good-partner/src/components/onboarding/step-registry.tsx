import type { ComponentType } from 'react'
import { ScreenShell } from './screen-shell'
import { useStepHud } from './step-hud'
import { useChrome } from '@/hooks/use-app-config'
import { ThemedText } from '@/components/themed-text'
import type { StepScreenProps } from './step-types'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'
import { WelcomeStepScreen } from './steps/welcome-step'
import { QuizStepScreen } from './steps/quiz-step'
import { ResultsStepScreen } from './steps/results-step'
import { ProgramOverviewStepScreen } from './steps/program-overview-step'
import { AccountCreationStepScreen } from './steps/account-creation-step'
import { PaywallStepScreen } from './steps/paywall-step'
import { BridgeStepScreen } from './steps/bridge-step'

function PlaceholderStepScreen({ step, onNext, isFirst }: StepScreenProps) {
  const chrome = useChrome()
  useStepHud({
    showBack: !isFirst,
    showTray: false,
    footer: { label: chrome.continueCta, state: 'ready', onPress: onNext },
    night: false,
  })
  return (
    <ScreenShell>
      <ThemedText type="heading">Unknown Step</ThemedText>
      <ThemedText type="caption">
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
  bridgeStep: BridgeStepScreen,
}

/**
 * Renders the screen for a step type. Callers must not resolve the component
 * themselves — holding a component in a render-scoped variable makes React
 * treat it as a freshly declared component and reset its state each render.
 */
export function StepScreen(props: StepScreenProps) {
  const Screen =
    STEP_REGISTRY[props.step._type as OnboardingStep['_type']] ?? PlaceholderStepScreen
  return <Screen {...props} />
}
