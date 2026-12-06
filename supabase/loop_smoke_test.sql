-- Loop smoke test for the v1 revision schema (build spec 02, §5.4).
-- `npm run check:db` from good-partner/. One transaction, rolled back at the
-- end: it leaves the database untouched. Each block ends with a notice.
--
-- A rejection is asserted as
--   begin <write>; assert false, '<what was not rejected>';
--   exception when sqlstate '<code>' then null; end;
-- Client behaviour runs as `authenticated` with request.jwt.claims set to the
-- user, then `reset role`. Day keys are fixed dates. Users are made here
-- (smokeN@test.local), never the seed's.
\set ON_ERROR_STOP 1
set client_min_messages = notice;

begin;

-- Twenty distinct action ids for a test run: <prefix>01 .. <prefix>20.
create function pg_temp.seq(prefix text) returns text[]
language sql immutable as $$
  select array(select prefix || lpad(i::text, 2, '0') from generate_series(1, 20) as i)
$$;

-- A user made as auth makes one.
create function pg_temp.mk_user(p_email text, p_anon boolean default false,
                                p_created timestamptz default now())
returns uuid language plpgsql as $$
declare
  u uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                          is_anonymous, created_at, updated_at)
  values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          p_email, '', p_anon, p_created, p_created);
  return u;
end;
$$;

create function pg_temp.uid(p_email text) returns uuid
language sql stable as $$ select id from auth.users where email = p_email $$;

-- The JWT the auth server issues names its session (review 18-I1: an ended session reads nothing), so a user's
-- claims name one of its live sessions: an existing one, else a new one.
create function pg_temp.session_of(u uuid) returns uuid security definer
language plpgsql as $$
declare s uuid := (select id from auth.sessions where user_id = u order by created_at limit 1);
begin
  if s is null then
    s := gen_random_uuid();
    insert into auth.sessions (id, user_id, created_at, updated_at) values (s, u, now(), now());
  end if;
  return s;
end;
$$;

create function pg_temp.claims(u uuid) returns void
language sql as $$
  select set_config('request.jwt.claims',
                    case when u is null then ''
                         else json_build_object('sub', u, 'role', 'authenticated', 'session_id', pg_temp.session_of(u))::text end,
                    true)
$$;

-- 1. Signup trigger and defaults ---------------------------------------------
do $$
declare
  u1 uuid := pg_temp.mk_user('smoke1@test.local');
  u2 uuid := pg_temp.mk_user('smoke2@test.local');
  p  public.profiles;
  n  int;
begin
  select count(*) into n from public.profiles where id in (u1, u2);
  assert n = 2, format('handle_new_user made %s profiles, expected 2', n);

  select * into p from public.profiles where id = u1;
  assert p.subscription_status = 'free', format('subscription_status default %s', p.subscription_status);
  assert p.morning_time = time '09:00', format('morning_time default %s', p.morning_time);
  assert p.evening_time = time '20:00', format('evening_time default %s', p.evening_time);
  assert p.offers_opt_in = false, 'offers_opt_in default is not false';
  assert p.notification_asks = 0, format('notification_asks default %s', p.notification_asks);
  assert p.baseline_scores is null, 'baseline_scores default is not null';

  raise notice '1 signup and defaults passed';
end $$;

-- 2. Runs: enrolled_on, the sequence check, one active, the insert policy ----
do $$
declare
  u1 uuid := pg_temp.uid('smoke1@test.local');
  n  int;
begin
  perform pg_temp.claims(u1);
  set local role authenticated;

  insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
  values (u1, 1, 'Showing up fully', 'canonical', pg_temp.seq('a'), date '2026-01-05');

  select count(*) into n from public.user_programs where user_id = u1 and status = 'active';
  assert n = 1, format('u1 sees %s active runs, expected 1', n);

  begin
    insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
    values (u1, 2, 'Second', 'canonical', pg_temp.seq('b'), date '2026-01-05');
    assert false, 'a second active run was not rejected';
  exception when sqlstate '23505' then null;
  end;

  begin
    insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
    values (u1, 3, 'Short', 'canonical', (pg_temp.seq('c'))[1:19], date '2026-01-05');
    assert false, 'a 19-action sequence was not rejected';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
    values (u1, 3, 'Repeat', 'canonical', (pg_temp.seq('c'))[1:19] || 'c01'::text, date '2026-01-05');
    assert false, 'a sequence with a repeated id was not rejected';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.user_programs (user_id, program_id, program_name, profile, sequence)
    values (u1, 3, 'No day', 'canonical', pg_temp.seq('c'));
    assert false, 'a run without enrolled_on was not rejected';
  exception when sqlstate '23502' then null;
  end;

  begin
    insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on, status)
    values (u1, 3, 'Done already', 'canonical', pg_temp.seq('c'), date '2026-01-05', 'completed');
    assert false, 'a run inserted as completed was not rejected';
  exception when sqlstate '42501' then null;
  end;

  reset role;
  raise notice '2 runs passed';
end $$;

-- 3. Twenty completions in order, with a pulled-forward second on two days ---
-- Slots 3 and 9 are pulled forward onto the day of slots 2 and 8.
do $$
declare
  u1  uuid := pg_temp.uid('smoke1@test.local');
  run uuid;
  s   int;
  n   int;
  d   date;
begin
  perform pg_temp.claims(u1);
  set local role authenticated;
  select id into run from public.user_programs where user_id = u1 and program_id = 1;

  for s in 1..20 loop
    d := date '2026-01-05' + (s - 1 - (s >= 3)::int - (s >= 9)::int);
    insert into public.user_action_completions
      (user_program_id, slot, action_id, dimension, day_key, pulled_forward, completed_at)
    values (run, s, 'a' || lpad(s::text, 2, '0'), 'presence', d, s in (3, 9),
            timestamptz '2000-01-01');
  end loop;

  select count(*) into n from public.user_action_completions where user_program_id = run;
  assert n = 20, format('expected 20 completions, got %s', n);

  select count(*) into n from public.user_action_completions
   where user_program_id = run and user_id = u1 and completed_at > now() - interval '1 minute';
  assert n = 20, 'user_id did not default to the caller, or completed_at kept the client''s value';

  select count(*) into n from public.user_action_completions
   where user_program_id = run and day_key = date '2026-01-06';
  assert n = 2, format('2026-01-06 should hold slots 2 and 3, holds %s', n);

  reset role;
  raise notice '3 twenty in order passed';
end $$;

-- Cases 4 to 8 need a run part-way through: smoke3, slots 1 to 3 done,
-- slot 1 on 01-05, slots 2 and 3 (pulled forward) on 01-06.
do $$
declare
  u3  uuid := pg_temp.mk_user('smoke3@test.local');
  run uuid;
