import type { CustomerInfo } from 'react-native-purchases'
import { resolveAccess, trialEndsAt } from '@/utils/paywall/access'
import { supabase } from '@/utils/supabase/client'

export const ENTITLEMENT_ID = process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID ?? 'premium'

export function isPremium(info: CustomerInfo): boolean {
  return info.entitlements.active[ENTITLEMENT_ID] !== undefined
}

/**
 * Mirror the user's access onto the profile row.
 *
 * Two things can make a row `trial`: a RevenueCat introductory period, and the
 * app's own free first week, which nobody buys and RevenueCat knows nothing
 * about. Both are written the same way so a row never reads `free` for someone
 * who currently has the whole app — `subscription_expires_at` says which one it
 * is only in the sense of when it ends.
 *
 * ponytail: client-side write — it trusts whatever the device reports, now
 * including its clock. Move to a RevenueCat webhook → Supabase edge function
 * before this gates anything paid for.
 */
export async function syncSubscription(info: CustomerInfo): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const entitlement = info.entitlements.active[ENTITLEMENT_ID]
  const access = resolveAccess({
    createdAt: user.created_at,
    isEntitled: !!entitlement,
  })

  const status = entitlement
    ? entitlement.periodType === 'TRIAL'
      ? 'trial'
      : 'paid'
    : access.state === 'trial'
      ? 'trial'
      : 'free'

  await supabase
    .from('profiles')
    .update({
      subscription_status: status,
      subscription_expires_at:
        entitlement?.expirationDate ??
        (status === 'trial' ? trialEndsAt(user.created_at) : null),
    })
    .eq('id', user.id)
}
