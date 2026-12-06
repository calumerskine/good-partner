import { Platform } from "react-native";
import Purchases, { LOG_LEVEL, type CustomerInfo, type PurchasesOfferings } from "react-native-purchases";
import { customerInfoQueryKey } from "@/hooks/query-keys";
import { purchaserNeedsLogIn } from "@/hooks/store-rules";
import { getItem, setItem } from "@/utils/local/kv";
import { queryClient } from "@/utils/query-client";

/**
 * The only file that imports `react-native-purchases` (06 §4.8). With no key
 * (web, or an env without RevenueCat) the SDK stays unconfigured, every call
 * here resolves null, and access is open (M §4.7, `storeAccess`).
 */
const apiKey = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});

export const isRevenueCatConfigured = Boolean(apiKey);

/** The SDK's own offerings object, unmapped: what the offerings query caches. */
export type StoreOfferings = PurchasesOfferings;
export type StoreCustomerInfo = CustomerInfo;

/** Set once a customer has been read on this device; never cleared (ledger ruling 31). Not a user's flag. */
const CUSTOMER_CACHED_KEY = "gp:device:customer-cached";

/** A customer was ever read on this device: an unreadable store then leaves access open (`storeAccess`). */
export function customerCachedEver(): boolean {
  return getItem(CUSTOMER_CACHED_KEY) === "1";
}

function cached(info: CustomerInfo): CustomerInfo {
  if (!customerCachedEver()) setItem(CUSTOMER_CACHED_KEY, "1");
  return info;
}

/** Configures once, and keeps the customer-info query fed from the SDK's listener. */
export function configureRevenueCat(): void {
  if (!apiKey) {
    // Not an error: development builds run this way. Said once, loudly, because a release build without the key
    // would ship with everything free (final review M1).
    if (__DEV__) console.warn("[revenuecat] No RevenueCat key in this build: every stage is open and no paywall sells.");
    return;
  }
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey });
  Purchases.addCustomerInfoUpdateListener((info) => queryClient.setQueryData(customerInfoQueryKey, cached(info)));
}

/** Aligns RevenueCat's app user id with Supabase's, so entitlements follow the account. Seeds the cache. */
export async function logInPurchaser(userId: string): Promise<CustomerInfo | null> {
  if (!apiKey) return null;
  const { customerInfo } = await Purchases.logIn(userId);
  queryClient.setQueryData(customerInfoQueryKey, cached(customerInfo));
  return customerInfo;
}

/**
 * Before a purchase or a restore: when the store's customer is not this user (the log-in at launch failed and
 * left it anonymous), log in again. True when it logged in (the cache then holds this user's customer). Rejects
 * when that fails, so nothing is bought on the wrong customer (final review M4).
 */
export async function ensurePurchaser(userId: string | null): Promise<boolean> {
  if (!apiKey || !userId) return false;
  if (!purchaserNeedsLogIn({ userId, appUserId: await Purchases.getAppUserID() })) return false;
  await logInPurchaser(userId);
  return true;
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
  return cached(await Purchases.getCustomerInfo());
}

/** Null with no key. */
export async function fetchOfferings(): Promise<StoreOfferings | null> {
  if (!apiKey) return null;
  return Purchases.getOfferings();
}