begin
  insert into public.user_programs (id, user_id, program_id, program_name, profile, sequence, enrolled_on)
  values (gen_random_uuid(), u3, 1, 'Showing up fully', 'canonical', pg_temp.seq('a'), date '2026-01-05')
  returning id into run;

  perform pg_temp.claims(u3);
  set local role authenticated;
  insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, pulled_forward)
  values (run, 1, 'a01', 'presence', date '2026-01-05', false);
  insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, pulled_forward)
  values (run, 2, 'a02', 'presence', date '2026-01-06', false);
  insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, pulled_forward)
  values (run, 3, 'a03', 'presence', date '2026-01-06', true);
  reset role;
end $$;

-- 4. Out of order ------------------------------------------------------------
do $$
declare
  u3  uuid := pg_temp.uid('smoke3@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke3@test.local'));
begin
  perform pg_temp.claims(u3);
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key)
    values (run, 5, 'a05', 'presence', date '2026-01-07');
    assert false, 'slot 5 before slot 4 was not rejected';
  exception when sqlstate 'GP002' then null;
  end;
  reset role;
  raise notice '4 out of order passed';
end $$;

-- 5. The action matches the frozen sequence ----------------------------------
do $$
declare
  u3  uuid := pg_temp.uid('smoke3@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke3@test.local'));
begin
  perform pg_temp.claims(u3);
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key)
    values (run, 4, 'a05', 'presence', date '2026-01-07');
    assert false, 'slot 4 with the wrong action was not rejected';
  exception when sqlstate 'GP003' then null;
  end;
  reset role;
  raise notice '5 action matches the sequence passed';
end $$;

-- 6. A repeat reads as a repeat ----------------------------------------------
do $$
declare
  u3  uuid := pg_temp.uid('smoke3@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke3@test.local'));
begin
  perform pg_temp.claims(u3);
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key)
    values (run, 2, 'a02', 'presence', date '2026-01-06');
    assert false, 'a repeat of slot 2 was not rejected';
  exception when sqlstate '23505' then null;
  end;
  reset role;
  raise notice '6 repeat passed';
end $$;

-- 7. A second action on a day must be pulled forward -------------------------
do $$
declare
  u3  uuid := pg_temp.uid('smoke3@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke3@test.local'));
begin
  perform pg_temp.claims(u3);
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, pulled_forward)
    values (run, 4, 'a04', 'presence', date '2026-01-05', false);
    assert false, 'a second action on 01-05 without pulled_forward was not rejected';
  exception when sqlstate 'GP005' then null;
  end;
  reset role;
  raise notice '7 second must be pulled passed';
end $$;

-- 8. Two a day ----------------------------------------------------------------
do $$
declare
  u3  uuid := pg_temp.uid('smoke3@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke3@test.local'));
begin
  perform pg_temp.claims(u3);
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, pulled_forward)
    values (run, 4, 'a04', 'presence', date '2026-01-06', true);
    assert false, 'a third action on 01-06 was not rejected';
  exception when sqlstate 'GP004' then null;
  end;
  reset role;
  raise notice '8 two a day passed';
end $$;

-- 9. Events and completion ----------------------------------------------------
do $$
declare
  u1  uuid := pg_temp.uid('smoke1@test.local');
  run public.user_programs;
  n   int;
  sl  int[];
begin
  select * into run from public.user_programs where user_id = u1 and program_id = 1;

  select count(*) into n from public.user_event_queue where user_id = u1 and event_type = 'stage_complete';
  assert n = 3, format('expected 3 stage_complete, got %s', n);
  select count(*) into n from public.user_event_queue where user_id = u1 and event_type = 'program_complete';
  assert n = 1, format('expected 1 program_complete, got %s', n);
  select count(*) into n from public.user_event_queue where user_id = u1;
  assert n = 4, format('expected 4 events in all, got %s', n);

  select count(*) into n from public.user_event_queue
   where user_id = u1 and payload ->> 'user_program_id' <> run.id::text;
  assert n = 0, format('%s events name another run', n);

  select array_agg((payload ->> 'slot')::int order by (payload ->> 'slot')::int) into sl
    from public.user_event_queue where user_id = u1;
  assert sl = array[5, 10, 15, 20], format('event slots %s, expected {5,10,15,20}', sl);

  select (payload ->> 'slot')::int into n from public.user_event_queue
   where user_id = u1 and event_type = 'program_complete';
  assert n = 20, format('program_complete at slot %s', n);

  assert run.status = 'completed', format('run status %s after slot 20', run.status);
  assert run.completed_at is not null, 'run completed_at not set after slot 20';

  raise notice '9 events and completion passed';
end $$;

-- 10. The run must be active and yours ---------------------------------------
do $$
declare
  u2  uuid := pg_temp.uid('smoke2@test.local');
  u3  uuid := pg_temp.uid('smoke3@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke3@test.local'));
begin
  -- Someone else's run (user_id defaults to the caller).
  perform pg_temp.claims(u2);
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, pulled_forward)
    values (run, 4, 'a04', 'presence', date '2026-01-07', false);
    assert false, 'a completion on another user''s run was not rejected';
  exception when sqlstate 'GP001' then null;
  end;
  reset role;

  -- A run that is no longer active.
  update public.user_programs set status = 'abandoned' where id = run;
  perform pg_temp.claims(u3);
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, pulled_forward)
    values (run, 4, 'a04', 'presence', date '2026-01-07', false);
    assert false, 'a completion on an abandoned run was not rejected';
  exception when sqlstate 'GP001' then null;
  end;
  reset role;

  raise notice '10 run must be active passed';
end $$;

-- 11. Once per program --------------------------------------------------------
do $$
declare
  u1 uuid := pg_temp.uid('smoke1@test.local');
  n  int;
begin
  perform pg_temp.claims(u1);
  set local role authenticated;
  begin
    insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
    values (u1, 1, 'Showing up fully', 'canonical', pg_temp.seq('a'), date '2026-02-01');
    assert false, 're-enrolling in a completed program was not rejected';
  exception when sqlstate '23505' then null;
  end;

  insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
  values (u1, 2, 'Second', 'canonical', pg_temp.seq('b'), date '2026-02-01');
  select count(*) into n from public.user_programs where user_id = u1 and status = 'active';
  assert n = 1, format('expected the program 2 run active, %s active', n);

  reset role;
  raise notice '11 once per program passed';
end $$;

-- 12. Swaps -------------------------------------------------------------------
do $$
declare
  u1  uuid := pg_temp.uid('smoke1@test.local');
  u4  uuid := pg_temp.mk_user('smoke4@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke1@test.local') and program_id = 2);
  r4  uuid;
  seq text[];
