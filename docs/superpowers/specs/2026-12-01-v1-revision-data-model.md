# v1 revision: data model and content model

Addendum to `2026-12-01-v1-revision-design.md`. That file says what the app does; this one says
what is stored, where, and how the stored facts turn into what the screens show.

`S/` means the owner's source folder, `new_docs/tgp_docs/docs/`.

Nothing in production is worth keeping, so every change below may be destructive. No data
migration is written for existing rows.

---

## 1. Principles

1. **Completions are the ledger.** A program run is a frozen list of 20 actions plus the rows
   that say which were done. Position, stage, weekly count, scores and the paywall trigger are
   all derived from those rows. Nothing stores "current day".
2. **The day is a scratchpad.** One small row per calendar day holds only what cannot be derived:
   that the card went Active, a reminder time, that the day was closed, that One more today was
   pulled.
3. **The app never runs the sequencing engine.** Every sequence, variant, backup and alternate is
   authored, imported, and read as data.
4. **Scores are derived, never incremented.** Current score = baseline + steps earned. The step
   sizes are still open, so they are configuration, and changing them re-prices history for free.
5. **Content keeps its ids.** Action ids are opaque slugs. Two titles change; no id does.

---

## 2. Sanity

### 2.1 `action`

| Change | Detail |
| --- | --- |
| Add `feedbackType` | `reaction` or `feeling`, required. Source column `Feedback` (82 / 25). |
| `estimatedMinutes` | Stays. The library has no duration column and every action is written as "about 5 minutes", so the import sets **5** on all 107 and the schema default becomes 5. The app reads the field everywhere and holds no literal fallback. This is the fix for the "10 min vs 5 min" bug. |
| Content refresh | 22 descriptions, 4 rationales, 3 sources, 2 moments (`make-a-repair-attempt`, `notice-when-youre-getting-defensive` both become `solo`). |
| Two renames | `Weekend Plan by Wednesday` becomes `Plan the Weekend Early`; `Plan the Next Visit Before This One Ends` becomes `Plan the Next Visit Now`. **Title only: `actionId` and `_id` stay.** |
| Dropped source columns | `Old Category`, `Added`. Not imported. |

Vocabulary is translated at import and nowhere else:

| Source | CMS and code |
| --- | --- |
| `healthy` / `tension` / `crisis` | `thriving` / `drifting` / `strained` |
| `LDR` | `ldr` |
| "In difficulty" (docs), "Strained" (UI label) | `strained` |
| Together / Apart / Long distance (UI labels) | `cohabitants` / `separated` / `ldr` |

### 2.2 `program`

`weeks[]` becomes `stages[]`, exactly four entries.

| Field | Type | Note |
| --- | --- | --- |
| `stages[].theme` | string, required | "Stabilise". The one CMS field FB 8 asks for. The app composes "Stage N · Theme" in one helper; the number is the array index. |
| `stages[].intent` | string, required | The one line under the theme. Also the "Why this one" line on Today (FB 1). Was `outcome`. |
| `stages[].intensity` | `easy`, `moderate`, `vulnerable` | The stage's target, shown as bars and a word on the onboarding program screen. Was `intensityTarget`. Authored, not derived: program 2 has one vulnerable action in stage 1 and must still read as easy. |
| `reasonInDifficulty` | string | The state reason for a strained user (FB 2). Authored on programs 2 and 7 only. |
| `primaryDimension`, `supportingDimension`, `eligibilityCriteria`, `minCompletedPrograms`, `nextPrograms`, `programId`, `name` | unchanged | |

Removed from `program`: `weeks[].weekNumber`, `focusDimension`, `primaryFocus`, `supportingFocus`,
`actions`, and `unlockCondition`. Removing `focusDimension` is the fix for the
"stages 2 and 3 tagged Expression" bug: the label is gone from the UI (FB 1) and nothing else
reads it.

Stage themes for all eight programs are in `S/content/program_sequences_v3.md` and are tabulated
in §8.1 of the core loop doc. Getting through this: Stabilise, Stay open, Repair, Rebuild.

