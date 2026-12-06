// The store's answers as the app reads them (06 §5.4; 13 §4.1's rules, Rulings §4.2). Pure. Checked by
// store-rules.check.mjs.
import type { DayKey } from "@/types/domain";
import type { Entitlements } from "@/utils/loop/types";

export type StoreOffer = {
  status: "loading" | "ready" | "none";
  launch: boolean;
  launchEnds: DayKey | null;
  headline: string | null;
  offeringId: string | null;
};

export const NO_OFFER: StoreOffer = { status: "none", launch: false, launchEnds: null, headline: null, offeringId: null };

/** The annual package every sellable offering must carry. */
export const ANNUAL_PACKAGE = "$rc_annual";

/**
 * What the customer holds. `premium`: the subscription entitlement is active. `programs`: each `program_<n>`
 * entitlement active, n from 1 to 8, ascending. `everPurchased`: anything was ever bought (a lapsed subscriber).
 */
export function entitlementsOf(
  info: {
    entitlements: { active: Record<string, unknown> };
    allPurchasedProductIdentifiers: string[];
    managementURL: string | null;
  },
  premiumId: string = process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID ?? "premium",
): Entitlements & { managementUrl: string | null } {
  const active = info.entitlements?.active ?? {};
  const programs: number[] = [];
  for (let n = 1; n <= 8; n++) if (`program_${n}` in active) programs.push(n);
  return {
    loading: false,
    premium: premiumId in active,
    programs,
    everPurchased: (info.allPurchasedProductIdentifiers ?? []).length > 0,
    managementUrl: info.managementURL ?? null,
  };
}

/** A real calendar date "YYYY-MM-DD". */
function dayKeyOk(v: unknown): v is DayKey {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** The offer from the SDK's offerings. Never `loading`: the hook says that while the query is pending. */
export function storeOfferOf(
  o: {
    current: {
      identifier: string;
      metadata?: Record<string, unknown> | null;
      availablePackages?: { identifier: string }[];
    } | null;
  } | null,
): StoreOffer {
  const current = o?.current ?? null;
  if (!current || !(current.availablePackages ?? []).some((p) => p.identifier === ANNUAL_PACKAGE)) return NO_OFFER;
  const meta = current.metadata ?? {};
  const pricing = meta.pricing;
  const launch = pricing === undefined || pricing === null ? current.identifier === "launch" : pricing === "launch";
  const headline = typeof meta.headline === "string" && meta.headline.trim() !== "" ? meta.headline.trim() : null;
  return {
    status: "ready",
    launch,
    launchEnds: dayKeyOk(meta.launchEnds) ? meta.launchEnds : null,
    headline,
    offeringId: current.identifier,
  };
}

/**
 * The offer from the offerings query as it stands (Rulings §4.2): `none` with no key; otherwise an offering in
 * the cache is read whatever the last fetch did (a failed background refetch keeps the good data, react-query v5
 * sets the error beside it); with no data, `none` after a failure and `loading` before one.
 */
export function storeOfferFromQuery(q: {
  configured: boolean;
  data: Parameters<typeof storeOfferOf>[0] | undefined;
  failed: boolean;
}): StoreOffer {
  if (!q.configured) return NO_OFFER;
  if (q.data !== undefined) return storeOfferOf(q.data);
  return q.failed ? NO_OFFER : { ...NO_OFFER, status: "loading" };
}

/**
 * Where access comes from (M §4.7 as narrowed by ledger ruling 31). `open`: everything open, with no RevenueCat key
 * (development builds run this way), or with the store unreadable on a device that has ever cached a customer, so a
 * paying user is never trapped by a network error. `store`: the store's own answer. `loading`: before the first
 * answer. `unread`: the store cannot be read and no customer was ever cached here, so nothing proves a purchase;
 * stage 1 stays open, a locked stage shows the store-trouble panel with Retry.
 */
export function storeAccess(s: {
  /** A RevenueCat key is in the build. */
  keyed: boolean;
  /** The store's customer info is in hand. */
  info: boolean;
  /** The last read of it failed. */
  failed: boolean;
  /** A customer was ever read on this device. */
  cachedEver: boolean;
}): "open" | "store" | "loading" | "unread" {
  if (!s.keyed) return "open";
  if (s.info) return "store";
  if (!s.failed) return "loading";
  return s.cachedEver ? "open" : "unread";
}

/**
 * The store's customer is not this session's user (a log-in that failed at launch left it anonymous, or another
 * user's), so a purchase or restore must log in first or it attaches to the wrong customer (final review M4).
 */
export function purchaserNeedsLogIn(p: { userId: string | null; appUserId: string }): boolean {
  return p.userId !== null && p.appUserId !== p.userId;
}

/** The device's mark that this user once paid here (ledger ruling 31, review 18 M5). Per user: another user on the
 *  same phone who never paid is not let through an unreadable store by it. */
export function paidMarkKey(userId: string): string {
  return `gp:customer-paid:${userId}`;
}

/** The mark a customer read sets: for the user the store is logged in as (the app's, not the store's own anonymous
 *  id, which an alias can keep as `originalAppUserId`), and only when that customer has ever bought something. */
export function paidMarkOf(
  userId: string | null,
  info: { allPurchasedProductIdentifiers: string[] },
  carry?: { oldFlag: boolean; heldUser: string | null; anonymous: boolean },
): string | null {
  if (info.allPurchasedProductIdentifiers.length === 0) return null;
  if (userId) return paidMarkKey(userId);
  // Review 19 M5: the earlier build marked the whole device on any read. A payer who updates and opens the app with the
  // store unreachable has no per-user mark, and the launch log-in has failed, so there is no store user. The first read
  // that has a purchase then marks the user held, but only with the old flag set and the store's customer anonymous (a customer still logged in as an earlier payer is
  // not this user's), never from the flag alone.
  return carry?.oldFlag && carry.anonymous && carry.heldUser ? paidMarkKey(carry.heldUser) : null;
}