begin
  perform pg_temp.claims(u1);
  set local role authenticated;

  insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id,
                                 replacement_action_id, kind, reason)
  values (run, 1, 2, 'canonical', 'b01', 'x01', 'backup', 'too_much');
  select sequence into seq from public.user_programs where id = run;
  assert seq[1] = 'x01', format('swap did not rewrite slot 1: %s', seq[1]);
  assert seq[2] = 'b02', 'swap touched another slot';

  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values (run, 2, 3, 'canonical', 'b02', 'x02', 'alternate');
    assert false, 'a swap with the wrong program was not rejected';
  exception when sqlstate 'GP106' then null;
  end;

  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values (run, 2, 2, 'ldr', 'b02', 'x02', 'alternate');
    assert false, 'a swap with the wrong profile was not rejected';
  exception when sqlstate 'GP106' then null;
  end;

  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values (run, 2, 2, 'canonical', 'b03', 'x02', 'alternate');
    assert false, 'a swap with the wrong original was not rejected';
  exception when sqlstate 'GP104' then null;
  end;

  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values (run, 2, 2, 'canonical', 'b02', 'b05', 'alternate');
    assert false, 'a replacement already in the run was not rejected';
  exception when sqlstate 'GP105' then null;
  end;

  insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
  values (run, 2, 2, 'canonical', 'b02', 'x02', 'alternate');

  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values (run, 3, 2, 'canonical', 'b03', 'x03', 'backup');
    assert false, 'a third swap was not rejected';
  exception when sqlstate 'GP102' then null;
  end;

  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values (run, 1, 2, 'canonical', 'b01', 'x01', 'backup');
    assert false, 'the same slot swapped twice was not rejected';
  exception when sqlstate '23505' then null;
  end;
  reset role;

  -- A done slot, on a fresh run.
  insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
  values (u4, 1, 'Showing up fully', 'ldr', pg_temp.seq('a'), date '2026-01-05')
  returning id into r4;
  perform pg_temp.claims(u4);
  set local role authenticated;
  insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key)
  values (r4, 1, 'a01', 'presence', date '2026-01-05');
  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values (r4, 1, 1, 'ldr', 'a01', 'x01', 'backup');
    assert false, 'a swap on a done slot was not rejected';
  exception when sqlstate 'GP103' then null;
  end;
  reset role;

  -- A run no longer active: smoke3's, abandoned in case 10.
  perform pg_temp.claims(pg_temp.uid('smoke3@test.local'));
  set local role authenticated;
  begin
    insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
    values ((select id from public.user_programs where program_id = 1), 5, 1, 'canonical', 'a05', 'x05', 'backup');
    assert false, 'a swap on an abandoned run was not rejected';
  exception when sqlstate 'GP101' then null;
  end;
  reset role;

  raise notice '12 swaps passed';
end $$;

-- 13. Baseline: write-once and shape ------------------------------------------
do $$
declare
  u1 uuid := pg_temp.uid('smoke1@test.local');
  u2 uuid := pg_temp.uid('smoke2@test.local');
  n  int;
begin
  perform pg_temp.claims(u2);
  set local role authenticated;
  update public.profiles
     set baseline_scores = '{"presence":42,"expression":38,"initiative":51,"resilience":60,"curiosity":55,"reliability":47.5}'
   where id = u2;
  get diagnostics n = row_count;
  assert n = 1, format('baseline: null to scores updated %s rows', n);

  begin
    update public.profiles
       set baseline_scores = '{"presence":43,"expression":38,"initiative":51,"resilience":60,"curiosity":55,"reliability":47.5}'
     where id = u2;
    assert false, 'baseline: a second write was not rejected';
  exception when sqlstate 'GP201' then null;
  end;

  begin
    update public.profiles set baseline_scores = null where id = u2;
    assert false, 'baseline: clearing it was not rejected';
  exception when sqlstate 'GP201' then null;
  end;

  -- The shape, on a user with no baseline yet (also proves the private helper
  -- runs under a check constraint as authenticated).
  perform pg_temp.claims(u1);
  begin
    update public.profiles
       set baseline_scores = '{"presence":42,"expression":38,"initiative":51,"resilience":60,"curiosity":55}'
     where id = u1;
    assert false, 'baseline: scores missing a key were accepted';
  exception when sqlstate '23514' then null;
  end;
  begin
    update public.profiles
       set baseline_scores = '{"presence":101,"expression":38,"initiative":51,"resilience":60,"curiosity":55,"reliability":47}'
     where id = u1;
    assert false, 'baseline: a score of 101 was accepted';
  exception when sqlstate '23514' then null;
  end;
  begin
    update public.profiles
       set baseline_scores = '{"presence":"42","expression":38,"initiative":51,"resilience":60,"curiosity":55,"reliability":47}'
     where id = u1;
    assert false, 'baseline: a string score was accepted';
  exception when sqlstate '23514' then null;
  end;
  begin
    update public.profiles
       set baseline_scores = '{"presence":42,"expression":38,"initiative":51,"resilience":60,"curiosity":55,"reliability":47,"kindness":5}'
     where id = u1;
    assert false, 'baseline: a seventh key was accepted';
  exception when sqlstate '23514' then null;
  end;
  reset role;

  raise notice '13 baseline passed';
end $$;

-- 14. Completion freeze and checks --------------------------------------------
do $$
declare
  u1  uuid := pg_temp.uid('smoke1@test.local');
  cid uuid := (select c.id from public.user_action_completions c
                 join public.user_programs p on p.id = c.user_program_id
                where c.user_id = pg_temp.uid('smoke1@test.local') and p.program_id = 1 and c.slot = 1);
  u2  uuid := pg_temp.uid('smoke2@test.local');
  r2  uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke1@test.local') and program_id = 2);
  c   public.user_action_completions;
  n   int;
begin
  perform pg_temp.claims(u1);
  set local role authenticated;

  update public.user_action_completions
     set feedback = 'smiled', note = 'we laughed', celebration_line = 'A good start.'
   where id = cid;
  get diagnostics n = row_count;
  assert n = 1, format('freeze: owner updated %s rows', n);
  select * into c from public.user_action_completions where id = cid;
  assert c.feedback = 'smiled' and c.note = 'we laughed' and c.celebration_line = 'A good start.',
    'freeze: feedback, note or celebration_line did not stick';

  begin update public.user_action_completions set user_id = u2 where id = cid;
    assert false, 'freeze: user_id changed';
  exception when sqlstate 'GP010' then null; end;
  begin update public.user_action_completions
           set user_program_id = r2 where id = cid;
    assert false, 'freeze: user_program_id changed';
  exception when sqlstate 'GP010' then null; end;
  begin update public.user_action_completions set slot = 2 where id = cid;
    assert false, 'freeze: slot changed';
  exception when sqlstate 'GP010' then null; end;
  begin update public.user_action_completions set action_id = 'zzz' where id = cid;
    assert false, 'freeze: action_id changed';
  exception when sqlstate 'GP010' then null; end;
  begin update public.user_action_completions set day_key = date '2030-01-01' where id = cid;
    assert false, 'freeze: day_key changed';
  exception when sqlstate 'GP010' then null; end;
  begin update public.user_action_completions set dimension = 'curiosity' where id = cid;
    assert false, 'freeze: dimension changed';
  exception when sqlstate 'GP010' then null; end;
  begin update public.user_action_completions set pulled_forward = true where id = cid;
    assert false, 'freeze: pulled_forward changed';
  exception when sqlstate 'GP010' then null; end;
  begin update public.user_action_completions set completed_at = now() - interval '1 day' where id = cid;
    assert false, 'freeze: completed_at changed';
  exception when sqlstate 'GP010' then null; end;

  begin update public.user_action_completions set feedback = 'brilliant' where id = cid;
    assert false, 'feedback brilliant was accepted';
  exception when sqlstate '23514' then null; end;
  begin update public.user_action_completions set note = repeat('x', 501) where id = cid;
    assert false, 'a 501-character note was accepted';
  exception when sqlstate '23514' then null; end;
  update public.user_action_completions set note = repeat('x', 500) where id = cid;

  reset role;
  raise notice '14 completion freeze passed';
