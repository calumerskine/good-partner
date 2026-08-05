import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { SQLiteProvider } from 'expo-sqlite'
import { QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { GoogleSignin } from '@react-native-google-signin/google-signin'
import { PostHogProvider } from 'posthog-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { UiCapture } from '@/components/dev/ui-capture'
import { PaywallScreen } from '@/components/paywall/paywall-screen'
import { SanitySyncProvider } from '@/components/sanity-sync-provider'
import { ThemedText } from '@/components/themed-text'
import { Wizard } from '@/components/onboarding/wizard'
import { AuthProvider } from '@/contexts/auth-context'
import { useAccess } from '@/hooks/use-access'
import { useAppConfig } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'
import { useReminder } from '@/hooks/use-reminder'
import { posthog } from '@/utils/analytics'
import { queryClient } from '@/utils/query-client'
import { configureRevenueCat } from '@/utils/revenuecat'
import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'
import '@/global.css'

GoogleSignin.configure({
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',
  // Android has no client ID of its own — it authenticates against the *web*
  // client and the app's SHA-1. Without this, signIn() fails DEVELOPER_ERROR.
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
})

configureRevenueCat()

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
      <ThemedText type="labelMono" className="text-canvas dark:text-canvas-dark">
        UI
      </ThemedText>
    </Pressable>
  )
}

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

  // Days 1–7 are free for everyone; after that the entitlement is the only key.
  // The gate sits here rather than on Today so it covers every tab at once.
  const locked = access.state === 'locked' && !bypassedPaywall

  return (
    <View className="flex-1">
      {onboardingComplete ? (
        locked ? (
          <PaywallScreen source="gate" onDismiss={() => setBypassedPaywall(true)} />
        ) : (
          <AppTabs />
        )
      ) : (
        <Wizard
          dimensions={config.dimensions}
          session={session}
          onComplete={() => setOnboardingDone(true)}
        />
      )}
      {__DEV__ ? <DevCaptureButton onPress={() => setUiCapture(true)} /> : null}
    </View>
  )
}

export default function TabLayout() {
  const [fontsLoaded] = useFonts({
    'Gabarito-Regular': require('@/assets/fonts/Gabarito-Regular.ttf'),
    'Gabarito-Medium': require('@/assets/fonts/Gabarito-Medium.ttf'),
    'Gabarito-SemiBold': require('@/assets/fonts/Gabarito-SemiBold.ttf'),
    'Gabarito-Bold': require('@/assets/fonts/Gabarito-Bold.ttf'),
    'Gabarito-ExtraBold': require('@/assets/fonts/Gabarito-ExtraBold.ttf'),
    'Gabarito-Black': require('@/assets/fonts/Gabarito-Black.ttf'),
    'SpaceMono-Regular': require('@/assets/fonts/SpaceMono-Regular.ttf'),
    'InstrumentSerif-Regular': require('@/assets/fonts/InstrumentSerif-Regular.ttf'),
    'InstrumentSerif-Italic': require('@/assets/fonts/InstrumentSerif-Italic.ttf'),
  })
  if (!fontsLoaded) return null

  const app = (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <SanitySyncProvider>
          <AuthProvider>
            <AnimatedSplashOverlay />
            <AppShell />
          </AuthProvider>
        </SanitySyncProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  )

  // Wraps rather than replaces: the provider is what starts session replay and
  // touch autocapture, and it must sit above everything it is meant to see. With
  // no PostHog key the client is null and the app renders unwrapped — passing a
  // null client would leave the provider trying to configure itself from
  // nothing. Same degrade-to-nothing contract as RevenueCat.
  return posthog ? <PostHogProvider client={posthog}>{app}</PostHogProvider> : app
}
