import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Alert, View } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { StateView } from '@/components/state-view'
import { Spinner } from '@/components/ui/spinner'
import { Motion } from '@/constants/motion'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { useAuth } from '@/hooks/use-auth'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { Colors } from '@/theme'
import { StepScreen } from './step-registry'
import { StepLayer, type StepMotion } from './step-motion'
import {
  layerMoves,
  takesPick,
  transitionFor,
  transitionMs,
  type Direction,
  type StepShape,
  type Transition,
} from './step-transition'
import { useCarryBetween, useCarryHold, useCarrySnap } from '@/components/stage/carry'
import { useClip } from '@/components/stage/use-clip'
import { MOVE_MS } from './move-ms'
import { CornerEnvelope } from '@/components/table/corner-envelope'
import { Deck, PROGRAM_SLOT } from '@/components/table/deck'
import { TRAY_SCOPE } from '@/components/ui/tray'
import { popKind } from '@/components/ui/tray-motion'
import { doneBefore, roundEndAt, trayHeld } from './rounds'
import { useRegisterBack, useTrayWriter } from './step-hud'
import { flattenSteps, getStepId, resolveSavedStep, retakeSteps } from './flatten-steps'
import { backTrail, hydrateTrail, nextLanding, pushTrail, trailTop, type TrailStep } from './wizard-trail'
import { track } from '@/utils/analytics'
import { setLastDealt } from '@/utils/local/last-dealt'
import { calculateScores } from '@/utils/scoring/calculate-scores'
import { weakestTwo } from '@/utils/scoring/weakest'
import { completeOnboarding, saveOnboardingAnswers } from '@/utils/supabase/api/onboarding'
import { latestProgramQueryKey, userProgressQueryKey } from '@/utils/supabase/api/user-progress'
import { profileRowQueryKey } from '@/utils/supabase/api/profile'
import { completedActionsQueryKey, fetchCompletedActions } from '@/utils/supabase/api/completions'
import { noteExchanges, noteFields } from '@/utils/onboarding/note'
import { SHELVED } from './shelved'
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

const TABLE = Motion.table

/** The scope a step's carried pieces are found under (`CarrySlot`). */
const scopeOf = (id: string) => `step:${id}`

/** The results' scores: where the tray's tokens go (§6.6). */
const isScores = (s?: { _type: string; part?: string }) =>
  s?._type === 'resultsStep' && s.part === 'scores'
/** The open-text question's screen: the note (§6.5). */
const isNote = (s?: { _type: string; part?: string; questions?: { isOpenText?: boolean }[] }) =>
  s?._type === 'quizStep' && s.part !== 'preamble' && s.questions?.[0]?.isOpenText === true

/** The step on screen, and the one leaving it while a move plays. `exchange`:
 *  the sealed note's envelope parks in the corner in this move. */
type Shown = { id: string; arrival: StepMotion['arrival'] }
type Leaving = { id: string; transition: Transition; dir: Direction; exchange: boolean }

const EXCHANGE = Motion.note.exchange
/** A move's clip: the park runs on until the envelope is in the corner. */
const moveMs = (l: Leaving) => {
  const ms = transitionMs(l.transition, MOVE_MS)
  return l.exchange ? Math.max(ms, EXCHANGE.ms) : ms
}
/** A round's end (§6.3): the socket its token lands in, and the token's slot name. */
type Landing = { index: number; name: string }

/** Runs `fn` the first time it is called, and never again. */
function once(fn: () => void): () => void {
  let done = false
  return () => {
    if (done) return
    done = true
    fn()
  }
}

type WizardProps = {
  dimensions: AppDimension[]
  onComplete: () => void
  session: Session | null
  /** An onboarded player taking the quiz again, from Today's "Finish the quiz"
   *  or Profile's "Take the quiz". It starts on the first quiz question with
   *  no answers, ignoring a saved step (read once, at hydration), and walks
   *  `retakeSteps`: no trial, and for a player with a program, nothing past
   *  the scores. */
  retake?: { hasProgram: boolean }
}

