import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { Spacing } from '@/constants/theme'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { getStepComponent } from './step-registry'
import { useTheme } from '@/hooks/use-theme'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

function flattenSteps(steps: OnboardingStep[]): OnboardingStep[] {
  return steps.flatMap((step) => {
    if (step._type !== 'quizStep') return [step]
    return (step.questions ?? []).map((question) => ({
      ...step,
      questions: [question],
    }))
  })
}

type WizardProps = {
  dimensions: AppDimension[]
}

export function Wizard({ dimensions }: WizardProps) {
  const { data: flow, isLoading, isError, error } = useOnboardingFlow()
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const theme = useTheme();

  if (isLoading) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.center, { backgroundColor: theme.background}]}>
        <ThemedText>Loading…</ThemedText>
      </ScrollView>
    )
  }

  if (isError || !flow) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.center, { backgroundColor: theme.background}]}>
        <ThemedText>
          {error instanceof Error ? error.message : 'Failed to load onboarding flow'}
        </ThemedText>
      </ScrollView>
    )
  }

  const steps = flattenSteps(flow.steps ?? [])

  if (currentStep >= steps.length) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.container, { backgroundColor: theme.background }]}
      >
        <ThemedText type="subtitle">All done!</ThemedText>
        <ThemedView type="backgroundElement" style={styles.jsonBlock}>
          <ThemedText type="code" selectable>
            {JSON.stringify(answers, null, 2)}
          </ThemedText>
        </ThemedView>
      </ScrollView>
    )
  }

  const step = steps[currentStep]
  const StepComponent = getStepComponent(step._type)

  function handleAnswer(key: string, value: any) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <StepComponent
      step={step}
      dimensions={dimensions}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={() => setCurrentStep((s) => s + 1)}
      onBack={() => setCurrentStep((s) => Math.max(0, s - 1))}
      isFirst={currentStep === 0}
      isLast={currentStep === steps.length - 1}
    />
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, padding: Spacing.four, alignItems: 'center', justifyContent: 'center' },
  container: { padding: Spacing.four, gap: Spacing.four },
  jsonBlock: {
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
  },
})
