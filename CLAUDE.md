# Project Overview

**good-partner** — a relationship self-improvement app. Users take an onboarding quiz, get
scored across 6 dimensions (presence, expression, initiative, resilience, curiosity,
reliability), are matched to a multi-week **Program**, and each day complete one **Action**.
Completions drive a Postgres-backed event queue that triggers celebration screens.

- **App:** React Native (Expo SDK ~56, RN 0.85, React 19) — `good-partner/`
- **Database/Auth:** Supabase (Postgres + RLS + triggers) — `supabase/`
- **CMS:** Sanity Studio v5 — `studio-gp/`

**Workspace layout** — a **single git repo rooted at `gp/`** (branch `main`). Consolidated on
2026-07-27 from two separate repos (`good-partner`, `studio-gp`) plus previously unversioned
root content (`supabase/`, `docs/`, this file). Each package's full history was rewritten
under its subdirectory, so `git log`/`git blame` work across the whole timeline rather than
stopping at the merge. There is no workspace tooling: each package keeps its own
`package.json` and is installed and run independently.

```
gp/                 # ← the git repo (branch: main)
├── good-partner/   # Expo client        (own package.json, own .gitignore)
├── studio-gp/      # Sanity Studio      (own package.json, own .gitignore)
├── supabase/       # Local Supabase config + migrations + seed
└── docs/           # Workspace-level plans & specs
```

> Consolidation rewrote every commit SHA, so any SHA noted before 2026-07-27 is stale.
> Pre-merge archives of both original `.git` directories live in `.backup-pre-monorepo/`
> (gitignored) — safe to delete once you're happy with the result.

**Data-layer split:**
- **Sanity** = content (programs, actions, onboarding flow, app config, pages) — read-only from the app.
- **Supabase** = user state (`profiles`, `user_programs`, `user_action_completions`, `user_event_queue`) with RLS on every table + triggers that auto-advance the day and enqueue events.
- **SQLite** (`expo-sqlite`) = local persistence of in-progress onboarding answers (resume support).

---

# Main Flows

The six user-visible flows, and what would catch each one breaking. Use this to decide where a
change needs a check — and read it before adding one, so checks land on logic that has broken
or would break silently rather than one-per-function. Commands are in the next section; the
manual pass is `docs/release-smoke-checklist.md`.

**1. Auth** — Apple / Google / email → `handle_new_user` trigger auto-creates the profile row.
Session persisted in AsyncStorage, refreshed on an `AppState` listener.
*Guarded by:* `post-auth-route.check.mjs` (where a signed-in user lands) and the DB test's
signup-trigger assertions. Persistence, the providers and the skip-to-sign-in path are
**manual only** — and meaningless until `ensureDevSession()` is deleted.

**2. Onboarding + scoring** — Sanity-authored polymorphic steps, flattened one-question-per-screen,
answers written to SQLite on every change for resume, then scored into six dimensions.
*Guarded by:* `flatten-steps.check.mjs` (the resume contract: `getStepId` writes the SQLite
cursor, `flattenSteps` rebuilds the list it is looked up in — drift silently restarts the quiz),
`calculate-scores.check.mjs` (averaging, the blindspot penalty and its floor, and every way a
question must be *skipped* rather than scored as 0), and `check:content` for the flow itself —
a question with a missing `dimension` or a misspelled `mapsToDimension` scores nothing and
errors nowhere. The SQLite round trip is manual.
The flow ends on a **`bridgeStep`** — CMS-authored, last, naming the weakest dimension and
previewing day one; its CTA is the tap that writes the enrollment row. `weakest.check.mjs`
covers the dimension it names (shared with `rankPrograms`); `check:content` covers the two ways
content can strand a user there — a `bridgeStep` authored mid-flow completes onboarding early,
and `showControls: false` on the last step removes the only CTA out of it. The screen itself is
manual.

**3. Program match** — weakest two dimensions + relationship state → `rankPrograms`.
*Guarded by:* `match-program.check.mjs`. The one to understand: an ineligible program takes −10,
which has to dominate every dimension bonus (max 2), or a user is handed a program written for a
different relationship state. `check:content` covers the input side — `relationship_state`
option values must be exactly `thriving`/`drifting`/`strained`, because
`toRelationshipState()` coerces anything else to `null` and then *no* program is eligible.

