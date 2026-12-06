-- v1 revision: one migration takes the schema of the five earlier migrations to
-- data-model §3 plus the app build's additions (build spec 02, §4).
--
-- Destructive on purpose: the loop tables are dropped and recreated (nothing in
-- them is worth keeping). The profile is kept and reshaped in place.
--
-- Trigger rules raise with a custom SQLSTATE so the client can tell a repeat
-- from a broken rule. The codes are listed once in
-- good-partner/src/utils/supabase/api/errors.ts, whose check reads this file.

-- ===== 1. A schema the API cannot reach =====================================
-- config.toml exposes only public and graphql_public, so nothing here is
-- reachable over REST or RPC.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ===== 2. Helpers ===========================================================
-- They keep the default EXECUTE grant: check constraints run them as the
-- caller (authenticated). The schema revoke is what hides them.

create or replace function private.valid_scores(s jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  k text;
  v jsonb;
  n numeric;
begin
  if s is null or jsonb_typeof(s) <> 'object' then
    return false;
  end if;
  if (select count(*) from jsonb_object_keys(s)) <> 6 then
    return false;
  end if;
  foreach k in array array['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability'] loop
    v := s -> k;
    -- A non-number never reaches the cast.
    if v is null or jsonb_typeof(v) <> 'number' then
      return false;
    end if;
    n := (v #>> '{}')::numeric;
    if n < 0 or n > 100 then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

create or replace function private.valid_sequence(s text[])
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
begin
  if s is null or array_ndims(s) is distinct from 1 or array_lower(s, 1) <> 1 or cardinality(s) <> 20 then
    return false;
  end if;
  if array_position(s, null) is not null or '' = any(s) then
    return false;
  end if;
  return (select count(distinct x) from unnest(s) as x) = 20;
end;
$$;

-- ===== 3. Drop the old loop =================================================

drop trigger if exists on_action_completed on public.user_action_completions;
drop trigger if exists on_completion_update on public.user_action_completions;
drop function if exists public.process_action_completion_events() cascade;
drop function if exists public.freeze_completion_columns() cascade;

drop table if exists public.user_extra_completions cascade;
drop table if exists public.user_check_ins cascade;
drop table if exists public.user_event_queue cascade;
drop table if exists public.user_action_completions cascade;
drop table if exists public.user_programs cascade;

-- ===== 4. profiles ==========================================================

-- Baseline scores: renamed, old values that fail the shape cleared first.
alter table public.profiles rename column dimension_scores to baseline_scores;
update public.profiles
   set baseline_scores = null
 where baseline_scores is not null
   and not private.valid_scores(baseline_scores);
alter table public.profiles
  add constraint profiles_baseline_scores_check
  check (baseline_scores is null or private.valid_scores(baseline_scores));

-- Blind spot: one of the six dimensions.
update public.profiles
   set blindspot_dimension = null
 where blindspot_dimension is not null
   and blindspot_dimension not in ('presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability');
alter table public.profiles
  add constraint profiles_blindspot_dimension_check
  check (blindspot_dimension in ('presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability'));

-- Months together: 0 to 1200 (the old check was only >= 0).
alter table public.profiles drop constraint if exists profiles_relationship_age_months_check;
update public.profiles
   set relationship_age_months = null
 where relationship_age_months > 1200 or relationship_age_months < 0;
alter table public.profiles
  add constraint profiles_relationship_age_months_check
  check (relationship_age_months between 0 and 1200);

-- The onboarding note becomes the sealed letter.
alter table public.profiles rename column onboarding_note to sealed_letter;
alter table public.profiles rename column onboarding_note_at to sealed_letter_at;
alter table public.profiles rename column onboarding_note_opened_at to sealed_letter_opened_at;
alter table public.profiles rename constraint profiles_onboarding_note_length to profiles_sealed_letter_length;

-- Subscription: free or paid; the trial and its expiry are gone.
alter table public.profiles drop constraint if exists profiles_subscription_status_check;
update public.profiles
   set subscription_status = 'free'
 where subscription_status not in ('free', 'paid');
alter table public.profiles
  add constraint profiles_subscription_status_check
  check (subscription_status in ('free', 'paid'));
alter table public.profiles drop column if exists subscription_expires_at;

alter table public.profiles
  add column onboarding_free_text     text,
  add column sealed_letter_asked_at   timestamptz,
  add column morning_time             time not null default '09:00',
  add column morning_time_changed_on  date,
  add column evening_time             time not null default '20:00',
  add column offers_opt_in            boolean not null default false,
  add column notification_asks        smallint not null default 0,
  add column soft_offer_seen_at       timestamptz,
  add column paywall_first_seen_at    timestamptz,
  add constraint profiles_onboarding_free_text_length
    check (onboarding_free_text is null or char_length(onboarding_free_text) <= 1000),
  add constraint profiles_notification_asks_check
    check (notification_asks >= 0);

-- RLS: read and update your own row. No insert policy (handle_new_user
-- inserts, also for an anonymous sign-in). No delete policy (delete_account).
drop policy if exists "users can update own profile" on public.profiles;
create policy "users can update own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- The baseline is written once: null to a value passes, nothing after.
create or replace function private.freeze_baseline()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.baseline_scores is not null
     and new.baseline_scores is distinct from old.baseline_scores then
    raise exception 'baseline_scores is write-once' using errcode = 'GP201';
  end if;
  return new;
end;
$$;

create trigger profiles_baseline_write_once
  before update on public.profiles
  for each row execute function private.freeze_baseline();

-- ===== 5. The loop tables ===================================================

-- A run: one enrolment in one program, its 20 actions frozen at enrolment.
create table public.user_programs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  program_id    smallint not null check (program_id > 0),
  program_name  text not null,
  profile       text not null,
  sequence      text[] not null,
  status        text not null default 'active',
  -- The device's day key at enrolment (no default: the server's day is not the device's).
  enrolled_on   date not null,
  enrolled_at   timestamptz not null default now(),
  completed_at  timestamptz,
  constraint user_programs_profile_check
    check (profile in ('canonical', 'ldr', 'separated', 'drifting', 'ldr-drifting', 'separated-drifting')),
  constraint user_programs_sequence_check
    check (private.valid_sequence(sequence)),
  constraint user_programs_status_check
    check (status in ('active', 'completed', 'abandoned'))
);

create unique index user_programs_one_active
  on public.user_programs(user_id)
  where status = 'active';
create unique index user_programs_once
  on public.user_programs(user_id, program_id)
  where status <> 'abandoned';
create index user_programs_user_idx
  on public.user_programs(user_id, enrolled_at);

alter table public.user_programs enable row level security;

create policy "users can read own runs"
  on public.user_programs for select
  using (user_id = auth.uid());

-- No update or delete policy: only the definer triggers change a run.
create policy "users can start own runs"
  on public.user_programs for insert
  with check (user_id = auth.uid() and status = 'active' and completed_at is null);

-- One row per action done.
create table public.user_action_completions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  user_program_id   uuid not null references public.user_programs(id) on delete cascade,
  slot              smallint not null check (slot between 1 and 20),
  action_id         text not null,
  dimension         text not null,
  day_key           date not null,
  pulled_forward    boolean not null default false,
  feedback          text,
  note              text check (char_length(note) <= 500),
  celebration_line  text check (char_length(celebration_line) <= 500),
  completed_at      timestamptz not null default now(),
  constraint user_action_completions_run_slot_key unique (user_program_id, slot),
  constraint user_action_completions_dimension_check
    check (dimension in ('presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability')),
  constraint user_action_completions_feedback_check
    check (feedback in ('noticed', 'smiled', 'talked', 'nothing_yet', 'lighter', 'clearer', 'not_sure'))
);

