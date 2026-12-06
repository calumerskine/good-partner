import { useMutation, useQuery, useQueryClient, type QueryClient, type UseMutationResult } from "@tanstack/react-query";
import { createContext, createElement, use, type ReactNode } from "react";
import Purchases, { type CustomerInfo, type PurchasesPackage } from "react-native-purchases";
import { packageIdOf, type BuyTarget } from "@/utils/paywall/model";
import { readOffering, snapshotOf, type StorePackage, type StoreSnapshot } from "@/utils/paywall/offer";
import { entitlementKeys, gainedAccess, gainedTarget, purchaseOutcome } from "@/utils/paywall/outcome";
import { useAuth } from "@/contexts/auth-context";
import { ensurePurchaser, isRevenueCatConfigured, type StoreOfferings } from "@/utils/revenuecat";
import { useOverrides } from "./overrides";
import { customerInfoQueryKey, storeOfferingsQueryKey } from "./query-keys";
import { entitlementsOf } from "./store-rules";
import { storeOfferingsQuery, useStoreOffer, type StoreOffer } from "./use-store-offer";

/**
 * S6's store (13 §4.1, Rulings §11): the one place that buys or restores. It reads F4's offerings query (the SDK's
 * own object, unmapped) and declares no key or fetcher. The offer's status, launch, `launchEnds`, headline and
 * offering id are F4's `useStoreOffer()`, unless a `StoreOverride` is above it (the gallery).
 */
export type Store = StoreOffer & {
  /** The current offering and `standard`, as plain data. */
  snapshot: StoreSnapshot | null;
  has: { annual: boolean; monthly: boolean; upgrade: boolean };
  packageFor(t: BuyTarget): StorePackage | null;
  refetch(): void;
  /** A refetch (Retry) is running. */
  refetching: boolean;
};

export type PurchaseOutcome = { kind: "bought" | "cancelled" | "pending" | "failed" };
export type RestoreOutcome = { kind: "restored" | "nothing" | "failed" };

type OverrideValue = { value: StoreSnapshot | null; status?: StoreOffer["status"] };
const OverrideCtx = createContext<OverrideValue | null>(null);

/** The gallery's door: a snapshot that `useStore` reads in place of the query. Dev only. */
export function StoreOverride(p: { value: StoreSnapshot | null; status?: StoreOffer["status"]; children: ReactNode }): ReactNode {
  return createElement(OverrideCtx.Provider, { value: { value: p.value, status: p.status } }, p.children);
}

const QUIET: Omit<StoreOffer, "status"> = { launch: false, launchEnds: null, headline: null, offeringId: null };

export function useStore(): Store {
  const override = use(OverrideCtx);
  const offer = useStoreOffer();
  const q = useQuery(storeOfferingsQuery);
  const snapshot = override ? override.value : snapshotOf(q.data);
  const read = readOffering(snapshot);

  let head: StoreOffer;
  if (override) {
    const status = override.status ?? read.status;
    head = status === "ready" ? { ...read, status } : { ...QUIET, status };
  } else if (offer.status === "ready" && read.status === "none") {
    // Ready by the offer with no packages to sell (a fixture's offer over the sandbox's empty query): sell nothing.
    head = { ...QUIET, status: "none" };
  } else {
    head = offer;
  }

  return {
    status: head.status,
    launch: head.launch,
    launchEnds: head.launchEnds,
    headline: head.headline,
    offeringId: head.offeringId,
    snapshot,
    has: read.has,
    packageFor: (t) => snapshot?.current?.packages.find((p) => p.id === packageIdOf(t)) ?? null,
    refetch: () => {
      if (!override) void q.refetch();
    },
    refetching: !override && q.isFetching,
  };
}

/**
 * One purchase or restore at a time, across both hooks. The screen never presses while one runs; a call that
 * arrives anyway resolves at once (a purchase as `cancelled`, a restore as `failed`) and touches nothing.
 */
let inFlight = false;

/** The SDK's own package for a target, in the current offering: a purchase is never made with a rebuilt one. */
function sdkPackage(data: StoreOfferings | null | undefined, t: BuyTarget): PurchasesPackage | null {
  const id = packageIdOf(t);
  return data?.current?.availablePackages.find((p) => p.identifier === id) ?? null;
}

/** The access the store's own customer info holds (not an override or open access). */
function storeKeys(info: CustomerInfo | null | undefined): string[] {
  return info ? entitlementKeys(entitlementsOf(info)) : [];
}

