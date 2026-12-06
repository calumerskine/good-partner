---
name: flows
description: The user-visible flows of the v1 app (onboarding and the quiz, Results and the analysis, account and sign-in, Today and Did it, the program screen, Me, notifications, the paywall, the sealed letter and the end of a run, the next program) and which check guards each. Read before changing behaviour in any of them or before adding a check.
---

# Main Flows

The flows of the app as the v1 build left it (2026-12-06), and what would catch each one breaking.
Use this to decide where a change needs a check, and read it before adding one, so checks land on
logic that has broken or would break silently rather than one per function. Commands are in
`docs/commands.md`; the manual pass is `docs/release-smoke-checklist.md`, whose sections follow the
numbers here.

**Where a check belongs.** The rules are pure functions in `good-partner/src/utils/loop/`, ported
from the lab (`docs/design/ledge/v1-revision-loop.js`) with a `.check.mjs` beside each;
`utils/loop/coverage.check.mjs` fails if a lab case or a `LOOP` export has no app counterpart, and
`purity.check.mjs` keeps the folder free of React, clients and clocks. Routing is pure too
(`components/shell/nav-rules.ts`). A slice's own rules sit beside its screens (`components/<area>/*.ts`
with a check). What is left for the device is what a pure function cannot hold: motion, haptics, the
keyboard, the system prompts, the store and real delivery.

