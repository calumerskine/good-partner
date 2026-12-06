-- A confirmed claim ends the user's other sessions (ledger ruling 30; final review C1).
--
-- A guest claims an address before anyone proves they own it, and the device that claimed keeps its session when
-- the address is confirmed (phase A spike: the claiming access and refresh tokens both still worked). So whoever
-- confirms the address, by its code, is the only one left signed in: when a user stops being anonymous, or its
-- address becomes confirmed, every session it held before is deleted (their refresh tokens go with them, by
-- cascade). Linking Apple or Google onto a guest also stops it being anonymous and ends the same way.
--
-- The session the confirming request issues survives: the auth server updates the user and then inserts that
-- session in the same transaction (spike: the new session's created_at follows email_confirmed_at by about 3 ms;
-- the id-token link grant runs linkIdentityToUser, then issueRefreshToken). An AFTER UPDATE row trigger runs
-- inside the update, so it sees only the sessions that existed before. The later update of the same request
-- (last_sign_in_at) changes none of the watched transitions, so it does not fire again.
--
-- Access tokens already issued to the other sessions stay valid for the database until they expire (jwt_expiry,
-- an hour); the auth server refuses them at once (session_not_found), and they can never be refreshed.

create or replace function private.end_other_sessions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.sessions where user_id = new.id;
  return null;
end;
$$;

revoke execute on function private.end_other_sessions() from public, anon, authenticated;

drop trigger if exists on_claim_confirmed on auth.users;
create trigger on_claim_confirmed
  after update of is_anonymous, email, email_confirmed_at on auth.users
  for each row
  when (
    (old.is_anonymous and not new.is_anonymous)
    or (new.email_confirmed_at is not null and old.email_confirmed_at is null)
    or (new.email_confirmed_at is not null and old.email is distinct from new.email)
  )
  execute function private.end_other_sessions();
