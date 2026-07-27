# Main App Tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the two default Expo tabs with Today / Programs / Profile, build the Today screen with live Sanity + stubbed user-progress data, add Program and Action Sanity schemas, and wire up React Query throughout.

**Architecture:** Sanity holds all program and action content fetched via GROQ + React Query. User progress is provided by a Supabase stub (`utils/supabase/api/user-progress.ts`) returning hardcoded data in the same shape Supabase will later return — swapping Supabase in means replacing that one function body. The tab structure uses `expo-router/unstable-native-tabs` with three new screen files.

**Tech Stack:** Expo Router (unstable-native-tabs), React Query v3, Sanity v3 (GROQ), NativeWind v4, TypeScript, Bun

---

## File Map

### studio-gp (new)
- `schemaTypes/program/program.ts` — Program document schema
- `schemaTypes/program/index.ts` — exports `programSchemaTypes`
- `schemaTypes/action/action.ts` — Action document schema
- `schemaTypes/action/index.ts` — exports `actionSchemaTypes`

### studio-gp (modified)
- `schemaTypes/index.ts` — add program + action schema types

### good-partner (new)
- `src/utils/sanity/types/program.ts` — `Program`, `ProgramWeek` types
- `src/utils/sanity/types/action.ts` — `Action` type
- `src/utils/supabase/types/user-progress.ts` — `UserProgress` type
- `src/utils/sanity/queries/programs.ts` — GROQ query for all programs
- `src/utils/sanity/queries/action.ts` — GROQ query for single action by `_id`
- `src/utils/sanity/api/programs.ts` — `fetchPrograms` + query key
- `src/utils/sanity/api/action.ts` — `fetchAction` + query key factory
- `src/utils/supabase/api/user-progress.ts` — stub fetcher (hardcoded → Supabase)
- `src/hooks/use-programs.ts` — `usePrograms()`
- `src/hooks/use-action.ts` — `useAction(id)`
- `src/hooks/use-user-progress.ts` — `useUserProgress()`
- `src/app/today.tsx` — Today screen
- `src/app/programs.tsx` — Programs screen
- `src/app/profile.tsx` — Profile placeholder

### good-partner (modified)
- `src/components/app-tabs.tsx` — 3 tabs: today, programs, profile

### good-partner (deleted)
- `src/app/index.tsx`
- `src/app/explore.tsx`
- `src/components/app-tabs.web.tsx`

---

## Task 1: Sanity — Program schema

**Files:**
- Create: `studio-gp/schemaTypes/program/program.ts`
- Create: `studio-gp/schemaTypes/program/index.ts`

- [ ] **Step 1: Create `studio-gp/schemaTypes/program/program.ts`**

```ts
import {defineField, defineType} from 'sanity'

const DIMENSIONS = [
  'connection',
  'communication',
  'intimacy',
  'trust',
  'growth',
  'fun',
] as const

export const program = defineType({
  name: 'program',
  title: 'Program',
  type: 'document',
  fields: [
    defineField({
      name: 'programId',
      title: 'Program ID',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(1).max(8),
    }),
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'primaryDimension',
      title: 'Primary Dimension',
      type: 'string',
      options: {list: DIMENSIONS.map((d) => ({title: d, value: d}))},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'supportingDimension',
      title: 'Supporting Dimension',
      type: 'string',
      options: {list: DIMENSIONS.map((d) => ({title: d, value: d}))},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'eligibilityCriteria',
      title: 'Eligibility Criteria',
      description: 'Relationship states required to access this program',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({
      name: 'unlockCondition',
      title: 'Unlock Condition',
      description: 'e.g. "Available from start" or "Requires 2 completed programs"',
      type: 'string',
    }),
    defineField({
      name: 'weeks',
      title: 'Weeks',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'weekNumber', title: 'Week Number', type: 'number'}),
            defineField({name: 'theme', title: 'Theme', type: 'string'}),
            defineField({name: 'primaryFocus', title: 'Primary Focus', type: 'string'}),
            defineField({name: 'supportingFocus', title: 'Supporting Focus', type: 'string'}),
            defineField({
              name: 'intensityTarget',
              title: 'Intensity Target',
              type: 'string',
              options: {list: ['easy', 'moderate', 'vulnerable']},
            }),
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'name', subtitle: 'programId'},
    prepare: ({title, subtitle}) => ({title, subtitle: `Program ${subtitle}`}),
  },
})
```

- [ ] **Step 2: Create `studio-gp/schemaTypes/program/index.ts`**

```ts
import {program} from './program'

export const programSchemaTypes = [program]
```

