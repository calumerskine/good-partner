import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/auth-context";
import type { Entitlements } from "@/utils/loop/types";
import { getDevOverrides, useDevOverrides, type DevEntitlements } from "@/utils/local/dev-overrides";
import { fetchCustomerInfo, isRevenueCatConfigured } from "@/utils/revenuecat";
import { profileQueryKey, updateProfile, type ProfileRow } from "@/utils/supabase/api/profile";
import type { RunRow } from "@/utils/supabase/api/runs";
import { useOverrides } from "./overrides";
import { customerInfoQueryKey } from "./query-keys";
import { entitlementsOf } from "./store-rules";
import { useProfile, useRuns } from "./use-profile";

export type EntitlementsRead = Entitlements & { managementUrl: string | null; source: "store" | "open" | "override" };

type CustomerInfoLike = Parameters<typeof entitlementsOf>[0];

/** No RevenueCat key, or the store unreachable with nothing cached: access is open (M §4.7). */
const OPEN: EntitlementsRead = { loading: false, premium: true, programs: [], everPurchased: false, managementUrl: null, source: "open" };
const LOADING: EntitlementsRead = { loading: true, premium: false, programs: [], everPurchased: false, managementUrl: null, source: "store" };

/** The dev override's entitlements; null for `store`. `oneShot` holds the run in hand's program. */
function devEntitlements(v: DevEntitlements, inHand: number | null): EntitlementsRead | null {
  if (!__DEV__ || v === "store") return null;
  const base = { managementUrl: null, source: "override" as const };
  switch (v) {
    case "free":
      return { ...base, loading: false, premium: false, programs: [], everPurchased: false };
    case "oneShot":
      return { ...base, loading: false, premium: false, programs: inHand === null ? [] : [inHand], everPurchased: true };
    case "premium":
      return { ...base, loading: false, premium: true, programs: [], everPurchased: true };
    case "lapsed":
      return { ...base, loading: false, premium: false, programs: [], everPurchased: true };
    case "loading":
      return { ...base, loading: true, premium: false, programs: [], everPurchased: false };
  }
}

function inHandProgram(runs: RunRow[] | undefined): number | null {
  if (!runs) return null;
  const active = runs.filter((r) => r.status === "active");
  const completed = runs.filter((r) => r.status === "completed");
  return (active[active.length - 1] ?? completed[completed.length - 1])?.programId ?? null;
}

function fromStore(info: CustomerInfoLike | null | undefined, failed: boolean): EntitlementsRead {
  if (info) return { ...entitlementsOf(info), source: "store" };
  return failed ? OPEN : LOADING;
}

/** What the customer holds, by the precedence of 06 §4.8: a fixture's, a dev override, open with no key, the store. */
export function useEntitlements(): EntitlementsRead {
  const o = useOverrides();
  const dev = useDevOverrides();
  const { purchaserReady } = useAuth();
  const runs = useRuns();
  const q = useQuery({
    queryKey: customerInfoQueryKey,
    queryFn: fetchCustomerInfo,
    enabled: isRevenueCatConfigured && purchaserReady,
  });
  if (o) return { ...o.entitlements, managementUrl: null, source: "override" };
  const override = devEntitlements(dev.entitlements, inHandProgram(runs.data));
  if (override) return override;
  if (!isRevenueCatConfigured) return OPEN;
  return fromStore(q.data as CustomerInfoLike | null | undefined, q.isError);
}

/** The same answer outside React, from the cache (rows 2 to 6): the nav's facts and `readLoop`. */
export function readEntitlements(qc: QueryClient): EntitlementsRead {
  const runs = qc.getQueriesData<RunRow[]>({ queryKey: ["db", "runs"] })[0]?.[1];
  const override = devEntitlements(getDevOverrides().entitlements, inHandProgram(runs));
  if (override) return override;
  if (!isRevenueCatConfigured) return OPEN;
  const info = qc.getQueryData(customerInfoQueryKey) as CustomerInfoLike | null | undefined;
  return fromStore(info, qc.getQueryState(customerInfoQueryKey)?.status === "error");
}

/**
 * The profile's `subscription_status` follows the store: written once per change, failure ignored. Mounted once
 * by the shell. Only from the store's own answer, never an override or open access.
 */
export function useEntitlementsMirror(qc: QueryClient): void {
  const e = useEntitlements();
  const profile = useProfile();
  const { userId } = useAuth();
  const written = useRef<string | null>(null);
  const want = e.premium || e.programs.length > 0 ? "paid" : "free";
  const have = profile.data?.subscriptionStatus;
  const due = e.source === "store" && !e.loading && !!userId && !!profile.data && have !== want;
  useEffect(() => {
    if (!due || !userId) return;
    const mark = `${userId}:${want}`;
    if (written.current === mark) return;
    written.current = mark;
    updateProfile(userId, { subscriptionStatus: want })
      .then((row: ProfileRow) => qc.setQueryData(profileQueryKey(userId), row))
      .catch(() => null);
  }, [due, userId, want, qc]);
}
