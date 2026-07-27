# Supabase Schema Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create Supabase migrations, seed data, and app-side client so the Good Partner app has a working database layer for user profiles, program enrollments, and action completions.

**Architecture:** Three migrations create the tables (profiles → user_programs → user_action_completions) with RLS and a profile auto-creation trigger. A seed file provides realistic local dev data. The app gets a Supabase client and a real `fetchUserProgress` implementation that replaces the current mock.

**Tech Stack:** Supabase CLI, PostgreSQL, `@supabase/supabase-js`, Expo/React Native, TypeScript

---

## File Map

| Action | Path |
|---|---|
| Create | `supabase/migrations/20260521000001_create_profiles.sql` |
| Create | `supabase/migrations/20260521000002_create_user_programs.sql` |
| Create | `supabase/migrations/20260521000003_create_user_action_completions.sql` |
| Create | `supabase/seed.sql` |
| Create | `good-partner/src/utils/supabase/client.ts` |
| Create | `good-partner/src/utils/supabase/types/database.ts` |
| Modify | `good-partner/src/utils/supabase/types/user-progress.ts` |
| Modify | `good-partner/src/utils/supabase/api/user-progress.ts` |
| Create | `good-partner/.env.local` (not committed) |

---

### Task 1: Migration 001 — profiles table

**Files:**
- Create: `supabase/migrations/20260521000001_create_profiles.sql`

- [ ] **Step 1: Create the migration file**

```sql
-- supabase/migrations/20260521000001_create_profiles.sql

create table public.profiles (
  id                       uuid primary key references auth.users(id) on delete cascade,
  living_situation         text check (living_situation in ('cohabitants', 'separated', 'ldr')),
  relationship_state       text check (relationship_state in ('healthy', 'tension', 'crisis')),
  dimension_scores         jsonb,
  onboarding_completed_at  timestamptz,
  subscription_status      text not null default 'free'
                             check (subscription_status in ('free', 'trial', 'paid', 'cancelled')),
  subscription_expires_at  timestamptz,
  created_at               timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "users can read own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "users can update own profile"
  on public.profiles for update
  using (id = auth.uid());

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

- [ ] **Step 2: Run DB reset to verify migration applies**

From the repo root (where `supabase/` lives):
```bash
supabase db reset
```
Expected: migration runs without error, output includes `Applying migration 20260521000001_create_profiles.sql`

- [ ] **Step 3: Verify table exists**

```bash
supabase db diff --use-migra
```
Expected: no diff (schema matches migrations)

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20260521000001_create_profiles.sql
git commit -m "feat(db): add profiles table with RLS and auth trigger"
```

---

### Task 2: Migration 002 — user_programs table

**Files:**
- Create: `supabase/migrations/20260521000002_create_user_programs.sql`

- [ ] **Step 1: Create the migration file**

```sql
-- supabase/migrations/20260521000002_create_user_programs.sql

create table public.user_programs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  program_id   smallint not null,
  program_name text not null,
  week_theme   text,
  current_day  smallint not null default 1,
  total_days   smallint not null default 28,
  status       text not null default 'active'
                 check (status in ('active', 'completed', 'abandoned')),
  enrolled_at  timestamptz not null default now(),
  completed_at timestamptz
);

-- Enforce one active enrollment per user
create unique index user_programs_one_active
  on public.user_programs(user_id)
  where status = 'active';

alter table public.user_programs enable row level security;

create policy "users can read own programs"
  on public.user_programs for select
  using (user_id = auth.uid());

create policy "users can insert own programs"
  on public.user_programs for insert
  with check (user_id = auth.uid());

create policy "users can update own programs"
  on public.user_programs for update
  using (user_id = auth.uid());
```

- [ ] **Step 2: Run DB reset**

```bash
supabase db reset
```
Expected: both migrations apply cleanly

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20260521000002_create_user_programs.sql
git commit -m "feat(db): add user_programs table with RLS"
```

---

### Task 3: Migration 003 — user_action_completions table

**Files:**
- Create: `supabase/migrations/20260521000003_create_user_action_completions.sql`

- [ ] **Step 1: Create the migration file**

```sql
-- supabase/migrations/20260521000003_create_user_action_completions.sql

create table public.user_action_completions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  program_id   smallint not null,
  day_number   smallint not null,
  action_id    text not null,
  completed_at timestamptz not null default now(),

  unique (user_id, program_id, day_number)
);

alter table public.user_action_completions enable row level security;

create policy "users can read own completions"
  on public.user_action_completions for select
  using (user_id = auth.uid());

create policy "users can insert own completions"
  on public.user_action_completions for insert
  with check (user_id = auth.uid());
```

- [ ] **Step 2: Run DB reset**

```bash
supabase db reset
```
Expected: all three migrations apply cleanly

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20260521000003_create_user_action_completions.sql
git commit -m "feat(db): add user_action_completions table with RLS"
```

---

### Task 4: Seed file

**Files:**
- Create: `supabase/seed.sql`

