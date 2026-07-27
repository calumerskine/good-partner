import { useCallback, useEffect, useRef, useState } from 'react'
import { TextInput, View } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { Link } from '@/components/ui/link'
import { AppleButton } from '@/components/ui/apple-button'
import { GoogleButton } from '@/components/ui/google-button'
import { Motion } from '@/constants/motion'
import { TokenHex } from '@/constants/theme'
import { useAuth } from '@/hooks/use-auth'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { supabase } from '@/utils/supabase/client'
import {
  saveOnboardingResults,
  enrollInProgram,
} from '@/utils/supabase/api/onboarding'
import {
  signUpWithEmail,
  signInWithEmail,
  signInWithApple,
  signInWithGoogle,
} from '@/utils/supabase/api/auth'
import type { DimensionScores } from '@/utils/supabase/types/database'
import type { Program } from '@/utils/sanity/types/program'
import type { StepScreenProps } from '../step-types'

/** Minimal shape shared by the supabase auth helpers used below. */
type AuthResult = { session?: { user?: { id?: string } } | null } | null | undefined

async function saveProfile(
  userId: string,
  answers: Record<string, unknown>
): Promise<void> {
  const dimensionScores = answers.dimensionScores as DimensionScores | undefined
  if (!dimensionScores) return

  const blindspotDimension = (answers.blindspotDimension as string | null) ?? null
  const livingSituation = (answers.living_situation as string | null) ?? null
  const relationshipState = (answers.relationship_state as string | null) ?? null
  const selectedProgram = answers.selectedProgram as Program | null | undefined

  await saveOnboardingResults(userId, {
    dimensionScores,
    blindspotDimension,
    livingSituation,
    relationshipState,
  })

  if (selectedProgram) {
    await enrollInProgram(userId, selectedProgram)
  }
}