Eligibility after import:

| Programs | `eligibilityCriteria` | `minCompletedPrograms` |
| --- | --- | --- |
| 1, 3, 4, 5, 6 | thriving, drifting | 0 |
| 2, 7 | strained, drifting | 0 |
| 8 | thriving | 2 |

### 2.3 `programSequence` (new document type)

One document per program and profile: 45 in all (7 programs × 6 profiles, program 8 × 3).

| Field | Type |
| --- | --- |
| `program` | reference to `program` |
| `profile` | `canonical`, `ldr`, `separated`, `drifting`, `ldr-drifting`, `separated-drifting` |
| `slots[]` | exactly 20 of `{ action, backup, alternate }`, each a reference to `action`; plus `borrowed` (boolean, internal) |

`_id` is `sequence-<programId>-<profile>`. References, not id strings, so Studio refuses to delete
an action a sequence uses.

**Why full sequences and not per-slot overrides.** The source lists variants as overrides, but
`S/content/csv/program_swaps_v1__backups.csv` already holds every resolved sequence: 900 rows keyed
program × profile × slot, each with the slot's action, backup and alternate. It was cross-checked
against the sequences doc and the library with zero mismatches. Importing it row for row gives
the app a flat read with no resolution logic to get wrong, and gives the owner one place to see
exactly what a long-distance drifting user is dealt.

### 2.4 Page singletons

Copy keeps its current pattern: authored on the page singletons, with the source spec's wording
as both the Studio initial value and the in-code fallback.

- **`todayPage`**: eight celebration pools as arrays of strings: `everyDay`, `reaction`,
  `feeling`, `vulnerable`, `firstAction`, `stageEnd`, `programEnd`, `backAfterGap`. `stageEnd`
  lines carry `{n}` and `{5n}`. Plus the Today copy bank (`S/specs/today-spec.md`, "Copy bank").
  The reflection options and the old celebration fields go.
- **`paywallPage`**: restructured to one shared body (five bullets, one-shot line, reassurance,
  optional quotes, other-options label) and five variants (`soft`, `launch`, `standard`, `return`,
  `upgrade`), each with headline, subhead, badge, price note and button labels. The soft variant
  also holds `waitSeconds`, the stillness before it rises (feedback round 4). The trial timeline
  fields go. An empty `quotes` array hides the block; the mockup's quotes are placeholders and
  must not be imported.
- **`profilePage`**: reminder presets become morning time, evening time and the offers toggle.
- **`config`**: add `scoreSteps { perAction, completionBonus }`, defaults 1 and 5 (see §4.4).
- **`onboardingFlow`**: step types change as listed in the design file §7. `quizStep.layout`
  loses `round`; `paywallStep` and `bridgeStep` are deleted; `setupStep` is added.

### 2.5 The import

One idempotent script in `studio-gp/scripts/`, modelled on the existing `import-library-v4.ts`
(single transaction, dry run by default). Its sources are the CSV copies, which the owner's
README says mirror the spreadsheets.

| Step | Source | Writes |
| --- | --- | --- |
| Actions | `csv/action_library_v4__all-actions.csv` | 107 `action` patches, matched to existing documents by title, with the two renames mapped explicitly |
| Stages | `program_sequences_v3.md` (stage header rows only) | 8 `program` patches |
| Sequences and swaps | `csv/program_swaps_v1__backups.csv` | 45 `programSequence` documents |
| Celebration lines | FB 14 table | `todayPage` patch |

The script must fail, not warn, on: a title that matches no action, a sequence with a repeated
action, a slot whose backup equals its alternate, a profile with other than 20 slots. The
existing `studio-gp/data/library-v4.json` is stale and is deleted once the script runs from the
CSVs.

---

## 3. Supabase

One new migration reshapes the schema. Tables not listed are unchanged.

### 3.1 `profiles`

