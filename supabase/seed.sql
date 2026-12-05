-- supabase/seed.sql: two local users for development (build spec 02, §4.12).
-- Local only; the password is not a secret. Sign in with
--   test@goodpartner.local / password123   user A: program 1, card 3 waiting
--   free@goodpartner.local / password123   user B: action 5 done, free (locked card 6)
-- Dates are relative to current_date, the database's UTC day.
-- celebration_line stays null: lines are CMS copy, never typed into SQL.

-- ===== Auth users and their email identities ================================

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, reauthentication_token, phone_change, phone_change_token
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  crypt('password123', gen_salt('bf')), now(), now() - u.age, now() - u.age,
  '{"provider":"email","providers":["email"]}', '{}', false,
  '', '', '', '', '', '', '', ''
from (values
  ('00000000-0000-0000-0000-000000000001'::uuid, 'test@goodpartner.local', interval '2 days'),
  ('00000000-0000-0000-0000-000000000003'::uuid, 'free@goodpartner.local', interval '5 days')
) as u(id, email, age)
on conflict (id) do nothing;

insert into auth.identities (
  id, user_id, provider, provider_id, identity_data, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(), u.id, 'email', u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(), now(), now()
from auth.users u
where u.id in ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')
on conflict do nothing;

-- ===== Profiles (handle_new_user made the rows) =============================

insert into public.profiles (
  id, living_situation, relationship_state, baseline_scores, blindspot_dimension,
  relationship_age_months, onboarding_completed_at, soft_offer_seen_at,
  notification_asks, subscription_status
) values
  ('00000000-0000-0000-0000-000000000001', 'cohabitants', 'thriving',
   '{"presence":42,"expression":38,"initiative":51,"resilience":60,"curiosity":55,"reliability":47}',
   'expression', 30, now() - interval '2 days', now() - interval '2 days', 0, 'free'),
  ('00000000-0000-0000-0000-000000000003', 'cohabitants', 'drifting',
   '{"presence":35,"expression":44,"initiative":40,"resilience":52,"curiosity":48,"reliability":57}',
   'presence', 14, now() - interval '5 days', now() - interval '5 days', 1, 'free')
on conflict (id) do update set
  living_situation        = excluded.living_situation,
  relationship_state      = excluded.relationship_state,
  baseline_scores         = excluded.baseline_scores,
  blindspot_dimension     = excluded.blindspot_dimension,
  relationship_age_months = excluded.relationship_age_months,
  onboarding_completed_at = excluded.onboarding_completed_at,
  soft_offer_seen_at      = excluded.soft_offer_seen_at,
  notification_asks       = excluded.notification_asks,
  subscription_status     = excluded.subscription_status;

-- ===== Runs: program 1, "Showing up fully" ==================================
-- The 20 ids as dataset `revision` held them on 2026-12-05 (sequences
-- 1-canonical and 1-drifting, identical).

insert into public.user_programs (id, user_id, program_id, program_name, profile, sequence, enrolled_on, enrolled_at)
select r.id, r.user_id, 1, 'Showing up fully', r.profile,
  array['handle-one-invisible-task', 'morning-moment', 'phone-free-first-10-minutes',
        'the-goodbye-ritual', 'device-free-meal', 'touch-every-time-you-pass',
        'eye-contact-check-in', 'the-six-second-kiss', 'evening-wind-down',
        'book-the-date-night', 'work-boundary-for-one-evening', 'the-20-second-hug',
        'plan-a-mini-surprise', 'non-sexual-physical-touch', 'plan-something-big',
        'be-fully-there-for-one-hard-conversation', 'protect-one-weekend-morning',
        'tell-them-what-you-are-committed-to', 'specific-compliment', 'create-a-new-ritual'],
  current_date - r.days, now() - make_interval(days => r.days)
from (values
  ('00000000-0000-0000-0000-000000000002'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, 'canonical', 2),
  ('00000000-0000-0000-0000-000000000004'::uuid, '00000000-0000-0000-0000-000000000003'::uuid, 'drifting', 5)
) as r(id, user_id, profile, days)
on conflict (id) do nothing;

-- ===== Completions, in slot order, so the triggers run as for the app =======

-- User A: slots 1 and 2. Card 3 is today's, Waiting (no day row).
insert into public.user_action_completions (user_id, user_program_id, slot, action_id, dimension, day_key, feedback, note)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 1,
   'handle-one-invisible-task', 'initiative', current_date - 2, 'lighter', null);
insert into public.user_action_completions (user_id, user_program_id, slot, action_id, dimension, day_key, feedback, note)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 2,
   'morning-moment', 'presence', current_date - 1, 'noticed', 'Coffee together before work.');

-- User B: slots 1 to 5, one a day. Card 6 is locked (no access).
insert into public.user_action_completions (user_id, user_program_id, slot, action_id, dimension, day_key, feedback)
values ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 1,
        'handle-one-invisible-task', 'initiative', current_date - 5, 'clearer');
insert into public.user_action_completions (user_id, user_program_id, slot, action_id, dimension, day_key, feedback)
values ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 2,
        'morning-moment', 'presence', current_date - 4, 'smiled');
insert into public.user_action_completions (user_id, user_program_id, slot, action_id, dimension, day_key, feedback)
values ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 3,
        'phone-free-first-10-minutes', 'presence', current_date - 3, null);
insert into public.user_action_completions (user_id, user_program_id, slot, action_id, dimension, day_key, feedback)
values ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 4,
        'the-goodbye-ritual', 'presence', current_date - 2, 'talked');
insert into public.user_action_completions (user_id, user_program_id, slot, action_id, dimension, day_key, feedback)
values ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 5,
        'device-free-meal', 'presence', current_date - 1, 'noticed');

-- ===== The stage moment at slot 5 has been seen ==============================

update public.user_event_queue
   set processed_at = now()
 where user_id = '00000000-0000-0000-0000-000000000003'
   and processed_at is null;
