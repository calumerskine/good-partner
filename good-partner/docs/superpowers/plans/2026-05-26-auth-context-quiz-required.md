# Auth Context + Quiz Required Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the post-sign-up spinner (caused by `useAuth` having independent state per component) and enforce that all users complete the quiz before entering the app.

**Architecture:** Convert `useAuth` from a per-component hook with local state into a React context (`AuthProvider`) so that `refreshProfile` called in `account-creation-step.tsx` updates the same profile state that `_layout.tsx` reads. Separately, remove the path in `account-creation-step.tsx` that sets `onboarding_completed_at` without quiz data — users who sign up before completing the quiz are navigated back to step 1 via a new `onGoToStart` callback.

**Tech Stack:** React Native (Expo), Supabase, React Context API

---

## File Map

| File | Change |
|------|--------|
| `src/contexts/auth-context.tsx` | **CREATE** — `AuthProvider` + `useAuth` as context |
| `src/hooks/use-auth.ts` | **REPLACE** — thin re-export from context (preserves all import paths) |
| `src/app/_layout.tsx` | **MODIFY** — wrap with `AuthProvider` |
| `src/components/onboarding/step-types.ts` | **MODIFY** — add `onGoToStart?: () => void` |
| `src/components/onboarding/wizard.tsx` | **MODIFY** — add `handleGoToStart`, pass to step components |
| `src/components/onboarding/steps/account-creation-step.tsx` | **MODIFY** — remove no-quiz `onboarding_completed_at` write; use `onGoToStart` when no quiz data |

---

## Why this fixes the spinner

`useAuth()` currently calls `useState` directly, so each component that calls it gets its own independent state. When `account-creation-step.tsx` calls `refreshProfile(userId)`, it updates *its own* profile copy — not `AppShell`'s. `AppShell`'s `profile.onboarding_completed_at` stays null, `onboardingComplete` stays false, and the Wizard's spinner never resolves.

Making `useAuth` a context means all consumers share one state object. `refreshProfile` in the account creation step updates the single shared profile, `AppShell` sees the change, and routes to `AppTabs`.

---

## Path logic after this change

| Situation | `alreadyComplete` | `hasQuizData` | Result |
|-----------|------------------|---------------|--------|
| New user, did quiz first | false | true | `saveProfile` → `refreshProfile` → `onNext()` → AppTabs |
| New user, skipped to sign up | false | false | `refreshProfile` → `onGoToStart()` → quiz step 1 |
| Existing user, onboarding done | true | — | `refreshProfile` → `onNext()` → AppTabs |
| Existing user, onboarding not done, has quiz data | false | true | `saveProfile` → `refreshProfile` → `onNext()` → AppTabs |
| Existing user, onboarding not done, no quiz data | false | false | `refreshProfile` → `onGoToStart()` → quiz step 1 |

`alreadyComplete` is read from a fresh Supabase query (not from React state) so it's always current.

---

### Task 1: Create `AuthProvider` context and update `use-auth.ts`

**Files:**
- Create: `src/contexts/auth-context.tsx`
- Modify: `src/hooks/use-auth.ts`

- [ ] **Step 1: Create `src/contexts/auth-context.tsx`**

```tsx
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/utils/supabase/client'

type AuthProfile = {
  id: string
  onboarding_completed_at: string | null
}

type AuthContextValue = {
  session: Session | null
  profile: AuthProfile | null
  isLoading: boolean
  refreshProfile: (userId: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let currentUserId: string | null = null

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        setSession(newSession)

        const nextUserId = newSession?.user?.id ?? null

        // Only fetch profile when the user actually changes.
        // Skipping TOKEN_REFRESHED and ambient SIGNED_IN re-fires prevents
        // redundant fetches when the user is already loaded.
        if (nextUserId && nextUserId !== currentUserId) {
          currentUserId = nextUserId
          try {
            const p = await fetchProfile(nextUserId)
            setProfile(p)
          } catch {
            // profile stays null; caller can use refreshProfile to retry
          }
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

  return (
    <AuthContext.Provider value={{ session, profile, isLoading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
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

- [ ] **Step 2: Replace `src/hooks/use-auth.ts` with a re-export**

This preserves all existing import paths (`@/hooks/use-auth`) so no other file needs updating.

```ts
export { useAuth } from '@/contexts/auth-context'
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep -E "auth-context|use-auth"
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/contexts/auth-context.tsx src/hooks/use-auth.ts
git commit -m "feat(auth): convert useAuth to shared React context"
```

---

### Task 2: Wrap app in `AuthProvider`

**Files:**
- Modify: `src/app/_layout.tsx`

`AuthProvider` must be an ancestor of everything that calls `useAuth()` — both `AppShell` and any step components rendered inside `Wizard`. `AuthProvider` only depends on the Supabase client (a module singleton), so its position relative to `SQLiteProvider` and `QueryClientProvider` doesn't matter for correctness. Place it inside `QueryClientProvider` and outside `AppShell`.

- [ ] **Step 1: Update `src/app/_layout.tsx`**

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
import { AuthProvider } from '@/contexts/auth-context'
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
        <AuthProvider>
          <AnimatedSplashOverlay />
          <AppShell />
        </AuthProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep _layout
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/_layout.tsx
git commit -m "feat(layout): wrap app in AuthProvider"
```

