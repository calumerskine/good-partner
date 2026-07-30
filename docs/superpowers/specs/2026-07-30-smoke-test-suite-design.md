# Smoke-test suite — design

**Date:** 2026-07-30
**Goal:** a regression guard for the run-up to release. Minimal, no test framework, one
command per tier.

## Why now

The app has five `*.check.mjs` files and one SQL test, but they grew ad hoc: only two of the
five are documented, and the three highest-consequence pieces of logic have no coverage at
all. Between now and TestFlight the changes most likely to break something silently are
content edits in Sanity (made outside the repo, by a human, with no typecheck) and touch-ups
to onboarding. Neither is currently guarded.

## Non-goals

- **No test framework.** Node's built-in `--test` runner already discovers and runs the
  existing `*.check.mjs` files green, so a runner costs zero dependencies. Adding
  `jest-expo` + `@testing-library/react-native` to render components was considered and
  rejected: four dev deps and a babel config to smoke-render three screens that a 90-second
  device pass covers better.
- **No coverage target.** Each check exists because that logic has broken or would break
  silently. Checks are not added per-function.
- **No CI.** There is no remote. These are commands a human runs before a build.

## The four tiers

### Tier 0 — static (exists)

```
npm run typecheck && npm run lint
```

Both at zero errors, zero warnings. Unchanged.

### Tier 1 — pure logic

```json
"check": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test 'src/**/*.check.mjs'"
```

Node 24 strips types on import, so a `.check.mjs` can import the real `.ts` module directly —
no build step, no duplicated implementation. The one constraint: **a module under check may
only import `@/…` paths as `import type`**, because Node cannot resolve the alias and type
imports are erased before resolution.

Existing, kept as-is: `fill`, `compute-day`, `streak`, `reminder-dates`, `post-auth-route`.

Three added:

**`src/utils/scoring/calculate-scores.check.mjs`**
Decides every user's dimension scores, program match and results graph. Zero coverage today.

- per-dimension average, rounded
- blindspot penalty of −15, clamped at a floor of 10
- blindspot naming a dimension that has no scored answers: reported, no crash, no phantom key
- unanswered questions and answers matching no option are skipped, not scored as 0
- options with `score: null` skipped
- open text captured; empty string → `null`
- no questions → `{}` rather than a throw

**`src/utils/scoring/match-program.check.mjs`**
`rankPrograms` — the only consumer, and untested.

- an eligible program outranks an ineligible one (the −10) even with a worse dimension fit
- primary === weakest → +2; supporting === weakest → +1; primary === second-weakest → +1
- absent or empty `eligibilityCriteria` counts as eligible for every state
- ties preserve input order (`programId asc` from the GROQ query), so the pick is deterministic
- empty program list → `[]`

Two supporting changes in `match-program.ts`:
- `import { Program }` → `import type { Program }` (required for Node to load the module)
- delete `matchProgram` (~65 lines, zero callers, replaced by `rankPrograms`) — it is already
  flagged as dead code in CLAUDE.md, and leaving it means either an untested export or checks
  written for code nobody calls

**`src/components/onboarding/flatten-steps.check.mjs`**
`flattenSteps` and `getStepId` move out of `wizard.tsx` into
`src/components/onboarding/flatten-steps.ts` (~20 lines; the wizard imports them). They are
the **onboarding resume contract**: `useOnboardingState` persists `getStepId(step)` to SQLite,
and on relaunch the wizard looks that string up in the freshly flattened list. If the id
shape drifts, the lookup returns −1 and the user silently restarts the quiz with their
answers still in the row.

- a quizStep with N questions flattens to N steps, one question each
- the preamble appears only on the first of those, and not at all when a session exists
  (`skipPreamble`) or when `showPreamble === false`
- a quizStep with zero questions is dropped entirely
- non-quiz steps pass through untouched, in order
- `getStepId` is `_key:questionKey` for a single-question quizStep, `_key` otherwise
- ids are unique across a flatten, and identical across two flattens of the same input

### Tier 2 — DB loop + RLS (exists)

