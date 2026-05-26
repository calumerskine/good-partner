import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/utils/supabase/client'

type AuthProfile = {
  id: string
  onboarding_completed_at: string | null
}

type AuthState = {
  session: Session | null
  profile: AuthProfile | null
  isLoading: boolean
  refreshProfile: (userId: string) => Promise<void>
}

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let currentUserId: string | null = null

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        setSession(newSession)

        const nextUserId = newSession?.user?.id ?? null

        // Only fetch profile when the user changes or on an explicit sign-in.
        // Skipping TOKEN_REFRESHED prevents redundant profile fetches on every
        // token rotation when the user is already loaded.
        if (nextUserId && (nextUserId !== currentUserId || event === 'SIGNED_IN')) {
          currentUserId = nextUserId
          const p = await fetchProfile(nextUserId)
          setProfile(p)
        } else if (!nextUserId) {
          currentUserId = null
          setProfile(null)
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

  return { session, profile, isLoading, refreshProfile }
}

async function fetchProfile(userId: string): Promise<AuthProfile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, onboarding_completed_at')
    .eq('id', userId)
    .maybeSingle()
  return data ?? null
}
