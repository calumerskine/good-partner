import { Platform } from "react-native";
import Purchases, { LOG_LEVEL, type CustomerInfo, type PurchasesOfferings } from "react-native-purchases";
import { customerInfoQueryKey } from "@/hooks/query-keys";
import { paidMarkKey, paidMarkOf, purchaserNeedsLogIn } from "@/hooks/store-rules";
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

/** The app user the store is logged in as, after a log-in that went through: whose customer reads may mark. */
let loggedInAs: string | null = null;
/** The app user held, from the moment its log-in is asked for, gone through or not: whose mark is read (an offline
 *  launch fails the log-in, and that is when a payer must not be trapped). */
let heldUser: string | null = null;

/**
 * The user held once paid on this device: an unreadable store then leaves access open (`storeAccess`, ledger ruling
 * 31), so a payer is never trapped. Per user and set only by a customer who has paid (review 18 M5): a second user on
 * the same phone who never paid is not let through by it. Never cleared.
 */
export function customerCachedEver(): boolean {
  return heldUser !== null && getItem(paidMarkKey(heldUser)) === "1";
}

/** Set by the build before the per-user mark, on any customer read; only read now, to carry a payer over (review 19 M5). */
const OLD_DEVICE_FLAG = "gp:device:customer-cached";

/** `anonymous`: the store's customer is its own anonymous one, so the purchases read are not another user's. */
function cached(info: CustomerInfo, anonymous = false): CustomerInfo {
  const mark = paidMarkOf(loggedInAs, info, { oldFlag: getItem(OLD_DEVICE_FLAG) === "1", heldUser, anonymous });
  if (mark && getItem(mark) !== "1") setItem(mark, "1");
  return info;
}

/** Configures once, and keeps the customer-info query fed from the SDK's listener. */
export function configureRevenueCat(): void {
  if (!apiKey) {
    // Not an error: development builds run this way. Said once, loudly, because a release build without the key
    // would ship with everything free (final review M1).
    if (__DEV__) console.warn("[revenuecat] No RevenueCat key in this build: every stage is open and no paywall sells.");
    // A release build cannot be failed from here, so it says so at error level, where a crash reporter or the device
    // log will show it (review 18 M6). The release checklist holds the rest: the keys are checked before a build.
    else console.error("[revenuecat] RELEASE BUILD WITHOUT A REVENUECAT KEY: every stage is open and nothing is sold.");
    return;
  }
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey });
  Purchases.addCustomerInfoUpdateListener((info) => {
    queryClient.setQueryData(customerInfoQueryKey, cached(info));
    // The carry-over needs to know the customer is anonymous; the mark follows the read.
    if (loggedInAs === null) void Purchases.isAnonymous().then((a) => a && cached(info, true)).catch(() => undefined);
  });
}

/** Aligns RevenueCat's app user id with Supabase's, so entitlements follow the account. Seeds the cache. */
export async function logInPurchaser(userId: string): Promise<CustomerInfo | null> {
  if (!apiKey) return null;
  heldUser = userId;
  loggedInAs = null;
  const { customerInfo } = await Purchases.logIn(userId);
  loggedInAs = userId;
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
  loggedInAs = null;
  heldUser = null;
  if (!apiKey) return null;
  if (await Purchases.isAnonymous()) return null;
  await Purchases.logOut();
  return null;
}

export async function fetchCustomerInfo(): Promise<CustomerInfo | null> {
  if (!apiKey) return null;
  const info = await Purchases.getCustomerInfo();
  return cached(info, loggedInAs === null && (await Purchases.isAnonymous().catch(() => false)));
}

/** Null with no key. */
export async function fetchOfferings(): Promise<StoreOfferings | null> {
  if (!apiKey) return null;
  return Purchases.getOfferings();
}