create index user_action_completions_run_day_idx
  on public.user_action_completions(user_program_id, day_key);
create index user_action_completions_user_idx
  on public.user_action_completions(user_id);

alter table public.user_action_completions enable row level security;

create policy "users can read own completions"
  on public.user_action_completions for select
  using (user_id = auth.uid());

create policy "users can insert own completions"
  on public.user_action_completions for insert
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.user_programs p
                 where p.id = user_program_id and p.user_id = auth.uid())
  );

create policy "users can update own completions"
  on public.user_action_completions for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- The day: the client's scratchpad for one day key of one run. No trigger.
create table public.user_days (
  user_program_id  uuid not null references public.user_programs(id) on delete cascade,
  day_key          date not null,
  user_id          uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  state            text not null default 'waiting',
  slot             smallint not null check (slot between 1 and 20),
  remind_at        timestamptz,
  on_it_at         timestamptz,
  -- Not tied to state: the lab's pullOneMore keeps the old closed_by on a waiting row.
  closed_by        text,
  one_more         boolean not null default false,
  primary key (user_program_id, day_key),
  constraint user_days_state_check
    check (state in ('waiting', 'active', 'closed')),
  constraint user_days_closed_by_check
    check (closed_by in ('user', 'notification'))
);

create index user_days_user_idx on public.user_days(user_id);

