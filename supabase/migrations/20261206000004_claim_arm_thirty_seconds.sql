-- The claim arm lasts thirty seconds, not two minutes (review 19-M3; ledger rulings 30 and 34).
--
-- The trigger deletes an arm only when a confirmation uses it. A guest who types a wrong code arms its claim (the app arms
-- just before it verifies) and the confirmation is refused, so the arm is left, and until it expires anyone holding the
-- right code (the mailbox owner on another device, the ruling-30 partner) could confirm that claim without the claimer's
-- phone. The app arms immediately before it verifies, so a normal attempt needs a few seconds; thirty is plenty and
-- shortens that window to a fifth of what it was.
--
-- A failed attempt still leaves the arm until it expires: a refused confirmation rolls back the whole transaction,
-- including the trigger's delete of the arm, and nothing else removes it. This migration narrows that window, it does not
-- close it. Only the interval changes from 20261206000002; both functions are otherwise as they were.

create or replace function public.arm_claim()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'arm_claim: not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users where id = me and coalesce(email_change, '') <> '') then
    raise exception 'arm_claim: no pending claim' using errcode = '22023';
  end if;
  delete from private.claim_arms where armed_at <= now() - interval '30 seconds';
  insert into private.claim_arms (user_id, armed_at) values (me, now())
  on conflict (user_id) do update set armed_at = excluded.armed_at;
end;
$$;

revoke execute on function public.arm_claim() from public, anon;
grant execute on function public.arm_claim() to authenticated;

create or replace function private.claim_needs_arm()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.claim_arms where user_id = new.id and armed_at > now() - interval '30 seconds';
  if not found then
    -- The app reads this message (auth-rules `isClaimUnarmed`) and shows the wrong-code form.
    raise exception 'claim_not_armed' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function private.claim_needs_arm() from public, anon, authenticated;