**4. Daily loop + events** — Today renders `computeCurrentDayInfo(current_day, program)` → complete
→ trigger advances the day and enqueues events → the consumer plays them as celebration screens.
*Guarded by:* `compute-day.check.mjs` (day→week→action mapping), `streak.check.mjs`,
`loop_smoke_test.sql` (20 completions, the 19/3/1 event counts, duplicate-day rejection, RLS),
`reveal-schedule.check.mjs` (which tick animates, after what delay, grow vs. flare), and
`check:content` (every week has exactly 5 actions and every reference resolves — the app
hardcodes 5 days/week, so a short week strands a day with no action). The overlay and the
celebration motion are both manual, and the **day-5 double event** is the case that already
broke once.
**First-run Today** is the other half of the bridge: on the very first visit the ruler draws
itself once (`reveal={{ kind: "all" }}`, the existing celebration path) and the eyebrow, CTA and
caption speak to day one. Two separate concepts in `today.tsx` — `firstRun` is latched at mount
so the animation cannot be cut off mid-sequence, `firstRunCopy` re-derives every render so a
session left open overnight does not tell you to "Begin day 1" on day two. Manual.

**5. Reminders** — opt-in, local-only, a rolling 14-day window of one-shot triggers re-armed on
every app open.
*Guarded by:* `reminder-dates.check.mjs`. Permission dialogs, the denied-recovery path and the
offline relaunch are manual — the offline case is the one that shipped broken.

**6. Trial + paywall** — the first week is free for everyone, on **account age alone**: onboarding's
step promises it and sells nothing, and `resolveAccess(created_at, entitlement)` grants access
for `TRIAL_DAYS` (7) from `auth.users.created_at`. After that the RevenueCat entitlement is the
only key. The real paywall (`components/paywall/paywall-screen.tsx`, content on the `paywallPage`
singleton) mounts twice off the same copy: **dismissible** in Today once the first week's five
actions are done, and as a **hard gate in `AppShell`** in front of every tab once the week is
spent. Purchase → `subscription_status` mirrored into Supabase.
*Guarded by:* `access.check.mjs` — the day-7 boundary, the entitlement override, and the two
fail-open cases (an unreadable `created_at`, and clock skew claiming an eighth day). Everything
else is manual by nature: sandbox purchase, restore, the Pro pill, and the two paths that must
never trap a user — **no RevenueCat key** (the gate never engages) and **an empty offering**
(the screen offers a session-scoped way through instead of an unbuyable dead end).

---

# Current Status & Progress

## Implemented
- [x] Expo Router file-based navigation + provider stack (SQLite / react-query / Auth)
- [x] Supabase Auth (Apple / Google / Email) + `handle_new_user` profile auto-create trigger
- [x] Onboarding wizard — Sanity-driven polymorphic steps, SQLite resume, scoring, spider graph
- [x] Program matching / ranking from quiz dimension scores
- [x] Today screen daily-action loop with optimistic "mark complete" mutation
- [x] Supabase schema: profiles, user_programs, completions, event_queue + RLS + day-advance/event triggers
- [x] Event queue consumer + per-event celebration screens
- [x] Profile screen (dimension spider graph)