The seed uses a fixed UUID for the test user so it's stable across resets. It inserts directly into `auth.users` (bypassing auth flow) then into each table. The profile insert uses `ON CONFLICT DO NOTHING` because the trigger may have already created the row.

- [ ] **Step 1: Create the seed file**

```sql
-- supabase/seed.sql

-- Test user (local dev only — never commit real credentials)
insert into auth.users (
  id,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  role
) values (
  '00000000-0000-0000-0000-000000000001',
  'test@goodpartner.local',
  crypt('password123', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  false,
  'authenticated'
) on conflict (id) do nothing;

-- Profile (trigger may have already inserted the row)
insert into public.profiles (
  id,
  living_situation,
  relationship_state,
  dimension_scores,
  onboarding_completed_at,
  subscription_status
) values (
  '00000000-0000-0000-0000-000000000001',
  'cohabitants',
  'healthy',
  '{"presence":4,"expression":2,"initiative":3,"resilience":5,"curiosity":4,"reliability":3}',
  now(),
  'free'
) on conflict (id) do update set
  living_situation         = excluded.living_situation,
  relationship_state       = excluded.relationship_state,
  dimension_scores         = excluded.dimension_scores,
  onboarding_completed_at  = excluded.onboarding_completed_at,
  subscription_status      = excluded.subscription_status;

-- Active program enrollment (program 1, day 4 = week 1)
insert into public.user_programs (
  id,
  user_id,
  program_id,
  program_name,
  week_theme,
  current_day,
  total_days,
  status,
  enrolled_at
) values (
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  1,
  'Showing up fully',
  'Daily anchors',
  4,
  28,
  'active',
  now() - interval '3 days'
) on conflict (id) do nothing;

-- Three completed actions (days 1–3)
insert into public.user_action_completions (user_id, program_id, day_number, action_id, completed_at)
values
  ('00000000-0000-0000-0000-000000000001', 1, 1, 'action-morning-check-in',        now() - interval '3 days'),
  ('00000000-0000-0000-0000-000000000001', 1, 2, 'action-express-appreciation',    now() - interval '2 days'),
  ('00000000-0000-0000-0000-000000000001', 1, 3, 'action-acknowledge-their-effort', now() - interval '1 day')
on conflict (user_id, program_id, day_number) do nothing;
```

- [ ] **Step 2: Run DB reset (applies migrations + seed)**

```bash
supabase db reset
```
Expected: "Seeding data supabase/seed.sql" in output, no errors

- [ ] **Step 3: Verify seed data via Supabase Studio**

```bash
supabase status
```
Open Studio URL (default `http://127.0.0.1:54323`) → Table Editor → check `profiles`, `user_programs`, `user_action_completions` each have one row.

- [ ] **Step 4: Commit**

```bash
git add supabase/seed.sql
git commit -m "feat(db): add local dev seed with test user and program enrollment"
```

---

### Task 5: Supabase client in the app

**Files:**
- Create: `good-partner/.env.local`
- Create: `good-partner/src/utils/supabase/client.ts`

- [ ] **Step 1: Install `@supabase/supabase-js`**

From `good-partner/`:
```bash
cd good-partner && bun add @supabase/supabase-js
```
Expected: package added to `package.json` and `bun.lock` updated

- [ ] **Step 2: Create env file for local Supabase**

Create `good-partner/.env.local` (this file must NOT be committed — check `.gitignore` has `*.local`):
```
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=<paste anon key from `supabase status`>
```

To get the anon key:
```bash
supabase status
```
Copy the `anon key` value.

- [ ] **Step 3: Create the client**

```typescript
// good-partner/src/utils/supabase/client.ts
import { createClient } from '@supabase/supabase-js'
import type { Database } from './types/database'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
```

- [ ] **Step 4: Commit**

```bash
git add good-partner/src/utils/supabase/client.ts good-partner/package.json good-partner/bun.lock
git commit -m "feat(app): add Supabase client"
```

---

### Task 6: Database types

**Files:**
- Create: `good-partner/src/utils/supabase/types/database.ts`

This file defines the TypeScript shape of the database so the Supabase client is fully typed. Write it by hand (matches the migrations exactly).

- [ ] **Step 1: Create the types file**