end $$;

-- 15. Event freeze ------------------------------------------------------------
do $$
declare
  u1  uuid := pg_temp.uid('smoke1@test.local');
  eid uuid := (select id from public.user_event_queue
                where user_id = pg_temp.uid('smoke1@test.local') and event_type = 'stage_complete'
                order by created_at, (payload ->> 'slot')::int limit 1);
  n   int;
begin
  perform pg_temp.claims(u1);
  set local role authenticated;

  update public.user_event_queue set processed_at = now() where id = eid;
  get diagnostics n = row_count;
  assert n = 1, format('event: owner acknowledged %s rows', n);

  begin update public.user_event_queue set event_type = 'program_complete' where id = eid;
    assert false, 'event: event_type changed';
  exception when sqlstate 'GP202' then null; end;
  begin update public.user_event_queue set payload = payload || '{"slot": 6}' where id = eid;
    assert false, 'event: payload changed';
  exception when sqlstate 'GP202' then null; end;

  reset role;
  raise notice '15 event freeze passed';
end $$;

-- 16. Day rows ----------------------------------------------------------------
do $$
declare
  u1  uuid := pg_temp.uid('smoke1@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke1@test.local') and program_id = 2);
  d   public.user_days;
begin
  perform pg_temp.claims(u1);
  set local role authenticated;

  insert into public.user_days (user_program_id, day_key, slot)
  values (run, date '2026-02-01', 3);
  select * into d from public.user_days where user_program_id = run and day_key = date '2026-02-01';
  assert d.state = 'waiting' and d.user_id = u1 and d.one_more = false,
    format('day: defaults wrong (state %s, user %s, one_more %s)', d.state, d.user_id, d.one_more);

  insert into public.user_days (user_program_id, day_key, slot, state, remind_at)
  values (run, date '2026-02-01', 3, 'active', timestamptz '2026-02-01 18:00+00')
  on conflict (user_program_id, day_key) do update
    set state = excluded.state, remind_at = excluded.remind_at;
  select * into d from public.user_days where user_program_id = run and day_key = date '2026-02-01';
  assert d.state = 'active' and d.remind_at = timestamptz '2026-02-01 18:00+00',
    format('day: upsert did not stick (state %s, remind_at %s)', d.state, d.remind_at);

  begin update public.user_days set state = 'later' where user_program_id = run;
    assert false, 'day: state later was accepted';
  exception when sqlstate '23514' then null; end;
  begin update public.user_days set closed_by = 'system' where user_program_id = run;
    assert false, 'day: closed_by system was accepted';
  exception when sqlstate '23514' then null; end;
  update public.user_days set state = 'closed', closed_by = 'notification' where user_program_id = run;

  reset role;
  raise notice '16 day rows passed';
end $$;

-- 17. RLS isolation on all six tables -----------------------------------------
do $$
declare
  u1  uuid := pg_temp.uid('smoke1@test.local');
  u2  uuid := pg_temp.uid('smoke2@test.local');
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke1@test.local') and program_id = 2);
  u4  uuid := pg_temp.uid('smoke4@test.local');
  r4  uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke4@test.local'));
  seq text[];
  n   int;
begin
  perform pg_temp.claims(u2);
  set local role authenticated;

  select count(*) into n from public.profiles;
  assert n = 1, format('RLS: u2 sees %s profiles', n);
  select count(*) into n from public.profiles where id = u2;
  assert n = 1, 'RLS: u2 cannot see its own profile';
  select count(*) into n from public.user_programs where user_id = u1;
  assert n = 0, format('RLS: u2 sees %s of u1''s runs', n);
  select count(*) into n from public.user_action_completions where user_id = u1;
  assert n = 0, format('RLS: u2 sees %s of u1''s completions', n);
  select count(*) into n from public.user_days where user_id = u1;
  assert n = 0, format('RLS: u2 sees %s of u1''s days', n);
  select count(*) into n from public.user_swaps where user_id = u1;
  assert n = 0, format('RLS: u2 sees %s of u1''s swaps', n);
  select count(*) into n from public.user_event_queue where user_id = u1;
  assert n = 0, format('RLS: u2 sees %s of u1''s events', n);

  begin
    insert into public.user_days (user_program_id, day_key, slot, user_id)
    values (run, date '2026-03-01', 3, u2);
    assert false, 'RLS: u2 inserted a day row on u1''s run';
  exception when sqlstate '42501' then null;
  end;

  -- A completion on u1's run. The before-insert trigger runs before the
  -- policy's check and would answer GP001 first (case 10), so it is switched
  -- off here (inside this rolled-back transaction) to prove the policy alone.
  reset role;
  alter table public.user_action_completions disable trigger user_action_completions_check;
  set local role authenticated;
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, user_id)
    values (run, 3, 'b03', 'presence', date '2026-03-01', u2);
    assert false, 'RLS: u2 inserted a completion on u1''s run';
  exception when sqlstate '42501' then null;
  end;
  reset role;
  alter table public.user_action_completions enable trigger user_action_completions_check;
  set local role authenticated;

  -- The swap's before-insert trigger runs before the policy's check, so the
  -- trigger's own ownership rule answers first.
  begin
    insert into public.user_swaps (user_program_id, slot, user_id, program_id, profile,
                                   original_action_id, replacement_action_id, kind)
    values (run, 4, u2, 2, 'canonical', 'b04', 'x04', 'backup');
    assert false, 'RLS: u2 inserted a swap on u1''s run';
  exception when sqlstate 'GP101' then null;
  end;

  update public.user_days set state = 'closed' where user_id = u1;
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u2 updated %s of u1''s days', n);
  update public.user_action_completions set note = 'forged' where user_id = u1;
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u2 updated %s of u1''s completions', n);
  update public.user_event_queue set processed_at = now() where user_id = u1;
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u2 acknowledged %s of u1''s events', n);
  update public.profiles set sealed_letter = 'forged' where id = u1;
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u2 updated u1''s profile (%s rows)', n);
  -- Writing as another user: u2 sends smoke4's user_id on smoke4's run, with
  -- the run's true next slot and action. The triggers pass (the run is that
  -- user_id's); only the policies' user_id = auth.uid() refuses.
  begin
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key, user_id)
    values (r4, 2, 'a02', 'presence', date '2026-01-06', u4);
    assert false, 'RLS: u2 inserted a completion as smoke4';
  exception when sqlstate '42501' then null;
  end;
  begin
    insert into public.user_swaps (user_program_id, slot, user_id, program_id, profile,
                                   original_action_id, replacement_action_id, kind)
    values (r4, 3, u4, 1, 'ldr', 'a03', 'x03', 'backup');
    assert false, 'RLS: u2 inserted a swap as smoke4';
  exception when sqlstate '42501' then null;
  end;
  reset role;

  -- No client updates a run, not even its owner: the frozen sequence and the
  -- status are the triggers' alone.
  perform pg_temp.claims(u1);
  set local role authenticated;
  update public.user_programs set sequence[1] = 'zz' where user_id = u1;
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u1 rewrote the sequence of %s of its runs', n);
  update public.user_programs set status = 'abandoned', completed_at = now() where user_id = u1;
  get diagnostics n = row_count;
  assert n = 0, format('RLS: u1 changed the status of %s of its runs', n);
  reset role;
  select sequence into seq from public.user_programs where id = run;
  assert seq[1] = 'x01', format('RLS: the run''s slot 1 is now %s', seq[1]);
  select count(*) into n from public.user_programs where id = run and status = 'active';
  assert n = 1, 'RLS: the run is no longer active';

  reset role;
  raise notice '17 RLS isolation passed';
