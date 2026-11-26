import { useCallback, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Keyboard, Platform, TextInput, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { Rise, fadeAway, nudgeIn, settleLayout } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ProgramDeck } from '@/components/table/program-deck'
import { useStepHud } from '@/components/onboarding/step-hud'
import { useStepSettled } from '@/components/onboarding/step-motion'
import { FieldError, FieldFocusRing, fieldClasses, fieldInputStyleSingle } from '@/components/onboarding/inputs/field'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/components/ui/link'
import { AppleButton } from '@/components/ui/apple-button'
import { GoogleButton } from '@/components/ui/google-button'
import { Copy } from '@/constants/copy'
import { useChrome } from '@/hooks/use-app-config'
import { fill } from '@/utils/fill'
import { Colors } from '@/theme'
import { useAuth } from '@/hooks/use-auth'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { errorReason, track } from '@/utils/analytics'
import { haptics } from '@/utils/haptics'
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

function errorMessage(e: unknown, connectionError: string): string {
  const msg = e instanceof Error ? e.message : ''
  if (!msg || /network|fetch|abort|timed? ?out/i.test(msg)) {
    return connectionError
  }
  return msg
}

/** Every string on this screen, CMS first, field by field. */
function accountCopy(step: StepScreenProps['step']) {
  const s = step._type === 'accountCreationStep' ? step : undefined
  const c = Copy.account
  return {
    dividerLabel: s?.dividerLabel ?? c.dividerLabel,
    emailSignUpCta: s?.emailSignUpCta ?? c.emailSignUpCta,
    emailSignInCta: s?.emailSignInCta ?? c.emailSignInCta,
    emailPlaceholder: s?.emailPlaceholder ?? c.emailPlaceholder,
    passwordPlaceholder: fill(s?.passwordPlaceholder ?? c.passwordPlaceholder, { min: MIN_PASSWORD }),
    emailError: s?.emailError ?? c.emailError,
    passwordError: fill(s?.passwordError ?? c.passwordError, { min: MIN_PASSWORD }),
    createAccountCta: s?.createAccountCta ?? c.createAccountCta,
    signInCta: s?.signInCta ?? c.signInCta,
    toSignInLink: s?.toSignInLink ?? c.toSignInLink,
    toSignUpLink: s?.toSignUpLink ?? c.toSignUpLink,
    googleCta: s?.googleCta ?? c.googleCta,
    connectionError: s?.connectionError ?? c.connectionError,
    syncFailedMessage: s?.syncFailedMessage ?? c.syncFailedMessage,
    retryFailedMessage: s?.retryFailedMessage ?? c.retryFailedMessage,
    saveFailedMessage: s?.saveFailedMessage ?? c.saveFailedMessage,
    confirmEmailHeading: s?.confirmEmailState?.heading ?? c.confirmEmailState.heading,
    confirmEmailBody: s?.confirmEmailState?.body ?? c.confirmEmailState.body,
  }
}

/** The "or" between the providers and email: a word, no rules (no hairlines between blocks). */
function Divider({ label }: { label: string }) {
  return (
    <ThemedText
      type="caption"
      className="pb-[8px] pt-[2px] text-center text-content-muted dark:text-content-muted-dark"
    >
      {label}
    </ThemedText>
  )
}

