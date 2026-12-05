import { Platform } from "react-native";
import Purchases, { LOG_LEVEL, type CustomerInfo, type PurchasesOfferings } from "react-native-purchases";
import { customerInfoQueryKey } from "@/hooks/query-keys";
import { queryClient } from "@/utils/query-client";

/**
 * The only file that imports `react-native-purchases` (06 §4.8). With no key
 * (web, or an env without RevenueCat) the SDK stays unconfigured, every call
 * here resolves null, and access is open (M §4.7).
 */
const apiKey = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});

export const isRevenueCatConfigured = Boolean(apiKey);

/** The SDK's own offerings object, unmapped: what the offerings query caches. */
export type StoreOfferings = PurchasesOfferings;
export type StoreCustomerInfo = CustomerInfo;

/** Configures once, and keeps the customer-info query fed from the SDK's listener. */
export function configureRevenueCat(): void {
  if (!apiKey) return;
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey });
  Purchases.addCustomerInfoUpdateListener((info) => queryClient.setQueryData(customerInfoQueryKey, info));
}

/** Aligns RevenueCat's app user id with Supabase's, so entitlements follow the account. Seeds the cache. */
export async function logInPurchaser(userId: string): Promise<CustomerInfo | null> {
  if (!apiKey) return null;
  const { customerInfo } = await Purchases.logIn(userId);
  queryClient.setQueryData(customerInfoQueryKey, customerInfo);
  return customerInfo;
}

/** Back to an anonymous purchaser; only an identified one can log out. */
export async function logOutPurchaser(): Promise<null> {
  if (!apiKey) return null;
  if (await Purchases.isAnonymous()) return null;
  await Purchases.logOut();
  return null;
}

export async function fetchCustomerInfo(): Promise<CustomerInfo | null> {
  if (!apiKey) return null;
  return Purchases.getCustomerInfo();
}

/** Null with no key. */
export async function fetchOfferings(): Promise<StoreOfferings | null> {
  if (!apiKey) return null;
  return Purchases.getOfferings();
}
