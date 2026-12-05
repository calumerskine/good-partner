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
