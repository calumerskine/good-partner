# Onboarding Auth Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the nuke/reload loop from onboarding, make `profile.onboarding_completed_at` the single source of truth, and ensure authenticated users are routed correctly without stale-closure bugs.

**Architecture:** Auth-only account creation step calls `refreshProfile(userId)` imperatively (fresh userId from API response, not React closure) before calling `onNext()`; Wizard skips the welcome step for authenticated users; `_layout.tsx` routing remains `session + onboarding_completed_at → AppTabs`, otherwise `Wizard`.

**Tech Stack:** React Native (Expo), Supabase, SQLite (expo-sqlite), Sanity CMS

---

### Task 1: Add `refreshProfile` to `useAuth`

**Files:**
- Modify: `src/hooks/use-auth.ts`

- [ ] **Step 1: Add `refreshProfile` to `AuthState` type and implement it**

Replace the current content of `src/hooks/use-auth.ts` with:

```ts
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep use-auth
```

Expected: no errors for `use-auth.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/use-auth.ts
git commit -m "feat(auth): add refreshProfile to useAuth"
```

---

### Task 2: Clean up `_layout.tsx`

**Files:**
- Modify: `src/app/_layout.tsx`

Removes `nukeLocalDatabase`, `sqlite/client` import, and `useSQLiteContext` usage. Passes `session` to `Wizard`. `onComplete` becomes a no-op (it is never called — `completionStep` calls `onNext()` since it is not the last CMS step).

- [ ] **Step 1: Update `_layout.tsx`**

Replace the content of `src/app/_layout.tsx` with:

```tsx
import { View } from 'react-native'
import { SQLiteProvider } from 'expo-sqlite'
import { QueryClientProvider } from 'react-query'
import { useFonts } from 'expo-font'
import { GoogleSignin } from '@react-native-google-signin/google-signin'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { ThemedText } from '@/components/themed-text'
import { Wizard } from '@/components/onboarding/wizard'
import { useAppConfig } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'
import { queryClient } from '@/utils/query-client'
import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'
import '@/global.css'

GoogleSignin.configure({
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',
})

function AppShell() {
  const { session, profile, isLoading: authLoading } = useAuth()
  const { data: config, isLoading: configLoading, isError: configError } = useAppConfig()

  if (authLoading || configLoading) {
    return null
  }

  if (configError || !config) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas dark:bg-canvas-dark">
        <ThemedText>Failed to load app config</ThemedText>
      </View>
    )
  }

  const onboardingComplete = session && profile?.onboarding_completed_at

  return (
    <View className="flex-1">
      {onboardingComplete ? (
        <AppTabs />
      ) : (
        <Wizard dimensions={config.dimensions} session={session} onComplete={() => {}} />
      )}
    </View>
  )
}

export default function TabLayout() {
  const [fontsLoaded] = useFonts({
    'Gabarito-Regular': require('@/assets/fonts/Gabarito-Regular.ttf'),
    'Gabarito-Medium': require('@/assets/fonts/Gabarito-Medium.ttf'),
    'Gabarito-SemiBold': require('@/assets/fonts/Gabarito-SemiBold.ttf'),
    'Gabarito-Bold': require('@/assets/fonts/Gabarito-Bold.ttf'),
    'Gabarito-ExtraBold': require('@/assets/fonts/Gabarito-ExtraBold.ttf'),
    'Gabarito-Black': require('@/assets/fonts/Gabarito-Black.ttf'),
    'SpaceMono-Regular': require('@/assets/fonts/SpaceMono-Regular.ttf'),
  })
  if (!fontsLoaded) return null

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <AnimatedSplashOverlay />
        <AppShell />
      </QueryClientProvider>
    </SQLiteProvider>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep _layout
```

Expected: errors about `Wizard` not accepting `session` prop — that is expected and will be resolved in Task 3.

- [ ] **Step 3: Commit**

```bash
git add src/app/_layout.tsx
git commit -m "feat(layout): remove nuke/reload, pass session to Wizard"
```

---

### Task 3: Update `wizard.tsx`

**Files:**
- Modify: `src/components/onboarding/wizard.tsx`

Three changes:
1. Accept `session` prop; skip step 0 (welcome) for authenticated users during hydration.
2. Render `ActivityIndicator` when `currentStep >= steps.length` (async gap between `onNext()` and profile state update).
3. Import `Session` from supabase-js.

