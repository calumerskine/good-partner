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
**Retake** — an onboarded player takes the quiz again from Today's "Finish the quiz" (no program)
or Profile's "Take the quiz" (no scores). It opens on the first question and walks a shortened
list (`retakeSteps`): the trial screen is dropped, since the free week was promised the first time,
and a player who already has a program ends on the scores — "Continue" there saves them and goes
back to where the retake started, with no second pick and no second commit. A player with no
program runs on to the pick, the commit and the bridge, then Today. The × at the end of the top
row, and Android's back where there is no back icon, leave the retake for where it started and
clear its saved answers. A skipped note writes nothing, so a retake never clears the note sealed
the first time.
*Guarded by:* `flatten-steps.check.mjs` (the retake's list) and `note.check.mjs` (`noteWrite`).
The exit and the return are manual (`docs/release-smoke-checklist.md` §3a).

**3. Program match** — weakest two dimensions + relationship state → `rankPrograms`.
*Guarded by:* `match-program.check.mjs`. The one to understand: an ineligible program takes −10,
which has to dominate every dimension bonus (max 2), or a user is handed a program written for a
different relationship state. `check:content` covers the input side — `relationship_state`
option values must be exactly `thriving`/`drifting`/`strained`, because
`toRelationshipState()` coerces anything else to `null` and then *no* program is eligible.
**The offer** — `programOffer(rankPrograms(...))` takes the ranking and returns the best eligible,
unlocked program, up to two alternatives, and the locked ones. Quiz results and the next-program
screen both read it, so neither can show a program the user's state excludes or one still locked.
A program is locked until the user has finished `minCompletedPrograms` programs; a completed one is
never offered again. `match-program.check.mjs` covers the locks, the completed filter and the
transition order.
**Next program** — on day 20 Today's footer reads "Choose your next program" and pans up to the
`next` region. One screen: a relationship-state control (preselected from the profile; the one
fresh answer, since choosing the next program runs no quiz: flow 2's Retake is only for a player
with no program or no scores), and under it the offer re-dealt for that state. Order is the
finished program's `nextPrograms` first (the owner's recommended transitions), then score, and score
alone when no transition is available. Choosing writes the state to the profile and enrols
(`startNextProgram`); back writes nothing. A user with nothing left to start sees an empty state.
*Guarded by:* `match-program.check.mjs` for the offer; `check:content` for the content it rests on —
`minCompletedPrograms` can be reached, every `nextPrograms` entry is a real, other program, and each
relationship state has at least one program a new user can start (it also prints a coverage report,
which never fails); `check:db` for `user_programs_once`, the partial unique index that stops a user
re-enrolling in a program they have already completed. The screen and its motion are manual
(`docs/release-smoke-checklist.md` §4b).

**4. Daily loop + events** — Today renders `computeCurrentDayInfo(current_day, program)` → complete
→ trigger advances the day and enqueues events → the consumer plays them as celebration screens.
*Guarded by:* `compute-day.check.mjs` (day→week→action mapping), `streak.check.mjs`,
`loop_smoke_test.sql` (20 completions, the 19/3/1 event counts, duplicate-day rejection, RLS),
`reveal-schedule.check.mjs` (which tick animates, after what delay, grow vs. flare), and
`check:content` (every week has exactly 5 actions and every reference resolves — the app
hardcodes 5 days/week, so a short week strands a day with no action). The overlay and the
celebration motion are both manual, and the **day-5 double event** is the case that already
broke once.
**First-run Today** is the other half of the bridge: with no action completed Today's kind is
first-run, the button takes the `firstRunCta` copy ("Begin day 1" in Studio, "Mark day 1 done" as
the fallback) and the card is already in place, since the bridge dealt it (`lastDealtDay`). The commit cuts to Today, which arrives fresh: the masthead,
week track, card, button and Shuffle rise in reading order and the tab bar rises last, from the fifth block's start. `fresh`
(`app/index.tsx`) is set in the commit that starts the hand-off and spent by the first open day that
mounts with it, so a day roll-over afterwards is in place and does not rise again; it is cleared
once the camera leaves Today if Today drew something other than an open day. The kind is re-derived
from `completedActions` every render, so a session left open overnight does not offer `firstRunCta`
on day two. Manual.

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

