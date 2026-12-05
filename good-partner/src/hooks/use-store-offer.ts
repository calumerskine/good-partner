import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { fetchOfferings, isRevenueCatConfigured } from "@/utils/revenuecat";
import { useOverrides } from "./overrides";
import { storeOfferingsQueryKey } from "./query-keys";
import { NO_OFFER, storeOfferOf, type StoreOffer } from "./store-rules";

export type { StoreOffer } from "./store-rules";

/**
 * The one offerings query (Rulings §4.2). Its cache holds what
 * `Purchases.getOfferings()` returned and nothing else; S6 reads the same
 * query for its packages and declares no key or fetcher of its own.
 */
export const storeOfferingsQuery = queryOptions({
  queryKey: storeOfferingsQueryKey,
  queryFn: fetchOfferings,
  enabled: isRevenueCatConfigured,
  staleTime: 5 * 60 * 1000,
  retry: 1,
});

const LOADING: StoreOffer = { ...NO_OFFER, status: "loading" };

/** `none` with no key or a failed fetch, `loading` while pending, else the offering's. A fixture's inside one. */
export function useStoreOffer(): StoreOffer {
  const o = useOverrides();
  const q = useQuery(storeOfferingsQuery);
  if (o) return o.storeOffer;
  if (!isRevenueCatConfigured || q.isError) return NO_OFFER;
  if (q.isPending) return LOADING;
  return storeOfferOf(q.data);
}

/** The same answer outside React, from the cache (the nav's facts). */
export function readStoreOffer(qc: QueryClient): StoreOffer {
  if (!isRevenueCatConfigured) return NO_OFFER;
  const state = qc.getQueryState(storeOfferingsQueryKey);
  const data = qc.getQueryData(storeOfferingsQueryKey) as Parameters<typeof storeOfferOf>[0] | undefined;
  if (data !== undefined) return storeOfferOf(data);
  return state?.status === "error" ? NO_OFFER : LOADING;
}