- [ ] **Step 1: Update `wizard.tsx`**

Replace the content of `src/components/onboarding/wizard.tsx` with:

```tsx
// src/components/onboarding/wizard.tsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { getStepComponent } from './step-registry'
import type { Session } from '@supabase/supabase-js'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion, OnboardingStep } from '@/utils/sanity/types/onboarding'
import type { TransitionDirection } from './step-types'

function flattenSteps(steps: OnboardingStep[]): OnboardingStep[] {
  return steps.flatMap((step): OnboardingStep[] => {
    if (step._type !== 'quizStep') return [step]
    return (step.questions ?? []).map((question) => ({
      ...step,
      questions: [question],
    }))
  })
}

function getStepId(step: OnboardingStep): string {
  if (step._type === 'quizStep' && step.questions.length === 1) {
    return `${step._key}:${step.questions[0].key}`
  }
  return step._key
}

type WizardProps = {
  dimensions: AppDimension[]
  onComplete: () => void
  session: Session | null
}

export function Wizard({ dimensions, onComplete, session }: WizardProps) {
  const { data: flow, isLoading: flowLoading, isError, error } = useOnboardingFlow()
  const { state: savedState, isLoading: stateLoading, saveState, error: sqliteError } = useOnboardingState()

  const steps = useMemo(() => flattenSteps(flow?.steps ?? []), [flow])

  const allQuestions = useMemo<OnboardingQuestion[]>(() => {
    if (!flow) return []
    return flow.steps.flatMap((step) =>
      step._type === 'quizStep' ? (step.questions ?? []) : []
    )
  }, [flow])

  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [hydrated, setHydrated] = useState(false)
  const [direction, setDirection] = useState<TransitionDirection>('forward')

  useEffect(() => {
    if (hydrated || flowLoading || stateLoading) return

    // Authenticated users always skip welcome (step 0)
    const minStep = session ? 1 : 0

    if (savedState && steps.length > 0) {
      const idx = steps.findIndex((s) => getStepId(s) === savedState.currentStep)
      if (idx >= 0) {
        setCurrentStep(Math.max(minStep, idx))
      } else if (session) {
        setCurrentStep(minStep)
      }
      setAnswers(savedState.answers)
    } else if (session) {
      setCurrentStep(minStep)
    }

    setHydrated(true)
  }, [hydrated, flowLoading, stateLoading, savedState, steps, session])

  const handleSkipToSignIn = useCallback(() => {
    const idx = steps.findIndex((s) => s._type === 'accountCreationStep')
    if (idx < 0) return
    setDirection('forward')
    setCurrentStep(idx)
    setAnswers((prev) => ({ ...prev, _signInMode: true }))
  }, [steps])

  if (flowLoading || stateLoading || !hydrated) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ThemedText>Loading…</ThemedText>
      </View>
    )
  }

  if (isError || sqliteError || !flow) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ThemedText>
          {sqliteError?.message ?? (error instanceof Error ? error.message : 'Failed to load onboarding flow')}
        </ThemedText>
      </View>
    )
  }

  // Async gap: onNext() fired but profile state hasn't updated yet
  if (currentStep >= steps.length) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator />
      </View>
    )
  }

  const step = steps[currentStep]
  const StepComponent = getStepComponent(step._type)

  function handleAnswer(key: string, value: unknown) {
    setAnswers(prev => {
      const updated = { ...prev, [key]: value }
      saveState(getStepId(steps[currentStep]), updated)
      return updated
    })
  }

  function handleNext() {
    const next = currentStep + 1
    setDirection('forward')
    setCurrentStep(next)
    if (next < steps.length) {
      saveState(getStepId(steps[next]), answers)
    }
  }

  function handleBack() {
    if (currentStep === 0) return
    const prev = currentStep - 1
    setDirection('back')
    setCurrentStep(prev)
    saveState(getStepId(steps[prev]), answers)
  }

  return (
    <StepComponent
      key={getStepId(step)}
      step={step}
      dimensions={dimensions}
      allQuestions={allQuestions}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={handleNext}
      onBack={handleBack}
      onComplete={onComplete}
      onSkipToSignIn={handleSkipToSignIn}
      isFirst={currentStep === 0}
      isLast={currentStep === steps.length - 1}
      transitionDirection={direction}
    />
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep wizard
```

