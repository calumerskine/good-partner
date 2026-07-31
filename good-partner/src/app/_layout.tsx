import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { SQLiteProvider } from 'expo-sqlite'
import { QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { GoogleSignin } from '@react-native-google-signin/google-signin'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { UiCapture } from '@/components/dev/ui-capture'
import { SanitySyncProvider } from '@/components/sanity-sync-provider'
import { ThemedText } from '@/components/themed-text'
import { Wizard } from '@/components/onboarding/wizard'
import { AuthProvider } from '@/contexts/auth-context'
import { useAppConfig } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'
import { useReminder } from '@/hooks/use-reminder'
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

  return (
    <View className="flex-1">
      {onboardingComplete ? (
        <AppTabs />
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

  return (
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
}