alter table public.user_days enable row level security;

create policy "users can read own days"
  on public.user_days for select
  using (user_id = auth.uid());

create policy "users can insert own days"
  on public.user_days for insert
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.user_programs p
                 where p.id = user_program_id and p.user_id = auth.uid())
  );

create policy "users can update own days"
  on public.user_days for update
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.user_programs p
                 where p.id = user_program_id and p.user_id = auth.uid())
  );

-- A swap: one slot of a run replaced, once.
create table public.user_swaps (
  user_program_id        uuid not null references public.user_programs(id) on delete cascade,
  slot                   smallint not null check (slot between 1 and 20),
  user_id                uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  program_id             smallint not null,
  profile                text not null,
  original_action_id     text not null,
  replacement_action_id  text not null,
  kind                   text not null,
  reason                 text,
  created_at             timestamptz not null default now(),
  primary key (user_program_id, slot),
  constraint user_swaps_replacement_differs
    check (replacement_action_id <> original_action_id),
  constraint user_swaps_profile_check
    check (profile in ('canonical', 'ldr', 'separated', 'drifting', 'ldr-drifting', 'separated-drifting')),
  constraint user_swaps_kind_check
    check (kind in ('backup', 'alternate')),
  constraint user_swaps_reason_check
    check (reason in ('not_for_us', 'too_much', 'already_do'))
);

create index user_swaps_user_idx on public.user_swaps(user_id);

alter table public.user_swaps enable row level security;

create policy "users can read own swaps"
  on public.user_swaps for select
  using (user_id = auth.uid());

create policy "users can insert own swaps"
  on public.user_swaps for insert
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.user_programs p
                 where p.id = user_program_id and p.user_id = auth.uid())
  );

-- Milestones the app plays once: a stage at slots 5, 10, 15; the program at 20.
create table public.user_event_queue (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  event_type    text not null,
  payload       jsonb not null,
  created_at    timestamptz not null default now(),
  processed_at  timestamptz,
  constraint user_event_queue_event_type_check
    check (event_type in ('stage_complete', 'program_complete')),
  constraint user_event_queue_payload_check
    check (jsonb_typeof(payload -> 'user_program_id') = 'string'
           and jsonb_typeof(payload -> 'slot') = 'number')
);

create index user_event_queue_pending_idx
  on public.user_event_queue(user_id)
  where processed_at is null;

alter table public.user_event_queue enable row level security;

create policy "users can read own events"
  on public.user_event_queue for select
  using (user_id = auth.uid());

-- No insert or delete policy: only the completion trigger inserts.
create policy "users can acknowledge own events"
  on public.user_event_queue for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ===== 6. Triggers ==========================================================

-- A completion must be the run's next slot, hold the frozen action, and fit
-- the two-a-day rule. First failure wins.
create or replace function private.check_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r     public.user_programs;
  owner uuid;
  done  integer;
  today integer;