- [ ] **Step 3: Verify TypeScript compiles in studio-gp**

```bash
cd /Users/calumerskine/dev/apps/gp/studio-gp && bunx tsc --noEmit
```
Expected: no errors

---

## Task 2: Sanity — Action schema

**Files:**
- Create: `studio-gp/schemaTypes/action/action.ts`
- Create: `studio-gp/schemaTypes/action/index.ts`
- Modify: `studio-gp/schemaTypes/index.ts`

- [ ] **Step 1: Create `studio-gp/schemaTypes/action/action.ts`**

```ts
import {defineField, defineType} from 'sanity'

export const action = defineType({
  name: 'action',
  title: 'Action',
  type: 'document',
  fields: [
    defineField({
      name: 'actionId',
      title: 'Action ID',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'text',
      title: 'Text',
      description: 'The explicit task instruction, e.g. "Six second kiss"',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'rationale',
      title: 'Rationale / Framing',
      description: 'Context explaining why this action matters',
      type: 'text',
    }),
    defineField({
      name: 'primaryDimensionTag',
      title: 'Primary Dimension',
      type: 'string',
      options: {
        list: ['connection', 'communication', 'intimacy', 'trust', 'growth', 'fun'],
      },
    }),
    defineField({
      name: 'livingSituationTag',
      title: 'Living Situation',
      type: 'string',
      options: {list: ['cohabitants', 'separated', 'ldr', 'all']},
    }),
    defineField({
      name: 'relationshipStateTag',
      title: 'Relationship State',
      type: 'string',
      options: {list: ['healthy', 'tension', 'crisis', 'all']},
    }),
    defineField({
      name: 'momentTag',
      title: 'Moment',
      type: 'string',
      options: {list: ['solo', 'presence', 'conversation', 'all']},
    }),
    defineField({
      name: 'intensityLevel',
      title: 'Intensity Level',
      type: 'string',
      options: {list: ['easy', 'moderate', 'vulnerable']},
    }),
  ],
  preview: {
    select: {title: 'text', subtitle: 'primaryDimensionTag'},
    prepare: ({title, subtitle}) => ({title, subtitle}),
  },
})
```

- [ ] **Step 2: Create `studio-gp/schemaTypes/action/index.ts`**

```ts
import {action} from './action'

export const actionSchemaTypes = [action]
```

- [ ] **Step 3: Update `studio-gp/schemaTypes/index.ts`**

```ts
import {appConfigSchemaTypes} from './appConfig'
import {onboardingSchemaTypes} from './onboarding'
import {programSchemaTypes} from './program'
import {actionSchemaTypes} from './action'

export const schemaTypes = [
  ...appConfigSchemaTypes,
  ...onboardingSchemaTypes,
  ...programSchemaTypes,
  ...actionSchemaTypes,
]
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/studio-gp && bunx tsc --noEmit
```
Expected: no errors

- [ ] **Step 5: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp && git add studio-gp/schemaTypes/program studio-gp/schemaTypes/action studio-gp/schemaTypes/index.ts && git commit -m "feat: add Program and Action Sanity schemas"
```

---

## Task 3: TypeScript types (good-partner)

**Files:**
- Create: `good-partner/src/utils/sanity/types/program.ts`
- Create: `good-partner/src/utils/sanity/types/action.ts`
- Create: `good-partner/src/utils/supabase/types/user-progress.ts`

- [ ] **Step 1: Create `good-partner/src/utils/sanity/types/program.ts`**

```ts
export type ProgramWeek = {
  weekNumber: number
  theme: string
  primaryFocus: string
  supportingFocus: string
  intensityTarget: 'easy' | 'moderate' | 'vulnerable'
}