end $$;

-- 18. Profile constraints ------------------------------------------------------
do $$
declare
  u1 uuid := pg_temp.uid('smoke1@test.local');
  p  public.profiles;
begin
  perform pg_temp.claims(u1);
  set local role authenticated;

  begin update public.profiles set onboarding_free_text = repeat('x', 1001) where id = u1;
    assert false, 'profile: 1001-character free text accepted';
  exception when sqlstate '23514' then null; end;
  begin update public.profiles set sealed_letter = repeat('x', 161) where id = u1;
    assert false, 'profile: 161-character letter accepted';
  exception when sqlstate '23514' then null; end;
  begin update public.profiles set subscription_status = 'trial' where id = u1;
    assert false, 'profile: subscription_status trial accepted';
  exception when sqlstate '23514' then null; end;
  begin update public.profiles set relationship_age_months = 1201 where id = u1;
    assert false, 'profile: 1201 months accepted';
  exception when sqlstate '23514' then null; end;
  begin update public.profiles set blindspot_dimension = 'kindness' where id = u1;
    assert false, 'profile: blind spot kindness accepted';
  exception when sqlstate '23514' then null; end;

  update public.profiles
     set onboarding_free_text = repeat('x', 1000), sealed_letter = repeat('x', 160),
         sealed_letter_at = now(), sealed_letter_asked_at = now(),
         morning_time = '07:30', morning_time_changed_on = date '2026-01-05', evening_time = '21:15',
         offers_opt_in = true, notification_asks = 2, soft_offer_seen_at = now(),
         paywall_first_seen_at = now(), relationship_age_months = 1200,
         blindspot_dimension = 'expression', subscription_status = 'paid'
   where id = u1;
  select * into p from public.profiles where id = u1;
  assert p.morning_time = time '07:30' and p.evening_time = time '21:15'
     and p.offers_opt_in and p.notification_asks = 2 and p.relationship_age_months = 1200,
    'profile: times and flags did not stick';

  reset role;
  raise notice '18 profile constraints passed';
end $$;

-- 19. take_analysis_call: the analysis spend cap (ruling 18) -------------------
-- The edge function calls it with the service role (here: the test's own role,
-- which owns nothing the function checks). Days are UTC days.
do $$
declare
  u1    uuid := pg_temp.uid('smoke1@test.local');
  u7    uuid := pg_temp.mk_user('smoke7@test.local');
  u8    uuid := pg_temp.mk_user('smoke8@test.local');
  today date := (now() at time zone 'utc')::date;
  i     int;
  n     int;
  b     boolean;
begin
  -- Start from a known count: the local database may hold real calls today.
  delete from private.analysis_call_days where day = today;

  -- Five a user a day; the sixth is refused and counts nowhere.
  for i in 1..5 loop
    assert public.take_analysis_call(u7, 5, 500), format('cap: call %s of 5 refused', i);
  end loop;
  assert not public.take_analysis_call(u7, 5, 500), 'cap: a sixth call in a day was granted';
  select c.n into n from private.analysis_calls c where c.user_id = u7 and c.day = today;
  assert n = 5, format('cap: the user count reads %s, expected 5', n);
  select d.n into n from private.analysis_call_days d where d.day = today;
  assert n = 5, format('cap: the refused call was counted (the day reads %s)', n);
  assert public.take_analysis_call(u8, 5, 500), 'cap: one user''s count held another';

  -- 500 in all a day: at 499 one more passes, then everyone is refused.
  update private.analysis_call_days set n = 499 where day = today;
  assert public.take_analysis_call(u1, 5, 500), 'cap: the 500th call of the day was refused';
  assert not public.take_analysis_call(u1, 5, 500), 'cap: a 501st call of the day was granted';
  assert not public.take_analysis_call(u8, 5, 500), 'cap: the day total did not hold another user';
  select d.n into n from private.analysis_call_days d where d.day = today;
  assert n = 500, format('cap: the day reads %s past the total, expected 500', n);

  -- The day boundary: yesterday's full counts do not hold today, and the
  -- user's earlier day is dropped on their next call.
  delete from private.analysis_calls where user_id = u8;
  insert into private.analysis_calls (user_id, day, n) values (u8, today - 1, 5);
  update private.analysis_call_days set n = 0 where day = today;
  insert into private.analysis_call_days (day, n) values (today - 1, 500)
    on conflict (day) do update set n = 500;
  assert public.take_analysis_call(u8, 5, 500), 'cap: yesterday''s full counts held today';
  assert not exists (select 1 from private.analysis_calls where user_id = u8 and day < today),
    'cap: the user''s earlier day was kept';
  select c.n into n from private.analysis_calls c where c.user_id = u8 and c.day = today;
  assert n = 1, format('cap: the new day starts at %s, expected 1', n);
  select d.n into n from private.analysis_call_days d where d.day = today - 1;
  assert n = 500, 'cap: yesterday''s total changed';

  begin
    b := public.take_analysis_call(null, 5, 500);
    assert false, 'cap: ran with no user';
  exception when sqlstate '22004' then null; end;

  -- Neither a signed-in user nor anon can execute it or read the counts.
  assert not has_function_privilege('authenticated', 'public.take_analysis_call(uuid, integer, integer)', 'execute'),
    'cap: authenticated can execute take_analysis_call';
  assert not has_function_privilege('anon', 'public.take_analysis_call(uuid, integer, integer)', 'execute'),
    'cap: anon can execute take_analysis_call';
  assert has_function_privilege('service_role', 'public.take_analysis_call(uuid, integer, integer)', 'execute'),
    'cap: service_role cannot execute take_analysis_call';

  perform pg_temp.claims(u1);
  set local role authenticated;
  begin
    b := public.take_analysis_call(u1, 5, 500);
    assert false, 'cap: a signed-in user executed take_analysis_call';
  exception when sqlstate '42501' then null; end;
  begin
    perform 1 from private.analysis_calls;
    assert false, 'cap: a signed-in user read analysis_calls';
  exception when sqlstate '42501' then null; end;
  begin
    perform 1 from private.analysis_call_days;
    assert false, 'cap: a signed-in user read analysis_call_days';
  exception when sqlstate '42501' then null; end;
  reset role;

  perform pg_temp.claims(null);
  set local role anon;
  begin
    b := public.take_analysis_call(u1, 5, 500);
    assert false, 'cap: anon executed take_analysis_call';
  exception when sqlstate '42501' then null; end;
  begin
    perform 1 from private.analysis_calls;
    assert false, 'cap: anon read analysis_calls';
  exception when sqlstate '42501' then null; end;
  begin
    perform 1 from private.analysis_call_days;
    assert false, 'cap: anon read analysis_call_days';
  exception when sqlstate '42501' then null; end;
  reset role;

  -- Deleting an account takes its counts with it, and keeps the day's total.
  update private.analysis_call_days set n = 7 where day = today;
  delete from auth.users where id = u7;
  assert not exists (select 1 from private.analysis_calls where user_id = u7),
    'cap: a deleted user''s counts were kept';
  select d.n into n from private.analysis_call_days d where d.day = today;
  assert n = 7, 'cap: deleting a user changed the day''s total';

  -- email_in_use is gone, with its table.
  assert to_regprocedure('public.email_in_use(text)') is null, 'email_in_use still exists';
  assert to_regclass('private.email_checks') is null, 'private.email_checks still exists';

  raise notice '19 take_analysis_call passed';
