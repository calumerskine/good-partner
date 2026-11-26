-- Loop smoke test: signup trigger -> enroll -> 20 completions -> events -> RLS.
-- Rolls back at the end; leaves the DB untouched.
begin;

do $$
declare
  u1 uuid := gen_random_uuid();
  u2 uuid := gen_random_uuid();
  d  int;
  n  int;
  t  text;
begin
  -- 1. signup trigger creates a profile
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at)
  values (u1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          'smoke1@test.local', '', now(), now());
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at)
  values (u2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          'smoke2@test.local', '', now(), now());

  select count(*) into n from public.profiles where id in (u1, u2);
  assert n = 2, format('handle_new_user did not create profiles (got %s)', n);

  select subscription_status into t from public.profiles where id = u1;
  assert t = 'free', format('default subscription_status expected free, got %s', t);

  -- 2. enroll
  insert into public.user_programs (user_id, program_id, program_name, week_theme, total_days, status)
  values (u1, 1, 'Presence Reset', 'Noticing', 20, 'active');

  -- one-active-program index holds
  begin
    insert into public.user_programs (user_id, program_id, program_name, total_days, status)
    values (u1, 2, 'Second', 20, 'active');
    assert false, 'user_programs_one_active did NOT block a second active enrollment';
  exception when unique_violation then null;
  end;

  -- 3. day 1
  insert into public.user_action_completions (user_id, program_id, day_number, action_id)
  values (u1, 1, 1, 'a-1');

  select current_day into d from public.user_programs where user_id = u1 and status = 'active';
  assert d = 2, format('after day 1, current_day expected 2, got %s', d);

  select count(*) into n from public.user_event_queue
   where user_id = u1 and event_type = 'action_complete';
  assert n = 1, format('day 1 should enqueue 1 action_complete, got %s', n);

  -- duplicate day is rejected
  begin
    insert into public.user_action_completions (user_id, program_id, day_number, action_id)
    values (u1, 1, 1, 'a-1');
    assert false, 'duplicate (user, program, day) was NOT rejected';
  exception when unique_violation then null;
  end;

  -- 4. days 2..19
  for d in 2..19 loop
    insert into public.user_action_completions (user_id, program_id, day_number, action_id)
    values (u1, 1, d, 'a-' || d);
  end loop;

  select current_day into d from public.user_programs where user_id = u1 and status = 'active';
  assert d = 20, format('after day 19, current_day expected 20, got %s', d);

  select count(*) into n from public.user_event_queue
   where user_id = u1 and event_type = 'week_complete';
  assert n = 3, format('days 5/10/15 should enqueue 3 week_complete, got %s', n);

  select count(*) into n from public.user_event_queue
   where user_id = u1 and event_type = 'action_complete';
  assert n = 19, format('days 1..19 should enqueue 19 action_complete, got %s', n);

  -- 5. day 20 -> program_complete, status flips, no 4th week_complete
  -- Day 20 enqueues ONE row (program_complete), not three. The client plays
  -- day, week and program anyway: it derives those three tiers from the row the
  -- insert returns (eventsForCompletion in celebration-plan.ts) and only
  -- acknowledges the queue. So the 19 action / 3 week / 1 program totals below
  -- are the server's contract and stand unchanged.
  insert into public.user_action_completions (user_id, program_id, day_number, action_id)
  values (u1, 1, 20, 'a-20');

  select status, current_day into t, d from public.user_programs where user_id = u1;
  assert t = 'completed', format('after day 20, status expected completed, got %s', t);
  assert d = 20, format('after day 20, current_day expected 20 (not bumped), got %s', d);

  select count(*) into n from public.user_event_queue
   where user_id = u1 and event_type = 'program_complete';
  assert n = 1, format('day 20 should enqueue 1 program_complete, got %s', n);

  -- The queue holds that one row for day 20: no action_complete or week_complete
  -- joined the 19 and 3 already counted above.
  select count(*) into n from public.user_event_queue
   where user_id = u1 and event_type in ('action_complete', 'week_complete');
  assert n = 22, format('day 20 should add no action/week rows (19 + 3 = 22), got %s', n);

  select count(*) into n from public.user_event_queue where user_id = u1;
  assert n = 23, format('total events expected 23 (19 action + 3 week + 1 program), got %s', n);

  -- 6. after completion the trigger no-ops (no active program row)
  insert into public.user_action_completions (user_id, program_id, day_number, action_id)
  values (u1, 1, 21, 'a-21');
  select count(*) into n from public.user_event_queue where user_id = u1;
  assert n = 23, format('completion with no active program should enqueue nothing, got %s total', n);

  -- 6b. one enrolment per program: a completed program can be followed by a
  -- different one, but never re-enrolled (user_programs_once).
  insert into public.user_programs (user_id, program_id, program_name, total_days, status)
  values (u1, 2, 'Second', 20, 'active');

  begin
    insert into public.user_programs (user_id, program_id, program_name, total_days, status)
    values (u1, 1, 'Presence Reset', 20, 'completed');
    assert false, 'user_programs_once did NOT block re-enrolling in a completed program';
  exception when unique_violation then null;
  end;

  raise notice 'trigger/loop assertions passed';
