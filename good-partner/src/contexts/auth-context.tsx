import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { identify, resetAnalytics } from "@/utils/analytics";
import { queryClient } from "@/utils/query-client";
import { logInPurchaser, logOutPurchaser } from "@/utils/revenuecat";
import { supabase } from "@/utils/supabase/client";

export type AuthContextValue = {
  session: Session | null;
  user: User | null;
  userId: string | null;
  isLoading: boolean;
  /** RevenueCat's user is this session's (or the log-in failed): the entitlements query may run. */
  purchaserReady: boolean;
};

/** Exported so a fixture can provide a signed-in sandbox user. */
export const AuthContext = createContext<AuthContextValue | null>(null);

/** The user's own data (`['db']`) and the store's (`['revenuecat']`); content (`['sanity']`) is never cleared. */
function dropUserQueries() {
  queryClient.removeQueries({ queryKey: ["db"] });
  queryClient.removeQueries({ queryKey: ["revenuecat"] });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [purchaserReady, setPurchaserReady] = useState(false);

  useEffect(() => {
    let currentUserId: string | null = null;
    // A slow log-in for a user who has since gone must not mark the next one ready.
    let generation = 0;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      const nextUserId = next?.user?.id ?? null;

      if (nextUserId && nextUserId !== currentUserId) {
        // A new user, including a guest replaced by an existing account: nothing of the last one's survives,
        // and the entitlements query waits until RevenueCat has this user.
        currentUserId = nextUserId;
        const mine = ++generation;
        setPurchaserReady(false);
        dropUserQueries();
        // A failed log-in (offline at launch) still enables the query, which reads the SDK's cached customer. A
        // purchase or restore logs in again first (`ensurePurchaser`), so nothing is bought on that customer.
        void logInPurchaser(nextUserId)
          .catch(() => null)
          .finally(() => {
            if (mine === generation) setPurchaserReady(true);
          });
        identify(nextUserId);
      } else if (!nextUserId && currentUserId !== null) {
        currentUserId = null;
        generation++;
        setPurchaserReady(false);
        dropUserQueries();
        void logOutPurchaser().catch(() => null);
        // A fresh anonymous id, so the next person on the device is not attributed to this account.
        resetAnalytics();
      } else if (!nextUserId) {
        // A signed-out cold start: RevenueCat is already anonymous.
        setPurchaserReady(false);
      }
      setIsLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;
  return (
    <AuthContext.Provider value={{ session, user, userId: user?.id ?? null, isLoading, purchaserReady }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
