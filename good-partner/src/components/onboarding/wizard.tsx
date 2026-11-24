import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Alert, View } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { useAuth } from '@/hooks/use-auth'
import { StepScreen } from './step-registry'
import { ProgressCtx } from './quiz-progress-context'
import { flattenSteps, getStepId, resolveSavedStep } from './flatten-steps'
import { track } from '@/utils/analytics'
import { calculateScores } from '@/utils/scoring/calculate-scores'
import { weakestTwo } from '@/utils/scoring/weakest'
import { completeOnboarding, saveOnboardingAnswers } from '@/utils/supabase/api/onboarding'
import { userProgressQueryKey } from '@/utils/supabase/api/user-progress'
import { supabase } from '@/utils/supabase/client'
import type { Session } from '@supabase/supabase-js'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion } from '@/utils/sanity/types/onboarding'
import type { Program } from '@/utils/sanity/types/program'
import type { TransitionDirection } from './step-types'
import { useChrome } from '@/hooks/use-app-config'

type WizardProps = {
  dimensions: AppDimension[]
  onComplete: () => void
  session: Session | null
}

export function Wizard({ dimensions, onComplete, session }: WizardProps) {
  const chrome = useChrome()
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
    // A preamble is a screen of the quiz, not a question of it: counting it would run the
    // bar a step ahead of the answers.
    () =>
      steps
        .slice(0, currentStep + 1)
        .filter((s) => s._type === 'quizStep' && s.part !== 'preamble').length,
    [steps, currentStep],
  )

  const progressWidth = useSharedValue(0)

  useEffect(() => {
    const target = allQuestions.length > 0 ? (quizCount / allQuestions.length) * 100 : 0
    progressWidth.value = withTiming(target, {
      duration: Motion.duration.base,
      easing: Motion.easing.out,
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
  const queryClient = useQueryClient()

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
        // `useReminder()` in AppShell reads user-progress from the first render,
        // so the cache already holds the pre-enrolment `null` under the client's
        // 5-minute staleTime. Without this, Today mounts against that null and
        // shows "no active program" until the app is restarted. Awaited so the
        // refetch lands before the tabs mount, rather than flashing the empty
        // state for a frame.
        await queryClient.invalidateQueries({ queryKey: userProgressQueryKey })
      }
      // After the writes, so this only counts onboardings that actually landed
      // in Postgres — a throw above leaves the user mid-flow, which is a drop,
      // not a completion. Ids and dimension keys only; the answers themselves
      // stay on the device.
      const scores = answers.dimensionScores as Record<string, number> | undefined
      const program = answers.selectedProgram as Program | null | undefined
      track('onboarding_completed', {
        weakest: scores ? (weakestTwo(scores, dimensions)[0]?.id ?? null) : null,
        program_id: program?.programId ?? null,
        relationship_state: (answers.relationship_state as string | null) ?? null,
        living_situation: (answers.living_situation as string | null) ?? null,
        signed_in: Boolean(userId),
      })

      clearState()
      onComplete()
    } finally {
      completingRef.current = false
    }
  }, [session, answers, dimensions, clearState, onComplete, refreshProfile, queryClient])

  // "Start" is the first quiz question, not index 1 — the account step itself
  // sits at index 1 in the live flow, so jumping there goes nowhere.
  const handleGoToStart = useCallback(() => {
    const idx = steps.findIndex((s) => s._type === 'quizStep')
    if (idx < 0) return
    setDirection('forward')
    setCurrentStep(idx)
  }, [steps])

  // The onboarding funnel. Everything below is derived down to primitives on
  // purpose: `steps` is a fresh array whenever the flow query settles, and an
  // effect depending on it would re-fire and double-count the step the user is
  // already sitting on.
  const shownStep = steps[currentStep]
  const stepId = shownStep ? getStepId(shownStep) : null
  const stepType = shownStep?._type ?? null
  const stepCount = steps.length

  const startedRef = useRef(false)
  useEffect(() => {
    if (!hydrated || startedRef.current) return
    startedRef.current = true
    // "Resumed" is read off where hydration actually put us rather than off
    // `savedState`, which can exist and still fail to resolve to a step — see
    // `resolveSavedStep` below.
    track('onboarding_started', {
      resumed: currentStep > (session ? 1 : 0),
      signed_in: Boolean(session),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot; reads the hydrated step, does not follow it
  }, [hydrated])

  useEffect(() => {
    if (!hydrated || !stepId) return
    track('onboarding_step_viewed', {
      step_id: stepId,
      step_type: stepType,
      index: currentStep,
      total: stepCount,
    })
  }, [hydrated, stepId, stepType, currentStep, stepCount])

  // One-shot hydration from the async flow + SQLite state. Adjusting state
  // during render (rather than in an effect) lets React re-render immediately
  // with the restored step, avoiding a flash of step 0.
  if (!hydrated && !flowLoading && !stateLoading) {
    const minStep = session ? 1 : 0

    if (savedState && steps.length > 0) {
      const idx = resolveSavedStep(savedState.currentStep, steps)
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
        <ThemedText>{chrome.loading}</ThemedText>
      </View>
    )
  }

  if (isError || sqliteError || !flow) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ThemedText>
          {sqliteError?.message ?? (error instanceof Error ? error.message : chrome.genericError.heading)}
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

    // If leaving the last quiz question, pre-calculate dimension scores.
    // `nextAnswers` exists because `setAnswers` does not update `answers` in
    // this closure — saving `answers` below persisted the pre-score object
    // against the results step, which then resumed with nothing to show.
    let nextAnswers = answers
    if (current._type === 'quizStep') {
      const quizSteps = steps.filter((s) => s._type === 'quizStep' && s.part !== 'preamble')
      const isLastQuiz = quizSteps.indexOf(current) === quizSteps.length - 1
      if (isLastQuiz) {
        nextAnswers = {
          ...answers,
          ...calculateScores({ questions: allQuestions, answers }),
        }
        setAnswers(nextAnswers)
      }
    }

    if (next >= steps.length) {
      handleComplete().catch((e) =>
        Alert.alert(
          chrome.genericError.heading,
          e instanceof Error ? e.message : chrome.genericError.body
        )
      )
      return
    }

    setDirection('forward')
    setCurrentStep(next)
    saveState(getStepId(steps[next]), nextAnswers)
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
