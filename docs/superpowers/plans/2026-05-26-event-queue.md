# Event Queue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `user_event_queue` table and trigger to fire `action_complete`, `week_complete`, and `program_complete` events when users complete actions.

**Architecture:** A `user_event_queue` table stores pending events. A PG trigger on `user_action_completions` evaluates week/program boundaries (5 actions/week, 4 weeks/program) and inserts events in the same transaction. The client fetches unprocessed events sequentially and marks them consumed.

**Tech Stack:** Supabase (PostgreSQL, RLS, triggers), TypeScript (Database types), React Query (client consumption)

---

### Task 1: Update Migration Schema

**Files:**
- Modify: `supabase/migrations/20260521000001_initial_schema.sql`

- [ ] **Step 1: Add `user_event_queue` table after `user_action_completions` RLS policies**

Insert after the `create policy "users can update own completions"` block:

```sql
-- ===== Event Queue =====

create table public.user_event_queue (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  event_type   text not null check (event_type in ('action_complete', 'week_complete', 'program_complete')),
  payload      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  processed_at timestamptz
);

alter table public.user_event_queue enable row level security;

create policy "users can read own events"
  on public.user_event_queue for select
  using (user_id = auth.uid());

create policy "users can update own events"
  on public.user_event_queue for update
  using (user_id = auth.uid());
```

- [ ] **Step 2: Add trigger function before the `-- Seed test user` section**

Insert after the `on_auth_user_created` trigger block:

```sql
-- ===== Event Queue Trigger =====

create or replace function public.process_action_completion_events()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_program_name text;
  v_total_days   smallint;
  v_week_number  smallint;
begin
  select program_name, total_days
  into v_program_name, v_total_days
  from public.user_programs
  where user_id = new.user_id
    and program_id = new.program_id
    and status = 'active';

  if not found then
    return new;
  end if;

  if new.day_number >= v_total_days then
    insert into public.user_event_queue (user_id, event_type, payload)
    values (
      new.user_id,
      'program_complete',
      jsonb_build_object('program_name', v_program_name)
    );

    update public.user_programs
    set status = 'completed', completed_at = now()
    where user_id = new.user_id and program_id = new.program_id and status = 'active';
  else
    insert into public.user_event_queue (user_id, event_type, payload)
    values (
      new.user_id,
      'action_complete',
      jsonb_build_object('program_id', new.program_id, 'day_number', new.day_number, 'action_id', new.action_id)
    );

    if new.day_number % 5 = 0 then
      v_week_number := new.day_number / 5;
      insert into public.user_event_queue (user_id, event_type, payload)
      values (
        new.user_id,
        'week_complete',
        jsonb_build_object('program_name', v_program_name, 'week_number', v_week_number)
      );
    end if;

    update public.user_programs
    set current_day = current_day + 1
    where user_id = new.user_id and program_id = new.program_id and status = 'active';
  end if;

  return new;
end;
$$;

create trigger on_action_completed
  after insert on public.user_action_completions
  for each row execute procedure public.process_action_completion_events();
```

- [ ] **Step 3: Fix `total_days` default in `user_programs`**

Find `total_days smallint not null default 28` and change to:

```sql
total_days   smallint not null default 20
```

- [ ] **Step 4: Verify unique constraint guards against duplicates**

Before running migration, confirm the existing `user_action_completions` unique constraint `(user_id, program_id, day_number)` is present in the migration. This is the primary guard against double-tap race conditions — a second insert for the same day throws PG error 23505, preventing duplicate events from ever reaching the queue.

No code change needed, but explicitly verify the constraint exists in the migration file.

- [ ] **Step 5: Run migration to verify**

```bash
cd supabase && supabase db reset
```

Expected: no errors, all tables created, seed data loaded.

- [ ] **Step 6: Verify trigger works**

Connect to the local Supabase database and test:

