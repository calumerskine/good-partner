import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, View } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { withSpring } from 'react-native-reanimated'
import { StateView } from '@/components/state-view'
import { Spinner } from '@/components/ui/spinner'
import { Motion } from '@/constants/motion'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { useAuth } from '@/hooks/use-auth'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { useReduceMotion } from '@/hooks/use-reduce-motion'
import { Colors } from '@/theme'
import { StepScreen } from './step-registry'
import { useProgressWidth } from './quiz-progress-context'
import { useRegisterBack } from './step-hud'
import { flattenSteps, getStepId, resolveSavedStep } from './flatten-steps'
import { backTrail, hydrateTrail, pushTrail, trailTop, type TrailStep } from './wizard-trail'
import { track } from '@/utils/analytics'
import { setLastDealt } from '@/utils/local/last-dealt'
import { calculateScores } from '@/utils/scoring/calculate-scores'
import { weakestTwo } from '@/utils/scoring/weakest'
import { completeOnboarding, saveOnboardingAnswers } from '@/utils/supabase/api/onboarding'
import { latestProgramQueryKey, userProgressQueryKey } from '@/utils/supabase/api/user-progress'
import { supabase } from '@/utils/supabase/client'
import type { Session } from '@supabase/supabase-js'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion } from '@/utils/sanity/types/onboarding'
import type { Program } from '@/utils/sanity/types/program'
import { useChrome } from '@/hooks/use-app-config'

/** The flow, the saved step or the profile is on its way. */
function Waiting() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  return (
    <View className="flex-1 items-center justify-center">
      <Spinner color={Colors[scheme].contentMuted} />
    </View>
  )
}

type WizardProps = {
  dimensions: AppDimension[]
  onComplete: () => void
  session: Session | null
  /** Start on the first quiz question with no answers, ignoring a saved step:
   *  Today's "Finish the quiz" for an onboarded user with no program (spec
   *  open question 5). Read once, at hydration. */
  startAtFirstQuestion?: boolean
}