end $$;

-- 20. delete_account and the cascade ------------------------------------------
do $$
declare
  u1     uuid := pg_temp.uid('smoke1@test.local');
  u5     uuid := pg_temp.mk_user('smoke5@test.local');
  r5     uuid;
  s      int;
  n      int;
  before int;
begin
  -- A user with a run, five completions (so an event), a day row and a swap.
  insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
  values (u5, 1, 'Showing up fully', 'canonical', pg_temp.seq('a'), date '2026-01-05')
  returning id into r5;

  perform pg_temp.claims(u5);
  set local role authenticated;
  for s in 1..5 loop
    insert into public.user_action_completions (user_program_id, slot, action_id, dimension, day_key)
    values (r5, s, 'a' || lpad(s::text, 2, '0'), 'presence', date '2026-01-04' + s);
  end loop;
  insert into public.user_days (user_program_id, day_key, slot) values (r5, date '2026-01-10', 6);
  insert into public.user_swaps (user_program_id, slot, program_id, profile, original_action_id, replacement_action_id, kind)
  values (r5, 6, 1, 'canonical', 'a06', 'x06', 'backup');
  reset role;

  select count(*) into n from public.user_event_queue where user_id = u5;
  assert n = 1, format('delete: setup expected 1 event, got %s', n);

  select (select count(*) from public.user_programs where user_id = u1)
       + (select count(*) from public.user_action_completions where user_id = u1)
       + (select count(*) from public.user_days where user_id = u1)
       + (select count(*) from public.user_swaps where user_id = u1)
       + (select count(*) from public.user_event_queue where user_id = u1)
    into before;

  perform pg_temp.claims(u5);
  set local role authenticated;
  perform public.delete_account();
  reset role;

  select count(*) into n from auth.users where id = u5;
  assert n = 0, 'delete: the auth user is still there';
  select count(*) into n from public.profiles where id = u5;
  assert n = 0, 'delete: the profile is still there';
  select (select count(*) from public.user_programs where user_id = u5)
       + (select count(*) from public.user_action_completions where user_id = u5)
       + (select count(*) from public.user_days where user_id = u5)
       + (select count(*) from public.user_swaps where user_id = u5)
       + (select count(*) from public.user_event_queue where user_id = u5)
    into n;
  assert n = 0, format('delete: %s rows left in the five tables', n);

  select (select count(*) from public.user_programs where user_id = u1)
       + (select count(*) from public.user_action_completions where user_id = u1)
       + (select count(*) from public.user_days where user_id = u1)
       + (select count(*) from public.user_swaps where user_id = u1)
       + (select count(*) from public.user_event_queue where user_id = u1)
    into n;
  assert n = before, format('delete: u1 had %s rows, now %s', before, n);
  select count(*) into n from auth.users where id = u1;
  assert n = 1, 'delete: u1 is gone too';

  perform pg_temp.claims(null);
  begin
    perform public.delete_account();
    assert false, 'delete: ran with no claims';
  exception when sqlstate '42501' then null;
  end;

  assert not has_function_privilege('anon', 'public.delete_account()', 'execute'),
    'delete: anon can execute delete_account';

  raise notice '20 delete_account passed';
end $$;

-- 21. The anonymous-user sweep -------------------------------------------------
do $$
declare
  old_bare  uuid := pg_temp.mk_user(null, true,  now() - interval '31 days');
  old_run   uuid := pg_temp.mk_user(null, true,  now() - interval '31 days');
  new_bare  uuid := pg_temp.mk_user(null, true,  now() - interval '1 day');
  real_old  uuid := pg_temp.mk_user('smoke6@test.local', false, now() - interval '31 days');
  n         int;
  due       int;
  has_cron  boolean;