export function AccountCreationStepScreen({
  step,
  answers,
  onNext,
  onComplete,
  onGoToStart,
  isFirst,
  isLast,
}: StepScreenProps) {
  const chrome = useChrome()
  const a = accountCopy(step)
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
  const [fieldError, setFieldError] = useState<{ email?: string; password?: string }>({})
  // The form holds until the session check settles: a signed-in user passes
  // straight through and never sees it (onboarding flow §4.8, states).
  const [checked, setChecked] = useState(false)
  const passwordRef = useRef<TextInput>(null)

  // `inline-notice`: in place, directly above the controls that failed, and
  // said aloud. No alert — the notice sits clear of the keyboard.
  const showError = useCallback((message: string) => {
    setError(message)
    haptics.warn()
    AccessibilityInfo.announceForAccessibility(message)
  }, [])

  // Informational: nothing failed, so no `warn`.
  const showNotice = useCallback((message: string) => {
    setNotice(message)
    AccessibilityInfo.announceForAccessibility(message)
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
  // The wizard steps over this screen for a session it knows of (`nextLanding`);
  // this is for one it does not yet. The check starts on mount, so a signed-out
  // user's form is there as the screen arrives, but the pass-through waits for
  // the screen to be at rest: moving on mid-move would start a second move
  // over the first, and the half-arrived form would flash past.
  const settled = useStepSettled()
  const [signedInUser, setSignedInUser] = useState<string | null>(null)
  useEffect(() => {
    if (hasRun.current) return
    hasRun.current = true

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (session) setSignedInUser(session.user.id)
        else setChecked(true)
      })
      .catch(() => {
        setError(
          // The heading may already end in punctuation; never print "..".
          `${chrome.genericError.heading.replace(/[.!?…]+$/, '')}. ${chrome.genericError.body}`,
        )
        setChecked(true)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot on mount
  }, [])

  const passedThrough = useRef(false)
  useEffect(() => {
    if (!signedInUser || !settled || passedThrough.current) return
    passedThrough.current = true
    syncRef.current(signedInUser)
      .catch((e: unknown) => {
        setRetryUserId(signedInUser)
        showError(fill(a.syncFailedMessage, { error: errorMessage(e, a.connectionError) }))
      })
      // After a pass-through the wizard has already moved on in the same
      // update, so this never paints the form under a signed-in user.
      .finally(() => setChecked(true))
  }, [signedInUser, settled, showError, a.syncFailedMessage, a.connectionError])

  const handleRetry = useCallback(async () => {
    if (!retryUserId) return
    setPending('retry')
    setError(null)
    try {
      await syncAndAdvance(retryUserId)
    } catch (e) {
      showError(fill(a.retryFailedMessage, { error: errorMessage(e, a.connectionError) }))
    } finally {
      setPending(null)
    }
  }, [retryUserId, syncAndAdvance, showError, a.retryFailedMessage, a.connectionError])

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
          showNotice(`${a.confirmEmailHeading}. ${a.confirmEmailBody}`)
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
          showError(fill(a.saveFailedMessage, { error: errorMessage(e, a.connectionError) }))
        }
      } catch (e) {
        track('auth_failed', { method: kind, reason: errorReason(e) })
        showError(errorMessage(e, a.connectionError))
      } finally {
        setPending(null)
      }
    },
    [email, password, isSignIn, syncAndAdvance, showError, showNotice, a]
  )

  const trimmedEmail = email.trim()
  const emailValid = EMAIL_RE.test(trimmedEmail)
  const passwordValid = password.length >= MIN_PASSWORD
  const canSubmitEmail = emailValid && passwordValid

  // A dimmed submit still presses (PAT-3): it names the first field that is
  // wrong, and warns.
  const submitEmail = () => {
    if (pending) return
    if (!canSubmitEmail) {
      const next = !emailValid ? { email: a.emailError } : { password: a.passwordError }
      setFieldError(next)
      haptics.warn()
      AccessibilityInfo.announceForAccessibility(next.email ?? next.password ?? '')
      if (!emailValid) return
      passwordRef.current?.focus()
      return
    }
    setFieldError({})
    handleAuth('email', () =>
      isSignIn
        ? signInWithEmail(trimmedEmail, password)
        : signUpWithEmail(trimmedEmail, password)
    )
  }

  // Every hook runs before the early return below. No footer: each way in is
  // its own button on the screen. Back goes inert while a request is out.
  useStepHud({
    showBack: !isFirst && !pending,
    showTray: false,
    night: false,
    footer: null,
  })

  if (step._type !== 'accountCreationStep') return null
  const s = step
  const inkColor = scheme === 'dark' ? Colors.dark.content : Colors.light.content

  // `inline-notice`: rises in above the action that will retry it.
  const errorNotice = error ? (
    <Animated.View entering={nudgeIn} exiting={fadeAway} layout={settleLayout} className="gap-[4px]">
      <View
        accessibilityRole="alert"
        className="flex-row items-center gap-[8px] rounded-[14px] border-[2px] border-danger bg-card px-[10px] py-[8px] dark:border-danger-dark dark:bg-card-dark"
      >
        <Icon name="warn" size={18} color={scheme === 'dark' ? Colors.dark.danger : Colors.light.danger} />
        <ThemedText className="shrink text-[14px] leading-[20px] font-gabarito-medium text-danger dark:text-danger-dark">
          {error}
        </ThemedText>
      </View>
      {retryUserId ? (
        <Button
          variant="text"
          intent="destructive"
          loading={pending === 'retry'}
          onPress={handleRetry}
        >
          {chrome.retry}
        </Button>
      ) : null}
    </Animated.View>
  ) : null

  const noticeLine = notice ? (
    <ThemedText
      type="caption"
      role="alert"
      className="text-content-muted dark:text-content-muted-dark"
    >
      {notice}
    </ThemedText>
  ) : null

  // Held until the session check settles (see `checked`).
  const deck = <ProgramDeck answers={answers} />
  if (!checked) return <ScreenShell deck={deck}>{null}</ScreenShell>

  return (
    <ScreenShell deck={deck}>
      <Rise index={0}>
        <View className="gap-[8px]">
          <ThemedText type="display" accessibilityRole="header">
            {s.title}
          </ThemedText>
          {s.subtitle ? (
            <ThemedText
              type="body"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {s.subtitle}
            </ThemedText>
          ) : null}
        </View>
      </Rise>

      <Rise index={1}>
        {!emailExpanded ? (
          <View className="gap-[8px]">
            {/* A failed provider says so above the providers. */}
            {errorNotice}
            {noticeLine}
            {Platform.OS === 'ios' ? (
              <AppleButton
                onPress={() => handleAuth('apple', signInWithApple)}
                loading={pending === 'apple'}
              />
            ) : null}
            <GoogleButton
              label={a.googleCta}
              onPress={() => handleAuth('google', signInWithGoogle)}
              loading={pending === 'google'}
            />
            <Divider label={a.dividerLabel} />
            <Button
              variant="outline"
              intent="neutral"
              icon={<Icon name="mail" size={20} color={inkColor} />}
              onPress={() => setEmailExpanded(true)}
            >
              {isSignIn ? a.emailSignInCta : a.emailSignUpCta}
            </Button>
          </View>
        ) : (
          // `inline-reveal`: the fields "Sign up with email" asked for.
          <Animated.View entering={nudgeIn} className="gap-[12px]">
            <View>
              <View>
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v)
                    setFieldError({})
                  }}
                  placeholder={a.emailPlaceholder}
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
                  className={fieldClasses({ error: !!fieldError.email })}
                  style={fieldInputStyleSingle}
                  placeholderTextColor={placeholderColor}
                />
                <FieldFocusRing focused={focusedField === 'email'} error={!!fieldError.email} />
              </View>
              <FieldError message={fieldError.email} />
            </View>
            {/* Pushed by the email field's message on `spring-settle` (`field-error`). */}
            <Animated.View layout={settleLayout}>
              <View>
                <TextInput
                  ref={passwordRef}
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v)
                    setFieldError({})
                  }}
                  placeholder={a.passwordPlaceholder}
                  secureTextEntry
                  autoComplete={isSignIn ? 'current-password' : 'new-password'}
                  textContentType={isSignIn ? 'password' : 'newPassword'}
                  returnKeyType="go"
                  onSubmitEditing={submitEmail}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  className={fieldClasses({ error: !!fieldError.password })}
                  style={fieldInputStyleSingle}
                  placeholderTextColor={placeholderColor}
                />
                <FieldFocusRing focused={focusedField === 'password'} error={!!fieldError.password} />
              </View>
              <FieldError message={fieldError.password} />
            </Animated.View>
            {/* A failed request says so directly above the button that sent it. */}
            {errorNotice}
            {noticeLine}
            <Animated.View layout={settleLayout}>
              <Button
                variant="filled"
                intent="primary"
                dimmed={!canSubmitEmail}
                loading={pending === 'email'}
                onPress={submitEmail}
              >
                {isSignIn ? a.signInCta : a.createAccountCta}
              </Button>
            </Animated.View>
          </Animated.View>
        )}
      </Rise>

      <Rise index={2}>
        <Link onPress={() => setIsSignInOverride(!isSignIn)}>
          {isSignIn ? a.toSignUpLink : a.toSignInLink}
        </Link>
      </Rise>
    </ScreenShell>
  )
}
