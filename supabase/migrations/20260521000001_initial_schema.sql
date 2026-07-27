-- Profiles, programs, action completions, and auth signup hook

create table public.profiles (
  id                       uuid primary key references auth.users(id) on delete cascade,
  living_situation         text check (living_situation in ('cohabitants', 'separated', 'ldr')),
  relationship_state       text check (relationship_state in ('thriving', 'drifting', 'strained')),
  dimension_scores         jsonb,
  blindspot_dimension      text,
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

create table public.user_programs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  program_id   smallint not null,
  program_name text not null,
  week_theme   text,
  current_day  smallint not null default 1,
  total_days   smallint not null default 20,
  status       text not null default 'active'
                 check (status in ('active', 'completed', 'abandoned')),
  enrolled_at  timestamptz not null default now(),
  completed_at timestamptz
);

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
