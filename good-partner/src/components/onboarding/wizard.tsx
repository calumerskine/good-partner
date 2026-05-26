// src/components/onboarding/wizard.tsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { getStepComponent } from './step-registry'
import type { Session } from '@supabase/supabase-js'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion, OnboardingStep } from '@/utils/sanity/types/onboarding'
import type { TransitionDirection } from './step-types'

function flattenSteps(steps: OnboardingStep[]): OnboardingStep[] {
  return steps.flatMap((step): OnboardingStep[] => {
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
  session: Session | null
}

export function Wizard({ dimensions, onComplete, session }: WizardProps) {
  const { data: flow, isLoading: flowLoading, isError, error } = useOnboardingFlow()
  const { state: savedState, isLoading: stateLoading, saveState, error: sqliteError } = useOnboardingState()

  const steps = useMemo(() => flattenSteps(flow?.steps ?? []), [flow])

  const allQuestions = useMemo<OnboardingQuestion[]>(() => {
    if (!flow) return []
    return flow.steps.flatMap((step) =>
      step._type === 'quizStep' ? (step.questions ?? []) : []
    )
  }, [flow])

  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [hydrated, setHydrated] = useState(false)
  const [direction, setDirection] = useState<TransitionDirection>('forward')

  useEffect(() => {
    if (hydrated || flowLoading || stateLoading) return

    // Authenticated users always skip welcome (step 0)
    const minStep = session ? 1 : 0

    if (savedState && steps.length > 0) {
      const idx = steps.findIndex((s) => getStepId(s) === savedState.currentStep)
      if (idx >= 0) {
        setCurrentStep(Math.max(minStep, idx))
        setAnswers(savedState.answers)
      } else if (session) {
        setCurrentStep(minStep)
      }
      // else: guest with stale/unknown step ID — start fresh at 0
    } else if (session) {
      setCurrentStep(minStep)
    }

    setHydrated(true)
  }, [hydrated, flowLoading, stateLoading, savedState, steps, session])

  const handleSkipToSignIn = useCallback(() => {
    const idx = steps.findIndex((s) => s._type === 'accountCreationStep')
    if (idx < 0) return
    setDirection('forward')
    setCurrentStep(idx)
    setAnswers((prev) => ({ ...prev, _signInMode: true }))
  }, [steps])

  // Navigate to the first quiz step after sign-up without quiz data.
  // Called by account-creation-step when a user creates an account before
  // completing the quiz — always sends to step 1 because this path only
  // runs post-sign-up (session is guaranteed to exist).
  const handleGoToStart = useCallback(() => {
    setDirection('forward')
    setCurrentStep(1)
  }, [])

  if (flowLoading || stateLoading || !hydrated) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ThemedText>Loading…</ThemedText>
      </View>
    )
  }

  if (isError || sqliteError || !flow) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ThemedText>
          {sqliteError?.message ?? (error instanceof Error ? error.message : 'Failed to load onboarding flow')}
        </ThemedText>
      </View>
    )
  }

  // Async gap: onNext() fired but profile state hasn't updated yet
  if (currentStep >= steps.length) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator />
      </View>
    )
  }

  const step = steps[currentStep]
  const StepComponent = getStepComponent(step._type)

  function handleAnswer(key: string, value: unknown) {
    setAnswers(prev => {
      const updated = { ...prev, [key]: value }
      saveState(getStepId(steps[currentStep]), updated)
      return updated
    })
  }

  function handleNext() {
    const next = currentStep + 1
    setDirection('forward')
    setCurrentStep(next)
    if (next < steps.length) {
      saveState(getStepId(steps[next]), answers)
    }
  }

  function handleBack() {
    const minStep = session ? 1 : 0
    if (currentStep <= minStep) return
    const prev = currentStep - 1
    setDirection('back')
    setCurrentStep(prev)
    saveState(getStepId(steps[prev]), answers)
  }

  return (
    <StepComponent
      key={getStepId(step)}
      step={step}
      dimensions={dimensions}
      allQuestions={allQuestions}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={handleNext}
      onBack={handleBack}
      onComplete={onComplete}
      onSkipToSignIn={handleSkipToSignIn}
      onGoToStart={handleGoToStart}
      isFirst={currentStep <= (session ? 1 : 0)}
      isLast={currentStep === steps.length - 1}
      transitionDirection={direction}
    />
  )
}