| Column | Change |
| --- | --- |
| `dimension_scores` | Renamed `baseline_scores`. A trigger rejects any change once it is non-null. With the retake gone nothing legitimately rewrites it. |
| `onboarding_note`, `_at`, `_opened_at` | Renamed `sealed_letter`, `sealed_letter_at`, `sealed_letter_opened_at`. Still capped at 160 characters. |
| `sealed_letter_asked_at` | New. Set when the letter screen is left by Seal it or Skip; the screen never shows again. |
| `onboarding_free_text` | New, text, capped at 1000. The optional quiz answer. Read only by the analysis function. |
| `morning_time` | New, `time`, default `09:00`. Drives the day boundary and the morning notification. |
| `morning_time_changed_on` | New. The day key on which the morning time was last changed. The key never goes back before it, so a change takes effect from the next morning (§4.1). |
| `evening_time` | New, `time`, default `20:00`. |
| `offers_opt_in` | New, boolean, default false. |
| `notification_asks` | New, smallint, default 0. The time sheet is offered while this is below 2 and permission is not granted. |
| `soft_offer_seen_at` | New. The soft offer shows only while null. Stamped when the offer rises, not when it becomes due (feedback round 3): someone who leaves Today before it rises still gets it. The offer rises after `paywallPage.variants.soft.waitSeconds` (default 4; 4 s in code when the CMS has none) of stillness on action 1's Done card (feedback round 4); the wait is not stored here. |
| `paywall_first_seen_at` | New. Picks the Return variant. It does not anchor the purchase reminders, which must reach a user who never reopens the app (design §10.3). A tap on the day 3, 7 or 30 reminder that is the first sight of the paywall stamps it with the day action 5 was done, not today, so the rest of that day stays on Return. |
| `subscription_status` | Check becomes `free`, `paid`. Still a client-written mirror for analytics, never the gate. |

### 3.2 `user_programs`

| Column | Change |
| --- | --- |
| `profile` | New, text, one of the six profile keys. |
| `sequence` | New, `text[]`, exactly 20 action ids, frozen at enrolment. A swap rewrites one element. |
| `current_day`, `total_days`, `week_theme`, `swaps` | Dropped. |

Both partial unique indexes stay (`user_programs_one_active`, `user_programs_once`).

The sequence is frozen so a CMS edit never reshuffles a run in progress. Titles and descriptions
are still read live from Sanity by id.

### 3.3 `user_action_completions`

| Column | Change |
| --- | --- |
| `user_program_id` | New, references `user_programs`. |
| `slot` | Replaces `day_number`. 1 to 20. Unique on `(user_program_id, slot)`. |
| `dimension` | New. The action's dimension at the time, so scores derive without a CMS read. |
| `day_key` | New, `date`. The local day the action counted for (§4.1). |
| `pulled_forward` | New, boolean. True for a One more today completion. |
| `feedback` | Replaces `reflection`. One of `noticed`, `smiled`, `talked`, `nothing_yet`, `lighter`, `clearer`, `not_sure`, or null when skipped. |
| `note` | Cap raised from 140 to 500. |
| `celebration_line` | New. The line shown, so the Done card reads the same when reopened and "not one of the last five" is a query. |

Insert trigger, replacing `process_action_completion_events`:

1. The run must be the user's active run.
2. `slot` must equal the run's completion count + 1, and `action_id` must equal `sequence[slot]`.
3. At most two completions per `(user_program_id, day_key)`; the second must have
   `pulled_forward`.
4. `slot` 5, 10, 15: enqueue `stage_complete`. `slot` 20: enqueue `program_complete` and mark the
   run completed.

The update trigger freezes every column except `feedback`, `note` and `celebration_line`.

The trigger does not check the paywall. Entitlement lives in RevenueCat and is only mirrored by
the client, so a server check would be theatre. Moving the mirror to a RevenueCat webhook is the
hardening step if it ever matters; it is out of scope here.

### 3.4 `user_days` (new)

Primary key `(user_program_id, day_key)`.

| Column | Meaning |
| --- | --- |
| `user_id` | For RLS: select, insert, update own. |
| `state` | `waiting`, `active` or `closed`. |
| `slot` | The slot that was the open card when the row was last written. |
| `remind_at` | `timestamptz`, null when no reminder is set. |
| `on_it_at` | `timestamptz`, null until "I'm on it" is said that day. The evening check is not sent within 60 minutes of it (§4.9). |
| `closed_by` | `user` or `notification`, null otherwise. |
| `one_more` | True once One more today has been pulled on this day. |

