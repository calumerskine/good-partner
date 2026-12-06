---
name: v1-app-build-02-database
description: Build spec for slice F1 Database (wave 1) of the v1 app build. The one migration that reshapes Supabase to data-model §3 (tables, checks, triggers, RLS, delete_account, email_in_use, the anonymous-user sweep), the rewritten seed and loop smoke test, the auth config and the three email templates carrying the six-digit code, the hand-written database.ts, and the typed api functions of architecture §6.2 with their checks.
---

# F1 Database: build spec

5 December 2026. Slice F1 of `2026-12-05-v1-app-build-00-architecture.md` ("A"). Wave 1, cut after D0
merges, worktree `.claude/worktrees/v1-database`, branch `feat/v1-database`, commit scope `db`.
"M" is `2026-12-01-v1-revision-data-model.md`, "D" is `2026-12-01-v1-revision-design.md`. Paths are
relative to `good-partner/src/` unless they start with `supabase/`, `good-partner/` or `docs/`.

---

## 1. Goal and scope

When F1 is done:

- One migration, `supabase/migrations/20261205000001_v1_revision.sql`, takes the schema of the five
  existing migrations to M §3 plus A §5's additions. No later slice needs a migration.
- `supabase db reset` applies it cleanly and seeds two users. `npm run check:db` proves every rule.
- Local auth runs anonymous sign-ins, manual linking and a six-digit code in three email templates;
  `[remotes.production]` carries the same for wave 4 to push.
- `utils/supabase/types/database.ts` is hand-written against the new schema and diffed against the
  generated types. `utils/supabase/api/{runs,completions,days,swaps,profile,event-queue,account}.ts`
  provide A §6.2 exactly, with pure mappers and their checks.

Out of scope, and who owns it:

| Not F1's | Owner |
| --- | --- |
| `utils/supabase/client.ts`, `api/auth.ts`, `api/analysis.ts`, `supabase/functions/**` | S3b |
| Hooks and mutations over these functions (`useLoop`, `useLoopActions`, `useDeleteAccount`), query invalidation, sign-out after delete | F4 |
| Every derived rule (day key, today, scores, access) | F2 |
| Applying the migration and auth config to the remote project | Wave 4 (A §9) |
| The spike on `updateUser({ email })` for a taken address | S3b |

## 2. Sources

Precedence as A §2. For this slice: M §3 and §5 (last row of the checks table), A §5 "F1", A §6.1,
A §6.2, A §12 rows 3, 4, 14; D §7 "Account and the guest session"; D §13 and D §17 call 37 (delete
account); the lab's `v1-revision-loop.js` for the rules the triggers mirror (`today`, `swapTarget`,
the day row's fields as `rowOf`, `imOnIt`, `notToday`, `pullOneMore` write them in
`v1-revision-lab.js`). There is no lab renderer or part for this slice.

## 3. What exists

| Existing | Kept | Cut |
| --- | --- | --- |
| `supabase/migrations/20260521000001…` to `20261126000001…` (five) | All five, unedited. The new migration runs on top | Nothing edited in place |
| `profiles` | The table, `handle_new_user()` and its trigger, the select policy, the living, state, blind spot, months, onboarding-completed and created columns | `subscription_expires_at`; `dimension_scores` and `onboarding_note*` renamed |
| `user_programs`, `user_action_completions`, `user_event_queue` | Nothing: dropped and recreated (destructive is allowed, M preamble) | Their trigger functions |
| `user_extra_completions`, `user_check_ins` | | Dropped (M §3.7) |
| `supabase/seed.sql`, `supabase/loop_smoke_test.sql` | The auth-user insert pattern (empty token strings) and the RLS role switch pattern | Rewritten whole |
| `supabase/config.toml` | Everything not named in §4.8 | |
| `master:good-partner/src/utils/supabase/types/database.ts` | The header comment's rule and the `Json` type | Every table type |
| `master:good-partner/src/utils/supabase/api/completions.ts` | The read-back on `23505` in `insertCompletion` | Everything else |
| `master:good-partner/src/utils/supabase/api/event-queue.ts` | `acknowledgeEvents` (no-op on an empty list, one update) | `fetchEventQueue` |
| `master:good-partner/src/utils/supabase/api/profile.ts` | "A failed read throws; it must not look like no scores" | The narrow column list |

`good-partner/package.json` already has `check:db` (psql over `loop_smoke_test.sql` with
`ON_ERROR_STOP`). It is frozen and needs no change.

---

## 4. What is built

### 4.1 The migration, in order

One file, `supabase/migrations/20261205000001_v1_revision.sql`, statements in this order:

1. `create schema if not exists private;` `revoke all on schema private from public, anon, authenticated;`
   The API exposes only `public` and `graphql_public` (`config.toml [api] schemas`), so nothing in
   `private` is reachable over REST or RPC.
2. Helpers in `private` (§4.2).
3. Drop: triggers `on_action_completed`, `on_completion_update`; functions
   `public.process_action_completion_events()`, `public.freeze_completion_columns()`; tables
   `user_extra_completions`, `user_check_ins`, `user_event_queue`, `user_action_completions`,
   `user_programs` (in that order, `if exists`, `cascade`).
4. Alter `profiles` (§4.3), cleaning old values before each new check is added.
5. Create `user_programs`, `user_action_completions`, `user_days`, `user_swaps`,
   `user_event_queue` with their checks, indexes and RLS (§4.4 to §4.8).
6. Triggers (§4.9).
7. `public.delete_account()`, `public.email_in_use(text)` and their grants (§4.10).
8. `private.sweep_anonymous_users()` and the pg_cron block (§4.11).

Every function is `set search_path = ''` and names every object with its schema. Every trigger
function that writes a table the caller cannot write is `security definer`. Constraint names are
given below because `types/values.check.mjs` (§5.3) finds them by name.

### 4.2 Helpers (`private`, `immutable`, default EXECUTE kept)

| Function | True when |
| --- | --- |
| `private.valid_scores(s jsonb) returns boolean` | `s` is an object holding exactly the six dimension keys, each a JSON number between 0 and 100. Written in plpgsql so a non-number never reaches a cast (check `jsonb_typeof` first, return false) |
| `private.valid_sequence(s text[]) returns boolean` | one dimension, exactly 20 elements, no null, no empty string, all distinct |

They keep the default EXECUTE grant because check constraints run them as the caller
(`authenticated`); the schema revoke is what hides them. §5.1 case 21 proves an `authenticated`
write passes through them.

### 4.3 `profiles`

| Column | Type, default | Check (constraint name) | Change |
| --- | --- | --- | --- |
| `id` | uuid pk, references `auth.users` on delete cascade | | Kept |
| `living_situation` | text null | in `cohabitants`, `separated`, `ldr` (`profiles_living_situation_check`, existing) | Kept |
| `relationship_state` | text null | in `thriving`, `drifting`, `strained` (`profiles_relationship_state_check`, existing) | Kept |
| `baseline_scores` | jsonb null | `baseline_scores is null or private.valid_scores(baseline_scores)` (`profiles_baseline_scores_check`) | Renamed from `dimension_scores`; rows failing the check set to null first |
| `blindspot_dimension` | text null | in the six dimensions (`profiles_blindspot_dimension_check`) | Check added; other values set to null first |
| `relationship_age_months` | smallint null | between 0 and 1200 (`profiles_relationship_age_months_check`) | The old `>= 0` check dropped and replaced; values over 1200 set to null first |
| `onboarding_completed_at` | timestamptz null | | Kept |
| `onboarding_free_text` | text null | `char_length <= 1000` (`profiles_onboarding_free_text_length`) | New |
| `sealed_letter` | text null | `char_length <= 160` (`profiles_sealed_letter_length`) | Renamed from `onboarding_note`; constraint renamed from `profiles_onboarding_note_length` |
| `sealed_letter_at`, `sealed_letter_opened_at` | timestamptz null | | Renamed from `onboarding_note_at`, `onboarding_note_opened_at` |
| `sealed_letter_asked_at` | timestamptz null | | New |
| `morning_time` | time not null default `'09:00'` | | New |
| `morning_time_changed_on` | date null | | New |
| `evening_time` | time not null default `'20:00'` | | New |
| `offers_opt_in` | boolean not null default false | | New |
| `notification_asks` | smallint not null default 0 | `>= 0` (`profiles_notification_asks_check`) | New |
| `soft_offer_seen_at`, `paywall_first_seen_at` | timestamptz null | | New |
| `subscription_status` | text not null default `'free'` | in `free`, `paid` (`profiles_subscription_status_check`) | Old check dropped; `trial` and `cancelled` rows set to `free` first |
| `subscription_expires_at` | | | Dropped |
| `created_at` | timestamptz not null default now() | | Kept |

