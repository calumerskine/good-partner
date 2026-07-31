# Good Partner — Application Reference

> **Purpose of this document.** A single contextual briefing for anyone — human designer or AI
> agent — who has to reason about this product without reading the whole codebase first. It
> describes what the app is, where every piece of data lives, what happens on every screen, and
> which conditional states a design has to account for.
>
> **Companion documents:** `CLAUDE.md` (engineering conventions, current build status),
> `docs/release-smoke-checklist.md` (manual QA pass), `docs/superpowers/specs/*` (per-feature designs).
>
> Verified against the codebase and the **live published Sanity dataset** on 2026-07-31.

---

## 1. App Summary & Purpose

### 1.1 What it is

**Good Partner** is a relationship self-improvement app for one person in a couple. It is not a
couples app: the partner never installs anything, is never messaged, and never sees a score. The
user works on themselves, privately, one small action per day.

### 1.2 The problem it addresses

People who want their relationship to be better usually know that in the abstract and have no idea
what to *do* on a Tuesday. Advice books are long, therapy is expensive and slow to start, and habit
apps ask you to invent the habit yourself. Good Partner converts a vague intent ("I should be more
present") into a named, five-minute, do-it-today instruction, and keeps a visible record that you
did it.

### 1.3 Core value proposition

| Promise | How it is delivered |
| --- | --- |
| **Tell me what's actually wrong** | A ~17-question quiz scores the user across six named dimensions and surfaces the two lowest, plus one self-declared blind spot. |
| **Give me a plan, not a library** | A multi-week **Program** is matched to those weak dimensions *and* to the state of the relationship. The user never browses a catalogue. |
| **One thing a day, small enough to do** | Exactly one **Action** per day, with a stated duration (typically 5–15 minutes) and a one-line rationale. |
| **Show me I'm keeping it** | A ruler of ticks — one per day — plus a streak count and a reverse-chronological log of what was kept. |
| **Make finishing feel like something** | Escalating celebration screens on day completion, week completion, and program completion. |

### 1.4 The six dimensions

Fixed vocabulary, used identically in Sanity, Supabase and the app:

`presence` · `expression` · `initiative` · `resilience` · `curiosity` · `reliability`

Display names and per-band explanatory copy are editable in the CMS (`config.dimensions`); the
**ids are not** — Supabase, the scoring function and the program matcher all key off them.

### 1.5 Feature set

- **Auth** — Sign in with Apple, Google, or email + password (Supabase Auth).
- **Onboarding quiz** — CMS-authored, one question per screen, resumable if the app is killed mid-quiz.
- **Scoring** — six averaged dimension scores, a blind-spot penalty, one free-text answer.
- **Program matching** — ranked recommendation, best match plus one alternative.
- **Daily loop** — today's action, mark-as-done, one-tap reflection, day advances automatically.
- **Progress** — ruler, streak, completion log, dimension spider graph.
- **Celebrations** — three tiers, driven by a server-side event queue.
- **Daily reminders** — opt-in, local notifications, off by default.
- **Subscription** — RevenueCat paywall in onboarding + Customer Center on Profile.
- **Content operations** — nearly every string, several visual choices, and the entire onboarding
  flow are editable in Sanity Studio without an app release.

### 1.6 Current maturity (as of 2026-07-31)

| Area | State |
| --- | --- |
| Onboarding, scoring, matching, daily loop, celebrations, reminders | Implemented and exercised |
| Content | **Only programs 1 and 2 are published** (140 action documents exist). Programs 3–8 are defined in the schema but do not exist as documents. |
| Paywall | Code complete; RevenueCat dashboard (products, entitlement, offering, paywall) not yet configured. No server-side receipt verification. |
| Programs browse/detail screens | Built and styled, but **delisted from the tab bar — unreachable by users**. |
| Production infrastructure | Supabase prod project, Sanity prod dataset, EAS build project: all still to do. |

---

## 2. System Architecture & Data Model Mapping

### 2.1 The three data stores

```
┌─────────────────┐        read-only        ┌──────────────────────────┐
│  Sanity CMS     │ ──────────────────────► │  Expo / React Native app │
│  (content)      │        GROQ / CDN       │  React 19, Expo SDK 56   │
└─────────────────┘                         │  Expo Router             │
                                            │  TanStack Query v5       │
┌─────────────────┐   auth + RLS reads      │  NativeWind              │
│  Supabase       │ ◄─────────────────────► │  Reanimated + Skia       │
│  (user state)   │   inserts / updates     └───────────┬──────────────┘
│  Postgres+RLS   │                                     │
└─────────────────┘                                     │ local only
                                            ┌───────────▼──────────────┐
                                            │  expo-sqlite             │
                                            │  in-progress quiz answers│
                                            └──────────────────────────┘
                                            ┌──────────────────────────┐
                                            │  AsyncStorage            │
                                            │  session + reminder pref │
                                            └──────────────────────────┘
```

**The split is strict:**

- **Sanity** holds everything an editor should be able to change: programs, actions, the onboarding
  flow, screen copy, empty/error states, visual overrides. The app **never writes to Sanity.**
- **Supabase** holds everything about a specific person: profile, scores, enrolment, completions,
  pending celebrations, subscription status. Every table has RLS.
- **SQLite** holds only in-flight onboarding answers, so a killed app resumes mid-quiz. Cleared on
  completion.
- **AsyncStorage** holds the Supabase session (so auth survives a restart) and the reminder preference.

**Repository layout** — one git repo, no workspace tooling; each package installs and runs independently.

```
gp/
├── good-partner/   Expo client
├── studio-gp/      Sanity Studio v5
├── supabase/       local config, migrations, seed, SQL smoke test
└── docs/           workspace plans & specs
```

---

### 2.2 Supabase schema

Four tables, all in `public`, all with RLS enabled. Migrations:
`supabase/migrations/20260521000001_initial_schema.sql`, `20260727000001_action_reflection.sql`.

#### `profiles`

One row per authenticated user. **Created automatically** by a trigger on `auth.users` insert — the
app never inserts a profile.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` **PK** | → `auth.users(id)`, `on delete cascade` |
| `living_situation` | `text` | `cohabitants` \| `separated` \| `ldr` (check constraint), nullable |
| `relationship_state` | `text` | `thriving` \| `drifting` \| `strained` (check constraint), nullable |
| `dimension_scores` | `jsonb` | `{ presence: 62, expression: 35, … }` — 0–100 per dimension |
| `blindspot_dimension` | `text` | the dimension the user self-identified as weakest |
| `onboarding_completed_at` | `timestamptz` | **the gate**: null ⇒ the app shows the wizard, not the tabs |
| `subscription_status` | `text` not null | `free` (default) \| `trial` \| `paid` \| `cancelled` |
| `subscription_expires_at` | `timestamptz` | mirrored from RevenueCat |
| `created_at` | `timestamptz` not null | default `now()` |

**RLS:** select own, update own. **No insert policy and no delete policy** — insert is the trigger's
job (`security definer`), and deletion happens only by cascade from `auth.users`.

#### `user_programs`

The user's enrolment. A **partial unique index** (`user_programs_one_active`) enforces *at most one
active program per user* at the database level.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` **PK** | `gen_random_uuid()` |
| `user_id` | `uuid` **FK** | → `profiles(id)` cascade |
| `program_id` | `smallint` not null | **Sanity's `program.programId`** (1–8) — a soft reference, not an FK |
| `program_name` | `text` not null | denormalised at enrolment so the DB trigger can build event payloads |
| `week_theme` | `text` | week 1's theme, denormalised |
| `current_day` | `smallint` not null | default `1`; incremented by trigger |
| `total_days` | `smallint` not null | default `20`; written as `weeks.length × 5` |
| `status` | `text` not null | `active` (default) \| `completed` \| `abandoned` |
| `enrolled_at` / `completed_at` | `timestamptz` | |

**RLS:** select / insert / update own. No delete policy.

#### `user_action_completions`

The ledger. One row per day kept.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` **PK** | |
| `user_id` | `uuid` **FK** | → `profiles(id)` cascade |
| `program_id` | `smallint` not null | Sanity program id |
| `day_number` | `smallint` not null | 1-based across the whole program |
| `action_id` | `text` not null | **Sanity's `action.actionId`**, already stripped of the `action-` prefix |
| `completed_at` | `timestamptz` not null | default `now()` |
| `reflection` | `text` | `easy` \| `insightful` \| `challenging` (check constraint), nullable |

**`unique (user_id, program_id, day_number)`** — the same day cannot be completed twice.

**RLS:** select own, insert own, update own — but a `before update` trigger
(`freeze_completion_columns`) raises unless *only* `reflection` changed. This is what stops the
day-advance trigger being replayed by an update.

#### `user_event_queue`

Server-authored celebrations waiting to be shown.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` **PK** | |
| `user_id` | `uuid` **FK** | → `profiles(id)` cascade |
| `event_type` | `text` not null | `action_complete` \| `week_complete` \| `program_complete` (check) |
| `payload` | `jsonb` not null | shape depends on type, see below |
| `created_at` | `timestamptz` not null | consumption order |
| `processed_at` | `timestamptz` | null ⇒ still pending; set when the user dismisses it |

**RLS:** select own, update own. **No insert policy for users** — only the `security definer`
trigger writes here, so a client cannot forge a celebration.

Payloads:

| Event | Payload |
| --- | --- |
| `action_complete` | `{ program_id, day_number, action_id }` |
| `week_complete` | `{ program_name, week_number }` |
| `program_complete` | `{ program_name }` |

#### Relationships at a glance

```
auth.users ─1:1─► profiles ─1:N─► user_programs          (≤1 active, enforced by index)
                     │
                     ├─1:N─► user_action_completions      (unique per program+day)
                     │
                     └─1:N─► user_event_queue             (written only by trigger)

program_id / action_id are *soft* references into Sanity — no FK, no cascade,
no guarantee the content still exists. Every read path must handle "not found".
```

#### Database logic (this is where the product's rules actually live)

| Trigger / function | Fires | Does |
| --- | --- | --- |
| `handle_new_user` | after insert on `auth.users` | inserts a `profiles` row (`on conflict do nothing`) |
| `process_action_completion_events` | after insert on `user_action_completions` | the whole daily loop — see below |
| `freeze_completion_columns` | before update on `user_action_completions` | rejects any change other than `reflection` |

**`process_action_completion_events` in full:**

1. Look up the user's **active** program. If there isn't one, do nothing (returns silently).
2. **If `day_number >= total_days`** (the final day):
   - enqueue `program_complete`
   - set the enrolment `status = 'completed'`, `completed_at = now()`
   - *(no `action_complete`, and no fourth `week_complete`)*
3. **Otherwise:**
   - enqueue `action_complete`
   - if `day_number % 5 = 0`, also enqueue `week_complete` with `week_number = day_number / 5`
   - `current_day = current_day + 1`

> **Known asymmetry, deliberate and documented.** The final day celebrates the *program* only. Days
> 5, 10 and 15 produce **two** events in one dismissal sequence — this is the case that has broken
> before and the one to test first after any change to the celebration overlay.

> **Five days per week is hardcoded** in the trigger (`% 5`), in `computeCurrentDayInfo`, in
> `enrollInProgram` (`weeks.length * 5`) and in the week-complete screen. A Sanity week with four or
> six actions silently strands a day with no action.

---

### 2.3 Sanity schema

Studio v5, schema in `studio-gp/schemaTypes/`. Six document types, plus reusable objects.

#### Documents

| Type | Cardinality | Purpose |
| --- | --- | --- |
| `config` | singleton | The six dimensions (id, name, description, chart colour, score bands), tag/badge styles, tab labels and global retry copy. Validation forces **exactly 6** dimensions. |
| `onboardingFlow` | singleton | The **ordered list of onboarding steps**. Adding, removing or reordering a screen is a content edit, not a release. |
| `todayPage` | singleton | Every string on the Today screen *and* on all three celebration screens, plus the reflection options and all empty/error states. |
| `profilePage` | singleton | Every string on Profile, including the reminder card, notification copy, preset times and the permission-denied state. |
| `program` | 8 planned, **2 published** | A multi-week plan. |
| `action` | **140 published** | One daily action. |

#### `program`

| Field | Type | Notes |
| --- | --- | --- |
| `programId` | number, required | 1–8. **This is the id stored in Supabase.** |
| `name` | string, required | shown everywhere |
| `primaryDimension` / `supportingDimension` | dimension enum, required | drives matching |
| `eligibilityCriteria` | array of `thriving`/`drifting`/`strained` | empty ⇒ eligible for everyone |
| `unlockCondition` | string | descriptive only; not enforced in code |
| `weeks[]` | array of objects | `weekNumber`, `theme`, `outcome` (the user-facing sentence), `focusDimension`, `primaryFocus`/`supportingFocus` (internal editorial notes), `intensityTarget`, **`actions[]` — an ordered list of action-id strings** |

Live data: P1 *Showing up fully* (presence/initiative, eligible `thriving`+`drifting`, 4 weeks);
P2 *Getting through this* (resilience/presence, eligible `strained`+`drifting`, 4 weeks).

#### `action`

| Field | Notes |
| --- | --- |
| `actionId`, `title` | required. `title` is the instruction ("Six second kiss") |
| `description` | the body text on the card |
| `estimatedMinutes` | 1–120, default 10 — rendered as the duration tag |
| `rationale` | the "why this matters" aside |
| `sources` | reference material; **not currently rendered** |
| `primaryDimensionTag`, `livingSituationTag`, `relationshipStateTag`, `momentTag` | taxonomy for authoring/filtering; the daily loop does **not** filter on them — the program's week list is the authority on what runs on which day |
| `intensityLevel` | `easy`/`moderate`/`vulnerable` — rendered as a badge |
| `visualStyle` | per-action look override (below) |

#### Onboarding step objects

`onboardingFlow.steps[]` is polymorphic. Six step types exist:

| Step type | Fields of interest |
| --- | --- |
| `welcomeStep` | title, subtitle, ctaText |
| `quizStep` | title, optional `preamble` sub-screen, `showPreamble`, `showProgressBar`, **`questions[]`** |
| `resultsStep` | title, subtitle, `aiAnalysisEnabled` *(declared, not implemented)*, `programCards[].ctaLabel` |
| `programOverviewStep` | title, tagline, `freeWeekCta`, `firstActionPreview` |
| `accountCreationStep` | title, subtitle |
| `paywallStep` | `useRevenueCatPaywall`, `offeringId`, plus a full fallback paywall (title, subtitle, features[], ctaLabel) |

Every step also carries **`controlsConfig`** — `showControls`, `showBack`, `backLabel`, `ctaLabel` —
so the bottom bar of any screen can be relabelled or removed from the CMS.

#### `onboardingQuestion` (object inside `quizStep`)

| Field | Notes |
| --- | --- |
| `key` | **snake_case, validated.** This is the answer key, and for two keys it is also a Supabase column: `living_situation`, `relationship_state`. |
| `title`, `subtext`, `placeholder` | copy |
| `type` | `select_one` \| `select_many` \| `number` \| `text` |
| `dimension` | which dimension a `select_one` question scores |
| `isBlindSpot` | this question's answer *penalises* a dimension rather than scoring one |
| `isOpenText` | the narrative question; captured, never scored |
| `options[]` | `value` (snake_case, validated), `label`, `score` (10/35/62/90 by convention), `mapsToDimension` (blind-spot only) |

> **Two option-value sets are load-bearing.** `relationship_state` options must be exactly
> `thriving`/`drifting`/`strained` and `living_situation` exactly `cohabitants`/`separated`/`ldr`,
> because the app coerces anything else to `null` — and a null relationship state makes **no program
> eligible**. `npm run check:content` asserts this against the live dataset.

#### Shared objects

- **`screenState`** — `{ heading, body, cta }`. The universal shape for every empty, blocked and
  error state. Rendered by `StateView`, which falls back **field by field**, so a half-filled
  document can never produce a blank screen.
- **`visualStyle`** — per-item look override: `accent` (indigo/ink/emerald/muted), `surfaceTint`
  (none/indigo/warm), `headingFont` (serif/sans). **A fixed named vocabulary, never raw hex** — a
  typed colour has no dark-mode pair and nothing stops it landing at 1.8:1.
- **`controlsConfig`** — the onboarding bottom bar, described above.

---

### 2.4 How Sanity content maps onto Supabase user data

This is the seam worth understanding before changing anything.

#### The action-id chain

```
Sanity program.weeks[w].actions[d]      e.g. "action-six-second-kiss"
        │
        │  computeCurrentDayInfo() strips the leading "action-"
        ▼
    "six-second-kiss"
        ├──────────────► GROQ:  *[_type=="action" && actionId == $actionId][0]   → the card
        └──────────────► Supabase INSERT user_action_completions.action_id
                                          (the stripped form is what is stored)
```

There is **no referential integrity** across this boundary. Unpublishing an action, renaming an
`actionId`, or shortening a week list breaks the day silently at runtime — which is why
`npm run check:content` exists (every week has exactly 5 resolvable actions) and why Today has a
dedicated "missing action" state.

#### Day → content resolution

`computeCurrentDayInfo(currentDay, program)` is the whole mapping, and it is pure:

```
totalDays  = program.weeks.length × 5
clamped    = clamp(currentDay, 1, totalDays)
weekIndex  = floor((clamped − 1) / 5)
dayInWeek  = ((clamped − 1) mod 5) + 1
→ { weekNumber, weekTheme, dayInWeek, dayNumber, actionId }
```

#### Enrolment: content → user row

`enrollInProgram(userId, program)` writes:

| Supabase column | Sanity source |
| --- | --- |
| `program_id` | `program.programId` |
| `program_name` | `program.name` |
| `week_theme` | `program.weeks[0].theme` |
| `total_days` | `program.weeks.length × 5` |

`program_name` is denormalised **because the Postgres trigger builds celebration payloads and cannot
read Sanity.** If a program is renamed in the CMS, users already enrolled keep the old name in their
event payloads; the Today masthead prefers the live Sanity name.

#### Values that must stay in lockstep across the three systems

| Vocabulary | Sanity | Supabase | App |
| --- | --- | --- | --- |
| Relationship state | `program.eligibilityCriteria`, `action.relationshipStateTag` (+`all`), quiz option values | `profiles.relationship_state` check | `toRelationshipState()` |
| Living situation | quiz option values, `action.livingSituationTag` (+`all`) | `profiles.living_situation` check | `toLivingSituation()`, `profilePage.livingSituationLabels` keys |
| Reflection | `todayPage.reflectionOptions[].value` | `user_action_completions.reflection` check | `Reflection` type |
| Dimensions | `config.dimensions[].id`, `question.dimension`, `option.mapsToDimension`, program dimensions | `profiles.dimension_scores` keys | `calculateScores`, `rankPrograms` |
| Event types | — | `user_event_queue.event_type` check | `EVENT_REGISTRY` |

> Legacy note: `healthy` / `tension` / `crisis` were the old relationship-state words. They are gone
> everywhere. Do not reintroduce them.

#### Client data layer

All reads go through TanStack Query v5 hooks in `src/hooks/`; screens never call a client directly.
Global defaults: `staleTime` 5 minutes, `retry` 2.

| Query key | Source | Hook |
| --- | --- | --- |
| `['app-config']` | Sanity `config` | `useAppConfig` — blocks the app shell |
| `['onboarding-flow']` | Sanity `onboardingFlow` | `useOnboardingFlow` |
| `['programs']` | Sanity all programs | `usePrograms` |
| `['action', id]` / `['action-titles', ids]` | Sanity actions | `useAction` / `useActionTitles` |
| `['today-page']`, `['profile-page']` | Sanity page singletons | `useTodayPage` / `useProfilePage` |
| `['user-progress']` | Supabase enrolment + completion count + last completion | `useUserProgress` |
| `['completed-actions', programId]` | Supabase completions | `useCompletedActions` |
| `['event-queue']` | Supabase pending events | `useEventQueue` |
| `['reminder']` | AsyncStorage | `useReminder` (`staleTime: Infinity`) |
| `['revenuecat-offering', …]`, `['revenuecat-customer-info']` | RevenueCat SDK | `useOffering`, `useCustomerInfo` |

---

## 3. Complete User Flows

### Flow A — First run & onboarding

**Entry point:** app launch with no `profiles.onboarding_completed_at` (and no in-session completion
flag). `AppShell` renders `Wizard` instead of the tab bar.

**Content source:** the entire step order comes from Sanity. The **live published order** is:

```
welcomeStep → quizStep ×5 → resultsStep → programOverviewStep → accountCreationStep → paywallStep
```

The five quiz steps hold **17 questions total**, and `flattenSteps()` explodes them into **one
question per screen** — so the user walks ~21 screens. The preamble sub-screen rides on the first
question of a quiz step only, and is skipped entirely for a session that is already signed in.

| # | Screen | Interaction | Data |
| --- | --- | --- | --- |
| 1 | **Welcome** | CTA forward; "Already have an account? Sign in" jumps straight to the account step with `_signInMode` set | Sanity: flow |
| 2–18 | **Quiz question** (one per screen) | select-one / select-many / number / free text. Optional hairline progress bar. Inline validation blocks an empty answer. | **Every keystroke/tap writes `{currentStepId, answers}` to SQLite** |
| 19 | **Results** | Six score rows (name — rule — figure), a "where to start" note naming the two lowest, then **two program cards**: best match (emphasised) and one alternative. Selecting one stores it in answers and advances. | Sanity: programs. Scores computed on leaving the last quiz question; recomputed here if a resumed session lacks them |
| 20 | **Program overview** | The chosen program's weeks as a ledger (mono ordinal, serif theme, outcome), plus an optional first-action preview | answers |
| 21 | **Account creation** | Apple (iOS only) / Google / email+password, expandable. Sign-up ⇄ sign-in toggle. | **Supabase Auth.** On success the `handle_new_user` trigger creates the profile row. Then: `saveOnboardingAnswers` → profile update + `enrollInProgram`; `refreshProfile` |
| 22 | **Paywall** | RevenueCat dashboard paywall if enabled and a key exists; otherwise a Sanity-authored feature list + package list with "Restore purchase" and "Skip for now" | RevenueCat; on purchase `syncSubscription` writes `subscription_status` / `subscription_expires_at` |

**On completion** (`handleComplete`): re-read the session (the prop lags a fresh sign-up by a
render) → `saveOnboardingAnswers` → `completeOnboarding` (stamps `onboarding_completed_at`) →
`refreshProfile` → **await** invalidation of `['user-progress']` → clear SQLite → show tabs.

> The awaited invalidation is load-bearing: `useReminder()` populates the progress cache before
> enrolment exists, and without the refetch Today mounts against a stale `null` and shows "no active
> program" until the app is restarted.

**Scoring (`calculateScores`), precisely:**

1. Collect option `score` values grouped by `question.dimension`. **Skip** any question that is a
   blind-spot question, is open text, has no `dimension`, has no options, is unanswered, whose answer
   matches no option, or whose matched option has no `score`. (A skipped question is *absent*, never
   a zero.)
2. Average per dimension, rounded.
3. Blind spot: the selected option's `mapsToDimension` gets **−15, floored at 10**. The dimension is
   recorded as `blindspot_dimension` even if it had no score to penalise.
4. Open text: captured if a non-empty string.

**Matching (`rankPrograms`):** take the two lowest-scoring dimensions. For each program —
ineligible for the user's relationship state ⇒ **−10**; `primaryDimension` = weakest ⇒ +2;
`supportingDimension` = weakest ⇒ +1; `primaryDimension` = second weakest ⇒ +1. Sort descending.
The −10 is deliberately larger than any achievable bonus, so an ineligible program can never
outrank an eligible one. An empty `eligibilityCriteria` means eligible for everyone.

**Resume:** relaunching mid-quiz reads the SQLite row, looks the saved step id up in a freshly
flattened list, and restores both position and answers. If the lookup fails (the CMS flow changed
under the user) the quiz restarts with answers intact.

**Terminal states:**

| Outcome | What the user sees |
| --- | --- |
| Success | Tab bar, Today screen, day 1 |
| Sign-up needs email confirmation | Alert + inline notice "Check your email…", form flips to sign-in mode; user stays on the account step |
| Auth cancelled (Apple/Google back-tap) | Nothing — silently returns, never rendered as an error |
| Signed in but the progress write failed | "You're signed in, but we couldn't save your progress" + an explicit **Try again** button bound to the known user id |
| Signed in, no quiz data, not yet onboarded | Routed **back to the first quiz question** (`postAuthRoute` → `restart`) rather than into an empty app |
| Flow or SQLite failed to load | Full-screen message; the wizard cannot proceed |

---

### Flow B — Returning sign-in

**Entry:** app launch with a persisted session (AsyncStorage), or "Already have an account".

1. `AuthProvider` picks the session up via `onAuthStateChange` and fetches `onboarding_completed_at`.
2. **Onboarded** ⇒ tabs, straight to Today. **Not onboarded** ⇒ the wizard, with the welcome screen
   skipped (`minStep = 1`) and the quiz preamble suppressed.
3. On the account step, a one-shot effect detects the existing session and routes without showing the
   form at all.
4. RevenueCat's app user id is aliased to the Supabase user id, so entitlements follow the account
   rather than the device.

Sessions auto-refresh; an `AppState` listener starts/stops the refresh loop on foreground/background.

---

### Flow C — The daily loop (the core flow)

**Entry:** Today tab.

**Reads on mount:** `todayPage` + `config` (Sanity), `['user-progress']`, `['completed-actions']`
(Supabase), then `['action', actionId]` (Sanity) once the day resolves.

**Step by step:**

1. **Resolve the day.** `doneToday = isTodaysActionDone(lastCompletedAt)` — true if the last
   completion was within **4 hours** *or* on the same calendar date. (The 4-hour grace exists so a
   23:50 completion still reads as "today" at 00:30.) If done, show the day just finished
   (`completedActions`); otherwise the live `currentDay`.
2. **Render.** Masthead (eyebrow, streak pill in accent when > 0, program name in serif) → ruler →
   the day's body → the log.
3. **The body is one of four:**
   - *Program complete* — a closing card, no action.
   - *Done today* — "Day N complete" + "Day N+1 unlocks tomorrow". The action text is deliberately
     **not** repeated.
   - *Action available* — `ActionCard`: eyebrow, intensity badge, serif title, description, an
     accent-ruled "why this matters" aside, and the **Mark as done** button.
   - *No action found* — the missing-content state.
4. **Mark as done** → haptic → `INSERT user_action_completions (user_id, program_id, day_number =
   completedActions + 1, action_id)`, retried twice.
5. **The trigger fires** (§2.2) — day advances, events enqueued, or the program is closed out.
6. **Optimistic update** — the progress cache is patched locally; `['event-queue']` and
   `['completed-actions']` are invalidated; the celebration overlay is shown.
7. **Celebrations play** (Flow D).
8. **Reminders re-arm** — the progress cache write reaches `useReminder`, which drops today's now
   unnecessary notification without Today knowing reminders exist.

**The log:** completions in reverse order, each row a zero-padded ordinal + the action's real title
(fetched in one batched GROQ query) + the reflection badge. Hidden entirely at one entry — a single
row is not a history.

**Streak** (`computeStreak`): consecutive **local-midnight** calendar days ending today, or ending
yesterday if today isn't done yet (the streak stays alive until the day actually runs out). Multiple
completions on one date count once.

**Terminal states:**

| Outcome | Screen |
| --- | --- |
| Success | Celebration overlay, then Today in its "done" state |
| Progress/programs fetch failed | Dedicated error state **with retry** — deliberately distinct from "no program", because the shared blank screen used to push users back through onboarding on a network blip |
| No active program | `noProgramState` |
| Day maps to a missing action | `noActionState` — user-facing copy, no mention of the CMS |
| Duplicate day (double tap, two devices) | The unique constraint rejects the insert; the mutation errors and progress is refetched |
| Program finished | `programCompleteState` card; the enrolment is `completed` and nothing further can be logged |

---

### Flow D — Celebrations (event queue consumption)

**Entry:** the Today mutation succeeds and mounts `EventQueueConsumer` inside a full-screen fade-in
overlay. (It is *only* reachable this way — pending events are not replayed on a later app open.)

1. Fetch all `user_event_queue` rows with `processed_at is null`, oldest first.
2. Render the **head of the list** through `EVENT_REGISTRY`, keyed by event id so each event
   remounts and cross-fades rather than swapping contents in place.
3. Dismiss → the id is added to a local acknowledged set (so the head advances immediately) **and**
   `processed_at` is written. A failed write rolls the local acknowledgement back.
4. Empty queue ⇒ `onComplete()` hands control back to Today.

> There is deliberately **no cursor**. An earlier version kept an index *and* filtered acknowledged
> events out, so on days 5/10/15 (two events) the index advanced while the list shrank — rendering
> `null` inside an opaque overlay with no way out. Do not reintroduce an index.

**The three screens, escalating one gesture at a time:**

| Event | Visual | Extra |
| --- | --- | --- |
| `action_complete` | one ruler tick **grows** | + reflection prompt: three one-tap pills (`easy` / `insightful` / `challenging`), written optimistically to `user_action_completions.reflection`; a failed write is not surfaced |
| `week_complete` | the week's five ticks **flare in sequence**; the week number as a large serif numeral | |
| `program_complete` | the **whole ruler draws**, the screen washes in the accent gradient, and the total counts up 0 → N in step with it | Always the last event, so its CTA is never "Continue" |

Haptics: success on action and week, "triumph" on program. The accent wash is the single sanctioned
break from ink-on-paper restraint, earned by firing once per program rather than once per day.

**Terminal states:** all events dismissed ⇒ overlay fades out to Today. Fetch error ⇒ an error
screen whose **button is always rendered** regardless of CMS copy — it is the only way out of a
full-screen opaque overlay.

---

### Flow E — Profile & progress review

**Entry:** Profile tab.

| Region | Content | Source |
| --- | --- | --- |
| Masthead | Page title, "Pro" pill when the entitlement is active, email, living-situation label | Supabase + RevenueCat + `profilePage` |
| Stats | Actions done · Day streak (accent when > 0) · Focus dimension | derived |
| Chart | Skia spider graph over the six dimensions | `profiles.dimension_scores` + `config.dimensions` |
| Insight | "Strongest" and "Where to grow" — highest and lowest scored dimension, each with the band copy whose `min…max` contains the score | `config.dimensions[].scoreBands` |
| Reminder card | Switch + preset time pills | AsyncStorage + `profilePage` |
| Account | "Manage subscription" → RevenueCat Customer Center | hidden entirely with no RevenueCat key |

**States:** loading (mono "Loading…" inside a safe-area screen); page-load error (local fallback copy
only — the CMS copy is exactly what failed); **no scores yet** ⇒ an explanatory line replaces the
chart, because an unscored graph collapses to a dot and reads as a rendering bug. Strength and focus
blocks each hide when there is nothing to say.

---

### Flow F — Daily reminders

**Entry:** the switch on the Profile reminder card. **Off by default.** Entirely local — no push
tokens, no server, no APNs/FCM.

1. Toggle on → OS permission prompt. Granted ⇒ preference persisted to AsyncStorage *and* the shared
   query cache. Denied ⇒ a "blocked" banner with a link to system settings; **the switch stays
   visibly on** rather than silently flipping off behind the user.
2. Pick a preset time (authored in Sanity, `HH:MM` 24-hour, validated).
3. `syncReminders` cancels everything pending and schedules a rolling **14-day** window of one-shot
   date triggers. Today is included only if the time hasn't passed *and* the action isn't done.
4. The window is re-armed on every app open and whenever progress changes — so completing today's
   action drops today's reminder.
5. Returning from system settings with permission newly granted re-syncs on foreground.

**Terminal states:** enabled + scheduled; denied (banner + settings link); disabled (all cancelled).

**Ceilings, stated rather than hidden:** a user who does not open the app for 14 days lapses out of
the window entirely; the notification body **cannot name the day's action** (`current_day` advances
on completion, not by date, so date→action is unknowable at schedule time); and `syncReminders`
cancels *every* scheduled notification in the app, which is correct only while this is the sole
scheduler in the tree.

