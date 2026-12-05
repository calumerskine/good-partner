/** The store's two queries (F4 owns both; S6 reads them and declares no key of its own). */
export const customerInfoQueryKey: readonly unknown[] = ["revenuecat", "customer-info"] as const;
export const storeOfferingsQueryKey: readonly unknown[] = ["revenuecat", "offerings"] as const;