begin
  -- The run is the writer's. Checked before the repeat, so nobody learns
  -- whether a slot of someone else's run is done (23505 against GP001).
  select p.user_id into owner from public.user_programs p where p.id = new.user_program_id;
  if owner is null or owner is distinct from new.user_id then
    raise exception 'completion: run % is not your active run', new.user_program_id using errcode = 'GP001';
  end if;

  -- 1. A repeat reads as a repeat, so a retried insert can be read back
  -- (also on the owner's run once it is completed).
  if exists (select 1 from public.user_action_completions c
              where c.user_program_id = new.user_program_id and c.slot = new.slot) then
    raise exception 'completion: slot % is already done', new.slot using errcode = '23505';
  end if;

  -- 2. Lock the run: two racing inserts on one run are serialised here.
  select * into r from public.user_programs p where p.id = new.user_program_id for update;

  -- Rule 1 again, now the lock is held: of two racing inserts of one slot (a
  -- double tap), the loser sees the winner's row here and reads as a repeat,
  -- not as out of order.
  if exists (select 1 from public.user_action_completions c
              where c.user_program_id = new.user_program_id and c.slot = new.slot) then
    raise exception 'completion: slot % is already done', new.slot using errcode = '23505';
  end if;

  -- 2. Active, and still the writer's.
  if r.id is null or r.user_id is distinct from new.user_id or r.status <> 'active' then
    raise exception 'completion: run % is not your active run', new.user_program_id using errcode = 'GP001';
  end if;

  -- 3. In order.
  select count(*) into done from public.user_action_completions c
   where c.user_program_id = new.user_program_id;
  if new.slot is distinct from done + 1 then
    raise exception 'completion: expected slot %, got %', done + 1, new.slot using errcode = 'GP002';
  end if;

  -- 4. The action the run holds for that slot.
  if new.action_id is distinct from r.sequence[new.slot] then
    raise exception 'completion: slot % holds %, got %', new.slot, r.sequence[new.slot], new.action_id
      using errcode = 'GP003';
  end if;

  -- 5. Two a day at most; 6. the second one is pulled forward.
  select count(*) into today from public.user_action_completions c
   where c.user_program_id = new.user_program_id and c.day_key = new.day_key;
  if today >= 2 then
    raise exception 'completion: two actions already count for %', new.day_key using errcode = 'GP004';
  end if;
  if today = 1 and not new.pulled_forward then
    raise exception 'completion: a second action on % must be pulled forward', new.day_key
      using errcode = 'GP005';
  end if;

  new.completed_at := now();
  return new;
end;
$$;

create trigger user_action_completions_check
  before insert on public.user_action_completions
  for each row execute function private.check_completion();

-- Slots 5, 10, 15 enqueue a stage; slot 20 enqueues the program and closes the run.
create or replace function private.complete_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.slot in (5, 10, 15) then
    insert into public.user_event_queue (user_id, event_type, payload)
    values (new.user_id, 'stage_complete',
            jsonb_build_object('user_program_id', new.user_program_id, 'slot', new.slot));
  elsif new.slot = 20 then
    insert into public.user_event_queue (user_id, event_type, payload)
    values (new.user_id, 'program_complete',
            jsonb_build_object('user_program_id', new.user_program_id, 'slot', new.slot));
    update public.user_programs
       set status = 'completed', completed_at = now()
     where id = new.user_program_id;
  end if;
  return new;
end;
$$;

create trigger user_action_completions_events
  after insert on public.user_action_completions
  for each row execute function private.complete_events();

-- Only the reflection fields change after the fact.
create or replace function private.freeze_completion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id              is distinct from old.id
  or new.user_id         is distinct from old.user_id
  or new.user_program_id is distinct from old.user_program_id
  or new.slot            is distinct from old.slot
  or new.action_id       is distinct from old.action_id
  or new.dimension       is distinct from old.dimension
  or new.day_key         is distinct from old.day_key
  or new.pulled_forward  is distinct from old.pulled_forward
  or new.completed_at    is distinct from old.completed_at then
    raise exception 'only feedback, note and celebration_line may change on user_action_completions'
      using errcode = 'GP010';
  end if;
  return new;
end;
$$;

create trigger user_action_completions_freeze
  before update on public.user_action_completions
  for each row execute function private.freeze_completion();

-- A swap: on the active run, two per run, on a slot not done, replacing what
-- the slot holds with an action not already in the run. First failure wins.
create or replace function private.check_swap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r      public.user_programs;
  owner  uuid;
  swaps  integer;
begin
  -- The run is the writer's, checked before the repeat (as in check_completion).
  select p.user_id into owner from public.user_programs p where p.id = new.user_program_id;
  if owner is null or owner is distinct from new.user_id then
    raise exception 'swap: run % is not your active run', new.user_program_id using errcode = 'GP101';
  end if;

  -- 0. A repeat reads as a repeat (its retry would otherwise fail rule 5).
  if exists (select 1 from public.user_swaps s
              where s.user_program_id = new.user_program_id and s.slot = new.slot) then
    raise exception 'swap: slot % is already swapped', new.slot using errcode = '23505';
  end if;

  -- 1. Lock the run.
  select * into r from public.user_programs p where p.id = new.user_program_id for update;

  -- Rule 0 again, now the lock is held, so a racing duplicate reads as a repeat.
  if exists (select 1 from public.user_swaps s
              where s.user_program_id = new.user_program_id and s.slot = new.slot) then
    raise exception 'swap: slot % is already swapped', new.slot using errcode = '23505';
  end if;

  if r.id is null or r.user_id is distinct from new.user_id or r.status <> 'active' then
    raise exception 'swap: run % is not your active run', new.user_program_id using errcode = 'GP101';
  end if;

  -- 2. Program and profile match the run.
  if new.program_id is distinct from r.program_id or new.profile is distinct from r.profile then
    raise exception 'swap: program and profile must match run %', new.user_program_id using errcode = 'GP106';
  end if;

  -- 3. Two swaps per run.
  select count(*) into swaps from public.user_swaps s where s.user_program_id = new.user_program_id;
  if swaps >= 2 then
    raise exception 'swap: no swaps left in run %', new.user_program_id using errcode = 'GP102';
  end if;

  -- 4. Not a done slot.
  if exists (select 1 from public.user_action_completions c
              where c.user_program_id = new.user_program_id and c.slot = new.slot) then
    raise exception 'swap: slot % is already done', new.slot using errcode = 'GP103';
  end if;

  -- 5. The slot holds the action being replaced.
  if r.sequence[new.slot] is distinct from new.original_action_id then
    raise exception 'swap: slot % holds %, not %', new.slot, r.sequence[new.slot], new.original_action_id
      using errcode = 'GP104';
  end if;

  -- 6. The replacement is not already in the run.
  if new.replacement_action_id = any(r.sequence) then
    raise exception 'swap: % is already in this run', new.replacement_action_id using errcode = 'GP105';
  end if;

  return new;
end;
$$;

create trigger user_swaps_check
  before insert on public.user_swaps
  for each row execute function private.check_swap();

-- The swap rewrites the run's frozen sequence. It does not touch user_days:
-- resetting an Active card to Waiting is the client's write.
create or replace function private.apply_swap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.user_programs
     set sequence[new.slot] = new.replacement_action_id
   where id = new.user_program_id;
  return new;
end;
$$;

create trigger user_swaps_apply
  after insert on public.user_swaps
  for each row execute function private.apply_swap();

-- Only processed_at changes on an event.
create or replace function private.freeze_event()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id         is distinct from old.id
  or new.user_id    is distinct from old.user_id
  or new.event_type is distinct from old.event_type
  or new.payload    is distinct from old.payload
  or new.created_at is distinct from old.created_at then
    raise exception 'only processed_at may change on user_event_queue' using errcode = 'GP202';
  end if;
  return new;
end;
$$;

create trigger user_event_queue_freeze
  before update on public.user_event_queue
  for each row execute function private.freeze_event();

-- ===== 7. Functions the app calls ===========================================

-- Deletes the caller's account now. The cascade removes the profile and,
-- through it, every run, completion, day, swap and event; auth's own tables
-- cascade identities and sessions.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'delete_account: not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- Whether a user other than the caller already has this address. A guest's
-- unconfirmed address sits in email_change, not email, so a pending claim is
-- not an account. Provisional: S3b may stop calling it.
--
-- Two caps a (UTC) day, either of which raises GP301: ten checks per user, and
-- thirty per client address. The address is one the client cannot set:
-- cf-connecting-ip when present (Cloudflare overwrites it), else the LAST
-- x-forwarded-for entry (the one the gateway appended; earlier entries are
-- whatever the client sent). It is stored as its sha256: a pseudonymous hash,
-- not an anonymous one (an IPv4 hash can be reversed by trying every address).
-- A guest costs one request, so the per-user cap alone bounds nothing; the
-- address cap does, for one address. Without either header (psql, tests) only
-- the per-user cap applies. The nightly sweep deletes address rows older than
-- two days.
create table private.email_checks (
  user_id  uuid references auth.users(id) on delete cascade,
  ip_hash  text,
  day      date not null,
  n        integer not null,
  constraint email_checks_one_key check ((user_id is null) <> (ip_hash is null))
);
create unique index email_checks_user on private.email_checks(user_id) where user_id is not null;
create unique index email_checks_ip on private.email_checks(ip_hash) where ip_hash is not null;

create or replace function public.email_in_use(p_email text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me      uuid := auth.uid();
  headers json := nullif(current_setting('request.headers', true), '')::json;
  hops    text[];
  ip      text;
  spent   integer;
begin
  if me is null then
    raise exception 'email_in_use: not signed in' using errcode = '42501';
  end if;

  insert into private.email_checks as c (user_id, day, n)
  values (me, current_date, 1)
  on conflict (user_id) where user_id is not null do update
    set n   = case when c.day = excluded.day then c.n + 1 else 1 end,
        day = excluded.day
  returning c.n into spent;
  if spent > 10 then
    raise exception 'email_in_use: too many checks' using errcode = 'GP301';
  end if;

  ip := nullif(trim(headers ->> 'cf-connecting-ip'), '');
  if ip is null then
    hops := string_to_array(headers ->> 'x-forwarded-for', ',');
    ip := nullif(trim(hops[cardinality(hops)]), '');
  end if;
  if ip is not null then
    insert into private.email_checks as c (ip_hash, day, n)
    values (encode(sha256(convert_to(ip, 'UTF8')), 'hex'), current_date, 1)
    on conflict (ip_hash) where ip_hash is not null do update
      set n   = case when c.day = excluded.day then c.n + 1 else 1 end,
          day = excluded.day
    returning c.n into spent;
    if spent > 30 then
      raise exception 'email_in_use: too many checks' using errcode = 'GP301';
    end if;
  end if;

  return exists (
    select 1 from auth.users u
     where u.id <> me
       and lower(u.email) = lower(trim(p_email))
  );
end;
$$;

revoke execute on function public.email_in_use(text) from public, anon;
grant execute on function public.email_in_use(text) to authenticated;

-- ===== 8. The anonymous-user sweep ==========================================
-- A guest older than 30 days that never started a run. Also clears
-- email_in_use's address rows older than two days. Returns the users removed. A guest who gave an
-- email and never opened the link is still anonymous and has a run, so it stays.

create or replace function private.sweep_anonymous_users()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  gone integer;
begin
  delete from auth.users u
   where u.is_anonymous
     and u.created_at < now() - interval '30 days'
     and not exists (select 1 from public.user_programs p where p.user_id = u.id);
  get diagnostics gone = row_count;

  -- email_in_use's address rows have no owner: keep two days, enough for the cap.
  delete from private.email_checks
   where ip_hash is not null and day < current_date - 2;

  return gone;
end;
$$;

revoke execute on function private.sweep_anonymous_users() from public;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('gp-sweep-anonymous-users', '17 3 * * *',
                        'select private.sweep_anonymous_users()');
exception when others then
  raise notice 'pg_cron unavailable (%): the anonymous-user sweep is not scheduled', sqlerrm;
end $$;