```typescript
// good-partner/src/utils/supabase/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type DimensionScores = {
  presence: number
  expression: number
  initiative: number
  resilience: number
  curiosity: number
  reliability: number
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          living_situation: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state: 'healthy' | 'tension' | 'crisis' | null
          dimension_scores: DimensionScores | null
          onboarding_completed_at: string | null
          subscription_status: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at: string | null
          created_at: string
        }
        Insert: {
          id: string
          living_situation?: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state?: 'healthy' | 'tension' | 'crisis' | null
          dimension_scores?: DimensionScores | null
          onboarding_completed_at?: string | null
          subscription_status?: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at?: string | null
          created_at?: string
        }
        Update: {
          living_situation?: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state?: 'healthy' | 'tension' | 'crisis' | null
          dimension_scores?: DimensionScores | null
          onboarding_completed_at?: string | null
          subscription_status?: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at?: string | null
        }
      }
      user_programs: {
        Row: {
          id: string
          user_id: string
          program_id: number
          program_name: string
          week_theme: string | null
          current_day: number
          total_days: number
          status: 'active' | 'completed' | 'abandoned'
          enrolled_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          program_id: number
          program_name: string
          week_theme?: string | null
          current_day?: number
          total_days?: number
          status?: 'active' | 'completed' | 'abandoned'
          enrolled_at?: string
          completed_at?: string | null
        }
        Update: {
          week_theme?: string | null
          current_day?: number
          status?: 'active' | 'completed' | 'abandoned'
          completed_at?: string | null
        }
      }
      user_action_completions: {
        Row: {
          id: string
          user_id: string
          program_id: number
          day_number: number
          action_id: string
          completed_at: string
        }
        Insert: {
          id?: string
          user_id: string
          program_id: number
          day_number: number
          action_id: string
          completed_at?: string
        }
        Update: never
      }
    }
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add good-partner/src/utils/supabase/types/database.ts
git commit -m "feat(app): add hand-written Supabase database types"
```

---

### Task 7: Replace mocked `fetchUserProgress` with real Supabase query

**Files:**
- Modify: `good-partner/src/utils/supabase/types/user-progress.ts`
- Modify: `good-partner/src/utils/supabase/api/user-progress.ts`

- [ ] **Step 1: Update the UserProgress type**

The `weekTheme` field now comes from `user_programs.week_theme` (nullable until set).

```typescript
// good-partner/src/utils/supabase/types/user-progress.ts
export type UserProgress = {
  programId: number
  programName: string
  currentWeek: number
  weekTheme: string | null
  completedActions: number
  totalActions: number
  todayActionId: string | null  // null until Sanity programs have daily action lists
}
```

- [ ] **Step 2: Replace the mocked fetch with a real Supabase query**

```typescript
// good-partner/src/utils/supabase/api/user-progress.ts
import { supabase } from '@/utils/supabase/client'
import type { UserProgress } from '@/utils/supabase/types/user-progress'

export const userProgressQueryKey = ['user-progress'] as const

export async function fetchUserProgress(): Promise<UserProgress | null> {
  const enrollment = await supabase
    .from('user_programs')
    .select('program_id, program_name, current_day, week_theme, total_days')
    .eq('status', 'active')
    .maybeSingle()

  if (enrollment.error) throw enrollment.error
  if (!enrollment.data) return null

  const { program_id, program_name, current_day, week_theme, total_days } = enrollment.data

  const { count, error: countError } = await supabase
    .from('user_action_completions')
    .select('*', { count: 'exact', head: true })
    .eq('program_id', program_id)

  if (countError) throw countError

  return {
    programId: program_id,
    programName: program_name,
    currentWeek: Math.ceil(current_day / 7),
    weekTheme: week_theme,
    completedActions: count ?? 0,
    totalActions: total_days,
    todayActionId: null,
  }
}
```

- [ ] **Step 3: Update `useUserProgress` hook to handle null**

The hook return type changes since `fetchUserProgress` can now return `null` when no active enrollment exists.

```typescript
// good-partner/src/hooks/use-user-progress.ts
import { useQuery } from 'react-query'
import { userProgressQueryKey, fetchUserProgress } from '@/utils/supabase/api/user-progress'

export function useUserProgress() {
  return useQuery(userProgressQueryKey, fetchUserProgress)
}
```

(No change needed — `useQuery` already types `data` as `UserProgress | null | undefined`.)

- [ ] **Step 4: Commit**

```bash
git add good-partner/src/utils/supabase/types/user-progress.ts good-partner/src/utils/supabase/api/user-progress.ts
git commit -m "feat(app): replace mocked fetchUserProgress with real Supabase query"
```

---

### Task 8: End-to-end verification

- [ ] **Step 1: Reset DB with seed**

```bash
supabase db reset
```
Expected: all migrations + seed apply cleanly

- [ ] **Step 2: Start the app**

```bash
cd good-partner && bun run start
```

- [ ] **Step 3: Verify Today screen**

Open iOS/Android simulator. Expected:
- Today screen shows "Week 1: Daily anchors"
- "Showing up fully" subtitle
- Progress bar shows 3/28
- Action card shows "No action available" (todayActionId is null — expected until Sanity daily actions are added)

- [ ] **Step 4: Verify no TypeScript errors**

```bash
cd good-partner && bunx tsc --noEmit
```
Expected: no errors

---

## Notes

- `todayActionId` returns `null` until Sanity program documents include an ordered daily actions list. This is intentional and tracked in the spec.
- The seed user (`00000000-0000-0000-0000-000000000001`) bypasses Supabase Auth. The RLS policies use `auth.uid()` — to test RLS in Studio, sign in as the test user via the Supabase Auth API.
- When wiring up the onboarding completion flow (separate plan), the `profiles` update and `user_programs` insert should happen in a single Postgres function to keep them atomic.
