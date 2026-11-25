-- The note the player writes and seals at the end of the onboarding quiz, kept
-- on their profile and returned unopened at their first program's finale.
--   onboarding_note            the text (at most 160 characters; null = skipped)
--   onboarding_note_at         when it was sealed (for "You wrote this on {date}")
--   onboarding_note_opened_at  when the player opened it at the finale
-- No policy is added: profiles RLS is already row-level and owner-only, so only
-- the owner can read or write these columns.

alter table public.profiles
  add column onboarding_note text,
  add column onboarding_note_at timestamptz,
  add column onboarding_note_opened_at timestamptz,
  add constraint profiles_onboarding_note_length
    check (onboarding_note is null or char_length(onboarding_note) <= 160);
