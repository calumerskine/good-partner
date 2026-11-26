-- Inner-app extensions: a line on a kept day, per-user swaps, extra ("side
-- deck") completions, weekly check-ins, and years together on the profile.

-- A kept day's optional one-line note. The update policy has no column filter
-- and freeze_completion_columns guards only its five columns, so `note` is
-- writable by the owner exactly like `reflection`.
alter table public.user_action_completions
  add column note text
  check (char_length(note) <= 140);

-- Same guard as before; only the error message now names the note too.
create or replace function public.freeze_completion_columns()
returns trigger
language plpgsql
as $$
begin
  if new.user_id    is distinct from old.user_id
  or new.program_id is distinct from old.program_id
  or new.day_number is distinct from old.day_number
  or new.action_id  is distinct from old.action_id
  or new.completed_at is distinct from old.completed_at then
    raise exception 'only reflection and note may be updated on user_action_completions';
  end if;
  return new;
end;
$$;

-- { "day": "actionId" }, written at enrolment and retake.
alter table public.user_programs
  add column swaps jsonb;

alter table public.profiles
  add column relationship_age_months smallint
  check (relationship_age_months >= 0);

-- Extra actions done on a day already kept. Pays nothing: not seen by the
-- day-advance trigger or the event queue. `day` is the local done-today day.
create table public.user_extra_completions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  action_id  text not null,
  day        date not null,
  done_at    timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

alter table public.user_extra_completions enable row level security;

create policy "users can read own extra completions"
  on public.user_extra_completions for select
  using (user_id = auth.uid());

create policy "users can insert own extra completions"
  on public.user_extra_completions for insert
  with check (user_id = auth.uid());

create policy "users can update own extra completions"
  on public.user_extra_completions for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- One check-in per program week, scored 0-100 on a single dimension.
create table public.user_check_ins (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  program_id  smallint not null,
  week_number smallint not null,
  dimension   text not null,
  answers     jsonb not null,
  score       smallint not null check (score between 0 and 100),
  created_at  timestamptz not null default now(),
  unique (user_id, program_id, week_number)
);

alter table public.user_check_ins enable row level security;

create policy "users can read own check-ins"
  on public.user_check_ins for select
  using (user_id = auth.uid());

create policy "users can insert own check-ins"
  on public.user_check_ins for insert
  with check (user_id = auth.uid());
