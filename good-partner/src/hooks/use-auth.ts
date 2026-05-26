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
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        setSession(newSession)
        if (newSession?.user) {
          const { data } = await supabase
            .from('profiles')
            .select('id, onboarding_completed_at')
            .eq('id', newSession.user.id)
            .maybeSingle()
          setProfile(data ?? null)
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