Expected: no errors for `wizard.tsx`. The `_layout.tsx` error about `session` prop should also clear now.

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/wizard.tsx
git commit -m "feat(wizard): add session prop, update hydration, spinner on step overflow"
```

---

### Task 4: Rewrite `account-creation-step.tsx`

**Files:**
- Modify: `src/components/onboarding/steps/account-creation-step.tsx`

Key changes vs current:
- Remove `nukeLocalDatabase`, `useSQLiteContext`, `runMigration`
- Add `useAuth` to get `refreshProfile`
- `handleAuth`: auth → optional profile write → `refreshProfile` → `onNext()`. Uses fresh `userId` from API response (no React closure). "User already registered" falls back to sign-in. Profile write failures show a tappable retry message without re-authing.
- `useEffect([])`: `hasRun` ref guard prevents double-fire. Already-signed-in users get their profile saved (if incomplete) then `refreshProfile` + `onNext()`.
- Extracted `saveProfile` helper: encapsulates dimension score save / direct update / program enrolment.

- [ ] **Step 1: Rewrite `account-creation-step.tsx`**

Replace the content of `src/components/onboarding/steps/account-creation-step.tsx` with:

```tsx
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

async function saveProfile(
  userId: string,
  answers: Record<string, unknown>
): Promise<void> {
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
  } else {
    const { error } = await supabase
      .from('profiles')
      .update({ onboarding_completed_at: new Date().toISOString() })
      .eq('id', userId)
    if (error) throw error
  }

  if (matchedProgram) {
    await enrollInProgram(userId, matchedProgram)
  }
}

export function AccountCreationStepScreen({
  step,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  const { refreshProfile } = useAuth()
  const hasRun = useRef(false)
  const [isSignIn, setIsSignIn] = useState(false)
  const [emailExpanded, setEmailExpanded] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryUserId, setRetryUserId] = useState<string | null>(null)

  // Already-signed-in path: runs once on mount.
  // If a session exists, ensure onboarding is saved then advance.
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

        if (!profile?.onboarding_completed_at) {
          await saveProfile(userId, answers)
        }

        await refreshProfile(userId)
        onNext()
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

      if (!profile?.onboarding_completed_at) {
        await saveProfile(retryUserId, answers)
      }

      await refreshProfile(retryUserId)
      onNext()
    } catch (e) {
      setError("Couldn't save your progress. Tap to retry.")
    } finally {
      setLoading(false)
    }
  }, [retryUserId, answers, refreshProfile, onNext])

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

          if (!profile?.onboarding_completed_at) {
            await saveProfile(userId, answers)
          }

          await refreshProfile(userId)
        } catch (e) {
          // Auth succeeded but profile write failed — allow retry without re-authing
          const { data: { session } } = await supabase.auth.getSession()
          if (session) {
            setRetryUserId(session.user.id)
            setError("Account created, but we couldn't save your progress. Tap to retry.")
            setLoading(false)
            return
          }
          throw e
        }

        onNext()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    [answers, email, password, refreshProfile, onNext]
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
            <Pressable onPress={retryUserId ? handleRetry : undefined}>
              <ThemedText className="text-center text-red-500 text-xs">
                {error}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles clean**

```bash
npx tsc --noEmit 2>&1
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/steps/account-creation-step.tsx
git commit -m "feat(account-creation): auth-only step with refreshProfile, no nuke"
```

---

## Manual Verification Checklist

After all tasks are committed, test each path in the simulator:

**Path A — Normal flow (quiz → account creation)**
- [ ] Complete quiz flow from welcome, reach account creation, create new account
- Expected: brief spinner → main app (AppTabs), no reload

**Path B — Skip to sign up (welcome → account creation directly)**
- [ ] Tap "Already have an account? Sign in" from welcome, create new account
- Expected: account created, advance to main app without doing quiz

**Path C — Existing user, onboarding complete**
- [ ] From welcome, tap sign in, enter existing credentials
- Expected: sign in → main app

**Path D — Existing user, onboarding incomplete**
- [ ] Sign in with an account that has `onboarding_completed_at = null`
- Expected: profile updated, advance to main app

**Path E — Cold boot with existing session**
- [ ] Kill app, reopen while signed in
- Expected: no welcome screen flash, go directly to AppTabs (if complete) or quiz step 1 (if incomplete)

**No loop**
- [ ] Confirm that sign up never returns to welcome screen
