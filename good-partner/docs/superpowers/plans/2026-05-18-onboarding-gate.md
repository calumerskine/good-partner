# Onboarding Gate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gate the main app behind an onboarding wizard that only clears once `completed_at` is written to SQLite.

**Architecture:** `_layout.tsx` reads `completedAt` from `useOnboardingState` and conditionally renders either the `<Wizard>` (onboarding incomplete) or `<AppTabs>` (onboarding complete). Completion is triggered by a "Get Started" button on the wizard's final screen, which writes `completed_at` via a new `markOnboardingComplete` SQLite function.

**Tech Stack:** Expo Router, expo-sqlite, React Native, TypeScript

---

## File Map

| Action | File |
|--------|------|
| Modify | `src/utils/sqlite/client.ts` — add `completed_at` column to schema |
| Modify | `src/utils/sqlite/onboarding.ts` — add `completedAt` to row type, add `markOnboardingComplete` |
| Modify | `src/hooks/use-onboarding-state.ts` — expose `completedAt` and `markComplete` |
| Modify | `src/components/onboarding/wizard.tsx` — add `onComplete` prop, "Get Started" button |
| Modify | `src/app/_layout.tsx` — add onboarding gate logic |
| Modify | `src/components/app-tabs.tsx` — remove onboarding tab trigger |
| Delete | `src/app/onboarding.tsx` |

---

### Task 1: Update SQLite schema

**Files:**
- Modify: `src/utils/sqlite/client.ts`

