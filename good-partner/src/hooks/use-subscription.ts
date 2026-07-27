import { useMutation, useQuery } from 'react-query'
import Purchases from 'react-native-purchases'
import type { PurchasesPackage } from 'react-native-purchases'
import { isPremium, syncSubscription } from '@/utils/supabase/api/subscription'

export const offeringsQueryKey = ['revenuecat-offerings'] as const

/** Packages in the current offering. Empty when RevenueCat has no key configured. */
export function useOfferings() {
  return useQuery(offeringsQueryKey, async () => {
    const offerings = await Purchases.getOfferings()
    return offerings.current?.availablePackages ?? []
  })
}

export function usePurchase() {
  return useMutation(async (pkg: PurchasesPackage) => {
    const { customerInfo } = await Purchases.purchasePackage(pkg)
    await syncSubscription(customerInfo)
    return isPremium(customerInfo)
  })
}

export function useRestorePurchases() {
  return useMutation(async () => {
    const customerInfo = await Purchases.restorePurchases()
    await syncSubscription(customerInfo)
    return isPremium(customerInfo)
  })
}
