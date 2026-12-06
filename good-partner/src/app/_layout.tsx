import { Slot } from 'expo-router'
import { SQLiteProvider } from 'expo-sqlite'
import { QueryClientProvider } from '@tanstack/react-query'
import { GoogleSignin } from '@react-native-google-signin/google-signin'
import { PostHogProvider } from 'posthog-react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import { NotificationSessionWatch } from '@/components/notifications/notifications-host'
import { AppStatusBar } from '@/components/app-status-bar'
import { SanitySyncProvider } from '@/components/sanity-sync-provider'
import { AuthProvider } from '@/contexts/auth-context'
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

export default function RootLayout() {
  // The gesture root: the kept-day sheet's drag (`sheet-drag`) is a gesture
  // handler pan, and handlers only receive touches beneath one of these.
  const app = (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <SanitySyncProvider>
          <AuthProvider>
            <NotificationSessionWatch />
            <AppStatusBar />
            <AnimatedSplashOverlay />
            <Slot />
          </AuthProvider>
        </SanitySyncProvider>
      </QueryClientProvider>
    </SQLiteProvider>
    </GestureHandlerRootView>
  )

  // Wraps rather than replaces: the provider is what starts session replay (it
  // is given no `autocapture` prop, so touch autocapture stays off), and it
  // must sit above everything it is meant to see. With no PostHog key the
  // client is null and the app renders unwrapped — passing a null client would
  // leave the provider trying to configure itself from nothing. Same
  // degrade-to-nothing contract as RevenueCat.
  return posthog ? <PostHogProvider client={posthog}>{app}</PostHogProvider> : app
}
