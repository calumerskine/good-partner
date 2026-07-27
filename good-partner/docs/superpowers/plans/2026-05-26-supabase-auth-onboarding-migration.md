# Supabase Auth + Onboarding Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the SQLite onboarding gate with Supabase auth, implement native Apple/Google sign-in on the account-creation step, and migrate local onboarding data to Supabase on sign-up.

**Architecture:** `useAuth` subscribes to `supabase.auth.onAuthStateChange` and fetches the profile; `_layout.tsx` routes based on session + `profile.onboarding_completed_at`. The account-creation step handles sign-up/sign-in with native SDKs, then migrates SQLite answers to Supabase and calls `nukeLocalDatabase` to reload the app into `AppTabs`. A sign-in shortcut on the welcome step lets returning users jump straight to the account-creation step.

**Tech Stack:** Expo SDK 56, `expo-apple-authentication`, `@react-native-google-signin/google-signin`, `@supabase/supabase-js` 2.x, `expo-sqlite`, React Native 0.85, TypeScript strict mode, Bun package manager.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `app.json` | Modify | Add bundle ID, `usesAppleSignIn`, plugin entries |
| `../supabase/config.toml` | Modify | Enable Apple/Google auth providers, update redirect URLs |
| `src/hooks/use-auth.ts` | Create | Supabase session + profile listener |
| `src/utils/supabase/api/auth.ts` | Create | Email/Apple/Google sign-in/up helpers |
| `src/utils/supabase/api/onboarding.ts` | Modify | Make `enrollInProgram` idempotent |
| `src/app/_layout.tsx` | Modify | Replace SQLite gate with `useAuth` |
| `src/components/onboarding/step-types.ts` | Modify | Add `onSkipToSignIn?: () => void` |
| `src/components/onboarding/wizard.tsx` | Modify | Implement `onSkipToSignIn`, pass to steps |
| `src/components/onboarding/steps/account-creation-step.tsx` | Rewrite | Full sign-up/sign-in UI + migration |
| `src/components/onboarding/steps/welcome-step.tsx` | Modify | Add "Sign in" secondary link |

---

## Task 1: Install native auth packages and configure app.json

**Files:**
- Modify: `app.json`
- Run: `bun add expo-apple-authentication @react-native-google-signin/google-signin`

- [ ] **Step 1: Install packages**

```bash
cd /path/to/good-partner
bun add expo-apple-authentication @react-native-google-signin/google-signin
```

Expected: both packages appear in `package.json` dependencies, `bun.lock` updated.

- [ ] **Step 2: Update app.json**

Replace the `ios` and `plugins` sections. Current `app.json`:

```json
{
  "expo": {
    "name": "good-partner",
    "slug": "good-partner",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "goodpartner",
    "userInterfaceStyle": "automatic",
    "ios": {
      "icon": "./assets/expo.icon"
    },
    "android": { ... },
    "plugins": [
      "expo-router",
      ["expo-splash-screen", { ... }],
      "expo-font",
      "expo-sqlite",
      "expo-image",
      "expo-web-browser"
    ],
    ...
  }
}
```

Update `ios` and `android` blocks and `plugins` array:

```json
{
  "expo": {
    "name": "good-partner",
    "slug": "good-partner",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "goodpartner",
    "userInterfaceStyle": "automatic",
    "ios": {
      "icon": "./assets/expo.icon",
      "bundleIdentifier": "com.goodpartner.app",
      "usesAppleSignIn": true
    },
    "android": {
      "package": "com.goodpartner.app",
      "adaptiveIcon": {
        "backgroundColor": "#E6F4FE",
        "foregroundImage": "./assets/images/android-icon-foreground.png",
        "backgroundImage": "./assets/images/android-icon-background.png",
        "monochromeImage": "./assets/images/android-icon-monochrome.png"
      },
      "predictiveBackGestureEnabled": false
    },
    "web": {
      "output": "static",
      "favicon": "./assets/images/favicon.png"
    },
    "plugins": [
      "expo-router",
      [
        "expo-splash-screen",
        {
          "backgroundColor": "#208AEF",
          "android": {
            "image": "./assets/images/splash-icon.png",
            "imageWidth": 76
          }
        }
      ],
      "expo-font",
      "expo-sqlite",
      "expo-image",
      "expo-web-browser",
      "expo-apple-authentication",
      [
        "@react-native-google-signin/google-signin",
        {
          "iosUrlScheme": "com.googleusercontent.apps.YOUR_IOS_CLIENT_ID"
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true,
      "reactCompiler": true
    }
  }
}
```

