import type { CustomerInfo } from 'react-native-purchases'
import { supabase } from '@/utils/supabase/client'

export const ENTITLEMENT_ID = process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID ?? 'premium'

export function isPremium(info: CustomerInfo): boolean {
  return info.entitlements.active[ENTITLEMENT_ID] !== undefined
}

/**
 * Mirror RevenueCat's entitlement state onto the profile row.
 *
 * ponytail: client-side write — it trusts whatever the device reports. Move to a
 * RevenueCat webhook → Supabase edge function before this gates anything paid for.
 */
export async function syncSubscription(info: CustomerInfo): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const entitlement = info.entitlements.active[ENTITLEMENT_ID]

  await supabase
    .from('profiles')
    .update({
      subscription_status: !entitlement
        ? 'free'
        : entitlement.periodType === 'TRIAL'
          ? 'trial'
          : 'paid',
      subscription_expires_at: entitlement?.expirationDate ?? null,
    })
    .eq('id', user.id)
}