- [ ] **Step 1: Add `completed_at` to the CREATE TABLE statement**

  Replace the existing `migrateDbIfNeeded` body in `src/utils/sqlite/client.ts`:

  ```ts
  export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS user_onboarding_state (
        id TEXT PRIMARY KEY,
        current_step TEXT NOT NULL,
        answers TEXT,
        completed_at TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `)
  }
  ```

- [ ] **Step 2: Reset the local database**

  The schema change won't apply to an existing DB automatically. Delete the local SQLite file so it is recreated on next app launch. In a simulator: Device > Erase All Content and Settings, or uninstall the app.

- [ ] **Step 3: Commit**

  ```bash
  git add src/utils/sqlite/client.ts
  git commit -m "feat: add completed_at column to onboarding schema"
  ```

---

### Task 2: Update data layer

**Files:**
- Modify: `src/utils/sqlite/onboarding.ts`

- [ ] **Step 1: Add `completedAt` to `OnboardingStateRow` and the raw row type**

  ```ts
  export type OnboardingStateRow = {
    id: string
    currentStep: string
    answers: Record<string, unknown>
    completedAt: string | null
  }

  type RawRow = {
    id: string
    current_step: string
    answers: string | null
    completed_at: string | null
  }
  ```

- [ ] **Step 2: Map `completed_at` in `getOnboardingState`**

  ```ts
  export async function getOnboardingState(
    db: SQLiteDatabase,
  ): Promise<OnboardingStateRow | null> {
    const row = await db.getFirstAsync<RawRow>(
      'SELECT id, current_step, answers, completed_at FROM user_onboarding_state LIMIT 1',
    )
    if (!row) return null
    let answers: Record<string, unknown> = {}
    try {
      answers = row.answers ? JSON.parse(row.answers) : {}
    } catch {}
    return {
      id: row.id,
      currentStep: row.current_step,
      answers,
      completedAt: row.completed_at,
    }
  }
  ```

- [ ] **Step 3: Add `markOnboardingComplete`**

  ```ts
  export async function markOnboardingComplete(db: SQLiteDatabase): Promise<void> {
    await db.runAsync(
      `UPDATE user_onboarding_state SET completed_at = datetime('now')`,
    )
  }
  ```

- [ ] **Step 4: Export `markOnboardingComplete`**

  Ensure the function appears in the file's exports (it is declared at module scope, so no extra export block needed).

- [ ] **Step 5: Commit**

  ```bash
  git add src/utils/sqlite/onboarding.ts
  git commit -m "feat: add completedAt field and markOnboardingComplete to sqlite layer"
  ```

---

### Task 3: Update the hook

**Files:**
- Modify: `src/hooks/use-onboarding-state.ts`

- [ ] **Step 1: Import `markOnboardingComplete`**

  Add `markOnboardingComplete` to the import from `@/utils/sqlite/onboarding`:

  ```ts
  import {
    clearOnboardingState,
    generateId,
    getOnboardingState,
    markOnboardingComplete,
    upsertOnboardingState,
    type OnboardingStateRow,
  } from '@/utils/sqlite/onboarding'
  ```

- [ ] **Step 2: Expose `completedAt` and `markComplete` from the hook**

  Replace the return statement with:

  ```ts
  const markComplete = useCallback(async () => {
    try {
      await markOnboardingComplete(db)
      setState((prev) => (prev ? { ...prev, completedAt: new Date().toISOString() } : prev))
    } catch (e) {
      console.error('[sqlite] Failed to mark onboarding complete', e)
    }
  }, [db])

  return {
    state: state ?? null,
    isLoading: state === undefined,
    error,
    completedAt: state?.completedAt ?? null,
    saveState,
    clearState,
    markComplete,
  }
  ```

- [ ] **Step 3: Commit**

  ```bash
  git add src/hooks/use-onboarding-state.ts
  git commit -m "feat: expose completedAt and markComplete from useOnboardingState"
  ```

---

### Task 4: Add `onComplete` prop and "Get Started" button to Wizard

**Files:**
- Modify: `src/components/onboarding/wizard.tsx`

- [ ] **Step 1: Add `onComplete` to `WizardProps`**

  ```ts
  type WizardProps = {
    dimensions: AppDimension[]
    onComplete: () => void
  }
  ```

- [ ] **Step 2: Thread `onComplete` into the component signature**

  ```ts
  export function Wizard({ dimensions, onComplete }: WizardProps) {
  ```

- [ ] **Step 3: Replace the "All done!" screen with a version that has a button**

  Import `Pressable` from `react-native` at the top of the file (add to existing import):

  ```ts
  import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
  ```

  Replace the `currentStep >= steps.length` branch:

  ```tsx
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
        <Pressable onPress={onComplete} style={styles.button}>
          <Text style={styles.buttonText}>Get Started</Text>
        </Pressable>
      </ScrollView>
    )
  }
  ```

  Add styles:

  ```ts
  button: {
    marginTop: Spacing.four,
    backgroundColor: '#000',
    borderRadius: Spacing.two,
    padding: Spacing.three,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  ```

- [ ] **Step 4: Commit**

  ```bash
  git add src/components/onboarding/wizard.tsx
  git commit -m "feat: add onComplete prop and Get Started button to Wizard"
  ```

---

### Task 5: Add onboarding gate to `_layout.tsx`

**Files:**
- Modify: `src/app/_layout.tsx`

The layout currently renders `<AppTabs />` unconditionally. We need to:
1. Call `useOnboardingState` and `useAppConfig` at layout level
2. Render `<Wizard>` when `completedAt` is null, `<AppTabs>` when set

The hooks must be called inside the providers, so we extract a new inner component `AppShell` that sits inside the providers.

- [ ] **Step 1: Rewrite `_layout.tsx`**

  ```tsx
  import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router'
  import { SQLiteProvider } from 'expo-sqlite'
  import { useColorScheme } from 'react-native'
  import { QueryClientProvider } from 'react-query'

  import { AnimatedSplashOverlay } from '@/components/animated-icon'
  import AppTabs from '@/components/app-tabs'
  import { Wizard } from '@/components/onboarding/wizard'
  import { useAppConfig } from '@/hooks/use-app-config'
  import { useOnboardingState } from '@/hooks/use-onboarding-state'
  import { queryClient } from '@/utils/query-client'
  import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'

  function AppShell() {
    const { completedAt, isLoading: stateLoading, markComplete } = useOnboardingState()
    const { data: config, isLoading: configLoading } = useAppConfig()

    if (stateLoading || configLoading || !config) {
      return null
    }

    if (!completedAt) {
      return <Wizard dimensions={config.dimensions} onComplete={markComplete} />
    }

    return <AppTabs />
  }

  export default function TabLayout() {
    const colorScheme = useColorScheme()
    return (
      <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <AnimatedSplashOverlay />
            <AppShell />
          </ThemeProvider>
        </QueryClientProvider>
      </SQLiteProvider>
    )
  }
  ```

- [ ] **Step 2: Commit**

  ```bash
  git add src/app/_layout.tsx
  git commit -m "feat: gate app behind onboarding wizard in _layout"
  ```

---

### Task 6: Cleanup

**Files:**
- Modify: `src/components/app-tabs.tsx`
- Delete: `src/app/onboarding.tsx`

- [ ] **Step 1: Remove the onboarding trigger from `app-tabs.tsx`**

  Delete the entire `<NativeTabs.Trigger name="onboarding">` block (lines 31–37 in the current file). Result:

  ```tsx
  import { NativeTabs } from 'expo-router/unstable-native-tabs'
  import { useColorScheme } from 'react-native'

  import { Colors } from '@/constants/theme'

  export default function AppTabs() {
    const scheme = useColorScheme()
    const colors = Colors[scheme === 'unspecified' ? 'light' : scheme]

    return (
      <NativeTabs
        backgroundColor={colors.background}
        indicatorColor={colors.backgroundElement}
        labelStyle={{ selected: { color: colors.text } }}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={require('@/assets/images/tabIcons/home.png')}
            renderingMode="template"
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="explore">
          <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={require('@/assets/images/tabIcons/explore.png')}
            renderingMode="template"
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    )
  }
  ```

- [ ] **Step 2: Delete `src/app/onboarding.tsx`**

  ```bash
  rm src/app/onboarding.tsx
  ```

- [ ] **Step 3: Commit**

  ```bash
  git add src/components/app-tabs.tsx
  git rm src/app/onboarding.tsx
  git commit -m "chore: remove onboarding tab and screen"
  ```
