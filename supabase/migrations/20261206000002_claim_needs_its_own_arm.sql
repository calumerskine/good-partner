-- A claim is confirmed only on the device that claimed it, on the server too (ledger rulings 30 and 34; review 18-C1).
--
-- The auth server confirms an email change for anyone who sends the address and the code: `POST /verify` needs no
-- session, two guests can hold one pending address, and a code finds the user it was issued to. So a code typed on
-- guest B's phone could confirm guest A's claim (and the earlier trigger then ended A's sessions) before the app's
-- returned-user check refused it. Now the claiming guest's own session arms the claim just before it verifies, and
-- the confirmation of an email change is refused on a user with no live arm: the verify fails, nothing is confirmed
-- and no session ends, because the auth server runs the whole confirmation in one transaction.
--
-- Which update is refused (phase B spike, auth server v2.198.0, every changed column logged on auth.users):
--   - The code's confirmation (`ConfirmEmailChange`) is several updates in one transaction: is_anonymous goes false,
--     then ONE update sets email to the pending email_change and clears email_change (and its tokens), then
--     email_confirmed_at, then metadata and last_sign_in_at. The refusal is on that one update: the email takes the
--     pending address and the pending address is cleared.
--   - An Apple or Google identity linked onto a guest (`linkIdentityToUser`) sets email alone from the identity
--     (`UpdateOnly email`) and clears every pending token in a later, separate update that leaves email as it is. The
--     provider's identity is what proves that address, so it is a claim by another proof and needs no arm; neither
--     of its updates matches.
--   - Sign-in by code, refresh, metadata, an admin update or deletion, and a new claim (email_change set, not cleared)
--     change no email from a pending one and do not match.
-- The rule is not limited to guests: the app confirms no other email change, and one it did not arm is refused.
--
-- The arm lasts two minutes and is spent by the confirmation it lets through. It is keyed by the user, so an arm
-- made by guest B lets only B's own claim through: B typing A's code confirms A's user, which has no arm.

create table if not exists private.claim_arms (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  armed_at timestamptz not null default now()
);
revoke all on private.claim_arms from public, anon, authenticated;

-- Called by the app on the held guest's own session, just before it sends the code.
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
  delete from private.claim_arms where armed_at <= now() - interval '2 minutes';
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
  delete from private.claim_arms where user_id = new.id and armed_at > now() - interval '2 minutes';
  if not found then
    -- The app reads this message (auth-rules `isClaimUnarmed`) and shows the wrong-code form.
    raise exception 'claim_not_armed' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function private.claim_needs_arm() from public, anon, authenticated;

drop trigger if exists claim_needs_arm on auth.users;
create trigger claim_needs_arm
  before update of email, email_change on auth.users
  for each row
  when (
    coalesce(old.email_change, '') <> ''
    and coalesce(new.email_change, '') = ''
    and new.email is not distinct from old.email_change
    and new.email is distinct from old.email
  )
  execute function private.claim_needs_arm();