`supabase/loop_smoke_test.sql` already covers the signup trigger, enrollment, 20 completions,
the day advance, duplicate-day rejection, the 19/3/1 event counts, the status flip, and
cross-user RLS on all four tables. It runs in a transaction and rolls back.

Only change: an alias so it is one command rather than a re-typed incantation.

```json
"check:db": "psql \"$(cd .. && supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '\\\"')\" -v ON_ERROR_STOP=1 -f ../supabase/loop_smoke_test.sql"
```

Requires the local stack running.

### Tier 3 — content, against live Sanity

```json
"check:content": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --env-file=.env.local scripts/content.check.mjs"
```

Deliberately **not** part of `npm run check`: it needs network and `.env.local`, and an
offline run of the logic checks must stay green. Run it before any build, and after any
content edit.

It imports the app's **real GROQ query strings** from `src/utils/sanity/queries/*` rather than
re-writing them, so a query edit is exercised by the check instead of being shadowed by a
copy. This is what Phase 2 verified by hand, made repeatable:

- `config`, `todayPage`, `profilePage`, `onboardingFlow` all resolve (i.e. are published)
- every published program: `weeks.length * 5` days, every week has 5 `actions`, and every
  action string resolves to a real `action` doc after the `^action-` strip
- every day-1 action has a title and a description (the first thing a new user sees)
- no `relationshipStateTag` still carries `healthy` / `tension` / `crisis`; every
  `eligibilityCriteria` value is `thriving` / `drifting` / `strained`
- **onboardingFlow ↔ scoring bridge:** every quiz question has a `key`, a `dimension` and
  options carrying `score`; exactly one `isBlindSpot` and one `isOpenText` question; every
  `mapsToDimension` names one of the six dimensions in `config`

That last group is the class of break Tier 1 cannot see: `calculate-scores` is correct for
the input it is given, and silently drops a question with a missing `dimension` or a
misspelled `mapsToDimension`. The dimension goes unscored, the spider graph loses an axis and
the program match shifts — with no error anywhere.

### Tier 4 — device pass

`docs/release-smoke-checklist.md` — an ordered manual pass covering only what no script can
reach, absorbing the reminders device checklist already on this branch:

1. fresh install → onboarding → quiz → results graph → paywall dismiss → tabs appear
2. kill and relaunch → still authed, lands on Today
   *(`ensureDevSession()` was already deleted in `56159ca`, so this is no longer blocked. The
   checklist still opens by confirming a clean install lands on welcome, because anything that
   auto-signs-in makes this step pass for the wrong reason.)*
3. Apple sign-in, Google sign-in, and the welcome → skip-to-sign-in path
4. quit mid-quiz → relaunch → same question, answers intact
5. complete day 1 → celebration → dismiss → Today shows the done state
6. reach a day-5 completion → **two** celebration events, dismissed one after the other
   (the exact regression that shipped once already)
7. reminders: toggle on → permission prompt → allow; deny path → Settings link; change time;
   toggle off cancels
8. airplane mode launch → error + retry, not "No active program — complete onboarding"
9. paywall: sandbox purchase → Pro pill on Profile → Customer Center opens

## CLAUDE.md changes

1. **New "Main Flows" section** — the six user-visible flows (auth, onboarding + scoring,
   program match, daily loop + events, reminders, paywall), each with the tier that guards it
   and what stays manual. This is the section the user asked for: it is the map from "what
   the app does" to "what would catch it breaking".
2. **Commands rewritten** — `check`, `check:db`, `check:content` replace three hand-typed
   commands; all eight checks listed.
3. **Two stale facts corrected**, found while exploring:
   - the react-query v3 → `@tanstack/react-query` migration is **done** (v5 in
     `package.json`, 18 files importing it, zero `react-query` imports, dep removed). Both
     the Code Style line and the Phase-1 "queued" note describe a state that no longer
     exists.
   - the `matchProgram` dead-code item is resolved by the deletion above.

## Cost

3 new check files, 1 new script, 1 new doc, 1 extracted module, ~65 lines deleted, 3 npm
scripts, zero dependencies.