export function Wizard({ dimensions, onComplete, session, retake }: WizardProps) {
  const chrome = useChrome()
  const { data: flow, isLoading: flowLoading, isError, error, refetch } = useOnboardingFlow()
  const { state: savedState, isLoading: stateLoading, saveState, clearState, error: sqliteError } = useOnboardingState()

  const retaking = retake !== undefined
  const retakeHasProgram = retake?.hasProgram ?? false
  const steps = useMemo(() => {
    const flat = flattenSteps(flow?.steps ?? [], !!session)
    return retaking ? retakeSteps(flat, retakeHasProgram) : flat
  }, [flow, session, retaking, retakeHasProgram])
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

  // The onboarding table (`table-flow`): the step on screen, the one leaving
  // it while a move plays, and whether the next change of step is a jump (a
  // cut). `run` counts moves, so each starts its clip once.
  const [shown, setShown] = useState<Shown | null>(null)
  const [leaving, setLeaving] = useState<Leaving | null>(null)
  const [jumping, setJumping] = useState(false)
  const [run, setRun] = useState(0)
  // The socket a round's token is landing in (§6.3); set by the move that
  // ends a round, null after any other.
  const [landing, setLanding] = useState<Landing | null>(null)
  const carryBetween = useCarryBetween()
  const carryHold = useCarryHold()
  const snapCarries = useCarrySnap()
  // The input rule (§6): a touch-down during a move snaps every running move,
  // a token's flight included. A touch on the incoming card's option also
  // picks it only once that card is past halfway in (`takesPick`); earlier,
  // it only snaps. Decided per touch, at touch-down, before the snap; the
  // step's pick asks once (`StepMotion.takesPick`). The refusal is that
  // touch's alone: it is cleared when the touch is over and when a move's
  // clip ends, so an activation with no touch-down of its own (TalkBack,
  // Switch Control) is never refused by an earlier touch.
  const pickAllowed = useRef(true)
  const clip = useClip({
    duration: leaving ? moveMs(leaving) : 0,
    onEnd: () => {
      pickAllowed.current = true
      setLeaving(null)
    },
  })
  /** A press lands on the step it sees: any move still playing ends first. */
  const finishMove = () => {
    if (leaving) clip.skip()
  }

  const handleTouchStart = () => {
    const allowed = leaving
      ? takesPick(leaving.transition, clip.t.get(), TABLE.turn.live)
      : true
    snapCarries()
    finishMove()
    // Set after the snap: the skip ends the move's clip at once, and its
    // `onEnd` clears the flag.
    pickAllowed.current = allowed
  }
  // After the touch's own press, which the same touch-end event runs first.
  const handleTouchEnd = () => {
    queueMicrotask(() => {
      pickAllowed.current = true
    })
  }
  const takePick = () => {
    const ok = pickAllowed.current
    pickAllowed.current = true
    return ok
  }

  const top = trailTop(trail, trailSteps)
  const currentStep = top >= 0 ? top : minStep

  const quizIndices = useMemo(
    () =>
      steps.flatMap((s, i) => (s._type === 'quizStep' && s.part !== 'preamble' ? [i] : [])),
    [steps],
  )
  // A preamble is a screen of the quiz, not a question of it: counting it would run the count of
  // questions left a step ahead of the answers.
  const quizCount = quizIndices.filter((i) => i <= currentStep).length
  const questionsLeft = quizIndices.length - quizCount + (quizIndices.includes(currentStep) ? 1 : 0)

  // The tray (§5): the wizard is its only writer. Each step on screen writes where the rounds
  // stand, before its first frame is painted. Off the quiz (`trayFor` is null) it holds the
  // rounds behind the step (`trayHeld`): the scores' leaving pill still holds its tokens, as the
  // last quiz screen left it. A relaunch writes its first tray with no landing, so it lands at
  // rest: filled up to the current round, the ring on it, no pops.
  const writeTray = useTrayWriter()
  const held = trayHeld(steps, currentStep)
  const trayFilled = held.filled
  const trayNow = held.now
  // A round's end writes its socket as landing, in the same commit as the
  // filled count that mounts the socket: the tray poses the token there for
  // its pop (`Tray`). It stays set until the next move: cleared before the
  // token has shown, it would put the token back at rest with no pop.
  const landingAt = landing?.index ?? null
  useLayoutEffect(() => {
    if (!hydrated) return
    writeTray({ filled: trayFilled, now: trayNow, landing: landingAt })
  }, [hydrated, trayFilled, trayNow, landingAt, writeTray])

  // Plain functions: the React Compiler memoizes them.
  const goTo = (index: number) => {
    const id = trailSteps[index]?.id
    if (!id) return
    setTrail((prev) => pushTrail(prev, id))
  }

  const handleSkipToSignIn = () => {
    const idx = steps.findIndex((s) => s._type === 'accountCreationStep')
    if (idx < 0) return
    finishMove()
    setJumping(true)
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
        // `useReminder()` in AppShell reads user-progress from the first render,
        // and Today's controller (in the home scene, mounted with the app)
        // reads the latest program, so both caches already hold the
        // pre-enrolment `null` under the client's 5-minute staleTime. Without
        // this, Today shows "no program" until the app is restarted. Awaited,
        // and before `refreshProfile` (which flips the app to home and starts
        // the hand-off pan): Today is already its first-run self when the
        // camera starts toward it, so the card and the track have a slot to
        // be carried to.
        //
        // The profile row too: Today's controller reads it as soon as a
        // session exists, on the account step, before the answers are saved,
        // so it was cached with null scores. Left alone, Profile shows "Take
        // the quiz" instead of the scores, and Today's day-1 card misses the
        // living-situation swap note.
        //
        // The program's completions too: Today waits for them once it has a
        // program, and with none cached for the new enrolment it met the
        // hand-off pan as its skeleton and faded in after the camera landed.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: userProgressQueryKey }),
          queryClient.invalidateQueries({ queryKey: latestProgramQueryKey }),
          queryClient.invalidateQueries({ queryKey: profileRowQueryKey(userId) }),
          program
            ? queryClient.prefetchQuery({
                queryKey: completedActionsQueryKey(program.programId),
                queryFn: () => fetchCompletedActions(program.programId),
              })
            : null,
        ])
        await refreshProfile(userId)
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
    finishMove()
    setJumping(true)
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
    // The back icon and Android's back are presses: a token in the air lands
    // first, then the tray gives it up (§6.4).
    snapCarries()
    finishMove()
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
    if (retaking && firstQuestion >= 0) {
      start = Math.max(minStep, firstQuestion)
    } else if (savedState && steps.length > 0) {
      const idx = resolveSavedStep(savedState.currentStep, steps)
      if (idx >= 0) {
        start = Math.max(minStep, idx)
        setAnswers(savedState.answers)
        // Resumed signed in on the account step with the quiz done (signed in, then
        // closed before the pass-through): start where the pass-through would go,
        // not on a form that would cut in and pan straight off.
        if (session && savedState.answers.dimensionScores && steps[start]?._type === 'accountCreationStep') {
          start = Math.min(nextLanding(start, trailSteps, trailRules), steps.length - 1)
        }
      }
    }
    setTrail(steps.length > 0 ? hydrateTrail(Math.min(start, steps.length - 1), trailSteps, trailRules) : [])
    setHydrated(true)
  }

  // A new step on screen: which move takes the table there. Adjusted during
  // render, like hydration, so the first frame of the new step is already the
  // first frame of its move. By id, not index: signing in re-flattens the
  // steps (the preamble drops out) and shifts every index after it.
  const here = hydrated && currentStep < steps.length ? steps[currentStep] : undefined
  const hereId = here ? getStepId(here) : null
  if (here && hereId !== null && shown?.id !== hereId) {
    const was = shown ? steps.findIndex((s) => getStepId(s) === shown.id) : -1
    const dir: Direction =
      shown === null || jumping || was < 0 ? 'jump' : currentStep > was ? 'forward' : 'back'
    const transition = was < 0 ? 'cut' : transitionFor(shapeOf(steps[was]), shapeOf(here), dir)
    // Forward from the sealed note to the scores, the envelope goes into the
    // deck — read off the answers this move starts with (leaving the last
    // question has merged `openText` into them).
    const exchange = noteExchanges(
      { forward: dir === 'forward', fromNote: isNote(steps[was]), toScores: isScores(here) },
      answers,
    )
    setShown({ id: hereId, arrival: dir === 'forward' ? 'advance' : dir === 'back' ? 'back' : 'jump' })
    setLeaving(shown && transition !== 'cut' ? { id: shown.id, transition, dir, exchange } : null)
    setJumping(false)
    if (shown && transition !== 'cut') setRun((n) => n + 1)
    // Forward off a round's last card ends the round: its token lands in the
    // tray. Forward only — `roundEndAt` also answers for a back off that card.
    // Never into the scores: there the tray's tokens leave it (§6.6), so none
    // is posed to land in a socket.
    const ended = dir === 'forward' && !isScores(here) ? roundEndAt(steps[was], here) : null
    const dimension = ended !== null ? steps[was].round?.dimension : undefined
    setLanding(ended !== null && dimension ? { index: ended, name: `tok:${dimension}` } : null)
  }

  // Each move: the clock back to 0 before the first frame is painted (so an
  // incoming card is not seen at rest for a frame), then the clip plays — in a
  // passive effect, after the clip's own clock has registered for this move.
  useLayoutEffect(() => {
    if (run > 0) clip.t.set(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run])

  // Every dimension's token, in config order: socket *i*, score row *i*.
  const tokens = useMemo(() => dimensions.map((d) => `tok:${d.id}`), [dimensions])

  // A round's end (§6.3): the plate's token flies to its socket in the tray.
  // The socket is held hidden from this commit — the one that mounts it — so
  // it never shows before the token arrives; a frame later, with the socket
  // laid out, the token is carried over the HUD on an ease-out, the full
  // flight for the first and last rounds and the short one between. The hold
  // is always released here (a missing slot never settles it), Reduce Motion
  // included: there nothing flies, and the release is what shows the token,
  // which the tray fades in. A back or an unmount releases it too; by then a
  // touch has landed the flight (`snapCarries`).
  useLayoutEffect(() => {
    if (run === 0 || !landing || !leaving) return
    const release = once(carryHold([{ scope: TRAY_SCOPE, name: landing.name }]))
    const R = TABLE.round
    const kind = popKind(landing.index, dimensions.length)
    const from = scopeOf(leaving.id)
    const frame = requestAnimationFrame(() => {
      void carryBetween({
        from,
        to: TRAY_SCOPE,
        names: [landing.name],
        ms: R.flight[kind],
        lift: R.lift[kind],
        layer: 'hud',
        easing: 'out',
      }).then(release)
    })
    return () => {
      cancelAnimationFrame(frame)
      release()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run])
  // To the scores (§6.6): the tray's six tokens leave their sockets for the
  // score rows, `trayToRows.apart` apart from `trayToRows.at` into the move,
  // over the HUD on an ease-out; row *i*'s bar starts as token *i* lands
  // (`ScoreRows`: `reveal.barsAt` + `rowApart`·*i*). No pop: the row is a slot
  // and the bar is the beat. The rows are held hidden from this commit, the
  // one that mounts them, and each shows as its own token lands (the landing
  // clears the hold). A socket a token has left stays empty after the landing
  // (held from its departure, younger than its flight) while the empty pill
  // leaves (`trayLeaves`); once all are done every socket is held, so a token
  // a snap kept from flying is not left in the tray. A touch lands them all
  // (`snapCarries`; one before `at` sends none, and they show in their rows).
  // Reduce Motion: nothing flies or waits — they are in their rows at once.
  // The holds are always released here: the rows on landing and in cleanup,
  // the tray's on the next move (back to the note, it refills with no flight).
  useLayoutEffect(() => {
    if (run === 0 || !leaving || leaving.dir !== 'forward' || !shown) return
    if (!isScores(steps.find((s) => getStepId(s) === shown.id))) return
    const rows = scopeOf(shown.id)
    const releaseRows = once(carryHold(tokens.map((name) => ({ scope: rows, name }))))
    const emptied: (() => void)[] = []
    let live = true
    const empty = (names: readonly string[]) => {
      if (live) emptied.push(carryHold(names.map((name) => ({ scope: TRAY_SCOPE, name }))))
    }
    const R = TABLE.trayToRows
    void carryBetween({
      from: TRAY_SCOPE,
      to: rows,
      names: tokens,
      at: R.at,
      apart: R.apart,
      ms: R.ms,
      lift: R.lift,
      layer: 'hud',
      easing: 'out',
      onLeave: (name) => empty([name]),
    }).then(() => {
      empty(tokens)
      releaseRows()
    })
    return () => {
      live = false
      releaseRows()
      for (const release of emptied) release()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run])
  useEffect(() => {
    if (run === 0) return
    clip.play()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run])

  // results.scores ↔ results.program: the program card's two tokens travel
  // from their score rows with the pan, gaining a white rim as they reach the
  // navy card (and back again). Usually the two lowest; every dimension is
  // offered so a match built on another one still has both of its tokens
  // carried — only names with a slot at both ends fly.
  useEffect(() => {
    if (run === 0 || !leaving || leaving.transition !== 'pan' || !shown) return
    const from = steps.find((s) => getStepId(s) === leaving.id)
    const to = steps.find((s) => getStepId(s) === shown.id)
    const parts = [from?.part, to?.part]
    if (!(parts.includes('scores') && parts.includes('program'))) return
    const dir = leaving.dir === 'back' ? -1 : 1
    const C = TABLE.carry.tokens
    // A frame for the incoming step to lay out its slots. Its slot is measured
    // where it rests: the pan is a UI-thread transform (`StepLayer`), which
    // `measureInWindow` never sees, so there is nothing to back out. (Backing
    // the pan's offset out sent the tokens a screen to the left, off the table.)
    const frame = requestAnimationFrame(() => {
      void carryBetween({
        from: scopeOf(leaving.id),
        to: scopeOf(shown.id),
        names: tokens,
        ms: C.ms,
        lift: C.lift,
        rim: dir === 1 ? C.rim : 0,
      })
    })
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run])

  // Preview (results.program → the overview): the program's card and its deck
  // glide straight to the overview's header while the rest of the screen pans
  // (`onboarding-arrivals-lab.html`). One object: it keeps its size and
  // becomes the header — the buttons fade as it closes up (`morph`). Back
  // from the overview, the screen just pans.
  useEffect(() => {
    if (run === 0 || !leaving || leaving.transition !== 'pan' || !shown) return
    if (leaving.dir === 'back') return
    const from = steps.find((s) => getStepId(s) === leaving.id)
    const to = steps.find((s) => getStepId(s) === shown.id)
    if (from?.part !== 'program' || to?._type !== 'programOverviewStep') return
    const frame = requestAnimationFrame(() => {
      void carryBetween({
        from: scopeOf(leaving.id),
        to: scopeOf(shown.id),
        names: [PROGRAM_SLOT],
        ms: Motion.camera.pan.ms,
        lift: 0,
        morph: true,
      })
    })
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run])

  // Back to the program or the overview (`toBridge` reversed): its card comes
  // out of the deck and turns face up. (Forward, the card leaves on the press
  // — `useShelve`.) Only a step with the program's deck has the slot, so a pan
  // anywhere else finds nothing to carry.
  useEffect(() => {
    if (run === 0 || !leaving || leaving.transition !== 'pan' || !shown) return
    const to = steps.find((s) => getStepId(s) === shown.id)
    const forward = leaving.dir !== 'back'
    // Only the card that was shelved comes back: picking the other program
    // (or previewing first) left the best match's card where it was.
    if (forward || (to?.part !== 'program' && to?._type !== 'programOverviewStep')) return
    if (answers[SHELVED] !== true) return
    const S = TABLE.shelve
    const frame = requestAnimationFrame(() => {
      void carryBetween({
        from: scopeOf(leaving.id),
        to: scopeOf(shown.id),
        names: [PROGRAM_SLOT],
        ms: S.ms,
        lift: S.lift,
        turn: forward ? [0, S.turn] : [S.turn, 0],
        back: forward ? [0, 1] : [1, 0],
      })
    })
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run])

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

  /** On to the next step; `pastOverview` steps over a program overview
   *  ("Choose this program" commits — the overview is "Preview"'s). */
  function handleNext(pastOverview = false) {
    finishMove()
    const next = nextLanding(currentStep, trailSteps, trailRules, pastOverview ? OVERVIEW : [])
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

  const id = getStepId(step)
  const out = leaving ? steps.find((s) => getStepId(s) === leaving.id) : undefined
  const moves = leaving ? layerMoves(leaving.transition, leaving.dir) : null
  const dir = leaving?.dir === 'back' ? -1 : 1
  const reduced = clip.reduced
  // Account, trial and bridge each hold the chosen program's deck at the same
  // corner: a pan between two of them keeps one deck still, not two in motion.
  const holdsDeck = (s?: { _type: string }) =>
    !!answers.selectedProgram &&
    (s?._type === 'accountCreationStep' || s?._type === 'paywallStep' || s?._type === 'bridgeStep')
  const deckHeld = !!moves && leaving?.transition === 'pan' && holdsDeck(out) && holdsDeck(step)
  // The sealed note's envelope waits in the corner from the scores until the
  // program's deck lands on it (`CornerEnvelope`): on every step after the
  // note that does not hold the deck, and through the shelve's pan into one
  // that does, until the deck has landed. Not while the park itself plays
  // (the note's own envelope is the one flying there).
  const noteAt = steps.findIndex((s) => isNote(s))
  const beforeDeck = (s?: { _type: string }) => {
    const i = s ? steps.indexOf(s as (typeof steps)[number]) : -1
    return noteAt >= 0 && i > noteAt && !holdsDeck(s)
  }
  const parked =
    noteFields(answers).onboarding_note !== null &&
    !leaving?.exchange &&
    (beforeDeck(step) || (!!moves && leaving?.dir === 'forward' && beforeDeck(out) && holdsDeck(step)))
  // The round just finished, when this step is the first after it: its plate
  // or its heading says so (§5).
  const doneAt = doneBefore(steps, currentStep)
  const doneId = doneAt !== null ? steps[currentStep - 1]?.round?.dimension : undefined
  const doneName = doneId ? dimensions.find((d) => d.id === doneId)?.name : undefined

  // The step leaving stays on the table, under the same key so it is the same
  // instance, until its move ends: inert (no HUD, no touches, no handlers) and
  // drawn above the one arriving — a thrown card goes over the next. Except
  // in an unturn: card 2 goes back under card 1, to its peek (§6.4).
  const under = leaving?.transition === 'unturn'
  const outgoing =
    leaving && out && moves ? (
      <StepLayer
        key={leaving.id}
        scope={scopeOf(leaving.id)}
        motion={{
          role: 'out',
          move: moves.out,
          dir,
          t: clip.t,
          reduced,
          arrival: 'jump',
          deckHeld,
          takesPick: refusePick,
          exchange: leaving.exchange,
        }}
      >
        <StepScreen
          step={out}
          part={out.part}
          dimensions={dimensions}
          allQuestions={allQuestions}
          answers={answers}
          onAnswer={noop}
          onNext={noop}
          onComplete={noopAsync}
          onSkipToSignIn={noop}
          onGoToStart={noop}
          isFirst
          isLast={false}
          questionsLeft={questionsLeft + (dir === 1 ? 1 : -1)}
        />
      </StepLayer>
    ) : null
  return (
    <View
      className="flex-1"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* Under the steps: a step's deck, landing in the corner, covers it. */}
      {parked ? <CornerEnvelope /> : null}
      {under ? outgoing : null}
      <StepLayer
        key={id}
        scope={scopeOf(id)}
        motion={{
          role: moves ? 'in' : 'rest',
          move: moves?.in ?? 'rest',
          dir,
          t: clip.t,
          reduced,
          arrival: shown?.arrival ?? 'jump',
          deckHeld,
          takesPick: takePick,
          exchange: moves ? leaving?.exchange : false,
        }}
      >
        <StepScreen
          step={step}
          part={step.part}
          dimensions={dimensions}
          allQuestions={allQuestions}
          answers={answers}
          onAnswer={handleAnswer}
          onNext={() => handleNext()}
          onCommit={() => handleNext(true)}
          onBack={previous ? handleBack : undefined}
          onComplete={handleComplete}
          onSkipToSignIn={handleSkipToSignIn}
          onGoToStart={handleGoToStart}
          isFirst={!previous}
          isLast={currentStep === steps.length - 1}
          questionsLeft={questionsLeft}
          doneName={doneName}
        />
      </StepLayer>
      {under ? null : outgoing}
      {deckHeld ? <Deck count={4} /> : null}
    </View>
  )
}

const noop = () => {}
/** "Choose this program" commits: the overview is "Preview"'s. */
const OVERVIEW = ['programOverviewStep'] as const
/** The outgoing step takes no touches; nothing it holds is picked. */
const refusePick = () => false
const noopAsync = async () => {}

/** What the transition table needs of a step. */
function shapeOf(step: {
  _type: string;
  part?: string;
  round?: { index: number; card: number };
}): StepShape {
  const { round } = step
  return {
    type: step._type,
    part: step.part,
    round: round && { index: round.index, card: round.card },
  }
}
