import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Purchases from 'react-native-purchases'
import type { PurchasesPackage } from 'react-native-purchases'
import { isRevenueCatConfigured } from '@/utils/revenuecat'
import { isPremium, syncSubscription } from '@/utils/supabase/api/subscription'

export const offeringQueryKey = ['revenuecat-offering'] as const
export const customerInfoQueryKey = ['revenuecat-customer-info'] as const

/**
 * The offering to present. `offeringId` picks a specific one (Sanity's
 * `paywallStep.offeringId`); otherwise RevenueCat's current offering.
 * Disabled — so `null`, and never loading — when there is no API key.
 */
export function useOffering(offeringId?: string) {
  return useQuery({
    queryKey: [...offeringQueryKey, offeringId ?? 'current'],
    queryFn: async () => {
      const offerings = await Purchases.getOfferings()
      return (offeringId ? offerings.all[offeringId] : offerings.current) ?? null
    },
    enabled: isRevenueCatConfigured,
  })
}

/** Cached customer info. Kept fresh by the update listener in `configureRevenueCat`. */
export function useCustomerInfo() {
  return useQuery({
    queryKey: customerInfoQueryKey,
    queryFn: () => Purchases.getCustomerInfo(),
    enabled: isRevenueCatConfigured,
  })
}

/** Whether the entitlement is active right now. */
export function useIsPremium(): boolean {
  const { data } = useCustomerInfo()
  return data ? isPremium(data) : false
}

export function usePurchase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (pkg: PurchasesPackage) => {
      const { customerInfo } = await Purchases.purchasePackage(pkg)
      await syncSubscription(customerInfo)
      return isPremium(customerInfo)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerInfoQueryKey })
    },
  })
}

export function useRestorePurchases() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const customerInfo = await Purchases.restorePurchases()
      await syncSubscription(customerInfo)
      return isPremium(customerInfo)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerInfoQueryKey })
    },
  })
}
