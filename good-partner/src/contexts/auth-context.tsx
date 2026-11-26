import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import Purchases from 'react-native-purchases'
import { identify, resetAnalytics } from '@/utils/analytics'
import { queryClient } from '@/utils/query-client'
import { supabase } from '@/utils/supabase/client'

type AuthProfile = {
  id: string
  onboarding_completed_at: string | null
}

export type AuthContextValue = {
  session: Session | null
  profile: AuthProfile | null
  isLoading: boolean
  refreshProfile: (userId: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let currentUserId: string | null = null

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        setSession(newSession)

        const nextUserId = newSession?.user?.id ?? null

        // Only fetch profile when the user actually changes.
        // Skipping TOKEN_REFRESHED and ambient SIGNED_IN re-fires prevents
        // redundant fetches when the user is already loaded.
        if (nextUserId && nextUserId !== currentUserId) {
          currentUserId = nextUserId
          // Keep RevenueCat's app user ID aligned with Supabase's, so entitlements
          // follow the account rather than the device. No-ops when unconfigured.
          Purchases.logIn(nextUserId).catch(() => {})
          // Same id into PostHog, so a funnel and a subscription can be joined
          // without either side holding an email. This is also the only place
          // that runs on a *restored* session, which is what stitches the
          // pre-signup anonymous events to the account on every later launch.
          identify(nextUserId)
          try {
            const p = await fetchProfile(nextUserId)
            setProfile(p)
          } catch {
            // profile stays null; caller can use refreshProfile to retry
          }
        } else if (!nextUserId) {
          currentUserId = null
          setProfile(null)
          // Nothing cached outlives the account: some keys carry no user id
          // (a kept day's line sits under the program's completions).
          queryClient.clear()
          // Only an identified user can be logged out — on a signed-out cold
          // start RevenueCat is already anonymous, and logOut() would log an
          // error on every launch.
          Purchases.isAnonymous()
            .then((anonymous) => (anonymous ? undefined : Purchases.logOut()))
            .catch(() => {})
          // Back to a fresh anonymous id — otherwise the next person to use the
          // device is attributed to the account that just signed out.
          resetAnalytics()
        }

        setIsLoading(false)
      }
    )
    return () => subscription.unsubscribe()
  }, [])

  const refreshProfile = useCallback(async (userId: string) => {
    const p = await fetchProfile(userId)
    setProfile(p)
  }, [])

  return (
    <AuthContext.Provider value={{ session, profile, isLoading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

async function fetchProfile(userId: string): Promise<AuthProfile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, onboarding_completed_at')
    .eq('id', userId)
    .maybeSingle()
  return data ?? null
}