export type Program = {
  _id: string
  programId: number
  name: string
  primaryDimension: string
  supportingDimension: string
  eligibilityCriteria: string[]
  unlockCondition: string
  weeks: ProgramWeek[]
}
```

- [ ] **Step 2: Create `good-partner/src/utils/sanity/types/action.ts`**

```ts
export type Action = {
  _id: string
  actionId: string
  text: string
  rationale: string
  primaryDimensionTag: string
  livingSituationTag: 'cohabitants' | 'separated' | 'ldr' | 'all'
  relationshipStateTag: 'healthy' | 'tension' | 'crisis' | 'all'
  momentTag: 'solo' | 'presence' | 'conversation' | 'all'
  intensityLevel: 'easy' | 'moderate' | 'vulnerable'
}
```

- [ ] **Step 3: Create `good-partner/src/utils/supabase/types/user-progress.ts`**

First create the directory: `mkdir -p good-partner/src/utils/supabase/types`

```ts
export type UserProgress = {
  programId: number
  programName: string
  currentWeek: number
  weekTheme: string
  completedActions: number
  totalActions: number
  todayActionId: string
}
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx tsc --noEmit
```
Expected: no errors

---

## Task 4: GROQ queries and Sanity API fetchers

**Files:**
- Create: `good-partner/src/utils/sanity/queries/programs.ts`
- Create: `good-partner/src/utils/sanity/queries/action.ts`
- Create: `good-partner/src/utils/sanity/api/programs.ts`
- Create: `good-partner/src/utils/sanity/api/action.ts`

- [ ] **Step 1: Create `good-partner/src/utils/sanity/queries/programs.ts`**

```ts
export const programsQuery = `*[_type == "program"] | order(programId asc) {
  _id,
  programId,
  name,
  primaryDimension,
  supportingDimension,
  eligibilityCriteria,
  unlockCondition,
  weeks[] {
    weekNumber,
    theme,
    primaryFocus,
    supportingFocus,
    intensityTarget
  }
}`
```

- [ ] **Step 2: Create `good-partner/src/utils/sanity/queries/action.ts`**

```ts
export const actionQuery = `*[_type == "action" && _id == $id][0] {
  _id,
  actionId,
  text,
  rationale,
  primaryDimensionTag,
  livingSituationTag,
  relationshipStateTag,
  momentTag,
  intensityLevel
}`
```

- [ ] **Step 3: Create `good-partner/src/utils/sanity/api/programs.ts`**

```ts
import { client } from '@/utils/sanity/client'
import { programsQuery } from '@/utils/sanity/queries/programs'
import type { Program } from '@/utils/sanity/types/program'

export const programsQueryKey = ['programs'] as const

export async function fetchPrograms(): Promise<Program[]> {
  return client.fetch<Program[]>(programsQuery)
}
```

- [ ] **Step 4: Create `good-partner/src/utils/sanity/api/action.ts`**

```ts
import { client } from '@/utils/sanity/client'
import { actionQuery } from '@/utils/sanity/queries/action'
import type { Action } from '@/utils/sanity/types/action'

export const actionQueryKey = (id: string) => ['action', id] as const

export async function fetchAction(id: string): Promise<Action | null> {
  return client.fetch<Action | null>(actionQuery, { id })
}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx tsc --noEmit
```
Expected: no errors

---

## Task 5: Supabase user progress stub

**Files:**
- Create: `good-partner/src/utils/supabase/api/user-progress.ts`
- Create: `good-partner/src/hooks/use-user-progress.ts`

- [ ] **Step 1: Create `good-partner/src/utils/supabase/api/user-progress.ts`**

First create the directory: `mkdir -p good-partner/src/utils/supabase/api`

```ts
import type { UserProgress } from '@/utils/supabase/types/user-progress'

export const userProgressQueryKey = ['user-progress'] as const

// TODO: replace with Supabase client call once account creation is wired up
export async function fetchUserProgress(): Promise<UserProgress> {
  return {
    programId: 1,
    programName: 'Showing up fully',
    currentWeek: 1,
    weekTheme: 'Daily Anchors',
    completedActions: 3,
    totalActions: 20,
    todayActionId: 'placeholder-action-id',
  }
}
```

- [ ] **Step 2: Create `good-partner/src/hooks/use-user-progress.ts`**

```ts
import { useQuery } from 'react-query'
import { userProgressQueryKey, fetchUserProgress } from '@/utils/supabase/api/user-progress'