Note: replace `YOUR_IOS_CLIENT_ID` with the reversed iOS client ID from Google Cloud Console once you have it (e.g. `com.googleusercontent.apps.123456789-abc...`).

- [ ] **Step 3: Commit**

```bash
git add app.json package.json bun.lock
git commit -m "feat: install expo-apple-authentication and google-signin packages"
```

---

## Task 2: Configure Supabase auth providers in config.toml

**Files:**
- Modify: `../supabase/config.toml`

- [ ] **Step 1: Enable Apple auth**

Find the existing `[auth.external.apple]` section (around line 317):

```toml
[auth.external.apple]
enabled = false
client_id = ""
secret = "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)"
redirect_uri = ""
url = ""
skip_nonce_check = false
email_optional = false
```

Replace with:

```toml
[auth.external.apple]
enabled = true
client_id = "com.goodpartner.app"
secret = "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)"
redirect_uri = ""
url = ""
skip_nonce_check = false
email_optional = false
```

- [ ] **Step 2: Add Google auth section**

After the `[auth.external.apple]` block, add a new section:

```toml
[auth.external.google]
enabled = true
client_id = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"
secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"
skip_nonce_check = true
```

- [ ] **Step 3: Update redirect URLs**

Find the `additional_redirect_urls` line (around line 158):

```toml
additional_redirect_urls = ["https://127.0.0.1:3000"]
```

Replace with:

```toml
additional_redirect_urls = ["https://127.0.0.1:3000", "goodpartner://"]
```

- [ ] **Step 4: Commit**

```bash
git add ../supabase/config.toml
git commit -m "feat: enable Apple and Google auth providers in supabase config"
```

---

## Task 3: Create `use-auth` hook

**Files:**
- Create: `src/hooks/use-auth.ts`

- [ ] **Step 1: Write the hook**

Create `src/hooks/use-auth.ts`:

```typescript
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
```

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no errors related to `use-auth.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/use-auth.ts
git commit -m "feat: add useAuth hook for Supabase session and profile"
```

---

## Task 4: Update `_layout.tsx` to use Supabase auth gate

**Files:**
- Modify: `src/app/_layout.tsx`

- [ ] **Step 1: Rewrite AppShell and TabLayout**

Replace the entire contents of `src/app/_layout.tsx`:

```typescript
import { useCallback } from 'react'
import { View } from 'react-native'
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite'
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
import { DB_NAME, migrateDbIfNeeded, nukeLocalDatabase } from '@/utils/sqlite/client'
import '@/global.css'

GoogleSignin.configure({
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
})

function AppShell() {
  const { session, profile, isLoading: authLoading } = useAuth()
  const { data: config, isLoading: configLoading, isError: configError } = useAppConfig()
  const db = useSQLiteContext()

  const handleComplete = useCallback(async () => {
    await nukeLocalDatabase(db)
  }, [db])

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
        <Wizard dimensions={config.dimensions} onComplete={handleComplete} />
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

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no new errors. If you see `process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` type issues, check that `expo-env.d.ts` includes it or add it there.

- [ ] **Step 3: Commit**

```bash
git add src/app/_layout.tsx
git commit -m "feat: replace SQLite onboarding gate with Supabase auth in _layout"
```

---

## Task 5: Create `src/utils/supabase/api/auth.ts`

**Files:**
- Create: `src/utils/supabase/api/auth.ts`

- [ ] **Step 1: Write the auth helpers**

Create `src/utils/supabase/api/auth.ts`:

```typescript
import * as AppleAuthentication from 'expo-apple-authentication'
import { GoogleSignin } from '@react-native-google-signin/google-signin'
import { supabase } from '@/utils/supabase/client'

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  if (!data.session) throw new Error('Check your email to confirm your account.')
  return data
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export async function signInWithApple() {
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  })
  if (!credential.identityToken) throw new Error('Apple sign-in failed: no identity token')
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
  })
  if (error) throw error
  return data
}