## Not done / partial
- [ ] **Rotate/revoke the leaked Sanity write token** in Sanity project settings (removed from source, but still live and still in local git history)
- [x] ~~Verify the Google iOS client ID~~ — `iosUrlScheme` in `good-partner/app.json` is now the correct reversed form (`com.googleusercontent.apps.5682679949-…`), and the matching `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` is set in `.env.local` (it was unset, so `GoogleSignin.configure()` was receiving `''`). Still unexercised on a device.
- [x] ~~**Remove `ensureDevSession()`**~~ — deleted 2026-07-29 in `56159ca`. It signed in as the seeded `test@goodpartner.local` user whenever `fetchUserProgress()` ran with no session (`__DEV__`-only), which meant you could never see the signed-out app. The seeded user stays in `supabase/seed.sql` for `check:db` and manual poking; nothing signs in automatically any more.
- [ ] **Runtime-verify auth persistence** — sign in → kill the app → confirm still authed. The code is in place but has never been exercised on a device. No longer blocked (see above); it is §2 of `docs/release-smoke-checklist.md`.
- [ ] Paywall / subscriptions — UI-only, no IAP; `subscription_status` never written
- [ ] Complete Sanity content seed (actions incomplete — see `good-partner/data/missing_actions_details.csv`). **Only programs 1–2 are published**; `rankPrograms` therefore always picks from two. Programs 3–8 do not exist as Sanity docs.
- [ ] Programs tab/routes — screens exist but delisted from tabs; **reinstate or remove**. Both were restyled onto the editorial system on 2026-07-30 (and the detail screen's hardcoded intensity-colour table was replaced by `StatusBadge` + `config.badgeStyles`, so a tag no longer renders in two different colours depending on the screen), but nothing can still reach them. Decide before shipping: this is now ~330 lines that no user can see.
- [x] ~~**Dead code:** `matchProgram`~~ — deleted (2026-07-30). `rankPrograms` is the only export and is now covered by `match-program.check.mjs`.
- [~] EAS Build / release config — `good-partner/eas.json` is in place; `eas init` (needs an Expo login) still required before any build runs

**Known asymmetry (by design, flagged not fixed):** the `process_action_completion_events` trigger emits *only* `program_complete` on the final day — no `action_complete` for the last action, and no 4th `week_complete`. Every other day emits `action_complete` (plus `week_complete` on multiples of 5). If the last day should also celebrate the action, change the `if new.day_number >= v_total_days` branch in the migration.

---

# Commands

> One repo, but **no workspace tooling** — `cd` into the package first. App commands from
> `good-partner/`, Studio commands from `studio-gp/`, Supabase commands from the repo root.

**App (`good-partner/`)**
- Dev server: `npx expo start`  (or `bun start`)
- iOS / Android native run: `npx expo run:ios` / `npx expo run:android`
- Lint: `npm run lint`  (or `npx expo lint`)
- Typecheck: `npm run typecheck`  (or `npx tsc --noEmit`)

Both are currently at **zero errors and zero warnings** — keep them there.

**Checks** — there is **no test framework** and adding one is a deliberate non-goal. Instead,
four tiers, all from `good-partner/`. Design: `docs/superpowers/specs/2026-07-30-smoke-test-suite-design.md`.
Manual pass: `docs/release-smoke-checklist.md`.

| Command | Covers | Needs |
| --- | --- | --- |
| `npm run typecheck` / `npm run lint` | types, React rules | — |
| `npm run check` | all `src/**/*.check.mjs` | — |
| `npm run check:content` | live Sanity content invariants | network + `.env.local` |
| `npm run check:db` | trigger loop + RLS | local stack running |
| `npm run check:all` | all of the above, in order | both of the above |

- **`npm run check`** runs every `*.check.mjs` through Node's built-in `--test` runner: `fill`,
  `compute-day`, `streak`, `reminder-dates` (+ `done-today`), `post-auth-route`,
  `calculate-scores`, `weakest`, `match-program`, `flatten-steps`, `ruler-ticks`,
  `reveal-schedule`, `visual-style`, `tokens`, `redact`. Node 24 strips types on import, so a
  check imports the real `.ts` module — no build step, no duplicated implementation. **The one
  constraint:** a module under check may only import `@/…` paths as `import type`, because Node
  cannot resolve the alias and type imports are erased before resolution. New checks are picked
  up by the glob; no registration.
- **`npm run check:content`** (`scripts/content.check.mjs`) asserts against the **live published
  dataset** what Phase 2 verified by hand: the four singletons are published, every program's
  weeks hold exactly 5 resolvable actions, day-1 actions have title + description, no legacy
  `healthy`/`tension`/`crisis` tags, and the onboardingFlow ↔ `calculate-scores` bridge (every
  scored question has a real dimension, exactly one blindspot and one open-text question, every
  `mapsToDimension` is a config dimension, `relationship_state`/`living_situation` option values
  match the Supabase enums exactly). It reuses the app's real GROQ strings, so a query edit is
  exercised rather than shadowed by a copy; it builds its own client because
  `utils/sanity/client.ts` reads `__DEV__`. Reports every failure in one run, then exits 1.
  **Deliberately excluded from `npm run check`** so an offline run stays green — run it before any
  build and after any content edit.
- **`npm run check:db`** wraps `supabase/loop_smoke_test.sql` in a transaction and rolls back — it
  leaves no rows behind.

**Supabase (from the repo root — local stack)**
- Start / stop local: `supabase start` / `supabase stop`
- Apply migrations to a clean local DB: `supabase db reset`
- Generate DB types for comparison (do **not** pipe straight over `database.ts` — see Code Style):
  `npx supabase gen types typescript --local > /tmp/database.generated.ts`

**Sanity Studio (`studio-gp/`)**
- Dev: `bun dev`  (or `npx sanity dev`)
- Deploy schema: `npx sanity schema deploy`
- Deploy studio: `npx sanity deploy`

---

# Design System

Editorial, not app-chrome: **ink on warm paper**, separated by hairline rules rather than
drop shadows. `src/global.css` is the source of truth for anything rendered with a
`className`; `src/theme/index.ts` mirrors the same hexes for APIs that can't take a class
(Skia, lucide, `ActivityIndicator`, the ruler ticks). **Edit both together** — and that is no
longer only a convention: `theme/tokens.check.mjs` asserts every hex in `Colors` against the
matching `--color-*`, and that every light token has a `-dark` counterpart. It was written
after finding the spider graph drawing itself in its own hardcoded `#1C1917`, a shade off the
real content ink.

**Three type roles, never mixed within a role** (`ThemedText` variants):
- `font-editorial` (Instrument Serif) — the words a person *feels*: the action's name, the
  day numeral, a celebration. Single weight, ~20px and up; it has no bold and thins out small.
  → `displaySerif` / `headingSerif` / `subheadSerif` / `numeralSerif`
- `font-gabarito` — everything a person reads or operates.
  → `bodySans` / `captionSans` / `labelSans` / `button`, plus `headingSans` for the CMS's
  serif-vs-sans override (deliberately a step *below* `headingSerif`: bold sans at 34px shouts)
- `font-space-mono` — everything a person *counts*: day numbers, durations, status tags.
  → `labelMono` / `statusBadge` / `ledgerNumber`

That list is the whole vocabulary. A second, older scale (`subtitle`, `cardTitle`, `small`,
`smallBold`, `eyebrow`, `title`, `link`, `code`) ran alongside it until 2026-07-30 and is
**deleted** — every screen but Today was still on it, which is why the app read as two
different products. Don't reintroduce a variant; if a size is missing, the question is
usually which of the three roles the text belongs to.

**Colour.** Neutrals are one warm family; **indigo (`accent`) is the only cool note** and is
reserved for progress and status. The primary CTA is ink (`primary`), never the accent — the
two must not compete. `success` is completion only, so "done" never reads as "in progress".
`danger` is validation errors only, and is the system's one red — a raw `text-red-500` has no
dark pair and no checked contrast, so there is a token instead.
Both accents have checked light/dark pairs at AA; the brand `#4F46E5` is only 3.2:1 on the
dark canvas, which is why `accent-dark` is lifted rather than reused.

**8px grid** (`--spacing-*` / `Spacing`) and near-square radii (`rounded-sm` / `rounded-card`
/ `rounded-pill`).

**Pages are ruled blocks, not stacks of cards** — `<Section label>` (hairline rule + mono
eyebrow) is the sectioning device, and `Surface` is the exception for when the job is to
compare several things as discrete objects (the results step's program cards). Selection is
marked by a **border going to ink**, never by a tint: a fill on warm paper is a shade off the
canvas, which is what the quiz options used to do.

**The signature is `RulerProgress`** — one tick per day, past days in ink, today in the
accent, week ends taller. A percentage bar answers "how much is left"; this answers "which
days you kept", which is the actual subject. Tick state is pure and covered by
`ruler-ticks.check.mjs`.

**Celebration motion escalates with the tier, one gesture at a time:** completing an action
grows one tick, finishing a week flares its five ticks in sequence, finishing a program draws
every tick on the ruler. The program tier also washes the screen in the accent gradient — the
single sanctioned break from ink-on-paper restraint, earned by being rare by construction (it
fires once per program, not once per day).

**CMS-driven styling.** Sanity can override the look per item — `visualStyle` on an action
(accent / card tint / serif-vs-sans heading), `progressStyle` on `todayPage`, and
`config.badgeStyles` mapping tag values to badge tone and shape. Everything routes through
`src/utils/theme/visual-style.ts`, which resolves a **fixed named vocabulary** — never raw
hex, because a hand-typed colour has no dark-mode counterpart and nothing stops it landing at
1.8:1. Unknown values fall back to the house style rather than rendering `text-undefined`;
that is the trust boundary, and it is covered by `visual-style.check.mjs`. Adding an option in
the Studio means adding it here too, or it silently does nothing.

# Code Style Guidelines

- **TypeScript strict mode** (already enabled in `good-partner/tsconfig.json`). Keep it green.
- **Path aliases:** `@/*` → `good-partner/src/*`, `@/assets/*` → `good-partner/assets/*`. Use them; no deep relative imports.
- **File naming:** kebab-case (`use-user-progress.ts`, `account-creation-step.tsx`).
- **Styling:** NativeWind (Tailwind classes via `className`). Use the existing semantic theme tokens with dark variants — e.g. `bg-canvas dark:bg-canvas-dark`, `text-content-muted dark:text-content-muted-dark`. Reach for raw `StyleSheet`/inline styles only where NativeWind can't (Skia, Reanimated worklets).
- **Data fetching:** through **`@tanstack/react-query` v5** hooks in `good-partner/src/hooks/` — do not call clients directly from screens. *(The v3 → v5 migration is **done**: v5 in `package.json`, no `react-query` imports remain. `good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md` is now history, not a plan.)*
- **React rules are enforced by lint** (React Compiler is on). Two patterns to respect: call every hook **before** any early return — several onboarding steps previously crashed because of this — and never resolve a component into a render-scoped variable; render through `StepScreen`/`EventScreen` instead.
- **Sanity access:** import the client from `@/utils/sanity/client.ts`. GROQ queries live in `@/utils/sanity/queries/*`, fetch wrappers in `@/utils/sanity/api/*`, and types in `@/utils/sanity/types/*`. Never ship a Sanity *write* (`sk…`) token in the client — read-only/public token only.
- **Supabase access:** import from `@/utils/supabase/client.ts`. The `Database` type in `@/utils/supabase/types/database.ts` is **hand-written on purpose** — generation widens check-constrained columns to `string` and `dimension_scores` to `Json`, losing unions the app depends on. When the schema changes, generate to a temp file and **diff**, then hand-apply.
- **Relationship-state vocabulary is `thriving` / `drifting` / `strained`** everywhere — Supabase check constraint, Sanity `action.relationshipStateTag` (plus `all`), and `program.eligibilityCriteria`. Do not reintroduce `healthy/tension/crisis`.
- **No committed secrets.** Keys come from `EXPO_PUBLIC_*` env vars, not source — see `good-partner/.env.example` for the canonical list; copy it to `.env.local` (gitignored) for local dev and push it to EAS with `eas env:push <env> --path .env.local`. Note that `EXPO_PUBLIC_*` is **inlined into the JS bundle**, so only publishable keys may ever be named that way — a real secret needs a server, not an EAS secret. The app expects `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SANITY_PROJECT_ID`, `EXPO_PUBLIC_SANITY_DATASET`, `EXPO_PUBLIC_SANITY_API_VERSION`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (must be the reverse of `iosUrlScheme` in `app.json`), and optionally `EXPO_PUBLIC_SANITY_TOKEN` (read-only; omit for a public dataset). Paywall adds `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` and optionally `EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID` (defaults to `premium`); with no key the SDK stays unconfigured and the paywall degrades to a skippable screen.

---

# Finish Line Plan

Sequential milestones to get to a shippable build. Check items off as completed.

## Phase 1 — Foundation Fixes ✅ complete (2026-07-27)
Broken dependencies, security, outdated config, type errors.

Typecheck and lint both exit 0. Two items carry over into "Not done / partial" above because
they need action outside the codebase: **rotating the Sanity token** and **verifying the
Google iOS client ID**.

- [x] **SECURITY:** Token removed from `good-partner/src/utils/sanity/client.ts`; client now reads `EXPO_PUBLIC_SANITY_*` env vars and uses `useCdn` with `perspective: 'published'`.
      **⚠️ STILL REQUIRED: rotate/revoke the old `sk…` token in Sanity project settings.** It remains in local git history (introduced in `bee46bd`, removed in `49e0e84`); a history scrub was consciously declined — the repo has no remote, so revoking makes the copy inert.
- [x] **Auth persistence:** Supabase client configured with AsyncStorage (`persistSession`, `autoRefreshToken`, `detectSessionInUrl` web-only) plus an `AppState` listener driving `startAutoRefresh`/`stopAutoRefresh`. *Not yet runtime-verified (sign-in → kill app → still authed).*
- [x] **Typecheck clean:** `"typecheck": "tsc --noEmit"` added; `npx tsc --noEmit` exits 0.
- [x] **Lint clean:** `npx expo lint` exits 0 (was 63 problems). Dev-only `console.log`s removed.
- [x] **Config placeholders:** `iosUrlScheme` set in `good-partner/app.json`. **⚠️ Verify the value** — it is currently `com.pearprogramming.wingmanapp`, which is a bundle-id shape, not the `com.googleusercontent.apps.<id>` reversed client ID this plugin expects.
- [x] **Studio schema:** `scoreBands` added to `appConfig` dimensions and deployed via `npx sanity schema deploy`.
- [x] **Taxonomy fix:** Standardised on Supabase's `thriving/drifting/strained`. Sanity `action.relationshipStateTag` options and the app's `Action` type updated; all 104 existing actions are tagged `all`, so no content migration was needed.
- [x] **DB types sync:** Verified against `supabase gen types typescript --local` (run against the live local stack) and the migration — all 4 tables, columns, nullability and optionality match. `database.ts` stays hand-written deliberately: generation widens check-constrained columns to `string` and `dimension_scores` to `Json`, losing the unions the app relies on. Added the FK `Relationships` metadata that was missing.
- [x] **Orphan cleanup:** All listed experiments and `data/programs_full(old).ndjson` deleted; nothing referenced them.
- [x] **Tech-debt note:** Decided — migrate to `@tanstack/react-query` right after Phase 1. Rationale + migration checklist in `good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md`. **Since done:** v5 is installed and every hook uses it; no `react-query` imports remain.

## Phase 2 — Core Data Flows
Hook Sanity GROQ queries and Supabase mutations fully into the screens with real content.

Loop-first pass (2026-07-27): P1–P2 content + ranking + completion gate + SQL/trigger loop verified.
Programs 3–8 and the Programs tab decision remain deferred.

Audit + smoke test (2026-07-27) — both halves of the loop verified end to end:
- **DB** (`supabase/loop_smoke_test.sql`): signup trigger → enroll → 20 completions. Asserts profile auto-create, the one-active-program index, duplicate-day rejection, `current_day` advance, 19 `action_complete` + 3 `week_complete` + 1 `program_complete`, status flip to `completed`, and the post-completion no-op. RLS: a second user sees 0 rows on all four tables, cannot forge a completion, cannot acknowledge someone else's events.
- **Content** (live Sanity): P1/P2 are both 4 weeks × 5 days = 20, every week-referenced action id resolves to a real doc after the `action-` strip, day-1 actions have title + description, and no `relationshipStateTag` still carries a legacy `healthy`/`tension`/`crisis` value. 140 action docs; `config`, `todayPage`, `profilePage`, `onboardingFlow` all published.

- [ ] **Programs surface decision:** Reinstate the Programs `NativeTabs.Trigger` in `app-tabs.tsx`, or delete `app/programs/*` if intentionally cut. *(Deferred — tab stays delisted.)*
- [x] **Seed Sanity content (P1–P2):** Live programs 1–2 have machine `eligibilityCriteria` (`thriving`/`drifting`/`strained`), full 4×5 week action lists, and referenced actions resolve after `action-` strip; P1–P2 action tags remapped off `healthy`/`tension`/`crisis`. Schema options constrained + deployed. Local `programs_1,2.ndjson` synced. *(Still open: programs 3–8, curiosity coverage, broader catalog cleanup / `missing_actions_details.csv`.)*
- [x] **GROQ typing pass (loop surfaces):** Programs + actions queries/types match Today/results; `Program.eligibilityCriteria` typed as relationship-state union; `rankPrograms` prefers eligible programs by state.
- [x] **End-to-end loop:** Verified against real Sanity P1–P2 IDs + local Supabase: enroll → day-1 completion → `action_complete`; day 5 → `week_complete`; day 20 → `program_complete` + status `completed`. Fresh-user profile scores + enrollment path exercised in SQL. *(Device UI walkthrough of Wizard → celebration overlay still worth a quick manual pass.)*
- [x] **Harden completion gate:** `AppShell` sets local `onboardingDone` from Wizard `onComplete` so tabs appear without relying solely on profile refetch.
- [x] **State coverage:** Audited Today, Profile, Programs, onboarding steps and the event overlay (2026-07-27). Fixed:
      - **`event-queue-consumer.tsx` — the loop was broken on every 5th day.** It kept a `currentIndex` *and* filtered acknowledged events out of the list, so dismissing advanced both: with 2 events (days 5/10/15 enqueue `action_complete` + `week_complete`) the index went 0→1 while the list shrank 2→1, hit `currentIndex >= events.length`, and rendered `null` inside Today's opaque `absolute inset-0` overlay — blank screen, no exit, `onComplete` never fired. The cursor is gone; the head of the filtered list is always next. An empty queue now calls `onComplete` instead of rendering nothing into that overlay, and a fetch error gets a way out.
      - **Today:** removed two stray `console.log`s; `Day {dayInWeek} of {totalActions}` printed "Day 1 of 20" on day 6 (added `dayNumber` to `CurrentDayInfo`); a failed progress/programs fetch showed "No active program — complete onboarding", pushing users back through the wizard on a network blip — now a distinct error + retry.
      - **Profile:** the error path was a bare `<ThemedText>` with no `Screen` wrapper (rendered under the status bar); no loading state for config/scores; null `dimension_scores` collapsed the spider graph to a dot with no explanation.
      Left alone: onboarding steps already cover loading/error via `ScreenShell`; the paywall's silent-empty-on-RevenueCat-failure is the documented degraded path.
- [x] **Profile validation:** Profile reads `profiles.dimension_scores` into `SpiderGraph`; seed + fresh-user rows carry real score maps for that path.

## Phase 3 — Polish & Deployment
Build config, environment, and store readiness.

- [x] **Env management:** (2026-07-28) No code change needed — every key was already read from `process.env.EXPO_PUBLIC_*`, which is exactly what EAS injects, so there was nothing to "move". What was actually missing:
      - **`good-partner/.env.example`** — the documented list of required vars (committed; `.env.local` stays gitignored and is *never* uploaded to an EAS build).
      - **`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` was undocumented and unset**, so `GoogleSignin.configure()` in `app/_layout.tsx` was getting `''` — iOS Google sign-in could not have worked regardless of the scheme. Added to `.env.local`, derived from `iosUrlScheme` in `app.json` (which is now the correct `com.googleusercontent.apps.…` reversed form, so the Phase-1 ⚠️ on that is resolved).
      - **No secret is bundled — verified, not assumed.** `npx expo export --platform ios` + `strings` over the Hermes bundle: the only inlined values are the Supabase URL, `sb_publishable_…` anon key, Sanity project id `vc59pevj`, and the Google client ID. No `service_role`, no JWT, no Sanity `sk…` token. All four are publishable by design (RLS on every table; Sanity read-only). Re-run that export+grep after adding any new var.
      - **EAS secrets are not needed** and would be wrong here: `EXPO_PUBLIC_*` is inlined into the JS bundle by definition, so nothing marked secret can live there. Push the values as plain EAS env vars per environment: `eas env:push development --path .env.local` (likewise `preview` / `production` once those Supabase/Sanity/RevenueCat values exist).
- [~] **Paywall:** RevenueCat (`react-native-purchases` + `react-native-purchases-ui` 10.4.4). Config lives in `src/utils/revenuecat.ts` (`configureRevenueCat()` — key select, `__DEV__` debug logging, and a `CustomerInfoUpdateListener` that mirrors renewals/expiries into Supabase); RC app user ID tied to the Supabase user in `auth-context.tsx`; offering/customer-info/purchase/restore via `hooks/use-subscription.ts`; `utils/supabase/api/subscription.ts` writes `subscription_status` / `subscription_expires_at`.
      **The free first week (2026-08-05)** moved every sale out of onboarding. `paywall-step.tsx` is now the *trial* step — timeline, features, one CTA that only advances; its Sanity type keeps the name `paywallStep` so existing flow documents still resolve. The purchase screen is `components/paywall/paywall-screen.tsx`, driven by the new **`paywallPage`** singleton (`useRevenueCatPaywall` presents the RevenueCat dashboard paywall; otherwise the authored package list, merged with the live offering by `utils/paywall/merge-packages.ts`). Access is decided by `utils/paywall/access.ts` + `hooks/use-access.ts`.
      **No migration was needed** — `profiles.created_at` and the `subscription_status` check constraint already carried everything; the clock the app actually reads is `auth.users.created_at` off the session, which costs no query. `syncSubscription` now writes `trial` (with `subscription_expires_at` set to the free week's end) instead of `free` for a user inside that week, so the row never says `free` for someone who has the whole app.
      **Customer Center** (`RevenueCatUI.presentCustomerCenter()`) is a link at the bottom of the Profile screen, labelled by `profilePage.manageSubscriptionLabel`; a "Pro" pill shows there when the entitlement is active.
      **Still open:** RevenueCat dashboard setup — monthly/yearly products, the *The Good Partner Pro* entitlement (set `EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID` to its **identifier**, not its display name; code defaults to `premium`), and an offering — **an offering that returns no packages is now the one case that can strand a user**, so `PaywallScreen` lets them past it for the session rather than holding them at an unbuyable screen. (Onboarding no longer presents a paywall at all, so the dashboard paywall's close button is no longer load-bearing there.) Also: real `appl_…`/`goog_…` keys in place of the `test_…` sandbox key; `npx expo run:ios` (pods installed, never launched); a RevenueCat webhook so the status write isn't client-trusted; gating premium programs.
- [x] **Daily reminders:** (2026-07-29) Local-only, opt-in, off by default — `expo-notifications` schedules a rolling 14-day window of one-shot `DATE` triggers, re-armed on every app open and whenever the progress query changes. No `device_tokens` table, no Edge Function, no APNs/FCM credentials: everything needed to decide whether to notify is already on-device in `progress.lastCompletedAt`. Pure window logic in `src/utils/notifications/reminder-dates.ts` (with a `.check.mjs`), all `expo-notifications` calls behind `src/utils/notifications/schedule.ts`, preference persisted in AsyncStorage and shared in-memory via the react-query cache (`reminderQueryKey`) so the two mount points — `AppShell` and the Profile card — cannot diverge, copy and preset times authored on Sanity's `profilePage`. Design: `docs/superpowers/specs/2026-07-29-daily-reminders-design.md`.
      **Not covered — needs a server:** re-engaging users who have not opened the app in over two weeks (the window lapses), remotely changing reminder copy for already-scheduled notifications, and naming the day's action in the body (`current_day` advances on completion, not by date, so date→action is unknowable at schedule time).
      **Sharp edge:** `applySync` cancels *every* scheduled notification in the app, not just reminders — correct today because this is the only scheduler in the tree, but it will silently eat the first server push or any second local notification someone adds later.
- [~] **EAS Build:** `good-partner/eas.json` created with the three profiles — `development` (dev client, internal), `preview` (internal, Android APK), `production` (`autoIncrement`, `appVersionSource: "remote"`). No `channel` on any profile: `expo-updates` isn't installed, so channels would only produce warnings — add them alongside OTA updates if that lands. Each profile sets `environment`, so EAS pulls that environment's env vars at build time.
      **Blocked on an Expo account (needs interactive login, can't be done from here):** run `eas login` then `eas init` to create the project and write `extra.eas.projectId` into `app.json` — `eas config`/`eas build` fail without it. Then `eas env:push development --path good-partner/.env.local` and `eas build --profile development --platform ios` for the first internal build.
- [x] **Smoke-test suite:** (2026-07-30) Four tiers, zero new dependencies — see **Main Flows** above
      and the Commands table. Added `calculate-scores`, `match-program` and `flatten-steps` checks
      (the three highest-consequence pure functions, all previously uncovered), `scripts/content.check.mjs`
      against live Sanity, `npm run check` / `check:content` / `check:db` / `check:all`, and
      `docs/release-smoke-checklist.md` for the device pass. `flattenSteps`/`getStepId` were extracted
      from `wizard.tsx` into `components/onboarding/flatten-steps.ts` to make the resume contract
      testable; dead `matchProgram` deleted. All tiers verified green, and each check verified to
      *fail* on a mutated implementation.
      **Not covered by design:** no component rendering (no `jest-expo`/`@testing-library/react-native`) —
      the device checklist covers those flows instead. Onboarding's SQLite round trip, the celebration
      overlay, permission dialogs and IAP stay manual.
- [~] **Assets/identity:** (2026-07-30) The store-facing set is done and derived from the two
      supplied logos — `assets/images/logo_full.png` (mark on the brand indigo field) and
      `logo_min.png` (bare mark, transparent). Regenerated `icon.png` (1024, opaque — iOS rejects
      alpha), `splash-icon.png`, `android-icon-foreground.png` (mark at 62%, inside the 66% safe
      zone), `android-icon-monochrome.png` (alpha flattened to black, which is all Android's themed
      icon reads) and `favicon.png`. `app.json`: display name is now **Good Partner**, splash is
      `#F4F4FB` light / `#14132A` dark, the adaptive background is a flat `#F0F0FA` (the separate
      background PNG is gone — the mark's deep petal disappears on an indigo field), notification
      tint is `#6863CA`. Bundle IDs were already `com.goodpartner.app`.
      **Removed:** every Expo template asset (`expo-logo`, `logo-glow`, `react-logo*`, `expo-badge*`,
      `coin*`, `tutorial-web`, unused `tabIcons/`) and the `assets/expo.icon` Icon Composer bundle,
      which still held the Expo symbol — `ios.icon` is unset, so iOS uses `icon.png`. That also made
      `AnimatedIcon` dead (it rendered the Expo logo; only `AnimatedSplashOverlay` was ever
      imported), so it is gone from both the native and `.web` variants.
      **Still open:** an Icon Composer `.icon` bundle would give iOS 26 the tinted/clear variants —
      optional polish, and it needs Icon Composer.app. The **palette clash is resolved** — see
      the Design System section below; the canvas is warm paper and the accent is the logo's
      indigo, so the mark no longer fights the theme. The three exploratory Today screens in
      `docs/design/concept-{1-overlap,2-logbook,3-nightfall}.html` are superseded.
- [~] **Analytics:** (2026-08-05) PostHog, not Hotjar — Hotjar is browser-only and has no React
      Native SDK, and after the Contentsquare merger completed in July 2025 it never will.
      `posthog-react-native` covers the same ground (funnels, session replay, touch autocapture).
      Client + event vocabulary in `src/utils/analytics/index.ts`, which degrades exactly like
      `revenuecat.ts`: no `EXPO_PUBLIC_POSTHOG_KEY` and the client is null, every call a no-op, no
      provider mounted. 17 events, one per user-visible moment across the six flows above —
      identity in `auth-context.tsx` (same Supabase uuid RevenueCat gets), the onboarding funnel in
      `wizard.tsx`, `action_completed` off the mutation's `onSuccess` so a failed insert never
      counts as a kept day, `celebration_shown` per queue head so day 5's double still reads as
      two, and `paywall_viewed`/`purchase_*` carrying `source` to keep the week-one prompt and the
      day-8 gate apart.
      **The trust boundary is `src/utils/analytics/redact.ts`** — events carry ids and shapes,
      never content. It drops identity/free-text keys (`email`, `password`, `openText`,
      `reflection`) and any string over 120 chars as the net under that denylist; session replay
      masks all text inputs and images for the same reason (the account step's email field and the
      quiz's open-text answer are on screen as plain text). Covered by `redact.check.mjs`, verified
      to fail on a mutated denylist.
      **Still open:** create the PostHog project and set the key (use a separate project per
      environment rather than a debug flag), turn on "Record user sessions" in project settings,
      and `pod install` — `posthog-react-native-session-replay` and `@posthog/react-native-plugin`
      are autolinked native modules, so the JS bundle exports clean but replay needs a native
      rebuild. Neither is an Expo config plugin; nothing goes in `app.json`.

- [ ] **Supabase prod:** Create the production project, push migrations, re-review RLS, seed content-independent config.
- [ ] **Sanity prod:** Confirm production dataset, CORS origins, and deploy the Studio.
- [ ] **Store submission:** TestFlight + Play internal testing; store metadata, privacy labels, screenshots.