export function useUserProgress() {
  return useQuery(userProgressQueryKey, fetchUserProgress)
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx tsc --noEmit
```
Expected: no errors

---

## Task 6: Programs and Action React Query hooks

**Files:**
- Create: `good-partner/src/hooks/use-programs.ts`
- Create: `good-partner/src/hooks/use-action.ts`

- [ ] **Step 1: Create `good-partner/src/hooks/use-programs.ts`**

```ts
import { useQuery } from 'react-query'
import { programsQueryKey, fetchPrograms } from '@/utils/sanity/api/programs'

export function usePrograms() {
  return useQuery(programsQueryKey, fetchPrograms)
}
```

- [ ] **Step 2: Create `good-partner/src/hooks/use-action.ts`**

```ts
import { useQuery } from 'react-query'
import { actionQueryKey, fetchAction } from '@/utils/sanity/api/action'

export function useAction(id: string | undefined) {
  return useQuery(
    actionQueryKey(id ?? ''),
    () => fetchAction(id!),
    { enabled: !!id }
  )
}
```

`enabled: !!id` prevents the query from firing while `useUserProgress` is still loading or when `todayActionId` is undefined.

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx tsc --noEmit
```
Expected: no errors

- [ ] **Step 4: Commit data layer**

```bash
cd /Users/calumerskine/dev/apps/gp && git add good-partner/src/utils good-partner/src/hooks && git commit -m "feat: add Program, Action, and UserProgress data layer with Supabase stub"
```

---

## Task 7: Tab restructure

**Files:**
- Delete: `good-partner/src/app/index.tsx`
- Delete: `good-partner/src/app/explore.tsx`
- Delete: `good-partner/src/components/app-tabs.web.tsx`
- Modify: `good-partner/src/components/app-tabs.tsx`
- Create: `good-partner/src/app/today.tsx` (placeholder)
- Create: `good-partner/src/app/programs.tsx` (placeholder)
- Create: `good-partner/src/app/profile.tsx` (placeholder)

- [ ] **Step 1: Delete old screens and web tabs**

```bash
rm good-partner/src/app/index.tsx good-partner/src/app/explore.tsx good-partner/src/components/app-tabs.web.tsx
```

- [ ] **Step 2: Replace `good-partner/src/components/app-tabs.tsx`**

```tsx
import { NativeTabs } from 'expo-router/unstable-native-tabs'
import { useSchemeColors } from '@/hooks/use-scheme-colors'

export default function AppTabs() {
  const colors = useSchemeColors()

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}>
      <NativeTabs.Trigger name="today">
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="programs">
        <NativeTabs.Trigger.Label>Programs</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
```

- [ ] **Step 3: Create placeholder `good-partner/src/app/today.tsx`**

```tsx
import { ThemedView } from '@/components/themed-view'
import { ThemedText } from '@/components/themed-text'
import { StyleSheet } from 'react-native'

export default function TodayScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">Today</ThemedText>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
```

- [ ] **Step 4: Create placeholder `good-partner/src/app/programs.tsx`**

```tsx
import { ThemedView } from '@/components/themed-view'
import { ThemedText } from '@/components/themed-text'
import { StyleSheet } from 'react-native'

export default function ProgramsScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">Programs</ThemedText>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
```

- [ ] **Step 5: Create `good-partner/src/app/profile.tsx`**

```tsx
import { ThemedView } from '@/components/themed-view'
import { ThemedText } from '@/components/themed-text'
import { StyleSheet } from 'react-native'

export default function ProfileScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">Profile coming soon</ThemedText>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
```

- [ ] **Step 6: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx tsc --noEmit
```
Expected: no errors

- [ ] **Step 7: Start the dev server and verify 3 tabs appear**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx expo start
```

Open on a simulator or device. Verify three tabs show: Today, Programs, Profile. Each tab shows its placeholder text. No crashes.

- [ ] **Step 8: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp && git add good-partner/src/app good-partner/src/components/app-tabs.tsx && git commit -m "feat: replace default tabs with Today, Programs, Profile"
```

---

## Task 8: Today screen

**Files:**
- Modify: `good-partner/src/app/today.tsx`

- [ ] **Step 1: Replace `good-partner/src/app/today.tsx` with full implementation**

```tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { useAction } from '@/hooks/use-action'
import { useUserProgress } from '@/hooks/use-user-progress'
import { BottomTabInset, MaxContentWidth } from '@/constants/theme'

export default function TodayScreen() {
  const { data: progress, isLoading: progressLoading } = useUserProgress()
  const { data: action, isLoading: actionLoading } = useAction(progress?.todayActionId)
  const isLoading = progressLoading || actionLoading

  if (isLoading) {
    return (
      <ThemedView style={styles.fill}>
        <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
          Loading…
        </ThemedText>
      </ThemedView>
    )
  }

  if (!progress) {
    return (
      <ThemedView style={styles.fill}>
        <ThemedText type="small">Failed to load your progress</ThemedText>
      </ThemedView>
    )
  }

  const progressPercent =
    progress.totalActions > 0 ? progress.completedActions / progress.totalActions : 0

  return (
    <ScrollView className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SafeAreaView>
        <View style={styles.content}>

          {/* Week header */}
          <View style={styles.header}>
            <ThemedText type="subtitle">
              Week {progress.currentWeek}: {progress.weekTheme}
            </ThemedText>
            <ThemedText className="text-content-muted dark:text-content-muted-dark">
              {progress.programName}
            </ThemedText>
          </View>

          {/* Progress bar */}
          <View style={styles.progressSection}>
            <View
              style={styles.progressTrack}
              className="bg-canvas-subtle dark:bg-canvas-subtle-dark"
            >
              <View
                style={[styles.progressFill, { width: `${progressPercent * 100}%` }]}
                className="bg-primary dark:bg-primary-dark"
              />
            </View>
            <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
              {progress.completedActions}/{progress.totalActions}
            </ThemedText>
          </View>

          {/* Action card */}
          {action ? (
            <ThemedView type="backgroundElement" style={styles.actionCard}>
              <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                Today's action
              </ThemedText>
              <ThemedText type="subtitle">{action.text}</ThemedText>
              <ThemedText>{action.rationale}</ThemedText>
              <Pressable
                style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                className="bg-primary dark:bg-primary-dark rounded-xl"
                // TODO: wire to Supabase to record action completion
                onPress={() => {}}
              >
                <ThemedText type="button" className="text-canvas dark:text-canvas-dark">
                  Mark as complete
                </ThemedText>
              </Pressable>
            </ThemedView>
          ) : (
            <ThemedView type="backgroundElement" style={styles.actionCard}>
              <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                No action available — seed an action document in Sanity to see it here
              </ThemedText>
            </ThemedView>
          )}

        </View>
      </SafeAreaView>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: BottomTabInset + 24,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
    gap: 24,
  },
  header: {
    gap: 4,
  },
  progressSection: {
    gap: 8,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  actionCard: {
    borderRadius: 20,
    padding: 24,
    gap: 12,
  },
  cta: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: 'transparent',
  },
  ctaPressed: {
    opacity: 0.7,
  },
})
```

The Pressable uses `className` for background and border-radius. In `styles.cta` the `backgroundColor` and `borderRadius` are intentionally omitted — they come from the NativeWind className on the Pressable.

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx tsc --noEmit
```
Expected: no errors

