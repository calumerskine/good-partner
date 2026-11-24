import { useState } from 'react'
import { Pressable, View } from 'react-native'
import type { Session } from '@supabase/supabase-js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { UiCapture } from '@/components/dev/ui-capture'
import { HomeScene } from '@/components/scenes/home-scene'
import { OnboardingScene } from '@/components/scenes/onboarding-scene'
import { useStageController } from '@/components/stage/stage'
import { ThemedText } from '@/components/themed-text'
import { useAccess } from '@/hooks/use-access'
import { useAppConfig } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'
import { useReminder } from '@/hooks/use-reminder'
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
}

/**
 * One stage controller per scene, created already resting on the scene's first
 * region — so the first frame is the right one, with no catch-up cut. Keyed by
 * scene in `AppShell`: the scene can flip without a handler (a sign-in to an
 * account that finished onboarding elsewhere refreshes the profile), and a fresh
 * controller is the only way to start on the right region on that frame.
 */
function AppStage({
  scene,
  dimensions,
  session,
  locked,
  onOnboardingComplete,
  onBypassPaywall,
}: AppStageProps) {
  const controller = useStageController(scene === 'home' ? 'today' : 'wizard')
  return scene === 'home' ? (
    <HomeScene controller={controller} locked={locked} onBypassPaywall={onBypassPaywall} />
  ) : (
    <OnboardingScene
      controller={controller}
      dimensions={dimensions}
      session={session}
      onComplete={onOnboardingComplete}
    />
  )
}

/**
 * The app is one screen: a stage holding either the onboarding scene (the
 * wizard's region) or the home scene (Today, the board, Profile and the tab
 * bar). Moving between regions is state, not routes (spec §10 A).
 */
function AppShell() {
  const { session, profile, isLoading: authLoading } = useAuth()
  const { data: config, isLoading: configLoading, isError: configError } = useAppConfig()
  const [onboardingDone, setOnboardingDone] = useState(false)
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
  const scene: Scene = onboardingComplete ? 'home' : 'onboarding'

  // Days 1–7 are free for everyone; after that the entitlement is the only key.
  // The gate sits here rather than on Today so it covers every region at once.
  const locked = access.state === 'locked' && !bypassedPaywall

  return (
    <View className="flex-1">
      <AppStage
        key={scene}
        scene={scene}
        dimensions={config.dimensions}
        session={session}
        locked={locked}
        onOnboardingComplete={() => setOnboardingDone(true)}
        onBypassPaywall={() => setBypassedPaywall(true)}
      />
      {__DEV__ ? <DevCaptureButton onPress={() => setUiCapture(true)} /> : null}
    </View>
  )
}

export default function Index() {
  return <AppShell />
}
