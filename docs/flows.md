---
name: flows
description: The six user-visible flows (auth, onboarding+scoring, program match, daily loop+events, reminders, trial+paywall) and which check guards each. Read before changing behaviour in any of them or before adding a check.
---

# Main Flows

The six user-visible flows, and what would catch each one breaking. Use this to decide where a
change needs a check — and read it before adding one, so checks land on logic that has broken
or would break silently rather than one-per-function. Commands are in `docs/commands.md`; the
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

