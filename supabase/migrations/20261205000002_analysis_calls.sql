-- Second v1 migration (wave 4). Two things, both idempotent:
--
-- 1. The analysis function's spend cap (ruling 18; code review 10, finding 2), as written in
--    supabase/pending/account-analysis-calls.sql (now deleted).
-- 2. email_in_use() is dropped, with everything that existed only for it: its count table
--    (private.email_checks), the sweep's clearing of that table, and its grants. Supabase Auth itself
--    answers a taken address (`422 email_exists`), so the function had no caller, and it was one more way
--    to ask whether an address has an account. GP301 was raised only by it.

-- ===== 1. The analysis spend cap ============================================
-- The anon key ships in the app and mints guests, so without a cap anyone could spend the owner's model key. The
-- edge function `results-analysis` calls `take_analysis_call` with the service role before each model call, passing
-- its two constants (5 a user a day, 500 in all a day, `cap.ts`). Days are UTC days.
--
-- Two counts, so deleting an account does not hand its calls back to the day's total:
-- * private.analysis_calls: per user and day; goes with the user (cascade); a user's earlier days are dropped on
--   their next call.
-- * private.analysis_call_days: one row a day, everyone together. A row a day; nothing prunes it (365 rows a year).
-- Both live in `private`, which anon and authenticated cannot see.

create table if not exists private.analysis_calls (
  user_id  uuid not null references auth.users(id) on delete cascade,
  day      date not null,
  n        integer not null check (n >= 0),
  primary key (user_id, day)
);

create table if not exists private.analysis_call_days (
  day  date primary key,
  n    integer not null check (n >= 0)
);

revoke all on private.analysis_calls, private.analysis_call_days from public, anon, authenticated;

-- True and counted when the call may go to the model; false when the user's or the day's count is full (nothing is
-- counted then). The day's row is locked first, so two calls at once cannot both take the last slot.
create or replace function public.take_analysis_call(p_user uuid, p_per_user integer, p_all integer)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  today    date := (now() at time zone 'utc')::date;
  everyone integer;
  mine     integer;
begin
  if p_user is null or p_per_user is null or p_all is null then
    raise exception 'take_analysis_call: missing argument' using errcode = '22004';
  end if;

  insert into private.analysis_call_days (day, n) values (today, 0) on conflict (day) do nothing;
  select d.n into everyone from private.analysis_call_days d where d.day = today for update;

  delete from private.analysis_calls c where c.user_id = p_user and c.day < today;
  select c.n into mine from private.analysis_calls c where c.user_id = p_user and c.day = today for update;

  if everyone >= p_all or coalesce(mine, 0) >= p_per_user then
    return false;
  end if;

  update private.analysis_call_days d set n = d.n + 1 where d.day = today;
  insert into private.analysis_calls as c (user_id, day, n) values (p_user, today, 1)
    on conflict (user_id, day) do update set n = c.n + 1;
  return true;
end;
$$;

revoke execute on function public.take_analysis_call(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.take_analysis_call(uuid, integer, integer) to service_role;

-- ===== 2. email_in_use is gone ==============================================

drop function if exists public.email_in_use(text);
drop table if exists private.email_checks;

-- The sweep as in 20261205000001, without the email_checks clearing.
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
  return gone;
end;
$$;

revoke execute on function private.sweep_anonymous_users() from public;
