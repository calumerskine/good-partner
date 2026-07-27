import { useState } from 'react'
import { Platform, View } from 'react-native'
import Purchases from 'react-native-purchases'
import { SQLiteProvider } from 'expo-sqlite'
import { QueryClientProvider } from 'react-query'
import { useFonts } from 'expo-font'
import { GoogleSignin } from '@react-native-google-signin/google-signin'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { ThemedText } from '@/components/themed-text'
import { Wizard } from '@/components/onboarding/wizard'
import { AuthProvider } from '@/contexts/auth-context'
import { useAppConfig } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'
import { queryClient } from '@/utils/query-client'
import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'
import '@/global.css'

GoogleSignin.configure({
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',
})

// No key (web, or an env without RevenueCat set up) — leave the SDK unconfigured;
// the paywall falls back to a skippable screen.
const revenueCatKey = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
})
if (revenueCatKey) Purchases.configure({ apiKey: revenueCatKey })

function AppShell() {
  const { session, profile, isLoading: authLoading } = useAuth()
  const { data: config, isLoading: configLoading, isError: configError } = useAppConfig()
  const [onboardingDone, setOnboardingDone] = useState(false)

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
  })
  if (!fontsLoaded) return null

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AnimatedSplashOverlay />
          <AppShell />
        </AuthProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  )
}
