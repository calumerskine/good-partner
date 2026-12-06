-- arm_claim asks for a live session again (review 19 N2; ledger ruling 35).
--
-- Migration 20261206000004 re-created public.arm_claim() from the text of 20261206000002 and so dropped the check that
-- 20261206000003 added: a token whose session has ended could arm a claim again. This restores it. The function is
-- the one live now (30-second sweep, security definer, empty search_path) plus `or not private.session_alive()`;
-- the grants are as they were: authenticated only.
--
-- Compared before writing it: every function 20261206000004 re-created against its definition from before it.
-- arm_claim (000003's text): lost the session check, interval changed as intended. claim_needs_arm (000002's text, not
-- touched by 000003): only the interval changed. Nothing else was re-created.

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
  delete from private.claim_arms where armed_at <= now() - interval '30 seconds';
  insert into private.claim_arms (user_id, armed_at) values (me, now())
  on conflict (user_id) do update set armed_at = excluded.armed_at;
end;
$$;

revoke execute on function public.arm_claim() from public, anon;
grant execute on function public.arm_claim() to authenticated;
