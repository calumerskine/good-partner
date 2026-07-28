import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, TextInput, View } from 'react-native'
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

/** Which button is mid-request — one flag per action so only that one spins. */
type Pending = 'apple' | 'google' | 'email' | 'retry' | null

const EMAIL_RE = /^\S+@\S+\.\S+$/
const MIN_PASSWORD = 6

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

function Divider() {
  return (
    <View className="flex-row items-center gap-3 py-1">
      <View className="h-px flex-1 bg-border dark:bg-border-dark" />
      <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
        or
      </ThemedText>
      <View className="h-px flex-1 bg-border dark:bg-border-dark" />
    </View>
  )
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
  const [pending, setPending] = useState<Pending>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [retryUserId, setRetryUserId] = useState<string | null>(null)
  const passwordRef = useRef<TextInput>(null)

  /**
   * Everything that has to happen once we know who the user is: persist the
   * quiz, refresh the profile, then move on. Throws so each caller can decide
   * how to surface a failure.
   */
  const syncAndAdvance = useCallback(
    async (userId: string) => {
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
    },
    [answers, refreshProfile, isLast, onComplete, onNext]
  )

  const syncRef = useRef(syncAndAdvance)
  useEffect(() => {
    syncRef.current = syncAndAdvance
  }, [syncAndAdvance])

  // Already signed in (returning user, or a resumed session) — skip the form.
  useEffect(() => {
    if (hasRun.current) return
    hasRun.current = true

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return
      try {
        await syncRef.current(session.user.id)
      } catch {
        setRetryUserId(session.user.id)
        setError("We found your account but couldn't sync your progress.")
      }
    })
  }, [])

  const handleRetry = useCallback(async () => {
    if (!retryUserId) return
    setPending('retry')
    setError(null)
    try {
      await syncAndAdvance(retryUserId)
    } catch {
      setError("Couldn't save your progress. Try again.")
    } finally {
      setPending(null)
    }
  }, [retryUserId, syncAndAdvance])

  const handleAuth = useCallback(
    async (kind: Pending, authFn: () => Promise<AuthResult>) => {
      setPending(kind)
      setError(null)
      setNotice(null)
      setRetryUserId(null)
      try {
        let data: AuthResult
        try {
          data = await authFn()
        } catch (e) {
          if (e instanceof Error && e.message.includes('User already registered') && email && password) {
            data = await signInWithEmail(email.trim(), password)
          } else {
            throw e
          }
        }

        // Cancelled — the user backed out, which is not a failure.
        if (data === null) return

        const userId = data?.session?.user?.id
        if (!userId) {
          // Sign-up succeeded but Supabase is configured to require email
          // confirmation, so there is no session to continue with yet.
          setNotice('Check your email to confirm your account, then sign in.')
          setIsSignInOverride(true)
          return
        }

        try {
          await syncAndAdvance(userId)
        } catch {
          setRetryUserId(userId)
          setError("You're signed in, but we couldn't save your progress.")
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
      } finally {
        setPending(null)
      }
    },
    [email, password, syncAndAdvance]
  )

  const trimmedEmail = email.trim()
  const canSubmitEmail =
    EMAIL_RE.test(trimmedEmail) && password.length >= MIN_PASSWORD && !pending

  const submitEmail = useCallback(() => {
    if (!canSubmitEmail) return
    handleAuth('email', () =>
      isSignIn
        ? signInWithEmail(trimmedEmail, password)
        : signUpWithEmail(trimmedEmail, password)
    )
  }, [canSubmitEmail, handleAuth, isSignIn, trimmedEmail, password])

  if (step._type !== 'accountCreationStep') return null
  const s = step

  const inputClasses =
    'rounded-xl border border-border dark:border-border-dark px-4 py-3.5 text-content dark:text-content-dark'

  return (
    <ScreenShell
      onNext={onNext}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={s.controlsConfig}
      showCta={false}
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
          {Platform.OS === 'ios' ? (
            <AppleButton
              onPress={() => handleAuth('apple', signInWithApple)}
              loading={pending === 'apple'}
            />
          ) : null}

          <GoogleButton
            onPress={() => handleAuth('google', signInWithGoogle)}
            loading={pending === 'google'}
          />

          <Divider />

          {!emailExpanded ? (
            <Button
              variant="outline"
              intent="neutral"
              onPress={() => setEmailExpanded(true)}
            >
              {isSignIn ? 'Sign in with email' : 'Sign up with email'}
            </Button>
          ) : (
            <View className="gap-3">
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                submitBehavior="submit"
                className={inputClasses}
                placeholderTextColor={placeholderColor}
              />
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                placeholder={`Password (${MIN_PASSWORD}+ characters)`}
                secureTextEntry
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                textContentType={isSignIn ? 'password' : 'newPassword'}
                returnKeyType="go"
                onSubmitEditing={submitEmail}
                className={inputClasses}
                placeholderTextColor={placeholderColor}
              />
              <Button
                variant="filled"
                intent="primary"
                disabled={!canSubmitEmail}
                loading={pending === 'email'}
                onPress={submitEmail}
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

          {notice ? (
            <ThemedText
              type="small"
              role="alert"
              className="text-center text-content-muted dark:text-content-muted-dark"
            >
              {notice}
            </ThemedText>
          ) : null}

          {error ? (
            <View className="gap-1">
              <ThemedText
                type="small"
                role="alert"
                className="text-center text-button-destructive-outline"
              >
                {error}
              </ThemedText>
              {retryUserId ? (
                <Button
                  variant="text"
                  intent="destructive"
                  loading={pending === 'retry'}
                  onPress={handleRetry}
                >
                  Try again
                </Button>
              ) : null}
            </View>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