No row means Waiting. A day that ends without Did it needs no write: it is closed by being in the
past.

### 3.5 `user_swaps` (new)

`user_id`, `user_program_id`, `program_id`, `profile`, `slot`, `original_action_id`,
`replacement_action_id`, `kind` (`backup` or `alternate`), `reason` (`not_for_us`, `too_much`,
`already_do`, or null), `created_at`. Unique on `(user_program_id, slot)`.

Insert trigger: reject a third row for the run, reject a slot that is already done, then write
`replacement_action_id` into `user_programs.sequence[slot]`. This table is the log the Today spec
asks for.

### 3.6 `user_event_queue`

`event_type` becomes `stage_complete` or `program_complete`. Its job is unchanged: live moments
are derived from the inserted row, and the queue replays a milestone the app was killed in front
of.

### 3.7 Dropped

`user_extra_completions`, `user_check_ins`.

### 3.8 Auth configuration

`enable_anonymous_sign_ins = true`, manual identity linking on, the `goodpartner://` redirect
kept. A scheduled job deletes anonymous users older than 30 days **that have no `user_programs`
row**. The condition matters: a user who gave an email and never opened the link is still flagged
anonymous and must not be swept. It only works because the account step links first and enrols
second (design §7), so a guest discarded on an identity conflict never has a run.

### 3.9 Edge function `results-analysis`

The repo's first server code. Authenticated callers only (a guest session counts). Input: the six
scores, state, living situation, free text, the 13 answers (each question, the answer picked and
its dimension), the blind spot picked, time together, primary dimension and top dimension
(feedback round 2). The answers already live in SQLite until the account step; they now also go to
the function under the guest session, and nothing new is stored on the server. The program name
is not an input: the text is about the person and never names a program. Output: `{ text }`. It calls Claude Haiku (`claude-haiku-5-5`) with the rules in
`S/specs/onboarding-spec.md` step 6 as the system prompt, rejects any output over 60 words or
containing an em dash, a digit, the word "program" or any program name, and returns the fallback
string in that case. Neither fallback line (`results.analysisFallback`,
`results.analysisFallbackInDifficulty`) names the program. The API key is a
function secret and never an `EXPO_PUBLIC_*` variable. The free text is not logged.

---

## 4. Derived values

Each of these is one pure function with a `*.check.mjs` beside it.

### 4.1 Day key

`dayKey(now, morningTime)` is the device-local date of `now − morningTime`. With a 09:00 morning
time, 01:00 on Tuesday belongs to Monday. The key is computed on the device and stored on the
completion; the server only enforces the two-a-day ceiling against it.

Two rules keep the key from moving under the user:

- **The first day is never short.** A run's key is never earlier than the calendar date it was
  enrolled on. Someone who finishes onboarding at 07:00 on Tuesday is on Tuesday's card until
  Wednesday 09:00, not on a "Monday" that ends in two hours.
- **A new morning time starts tomorrow.** Changing the time stores today's key in
  `morning_time_changed_on`, and the key is never earlier than it:
  `dayKey = max(date of now − morningTime, morning_time_changed_on, enrolled_on)`. Moving 9:00 to
  16:00 at three in the afternoon therefore does not turn today back into yesterday and deal a
  second card, and moving 9:00 to 7:00 opens tomorrow's action at 7:00. The next morning is the
  day after the key, at the new time. The old time is not stored: an earlier form of this rule
  kept it and used it for the rest of the day, which made a time moved earlier wait one more day
  while Today already announced the new one.

### 4.2 Today

Inputs: the run, its completions, today's `user_days` row, the action library, entitlements, now.

