# Onboarding Gate Design

**Date:** 2026-05-18  
**Status:** Approved

## Goal

Replace the onboarding tab with an initial app flow gate. On launch, the app checks SQLite for a `completed_at` timestamp. If absent, the user sees the onboarding wizard. On completing onboarding and tapping "Get Started", `completed_at` is written and the app transitions to the main tab UI.

---

## 1. SQLite Schema

Add `completed_at TEXT` to `user_onboarding_state` in `src/utils/sqlite/client.ts`:

```sql
CREATE TABLE IF NOT EXISTS user_onboarding_state (
  id TEXT PRIMARY KEY,
  current_step TEXT NOT NULL,
  answers TEXT,
  completed_at TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

No migration versioning — edit the schema directly and reset the local DB.

---

## 2. Data Layer (`src/utils/sqlite/onboarding.ts`)

- `OnboardingStateRow` gains `completedAt: string | null`
- `getOnboardingState` maps `completed_at` → `completedAt` in the returned row
- New function `markOnboardingComplete(db)`: sets `completed_at = datetime('now')` on the single row

`upsertOnboardingState` is unchanged.

---

## 3. Hook (`src/hooks/use-onboarding-state.ts`)

- Expose `completedAt: string | null` from the hook (derived from `state.completedAt`)
- Add `markComplete` callback that calls `markOnboardingComplete(db)` and updates local state

---

## 4. Wizard (`src/components/onboarding/wizard.tsx`)

- Accept new `onComplete: () => void` prop
- The "All Done!" screen gains a "Get Started" button that calls `onComplete`

---

## 5. Layout Gate (`src/app/_layout.tsx`)

- Call `useOnboardingState` and `useAppConfig` inside the layout
- While either is loading: render nothing extra (splash overlay already covers this)
- If `completedAt` is null: render `<OnboardingScreen dimensions={config.dimensions} onComplete={markComplete} />`
- If `completedAt` is set: render `<AppTabs />`
- `onComplete` calls `markComplete` from the hook, which updates state and causes the layout to re-render with `<AppTabs />`

---

## 6. Cleanup

- Remove the `onboarding` trigger from `src/components/app-tabs.tsx`
- Delete `src/app/onboarding.tsx`

---

## Data Flow

```
App launch
  └─ SQLiteProvider + QueryClientProvider init
       └─ _layout reads completedAt + appConfig
            ├─ completedAt null → <Wizard onComplete={markComplete} />
            │     └─ user completes wizard → taps "Get Started"
            │           └─ markOnboardingComplete(db) → completedAt set
            │                 └─ _layout re-renders → <AppTabs />
            └─ completedAt set → <AppTabs />
```

---

## Out of Scope

- Account creation / cloud sync (future: replace `markOnboardingComplete` with a cloud call that also writes `completed_at` on success)
- Re-triggering onboarding (no reset flow in this spec)
