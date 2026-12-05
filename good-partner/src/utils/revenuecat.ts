import { Platform } from 'react-native'
import Purchases, { LOG_LEVEL } from 'react-native-purchases'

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
}
