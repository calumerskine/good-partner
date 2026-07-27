# Main App Tabs — Design Spec

**Date:** 2026-05-19  
**Scope:** Replace default tabs with Today / Programs / Profile; build Today screen; Sanity schemas for Program and Action; React Query data layer; Supabase-ready user progress placeholder.

---

## 1. Tab Structure

Replace the two default Expo tabs (`index.tsx`, `explore.tsx`) with three tabs:

| Tab | File | Description |
|-----|------|-------------|
| Today | `src/app/today.tsx` | Main daily screen |
| Programs | `src/app/programs.tsx` | All 8 programs, locked/unlocked |
| Profile | `src/app/profile.tsx` | Placeholder |

- `src/components/app-tabs.tsx` updated to 3 `NativeTabs.Trigger` entries: Today, Programs, Profile
- `src/components/app-tabs.web.tsx` **deleted** (web version removed entirely)
- Icons: label-only for now; PNG assets to be added later (likely Lucide-sourced)
- `src/app/index.tsx` and `src/app/explore.tsx` deleted

---

## 2. Sanity Schemas (studio-gp)

### 2a. Program (`studio-gp/schemaTypes/program/program.ts`)

Fields:
- `programId` — number (1–8), unique identifier
- `name` — string (e.g. "Showing up fully")
- `primaryDimension` — string, enum of 6 core dimensions
- `supportingDimension` — string, enum of 6 core dimensions
- `eligibilityCriteria` — array of strings (valid relationship states: Thriving, Drifting, etc.)
- `unlockCondition` — string description (e.g. "Available from start", "Requires 2 completed programs")
- `weeks` — array of 4 objects:
  - `weekNumber` — number (1–4)
  - `theme` — string
  - `primaryFocus` — string (dimension)
  - `supportingFocus` — string (dimension)
  - `intensityTarget` — string enum: `easy | moderate | vulnerable`

### 2b. Action (`studio-gp/schemaTypes/action/action.ts`)

Fields:
- `actionId` — string, unique identifier
- `text` — text, the explicit task instruction
- `rationale` — text, context explaining why it matters
- `primaryDimensionTag` — string, dimension this action exercises
- `livingSituationTag` — string enum: `cohabitants | separated | ldr | all`
- `relationshipStateTag` — string enum: `healthy | tension | crisis | all`
- `momentTag` — string enum: `solo | presence | conversation | all`
- `intensityLevel` — string enum: `easy | moderate | vulnerable`

Both schema types exported via `studio-gp/schemaTypes/index.ts`.

---

## 3. Data Layer (good-partner)

### 3a. TypeScript Types

`src/utils/sanity/types/program.ts`:
```ts
type ProgramWeek = {
  weekNumber: number
  theme: string
  primaryFocus: string
  supportingFocus: string
  intensityTarget: 'easy' | 'moderate' | 'vulnerable'
}

type Program = {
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

`src/utils/sanity/types/action.ts`:
```ts
type Action = {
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

### 3b. GROQ Queries

`src/utils/sanity/queries/programs.ts` — fetch all programs ordered by `programId`  
`src/utils/sanity/queries/action.ts` — fetch single action by `_id`

### 3c. API Fetchers

`src/utils/sanity/api/programs.ts`:
- `programsQueryKey = ['programs']`
- `fetchPrograms(): Promise<Program[]>`

`src/utils/sanity/api/action.ts`:
- `actionQueryKey = (id: string) => ['action', id]`
- `fetchAction(id: string): Promise<Action | null>`

### 3d. React Query Hooks

`src/hooks/use-programs.ts` — `usePrograms()` wraps `fetchPrograms`  
`src/hooks/use-action.ts` — `useAction(id: string | undefined)` wraps `fetchAction`, enabled only when `id` is truthy. The stub `todayActionId` ("placeholder-action-id") will not resolve to a real Sanity document until a real action is seeded; the hook handles null returns gracefully.

---

## 4. User Progress Placeholder

### 4a. Shape

```ts
// src/utils/supabase/types/user-progress.ts
type UserProgress = {
  programId: number
  programName: string
  currentWeek: number
  weekTheme: string
  completedActions: number
  totalActions: number
  todayActionId: string  // Sanity _id of today's action
}
```

### 4b. Stub Fetcher

`src/utils/supabase/api/user-progress.ts`:
- Exports `userProgressQueryKey = ['user-progress']`
- Exports `fetchUserProgress(): Promise<UserProgress>` returning hardcoded data
- Marked with `// TODO: replace with Supabase client call` comment

Hardcoded stub values:
```
programId: 1, programName: "Showing up fully",
currentWeek: 1, weekTheme: "Daily Anchors",
completedActions: 3, totalActions: 20,
todayActionId: "placeholder-action-id"
```

### 4c. Hook

`src/hooks/use-user-progress.ts` — `useUserProgress()` wraps the stub fetcher via React Query

---

## 5. Today Screen (`src/app/today.tsx`)

Data dependencies: `useUserProgress()` + `useAction(progress.todayActionId)`

Layout (vertical `ScrollView`, safe area aware):

1. **Week header**
   - Large text: `Week {currentWeek}: {weekTheme}`
   - Subtext: program name

2. **Progress bar**
   - Filled track bar, width proportional to `completedActions / totalActions`
   - Label: `{completedActions}/{totalActions}`

3. **Today's action card**
   - Label: "Today's action"
   - Title: `action.text` (bold)
   - Body: `action.rationale`
   - CTA button: "Mark as complete" — no-op handler for now, `// TODO: wire to Supabase`

4. **Loading states**
   - While either query is loading: show a simple loading indicator
   - Error state: brief error message

Styling follows existing patterns: NativeWind utility classes, `ThemedText`, `ThemedView`, `useSchemeColors`.

---

## 6. Programs Screen (`src/app/programs.tsx`)

Data: `usePrograms()` + `useUserProgress()` (for active program ID)

Layout: `ScrollView` with a list of 8 program cards.

Each card shows:
- Program name
- Primary dimension
- Locked/unlocked state

Unlock logic (client-side):
- Program 1 is always unlocked
- The user's active program (`progress.programId`) is unlocked
- All others are locked: reduced opacity (0.4), lock label shown

Tapping a locked card: no-op. Tapping active/unlocked: no-op for now.

---

## 7. Profile Screen (`src/app/profile.tsx`)

Single centred placeholder view: "Profile coming soon."

---

## 8. File Deletions

- `src/app/index.tsx` — deleted
- `src/app/explore.tsx` — deleted
- `src/components/app-tabs.web.tsx` — deleted
