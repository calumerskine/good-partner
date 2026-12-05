import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { fetchOfferings, isRevenueCatConfigured } from "@/utils/revenuecat";
import { useOverrides } from "./overrides";
import { storeOfferingsQueryKey } from "./query-keys";
import { storeOfferFromQuery, type storeOfferOf, type StoreOffer } from "./store-rules";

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

/** `none` with no key or a failed fetch, `loading` while pending, else the offering's. A fixture's inside one. */
export function useStoreOffer(): StoreOffer {
  const o = useOverrides();
  const q = useQuery(storeOfferingsQuery);
  if (o) return o.storeOffer;
  return storeOfferFromQuery({ configured: isRevenueCatConfigured, data: q.data, failed: q.isError });
}

/** The same answer outside React, from the cache (the nav's facts). */
export function readStoreOffer(qc: QueryClient): StoreOffer {
  return storeOfferFromQuery({
    configured: isRevenueCatConfigured,
    data: qc.getQueryData(storeOfferingsQueryKey) as Parameters<typeof storeOfferOf>[0] | undefined,
    failed: qc.getQueryState(storeOfferingsQueryKey)?.status === "error",
  });
}
