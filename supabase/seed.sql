-- supabase/seed.sql

-- Test user (local dev only — never commit real credentials)
insert into auth.users (
  instance_id,
  id,
  aud,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  role,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change,
  email_change_token_current,
  reauthentication_token,
  phone_change,
  phone_change_token
) values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-0000-0000-000000000001',
  'authenticated',
  'test@goodpartner.local',
  crypt('password123', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  false,
  'authenticated',
  '', '', '', '', '', '', '', ''
) on conflict (id) do nothing;

-- Profile (trigger may have already inserted the row)
insert into public.profiles (
  id,
  living_situation,
  relationship_state,
  dimension_scores,
  onboarding_completed_at,
  subscription_status
) values (
  '00000000-0000-0000-0000-000000000001',
  'cohabitants',
  'thriving',
  '{"presence":4,"expression":2,"initiative":3,"resilience":5,"curiosity":4,"reliability":3}',
  now(),
  'free'
) on conflict (id) do update set
  living_situation         = excluded.living_situation,
  relationship_state       = excluded.relationship_state,
  dimension_scores         = excluded.dimension_scores,
  onboarding_completed_at  = excluded.onboarding_completed_at,
  subscription_status      = excluded.subscription_status;

-- Active program enrollment (program 1, day 4 = week 1)
insert into public.user_programs (
  id,
  user_id,
  program_id,
  program_name,
  week_theme,
  current_day,
  total_days,
  status,
  enrolled_at
) values (
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  1,
  'Showing up fully',
  'Daily anchors',
  4,
  20,
  'active',
  now() - interval '3 days'
) on conflict (id) do nothing;

-- Three completed actions (days 1–3)
insert into public.user_action_completions (user_id, program_id, day_number, action_id, completed_at)
values
  ('00000000-0000-0000-0000-000000000001', 1, 1, 'action-morning-check-in',        now() - interval '3 days'),
  ('00000000-0000-0000-0000-000000000001', 1, 2, 'action-express-appreciation',    now() - interval '2 days'),
  ('00000000-0000-0000-0000-000000000001', 1, 3, 'action-acknowledge-their-effort', now() - interval '1 day')
on conflict (user_id, program_id, day_number) do nothing;

-- Mark trigger-created events as processed (historical)
update public.user_event_queue
set processed_at = now()
where user_id = (select id from auth.users where email = 'test@goodpartner.local')
  and processed_at is null;