begin
  insert into public.user_programs (user_id, program_id, program_name, profile, sequence, enrolled_on)
  values (old_run, 1, 'Showing up fully', 'canonical', pg_temp.seq('a'), date '2026-01-05');

  -- Old guests already in the database (a dev's) are swept too: count what is due first.
  select count(*) into due from auth.users u
   where u.is_anonymous and u.created_at < now() - interval '30 days'
     and not exists (select 1 from public.user_programs p where p.user_id = u.id);
  assert due >= 1, 'sweep: the test''s old guest is not due';

  n := private.sweep_anonymous_users();
  assert n = due, format('sweep: removed %s users, %s were due', n, due);

  select count(*) into n from auth.users where id = old_bare;
  assert n = 0, 'sweep: the old guest with no run is still there';
  select count(*) into n from auth.users where id in (old_run, new_bare, real_old);
  assert n = 3, format('sweep: removed a user it should keep (%s of 3 left)', n);

  assert not has_function_privilege('authenticated', 'private.sweep_anonymous_users()', 'execute'),
    'sweep: authenticated can execute it';

  select exists (select 1 from pg_extension where extname = 'pg_cron') into has_cron;
  if has_cron then
    execute 'select count(*) from cron.job where jobname = $1' into n using 'gp-sweep-anonymous-users';
    assert n = 1, 'sweep: pg_cron is loaded but the job is not scheduled';
    raise notice '21 sweep passed (pg_cron job scheduled)';
  else
    raise notice '21 sweep passed (pg_cron not loaded: the schedule check was skipped)';
  end if;
end $$;


-- 22. A confirmed claim ends the user's other sessions (migration 20261206000001, ruling 30) ---------------
-- Written as the auth server acts (phase B: every column it changes, logged on auth.users during a real /verify and a
-- real identity link; review 18 M10). The code's confirmation is separate updates in one transaction: is_anonymous,
-- then the email taken from email_change (armed first, case 23), then email_confirmed_at and metadata; then the
-- confirming request inserts its own session, and last_sign_in_at must not fire again. Run as postgres here (it may
-- not take supabase_auth_admin's role); phase B proves both triggers under the auth server itself over HTTP.
do $$
declare
  g   uuid;
  r   uuid;
  n   int;
  mk  text := $f$insert into auth.sessions (id, user_id, created_at, updated_at) values (gen_random_uuid(), $1, now(), now())$f$;
begin
  if to_regprocedure('private.end_other_sessions()') is null or to_regprocedure('public.arm_claim()') is null then
    raise notice '22 claim ends other sessions skipped (migrations 20261206000001/2 not applied)';
    return;
  end if;

  g := pg_temp.mk_user(null, true);
  r := pg_temp.mk_user('smoke22-real@test.local');
  execute mk using g;  -- the device that claimed
  execute mk using g;  -- another device of the same guest
  execute mk using r;

  -- The claim itself: still anonymous, the address pending. Nothing ends.
  update auth.users set email_change = 'smoke22@test.local', email_change_sent_at = now(),
                        email_change_token_new = 'h22' where id = g;
  select count(*) into n from auth.sessions where user_id = g;
  assert n = 2, format('22: a pending claim ended sessions (%s of 2 left)', n);

  -- The device that claimed arms it (case 23), then the code: the auth server's own sequence.
  perform pg_temp.claims(g);
  set local role authenticated;
  perform public.arm_claim();
  reset role;
  perform pg_temp.claims(null);
  update auth.users set is_anonymous = false where id = g;
  update auth.users set email = email_change, email_change = '', email_change_token_new = '' where id = g;
  update auth.users set email_confirmed_at = now() where id = g;
  update auth.users set raw_user_meta_data = '{"email_verified": true}' where id = g;
  select count(*) into n from auth.sessions where user_id = g;
  assert n = 0, format('22: the confirmation left %s earlier sessions', n);
  execute mk using g;
  update auth.users set last_sign_in_at = now() where id = g;
  select count(*) into n from auth.sessions where user_id = g;
  assert n = 1, format('22: the confirming session did not survive the later update (%s)', n);
  assert (select email = 'smoke22@test.local' and email_confirmed_at is not null and not is_anonymous
            from auth.users where id = g), '22: the claim was not confirmed';

  -- Another user's sessions are untouched; a confirmed user's unrelated update ends nothing.
  select count(*) into n from auth.sessions where user_id = r;
  assert n = 1, '22: another user''s session went';
  update auth.users set raw_user_meta_data = '{"x":1}' where id = r;
  select count(*) into n from auth.sessions where user_id = r;
  assert n = 1, '22: an unrelated update ended a session';

  -- Apple or Google linked onto a guest, as linkIdentityToUser writes it: is_anonymous, then the email alone from the
  -- identity, then every pending token cleared in a later update. The earlier sessions end; no arm is asked for, even
  -- with a claim pending on the same address (the provider's identity proves it).
  g := pg_temp.mk_user(null, true);
  execute mk using g;
  update auth.users set email_change = 'smoke22-apple@test.local', email_change_token_new = 'h22a' where id = g;
  update auth.users set is_anonymous = false where id = g;
  update auth.users set email = 'smoke22-apple@test.local' where id = g;
  update auth.users set email_change = '', email_change_token_new = '', email_change_sent_at = null where id = g;
  update auth.users set email_confirmed_at = now() where id = g;
  select count(*) into n from auth.sessions where user_id = g;
  assert n = 0, '22: a link onto a guest left its earlier session';
  assert (select email = 'smoke22-apple@test.local' from auth.users where id = g), '22: the link''s email was refused';

  assert not has_function_privilege('authenticated', 'private.end_other_sessions()', 'execute'),
    '22: authenticated can execute end_other_sessions';
  assert not has_function_privilege('anon', 'private.end_other_sessions()', 'execute'),
    '22: anon can execute end_other_sessions';
  assert (select prosecdef and proconfig = array['search_path=""'] from pg_proc
           where oid = 'private.end_other_sessions()'::regprocedure),
    '22: end_other_sessions is not security definer with an empty search_path';
  assert (select tgenabled = 'O' and (tgtype & 1) = 1 and (tgtype & 2) = 0 and (tgtype & 16) = 16 from pg_trigger
           where tgname = 'on_claim_confirmed' and tgrelid = 'auth.users'::regclass),
    '22: on_claim_confirmed is not an enabled AFTER UPDATE row trigger on auth.users';
  raise notice '22 claim ends other sessions passed';
end $$;

-- 23. A claim is confirmed only when its own session armed it (migration 20261206000002, rulings 30 and 34) ------
-- Review 18-C1: guest A and guest B hold the same pending address; a code typed on B's phone may be A's. The
-- confirmation (the update that takes the email from email_change) is refused unless the user it confirms armed it in
-- the last thirty seconds (migration 20261206000004); the refusal undoes the whole confirmation, sessions included (the auth server runs it in one
-- transaction: a subtransaction stands in for it here).
do $$
declare
  a   uuid := pg_temp.mk_user(null, true);
  b   uuid := pg_temp.mk_user(null, true);
  c   uuid := pg_temp.mk_user(null, true);
  n   int;
  st  text;
  mk  text := $f$insert into auth.sessions (id, user_id, created_at, updated_at) values (gen_random_uuid(), $1, now(), now())$f$;
  confirm text := $f$
    update auth.users set is_anonymous = false where id = $1;
    update auth.users set email = email_change, email_change = '', email_change_token_new = '' where id = $1;
  $f$;
begin
  if to_regprocedure('public.arm_claim()') is null then
    raise notice '23 a claim needs its own arm skipped (migration 20261206000002 not applied)';
    return;
  end if;
  execute mk using a;
  execute mk using b;
  update auth.users set email_change = 'smoke23@test.local', email_change_token_new = 'ha' where id = a;
  update auth.users set email_change = 'smoke23@test.local', email_change_token_new = 'hb' where id = b;

  -- No arm: refused, and nothing of the confirmation is left (A is still a guest, pending, with its session).
  begin
    execute replace(replace(confirm, '$1', quote_literal(a)), E'\n', ' ');
    assert false, '23: an unarmed confirmation went through';
  exception when sqlstate '42501' then
    get stacked diagnostics st = message_text;
    assert st = 'claim_not_armed', format('23: refused with %s', st);
  end;
  assert (select is_anonymous and email is null and email_change = 'smoke23@test.local' from auth.users where id = a),
    '23: the refused confirmation changed the guest';
  select count(*) into n from auth.sessions where user_id = a;
  assert n = 1, '23: the refused confirmation ended a session';

  -- B arms its own claim; A's code still cannot confirm A.
  perform pg_temp.claims(b);
  set local role authenticated;
  perform public.arm_claim();
  reset role;
  perform pg_temp.claims(null);
  begin
    execute replace(replace(confirm, '$1', quote_literal(a)), E'\n', ' ');
    assert false, '23: B''s arm let A''s claim be confirmed';
  exception when sqlstate '42501' then null;
  end;
  assert (select is_anonymous from auth.users where id = a), '23: A was confirmed on B''s arm';

  -- B's own: confirmed, and the arm is spent (a second confirmation would need a second arm).
  execute replace(replace(confirm, '$1', quote_literal(b)), E'\n', ' ');
  assert (select email = 'smoke23@test.local' from auth.users where id = b), '23: B''s armed claim was not confirmed';
  assert not exists (select 1 from private.claim_arms where user_id = b), '23: the arm was not spent';

  -- An arm older than thirty seconds is refused.
  update auth.users set email_change = 'smoke23c@test.local', email_change_token_new = 'hc' where id = c;
  insert into private.claim_arms (user_id, armed_at) values (c, now() - interval '31 seconds');
  begin
    execute replace(replace(confirm, '$1', quote_literal(c)), E'\n', ' ');
    assert false, '23: a stale arm let a claim through';
  exception when sqlstate '42501' then null;
  end;

  -- Who may arm: a signed-in user with a pending claim, for itself only. Not without a claim, not anon.
  perform pg_temp.claims(a);
  set local role authenticated;
  perform public.arm_claim();
  reset role;
  assert exists (select 1 from private.claim_arms where user_id = a), '23: A could not arm its own claim';
  perform pg_temp.claims(b);  -- B's claim is confirmed: nothing pending
  set local role authenticated;
  begin
    perform public.arm_claim();
    assert false, '23: a user with no pending claim armed one';
  exception when sqlstate '22023' then null;
  end;
  begin
    perform count(*) from private.claim_arms;
    assert false, '23: authenticated can read the arms';
  exception when sqlstate '42501' then null;
  end;
  reset role;
  perform pg_temp.claims(null);
  assert not has_function_privilege('anon', 'public.arm_claim()', 'execute'), '23: anon can execute arm_claim';
  assert has_function_privilege('authenticated', 'public.arm_claim()', 'execute'), '23: authenticated cannot arm';
  assert not has_function_privilege('authenticated', 'private.claim_needs_arm()', 'execute'),
    '23: authenticated can execute claim_needs_arm';
  assert (select bool_and(prosecdef and proconfig = array['search_path=""']) from pg_proc
           where oid in ('public.arm_claim()'::regprocedure, 'private.claim_needs_arm()'::regprocedure)),
    '23: arm_claim or claim_needs_arm is not security definer with an empty search_path';
  assert (select tgenabled = 'O' and (tgtype & 1) = 1 and (tgtype & 2) = 2 and (tgtype & 16) = 16 from pg_trigger
           where tgname = 'claim_needs_arm' and tgrelid = 'auth.users'::regclass),
    '23: claim_needs_arm is not an enabled BEFORE UPDATE row trigger on auth.users';
  raise notice '23 a claim needs its own arm passed';
end $$;

-- 24. An ended session reads and writes nothing, at once (migration 20261206000003, review 18-I1) -----------------
-- A session ended by a confirmed claim, by "Sign out of other devices" or by a sign-out is a deleted auth.sessions
-- row; its access token is still a valid JWT until it expires. Every table and every client-callable function asks
-- for the live session the token names (one primary-key lookup per statement).
do $$
declare
  u   uuid := pg_temp.uid('smoke1@test.local');
  s   uuid;
  run uuid := (select id from public.user_programs where user_id = pg_temp.uid('smoke1@test.local') limit 1);
  t   text;
  n   int;
  before int[] := '{}';
  plan text;
  tabs text[] := array['profiles', 'user_programs', 'user_action_completions', 'user_days', 'user_swaps', 'user_event_queue'];
begin
  if to_regprocedure('private.session_alive()') is null then
    raise notice '24 ended sessions read nothing skipped (migration 20261206000003 not applied)';
    return;
  end if;

  -- Live: the user reads its own rows in every table.
  perform pg_temp.claims(u);
  s := (current_setting('request.jwt.claims')::json ->> 'session_id')::uuid;
  set local role authenticated;
  foreach t in array tabs loop
    execute format('select count(*) from public.%I', t) into n;
    before := before || n;
  end loop;
  assert (select bool_and(x > 0) from unnest(before) x), format('24: the live session misses rows %s', before);

  -- Ended (its row deleted, as the auth server does): the same token reads nothing in any table, and writes nothing.
  reset role;
  delete from auth.sessions where id = s;
  set local role authenticated;
  foreach t in array tabs loop
    execute format('select count(*) from public.%I', t) into n;
    assert n = 0, format('24: an ended session still reads %s rows of %s', n, t);
  end loop;
  update public.profiles set relationship_state = relationship_state where id = u;
  get diagnostics n = row_count;
  assert n = 0, '24: an ended session updated its profile';
  update public.user_event_queue set processed_at = now() where user_id = u;
  get diagnostics n = row_count;
  assert n = 0, '24: an ended session acknowledged events';
  begin
    insert into public.user_days (user_program_id, day_key, slot, user_id) values (run, date '2026-04-01', 1, u);
    assert false, '24: an ended session inserted a day';
  exception when sqlstate '42501' then null;
  end;
  begin
    perform public.delete_account();
    assert false, '24: an ended session deleted the account';
  exception when sqlstate '42501' then null;
  end;
  begin
    perform public.arm_claim();
    assert false, '24: an ended session armed a claim';
  exception when sqlstate '42501' then null;
  end;
  reset role;
  assert exists (select 1 from auth.users where id = u), '24: the account is gone';

  -- A token naming no session (or another user's) reads nothing either.
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles;
  assert n = 0, '24: a token with no session_id read a profile';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated',
                     'session_id', pg_temp.session_of(pg_temp.uid('smoke2@test.local')))::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles;
  assert n = 0, '24: a token naming another user''s session read a profile';
  reset role;

  -- A new live session reads again; the lookup is an index scan on auth.sessions.
  perform pg_temp.claims(u);
  set local role authenticated;
  select count(*) into n from public.profiles;
  assert n = 1, '24: a live session after an ended one reads nothing';
  reset role;
  -- (The test table is tiny, so the planner would scan it whole: seq scans off shows the key can serve the lookup.)
  set local enable_seqscan = off;
  explain (costs off) select 1 from auth.sessions where id = gen_random_uuid() and user_id = u into plan;
  reset enable_seqscan;
  assert plan like 'Index%Scan%on sessions%', format('24: the session lookup is not indexed (%s)', plan);

  -- Shape: restrictive, for authenticated, on all six; the helper pinned.
  assert (select count(*) from pg_policies where schemaname = 'public' and policyname = 'only a live session'
            and permissive = 'RESTRICTIVE' and roles = '{authenticated}' and cmd = 'ALL' and tablename = any (tabs)) = 6,
    '24: not one restrictive live-session policy on each of the six tables';
  assert (select prosecdef and provolatile = 's' and proconfig = array['search_path=""'] from pg_proc
           where oid = 'private.session_alive()'::regprocedure),
    '24: session_alive is not stable security definer with an empty search_path';
  assert not has_function_privilege('anon', 'private.session_alive()', 'execute'), '24: anon can execute session_alive';
  perform pg_temp.claims(null);
  raise notice '24 ended sessions read nothing passed';
end $$;

rollback;
