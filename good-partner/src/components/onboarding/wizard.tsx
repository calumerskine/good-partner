import { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { Spacing } from '@/constants/theme'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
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

function getStepId(step: OnboardingStep): string {
  if (step._type === 'quizStep' && step.questions.length === 1) {
    return `${step._key}:${step.questions[0].key}`
  }
  return step._key
}

type WizardProps = {
  dimensions: AppDimension[]
  onComplete: () => void
}

export function Wizard({ dimensions, onComplete }: WizardProps) {
  const { data: flow, isLoading: flowLoading, isError, error } = useOnboardingFlow()
  const { state: savedState, isLoading: stateLoading, saveState, error: sqliteError } = useOnboardingState()
  const theme = useTheme()

  const steps = useMemo(() => flattenSteps(flow?.steps ?? []), [flow])

  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (hydrated || flowLoading || stateLoading) return
    if (savedState && steps.length > 0) {
      const idx = steps.findIndex((s) => getStepId(s) === savedState.currentStep)
      if (idx >= 0) setCurrentStep(idx)
      setAnswers(savedState.answers)
    }
    setHydrated(true)
  }, [hydrated, flowLoading, stateLoading, savedState, steps])

  if (flowLoading || stateLoading || !hydrated) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.center, { backgroundColor: theme.background }]}
      >
        <ThemedText>Loading…</ThemedText>
      </ScrollView>
    )
  }

  if (isError || sqliteError || !flow) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.center, { backgroundColor: theme.background }]}
      >
        <ThemedText>
          {sqliteError?.message ?? (error instanceof Error ? error.message : 'Failed to load onboarding flow')}
        </ThemedText>
      </ScrollView>
    )
  }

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
        <Pressable onPress={onComplete} style={styles.button}>
          <Text style={styles.buttonText}>Get Started</Text>
        </Pressable>
      </ScrollView>
    )
  }

  const step = steps[currentStep]
  const StepComponent = getStepComponent(step._type)

  function handleAnswer(key: string, value: unknown) {
    const updated = { ...answers, [key]: value }
    setAnswers(updated)
    saveState(getStepId(steps[currentStep]), updated)
  }

  function handleNext() {
    const next = currentStep + 1
    setCurrentStep(next)
    if (next < steps.length) {
      saveState(getStepId(steps[next]), answers)
    }
  }

  function handleBack() {
    if (currentStep === 0) return
    const prev = currentStep - 1
    setCurrentStep(prev)
    saveState(getStepId(steps[prev]), answers)
  }

  return (
    <StepComponent
      step={step}
      dimensions={dimensions}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={handleNext}
      onBack={handleBack}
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
  button: {
    marginTop: Spacing.four,
    backgroundColor: '#000',
    borderRadius: Spacing.two,
    padding: Spacing.three,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
})
