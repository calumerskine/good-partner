import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import { useAuth } from '@/hooks/use-auth'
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

// Saves quiz results to Supabase. No-op if no dimensionScores — callers check
// hasQuizData before calling, but guarded here for safety.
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
  const hasRun = useRef(false)
  // Ref so the run-once mount effect always calls the current callback even if
  // the parent re-renders between effect registration and the async resolution.
  const onGoToStartRef = useRef(onGoToStart)
  onGoToStartRef.current = onGoToStart
  const [isSignIn, setIsSignIn] = useState(false)
  const [emailExpanded, setEmailExpanded] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryUserId, setRetryUserId] = useState<string | null>(null)

  // Already-signed-in path: runs once on mount.
  // If a session exists and onboarding isn't complete, save quiz results
  // (if present) and advance. If no quiz data yet, redirect to quiz start.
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
      } catch (e) {
        // Network failure on mount — surface a tappable retry rather than
        // leaving the user on a blank/loading screen with no way to proceed.
        setRetryUserId(userId)
        setError("We found your account but couldn't sync your progress. Tap to retry.")
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (answers._signInMode) setIsSignIn(true)
  }, [answers._signInMode])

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
    } catch (e) {
      setError("Couldn't save your progress. Tap to retry.")
    } finally {
      setLoading(false)
    }
  }, [retryUserId, answers, refreshProfile, onNext, onComplete, isLast, onGoToStart])

  const handleAuth = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (authFn: () => Promise<any>) => {
      setLoading(true)
      setError(null)
      setRetryUserId(null)
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let data: any
        try {
          data = await authFn()
        } catch (e) {
          // Email sign-up: fall back to sign-in if account already exists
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
          // Auth succeeded but profile write failed — allow retry without re-authing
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
          <ThemedText className="opacity-60 text-center">
            {s.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}

      <FadeIn delay={Motion.stagger.base * (s.subtitle ? 2 : 1)}>
        <View className="gap-3">
          {/* Apple Sign In */}
          <Pressable
            onPress={() => handleAuth(signInWithApple)}
            disabled={loading}
            className="flex-row items-center justify-center gap-2 rounded-xl bg-black dark:bg-white px-4 py-3.5"
          >
            <ThemedText className="text-white dark:text-black font-medium text-base">
              Sign in with Apple
            </ThemedText>
          </Pressable>

          {/* Google Sign In */}
          <Pressable
            onPress={() => handleAuth(signInWithGoogle)}
            disabled={loading}
            className="flex-row items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-600 px-4 py-3.5"
          >
            <ThemedText className="font-medium text-base">
              Sign in with Google
            </ThemedText>
          </Pressable>

          {/* Email divider */}
          <Pressable
            onPress={() => setEmailExpanded((v) => !v)}
            className="flex-row items-center gap-3 py-1"
          >
            <View className="flex-1 h-px bg-stone-300 dark:bg-stone-600 opacity-50" />
            <ThemedText className="opacity-60 text-xs">
              or continue with email
            </ThemedText>
            <View className="flex-1 h-px bg-stone-300 dark:bg-stone-600 opacity-50" />
          </Pressable>

          {/* Collapsible email form */}
          {emailExpanded ? (
            <View className="gap-3">
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                className="rounded-xl border border-stone-300 dark:border-stone-600 px-4 py-3.5 text-stone-900 dark:text-stone-100"
                placeholderTextColor="#9ca3af"
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                className="rounded-xl border border-stone-300 dark:border-stone-600 px-4 py-3.5 text-stone-900 dark:text-stone-100"
                placeholderTextColor="#9ca3af"
              />
              <Pressable
                onPress={() =>
                  handleAuth(() =>
                    isSignIn
                      ? signInWithEmail(email, password)
                      : signUpWithEmail(email, password)
                  )
                }
                disabled={loading || !email || !password}
                className="items-center rounded-xl bg-blue-500 px-4 py-3.5"
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <ThemedText className="font-medium text-base text-white">
                    {isSignIn ? 'Sign in' : 'Create account'}
                  </ThemedText>
                )}
              </Pressable>

              <Pressable
                onPress={() => setIsSignIn((v) => !v)}
                className="items-center py-1"
              >
                <ThemedText className="opacity-60 text-xs">
                  {isSignIn
                    ? "Don't have an account? Sign up"
                    : 'Already have an account? Sign in'}
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          {/* Loading indicator for social auth */}
          {loading && !emailExpanded ? (
            <View className="items-center py-2">
              <ActivityIndicator />
            </View>
          ) : null}

          {error ? (
            <Pressable
              onPress={retryUserId ? handleRetry : undefined}
              style={({ pressed }) => ({
                opacity: pressed && retryUserId ? 0.6 : 1,
              })}
            >
              <ThemedText className={`text-center text-red-500 text-xs${retryUserId ? ' underline' : ''}`}>
                {error}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