/** Customer info is refetched before the screen hears the outcome, so `useEntitlements` already shows it. */
async function refreshCustomerInfo(qc: QueryClient): Promise<void> {
  await qc.invalidateQueries({ queryKey: customerInfoQueryKey }).catch(() => undefined);
}

/** Restores; true when that added access. Never throws. */
async function restoreAdded(qc: QueryClient, before: string[]): Promise<boolean | null> {
  try {
    const info = await Purchases.restorePurchases();
    qc.setQueryData(customerInfoQueryKey, info);
    return gainedAccess(before, storeKeys(info));
  } catch {
    return null;
  }
}

/**
 * The store's customer is this user's, logging in again when it is not (M4). `failed` when that fails; `held` when
 * the log-in brought the access that was pressed for (a subscriber whose launch log-in failed), so nothing is bought
 * twice; else `ok`, and the purchase goes on: another program once bought is not what was pressed (review 18 M4).
 */
async function purchaserFor(qc: QueryClient, userId: string | null, target: BuyTarget | null): Promise<"ok" | "held" | "failed"> {
  const before = storeKeys(qc.getQueryData<CustomerInfo | null>(customerInfoQueryKey));
  try {
    if (!(await ensurePurchaser(userId))) return "ok";
  } catch {
    return "failed";
  }
  const after = storeKeys(qc.getQueryData<CustomerInfo | null>(customerInfoQueryKey));
  // A restore (no target) counts any access it brings.
  return (target ? gainedTarget(before, after, target) : gainedAccess(before, after)) ? "held" : "ok";
}

async function buy(qc: QueryClient, pkg: PurchasesPackage): Promise<PurchaseOutcome> {
  const before = storeKeys(qc.getQueryData<CustomerInfo | null>(customerInfoQueryKey));
  let kind: PurchaseOutcome["kind"];
  try {
    const result = await Purchases.purchasePackage(pkg);
    qc.setQueryData(customerInfoQueryKey, result.customerInfo);
    kind = "bought";
  } catch (e) {
    const o = purchaseOutcome(e);
    if (o === "cancelled") return { kind: "cancelled" };
    // Already bought: restore it, and it counts as bought only when that added access.
    kind = o === "owned" ? ((await restoreAdded(qc, before)) ? "bought" : "failed") : o;
  }
  await refreshCustomerInfo(qc);
  return { kind };
}

/** Buys a target's package. Never rejects: every error maps to an outcome. A target with no SDK package (no key),
 *  or any call under a fixture or a `StoreOverride`, is `failed` without calling the SDK. */
export function usePurchase(): UseMutationResult<PurchaseOutcome, never, BuyTarget> {
  const qc = useQueryClient();
  const { userId } = useAuth();
  // A fixture or a `StoreOverride` above: the screen shows stand-in prices, so nothing real is ever bought.
  const sandbox = useOverrides() !== null || use(OverrideCtx) !== null;
  return useMutation<PurchaseOutcome, never, BuyTarget>({
    mutationFn: async (target) => {
      if (inFlight) return { kind: "cancelled" };
      const pkg = sandbox ? null : sdkPackage(qc.getQueryData<StoreOfferings | null>(storeOfferingsQueryKey), target);
      if (!pkg) return { kind: "failed" };
      inFlight = true;
      try {
        // A log-in that failed at launch left the store's customer anonymous: log in first, or fail (M4).
        const purchaser = await purchaserFor(qc, userId, target);
        if (purchaser === "failed") return { kind: "failed" };
        if (purchaser === "held") {
          await refreshCustomerInfo(qc);
          return { kind: "bought" };
        }
        return await buy(qc, pkg);
      } finally {
        inFlight = false;
      }
    },
  });
}

/** Restores. `restored` when it added access, `nothing` when it added none, `failed` on an error or with no key. */
export function useRestore(): UseMutationResult<RestoreOutcome, never, void> {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const sandbox = useOverrides() !== null || use(OverrideCtx) !== null;
  return useMutation<RestoreOutcome, never, void>({
    mutationFn: async () => {
      if (inFlight || sandbox || !isRevenueCatConfigured) return { kind: "failed" };
      inFlight = true;
      try {
        const purchaser = await purchaserFor(qc, userId, null);
        if (purchaser === "failed") return { kind: "failed" };
        if (purchaser === "held") {
          await refreshCustomerInfo(qc);
          return { kind: "restored" };
        }
        const before = storeKeys(qc.getQueryData<CustomerInfo | null>(customerInfoQueryKey));
        const added = await restoreAdded(qc, before);
        await refreshCustomerInfo(qc);
        return { kind: added === null ? "failed" : added ? "restored" : "nothing" };
      } finally {
        inFlight = false;
      }
    },
  });
}