- [ ] **Step 3: Visually verify in simulator**

Open the app. On the Today tab you should see:
- "Week 1: Daily Anchors" heading with "Showing up fully" subtitle
- Progress bar at 15% (3/20) with "3/20" label
- Action card reading "No action available — seed an action document in Sanity to see it here" (until a real action is seeded)

- [ ] **Step 4: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp && git add good-partner/src/app/today.tsx && git commit -m "feat: build Today screen with week header, progress bar, and action card"
```

---

## Task 9: Programs screen

**Files:**
- Modify: `good-partner/src/app/programs.tsx`

- [ ] **Step 1: Replace `good-partner/src/app/programs.tsx` with full implementation**

```tsx
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { usePrograms } from '@/hooks/use-programs'
import { useUserProgress } from '@/hooks/use-user-progress'
import { BottomTabInset, MaxContentWidth } from '@/constants/theme'
import type { Program } from '@/utils/sanity/types/program'

function ProgramCard({ program, isUnlocked }: { program: Program; isUnlocked: boolean }) {
  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.card, !isUnlocked && styles.cardLocked]}
    >
      <View style={styles.cardHeader}>
        <ThemedText type="smallBold" style={styles.cardName}>
          {program.name}
        </ThemedText>
        {!isUnlocked && (
          <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
            Locked
          </ThemedText>
        )}
      </View>
      <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
        {program.primaryDimension}
      </ThemedText>
    </ThemedView>
  )
}

export default function ProgramsScreen() {
  const { data: programs, isLoading } = usePrograms()
  const { data: progress } = useUserProgress()

  if (isLoading) {
    return (
      <ThemedView style={styles.fill}>
        <ThemedText type="small">Loading programs…</ThemedText>
      </ThemedView>
    )
  }

  return (
    <ScrollView className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SafeAreaView>
        <View style={styles.content}>
          <ThemedText type="subtitle">Programs</ThemedText>
          {programs?.map((program) => {
            const isUnlocked =
              program.programId === 1 || program.programId === progress?.programId
            return (
              <ProgramCard key={program._id} program={program} isUnlocked={isUnlocked} />
            )
          })}
          {!programs?.length && (
            <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
              No programs found — add program documents in Sanity Studio
            </ThemedText>
          )}
        </View>
      </SafeAreaView>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: BottomTabInset + 24,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
    gap: 12,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    gap: 6,
  },
  cardLocked: {
    opacity: 0.4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    flex: 1,
  },
})
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && bunx tsc --noEmit
```
Expected: no errors

- [ ] **Step 3: Visually verify in simulator**

On the Programs tab: program 1 shows unlocked, all others locked (until Sanity has real data — with no data you see the empty state message).

- [ ] **Step 4: Final commit**

```bash
cd /Users/calumerskine/dev/apps/gp && git add good-partner/src/app/programs.tsx && git commit -m "feat: build Programs screen with lock/unlock states"
```
