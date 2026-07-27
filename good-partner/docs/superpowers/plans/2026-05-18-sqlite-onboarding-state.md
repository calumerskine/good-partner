# SQLite Onboarding State Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist new-user onboarding progress in a local SQLite database so the app can resume the wizard at the correct step and with all previous answers intact on relaunch.

**Architecture:** `expo-sqlite`'s `SQLiteProvider` wraps the root layout, making the database available via `useSQLiteContext()`. A thin CRUD module (`src/utils/sqlite/onboarding.ts`) handles raw SQL. A React hook (`src/hooks/use-onboarding-state.ts`) exposes a typed interface to the wizard. The wizard hydrates its `currentStep` index and `answers` from SQLite on mount, and writes on every answer or navigation event.

**Tech Stack:** `expo-sqlite` (new `SQLiteProvider` / `useSQLiteContext` API), React hooks, TypeScript

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `src/utils/sqlite/client.ts` | DB name constant + migration function |
| Create | `src/utils/sqlite/onboarding.ts` | CRUD for `user_onboarding_state` |
| Create | `src/hooks/use-onboarding-state.ts` | React hook over the CRUD layer |
| Modify | `src/app/_layout.tsx` | Wrap root with `SQLiteProvider` |
| Modify | `src/components/onboarding/wizard.tsx` | Hydrate from + save to SQLite |

---

### Task 1: Install expo-sqlite

**Files:**
- Modify: `package.json` (automatic via expo install)

- [ ] **Step 1: Install the package**

```bash
npx expo install expo-sqlite
```

- [ ] **Step 2: Verify it was added**

```bash
grep expo-sqlite package.json
```

Expected output includes a line like `"expo-sqlite": "~15.x.x"`.

- [ ] **Step 3: Commit**

```bash
git add package.json bun.lock
git commit -m "feat: install expo-sqlite"
```

---

### Task 2: Create SQLite client module

**Files:**
- Create: `src/utils/sqlite/client.ts`

- [ ] **Step 1: Create the file**

```ts
// src/utils/sqlite/client.ts
import type { SQLiteDatabase } from 'expo-sqlite'

export const DB_NAME = 'good-partner.db'

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_onboarding_state (
      id TEXT PRIMARY KEY,
      current_step TEXT NOT NULL,
      answers TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/utils/sqlite/client.ts
git commit -m "feat: add sqlite client and migration"
```

---

### Task 3: Create onboarding CRUD module

**Files:**
- Create: `src/utils/sqlite/onboarding.ts`

- [ ] **Step 1: Create the file**

```ts
// src/utils/sqlite/onboarding.ts
import type { SQLiteDatabase } from 'expo-sqlite'

export type OnboardingStateRow = {
  id: string
  currentStep: string
  answers: Record<string, any>
}

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

type RawRow = { id: string; current_step: string; answers: string | null }

export async function getOnboardingState(db: SQLiteDatabase): Promise<OnboardingStateRow | null> {
  const row = await db.getFirstAsync<RawRow>(
    'SELECT id, current_step, answers FROM user_onboarding_state LIMIT 1'
  )
  if (!row) return null
  let answers: Record<string, any> = {}
  try {
    answers = row.answers ? JSON.parse(row.answers) : {}
  } catch {
    // malformed JSON — start fresh
  }
  return { id: row.id, currentStep: row.current_step, answers }
}

export async function upsertOnboardingState(
  db: SQLiteDatabase,
  id: string,
  currentStep: string,
  answers: Record<string, any>
): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO user_onboarding_state (id, current_step, answers) VALUES (?, ?, ?)',
    [id, currentStep, JSON.stringify(answers)]
  )
}

export async function clearOnboardingState(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM user_onboarding_state')
}

export { generateId }
```

- [ ] **Step 2: Commit**

```bash
git add src/utils/sqlite/onboarding.ts
git commit -m "feat: add onboarding state CRUD"
```

---

### Task 4: Create useOnboardingState hook

**Files:**
- Create: `src/hooks/use-onboarding-state.ts`

- [ ] **Step 1: Create the file**

```ts
// src/hooks/use-onboarding-state.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSQLiteContext } from 'expo-sqlite'
import {
  clearOnboardingState,
  generateId,
  getOnboardingState,
  upsertOnboardingState,
  type OnboardingStateRow,
} from '@/utils/sqlite/onboarding'

export function useOnboardingState() {
  const db = useSQLiteContext()
  const [state, setState] = useState<OnboardingStateRow | null | undefined>(undefined)
  const [error, setError] = useState<Error | null>(null)
  const idRef = useRef<string | null>(null)

  useEffect(() => {
    getOnboardingState(db)
      .then((row) => {
        setState(row)
        if (row) idRef.current = row.id
      })
      .catch((e) => {
        setError(e instanceof Error ? e : new Error(String(e)))
        setState(null)
      })
  }, [db])

  const saveState = useCallback(
    async (currentStep: string, answers: Record<string, any>) => {
      if (!idRef.current) idRef.current = generateId()
      try {
        await upsertOnboardingState(db, idRef.current, currentStep, answers)
      } catch (e) {
        console.error('[sqlite] Failed to save onboarding state', e)
      }
    },
    [db]
  )

  const clearState = useCallback(async () => {
    try {
      await clearOnboardingState(db)
      setState(null)
      idRef.current = null
    } catch (e) {
      console.error('[sqlite] Failed to clear onboarding state', e)
    }
  }, [db])

  return {
    state: state ?? null,
    isLoading: state === undefined,
    error,
    saveState,
    clearState,
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/hooks/use-onboarding-state.ts
git commit -m "feat: add useOnboardingState hook"
```

