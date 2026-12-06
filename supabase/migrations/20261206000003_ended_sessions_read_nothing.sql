-- An ended session reads and writes nothing, at once (review 18-I1).
--
-- Ending a session (a confirmed claim, migration 20261206000001; "Sign out of other devices", scope=others; a local
-- sign-out) deletes its auth.sessions row and its refresh tokens. The auth server refuses that session at once, but
-- PostgREST checks only the JWT, so the access token already issued kept passing RLS until it expired (jwt_expiry, an
-- hour): the other phone kept reading and writing after the user was told it was signed out.
--
-- Every access token the auth server issues names its session (`session_id`, phase B: guests and accounts alike); the
-- anon and service keys name none. So a request as `authenticated` is let through only while its session's row
-- exists: one restrictive policy per table, beside the existing policies (which are unchanged), and the same check in
-- each function a client can call that reads or writes user data. A token with no session_id reads nothing. The
-- service role bypasses RLS and is unaffected (the edge function checks its caller at /auth/v1/user, which already
-- refuses an ended session, and then calls take_analysis_call as the service role). The lookup is an index scan on
-- auth.sessions (its key, or its user_id index), once per statement (`(select ...)` makes it an initplan).

create or replace function private.session_alive()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions
     where id = nullif(coalesce(auth.jwt() ->> 'session_id', ''), '')::uuid
       and user_id = auth.uid()
  );
$$;

-- A policy's function is called as the requesting role: `authenticated` needs the schema and this one function.
-- Nothing else in `private` is newly callable: every other function there is revoked from public here (a trigger
-- needs no execute), save the two pure validators the tables' check constraints call as the requesting role. And
-- PostgREST does not expose the schema.
grant usage on schema private to authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'private' and p.proname <> 'session_alive'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function private.valid_scores(jsonb), private.valid_sequence(text[]) to authenticated;
revoke execute on function private.session_alive() from public, anon;
grant execute on function private.session_alive() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'user_programs', 'user_action_completions', 'user_days', 'user_swaps', 'user_event_queue']
  loop
    execute format('drop policy if exists "only a live session" on public.%I', t);
    execute format(
      'create policy "only a live session" on public.%I as restrictive for all to authenticated
         using ((select private.session_alive())) with check ((select private.session_alive()))', t);
  end loop;
end $$;

-- The functions a client can call. delete_account: an ended session must not delete the account.
create or replace function public.arm_claim()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not private.session_alive() then
    raise exception 'arm_claim: not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users where id = me and coalesce(email_change, '') <> '') then
    raise exception 'arm_claim: no pending claim' using errcode = '22023';
  end if;
  delete from private.claim_arms where armed_at <= now() - interval '2 minutes';
  insert into private.claim_arms (user_id, armed_at) values (me, now())
  on conflict (user_id) do update set armed_at = excluded.armed_at;
end;
$$;

create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not private.session_alive() then
    raise exception 'delete_account: not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;