end $$;

-- 7. RLS: an authenticated user sees only their own rows
do $$
declare
  u1 uuid := (select p.id from public.profiles p join auth.users a on a.id = p.id where a.email = 'smoke1@test.local');
  u2 uuid := (select p.id from public.profiles p join auth.users a on a.id = p.id where a.email = 'smoke2@test.local');
  n  int;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into n from public.profiles;
  assert n = 1, format('RLS: u2 should see only own profile, saw %s', n);

  select count(*) into n from public.user_programs;
  assert n = 0, format('RLS: u2 should see 0 programs, saw %s', n);

  select count(*) into n from public.user_action_completions;
  assert n = 0, format('RLS: u2 should see 0 completions, saw %s', n);

  select count(*) into n from public.user_event_queue;
  assert n = 0, format('RLS: u2 should see 0 events, saw %s', n);

  -- cannot forge a completion for another user
  begin
    insert into public.user_action_completions (user_id, program_id, day_number, action_id)
    values (u1, 1, 99, 'forged');
    assert false, 'RLS: u2 was able to insert a completion for u1';
  exception when insufficient_privilege then null;
  end;

  -- acknowledging: u2 cannot clear u1 events
  update public.user_event_queue set processed_at = now();
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u2 updated %s of u1 events', n);

  -- reflection: u2 cannot write onto u1's completions
  update public.user_action_completions set reflection = 'easy';
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u2 set reflection on %s of u1 rows', n);

  reset role;
  raise notice 'RLS assertions passed';
end $$;

-- 8. Reflection: owner may set it, and only it
do $$
declare
  u1 uuid := (select p.id from public.profiles p join auth.users a on a.id = p.id where a.email = 'smoke1@test.local');
  n  int;
  v  text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  set local role authenticated;

  update public.user_action_completions
    set reflection = 'insightful'
    where program_id = 1 and day_number = 3;
  get diagnostics n = row_count;
  assert n = 1, format('reflection: owner updated %s rows, expected 1', n);

  select reflection into v from public.user_action_completions
    where program_id = 1 and day_number = 3;
  assert v = 'insightful', format('reflection: stored %s', v);

  -- the check constraint rejects anything outside the three values
  begin
    update public.user_action_completions set reflection = 'brilliant'
      where program_id = 1 and day_number = 3;
    assert false, 'reflection: check constraint accepted an invalid value';
  exception when check_violation then null;
  end;

  -- the freeze trigger keeps the completion itself immutable, so the
  -- day-advance/event trigger can never be replayed by an update
  begin
    update public.user_action_completions set day_number = 99
      where program_id = 1 and day_number = 3;
    assert false, 'reflection: day_number was mutable';
  exception when raise_exception then null;
  end;

  reset role;
  raise notice 'reflection assertions passed';
end $$;

-- 9. Onboarding note: private to its owner, capped at 160 characters
do $$
declare
  u1 uuid := (select p.id from public.profiles p join auth.users a on a.id = p.id where a.email = 'smoke1@test.local');
  u2 uuid := (select p.id from public.profiles p join auth.users a on a.id = p.id where a.email = 'smoke2@test.local');
  n  int;
  v  text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  set local role authenticated;

  update public.profiles
    set onboarding_note = 'we laugh less', onboarding_note_at = now()
    where id = u1;
  get diagnostics n = row_count;
  assert n = 1, format('note: owner updated %s rows, expected 1', n);

  select onboarding_note into v from public.profiles where id = u1;
  assert v = 'we laugh less', 'note: owner could not read their own note back';

  update public.profiles set onboarding_note_opened_at = now() where id = u1;
  get diagnostics n = row_count;
  assert n = 1, format('note: owner marked opened on %s rows, expected 1', n);

  -- the length check holds at 160 and rejects 161
  update public.profiles set onboarding_note = repeat('x', 160) where id = u1;
  begin
    update public.profiles set onboarding_note = repeat('x', 161) where id = u1;
    assert false, 'note: check constraint accepted 161 characters';
  exception when check_violation then null;
  end;

  -- u2 cannot see u1's note, and cannot write one onto u1's profile
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);

  select count(*) into n from public.profiles where id = u1 and onboarding_note is not null;
  assert n = 0, format('note: u2 read u1''s note (%s rows)', n);

  update public.profiles set onboarding_note = 'forged' where id = u1;
  get diagnostics n = row_count;
  assert n = 0, format('note: u2 wrote a note onto %s of u1''s profiles', n);

  reset role;
  raise notice 'onboarding note assertions passed';
end $$;

rollback;
