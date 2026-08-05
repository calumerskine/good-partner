import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Keyboard, Platform, TextInput, View } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { fieldClasses } from '@/components/onboarding/inputs/field'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { Link } from '@/components/ui/link'
import { AppleButton } from '@/components/ui/apple-button'
import { GoogleButton } from '@/components/ui/google-button'
import { Motion } from '@/constants/motion'
import { Colors } from '@/theme'
import { useAuth } from '@/hooks/use-auth'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { errorReason, track } from '@/utils/analytics'
import { supabase } from '@/utils/supabase/client'
import { saveOnboardingAnswers } from '@/utils/supabase/api/onboarding'
import {
  signUpWithEmail,
  signInWithEmail,
  signInWithApple,
  signInWithGoogle,
} from '@/utils/supabase/api/auth'
import { postAuthRoute } from './post-auth-route'
import type { StepScreenProps } from '../step-types'

/** Minimal shape shared by the supabase auth helpers used below. */
type AuthResult = { session?: { user?: { id?: string } } | null } | null | undefined

/** Which button is mid-request — one flag per action so only that one spins. */
type Pending = 'apple' | 'google' | 'email' | 'retry' | null

const EMAIL_RE = /^\S+@\S+\.\S+$/
const MIN_PASSWORD = 6

function errorMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : ''
  if (!msg || /network|fetch|abort|timed? ?out/i.test(msg)) {
    return 'Connection problem. Check your network and try again.'
  }
  return msg
}

function Divider() {
  return (
    <View className="flex-row items-center gap-3 py-1">
      <View className="h-px flex-1 bg-border dark:bg-border-dark" />
      <ThemedText type="labelMono" className="text-content-muted dark:text-content-muted-dark">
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
    scheme === 'dark' ? Colors.dark.contentMuted : Colors.light.contentMuted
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
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(
    null,
  )
  const passwordRef = useRef<TextInput>(null)

  // The inline message sits below the submit button, so the keyboard hides it
  // on exactly the paths that can fail — mirror it into an alert.
  const showError = useCallback((message: string) => {
    setError(message)
    Alert.alert('Something went wrong', message)
  }, [])

  const showNotice = useCallback((title: string, message: string) => {
    setNotice(message)
    Alert.alert(title, message)
  }, [])

  /**
   * Everything that has to happen once we know who the user is: persist the
   * quiz, refresh the profile, then move on. Throws so each caller can decide
   * how to surface a failure.
   */
  const syncAndAdvance = useCallback(
    async (userId: string) => {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('onboarding_completed_at')
        .eq('id', userId)
        .maybeSingle()
      if (profileError) throw profileError

      const alreadyComplete = Boolean(profile?.onboarding_completed_at)
      const hasQuizData = Boolean(answers.dimensionScores)

      if (!alreadyComplete && hasQuizData) {
        await saveOnboardingAnswers(userId, answers)
      }

      await refreshProfile(userId)

      switch (postAuthRoute({ alreadyOnboarded: alreadyComplete, hasQuizData, isLast })) {
        case 'complete':
          await onComplete()
          break
        case 'next':
          onNext()
          break
        case 'restart':
          onGoToStartRef.current?.()
          break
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

    supabase.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (!session) return
        try {
          await syncRef.current(session.user.id)
        } catch (e) {
          setRetryUserId(session.user.id)
          showError(`We found your account but couldn't sync your progress. ${errorMessage(e)}`)
        }
      })
      .catch(() => setError('Something went wrong. Please try again.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot on mount
  }, [])

  const handleRetry = useCallback(async () => {
    if (!retryUserId) return
    setPending('retry')
    setError(null)
    try {
      await syncAndAdvance(retryUserId)
    } catch (e) {
      showError(`Couldn't save your progress. ${errorMessage(e)}`)
    } finally {
      setPending(null)
    }
  }, [retryUserId, syncAndAdvance, showError])

  const handleAuth = useCallback(
    async (kind: Pending, authFn: () => Promise<AuthResult>) => {
      Keyboard.dismiss()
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

        // Cancelled — the user backed out, which is not a failure. Still worth
        // counting: a provider sheet everyone backs out of looks identical to
        // one nobody taps unless this is recorded.
        if (data === null) {
          track('auth_failed', { method: kind, reason: 'cancelled' })
          return
        }

        const userId = data?.session?.user?.id
        if (!userId) {
          // Sign-up succeeded but Supabase is configured to require email
          // confirmation, so there is no session to continue with yet.
          track('auth_failed', { method: kind, reason: 'confirmation_required' })
          showNotice('Check your email', 'Confirm your account from the email we sent, then sign in.')
          setIsSignInOverride(true)
          return
        }

        // The intent, not a server fact: Supabase creates an account on a first
        // OAuth sign-in either way, so `isSignIn` is the only honest signal for
        // which question the user thought they were answering.
        track(isSignIn ? 'signed_in' : 'signed_up', { method: kind })

        try {
          await syncAndAdvance(userId)
        } catch (e) {
          // Authenticated but stranded — the quiz is in SQLite and not in
          // Postgres. Distinct from a failed sign-in, and the more damaging of
          // the two.
          track('auth_failed', { method: kind, reason: 'sync_failed' })
          setRetryUserId(userId)
          showError(`You're signed in, but we couldn't save your progress. ${errorMessage(e)}`)
        }
      } catch (e) {
        track('auth_failed', { method: kind, reason: errorReason(e) })
        showError(errorMessage(e))
      } finally {
        setPending(null)
      }
    },
    [email, password, isSignIn, syncAndAdvance, showError, showNotice]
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
        <ThemedText type="displaySerif">{s.title}</ThemedText>
      </FadeIn>

      {s.subtitle ? (
        <FadeIn delay={Motion.stagger.base}>
          <ThemedText
            type="bodySans"
            className="text-content-muted dark:text-content-muted-dark"
          >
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
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                className={fieldClasses(
                  focusedField === 'email',
                  'font-gabarito',
                )}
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
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                className={fieldClasses(
                  focusedField === 'password',
                  'font-gabarito',
                )}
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
              type="captionSans"
              role="alert"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {notice}
            </ThemedText>
          ) : null}

          {error ? (
            <View className="gap-1">
              <ThemedText
                type="captionSans"
                role="alert"
                className="text-danger dark:text-danger-dark"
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