export function Wizard({ dimensions, onComplete, session, startAtFirstQuestion = false }: WizardProps) {
  const chrome = useChrome()
  const reduceMotion = useReduceMotion()
  const { data: flow, isLoading: flowLoading, isError, error, refetch } = useOnboardingFlow()
  const { state: savedState, isLoading: stateLoading, saveState, clearState, error: sqliteError } = useOnboardingState()

  const steps = useMemo(() => flattenSteps(flow?.steps ?? [], !!session), [flow, session])
  const trailSteps = useMemo<TrailStep[]>(
    () => steps.map((s) => ({ id: getStepId(s), type: s._type })),
    [steps],
  )
  // A signed-in user never sees welcome: the first step they can stand on.
  const minStep = session ? 1 : 0
  const trailRules = { minStep, hasSession: !!session }

  const allQuestions = useMemo<OnboardingQuestion[]>(() => {
    if (!flow) return []
    return flow.steps.flatMap((step) =>
      step._type === 'quizStep' ? (step.questions ?? []) : []
    )
  }, [flow])

  // The history: step ids, newest last. Advance pushes, back pops (see wizard-trail.ts for why
  // ids and not indices).
  const [trail, setTrail] = useState<string[]>([])
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [hydrated, setHydrated] = useState(false)

  const top = trailTop(trail, trailSteps)
  const currentStep = top >= 0 ? top : minStep

  const quizIndices = useMemo(
    () =>
      steps.flatMap((s, i) => (s._type === 'quizStep' && s.part !== 'preamble' ? [i] : [])),
    [steps],
  )
  // A preamble is a screen of the quiz, not a question of it: counting it would run the bar a
  // step ahead of the answers.
  const quizCount = quizIndices.filter((i) => i <= currentStep).length
  const questionsLeft = quizIndices.length - quizCount + (quizIndices.includes(currentStep) ? 1 : 0)

  // `progress-spring`: the bar springs to the share of questions reached, clamped on the way
  // back; the first hydrated value is set without springing (a relaunch lands at rest).
  const progress = useProgressWidth()
  const lastProgress = useRef<number | null>(null)
  useEffect(() => {
    if (!hydrated) return
    const target = allQuestions.length > 0 ? quizCount / allQuestions.length : 0
    const previous = lastProgress.current
    lastProgress.current = target
    if (previous === null || reduceMotion) {
      progress.set(target)
      return
    }
    if (previous === target) return
    progress.set(
      withSpring(target, { ...Motion.spring.settle, overshootClamping: target < previous }),
    )
  }, [hydrated, quizCount, allQuestions.length, progress, reduceMotion])

  // Plain functions: the React Compiler memoizes them.
  const goTo = (index: number) => {
    const id = trailSteps[index]?.id
    if (!id) return
    setTrail((prev) => pushTrail(prev, id))
  }

  const handleSkipToSignIn = () => {
    const idx = steps.findIndex((s) => s._type === 'accountCreationStep')
    if (idx < 0) return
    goTo(idx)
    setAnswers((prev) => ({ ...prev, _signInMode: true }))
  }

  const completingRef = useRef(false)
  const { refreshProfile } = useAuth()
  const queryClient = useQueryClient()
  const onBridge = steps[currentStep]?._type === 'bridgeStep'

  const handleComplete = useCallback(async () => {
    if (completingRef.current) return
    completingRef.current = true
    try {
      // The `session` prop lags a just-completed sign-up by a render.
      const { data } = await supabase.auth.getSession()
      const userId = data.session?.user?.id ?? session?.user?.id
      const program = answers.selectedProgram as Program | null | undefined
      if (userId) {
        // The account step follows the program overview in the live flow (spec §7), so it has
        // usually saved these already; this is the write for a user who signed in before the
        // quiz. Both calls are safe to repeat — a retry after a failed `refreshProfile` runs
        // them again (see `onboarding.ts`).
        await saveOnboardingAnswers(userId, answers)
        await completeOnboarding(userId)
        // Day 1 was dealt on the bridge, so Today must not deal it again (spec
        // §8 #12). Written once the record writes have landed (nothing here is
        // optimistic) and before `refreshProfile`, which flips the app to home
        // and cuts the camera to Today.
        if (onBridge && program) setLastDealt(userId, program.programId, 1)
        await refreshProfile(userId)
        // `useReminder()` in AppShell reads user-progress from the first render,
        // and Today's controller (in the home scene, mounted with the app)
        // reads the latest program, so both caches already hold the
        // pre-enrolment `null` under the client's 5-minute staleTime. Without
        // this, Today shows "no program" until the app is restarted. Awaited
        // so the refetch lands before the camera reaches Today, rather than
        // flashing the empty state for a frame.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: userProgressQueryKey }),
          queryClient.invalidateQueries({ queryKey: latestProgramQueryKey }),
        ])
      }
      // After the writes, so this only counts onboardings that actually landed
      // in Postgres — a throw above leaves the user mid-flow, which is a drop,
      // not a completion. Ids and dimension keys only; the answers themselves
      // stay on the device.
      const scores = answers.dimensionScores as Record<string, number> | undefined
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
  }, [session, answers, dimensions, clearState, onComplete, refreshProfile, queryClient, onBridge])

  // "Start" is the first quiz question, not index 1 — the account step itself
  // can sit anywhere in the flow, so jumping by position goes nowhere useful.
  const handleGoToStart = () => {
    const idx = steps.findIndex((s) => s._type === 'quizStep')
    if (idx < 0) return
    goTo(idx)
  }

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
      resumed: currentStep > minStep,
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

  const previous = backTrail(trail, trailSteps, trailRules)

  function handleBack() {
    if (!previous) return
    setTrail(previous)
    const at = trailTop(previous, trailSteps)
    if (at >= 0) saveState(trailSteps[at].id, answers)
  }

  // The HUD's back icon and Android's hardware back run this (the scene owns both).
  useRegisterBack(handleBack)

  // One-shot hydration from the async flow + SQLite state. Adjusting state
  // during render (rather than in an effect) lets React re-render immediately
  // with the restored step, avoiding a flash of step 0.
  if (!hydrated && !flowLoading && !stateLoading) {
    let start = minStep
    const firstQuestion = steps.findIndex((s) => s._type === 'quizStep' && s.part !== 'preamble')
    if (startAtFirstQuestion && firstQuestion >= 0) {
      start = Math.max(minStep, firstQuestion)
    } else if (savedState && steps.length > 0) {
      const idx = resolveSavedStep(savedState.currentStep, steps)
      if (idx >= 0) {
        start = Math.max(minStep, idx)
        setAnswers(savedState.answers)
      }
    }
    setTrail(steps.length > 0 ? hydrateTrail(Math.min(start, steps.length - 1), trailSteps, trailRules) : [])
    setHydrated(true)
  }

  if (flowLoading || stateLoading || !hydrated) {
    return (
      <Waiting />
    )
  }

  if (isError || sqliteError || !flow) {
    return (
      <View className="flex-1 justify-center px-[20px]">
        <StateView
          kind="error"
          heading={chrome.genericError.heading}
          body={sqliteError?.message ?? (error instanceof Error ? error.message : chrome.genericError.body)}
          action={sqliteError ? undefined : { label: chrome.retry, onPress: () => void refetch() }}
        />
      </View>
    )
  }

  // Async gap: onNext() fired but profile state hasn't updated yet
  if (currentStep >= steps.length) {
    return (
      <Waiting />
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
    const isLastQuiz =
      current._type === 'quizStep' &&
      current.part !== 'preamble' &&
      quizIndices[quizIndices.length - 1] === currentStep

    if (next >= steps.length) {
      handleComplete().catch((e) =>
        Alert.alert(
          chrome.genericError.heading,
          e instanceof Error ? e.message : chrome.genericError.body
        )
      )
      return
    }

    goTo(next)
    // Through the updater, not the `answers` this render closed over: a step
    // that writes an answer and moves on in the same press (a program choice,
    // an auto-advanced pick) has its write queued ahead of this one, so `prev`
    // already holds it. Leaving the last question also scores the quiz here,
    // so the results step resumes with scores rather than an empty skeleton.
    setAnswers((prev) => {
      const nextAnswers = isLastQuiz
        ? { ...prev, ...calculateScores({ questions: allQuestions, answers: prev }) }
        : prev
      saveState(getStepId(steps[next]), nextAnswers)
      return nextAnswers
    })
  }

  return (
    <StepScreen
      key={getStepId(step)}
      step={step}
      part={step.part}
      dimensions={dimensions}
      allQuestions={allQuestions}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={handleNext}
      onBack={previous ? handleBack : undefined}
      onComplete={handleComplete}
      onSkipToSignIn={handleSkipToSignIn}
      onGoToStart={handleGoToStart}
      isFirst={!previous}
      isLast={currentStep === steps.length - 1}
      questionsLeft={questionsLeft}
    />
  )
}