RLS: keep "users can read own profile". Drop and recreate the update policy as
`using (id = auth.uid()) with check (id = auth.uid())`. No insert policy (`handle_new_user` inserts,
also for an anonymous sign-in, which is an `auth.users` insert). No delete policy (§4.10).

Trigger `profiles_baseline_write_once`, before update, function `private.freeze_baseline()`: when
`old.baseline_scores is not null` and `new.baseline_scores is distinct from old.baseline_scores`,
raise `GP201`. Null to a value passes once. The sealed letter is not write-once (the app seals it
once; nothing asks the server to refuse).

### 4.4 `user_programs` (recreated)

| Column | Type, default | Check |
| --- | --- | --- |
| `id` | uuid pk default `gen_random_uuid()` | |
| `user_id` | uuid not null references `profiles(id)` on delete cascade | |
| `program_id` | smallint not null | `> 0` |
| `program_name` | text not null | |
| `profile` | text not null | in the six profile keys (`user_programs_profile_check`) |
| `sequence` | text[] not null | `private.valid_sequence(sequence)` (`user_programs_sequence_check`) |
| `status` | text not null default `'active'` | in `active`, `completed`, `abandoned` (`user_programs_status_check`) |
| `enrolled_on` | date not null, no default | The device's day key at enrolment (A §1) |
| `enrolled_at` | timestamptz not null default now() | |
| `completed_at` | timestamptz null | |

Indexes: `user_programs_one_active` unique on `(user_id) where status = 'active'`;
`user_programs_once` unique on `(user_id, program_id) where status <> 'abandoned'` (both as before,
recreated); `user_programs_user_idx` on `(user_id, enrolled_at)`.

RLS: select `using (user_id = auth.uid())`; insert
`with check (user_id = auth.uid() and status = 'active' and completed_at is null)`. **No update or
delete policy.** Only the definer triggers change a run (completion at slot 20, a swap's sequence
write). Nothing in A §6 abandons a run; a slice that needs it uses the pending-SQL rule (A §3.7).

### 4.5 `user_action_completions` (recreated)

| Column | Type, default | Check |
| --- | --- | --- |
| `id` | uuid pk default `gen_random_uuid()` | |
| `user_id` | uuid not null default `auth.uid()` references `profiles(id)` on delete cascade | |
| `user_program_id` | uuid not null references `user_programs(id)` on delete cascade | |
| `slot` | smallint not null | between 1 and 20 |
| `action_id` | text not null | |
| `dimension` | text not null | in the six dimensions (`user_action_completions_dimension_check`) |
| `day_key` | date not null | |
| `pulled_forward` | boolean not null default false | |
| `feedback` | text null | in `noticed`, `smiled`, `talked`, `nothing_yet`, `lighter`, `clearer`, `not_sure` (`user_action_completions_feedback_check`) |
| `note` | text null | `char_length <= 500` |
| `celebration_line` | text null | `char_length <= 500` |
| `completed_at` | timestamptz not null default now() | Set to `now()` by the insert trigger whatever the client sends |

Unique `(user_program_id, slot)` (`user_action_completions_run_slot_key`). Index
`(user_program_id, day_key)` for the day ceiling, and `(user_id)`.

RLS: select own; insert `with check (user_id = auth.uid())`; update
`using (user_id = auth.uid()) with check (user_id = auth.uid())`. No delete.

The `user_id` default lets the api omit it: RLS still checks it, and the insert trigger checks the
run is the same user's.

### 4.6 `user_days` (new)

| Column | Type, default | Check |
| --- | --- | --- |
| `user_program_id` | uuid not null references `user_programs(id)` on delete cascade | |
| `day_key` | date not null | |
| `user_id` | uuid not null default `auth.uid()` references `profiles(id)` on delete cascade | |
| `state` | text not null default `'waiting'` | in `waiting`, `active`, `closed` (`user_days_state_check`) |
| `slot` | smallint not null | between 1 and 20 |
| `remind_at` | timestamptz null | |
| `on_it_at` | timestamptz null | |
| `closed_by` | text null | in `user`, `notification` (`user_days_closed_by_check`) |
| `one_more` | boolean not null default false | |

Primary key `(user_program_id, day_key)`. Index `(user_id)`. `closed_by` is not tied to `state` by a
check: the lab's `pullOneMore` spreads the old row, so a row can be `waiting` with an old
`closed_by`, and refusing that write would break the loop for no gain.

RLS: select own; insert and update
`with check (user_id = auth.uid() and exists (select 1 from public.user_programs p where p.id = user_program_id and p.user_id = auth.uid()))`,
update also `using (user_id = auth.uid())`. No delete. No trigger: the day is the client's
scratchpad (M §1.2).

### 4.7 `user_swaps` (new)

| Column | Type, default | Check |
| --- | --- | --- |
| `user_program_id` | uuid not null references `user_programs(id)` on delete cascade | |
| `slot` | smallint not null | between 1 and 20 |
| `user_id` | uuid not null default `auth.uid()` references `profiles(id)` on delete cascade | |
| `program_id` | smallint not null | |
| `profile` | text not null | in the six profile keys (`user_swaps_profile_check`) |
| `original_action_id` | text not null | |
| `replacement_action_id` | text not null | `<> original_action_id` |
| `kind` | text not null | in `backup`, `alternate` (`user_swaps_kind_check`) |
| `reason` | text null | in `not_for_us`, `too_much`, `already_do` (`user_swaps_reason_check`) |
| `created_at` | timestamptz not null default now() | |

Primary key `(user_program_id, slot)`: a slot is swapped once (D §8.4 hides the link on a swapped
card). Index `(user_id)`. RLS: select own; insert with the same check as `user_days`. No update or
delete.

### 4.8 `user_event_queue` (recreated)

| Column | Type, default | Check |
| --- | --- | --- |
| `id` | uuid pk default `gen_random_uuid()` | |
| `user_id` | uuid not null references `profiles(id)` on delete cascade | |
| `event_type` | text not null | in `stage_complete`, `program_complete` (`user_event_queue_event_type_check`) |
| `payload` | jsonb not null | `jsonb_typeof(payload->'user_program_id') = 'string' and jsonb_typeof(payload->'slot') = 'number'` |
| `created_at` | timestamptz not null default now() | |
| `processed_at` | timestamptz null | |

Payload is exactly `{ "user_program_id": "<uuid>", "slot": 5 }`. Index `(user_id) where processed_at
is null`. RLS: select own; update `using (user_id = auth.uid()) with check (user_id = auth.uid())`.
No insert or delete policy (only the trigger inserts). Trigger
`user_event_queue_freeze`, before update, `private.freeze_event()`: any column other than
`processed_at` changed raises `GP202`.

### 4.9 Triggers and their errors

Each rule raises with `using errcode = '<code>'`, so PostgREST returns the code in `error.code`
and `api/errors.ts` can classify it. `%` is filled with the value named.

**`user_action_completions_check`**, before insert, `private.check_completion()`, security definer.
First failure wins:

| # | Rule | Code | Message |
| --- | --- | --- | --- |
| 1 | A row for `(new.user_program_id, new.slot)` already exists | `23505` | `completion: slot % is already done` (slot) |
| 2 | Lock the run (`select … for update`); it exists, belongs to `new.user_id` and has status `active` | `GP001` | `completion: run % is not your active run` (run id) |
| 3 | `new.slot` = the run's completion count + 1 | `GP002` | `completion: expected slot %, got %` |
| 4 | `new.action_id = run.sequence[new.slot]` | `GP003` | `completion: slot % holds %, got %` |
| 5 | Fewer than two completions for `(run, new.day_key)` | `GP004` | `completion: two actions already count for %` (day key) |
| 6 | When exactly one exists for `(run, new.day_key)`, `new.pulled_forward` is true | `GP005` | `completion: a second action on % must be pulled forward` |