**The shell.** One stage holds two scenes for the app's life (`components/shell/app-shell.tsx`):
the onboarding scene while there is no session, or the session has no run that is not abandoned,
and the home scene (Today, the program screen, Me, `next`) otherwise. An account that is onboarded
but has no run goes through onboarding again. Full screens (the paywall, the letter, the program
moment, the letter's return) are raised by the nav (`components/shell/nav.tsx`) and never by a
screen of its own accord.
*Guarded by:* `nav-rules.check.mjs` (which paywall opens and when, what a notification tap opens,
the end-of-run steps, back), `hooks/loop/derive-loop.check.mjs`, `adapt.check.mjs` and
`adapt-zone.check.mjs` (rows to the rules' shapes, day keys across a clock change),
`hooks/loop/in-flight.check.mjs` (a repeated write is never lost or doubled). The stage never
unmounting when a guest appears is manual (§11).

**1. Onboarding and the quiz.** One flat list of 20 steps (`utils/loop/onboarding-steps.ts`):
Welcome, Setup (living situation, relationship state, how long together), Intro, the 13 question
cards, the free text, Results, the program, the account. A pick on a question card moves on by
itself after 350 ms, never with a screen reader on. The flow is saved to SQLite as it goes, only
while the camera is on the wizard (`utils/sqlite/onboarding.ts`), and a relaunch resumes on the
saved step or the first gap before it. The cards and every line come from Sanity `revision`. The
program step shows the best match for the state and scores (`rankPrograms`, `programReason`) with
the other programs in a sheet; Start goes on to the account step, which links an account first and
enrols second. Completing writes the profile (the baseline scores ride in the same update and are
written once, by the `profiles_baseline_write_once` trigger), inserts the run, and stamps
`onboarding_completed_at` last.
*Guarded by:* `components/onboarding/flow.check.mjs` (the list, the count, resume and the first gap,
the HUD per step, back, the one-tap guard, sign-in returning to the account step or Setup),
`derive.check.mjs`, `utils/loop/onboarding-steps.check.mjs`, `setup.check.mjs`,
`quiz-scores.check.mjs`, `rank-programs.check.mjs`, and `hooks/onboarding-patch.check.mjs`, which
holds the two bugs of the old app by name: incomplete scores throw rather than being skipped
("#42, #51") and a time together over 1200 months is refused ("120 years"). `check:content` holds
the content side (13 cards then the one free-text question, every dimension scored, the
relationship-state values). The SQLite round trip and the step motion are manual (§1).

**2. Results and the analysis.** Results draws the six scores and asks the `results-analysis` edge
function for a short analysis (`hooks/use-analysis.ts`). The first ask creates the guest session if
none is held (`ensureGuestSession`). The app waits `results.analysisTimeout` seconds (4 in the CMS)
and shows the authored fallback on a timeout, a failure, a refusal or a reply the rules reject; once
a view has left loading it does not change in that run of the app, and the text is stored with the
answers so a return shows the same words. The function (`supabase/functions/results-analysis/`)
answers the fallback with no `ANTHROPIC_API_KEY`, checks the caller with the auth server, takes one
of the day's calls from `take_analysis_call` (5 a user a day, 500 in all, the second migration)
before any model call, and logs one line holding only the outcome.
*Guarded by:* `utils/supabase/api/analysis.check.mjs` (the function's accept rule agrees with the
app's, input bounds, caller and verification, the cap's numbers, the time budget, no key in the
app), `utils/loop/analysis.check.mjs`, `components/onboarding/account/analysis-view.check.mjs`, and
`check:db` case 19 (the cap: per user, in all, the UTC day, no access for `anon` or
`authenticated`). The function with a real key and its latency are manual (§2).

**3. Account and sign-in.** The account step offers Apple, Google and email. Apple and Google link
onto the guest, keeping its id; an identity that already has an account signs in to that account
instead. Email claims the address on the guest (`updateUser({ email })`) and lets the user straight
in; an address that already has an account answers `email_exists`, and the app sends the sign-in
code instead. **A claim is confirmed only by its six-digit code, typed in the app on the device that
claimed** (ledger ruling 30): the claim mail carries the code and no link, and the code is entered
later from Me's confirm row ("Enter the code"), where a guest whose only address is unconfirmed can
also claim a different one. **The server holds the same rule** (ruling 34, review 18-C1): the held
guest's own session arms its claim (`arm_claim()`) just before the code is sent, and a trigger on
`auth.users` refuses to confirm an email change on a user not armed in the last thirty seconds, so a
code typed on another guest's phone confirms nothing and ends nothing, and reads as a wrong code
(migration `20261206000002`; an Apple or Google identity proves its own address and needs no arm).
`confirmClaim` then verifies the code on a side client and adopts the session only when its user is
the guest held. When a claim is confirmed (or a guest is linked to Apple or
Google), the database ends every other session of that user (migration `20261206000001`), so a
device that claimed an address it does not own holds nothing once the owner confirms. Sign-in from
Welcome (code, Apple or Google) leads to the account step when every answer is in, else to Setup. A
sign-in link from the mail is honoured only on the device that asked for it, and only as the implicit
session link the template sends, after the server confirms its user (ledger rulings 17 and 21); a
`token_hash` link is never honoured. Sign-out is this device only (`scope: 'local'`), and a session
auth-js leaves stored when it cannot reach the server is removed by hand before the reload; a
confirmed account can also sign out its other devices (`scope: 'others'`). **An ended session reads
and writes nothing at once** (review 18-I1, migration `20261206000003`): a restrictive policy on
each of the six tables, and a check in `delete_account` and `arm_claim`, ask that the session the
token names still exists (`private.session_alive()`), so the other phone's unexpired token gets no
rows; its next profile read (on foreground, after a refused write, or at the next fetch) reads as no
row and the shell signs it out and wipes it as a deleted account does. Sign-out and account
deletion clear the local data, the device's notifications and the pending sign-in record.
*Guarded by:* `utils/supabase/api/auth-rules.check.mjs` (link rules, `tokenLive`'s 60 s margin,
`linkStep`, the teardown wiring, the claim's rules and outcomes, the offline sign-out), `components/onboarding/account/machine.check.mjs` (the state
machine, walked over every effective sequence up to seven events), `control-look.check.mjs`,
`hooks/account-of.check.mjs`, `enrol-plan.check.mjs`, `utils/loop/account.check.mjs`, and `check:db`
(cases 22 and 23: the confirmation in the auth server's own order, the arm)
cases 1, 20, 21 and 22 (signup defaults, `delete_account`, the nightly sweep of old guests, a
confirmed claim ending the other sessions; 22 skips until its migration is applied). Real Apple and
Google identities, the mail, the claim code end to end and the links on a phone are manual (§3).

**4. Today and Did it.** Today shows what `today()` derives (`utils/loop/today.ts`) from the run, the
day rows and access: a card (waiting, active, closed), Done, locked, pending, complete, or no
program. A card is dealt from the corner piece once a day. On a card the user says I'm on it (with
an optional reminder), Not today, or Did it; Did it plays the beat (lift, slam, stamp, burst, tile)
and then the Feedback sheet, after which Done shows the score step and, on actions 5, 10 and 15,
the stage moment. One more today pulls the next card the same day unless it is vulnerable; a swap
replaces the open card (two a run). Writes go through the database's triggers, which refuse a
completion out of order, a third in a day, or on a run that is not the caller's or not active, and
which enqueue `stage_complete` at slots 5, 10 and 15 and `program_complete` at 20 (closing the run).
Today never opens a paywall by itself (`AUTO_GATE = false`); the locked card's button does, and
so does One more today when the next slot is locked (the pulled card is dealt once access opens).
*Guarded by:* `utils/loop/today.check.mjs`, `position`, `day-key`, `time`, `beat`,
`celebration-line`, `swap-target`, `later-options`, `scores` (each `utils/loop/*.check.mjs`);
`components/today/today-screen.check.mjs`, `beat.check.mjs`, `burst-pose.check.mjs`,
`flip-turn.check.mjs`, `custom-time.check.mjs`, `score-step.check.mjs`, `source-forms.check.mjs`; and
`check:db` cases 2 to 17 (order, repeats, two a day, the events and the run's completion, swaps, the
freeze triggers, RLS). The beat, the deal, the haptics and the day rolling over are manual (§4).

**5. The program screen.** The `board` region. The live form lists the four stages
(`StageList`), opens a done action's sheet (the Feedback read only, a note to add or edit), and pins
"Continue my program" whenever a stage ahead is locked. For a free user that button opens the gate
paywall from action 1 (ledger ruling 15: `planPaywall('gate')` falls back to the first locked stage
opening). The locked form (onboarding's program step) shows the reason, the free block, Start and
the other programs.
*Guarded by:* `components/program/program-rows.check.mjs`, `row-tone.check.mjs`,
`done-action.check.mjs`, `nav-rules.check.mjs` (the gate rule), `ui/stage-tile-look.check.mjs` (each
tile state's look). The sheet with the keyboard and the spoken tile labels are manual (§5).

**6. Me.** Identity, the stat tiles, the spider with the gains since the quiz, the blind spot, the
settings (morning and evening times in a clock sheet, notifications, offers), the sealed letter
once opened, Manage subscription (the RevenueCat Customer Center, else the store's management URL),
the confirm row for an unconfirmed address (Enter the code, Use a different address), sign out, sign
out other devices (a confirmed account), and delete account. Scores missing a config dimension are an error state with Sign out
reachable, never a crash and never "no scores".
*Guarded by:* `components/me/me-model.check.mjs` (the #42 and #51 cases, "120 years", the error and
empty states), `clock-sheet.check.mjs`, `utils/loop/me-facts.check.mjs`, `clock.check.mjs`,
`ui/stat-tiles-layout.check.mjs`. The system prompt, Settings and back, and the Customer Center are
manual (§6).

**7. Notifications.** Local only, rebuilt by a diff each time the app runs
(`utils/loop/notification-plan.ts`, `utils/notifications/`). While a card will be open: a morning
line on days 1 to 5, 7, 9, 11 and 13 after the last use, "still here" on day 15, then nothing; a
reminder at the time set with I'm on it; the evening check (with Did it and Not today as actions)
unless a reminder is set or I'm on it was said within the hour (no more than two a day of these
two, counting what was already delivered). Locked out at
action 6 with nothing ever bought: the purchase sequence instead (days 1, 3, 7 and 30 after action
5 at the morning time, and a launch-ending notice for someone who ticked offers). Every
notification carries the user's id and a tap for anyone else is ignored. The ask sheet comes at the
first I'm on it, and once more after a Not now.
*Guarded by:* `utils/loop/notification-plan.check.mjs`, `utils/notifications/diff-plan.check.mjs`,
`device-list.check.mjs`, `plan-device.check.mjs`, `tap-rules.check.mjs`, `privacy.check.mjs` (no action
title, program name or stage theme in a notification's text), `ask-rules.check.mjs`. Delivery, the
evening actions from a killed app and the system prompt are manual (§7).

**8. The paywall.** Stage 1 (actions 1 to 5) is open to everyone; from action 6 a slot needs
`premium` or that program's own `program_N` entitlement, and while entitlements load it is pending,
never open (`resolveAccess`). With no RevenueCat key, or the store unreachable with nothing cached,
access is open (`hooks/use-entitlements.ts`). Five variants (`paywallVariant`): soft (once, over
action 1's Done after `paywallPage.variants.soft.waitSeconds` of stillness, 4 in the CMS), launch
or standard (the gate), return (the gate on a later day, or a day 3, 7 or 30 reminder) and upgrade
(a finished program with nothing to start). A buy control exists only when its price and its label
are on screen; a form that cannot be drawn whole sells nothing and shows a way through (ledger
ruling 19). After a purchase the sealed letter is asked once ever. The profile's
`subscription_status` mirrors the store's answer (`free` or `paid`).
*Guarded by:* `utils/loop/access.check.mjs`, `paywall.check.mjs`, `nav-rules.check.mjs`,
`hooks/store-rules.check.mjs`, `utils/paywall/model.check.mjs`, `offer.check.mjs`,
`outcome.check.mjs`, `prices.check.mjs` (no written price in code), `soft-offer.check.mjs`, and
`check:content` rule B6 (no written price in `paywallPage` copy). Purchases, restore and Ask to Buy
are manual and need the RevenueCat objects (§8).

**9. The sealed letter and the end of a run.** After a purchase the user may seal a letter to
themselves (160 characters at most) or skip it. Action 20's Feedback closes into the end steps
(`programEndStep`): the program moment, then the letter's return if one was sealed before this run
ended (a letter sealed at a run's end waits for the next action 20), then by entitlement: a
subscriber chooses the next program, a holder of an unstarted one-shot starts it, anyone else meets
the upgrade paywall.
*Guarded by:* `utils/loop/program-end.check.mjs`, `paywall.check.mjs` (`letterOk`, `letterLimit`),
`components/ending/rules.check.mjs` (the moment's states, the letter's length), `table/note-pose`,
`seal-view` and `program-pose` checks (the seal, the opening and the moment's poses). The weight of
the moment and the seal, and the keyboard over the note, are manual (§9).

**10. The next program.** The `next` region: a relationship-state control (from the profile) over
the offer re-ranked for that state, the finished program's recommended next programs first, locked
programs shown with what unlocks them. Starting writes the state and enrols (`useEnrol`); a later
run needs the subscription or that program's entitlement (`canStart`). A start that stalls holds
back for at most 10 s; its outcome is kept in a small store, so a screen that comes back shows a
late failure and a late success pans to Today only while the new run is the active one. A user with
nothing left that fits sees an empty state.
*Guarded by:* `utils/loop/rank-programs.check.mjs`, `access.check.mjs`, `hooks/next-offer-of.check.mjs`,
`components/ending/rules.check.mjs` (`startStep`, `startReaction`, `startHoldLeft`), and `check:db`
case 11 (`user_programs_once`: no second run of a completed program). The entry, the re-deal and a
start landing are manual (§10).

---