export function AccountCreationStepScreen({
  step,
  answers,
  onNext,
  onBack,
  onComplete,
  onGoToStart,
  isFirst,
  isLast,
}: StepScreenProps) {
  const { refreshProfile } = useAuth()
  const scheme = useColorScheme()
  const placeholderColor =
    scheme === 'dark' ? TokenHex.dark.contentMuted : TokenHex.light.contentMuted
  const hasRun = useRef(false)
  const onGoToStartRef = useRef(onGoToStart)
  // Writing a ref during render is not allowed; sync it in an effect instead.
  useEffect(() => {
    onGoToStartRef.current = onGoToStart
  }, [onGoToStart])
  // Derived from the incoming answer until the user explicitly toggles it,
  // so no effect is needed to mirror `_signInMode` into state.
  const [isSignInOverride, setIsSignInOverride] = useState<boolean | null>(null)
  const isSignIn = isSignInOverride ?? Boolean(answers._signInMode)
  const [emailExpanded, setEmailExpanded] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryUserId, setRetryUserId] = useState<string | null>(null)

  useEffect(() => {
    if (hasRun.current) return
    hasRun.current = true

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return
      const userId = session.user.id

      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_completed_at')
          .eq('id', userId)
          .maybeSingle()

        const alreadyComplete = Boolean(profile?.onboarding_completed_at)
        const hasQuizData = Boolean(answers.dimensionScores)

        if (!alreadyComplete && hasQuizData) {
          await saveProfile(userId, answers)
        }

        await refreshProfile(userId)

        if (alreadyComplete || hasQuizData) {
          if (isLast) {
            onComplete()
          } else {
            onNext()
          }
        } else {
          onGoToStartRef.current?.()
        }
      } catch {
        setRetryUserId(userId)
        setError("We found your account but couldn't sync your progress. Tap to retry.")
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRetry = useCallback(async () => {
    if (!retryUserId) return
    setLoading(true)
    setError(null)
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('onboarding_completed_at')
        .eq('id', retryUserId)
        .maybeSingle()

      const alreadyComplete = Boolean(profile?.onboarding_completed_at)
      const hasQuizData = Boolean(answers.dimensionScores)

      if (!alreadyComplete && hasQuizData) {
        await saveProfile(retryUserId, answers)
      }

      await refreshProfile(retryUserId)

      if (alreadyComplete || hasQuizData) {
        if (isLast) {
          onComplete()
        } else {
          onNext()
        }
      } else {
        onGoToStart?.()
      }
    } catch {
      setError("Couldn't save your progress. Tap to retry.")
    } finally {
      setLoading(false)
    }
  }, [retryUserId, answers, refreshProfile, onNext, onComplete, isLast, onGoToStart])

  const handleAuth = useCallback(
    async (authFn: () => Promise<AuthResult>) => {
      setLoading(true)
      setError(null)
      setRetryUserId(null)
      try {
        let data: AuthResult
        try {
          data = await authFn()
        } catch (e) {
          if (e instanceof Error && e.message.includes('User already registered') && email && password) {
            data = await signInWithEmail(email, password)
          } else {
            throw e
          }
        }

        const userId = data?.session?.user?.id
        if (!userId) throw new Error('Sign-in succeeded but no user session returned.')

        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('onboarding_completed_at')
            .eq('id', userId)
            .maybeSingle()

          const alreadyComplete = Boolean(profile?.onboarding_completed_at)
          const hasQuizData = Boolean(answers.dimensionScores)

          if (!alreadyComplete && hasQuizData) {
            await saveProfile(userId, answers)
          }

          await refreshProfile(userId)

          if (alreadyComplete || hasQuizData) {
            if (isLast) {
              onComplete()
            } else {
              onNext()
            }
          } else {
            onGoToStart?.()
          }
        } catch (e) {
          const { data: { session } } = await supabase.auth.getSession()
          if (session) {
            setRetryUserId(session.user.id)
            setError("Account created, but we couldn't save your progress. Tap to retry.")
            return
          }
          throw e
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    [answers, email, password, refreshProfile, onNext, onComplete, isLast, onGoToStart]
  )

  if (step._type !== 'accountCreationStep') return null
  const s = step

  return (
    <ScreenShell
      onNext={onNext}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={s.controlsConfig}
    >
      <FadeIn>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>

      {s.subtitle ? (
        <FadeIn delay={Motion.stagger.base}>
          <ThemedText className="text-center text-content-muted dark:text-content-muted-dark">
            {s.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}

      <FadeIn delay={Motion.stagger.base * (s.subtitle ? 2 : 1)}>
        <View className="gap-3">
          <AppleButton
            onPress={() => handleAuth(signInWithApple)}
            loading={loading}
          />

          <GoogleButton
            onPress={() => handleAuth(signInWithGoogle)}
            loading={loading}
          />

          {!emailExpanded ? (
            <Button
              variant="outline"
              intent="neutral"
              onPress={() => setEmailExpanded(true)}
            >
              Email and password
            </Button>
          ) : (
            <View className="gap-3">
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                className="rounded-xl border border-border dark:border-border-dark px-4 py-3.5 text-content dark:text-content-dark"
                placeholderTextColor={placeholderColor}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                className="rounded-xl border border-border dark:border-border-dark px-4 py-3.5 text-content dark:text-content-dark"
                placeholderTextColor={placeholderColor}
              />
              <Button
                variant="filled"
                intent="primary"
                loading={loading}
                onPress={() =>
                  handleAuth(() =>
                    isSignIn
                      ? signInWithEmail(email, password)
                      : signUpWithEmail(email, password)
                  )
                }
              >
                {isSignIn ? 'Sign in' : 'Create account'}
              </Button>

              <Link onPress={() => setIsSignInOverride(!isSignIn)}>
                {isSignIn
                  ? "Don't have an account? Sign up"
                  : 'Already have an account? Sign in'}
              </Link>
            </View>
          )}

          {error ? (
            <Button
              variant="text"
              intent="destructive"
              onPress={retryUserId ? handleRetry : () => {}}
            >
              {error}
            </Button>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
