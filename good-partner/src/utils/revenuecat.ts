import { Platform } from 'react-native'
import Purchases, { LOG_LEVEL } from 'react-native-purchases'
import { syncSubscription } from '@/utils/supabase/api/subscription'

// No key (web, or an env without RevenueCat set up) — leave the SDK unconfigured;
// the paywall falls back to the Sanity-authored, skippable screen.
const apiKey = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
})

export const isRevenueCatConfigured = Boolean(apiKey)

export function configureRevenueCat(): void {
  if (!apiKey) return
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG)
  Purchases.configure({ apiKey })
  // Renewals, expiries, billing failures and purchases made on another device all
  // arrive here, not just the ones this app initiates. Never removed — app lifetime.
  Purchases.addCustomerInfoUpdateListener((info) => {
    syncSubscription(info).catch(() => {})
  })
}