```sql
-- Insert a new action completion for day 4 (incomplete week)
insert into public.user_action_completions (user_id, program_id, day_number, action_id)
values (
  (select id from auth.users where email = 'test@goodpartner.local'),
  1, 4, 'test-action-day-4'
);

-- Check events were created
select event_type, payload from public.user_event_queue
where user_id = (select id from auth.users where email = 'test@goodpartner.local')
  and processed_at is null
order by created_at asc;
```

Expected: one row with `event_type = 'action_complete'` and payload containing `day_number: 4`.

```sql
-- Insert day 5 (should fire week_complete)
insert into public.user_action_completions (user_id, program_id, day_number, action_id)
values (
  (select id from auth.users where email = 'test@goodpartner.local'),
  1, 5, 'test-action-day-5'
);

-- Check events
select event_type, payload from public.user_event_queue
where user_id = (select id from auth.users where email = 'test@goodpartner.local')
  and processed_at is null
order by created_at asc;
```

Expected: two rows — `action_complete` and `week_complete` with `week_number: 1`.

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/20260521000001_initial_schema.sql
git commit -m "feat: add user_event_queue table and trigger"
```

---

### Task 2: Update Seed Data

**Files:**
- Modify: `supabase/seed.sql`

- [ ] **Step 1: Add event queue rows for the test user's 3 existing completions**

Add at the end of `seed.sql`, after the `user_action_completions` inserts:

```sql
-- Historical event queue entries (already processed)
insert into public.user_event_queue (user_id, event_type, payload, processed_at)
select
  (select id from auth.users where email = 'test@goodpartner.local'),
  'action_complete',
  jsonb_build_object('program_id', 1, 'day_number', uac.day_number, 'action_id', uac.action_id),
  now()
from public.user_action_completions uac
where uac.user_id = (select id from auth.users where email = 'test@goodpartner.local');
```

- [ ] **Step 2: Verify seed loads**

```bash
cd supabase && supabase db reset
```

Expected: no errors, seed data loads, `user_event_queue` has 3 rows all with `processed_at` set.

- [ ] **Step 3: Commit**

```bash
git add supabase/seed.sql
git commit -m "chore: add historical event queue rows to seed"
```

---

### Task 3: Update TypeScript Types

**Files:**
- Modify: `good-partner/src/utils/supabase/types/database.ts`

- [ ] **Step 1: Add `user_event_queue` entry to the `Tables` type**

Find the `Tables` object within the `Database` type definition and add after the `user_programs` entry:

```typescript
user_event_queue: {
  Row: {
    id: string
    user_id: string
    event_type: 'action_complete' | 'week_complete' | 'program_complete'
    payload: Json
    created_at: string
    processed_at: string | null
  }
  Insert: {
    id?: string
    user_id: string
    event_type: 'action_complete' | 'week_complete' | 'program_complete'
    payload?: Json
    created_at?: string
    processed_at?: string | null
  }
  Update: {
    id?: string
    user_id?: string
    event_type?: 'action_complete' | 'week_complete' | 'program_complete'
    payload?: Json
    created_at?: string
    processed_at?: string | null
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
git add good-partner/src/utils/supabase/types/database.ts
git commit -m "feat: add user_event_queue types"
```

---

### Task 4: Fix Progress Calculations

**Files:**
- Modify: `good-partner/src/utils/supabase/api/user-progress.ts`

- [ ] **Step 1: Update `currentWeek` to use 5-day weeks**

Find `Math.max(1, Math.ceil(current_day / 7))` and change to:

```typescript
currentWeek: Math.max(1, Math.ceil(current_day / 5)),
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
git add good-partner/src/utils/supabase/api/user-progress.ts
git commit -m "fix: update currentWeek derivation to use 5-day weeks"
```

---

### Verification

- [ ] Run `supabase db reset` — migration applies cleanly
- [ ] Run `npx tsc --noEmit` in `good-partner/` — no type errors
- [ ] Manual trigger test: insert action_completion for day 5 → verify `week_complete` event created
- [ ] Manual trigger test: insert action_completion for day 20 → verify only `program_complete` event