---

### Task 3: Add `onGoToStart` to `StepScreenProps` and `Wizard`

**Files:**
- Modify: `src/components/onboarding/step-types.ts`
- Modify: `src/components/onboarding/wizard.tsx`

`onGoToStart` navigates the Wizard to the first step that an authenticated user can reach (step 1). It is called by the account creation step when sign-up completes without quiz data, so the user starts the quiz after creating their account.

- [ ] **Step 1: Add `onGoToStart` to `src/components/onboarding/step-types.ts`**

Replace the file content with:

```ts
// src/components/onboarding/step-types.ts
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion, OnboardingStep } from '@/utils/sanity/types/onboarding'

export type TransitionDirection = 'forward' | 'back'

export type StepScreenProps = {
  step: OnboardingStep
  dimensions: AppDimension[]
  allQuestions: OnboardingQuestion[]
  answers: Record<string, any>
  onAnswer: (key: string, value: any) => void
  onNext: () => void
  onBack?: () => void
  onComplete: () => void
  onSkipToSignIn?: () => void
  onGoToStart?: () => void
  isFirst: boolean
  isLast: boolean
  transitionDirection: TransitionDirection
}
```

- [ ] **Step 2: Add `handleGoToStart` to `src/components/onboarding/wizard.tsx` and pass it**

Replace the file content with:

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
        setAnswers(savedState.answers)
      } else if (session) {
        setCurrentStep(minStep)
      }
      // else: guest with stale/unknown step ID — start fresh at 0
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

  // Navigate to the first quiz step after sign-up without quiz data.
  // Called by account-creation-step when a user creates an account before
  // completing the quiz — sends them to step 1 to start onboarding.
  const handleGoToStart = useCallback(() => {
    setDirection('forward')
    setCurrentStep(session ? 1 : 0)
  }, [session])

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
    const minStep = session ? 1 : 0
    if (currentStep <= minStep) return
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
      onGoToStart={handleGoToStart}
      isFirst={currentStep <= (session ? 1 : 0)}
      isLast={currentStep === steps.length - 1}
      transitionDirection={direction}
    />
  )
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep -E "step-types|wizard"
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/onboarding/step-types.ts src/components/onboarding/wizard.tsx
git commit -m "feat(wizard): add onGoToStart callback for post-signup quiz redirect"
```

---

### Task 4: Fix `account-creation-step.tsx` logic

**Files:**
- Modify: `src/components/onboarding/steps/account-creation-step.tsx`

Three changes:
1. **`saveProfile`**: Remove the `else` branch that writes `onboarding_completed_at` without quiz data. The function is now a no-op if called without `dimensionScores` (guarded defensively, but callers only call it when `hasQuizData` is true).
2. **Navigation logic**: After auth, determine `alreadyComplete` and `hasQuizData` from the freshly-fetched profile and current answers. If the user has either, call `onNext()` → AppTabs. If neither, call `onGoToStart()` → quiz step 1.
3. **Destructure `onGoToStart`** from props.

This same logic applies in three places: the mount effect (already-signed-in), `handleAuth` (button press), and `handleRetry`.

- [ ] **Step 1: Replace `src/components/onboarding/steps/account-creation-step.tsx`**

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
  const matchedProgram = answers.matchedProgram as Program | null | undefined

  await saveOnboardingResults(userId, {
    dimensionScores,
    blindspotDimension,
    livingSituation,
    relationshipState,
  })

  if (matchedProgram) {
    await enrollInProgram(userId, matchedProgram)
  }
}

export function AccountCreationStepScreen({
  step,
  answers,
  onNext,
  onBack,
  onGoToStart,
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
          onNext()
        } else {
          onGoToStart?.()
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
        onNext()
      } else {
        onGoToStart?.()
      }
    } catch (e) {
      setError("Couldn't save your progress. Tap to retry.")
    } finally {
      setLoading(false)
    }
  }, [retryUserId, answers, refreshProfile, onNext, onGoToStart])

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
            onNext()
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
    [answers, email, password, refreshProfile, onNext, onGoToStart]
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
```

- [ ] **Step 2: Verify TypeScript compiles clean**

```bash
npx tsc --noEmit 2>&1
```

Expected: no new errors (any pre-existing errors in other files are unrelated).

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/steps/account-creation-step.tsx
git commit -m "fix(account-creation): require quiz completion; use onGoToStart for no-quiz sign-up"
```

---

## Manual Verification Checklist

After all tasks are committed:

**Path A — Quiz first, then sign up**
- [ ] Complete welcome → all quiz steps → completion → account creation → create account
- Expected: brief spinner → main app

**Path B — Skip to sign up, then quiz**
- [ ] Welcome → "Already have an account?" → create new account
- Expected: account creation step closes, quiz appears at step 1 (NOT main app)
- [ ] Complete the quiz from step 1 → completion step → account creation step (auto-advances)
- Expected: brief spinner → main app

**Path C — Existing user, onboarding complete**
- [ ] Sign in with completed account
- Expected: → main app

**Path D — Existing user, onboarding incomplete, no quiz data**
- [ ] Sign in with account that has `onboarding_completed_at = null` and no quiz answers
- Expected: → quiz step 1

**No spinner loops**
- [ ] Confirm none of the above paths end on a permanent spinner