---

### Task 5: Wrap root layout with SQLiteProvider

**Files:**
- Modify: `src/app/_layout.tsx`

Current content:
```tsx
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';
import { QueryClientProvider } from 'react-query';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { queryClient } from '@/utils/query-client';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <AppTabs />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 1: Add SQLiteProvider**

Replace the entire file with:

```tsx
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router'
import { SQLiteProvider } from 'expo-sqlite'
import { useColorScheme } from 'react-native'
import { QueryClientProvider } from 'react-query'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { queryClient } from '@/utils/query-client'
import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'

export default function TabLayout() {
  const colorScheme = useColorScheme()
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppTabs />
        </ThemeProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/_layout.tsx
git commit -m "feat: wrap root layout with SQLiteProvider"
```

---

### Task 6: Integrate SQLite state into the wizard

**Files:**
- Modify: `src/components/onboarding/wizard.tsx`

- [ ] **Step 1: Replace the wizard with the hydrated version**

The key changes:
- Add `getStepId` helper to compute a unique identifier per flattened step (quiz steps get `_key:question.key` since the same quiz step appears once per question after flattening)
- Call `useOnboardingState()` alongside `useOnboardingFlow()`
- Show loading until both the flow AND the saved state have loaded
- Use a `hydrated` flag to run the one-time initialisation of `currentStep` and `answers` from SQLite
- Call `saveState` in `handleAnswer` (saves updated answers on the current step) and in `handleNext` (advances `current_step` to the next step)

Replace the entire file with:

```tsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { Spacing } from '@/constants/theme'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { getStepComponent } from './step-registry'
import { useTheme } from '@/hooks/use-theme'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

function flattenSteps(steps: OnboardingStep[]): OnboardingStep[] {
  return steps.flatMap((step) => {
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
}

export function Wizard({ dimensions }: WizardProps) {
  const { data: flow, isLoading: flowLoading, isError, error } = useOnboardingFlow()
  const { state: savedState, isLoading: stateLoading, saveState, clearState } = useOnboardingState()
  const theme = useTheme()

  const steps = useMemo(() => flattenSteps(flow?.steps ?? []), [flow])

  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (hydrated || flowLoading || stateLoading) return
    if (savedState && steps.length > 0) {
      const idx = steps.findIndex((s) => getStepId(s) === savedState.currentStep)
      if (idx >= 0) setCurrentStep(idx)
      setAnswers(savedState.answers)
    }
    setHydrated(true)
  }, [hydrated, flowLoading, stateLoading, savedState, steps])

  if (flowLoading || stateLoading || !hydrated) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.center, { backgroundColor: theme.background }]}
      >
        <ThemedText>Loading…</ThemedText>
      </ScrollView>
    )
  }

  if (isError || !flow) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.center, { backgroundColor: theme.background }]}
      >
        <ThemedText>
          {error instanceof Error ? error.message : 'Failed to load onboarding flow'}
        </ThemedText>
      </ScrollView>
    )
  }

  if (currentStep >= steps.length) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.container, { backgroundColor: theme.background }]}
      >
        <ThemedText type="subtitle">All done!</ThemedText>
        <ThemedView type="backgroundElement" style={styles.jsonBlock}>
          <ThemedText type="code" selectable>
            {JSON.stringify(answers, null, 2)}
          </ThemedText>
        </ThemedView>
      </ScrollView>
    )
  }

  const step = steps[currentStep]
  const StepComponent = getStepComponent(step._type)

  function handleAnswer(key: string, value: any) {
    const updated = { ...answers, [key]: value }
    setAnswers(updated)
    saveState(getStepId(steps[currentStep]), updated)
  }

  function handleNext() {
    const next = currentStep + 1
    setCurrentStep(next)
    if (next < steps.length) {
      saveState(getStepId(steps[next]), answers)
    }
  }

  function handleBack() {
    const prev = Math.max(0, currentStep - 1)
    setCurrentStep(prev)
    saveState(getStepId(steps[prev]), answers)
  }

  return (
    <StepComponent
      step={step}
      dimensions={dimensions}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={handleNext}
      onBack={handleBack}
      isFirst={currentStep === 0}
      isLast={currentStep === steps.length - 1}
    />
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, padding: Spacing.four, alignItems: 'center', justifyContent: 'center' },
  container: { padding: Spacing.four, gap: Spacing.four },
  jsonBlock: {
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
  },
})
```

- [ ] **Step 2: Commit**

```bash
git add src/components/onboarding/wizard.tsx
git commit -m "feat: hydrate wizard from sqlite and persist progress"
```

---

### Task 7: Manual verification

- [ ] **Step 1: Start the app**

```bash
npx expo start --ios
```

- [ ] **Step 2: Verify fresh start**

Open the app for the first time (or after clearing app data). Confirm the wizard starts at step 1 with no pre-filled answers.

- [ ] **Step 3: Verify persistence**

Progress to step 3 or later, answer a quiz question. Force-quit the app. Relaunch. Confirm the wizard resumes at the same step with the same answers.

- [ ] **Step 4: Verify back navigation saves step**

From step 4, press Back. Force-quit. Relaunch. Confirm the wizard resumes at step 3 (not step 4).

- [ ] **Step 5: Verify JSON parse safety**

Using a SQLite browser or Expo DevTools, manually corrupt the `answers` column for the row to `{broken`. Relaunch. Confirm the wizard starts fresh at step 1 rather than crashing.