Then `new.completed_at := now()`. Rule 1 comes first so a retried insert reads as a repeat, which
`insertCompletion` reads back; rule 2's lock serialises two racing inserts on one run.

**`user_action_completions_events`**, after insert, `private.complete_events()`, security definer:

- `new.slot` in 5, 10, 15: insert `stage_complete` for `new.user_id` with the payload above.
- `new.slot = 20`: insert `program_complete` with the payload, and set the run's
  `status = 'completed'`, `completed_at = now()`. No `stage_complete` at 20.

**`user_action_completions_freeze`**, before update, `private.freeze_completion()`: any change to a
column other than `feedback`, `note`, `celebration_line` raises `GP010`,
`only feedback, note and celebration_line may change on user_action_completions`.

**`user_swaps_check`**, before insert, `private.check_swap()`, security definer. First failure wins:

| # | Rule | Code | Message |
| --- | --- | --- | --- |
| 0 | A row for `(new.user_program_id, new.slot)` already exists | `23505` | `swap: slot % is already swapped` |
| 1 | Lock the run; it exists, belongs to `new.user_id`, status `active` | `GP101` | `swap: run % is not your active run` |
| 2 | `new.program_id` and `new.profile` equal the run's | `GP106` | `swap: program and profile must match run %` |
| 3 | Fewer than two swaps exist for the run | `GP102` | `swap: no swaps left in run %` |
| 4 | No completion exists for `(run, new.slot)` | `GP103` | `swap: slot % is already done` |
| 5 | `run.sequence[new.slot] = new.original_action_id` | `GP104` | `swap: slot % holds %, not %` |
| 6 | `new.replacement_action_id` is not anywhere in `run.sequence` | `GP105` | `swap: % is already in this run` |

Rule 0 comes first for the same reason as the completion's rule 1: after a swap lands, its retry
would otherwise fail rule 5 (the sequence already holds the replacement) and never be read back.

**`user_swaps_apply`**, after insert, `private.apply_swap()`, security definer: set
`sequence[new.slot] = new.replacement_action_id` on the run. It does not touch `user_days`: the
reset of an Active card to Waiting (M §4.2) is the client's write in `useLoopActions.swap` (F4).

**`profiles_baseline_write_once`** (§4.3): `GP201`, `baseline_scores is write-once`.
**`user_event_queue_freeze`** (§4.8): `GP202`, `only processed_at may change on user_event_queue`.

### 4.10 The two functions callable by the app

**`public.delete_account() returns void`**, plpgsql, security definer, `set search_path = ''`.
`auth.uid()` null raises `42501`, `delete_account: not signed in`. Otherwise
`delete from auth.users where id = auth.uid()`. The cascade removes the profile, and through it
every run, completion, day, swap and event (each references `profiles` or `user_programs` with
`on delete cascade`); auth's own tables cascade identities and sessions. Nothing waits (D call 37).
`revoke execute … from public, anon; grant execute … to authenticated;` (a guest is
`authenticated` too, and may delete itself).

**`public.email_in_use(p_email text) returns boolean`**, `stable`, security definer,
`set search_path = ''`. `auth.uid()` null raises `42501`, `email_in_use: not signed in`. Returns
whether a user **other than the caller** has `lower(email) = lower(trim(p_email))` in `auth.users`.
A guest's unconfirmed address sits in `email_change`, not `email`, so a pending claim is not an
account. Same grants as `delete_account`. Provisional (A §6.2): S3b may stop calling it.

### 4.11 The anonymous-user sweep

**`private.sweep_anonymous_users() returns integer`**, security definer. Deletes from `auth.users`
every row with `is_anonymous` true, `created_at < now() - interval '30 days'` and no row in
`public.user_programs` for that id (any status); returns the count. `revoke execute … from public`.
The condition is M §3.8's: a guest who gave an email and never opened the link is still anonymous
and has a run, so it stays.

Scheduling, as one `do` block at the end of the migration:

```sql
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('gp-sweep-anonymous-users', '17 3 * * *',
                        'select private.sweep_anonymous_users()');
exception when others then
  raise notice 'pg_cron unavailable (%): the anonymous-user sweep is not scheduled', sqlerrm;
end $$;
```

`cron.schedule` with an existing name replaces the job, so a re-run is harmless. A failure leaves
the rest of the migration applied, and is listed in the hand-back as blocked (A §12 row 14).

### 4.12 `supabase/seed.sql`