| Condition | Today shows |
| --- | --- |
| No active run | The no-program state. |
| Access not yet known and the next slot is 6 or later | The skeleton. Never a guess (§4.7). |
| Run completed | The finished state (design §12). |
| Nothing done today, next slot is 6 or later, no access | The locked stage card. |
| Nothing done today | The next slot's card in the row's state: Waiting, Active or Closed. |
| One done today, `one_more` set | The next slot's card in the row's state: Waiting, Active or Closed. |
| One done today, `one_more` not set | Done, with One more today if it is allowed. |
| Two done today | Done, no button. |

One more today is allowed when a next slot exists and that action's intensity is not
`vulnerable`. When the next slot is 6 and the user has no access, the button still shows and
opens the paywall.

Three transitions rewrite the day's row and are easy to miss:

- **Pulling One more today** sets `one_more` and resets `state` to `waiting`, since the row's
  earlier `active` belonged to the first card.
- **A swap on an Active card** resets `state` to `waiting` and clears `remind_at`. The
  replacement always arrives Waiting.
- **Action 20** completes the run, so the "run completed" row wins from then on. Its Done state
  and the program moment are played by the Did it flow itself, and replayed from the event queue
  if the app was killed in front of them. They are not a state Today can be reopened into.

A card is **carried over** when it was already the open card on an earlier day: slot 1 enrolled
before today, or the last completion more than one day back, or a pulled card left undone.
Completing a carried card is what "back after a gap" means.

### 4.3 Position and counts

| Value | Rule |
| --- | --- |
| N of 20 | The slot of the card on screen: the open card's, or on a Done card the one just done. So the Done card for action 5 reads "5 of 20", not 6 |
| Stage | `ceil(N / 5)`, so it is the stage of the card on screen |
| Stage tiles | Five, numbered by the action's place in the program. Mint for each done action in that stage; the open card's tile is current, not mint. At "2 of 20" with one action done: one mint, one current, three later |
| This week | completions with `day_key` on or after this week's Monday, across runs, shown "of 5" and not capped |
| Days taken | `day_key` of slot 20 minus the enrolment day key, plus 1 |

### 4.4 Scores

```
current[d] = min(100, baseline[d]
                      + perAction        × completions with dimension d, all runs
                      + completionBonus  × completed runs whose primary dimension is d)
```

`perAction` and `completionBonus` come from the CMS `config`. The defaults (1 and 5) are a
placeholder for an open decision; they fit FB 25's own example of "42 → 43" for one Did it.
Abandoned runs keep their actions and earn no bonus. A free user's graph holds after stage 1
because nothing more is completed, with no special case.

The paywall doc's gating table gives one-shot holders a "snapshot after this program" and
subscribers a "continuous" graph. That is the same rule seen from outside: a one-shot holder's
graph grows with every action of their program and then stops because they have no further
program to do. There is no entitlement test in the formula.

### 4.5 Profile key

| Living situation | State thriving or strained | State drifting |
| --- | --- | --- |
| cohabitants | `canonical` | `drifting` |
| ldr | `ldr` | `ldr-drifting` |
| separated | `separated` | `separated-drifting` |

If the program has no sequence for the key (program 8 has no drifting profiles), drop the
drifting part.

### 4.6 Program ranking

Candidates are programs whose `eligibilityCriteria` include the user's state, whose
`minCompletedPrograms` is met, and which the user has not completed. Rank by the user's score on
the program's primary dimension, lowest first; ties by the score on the supporting dimension,
lowest first; then by `programId`. Onboarding ranks on baseline scores; the next-program screen
ranks on current scores and breaks ties with the finished program's `nextPrograms` before the
supporting dimension.

The reason line is `reasonInDifficulty` when the state is strained, and otherwise the score
template ("Built around {dimension}, where you have the most room to grow.").

### 4.7 Access

`resolveAccess({ slot, programId, entitlements })`:

- `slot` 1 to 5: open.
- `premium` entitlement active: open.
- `program_<programId>` entitlement active: open.
- Otherwise locked.

There is no time-based trial and no app-wide gate.

Unknown is its own answer. Today's hook treats "customer info still loading" as open; under this
rule that would flash action 6 at a free user on every cold start and could stamp the paywall as
seen. So the function returns `pending` while customer info is loading and Today waits. It still
returns open when there is no RevenueCat key (development builds) and when customer info fails
with nothing cached, because a paying user must never be trapped by a network error.