export async function signInWithGoogle() {
  await GoogleSignin.hasPlayServices()
  const result = await GoogleSignin.signIn()
  const idToken = result.data?.idToken
  if (!idToken) throw new Error('Google sign-in failed: no ID token')
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'google',
    token: idToken,
  })
  if (error) throw error
  return data
}
```

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no errors in `auth.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/utils/supabase/api/auth.ts
git commit -m "feat: add supabase auth helpers for email, Apple, and Google sign-in"
```

---

## Task 6: Make `enrollInProgram` idempotent

**Files:**
- Modify: `src/utils/supabase/api/onboarding.ts`

The current `enrollInProgram` uses a plain `insert`. If called twice (e.g. from `program-generation-step` and `account-creation-step` migration), it will throw on the second call. Fix by checking for an existing active enrollment before inserting.

- [ ] **Step 1: Update enrollInProgram**

In `src/utils/supabase/api/onboarding.ts`, replace the `enrollInProgram` function:

```typescript
export async function enrollInProgram(
  userId: string,
  program: Program
): Promise<void> {
  const { data: existing } = await supabase
    .from('user_programs')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle()

  if (existing) return

  const insert: UserProgramInsert = {
    user_id: userId,
    program_id: program.programId,
    program_name: program.name,
    week_theme: program.weeks[0]?.theme ?? null,
    total_days: program.weeks.length * 7,
    status: 'active',
  }
  const { error } = await supabase.from('user_programs').insert(insert)
  if (error) throw error
}
```

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/utils/supabase/api/onboarding.ts
git commit -m "fix: make enrollInProgram idempotent by checking for existing active enrollment"
```

---

## Task 7: Add `onSkipToSignIn` to step types

**Files:**
- Modify: `src/components/onboarding/step-types.ts`

- [ ] **Step 1: Add the optional prop**

In `src/components/onboarding/step-types.ts`, add `onSkipToSignIn` to `StepScreenProps`:

```typescript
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
  isFirst: boolean
  isLast: boolean
  transitionDirection: TransitionDirection
}
```

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/step-types.ts
git commit -m "feat: add onSkipToSignIn optional prop to StepScreenProps"
```

---

## Task 8: Update `wizard.tsx` to implement `onSkipToSignIn`

**Files:**
- Modify: `src/components/onboarding/wizard.tsx`

- [ ] **Step 1: Add the jump-to-account-creation handler**

Replace the entire contents of `src/components/onboarding/wizard.tsx`:

```typescript
import { useCallback, useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { getStepComponent } from './step-registry'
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
}

export function Wizard({ dimensions, onComplete }: WizardProps) {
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
    if (savedState && steps.length > 0) {
      const idx = steps.findIndex((s) => getStepId(s) === savedState.currentStep)
      if (idx >= 0) setCurrentStep(idx)
      setAnswers(savedState.answers)
    }
    setHydrated(true)
  }, [hydrated, flowLoading, stateLoading, savedState, steps])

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

  if (currentStep >= steps.length) return null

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

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/wizard.tsx
git commit -m "feat: add onSkipToSignIn jump-to-account-creation handler in wizard"
```

---

## Task 9: Implement `account-creation-step.tsx`

**Files:**
- Rewrite: `src/components/onboarding/steps/account-creation-step.tsx`

The step:
1. Auto-advances if a session already exists
2. Pre-sets sign-in mode if `answers._signInMode` is true
3. Shows Apple + Google buttons, then collapsible email form
4. On auth success, fetches profile and migrates SQLite data to Supabase if not already done
5. Calls `nukeLocalDatabase(db)` to reload the app

- [ ] **Step 1: Write the component**

Replace the entire contents of `src/components/onboarding/steps/account-creation-step.tsx`:

```typescript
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

type AuthData = { session: { user: { id: string } } | null }

