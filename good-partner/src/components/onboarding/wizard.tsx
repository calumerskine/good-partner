import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Alert, View } from 'react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { useAuth } from '@/hooks/use-auth'
import { StepScreen } from './step-registry'
import { ProgressCtx } from './quiz-progress-context'
import { calculateScores } from '@/utils/scoring/calculate-scores'
import { completeOnboarding, saveOnboardingAnswers } from '@/utils/supabase/api/onboarding'
import { supabase } from '@/utils/supabase/client'
import type { Session } from '@supabase/supabase-js'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion, OnboardingStep } from '@/utils/sanity/types/onboarding'
import type { TransitionDirection } from './step-types'

function flattenSteps(steps: OnboardingStep[], skipPreamble: boolean): OnboardingStep[] {
  return steps.flatMap((step): OnboardingStep[] => {
    if (step._type !== 'quizStep') return [step]
    const questions = step.questions ?? []
    if (questions.length === 0) return []
    const showPreamble = step.showPreamble !== false
    const first = {
      ...step,
      questions: [questions[0]],
      preamble: showPreamble && !skipPreamble ? step.preamble : undefined,
    }
    const rest = questions.slice(1).map((q) => ({
      ...step,
      questions: [q],
      preamble: undefined,
    }))
    return [first, ...rest]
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
  const { state: savedState, isLoading: stateLoading, saveState, clearState, error: sqliteError } = useOnboardingState()

  const steps = useMemo(() => flattenSteps(flow?.steps ?? [], !!session), [flow, session])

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

  const quizCount = useMemo(
    () => steps.slice(0, currentStep + 1).filter(s => s._type === 'quizStep').length,
    [steps, currentStep],
  )

  const progressWidth = useSharedValue(0)

  useEffect(() => {
    const target = allQuestions.length > 0 ? (quizCount / allQuestions.length) * 100 : 0
    progressWidth.value = withTiming(target, {
      duration: Motion.duration.base,
      easing: Motion.easing.standard,
    })
  }, [quizCount, allQuestions.length, progressWidth])

  const handleSkipToSignIn = useCallback(() => {
    const idx = steps.findIndex((s) => s._type === 'accountCreationStep')
    if (idx < 0) return
    setDirection('forward')
    setCurrentStep(idx)
    setAnswers((prev) => ({ ...prev, _signInMode: true }))
  }, [steps])

  const completingRef = useRef(false)
  const { refreshProfile } = useAuth()

  const handleComplete = useCallback(async () => {
    if (completingRef.current) return
    completingRef.current = true
    try {
      // The `session` prop lags a just-completed sign-up by a render.
      const { data } = await supabase.auth.getSession()
      const userId = data.session?.user?.id ?? session?.user?.id
      if (userId) {
        // The account step runs before the quiz in the live flow, so this is
        // the only place the scores and enrollment can be written.
        await saveOnboardingAnswers(userId, answers)
        await completeOnboarding(userId)
        await refreshProfile(userId)
      }
      clearState()
      onComplete()
    } finally {
      completingRef.current = false
    }
  }, [session, answers, clearState, onComplete, refreshProfile])

  // "Start" is the first quiz question, not index 1 — the account step itself
  // sits at index 1 in the live flow, so jumping there goes nowhere.
  const handleGoToStart = useCallback(() => {
    const idx = steps.findIndex((s) => s._type === 'quizStep')
    if (idx < 0) return
    setDirection('forward')
    setCurrentStep(idx)
  }, [steps])

  // One-shot hydration from the async flow + SQLite state. Adjusting state
  // during render (rather than in an effect) lets React re-render immediately
  // with the restored step, avoiding a flash of step 0.
  if (!hydrated && !flowLoading && !stateLoading) {
    const minStep = session ? 1 : 0

    if (savedState && steps.length > 0) {
      const idx = steps.findIndex((s) => getStepId(s) === savedState.currentStep)
      if (idx >= 0) {
        setCurrentStep(Math.max(minStep, idx))
        setAnswers(savedState.answers)
      } else if (session) {
        setCurrentStep(minStep)
      }
    } else if (session) {
      setCurrentStep(minStep)
    }

    setHydrated(true)
  }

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

  function handleAnswer(key: string, value: unknown) {
    setAnswers(prev => {
      const updated = { ...prev, [key]: value }
      saveState(getStepId(steps[currentStep]), updated)
      return updated
    })
  }

  function handleNext() {
    const next = currentStep + 1
    const current = steps[currentStep]

    // If leaving the last quiz question, pre-calculate dimension scores
    if (current._type === 'quizStep') {
      const quizSteps = steps.filter(s => s._type === 'quizStep')
      const isLastQuiz = quizSteps.indexOf(current as any) === quizSteps.length - 1
      if (isLastQuiz) {
        const { dimensionScores, blindspotDimension, openText } =
          calculateScores({ questions: allQuestions, answers })
        setAnswers(prev => ({
          ...prev,
          dimensionScores,
          blindspotDimension,
          openText,
        }))
      }
    }

    if (next >= steps.length) {
      handleComplete().catch((e) =>
        Alert.alert(
          'Something went wrong',
          e instanceof Error ? e.message : 'Please try again.'
        )
      )
      return
    }

    setDirection('forward')
    setCurrentStep(next)
    saveState(getStepId(steps[next]), answers)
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
    <ProgressCtx.Provider value={progressWidth}>
      <StepScreen
        key={getStepId(step)}
        step={step}
        dimensions={dimensions}
        allQuestions={allQuestions}
        answers={answers}
        onAnswer={handleAnswer}
        onNext={handleNext}
        onBack={handleBack}
        onComplete={handleComplete}
        onSkipToSignIn={handleSkipToSignIn}
        onGoToStart={handleGoToStart}
        isFirst={currentStep <= (session ? 1 : 0)}
        isLast={currentStep === steps.length - 1}
        transitionDirection={direction}
      />
    </ProgressCtx.Provider>
  )
}
