import { useEffect, useState } from 'react'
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
}

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Bootstrap: prime state immediately from persisted session
    supabase.auth.getSession()
      .then(({ data: { session: s } }) => {
        setSession(s)
        if (s?.user) {
          return fetchProfile(s.user.id).then((p) => {
            setProfile(p)
            setIsLoading(false)
          })
        } else {
          setIsLoading(false)
        }
      })
      .catch(() => setIsLoading(false))

    // Subscribe for subsequent auth changes (sign in, sign out, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        setSession(newSession)
        if (newSession?.user) {
          const p = await fetchProfile(newSession.user.id)
          setProfile(p)
        } else {
          setProfile(null)
        }
        setIsLoading(false)
      }
    )
    return () => subscription.unsubscribe()
  }, [])

  return { session, profile, isLoading }
}

async function fetchProfile(userId: string): Promise<AuthProfile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, onboarding_completed_at')
    .eq('id', userId)
    .maybeSingle()
  return data ?? null
}
