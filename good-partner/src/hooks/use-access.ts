import { useAuth } from "@/hooks/use-auth";
import { useCustomerInfo } from "@/hooks/use-subscription";
import { resolveAccess, type Access } from "@/utils/paywall/access";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import { isPremium } from "@/utils/supabase/api/subscription";

/**
 * The trial/entitlement gate, wired to the two live facts.
 *
 * The clock is `auth.users.created_at`, which the session already carries —
 * `profiles.created_at` is the same instant (the signup trigger writes it in
 * the same transaction) but costs a query to read.
 */
export function useAccess(): Access {
  const { session } = useAuth();
  const { data: customerInfo, isLoading } = useCustomerInfo();

  const access = resolveAccess({
    createdAt: session?.user?.created_at,
    isEntitled: customerInfo ? isPremium(customerInfo) : false,
  });

  // Two states where "not entitled" is not yet a fact, and locking on it would
  // be wrong: no RevenueCat key at all (nothing to sell, so nothing to gate),
  // and entitlements still in flight on a cold start (a paying subscriber must
  // never be shown the paywall while their receipt loads).
  const undecided = !isRevenueCatConfigured || (isLoading && !customerInfo);
  if (access.state === "locked" && undecided) return { state: "trial", daysLeft: 0 };

  return access;
}
