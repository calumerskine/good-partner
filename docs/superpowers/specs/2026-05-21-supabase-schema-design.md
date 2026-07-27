# Supabase Schema Design — Good Partner

**Date:** 2026-05-21  
**Status:** Approved

## Context

Good Partner is a single-user relationship coaching Expo app. Content (programs, actions, onboarding copy) lives in Sanity. User state (identity, quiz answers, dimension scores, program progress, action completions) lives in Supabase.

Currently there are no Supabase migrations — only `config.toml`. The `fetchUserProgress` function is mocked with hardcoded data. This spec defines the schema needed to replace that mock with real data.

## Key constraints

- Single user (not dual-partner)
- Programs are 4 weeks × ordered daily actions, pre-defined in Sanity
- "Today's action" is determined by `current_day` on the enrollment — no scheduling logic needed
- Onboarding collects: quiz answers (living situation, relationship state), dimension scores (6 values), then ends at a paywall
- Subscription status must be tracked

## Tables

### `profiles`

One row per auth user. Created automatically via trigger on `auth.users` insert.

```sql
create table profiles (
  id                       uuid primary key references auth.users(id) on delete cascade,
  living_situation         text check (living_situation in ('cohabitants', 'separated', 'ldr')),
  relationship_state       text check (relationship_state in ('healthy', 'tension', 'crisis')),
  dimension_scores         jsonb,        -- { presence: 4, expression: 2, ... } null until onboarding done
  onboarding_completed_at  timestamptz,
  subscription_status      text not null default 'free'
                             check (subscription_status in ('free', 'trial', 'paid', 'cancelled')),
  subscription_expires_at  timestamptz,
  created_at               timestamptz not null default now()
);
```

### `user_programs`

One active program enrollment per user at a time. `program_id` references Sanity's `programId` field (integer 1–8). `program_name` is denormalized from Sanity for display without a round-trip.

```sql
create table user_programs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles(id) on delete cascade,
  program_id   smallint not null,
  program_name text not null,
  current_day  smallint not null default 1,  -- 1-indexed, max 28
  status       text not null default 'active'
                 check (status in ('active', 'completed', 'abandoned')),
  enrolled_at  timestamptz not null default now(),
  completed_at timestamptz
);

-- Only one active enrollment per user
create unique index user_programs_one_active
  on user_programs(user_id)
  where status = 'active';
```

### `user_action_completions`

Immutable log. One row per completed day. `action_id` is the Sanity `actionId` string, stored for historical reference even if Sanity content changes.

```sql
create table user_action_completions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles(id) on delete cascade,
  program_id   smallint not null,
  day_number   smallint not null,
  action_id    text not null,
  completed_at timestamptz not null default now(),

  unique (user_id, program_id, day_number)  -- idempotent completion
);
```

## RLS

Row Level Security is enabled on all three tables. Users can only access their own rows.

```sql
-- profiles
alter table profiles enable row level security;
create policy "users can read own profile"   on profiles for select using (id = auth.uid());
create policy "users can update own profile" on profiles for update using (id = auth.uid());

-- user_programs
alter table user_programs enable row level security;
create policy "users can read own programs"   on user_programs for select using (user_id = auth.uid());
create policy "users can insert own programs" on user_programs for insert with check (user_id = auth.uid());
create policy "users can update own programs" on user_programs for update using (user_id = auth.uid());

-- user_action_completions
alter table user_action_completions enable row level security;
create policy "users can read own completions"   on user_action_completions for select using (user_id = auth.uid());
create policy "users can insert own completions" on user_action_completions for insert with check (user_id = auth.uid());
```

## Profile auto-creation trigger

When a user signs up via Supabase Auth, a `profiles` row is created automatically with `subscription_status = 'free'`. The app never manually inserts into `profiles`.

```sql
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
```

## Seed data

For local development, the seed file creates a test profile that mirrors the current mocked `fetchUserProgress` state:

- Profile with `living_situation = 'cohabitants'`, `relationship_state = 'healthy'`
- Dimension scores reflecting a realistic spider graph
- `subscription_status = 'free'`, onboarding completed
- Active enrollment in program 1 ("Showing up fully"), `current_day = 4`
- Three completed action rows (days 1–3)

This means the app's `fetchUserProgress` can immediately be replaced with a real Supabase query without changing the UI.

## What this does NOT include

- Payment/billing integration (tracked by subscription_status only — no Stripe tables)
- Partner linking (single user)
- Push notification scheduling
- Sanity webhook sync (program data is fetched from Sanity at runtime, not mirrored to Supabase)