---

### Flow G — Subscription

**Entry points:** the onboarding paywall step; the Profile "Manage subscription" link.

1. `configureRevenueCat()` runs at module load. With no key the SDK stays unconfigured, `useOffering`
   is disabled, and every paywall surface degrades to skippable — the app must never trap a user
   behind a paywall that cannot transact.
2. RevenueCat's app user id is aliased to the Supabase user id on auth.
3. Purchase or restore → `syncSubscription(customerInfo)` maps the entitlement onto `profiles`:
   no entitlement ⇒ `free`; `periodType === 'TRIAL'` ⇒ `trial`; otherwise ⇒ `paid`; plus
   `subscription_expires_at`.
4. A `CustomerInfoUpdateListener` mirrors later renewals and expiries the same way.

**Terminal states:** purchased (advance / Pro pill); restored; "No previous purchase found";
cancelled (silent, never an error); skipped; RevenueCat unavailable ⇒ the step is a no-op pass-through.

> **This write is client-trusted.** The device reports its own entitlement. Before anything is
> actually gated behind payment this needs a RevenueCat webhook into a Supabase edge function.
> Marked in-source as a known shortcut.

---

### Flow H — Programs browse *(built, currently unreachable)*

`app/programs/index.tsx` and `app/programs/[id].tsx` exist and are fully styled: a ledger list of all
programs with locked ones dimmed (unlocked = program 1 or the user's own), and a detail screen with
the week breakdown and intensity badges. **The tab trigger is not registered**, so no user can reach
either. ~330 lines pending a decision: reinstate or delete.

---

## 4. Information Architecture & Screen Inventory

```
App root  (fonts → SQLite → QueryClient → SanitySync → Auth → AnimatedSplashOverlay)
│
├── ⏳ Blocking: fonts loading                              → renders nothing
├── ⏳ Blocking: auth + app config loading                  → renders nothing
├── ❌ Blocking: app config failed                          → "Failed to load app config" (dead end, no retry)
│
├── ONBOARDING WIZARD          [when onboarding_completed_at is null]
│   ├── ⏳ Loading flow / SQLite state
│   ├── ❌ Flow or SQLite error
│   ├── 1. Welcome                       → CTA · "Sign in" shortcut
│   ├── 2. Quiz preamble (sub-screen)    → conditional: first question only, hidden when signed in
│   ├── 3. Quiz question × 17            → select-one / select-many / number / text
│   │      states: unanswered · inline validation error · optional progress bar
│   ├── 4. Results
│   │      states: ⏳ skeleton (scores not ready) · ⏳ programs loading · scored
│   ├── 5. Program overview              → conditional: no program selected ⇒ weeks list hidden
│   ├── 6. Account creation
│   │      states: collapsed (social only) · expanded email form · per-button pending ·
│   │              error + Alert · "check your email" notice · retry-sync
│   ├── 7. Paywall
│   │      states: RevenueCat hosted · Sanity fallback list · ⏳ loading plans ·
│   │              no packages (skip) · purchase error
│   └── ⏳ Transitional: step index past end of flow → spinner
│
└── TAB BAR                    [when onboarding_completed_at is set]
    │   (paper background, hairline rule, ink selection — not system chrome)
    │
    ├── TODAY
    │   ├── ⏳ Loading
    │   ├── ❌ Fetch error (retry)
    │   ├── ∅ No active program
    │   ├── Main
    │   │   ├── Masthead — eyebrow · streak pill (hidden at 0) · program name
    │   │   ├── RulerProgress — tick per day, week ends taller, today in accent
    │   │   ├── Body, one of:
    │   │   │   ├── Action card (title, intensity badge, description, rationale aside, CTA)
    │   │   │   │      states: idle · pending (button spinner)
    │   │   │   ├── Done-today block
    │   │   │   ├── Program-complete card
    │   │   │   └── ∅ Missing action
    │   │   └── Completed log (hidden at ≤ 1 entry) — ordinal · title · reflection badge
    │   │
    │   └── ▣ CELEBRATION OVERLAY (modal, full-screen, opaque)
    │       ├── ⏳ Loading events
    │       ├── ❌ Event fetch error (button always rendered — only exit)
    │       ├── Action complete — tick grows + reflection pills
    │       ├── Week complete — five ticks flare + week numeral
    │       └── Program complete — full ruler draws + accent wash + count-up
    │            CTA is "Continue" mid-queue, "Done" on the last event
    │
    ├── PROFILE
    │   ├── ⏳ Loading
    │   ├── ❌ Page error (local copy only)
    │   ├── Masthead — title · Pro pill (conditional) · email · living situation (conditional)
    │   ├── Stats row — actions · streak · focus       (placeholder "—" for missing values)
    │   ├── Dimension chart  |  ∅ No scores yet
    │   ├── Strongest / Where to grow  (each conditional on having scores)
    │   ├── Reminder card
    │   │      states: off · on + presets · ⛔ permission denied (banner + settings link)
    │   └── Manage subscription link   (hidden with no RevenueCat key)
    │
    └── PROGRAMS  ⚠️ routes exist, NOT registered in the tab bar — unreachable
        ├── List — ledger rows, locked rows dimmed
        │      states: ⏳ loading · ❌ error (retry) · ∅ no programs
        └── Detail — week breakdown + intensity badges
               states: ⏳ loading · ❌ error · ∅ not found · locked
```

**Navigation model.** Expo Router with native tabs. There is **no route guard** — the wizard vs.
tabs decision is a single conditional render in `AppShell`. Onboarding is not a route stack; it is a
step index inside one component, so there is no OS back gesture through the quiz, only the in-screen
back control. Celebrations are an absolutely-positioned overlay over Today, not a route.

---

## 5. Design & State Requirements

### 5.1 Design system in brief

**Editorial, not app chrome: ink on warm paper, separated by hairline rules rather than drop
shadows.** `src/global.css` is the source of truth for anything with a `className`;
`src/theme/index.ts` mirrors the same hexes for APIs that cannot take a class (Skia, the ruler ticks,
`ActivityIndicator`, native tab bar). **Edit both together** — a check asserts they match, and that
every light token has a `-dark` counterpart.

**Three type roles, never mixed within a role:**

| Role | Face | Variants | For |
| --- | --- | --- | --- |
| Editorial serif | Instrument Serif | `displaySerif` 42 · `headingSerif` 34 · `subheadSerif` 26 · `numeralSerif` 64 | the words a person *feels* — the action's name, the day numeral, a celebration. Single weight, ~20px and up; it thins out small and has no bold. |
| Sans | Gabarito | `bodySans` · `captionSans` · `labelSans` · `button` · `headingSans` 28 | everything a person reads or operates |
| Mono | Space Mono | `labelMono` 11/uppercase/tracked · `statusBadge` · `ledgerNumber` | everything a person *counts* — day numbers, durations, status tags |

That list is the entire vocabulary. A second, older scale was deleted on 2026-07-30 because it made
the app read as two different products. If a size seems missing, the real question is which of the
three roles the text belongs to.

**Colour.** Neutrals are one warm family. **Indigo (`accent`) is the only cool note and is reserved
for progress and status** — the primary CTA is ink (`primary`), never the accent, so the two never
compete. `success` means completion only, so "done" never reads as "in progress". `danger` is
validation errors only. Both accents have checked light/dark pairs at AA (the brand `#4F46E5` is only
3.2:1 on the dark canvas, which is why `accent-dark` is lifted rather than reused).

| | Light | Dark |
| --- | --- | --- |
| canvas / subtle / surface | `#F9F8F6` / `#F1EFEA` / `#FFFFFF` | `#171519` / `#1F1D23` / `#1D1B21` |
| content / muted | `#14120F` / `#6B645C` | `#F4F1EC` / `#A49DA8` |
| border / strong / track | `#E4E0D8` / `#CEC8BC` / `#E4E0D8` | `#2E2A33` / `#423C48` / `#2E2A33` |
| accent / soft | `#4F46E5` / `#EDECFC` | `#A29BFF` / `#221F3D` |
| success / soft · danger | `#047857` / `#ECFDF5` · `#DC2626` | `#34D399` / `#0C2A20` · `#F87171` |

**Layout.** 8px grid; near-square radii (`rounded-sm`, `rounded-card`, `rounded-pill`). **Pages are
ruled blocks, not stacks of cards** — `<Section label>` (hairline rule + mono eyebrow) is the
sectioning device. `Surface` is the deliberate exception for the one screen whose job is comparing
discrete objects (the results step's program cards). **Selection is marked by a border going to ink,
never by a tint** — a fill on warm paper is a shade off the canvas and reads as noise.

**The signature component is `RulerProgress`** — one tick per day, past days in ink, today in the
accent, week ends taller. A percentage bar answers "how much is left"; the ruler answers "which days
you kept", which is the actual subject.

**Motion escalates with the tier, one gesture at a time:** an action grows one tick, a week flares
its five in sequence, a program draws the whole ruler. Every animation respects reduce-motion by
collapsing to duration 0 — **skipping the cascade, never the end state**.

### 5.2 Content-driven styling (the CMS trust boundary)

Sanity can change how items look, within a fixed named vocabulary:

- `action.visualStyle` — accent, card tint, serif-vs-sans heading
- `todayPage.progressStyle` — ruler / dots / minimal bar
- `config.badgeStyles` — maps a tag value to tone (indigo/ink/emerald/muted), shape
  (bare/soft/outline), label and case

Everything routes through `src/utils/theme/visual-style.ts`. **Never raw hex** — a hand-typed colour
has no dark-mode counterpart and nothing stops it landing at 1.8:1. Every resolver is total: unknown
or missing values fall back to the house style rather than rendering `text-undefined`. **Adding an
option in the Studio means adding it here too, or it silently does nothing.**

### 5.3 Edge cases a design has to answer for

**Content integrity (Sanity ↔ Supabase has no FK):**

| Case | Current behaviour |
| --- | --- |
| Action unpublished or `actionId` renamed | Today shows `noActionState`; the day cannot be completed |
| Week has ≠ 5 actions | A day maps to nothing — 5/week is hardcoded in four places |
| Program renamed after enrolment | Today shows the live name; already-queued event payloads keep the old one |
| Program unpublished after enrolment | Today falls back to the denormalised `program_name`; the action lookup fails |
| Badge value with no `config.badgeStyles` entry | Renders as its own uppercased name in the default style |
| Partially filled `screenState` | `StateView` falls back **field by field**, never blank |
| CMS reminder presets no longer include the user's stored time | Falls back to the first preset and persists it, so UI and schedule agree again |

**Timing & concurrency:**

- **The 4-hour grace window.** A completion at 23:50 still reads as "today" at 00:30. Shared by
  Today and the reminder scheduler so the two cannot drift.
- **Streaks are local-midnight**, not UTC — a streak is what the user experienced in their timezone.
- **Days 5, 10, 15 emit two events.** The overlay must handle a sequence, and the CTA must read
  "Continue" then "Done".
- **The final day emits only `program_complete`** — no action celebration, no fourth week celebration.
- **Duplicate completion** (double tap, second device) is rejected by the unique constraint.
- **Optimistic progress** is patched locally before the server confirms; an error invalidates and refetches.

**Permissions & roles.** There is exactly one role: an authenticated user, who can see and modify
only their own rows. There is no admin surface in the app; content editing happens in Sanity Studio.
Device permissions in play: **notifications** (optional, explicit opt-in, revocable in OS settings
between sessions — checked on load and on foreground), **Apple/Google sign-in** (cancellation is a
normal outcome, never an error), and **IAP** (cancellation likewise silent).

**Conditional visibility rules to honour in any redesign:**

| Element | Hidden when |
| --- | --- |
| Streak pill | streak is 0 |
| Completed log | ≤ 1 entry |
| "Why this matters" aside | the action has no rationale |
| Reflection pills | not an `action_complete` event |
| Pro pill | entitlement inactive |
| Manage subscription link | no RevenueCat key configured |
| Reminder preset pills | reminder off, or permission denied (banner replaces them) |
| Strongest / Where to grow | fewer than 1 / 2 scored dimensions |
| Quiz preamble | already signed in, or `showPreamble` is false |
| Back button | first step, unless `controlsConfig.showBack` forces it |
| Onboarding controls bar | `controlsConfig.showControls` is false, or the screen owns its own actions (account step) |
| Apple sign-in button | not iOS |

**Accessibility.** Reduce-motion is wired into the overlay fade, the celebration cross-fade and every
reveal. Score rows carry a composed `accessibilityLabel` ("Presence: 62 out of 100"). Selection state
is announced via `accessibilityState` on the paywall packages. Errors use `role="alert"`. The
celebration error CTA is always rendered because it is the only exit from an opaque overlay. The
`danger` token exists specifically so validation text is not a raw `text-red-500` with no dark pair
and no checked contrast.

**Failure and degradation, by design:**

| Failure | Degrades to |
| --- | --- |
| No RevenueCat key | Paywall becomes skippable; Customer Center link disappears |
| Sanity fetch fails | Local `Copy` fallbacks for chrome strings; full-screen state for page documents |
| Supabase fetch fails | Explicit error + retry — never the "no program" state |
| `config` fetch fails | Hard stop with no retry ⚠️ *the one dead end in the app* |
| Network timeout | Every Supabase request aborts at 20s (RN's fetch otherwise hangs forever) |
| Reflection write fails | Silent — the celebration is not blocked for a nicety |
| Offline at launch with reminders on | Sync is skipped rather than cancelling a live window it cannot re-arm |

**Known gaps a designer should not assume away:**

- Only **two programs** are published, so the results step always chooses between the same two.
- The **Programs browse/detail screens are unreachable** — the tab is delisted.
- **Pending celebrations are not replayed** on a later app open; they only appear immediately after
  the completion that caused them.
- `resultsStep.aiAnalysisEnabled` exists in the schema and is **not implemented**.
- `action.sources` is authored and **never rendered**.
- Subscription status is **client-trusted** until a webhook exists.

### 5.4 Verification available

No test framework, by deliberate choice. Four tiers instead, all run from `good-partner/`:

| Command | Covers |
| --- | --- |
| `npm run typecheck` / `npm run lint` | strict TS, React rules (both at zero errors and zero warnings — keep them there) |
| `npm run check` | every `*.check.mjs` — scoring, matching, resume contract, day mapping, streak, reminder dates, ruler ticks, reveal schedule, visual style, theme tokens, post-auth routing |
| `npm run check:content` | live Sanity invariants — 5 resolvable actions per week, singletons published, quiz↔scoring bridge, enum values matching Supabase |
| `npm run check:db` | the trigger loop and RLS against a local stack, in a rolled-back transaction |
| `npm run check:all` | all of the above, in order |

Component rendering, the SQLite round trip, the celebration overlay, permission dialogs and IAP are
**manual** — `docs/release-smoke-checklist.md`.
