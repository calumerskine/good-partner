import { useLayoutEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import type { Session } from '@supabase/supabase-js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { DevTimeScaleButton } from '@/components/dev/time-scale'
import { UiCapture } from '@/components/dev/ui-capture'
import { useHomeScene } from '@/components/scenes/home-scene'
import { useOnboardingScene } from '@/components/scenes/onboarding-scene'
import { Stage, useStageController } from '@/components/stage/stage'
import { ThemedText } from '@/components/themed-text'
import { useAccess } from '@/hooks/use-access'
import { useAppConfig } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'
import { useReminder } from '@/hooks/use-reminder'
import { useLatestProgram } from '@/hooks/use-user-progress'
import type { AppDimension } from '@/utils/sanity/types/app-config'

function DevCaptureButton({ onPress }: { onPress: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <Pressable
      accessibilityLabel="Open UI capture"
      testID="open-ui-capture"
      onPress={onPress}
      className="absolute right-3 z-50 rounded-sm bg-content px-2 py-1 dark:bg-content-dark"
      style={{ top: insets.top + 4 }}
    >
      <ThemedText type="overline" className="text-canvas dark:text-canvas-dark">
        UI
      </ThemedText>
    </Pressable>
  )
}

type Scene = 'onboarding' | 'home'

type AppStageProps = {
  scene: Scene
  dimensions: AppDimension[]
  session: Session | null
  locked: boolean
  onOnboardingComplete: () => void
  onBypassPaywall: () => void
  /** Puts the app back in the onboarding scene, for a quiz retaken from home. */
  onRetakeQuiz: () => void
  /** Returns the app to the home scene, for a retake left before its end. */
  onExitQuiz: () => void
}

/**
 * The app's one stage and its one controller, mounted once the auth and config
 * gates have passed — so the controller is created already resting on the
 * right region (`today` for a returning user, `wizard` for a new one) and never
 * shows a frame of the other. It stays mounted for the app's life: onboarding
 * and home are two scenes on the same table, and the hand-off between them is
 * `go("today")`, a cut: the bridge is gone at once and Today arrives fresh, its
 * blocks rising in order (`fresh`).
 */
function AppStage({
  scene,
  dimensions,
  session,
  locked,
  onOnboardingComplete,
  onBypassPaywall,
  onRetakeQuiz,
  onExitQuiz,
}: AppStageProps) {
  const controller = useStageController(scene === 'home' ? 'today' : 'wizard')
  // Each "Finish the quiz" is a fresh wizard, on its first question.
  const [quizRun, setQuizRun] = useState(0)
  // Today is arriving from onboarding: its blocks rise in order and the tab bar
  // rises after them. Set on the commit that starts the hand-off, so Today
  // mounts already knowing it. Spent by the first open day Today draws with it
  // (`onArrived`), so any later mount of that (a new day, a tab return) is in
  // place; or cleared once the camera has left Today, if what Today drew was
  // not an open day (an error, no program, a finished program).
  const [fresh, setFresh] = useState(false)
  // The retake under way, if any: whether the player already has a program
  // (then it ends on the scores) and the region it was started from (where
  // leaving it, or finishing it on the scores, goes back to). Cleared when it
  // ends: left set, the next onboarding on the device would mount as a retake.
  const [retake, setRetake] = useState<{ hasProgram: boolean; from: 'today' | 'profile' } | null>(null)
  const latest = useLatestProgram()
  const onboarding = useOnboardingScene({
    controller,
    dimensions,
    session,
    retake: retake ? { run: quizRun, hasProgram: retake.hasProgram } : null,
    // One handler, so the scene and the region change in one render.
    onExit: retake
      ? () => {
          controller.go(retake.from)
          setRetake(null)
          onExitQuiz()
        }
      : undefined,
    onComplete: () => {
      onOnboardingComplete()
      if (retake?.hasProgram) {
        // The retake ended on the scores: back where it was started, a cut.
        controller.go(retake.from)
      } else if (controller.destination.get() !== 'today') {
        // Usually already there: the profile refresh flipped the scene and the
        // cut below came first, and the wizard is gone by the time this runs.
        setFresh(true)
        controller.go('today')
      }
      setRetake(null)
    },
  })
  const home = useHomeScene({
    controller,
    locked,
    onBypassPaywall,
    fresh,
    onArrived: () => setFresh(false),
    // Today's no-program state and Profile's "Take the quiz": back to the
    // wizard's first question, one screen left of Today (spec open question
    // 5). A cut, like every move in this build. Still loading or failed, the
    // latest program counts as none: the retake then runs the whole flow.
    onFinishQuiz: () => {
      setRetake({
        hasProgram: latest.data != null,
        from: controller.region === 'profile' ? 'profile' : 'today',
      })
      setQuizRun((n) => n + 1)
      onRetakeQuiz()
      controller.go('wizard')
    },
  })

  // The scene can flip with no handler: the wizard refreshes the profile (which
  // sets `onboarding_completed_at`) a render before it calls `onComplete`, and a
  // sign-in to an account that finished onboarding elsewhere does the same. The
  // wizard region is still mounted and on camera on that commit, so the move
  // starts here — before paint — and shows neither a blank nor a wrong-region
  // frame. Both ways are a cut: onboarding → home drops the wizard at once and
  // Today arrives fresh (latched below, in the same render that flips the
  // scene); back to the wizard ("Finish the quiz") is the same cut the other way.
  const onWizard = controller.region === 'wizard'
  const handingOff = scene === 'home' && onWizard
  if (handingOff && !fresh) setFresh(true)
  else if (fresh && !handingOff && controller.region !== 'today') setFresh(false)
  useLayoutEffect(() => {
    if (scene === 'home' && onWizard) controller.go('today')
    else if (scene === 'onboarding' && !onWizard) controller.go('wizard')
  }, [scene, onWizard, controller])

  // The HUD follows the camera, not the flag: until the cut lands the wizard is
  // what is on screen, so it keeps the onboarding HUD (no tab bar over it).
  const hud = onWizard ? onboarding.hud : home.hud

  return (
    <Stage controller={controller} {...hud}>
      {onboarding.regions}
      {scene === 'home' || !onWizard ? home.regions : null}
    </Stage>
  )
}

/**
 * The app is one screen: one stage holding both scenes — onboarding (the
 * wizard's region) and home (Today, the board, Profile and the tab bar).
 * Moving between regions is state, not routes (spec §10 A).
 */
function AppShell() {
  const { session, profile, isLoading: authLoading } = useAuth()
  const { data: config, isLoading: configLoading, isError: configError } = useAppConfig()
  const [onboardingDone, setOnboardingDone] = useState(false)
  // An onboarded user retaking the quiz from Today or Profile: the onboarding
  // scene again until the wizard completes or the retake is left.
  const [retakingQuiz, setRetakingQuiz] = useState(false)
  const [uiCapture, setUiCapture] = useState(false)
  const access = useAccess()
  // Set only from inside the paywall, and only when the store has nothing to
  // sell — see `PaywallScreen`'s `nothingToSell`. Session-scoped on purpose: it
  // is a way past a broken offering, not a way past paying.
  const [bypassedPaywall, setBypassedPaywall] = useState(false)

  // Re-arms the rolling reminder window on every app open, and again whenever
  // the progress query changes (which the Today completion mutation does).
  useReminder()

  if (authLoading || configLoading) {
    return null
  }

  if (configError || !config) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas dark:bg-canvas-dark">
        <ThemedText>Failed to load app config</ThemedText>
      </View>
    )
  }

  if (__DEV__ && uiCapture) {
    return <UiCapture onClose={() => setUiCapture(false)} />
  }

  const onboardingComplete =
    (session && profile?.onboarding_completed_at) || onboardingDone
  const scene: Scene = onboardingComplete && !retakingQuiz ? 'home' : 'onboarding'

  // Days 1–7 are free for everyone; after that the entitlement is the only key.
  // The gate sits here rather than on Today so it covers every region at once.
  const locked = access.state === 'locked' && !bypassedPaywall

  return (
    <View className="flex-1">
      <AppStage
        scene={scene}
        dimensions={config.dimensions}
        session={session}
        locked={locked}
        onOnboardingComplete={() => {
          setOnboardingDone(true)
          setRetakingQuiz(false)
        }}
        onBypassPaywall={() => setBypassedPaywall(true)}
        onRetakeQuiz={() => setRetakingQuiz(true)}
        onExitQuiz={() => setRetakingQuiz(false)}
      />
      {__DEV__ ? <DevCaptureButton onPress={() => setUiCapture(true)} /> : null}
      {__DEV__ ? <DevTimeScaleButton /> : null}
    </View>
  )
}

export default function Index() {
  return <AppShell />
}
