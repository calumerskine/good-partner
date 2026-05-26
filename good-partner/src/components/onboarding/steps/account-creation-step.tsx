import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native'
import { useSQLiteContext } from 'expo-sqlite'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import { nukeLocalDatabase } from '@/utils/sqlite/client'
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

export function AccountCreationStepScreen({
  step,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  const db = useSQLiteContext()
  const [isSignIn, setIsSignIn] = useState(false)
  const [emailExpanded, setEmailExpanded] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) onNext()
    })
  }, [onNext])

  useEffect(() => {
    if (answers._signInMode) setIsSignIn(true)
  }, [answers._signInMode])

  const runMigration = useCallback(
    async (userId: string) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('onboarding_completed_at')
        .eq('id', userId)
        .maybeSingle()

      if (profile?.onboarding_completed_at) {
        await nukeLocalDatabase(db)
        return
      }

      const dimensionScores = answers.dimensionScores as DimensionScores | undefined
      const blindspotDimension = (answers.blindspotDimension as string | null) ?? null
      const livingSituation = (answers.living_situation as string | null) ?? null
      const relationshipState = (answers.relationship_state as string | null) ?? null
      const matchedProgram = answers.matchedProgram as Program | null | undefined

      if (dimensionScores) {
        await saveOnboardingResults(userId, {
          dimensionScores,
          blindspotDimension,
          livingSituation,
          relationshipState,
        })
      }

      if (matchedProgram) {
        await enrollInProgram(userId, matchedProgram)
      }

      await nukeLocalDatabase(db)
    },
    [answers, db]
  )

  const handleAuth = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (authFn: () => Promise<any>) => {
      setLoading(true)
      setError(null)
      try {
        const data = await authFn()
        const userId = data?.session?.user?.id
        if (!userId) throw new Error('Sign-in succeeded but no user session returned.')
        await runMigration(userId)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    [runMigration]
  )

  if (step._type !== 'accountCreationStep') return null
  const s = step

  return (
    <ScreenShell
      onNext={onNext}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
      showControls={false}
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
            <ThemedText className="text-center text-red-500 text-xs">
              {error}
            </ThemedText>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