**Starting a program** is a separate rule, `canStart({ programId, priorRuns, entitlements })`: a
user's first run is always allowed; any later run needs `premium` or that program's entitlement.
This is where "a second program needs a purchase" lives. Once a run exists, its first five slots
are open by the rule above.

### 4.8 Celebration line

First match wins:

1. Slot 20: `programEnd`.
2. Slot 5, 10, 15: `stageEnd`, with `{n}` and `{5n}` filled.
3. Slot 1: `firstAction`.
4. A carried card: `backAfterGap`.
5. Intensity `vulnerable`: the `vulnerable` pool.
6. Otherwise the action's feedback pool together with `everyDay`.

For 5 and 6, drop any line among the user's last five `celebration_line` values and pick from
the rest.

---

### 4.9 Notification plan

One pure function, `notificationPlan`, returns everything to set on the device from now on; it
runs on every open and every state change and replaces what was set (design §10). Its inputs are
all on the device: the day's row, the completions, the three settings, permission, and the
store's answer.

- **Today:** a reminder at `remind_at` while the card is Active, or the evening check when none
  is set and "I'm on it" was said at least 60 minutes before it (the day row's `on_it_at`, added
  in the final lab build). At most `2 - sentToday` of them, where `sentToday` counts what was already set for this
  day key and has passed.
- **Ahead:** while a card will be open, a morning notification on days 1 to 5 from now, then on
  days 7, 9, 11 and 13, and one last line (`stillHere`) on day 15. Then nothing. Every run of the
  function starts the count again, so only someone who stays away reaches the last line.
- **Locked out, never bought:** the purchase sequence instead. Its anchor is the `day_key` of the
  completion in slot 5, read from `user_action_completions`. "Never bought" is the store's
  purchase history, not `subscription_status`. Days 1, 3, 7 and 30 at `morning_time`; the price
  notice when `offers_opt_in`, the launch offering is current and its metadata has `launchEnds`.
- **Sent once.** The device keeps the list it last set (type and time). A purchase reminder whose
  time has passed is never set again. Nothing here needs a column.

The rules and their checks are `notificationPlan`, `sequenceAnchor`, `purchaseSequence` and
`notificationOpens` in `docs/design/ledge/v1-revision-loop.js`.

## 5. Checks

| Check | Fate |
| --- | --- |
| `compute-day`, `today-day`, `today-kind`, `tomorrow`, `tile-state`, `board-weeks` | Rewritten against §4.2 and §4.3. |
| `streak`, `side-deck`, `check-in`, `assign-swaps`, `shuffle`, `rounds`, `line` | Deleted with their modules. |
| `match-program`, `weakest` | Rewritten against §4.6. `weakestTwo` goes. |
| `access` | Rewritten against §4.7. |
| `reminder-dates` | Rewritten against the notification schedule (design §10). |
| `note` | Kept, renamed for the sealed letter. |
| `flatten-steps`, `post-auth-route` | Updated: no retake list, guest-to-account routing. |
| `celebration-plan` | Rewritten against §4.8 and the two event types. |
| New | `day-key`, `scores`, `profile-key`, `celebration-line`, `swap-target`, `notification-plan`, `paywall-variant`. |
| Timing | A check ships in the phase that makes it true. The em-dash and retired-word rules for CMS strings arrive in phase 2 for the page singletons and in phase 4 for the quiz, with the copy fix. |
| `check:content` | Every program has 4 stages with theme and intent; every eligible program and profile has a 20-slot sequence; backup, alternate and action are three different published actions; every action has `feedbackType`; each pool is non-empty; each state still has a program a new user can start. |
| `check:db` | New `loop_smoke_test.sql`: 20 completions in order, out-of-order slot rejected, third completion on one day key rejected, second without `pulled_forward` rejected, 3 stage events and 1 program event, third swap rejected, swap rewrites the sequence, baseline write-once, column freeze, RLS isolation on the three new tables. |