export function AccountCreationStepScreen({
  step,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== 'accountCreationStep') return null
  const s = step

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
    async (authFn: () => Promise<AuthData>) => {
      setLoading(true)
      setError(null)
      try {
        const { session } = await authFn()
        const userId = session?.user?.id
        if (!userId) throw new Error('Sign-in succeeded but no user session returned.')
        await runMigration(userId)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
        setLoading(false)
      }
    },
    [runMigration]
  )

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
          <ThemedText themeColor="textSecondary" className="text-center">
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
            className="flex-row items-center justify-center gap-2 rounded-xl bg-[#000] dark:bg-white px-4 py-3.5"
          >
            <ThemedText className="text-white dark:text-black font-medium text-base">
              Sign in with Apple
            </ThemedText>
          </Pressable>

          {/* Google Sign In */}
          <Pressable
            onPress={() => handleAuth(signInWithGoogle)}
            disabled={loading}
            className="flex-row items-center justify-center gap-2 rounded-xl border border-content-muted dark:border-content-muted-dark px-4 py-3.5"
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
            <View className="flex-1 h-px bg-content-muted dark:bg-content-muted-dark opacity-30" />
            <ThemedText themeColor="textSecondary" type="small">
              or continue with email
            </ThemedText>
            <View className="flex-1 h-px bg-content-muted dark:bg-content-muted-dark opacity-30" />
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
                className="rounded-xl border border-content-muted dark:border-content-muted-dark px-4 py-3.5 text-content dark:text-content-dark"
                placeholderTextColor="#9ca3af"
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                className="rounded-xl border border-content-muted dark:border-content-muted-dark px-4 py-3.5 text-content dark:text-content-dark"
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
                className="items-center rounded-xl bg-brand px-4 py-3.5"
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
                <ThemedText themeColor="textSecondary" type="small">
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
            <ThemedText
              themeColor="textSecondary"
              type="small"
              className="text-center text-red-500"
            >
              {error}
            </ThemedText>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no errors. If `themeColor="textSecondary"` or `bg-brand` class cause issues, check `ThemedText` props and the Tailwind config — adjust classNames to match what the codebase uses.

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/steps/account-creation-step.tsx
git commit -m "feat: implement account-creation step with Apple, Google, and email auth"
```

---

## Task 10: Update `welcome-step.tsx` with sign-in shortcut

**Files:**
- Modify: `src/components/onboarding/steps/welcome-step.tsx`

- [ ] **Step 1: Add the sign-in link**

Replace the entire contents of `src/components/onboarding/steps/welcome-step.tsx`:

```typescript
import { useCallback, useState } from 'react'
import { Pressable, View } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import type { StepScreenProps } from '../step-types'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'

export function WelcomeStepScreen({
  step,
  onNext,
  onSkipToSignIn,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== 'welcomeStep') return null
  const s = step

  const [visible, setVisible] = useState(true)

  const handleNext = useCallback(() => {
    setVisible(false)
    setTimeout(onNext, Motion.duration.base)
  }, [onNext])

  const handleSignIn = useCallback(() => {
    setVisible(false)
    setTimeout(() => onSkipToSignIn?.(), Motion.duration.base)
  }, [onSkipToSignIn])

  return (
    <ScreenShell
      onNext={handleNext}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.ctaText}
    >
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      <FadeIn visible={visible}>
        <ThemedText className="text-center">{s.subtitle}</ThemedText>
      </FadeIn>
      {onSkipToSignIn ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
          <View className="items-center">
            <Pressable onPress={handleSignIn} className="py-2">
              <ThemedText themeColor="textSecondary" type="small">
                Already have an account? Sign in
              </ThemedText>
            </Pressable>
          </View>
        </FadeIn>
      ) : null}
    </ScreenShell>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/steps/welcome-step.tsx
git commit -m "feat: add sign-in shortcut to welcome step"
```

---

## Task 11: Final type-check and integration verification

- [ ] **Step 1: Full type-check**

```bash
bunx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 2: Lint check**

```bash
bun run lint
```

Expected: no new lint errors.

- [ ] **Step 3: Manual smoke test checklist**

Run the app with `bun run ios` (or `bun run android`) and verify:

- [ ] Cold start with no SQLite data → wizard shows welcome step
- [ ] "Already have an account? Sign in" link on welcome step taps through to account-creation step in sign-in mode
- [ ] Apple Sign In button appears and taps (on device; simulator may not support Apple auth)
- [ ] Google Sign In button appears and taps
- [ ] "or continue with email" expands the form
- [ ] Sign-up/sign-in toggle switches correctly
- [ ] After successful sign-up: app reloads into AppTabs with program visible
- [ ] After successful sign-in (existing account, onboarding complete): app routes to AppTabs
- [ ] After successful sign-in (existing account, onboarding incomplete): wizard continues from step after account-creation

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: complete Supabase auth + onboarding migration"
```

---

## Environment Variables Checklist

Before testing, ensure these are set in `.env.local` (or your local Supabase secrets):

| Variable | Where to get it |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project dashboard → Settings → API |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase project dashboard → Settings → API |
| `SUPABASE_AUTH_EXTERNAL_APPLE_SECRET` | Apple Developer → Keys → `.p8` file |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` | Google Cloud Console → Credentials → iOS OAuth 2.0 client ID |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | Google Cloud Console → Credentials → OAuth client secret |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Same iOS client ID as above |