Two users, ids fixed so fixtures and the dev door can name them. Each gets an `auth.users` row
(as the current seed: `crypt('password123', gen_salt('bf'))`, empty token strings,
`email_confirmed_at = now()`) **and** an `auth.identities` row (`provider = 'email'`,
`provider_id` = the user id as text, `identity_data` `{ "sub", "email", "email_verified": true }`),
so `signInWithPassword` works for F4's dev door. The profile is an upsert over the row
`handle_new_user` made. Completions are inserted as the postgres role with `user_id` given
explicitly, in slot order, so the triggers run as they do for the app. Dates are relative to
`current_date` (the database's UTC day).

Program 1 ("Showing up fully"), its 20 ids in order, as `revision` held them on 2026-12-05
(`docs/design/ledge/v1-revision-lab-data.js`, sequences `1-canonical` and `1-drifting`, identical):

`handle-one-invisible-task, morning-moment, phone-free-first-10-minutes, the-goodbye-ritual,
device-free-meal, touch-every-time-you-pass, eye-contact-check-in, the-six-second-kiss,
evening-wind-down, book-the-date-night, work-boundary-for-one-evening, the-20-second-hug,
plan-a-mini-surprise, non-sexual-physical-touch, plan-something-big,
be-fully-there-for-one-hard-conversation, protect-one-weekend-morning,
tell-them-what-you-are-committed-to, specific-compliment, create-a-new-ritual`

Dimensions of slots 1 to 5: `initiative`, `presence`, `presence`, `presence`, `presence`.

| | User A: mid stage 1 | User B: action 5 done, free |
| --- | --- | --- |
| `auth.users.id`, email | `00000000-0000-0000-0000-000000000001`, `test@goodpartner.local` | `00000000-0000-0000-0000-000000000003`, `free@goodpartner.local` |
| Profile | `cohabitants`, `thriving`, baseline `{presence 42, expression 38, initiative 51, resilience 60, curiosity 55, reliability 47}`, blind spot `expression`, 30 months, completed onboarding 2 days ago, `soft_offer_seen_at` 2 days ago, times and flags at their defaults, `free` | `cohabitants`, `drifting`, baseline `{presence 35, expression 44, initiative 40, resilience 52, curiosity 48, reliability 57}`, blind spot `presence`, 14 months, completed onboarding 5 days ago, `soft_offer_seen_at` 5 days ago, `paywall_first_seen_at` null, `notification_asks` 1, `free` |
| Run | `…0002`, program 1, profile `canonical`, `enrolled_on = current_date - 2` | `…0004`, program 1, profile `drifting`, `enrolled_on = current_date - 5` |
| Completions | slot 1 on `current_date - 2`, feedback `lighter`; slot 2 on `current_date - 1`, feedback `noticed`, a note of a few words | slots 1 to 5 on `current_date - 5` to `current_date - 1`, feedback `clearer`, `smiled`, null, `talked`, `noticed` |
| Today | Card 3, Waiting (no day row) | The locked card (slot 6, no access) |
| Events | None | The `stage_complete` at slot 5, marked processed by the seed's last statement |

`celebration_line` stays null in the seed: lines are CMS copy, never typed into SQL.

### 4.13 Auth config (`supabase/config.toml`) and templates

Local (`[auth]` and below):

| Key | Value |
| --- | --- |
| `[auth] enable_anonymous_sign_ins` | `true` |
| `[auth] enable_manual_linking` | `true` |
| `[auth] additional_redirect_urls` | `["https://127.0.0.1:3000", "goodpartner://", "goodpartner://**"]` (the glob lets S3b's link carry a path) |
| `[auth.email] otp_length` | `6` (unchanged) |
| `[auth.email.template.magic_link]` | `subject` (§4.14), `content_path = "./supabase/templates/magic-link.html"` |
| `[auth.email.template.email_change]` | `subject`, `content_path = "./supabase/templates/email-change.html"` |
| `[auth.email.template.confirmation]` | `subject`, `content_path = "./supabase/templates/confirmation.html"` |

`[remotes.production]` (values the CLI merges over the base for that project; set explicitly so a
reader sees them):

| Key | Value |
| --- | --- |
| `[remotes.production.auth] enable_anonymous_sign_ins`, `enable_manual_linking` | `true`, `true` |
| `[remotes.production.auth] additional_redirect_urls` | `["goodpartner://", "goodpartner://**"]` |
| `[remotes.production.auth.email] otp_length` | `6` (was 8; A §12 row 4). `max_frequency` stays `"1m0s"` |
| `[remotes.production.auth.email.template.{magic_link,email_change,confirmation}]` | Same subjects and `content_path` as local |

Which mail carries what: `signInWithOtp({ email })` sends `magic_link` to an existing user; the
guest's `updateUser({ email })` sends `email_change` to the new address (a guest has no old one);
`confirmation` covers an OTP sign-in that creates a user, should S3b allow it. Each is verified with
`verifyOtp({ email, token, type })`, `type` `'email'` for the first and third, `'email_change'` for
the second. That is S3b's code; F1 makes the mail carry the code.

### 4.14 The three templates (`supabase/templates/*.html`)

Plain inline-styled HTML, no images, no external CSS, no em dash. Each holds, in order: the
product name; one sentence saying what the code is for; `{{ .Token }}` alone on its own line, large,
letter-spaced, monospace; one sentence that the code works for an hour; a link
`<a href="{{ .ConfirmationURL }}">` for opening on the phone; a last line that it can be ignored if
it was not asked for. `email-change.html` names `{{ .NewEmail }}`. Subjects: magic link "Your sign-in
code for The Good Partner", email change and confirmation "Confirm your email for The Good
Partner". These words live only here (the CMS does not reach auth mail); wave 4's copy pass reads
them against D §5.

### 4.15 `utils/supabase/types/database.ts`

Hand-written, in the shape `supabase gen types typescript` emits (`Database.public.Tables.<t>.{Row,
Insert, Update, Relationships}`, `Views`, `Functions`, `Enums`, `CompositeTypes`), with these
narrowings (imported as `import type` from `@/types/domain`):

| Column | Generated | Hand-written |
| --- | --- | --- |
| Every check-listed text column | `string` | The domain union (`LivingSituation`, `RelationshipState`, `DimensionId`, `ProfileKey`, `Feedback`, `SwapReason`, `DayState`) or a literal union (`'free' \| 'paid'`, run status, `'backup' \| 'alternate'`, `'user' \| 'notification'`, event type) |
| `profiles.baseline_scores` | `Json` | `Scores \| null` |
| `user_event_queue.payload` | `Json` | `{ user_program_id: string; slot: number }` |
| `user_programs.sequence` | `string[]` | `string[]` |

`Insert` marks optional every column with a default (including the `user_id` defaults of §4.5 to
§4.7). `Update` lists only what a client may change: `profiles` every column but `id` and
`created_at`; `user_action_completions` `feedback`, `note`, `celebration_line`; `user_days` every
column but the key; `user_event_queue` `processed_at`; `user_programs` and `user_swaps`
`Record<string, never>` (no update policy). `Functions`: `delete_account { Args: Record<string,
never>; Returns: undefined }`, `email_in_use { Args: { p_email: string }; Returns: boolean }`.
Exports `Database`, `Json`, and `Row<T>`, `Insert<T>`, `Update<T>` aliases over table names.

**The diff rule** (header comment, dated, naming the migration): generate to a temp file outside
the repo (`supabase gen types typescript --local > "$TMPDIR/database.generated.ts"` from the repo
root) and compare. Every table and column in the generated file appears here with the same
nullability and the same Insert optionality; a type may only be narrowed, never widened or changed;
a generated `Functions` entry the app does not call would be listed in the comment as left out on
purpose (there should be none: helpers live in `private`). Record the diff's result in "As built".

### 4.16 The api (`utils/supabase/api/*`)

All as A §6.2, names and shapes unchanged. Rows are mapped by the pure functions in `api/rows.ts`
(§5.1). "Throws" means the `PostgrestError` itself is thrown, so `error.code` stays readable.
Query keys all start `['db', …]`, so F4 can drop every user query with one prefix on sign-out.

| Function | Query | Error behaviour |
| --- | --- | --- |
| `runsQueryKey(userId)` | `['db', 'runs', userId]` | |
| `fetchRuns(userId)` | `user_programs` `select('*')`, `eq user_id`, order `enrolled_at` asc then `id` | Throws |
| `insertRun(i)` | insert `{ user_id, program_id, program_name, profile, sequence, enrolled_on }` (status by default), `.select().single()` | On `23505`: read the user's active run; if its `program_id` and `enrolled_on` equal the input, return it (a retried enrolment); else throw the original error |
| `completionsQueryKey(userId)` | `['db', 'completions', userId]` | |
| `fetchCompletions(userId)` | `user_action_completions` `eq user_id`, order `completed_at` asc then `slot` | Throws |
| `insertCompletion(i)` | insert the seven fields (no `user_id`: the default), `.select().single()` | On `23505`: read `(user_program_id, slot)`; if found with the same `action_id`, return it; else throw the original error. Every other code throws |
| `updateCompletion(id, patch)` | `update(toCompletionPatch(patch)).eq('id', id).select('id')` | An empty patch returns without a call. Zero rows returned throws `Error('completion not found')` |
| `daysQueryKey(runId)` | `['db', 'days', runId]` | |
| `fetchDays(runId)` | `user_days` `eq user_program_id`, order `day_key` asc | Throws |
| `upsertDay(row)` | `upsert(toDayPatch(row), { onConflict: 'user_program_id,day_key' }).select().single()` | Throws. `undefined` fields are left out (unchanged on update, default on insert); `null` fields are sent and clear the column |
| `swapsQueryKey(runId)` (added) | `['db', 'swaps', runId]` | |
| `fetchSwaps(runId)` | `user_swaps` `eq user_program_id`, order `created_at` asc | Throws |
| `insertSwap(i)` | insert every field but `created_at`, `.select().single()` | On `23505`: read `(user_program_id, slot)`; same `replacement_action_id` returns it; else throw |
| `profileQueryKey(userId)` | `['db', 'profile', userId]` | |
| `fetchProfile(userId)` | `profiles` `select('*').eq('id', userId).maybeSingle()` | Throws; `null` only when there is truly no row |
| `updateProfile(userId, patch)` | `update(toProfilePatch(patch)).eq('id', userId).select().single()` | Throws (no row is `PGRST116`). An empty patch returns `fetchProfile`, throwing if null |
| `eventsQueryKey(userId)` (added) | `['db', 'events', userId]` | |
| `fetchPendingEvents(userId)` | `user_event_queue` `eq user_id`, `is processed_at null`, order `created_at` asc | Throws. A row whose payload does not map is skipped, never thrown |
| `acknowledgeEvents(ids)` | `update({ processed_at: new Date().toISOString() }).in('id', ids)` | Empty list: no call. Throws |
| `deleteAccount()` | `rpc('delete_account')` | Throws. Signing the device out after it (`signOut({ scope: 'local' })`, the server user being gone) is F4's |
| `emailInUse(email)` | `rpc('email_in_use', { p_email: email })` | Throws; a null result throws |

The added `swapsQueryKey` and `eventsQueryKey` are optional exports, not contract changes.

---

## 5. Rules and checks

### 5.1 `utils/supabase/api/rows.ts` with `rows.check.mjs`

Pure; imports `@/…` as `import type` only.

```ts
export function toClock(t: string): Clock                     // "09:00:00" -> "09:00"; "09:00" stays
export function toRunRow(r: Row<'user_programs'>): RunRow
export function toCompletionRow(r: Row<'user_action_completions'>): CompletionRow
export function toCompletionPatch(p: { feedback?: Feedback | null; note?: string | null }): Update<'user_action_completions'>
export function toDayRow(r: Row<'user_days'>): DayRowDb
export function toDayPatch(r: Partial<DayRowDb> & Pick<DayRowDb, 'runId' | 'dayKey' | 'slot'>): Insert<'user_days'>
export function toSwapRow(r: Row<'user_swaps'>): SwapRow
export function toSwapInsert(i: Omit<SwapRow, 'createdAt'> & { programId: number; profile: ProfileKey }): Insert<'user_swaps'>
export function toProfileRow(r: Row<'profiles'>): ProfileRow
export function toProfilePatch(p: Partial<Omit<ProfileRow, 'id' | 'createdAt'>>): Update<'profiles'>
export function toMilestoneEvent(r: Row<'user_event_queue'>): MilestoneEvent | null
```

Cases the check holds:

1. `toClock`: `"09:00:00"` to `"09:00"`, `"20:30"` stays, `"07:05:00"` to `"07:05"`.
2. `toRunRow` maps every column, keeps `sequence` order, passes `enrolled_on` through as the day key.
3. `toCompletionRow` maps all eleven fields; `pulled_forward` false stays false, not null.
4. `toCompletionPatch({})` is `{}`; `{ note: null }` is `{ note: null }`; `{ feedback: 'smiled' }` maps.
5. `toDayPatch` with only the three keys gives exactly `user_program_id`, `day_key`, `slot`; an
   explicit `remindAt: null` gives `remind_at: null`; an `undefined` field is absent from the object
   (checked with `Object.hasOwn`).
6. `toProfileRow` turns both times into `Clock`, keeps `baseline_scores` as given, maps all 23
   fields of `ProfileRow` (21).
7. `toProfilePatch` maps each camel key to its column (one case per key, a table in the check);
   `{ morningTime: '07:30' }` gives `{ morning_time: '07:30' }`; `undefined` keys are absent.
8. `toMilestoneEvent` maps a good row; returns null for a payload missing `slot`, missing
   `user_program_id`, or with `slot` a string.
9. Round trip: `toProfileRow` of a row built from `toProfilePatch` of a full patch gives the patch's
   values back.

### 5.2 `utils/supabase/api/errors.ts` with `errors.check.mjs`

```ts
export const DB_ERROR = { repeat: '23505', notActive: 'GP001', outOfOrder: 'GP002', wrongAction: 'GP003',
  dayFull: 'GP004', notPulled: 'GP005', frozen: 'GP010', swapNotActive: 'GP101', noSwapsLeft: 'GP102',
  swapDone: 'GP103', swapWrongAction: 'GP104', swapInRun: 'GP105', swapMismatch: 'GP106',
  baselineSet: 'GP201', eventFrozen: 'GP202', notSignedIn: '42501' } as const
export type DbErrorKind = keyof typeof DB_ERROR | 'other'
export function dbErrorKind(e: unknown): DbErrorKind          // reads e.code when e is an object
```

Cases: each code maps to its key; an `Error` without `code`, `null`, a string and `{ code: 'XX' }`
are `other`; the codes are unique; every code in `DB_ERROR` appears in the migration text (read
relative to the check with `import.meta.url`), so the two cannot drift.

### 5.3 `utils/supabase/types/values.ts` with `values.check.mjs`

`values.ts` exports each check list as a `readonly` tuple, each `satisfies` its domain type, and a
type-level exhaustiveness line per list (`Exclude<Feedback, (typeof FEEDBACKS)[number]>` is
`never`): `DIMENSIONS`, `RELATIONSHIP_STATES`, `LIVING_SITUATIONS`, `PROFILE_KEYS`, `FEEDBACKS`,
`SWAP_REASONS`, `DAY_STATES`, `CLOSED_BY`, `RUN_STATUSES`, `SWAP_KINDS`, `EVENT_TYPES`,
`SUBSCRIPTION_STATUSES`.

The check reads the new migration's text and, for each named constraint in §4.3 to §4.8, finds
`constraint <name> check (<col> in (…))` and asserts its values equal the tuple as a set. For
`profiles_living_situation_check` and `profiles_relationship_state_check` (in the first migration,
unnamed there) it reads `20260521000001_initial_schema.sql` and matches by column. This is the
offline half of the diff rule.

### 5.4 `supabase/loop_smoke_test.sql` (`npm run check:db`)

One transaction, rolled back. `do` blocks, each ending with `raise notice '<block> passed'`. A
rejection is asserted as `begin … assert false, '<what was not rejected>'; exception when sqlstate
'<code>' then null; end;`. Client-side behaviour runs under
`set local role authenticated` with `request.jwt.claims` set to the user (the current test's
pattern), then `reset role`. Day keys are fixed dates (`date '2026-01-05'` onward), not
`current_date`. Users are made in the test (`smoke1@test.local`, `smoke2@test.local`, and one per
case below that needs its own), never the seed's.

| # | Case | Proves |
| --- | --- | --- |
| 1 | Insert two `auth.users`: two profiles exist; `subscription_status` free, `morning_time` 09:00, `evening_time` 20:00, `offers_opt_in` false, `notification_asks` 0 | Signup trigger and defaults |
| 2 | As u1: insert a run with a valid sequence. A second active run: `23505`. A run with 19 ids, and one with a repeated id: `23514`. A run without `enrolled_on`: `23502`. A run inserted with `status = 'completed'`: `42501` (RLS) | `enrolled_on`, sequence check, one active, insert policy |
| 3 | As u1, 20 completions in order over day keys that use a pulled-forward second on two days | 20 in order |
| 4 | Before slot 4, insert slot 5: `GP002` | Out of order |
| 5 | Slot n with an action that is not `sequence[n]`: `GP003` | Action matches the frozen sequence |
| 6 | Repeat of a done slot: `23505` | Repeat reads as a repeat |
| 7 | A second on a day key without `pulled_forward`: `GP005` | Second must be pulled |
| 8 | A third on a day key with two: `GP004` | Two a day |
| 9 | After slot 20: 3 `stage_complete`, 1 `program_complete`, 4 events in all; each payload's `user_program_id` is the run and `slot` is 5, 10, 15, 20; the run is `completed` with `completed_at` set | Events and completion |
| 10 | A completion on the completed run: `GP001` | Run must be active |
| 11 | `user_programs_once`: enrolling u1 in program 1 again: `23505`; program 2: accepted | Once per program |
| 12 | Swaps on the program 2 run: a swap rewrites `sequence[slot]`; `program_id` wrong: `GP106`; `original_action_id` wrong: `GP104`; replacement already in the run: `GP105`; a second slot swapped: accepted; a third: `GP102`; a swap on a done slot: `GP103` (fresh run for this one); the same slot twice: `23505` | Swap rules |
| 13 | Baseline: null to valid scores, accepted; then any change, and back to null: `GP201`; on a fresh user, scores missing a key, or with a 101, or a string value: `23514` | Write-once and shape |
| 14 | Completion freeze: `feedback`, `note`, `celebration_line` updatable by the owner; `slot`, `action_id`, `day_key`, `dimension`, `pulled_forward`, `completed_at` each: `GP010`; `feedback = 'brilliant'`: `23514`; a 501-character note: `23514` | Column freeze and checks |
| 15 | Event freeze: owner sets `processed_at`; changing `event_type` or `payload`: `GP202` | Queue freeze |
| 16 | Day rows: as u1, insert then upsert the same `(run, day_key)` changing `state` and `remind_at`; `state = 'later'`: `23514`; `closed_by = 'system'`: `23514` | `user_days` shape |
| 17 | RLS as u2: sees 0 runs, completions, days, swaps, events of u1 and only its own profile; inserting a day row or a swap on u1's run (with `user_id` u2): `42501`; updating u1's day rows, completions, events, profile: 0 rows | Isolation on all six tables |
| 18 | Profile checks as owner: 1001-character free text, 161-character letter, `subscription_status = 'trial'`, `relationship_age_months = 1201`, `blindspot_dimension = 'kindness'`: each `23514`; times and flags updatable | Profile constraints |
| 19 | `email_in_use` as u1: u2's address in another case and with spaces, true; an unknown address, false; u1's own, false. Run with no claims: `42501`. `has_function_privilege('anon', 'public.email_in_use(text)', 'execute')` is false | Provisional function |
| 20 | `delete_account`: a user with a run, completions, a day row, a swap and an event calls it as itself; its `auth.users`, profile and every row in the five tables are gone; u1's rows are untouched. With no claims: `42501`. `anon` has no EXECUTE | Delete and cascade |
| 21 | Sweep: four users made with `is_anonymous` and `created_at`: anonymous and 31 days old with no run; anonymous, 31 days, with a run; anonymous, 1 day, no run; not anonymous, 31 days, no run. `private.sweep_anonymous_users()` returns 1 and only the first is gone. When `pg_extension` has `pg_cron`, `cron.job` has `gp-sweep-anonymous-users` (read through `execute` so the block parses without the schema); otherwise `raise notice` that it was skipped | The sweep's condition |

Cases 13, 14, 16 and 18 run as `authenticated`, which is also the proof that the `private` helpers
run under a check constraint for that role.

---

## 6. Contracts

Provides A §6.2, all of it, unchanged, plus the optional exports `swapsQueryKey`,
`eventsQueryKey`, `DB_ERROR`, `dbErrorKind`, and the tuples in `types/values.ts`. Consumes only
`types/domain.ts` (A §6.1) and `utils/supabase/client.ts` (as D0 leaves it; it imports
`./types/database`, which F1 rewrites in place).

Tightenings, within A §6.2:

- `ProfileRow.relationshipAgeMonths` is 0 to 1200; `baselineScores` always carries all six
  dimensions in 0 to 100 (the server refuses anything else, which is where #42 and #51 would now
  fail loudly instead of saving empty dimensions).
- `CompletionRow.completedAt` is the server's clock, whatever the client sends.
- `MilestoneEvent.slot` is 5, 10 or 15 for `stage_complete` and 20 for `program_complete`.
- `insertRun`, `insertCompletion` and `insertSwap` resolve, not throw, on a retry of the same write.

Hand-over notes for F4 (not contracts): the seed users and password (§4.12) are for the dev door;
`useLoopActions.swap` must reset an Active day row itself (§4.9); after `deleteAccount` the device
signs out locally.

---

## 7. Files

| File | Job |
| --- | --- |
| `supabase/migrations/20261205000001_v1_revision.sql` | Create. The whole reshape (§4.1 to §4.11) |
| `supabase/seed.sql` | Rewrite. Two users (§4.12) |
| `supabase/loop_smoke_test.sql` | Rewrite. 21 cases (§5.4) |
| `supabase/config.toml` | Edit. Auth keys and templates, local and production (§4.13) |
| `supabase/templates/magic-link.html` | Create. Sign-in code mail |
| `supabase/templates/email-change.html` | Create. A guest's email claim, with the code |
| `supabase/templates/confirmation.html` | Create. A new user's code, should one be created by OTP |
| `good-partner/src/utils/supabase/types/database.ts` | Rewrite. The hand-written `Database` (§4.15) |
| `good-partner/src/utils/supabase/types/values.ts`, `values.check.mjs` | Create. Check lists as tuples, checked against the SQL (§5.3) |
| `good-partner/src/utils/supabase/api/rows.ts`, `rows.check.mjs` | Create. Pure row mappers (§5.1) |
| `good-partner/src/utils/supabase/api/errors.ts`, `errors.check.mjs` | Create. Error codes and classifier (§5.2) |
| `good-partner/src/utils/supabase/api/runs.ts` | Create. `fetchRuns`, `insertRun`, key |
| `good-partner/src/utils/supabase/api/completions.ts` | Create (D0 deleted the old). Three functions, key |
| `good-partner/src/utils/supabase/api/days.ts` | Create. `fetchDays`, `upsertDay`, key |
| `good-partner/src/utils/supabase/api/swaps.ts` | Create. `fetchSwaps`, `insertSwap`, key |
| `good-partner/src/utils/supabase/api/profile.ts` | Create. `fetchProfile`, `updateProfile`, key |
| `good-partner/src/utils/supabase/api/event-queue.ts` | Create. `fetchPendingEvents`, `acknowledgeEvents`, key |
| `good-partner/src/utils/supabase/api/account.ts` | Create. `deleteAccount`, `emailInUse` |

Foreign edits: none planned. If anything left by D0 under `utils/supabase/api/` or `types/` other
than `auth.ts`, `analysis.ts` and `database.ts` still exists, it is F1's to delete; list it.

## 8. Gallery scenarios

None: F1 draws nothing. The two seed users back F4's fixtures `active`-like (user A) and `locked`
(user B) on a real stack.

---

## 9. Tasks

Run from the worktree root unless a step says `good-partner/`. Only F1 runs `supabase db reset`
(A §3.7). Start the stack with `supabase start` if `supabase status` says it is down.

1. **The migration, riskiest parts first.** Write §4.1 to §4.11 in one file. Before the rest, prove
   the three uncertain pieces apply: the pg_cron block, `delete from auth.users` inside a definer
   function, and a `private` helper in a check under `authenticated`.
   Proof: `supabase db reset` exits 0, with or without the pg_cron notice (write down which);
   `psql "$DB_URL" -c "select jobname from cron.job"` shows the job if pg_cron loaded.
   Commit `feat(db): one migration reshapes the schema for the v1 revision`.
2. **The smoke test.** Write §5.4's 21 cases. Proof: from `good-partner/`, `npm run check:db` prints
   every block's notice and exits 0. Then break one rule on purpose in a scratch copy of the
   migration (for example drop rule 5) and confirm case 8 fails; restore. Commit.
3. **The seed.** §4.12. Proof: `supabase db reset`; a query shows user A with 2 completions and no
   unprocessed events, user B with 5 completions and its one event processed; `curl` password
   sign-in (`POST /auth/v1/token?grant_type=password`) succeeds for both. Commit.
4. **Auth config and templates.** §4.13, §4.14. Config changes need `supabase stop && supabase
   start` (no other wave 1 slice uses the stack). Proof, against `http://127.0.0.1:54321` with the
   local anon key: `POST /auth/v1/signup` with `{}` returns an anonymous user; with that token
   `PUT /auth/v1/user` `{ "email": "guest@test.local" }` puts a mail in Mailpit
   (`http://127.0.0.1:54324`) whose body has a six-digit code; `POST /auth/v1/otp`
   `{ "email": "test@goodpartner.local" }` does too. No template contains an em dash (U+2014; search
   with `rtk proxy grep -c -P '\x{2014}'`). If a mail arrives in the default wording, the `content_path`
   is resolved from another directory: try `./templates/<name>.html` and record which form works.
   Commit.
5. **Types.** `database.ts` (§4.15) and `values.ts` with its check (§5.3). Proof: from
   `good-partner/`, `npm run typecheck` and `npm run check` green. Commit.
6. **Mappers and errors.** `rows.ts`, `errors.ts` and their checks (§5.1, §5.2). Proof:
   `npm run check` green with the new cases listed. Commit.
7. **The api.** The seven files of §4.16. Proof: typecheck, lint, check green. Commit.
8. **The diff.** Generate types to a temp file and compare with `database.ts` under §4.15's rule;
   fix any drift; write the result in "As built". Proof: the comparison has no missing table or
   column and no nullability difference. Commit.
9. **Acceptance run** (§10), then fill in "As built".

## 10. Acceptance

From the worktree root, then `good-partner/`:

- `supabase db reset` exits 0.
- `npm run check:db` exits 0 with 21 block notices (or 20 and a "sweep not scheduled" notice).
- `npm run typecheck`, `npm run lint`, `npm run check`: zero errors, zero warnings; the check run
  includes `rows`, `errors` and `values`.
- `rtk proxy grep -rn "from '@/" good-partner/src/utils/supabase/api/rows.ts good-partner/src/utils/supabase/api/errors.ts good-partner/src/utils/supabase/types/values.ts` shows `import type` only.
- The seed gives user A on card 3 of program 1 and user B with action 5 done, free (task 3's query).
- Task 4's three requests each give the expected response or mail.
- `database.ts` diffed against generated types, result in "As built".
- `git diff --stat feat/v1-app` lists only §7's files.

## 11. Left for the device pass

- The code mail and its link opened on a phone and on a laptop, against the remote project once
  wave 4 pushes the config (and the owner's SMTP, A §9).
- Delete account from the Me tab on a device, then the app back at Welcome.
- The sweep on the remote project (that pg_cron runs it nightly).
- A guest linked to Apple or Google: `is_anonymous` turns false and the profile is kept (the
  same user id).

## 12. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | pg_cron may not load locally or remotely | The `do` block's notice; the smoke test checks the function's condition either way (A §12 row 14) |
| 2 | `delete from auth.users` in a definer function owned by `postgres` on the hosted plan | The common pattern; if wave 4's push shows `permission denied`, the function's owner changes to `supabase_auth_admin` in the pending migration |
| 3 | Seed dates use the database's UTC `current_date`; before the morning time the app's day key is yesterday, so user A reads Done for slot 2 until 09:00 | Accepted for development; fixtures, not the seed, pin states for scenarios |
| 4 | No client update policy on `user_programs` | Nothing in A §6 abandons a run. A slice that needs it writes pending SQL |
| 5 | `relationship_age_months` cap | 1200 (100 years); the "120 years" bug (1440) now fails at write |
| 6 | Custom SQLSTATEs `GPnnn` for trigger errors | Chosen so the client tells a repeat from a rule; listed once in `errors.ts` and checked against the SQL |
| 7 | A third template, `confirmation` | Added so any OTP mail carries the code, whatever S3b picks |
| 8 | `goodpartner://**` in the redirect list | Added for a deep link with a path; harmless if unused |
| 9 | `email_in_use` tells any signed-in caller (a guest included) whether an address has an account | Kept to `authenticated`, provisional, flagged for the owner (A §12 row 3) |
| 10 | Email subjects and template sentences are not CMS copy | Written in §4.14's form; wave 4's copy pass reads them |
| 11 | Event payload holds only `user_program_id` and `slot` | As A §5; anything else is derived from the run |
| 12 | The swap trigger leaves `user_days` alone | F4's `swap` writes the Waiting reset (M §4.2) |
| 13 | A swap's slot is checked "not done", not "the open card" | M §3.5's rule only; the sheet only ever offers the open card |
| 14 | `closed_by` is not tied to `state` | §4.6: the lab's own writes would break it |
| 15 | Sweep schedule | Daily at 03:17 UTC |

## 13. Contract amendments requested

None. The additions in §6 are optional exports and tightenings within A §6.2.

## As built

Built 2026-12-05 on `feat/v1-db` (worktree `.claude/worktrees/v1-db`, not `v1-database` as §1 names it).

### Final checks

- `supabase db reset`: exit 0, all six migrations and the seed applied. pg_cron loaded locally:
  `cron.job` holds `gp-sweep-anonymous-users` (`17 3 * * *`); no "not scheduled" notice.
- `npm run check:db`: exit 0, 21 block notices, the last `21 sweep passed (pg_cron job scheduled)`.
- `npm run typecheck`: exit 0, no output. `npm run lint`: exit 0, no problems.
- `npm run check`: `tests 193, pass 193, fail 0` (includes `rows`, `errors`, `values`).
- `rows.ts`, `errors.ts`, `values.ts` import `@/…` as `import type` only.
- `git diff --stat feat/v1-app...HEAD`: only §7's 21 files.

### The review (`2026-12-05-v1-app-build-spec-review-foundations.md`, section 02)

| # | Finding | Handled |
| --- | --- | --- |
| 1 (should) | `email_in_use` open to enumeration | `private.email_checks (user_id pk → auth.users on delete cascade, day, n)`; `email_in_use` (now `volatile`) upserts the caller's row for `current_date` and raises `GP301` `email_in_use: too many checks` once `n > 10`. `DB_ERROR.emailChecksSpent = 'GP301'`. Smoke case 19: three checks, seven more pass, the eleventh raises `GP301`. Superseded in fix round 1 (an address cap added; see the owner flag there). |
| 2 (should) | Repeat check before the run lock | Both triggers run the repeat check before the lock (so a retry on a completed run still reads as a repeat) and again right after it, raising `23505`; commented in the functions. No new smoke case (a race cannot be shown in one transaction). |
| 3 (should) | Completion insert policy did not check the run | The insert policy is now `user_days`'s: `user_id = auth.uid() and exists (run is the caller's)`. Smoke case 17 proves it: because the before-insert trigger answers first (`GP001`, case 10), case 17 disables `user_action_completions_check` inside the rolled-back transaction, inserts as u2 on u1's run, and gets `42501`. |
| 4 (note) | "23 fields" | Read as 21; `rows.check` asserts 21. |
| 5 (note) | GP103 needs a third user | The done-slot swap runs on `smoke4`. |
| 6 (note) | Freeze list lacks `user_id`, `user_program_id` | Both added to case 14 (`GP010`). |
| 7 (note) | Remote `otp_expiry` not pinned | `otp_expiry = 3600` added to `[remotes.production.auth.email]`. |

### What differs from the spec, and decisions

- **Email confirmations turned on** (`[auth.email] enable_confirmations = true`, local, and pinned
  in `[remotes.production.auth.email]`). Not in §4.13. With it off (the old local value), GoTrue
  applied an anonymous user's `PUT /auth/v1/user {email}` at once, with no mail: the guest became
  `is_anonymous = false` on an unproven address. With it on, the address waits in `email_change`
  and the mail carries the code. Password sign-up would now need confirming too; S3b drops it, and
  the seed users are already confirmed. The hosted default is already on, so the remote pin
  should change nothing; wave 4's `config diff` will show it.
- **Swap on another user's run answers `GP101`, not `42501`** (case 17). Postgres runs BEFORE ROW
  triggers before the RLS `WITH CHECK`, so the swap trigger's own ownership rule speaks first. The
  write is refused either way. Same for completions (`GP001`), hence the trigger switch-off in 17.
- **Repeat check after the lock** was already in the first draft and is now the review's rule.
- **Smoke-test layout.** Case 3 inserts all 20 completions on u1's run (slots 3 and 9 pulled
  forward onto the days of 2 and 8). Cases 4 to 8 run on `smoke3`, whose run has slots 1 to 3 done
  (an unnumbered setup block between 3 and 4). Case 10 proves "not your run" (u2 on smoke3's run)
  and "not active" (smoke3's run set `abandoned` by the postgres role). Extra assertions beyond
  §5.4: a seventh baseline key is refused; clients cannot update `user_programs`; `user_id`
  defaults to the caller; `completed_at` ignores a client value; `authenticated` cannot execute the
  sweep. Test helpers are `pg_temp` functions, gone at the end of the session.
- **`private.valid_sequence`** also requires the array's lower bound to be 1, so `sequence[slot]`
  always means slot.
- **Named constraints** beyond §4: `user_event_queue_payload_check`, `user_swaps_replacement_differs`,
  indexes `user_action_completions_run_day_idx`, `…_user_idx`, `user_days_user_idx`,
  `user_swaps_user_idx`, `user_event_queue_pending_idx`.
- **Row types** (`RunRow` etc.) are declared in `api/rows.ts` and re-exported by each api file
  (`runs.ts` exports `RunRow`, and so on), so the contract's import paths hold and there is no
  import cycle. `rows.ts` also exports `toSwapInsert` as §5.1 lists.
- **`database.ts`**: `user_days.Update` leaves out `user_id` as well as the key (nothing should move
  a day to another owner); the `DimensionScores` and `Reflection` exports are gone (no importer).
  `insertCompletion` sends `pulled_forward` and `celebration_line` as given.
- **Template path**: `content_path = "./supabase/templates/<name>.html"` works (the mails arrive in
  our wording); the `./templates/` fallback was not needed.

### The diff (task 8)

`supabase gen types typescript --local` to `$TMPDIR`, both files formatted with prettier and
compared table by table with a script: six tables (`profiles`, `user_programs`,
`user_action_completions`, `user_days`, `user_swaps`, `user_event_queue`), **no missing table or
column, no nullability difference, no Insert optionality difference**. Generated `Functions`:
exactly `delete_account` and `email_in_use` (helpers are in `private`), so none left out. Narrowed,
never widened: 16 Row columns (`baseline_scores` Json to `Scores`, `payload` Json to its object,
and every check-listed text column to its union). `sequence` is `string[]` in both.

### Task proofs

- Task 1: the migration applies; `cron.job` shows the job; `delete from auth.users` in a definer
  function and the `private` helpers under a check as `authenticated` both work (cases 13, 18, 20).
- Task 2: with rule 5 (`GP004`) removed in a scratch copy, case 8 fails
  (`a third action on 01-06 was not rejected`); restored. `values`, `rows` and `errors` checks were
  each seen failing once (a dropped tuple value, a broken `toClock`, an unknown code).
- Task 3: after reset, `free@` has 5 completions, 1 event, 0 pending; `test@` 2 completions, 0
  events; `POST /auth/v1/token?grant_type=password` returns 200 for both.
- Task 4 (after `supabase stop && supabase start`): `POST /auth/v1/signup {}` gives
  `is_anonymous: true`; with its token `PUT /auth/v1/user {email}` puts "Confirm your email for The
  Good Partner" in Mailpit with a six-digit code, the user still anonymous with `email_change` set;
  `POST /auth/v1/otp` for a seed user puts "Your sign-in code for The Good Partner" with a code. No
  em dash in any template.

### Foreign edits, copy gaps, pending SQL

None. Nothing under `utils/supabase/api/` or `types/` was left over from D0 beyond `auth.ts`.
`api/auth-rules.ts` was not created (S3b's). Auth mail wording lives in `supabase/templates/*` and
the subjects in `config.toml` (§4.14): for wave 4's copy pass.

### Blocked

Nothing. pg_cron loads locally; whether it loads on the hosted plan is wave 4's push to see (the
`do` block only notices if not).

### For the next slices and the integrator

- F4: seed users `test@goodpartner.local` / `free@goodpartner.local`, password `password123`.
  `useLoopActions.swap` must reset an Active day itself. After `deleteAccount`, sign out locally.
  `dbErrorKind` tells a repeat (`repeat`) from a rule; `insertRun`, `insertCompletion`,
  `insertSwap` already resolve a retried write.
- S3b: `emailInUse` throws `GP301` after ten calls a day per user or thirty per client address.
  `DB_ERROR.denied` (`42501`) is a refusal, not a lost session (fix round 1).
  `GP301` is not a failure to show the user: treat it as "unknown", go on to claim the address with
  `updateUser({ email })`, and fall back to sign-in if Auth answers `email_exists`. A capped shared
  network (an office, a carrier NAT) then never blocks anyone (fix round 2). A guest's `updateUser({ email })`
  sends `email_change`; verify with `type: 'email_change'`.
- Wave 4: push the migration and config (`config diff` first: `enable_confirmations`, `otp_length`
  6, `otp_expiry`, anonymous sign-ins, manual linking, templates, redirect glob). Risk §12 row 2
  (`delete from auth.users` owned by `postgres` on hosted) is unproven remotely.

### Fix round 1 (code review `2026-12-05-v1-app-build-code-review-02-database.md`)

The migration was edited in place; `supabase db reset` applies it cleanly.

| # | Finding | Fixed |
| --- | --- | --- |
| 1 | `email_in_use` cap bypass | A second cap: `private.email_checks` now holds either a `user_id` row or an `ip_hash` row (one of the two, each unique). `email_in_use` read the first entry of `x-forwarded-for` (corrected in fix round 2: the client sets that entry), stored its sha256 hex, and raised `GP301` past 30 checks a UTC day per address, as well as past 10 per user. With no header only the user cap applies. Smoke case 19: four users behind one address; three spend 10 each, the fourth's first check raises `GP301`, and the same user with no header is answered; no stored hash contains the address. |
| 2 | Case 17's run-update assertion proved nothing | Runs as u1 on its own runs: `set sequence[1] = 'zz'` and `set status = 'abandoned'` each update 0 rows, and the program 2 run keeps `sequence[1] = 'x01'` and stays active. Seen failing with an update policy added in a scratch run. |
| 3 | `notSignedIn` also meant an RLS refusal | Renamed `DB_ERROR.denied` (`'42501'`), commented: "not signed in" from the two functions and any row-security refusal; never a reason to sign out. `errors.check` asserts it. No other code used the key. |
| 4 | Writing as another user untested | Case 17: u2 sends smoke4's `user_id` on smoke4's run, with the true next slot and action, for a completion and for a swap: `42501` for both (the triggers pass; the policies refuse). |
| 5 | Repeat before ownership | Both triggers first read the run's owner and raise `GP001` / `GP101` if it is not `new.user_id`; then the repeat check, the lock, the repeat check again, then "active". A retry on the owner's completed run still reads as `23505`. |
| 6 | Small gaps | Case 12: a wrong `profile` raises `GP106`; a swap on smoke3's abandoned run raises `GP101`. Case 21 counts the guests due before the sweep and asserts the sweep removed exactly that many, so an old dev guest no longer fails `check:db`. |

**Owner flag, corrected.** `email_in_use` tells any caller whether an address has an account. The two
caps bound one user to 10 answers a day and one client address to 30 a day. They do not bound an
attacker with many addresses, since a guest session costs one request from each. The RPC is also
not the only way to learn this: Supabase Auth answers a guest's `updateUser({ email })` for a taken
address with its own `email_exists` error, which reveals the same fact whatever this function does.
So the real choice is a product one for the owner: accept that whether an address has an account
is discoverable, or change how claiming an email works (for example, always send the code and say
nothing about the address). The caps only make bulk lookups slower and costlier.

Address rows in `private.email_checks` were never deleted (fix round 2: the sweep now clears them); user rows
go with the user.

Checks after the round: `supabase db reset` exit 0; `npm run check:db` exit 0, 21 notices (the last
`21 sweep passed (pg_cron job scheduled)`); typecheck and lint clean; `npm run check` 194 tests, 194
pass.

### Fix round 2 (re-review of fix round 1, same review file)

| # | Finding | Fixed |
| --- | --- | --- |
| R1 | The address cap keyed on a header the client controls | `email_in_use` takes the address from `cf-connecting-ip` when present (Cloudflare overwrites it), otherwise from the **last** `x-forwarded-for` entry (the one the gateway appended), never the first. No header: per-user cap only. Smoke case 19: three users each send ten checks with a different first `x-forwarded-for` entry every call and the same last entry; the fourth user's check (another first entry) raises `GP301`, and no row is keyed on a client-sent first entry. With both headers, `cf-connecting-ip` decides: a fresh one is answered although the `x-forwarded-for` address is spent, and the spent one in `cf-connecting-ip` is refused. Seen failing with the first-entry read in a scratch run. Probed through the local API (Kong): a request sending `X-Forwarded-For: 192.0.2.55` was not keyed on that value, so the gateway appends the address it saw. Which header reaches `request.headers` on the hosted project is for wave 4 to confirm. |
| R2 | Address rows never deleted; "hash" overstated | `private.sweep_anonymous_users()` (the nightly job) also deletes address rows whose day is more than two days old; smoke case 21 proves a 3-day-old row goes and a 1-day-old row stays. The comments and these notes now call the stored value a pseudonymous hash: an IPv4 sha256 can be reversed by trying every address. |
| 3 | S3b and `GP301` | Added to the notes for S3b above: `GP301` means "unknown", never a blocked claim. |

Checks after the round: `supabase db reset` exit 0; `npm run check:db` exit 0, 21 notices (the last
`21 sweep passed (pg_cron job scheduled)`); typecheck and lint clean; `npm run check` 194 tests, 194
pass.

### Wave 4 (schema pass)

- **Second migration, `20261205000002_analysis_calls.sql`** (idempotent): the analysis spend cap of ruling 18
  (`private.analysis_calls`, `private.analysis_call_days`, `public.take_analysis_call`, service role only), moved
  unchanged in substance from `supabase/pending/account-analysis-calls.sql` (deleted); and `email_in_use()` dropped
  with `private.email_checks` and the sweep's clearing of it (Supabase Auth answers a taken address with
  `email_exists`, so it had no caller). `GP301` is retired (`errors.check.mjs` lists it in `RETIRED`), the
  `emailInUse` wrapper and the `database.ts` row are gone. Smoke case 19 is now the cap: 5 a user a day, 500 in
  all, the UTC day boundary, no execute or read for `authenticated` or `anon`, the cascade on account delete
  keeping the day's total; and that `email_in_use` and its table are gone. Seen failing before
  `supabase migration up`; 21 notices after. Generated types diffed: no public table changed;
  `take_analysis_call` left out of `database.ts` on purpose (the app cannot execute it).
