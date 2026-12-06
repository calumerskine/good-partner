---
name: v1-app-build-code-review-19-phase-b
description: Code and security review of phase B on feat/v1-app (9df4aaf..1281f19, 16 commits, 59 files: the claim arm and the live-session RLS migrations, review 18's fixes, and the walk's defects D2 to D9 and S1). Both rulings hold on the server and the checks can fail. No critical. One important (the shell can sign out and wipe a live device in the instant its own claim is confirmed), nine minor. Review 18's C1, I1 and M1, M2, M4, M5, M7, M9, M10 are fixed; M3 and M6 are partly fixed; M8 is fixed in the app only. Read before a fix round on auth.ts, app-shell's dead-session effect, use-auth-link.ts or the paid mark, and before the hosted push of migrations 20261206000002 and 3.
---

# Code review 19: phase B (the claim arm, live-session RLS and the walk's fixes)

Package: `git diff 9df4aaf..HEAD` (HEAD `1281f19`; 16 commits, 59 files, about 1,570 lines added). Read: the whole diff;
review 18 (its findings and its format); the ledger's rulings 17, 21, 22, 25, 30, 31, 34 and 35; spec 10's "The claim by
code"; the builder's phase B report as claims; and in the tree `auth-js`'s `handleError`, the live local database (every
policy, grant, trigger and function in `public` and `private`), `supabase/functions/results-analysis`, `app-shell.tsx`
in full, `use-auth-link.ts`, `revenuecat.ts`, `store-rules.ts`, and every new `*.check.mjs`.

Run here, from `good-partner/`, at HEAD: `npm run typecheck` 0 errors, `npm run lint` 0 problems, `npm run check` 902 pass
0 fail, `npm run check:db` 24 cases pass, `npm run check:auth` 5 pass 0 fail. No migration was run, and no code was
changed. I did not remove a fix to watch its check fail (that needs dropping a trigger or policy on the running local
stack); "would it fail" below is read from what each case asserts.

## Verdicts

**Spec compliance: yes, with two findings partly open.** Ruling 34 holds on the server: no confirmation of an email
change goes through without the claimer's own live arm, and a refused one changes nothing. Ruling 35 holds: an ended
session, and a token naming no session, reads and writes nothing in all six tables and in the two functions that
touch user data. Review 18's C1, I1, M1, M2, M4, M5, M7, M9 and M10 are fixed. M3 and M6 are partly fixed (below).
Rulings 17, 21, 22 and 31 are kept, with the two gaps in 19-I1 and 19-M1.

**Quality: changes needed (small).** The migrations are tight and the new HTTP checks are the right kind. One important
fix is wanted in the shell's dead-session path, and a handful of minors.

Counts: **Critical 0, Important 1, Minor 9.** Could not check: **8** (end of file).

## Review 18's findings

| Finding | Status | Evidence |
| --- | --- | --- |
| C1 (another guest's code confirms a guest's claim) | **Fixed** | `claim_needs_arm` refuses the confirming update (`20261206000002:56-85`); `auth.ts:243` arms first; `check:auth` case 3 sends A's code with no arm and with B's arm and gets 500 both times with both guests' rows unchanged. |
| I1 (ended session reads for an hour) | **Fixed** | one restrictive `for all to authenticated` policy on each of the six tables, and the check in `arm_claim` and `delete_account` (`20261206000003`); `check:auth` case 5 reads `[]` with an unexpired token. See 19-I1 for the shell side. |
| M1 (a 500 reads as no connection) | **Fixed** | `isNetwork` now takes only status 0, 502 to 504, an abort, or a fetch-failed message (`auth-rules.ts:48-60`); the case asserts a 500 is `unknown`. |
| M2 (resend skips the pins, keeps a `signup` branch) | **Fixed** | `resendConfirmation` goes through `claimOn`; the `signup` branch is gone (`auth.ts:316-329`). |
| M3 (a confirm whose answer is lost) | **Partly** | `setSession` failing on the network now keeps the tokens and retries (`auth.ts:266-291`); `claimDifferentAddress` records the address. The other half is not handled: see 19-M2. |
| M4 (log-in before buy counts any key) | **Fixed** | `gainedTarget` needs the pressed target's key (`outcome.ts`); the case asserts program 3 does not cover program 4. |
| M5 (cached flag per device, any read) | **Fixed** | per user, set only from a customer with a purchase and only after that user's log-in went through (`revenuecat.ts:35-42`). A side effect is 19-M5. |
| M6 (release build with no key is silent) | **Partly** | an error-level log and a checklist line; the build still passes with no key. 18's fix was to fail the build. |
| M7 (store-trouble paywall stamps first-seen) | **Fixed** | `planPaywall` stamps nothing when `storeUnread`; the case covers gate and reminder. |
| M8 (account step promises a link) | **Fixed in the app** | `generated.ts` and the studio default say "6-digit code". The dataset's own document is not part of this range; see "Could not check". |
| M9 (confirm row links share touch area) | **Fixed** | `gap-y-[20px]` beside a 10 pt slop on each link. |
| M10 (case 22 is a simulation) | **Fixed** | `scripts/auth-http.check.mjs`, in `check:all`; the first case is the spike's rows as real requests. |

## Critical

None.

## Important

### 19-I1. The shell can sign a live user out and wipe the device in the instant its own claim is confirmed

`good-partner/src/components/shell/app-shell.tsx:191-206` (the dead-session effect), with
`good-partner/src/utils/supabase/api/auth.ts:243-255` (`confirmClaim`, where `unadopted` is set).

**What is wrong.** When the server commits a claim, the trigger deletes the guest's old session at once (migration 1), and
from that moment the old access token reads no rows (ruling 35). The device's own new session is only in `confirmClaim`'s
hands until `verifyOtp` returns, and `unadopted` is set only after that (line 254). The shell's guard
(`adoptConfirmedClaim()`, then a second profile read) covers the time after `unadopted` is set, not the round trip before
it, and it signs out whatever session is current at the end of the check, not the one it read with.

**Failing scenario.** A guest types the right code in Me. The server commits; the verify answer is still on the wire. In
that gap a profile read goes out with the old token (the app coming to the foreground, a refused mutation's invalidation,
a focus refetch) and returns no row. The effect runs: `adoptConfirmedClaim()` finds nothing, the second `fetchProfile`
also uses the old token and also reads null, and the effect calls `supabase.auth.signOut({scope:"local"})`, then
`localTeardown` and `nukeLocalDatabase`. `confirmClaim` then calls `setSession` and succeeds, so the user is signed in to
the confirmed account but their on-device onboarding answers, run state and reminders are gone, and the screens flicker
through the signed-out state. The window is one network round trip, so it is rare, but the cost is a wipe.

**Fix.** Two small guards. Set a module flag `claimInFlight` in `confirmClaim` (true from before `arm_claim` until its
`finally`) and have the effect return while it is set (re-run it once at the end, as `invalidateQueries(["db"])` does). And
in the effect, read `supabase.auth.getSession()` before the second `fetchProfile` and sign out only if the session's access
token is still the one the null read was made with.

## Minor

- **19-M1. The kept claim session (`unadopted`) outlives sign-out and a change of user, and is adopted on the next foreground**
  (`auth.ts:266-291`, `app-shell.tsx:167`). After a confirmed claim whose `setSession` failed on the network, the verified
  tokens stay in memory. The user can sign out (works offline) or sign in as someone else; the next foreground or sheet open
  calls `setSession` with those tokens, and `claimConfirmedFits(held.heldId, user)` compares against the guest the tokens
  belong to, not against the user now held, so it passes. The device is signed back in to the claimed account without a
  tap, over whoever is now signed in. Rulings 21 and 25 say a session is adopted only for the held guest. Fix: `signOut()`
  and `signOutOthers`-free paths clear `unadopted`, and `adoptUnadopted` refuses unless `getSession()` is still the
  `heldId` user or there is no session and the sheet is open.
- **19-M2. A lost verify answer is still unhandled** (`auth.ts:247-256`). If `verifyOtp` succeeds on the server and its
  response is lost, no tokens reach the app, so `unadopted` is never set; the guest's session is already ended. The user
  sees no connection, retries, and `getUser` fails with a missing session; within moments the shell's dead-session path
  signs out and wipes the device (their answers go), and the address now signs in by code. M3's fix text asked for this case
  (`getUser` after a network failure, then route to sign-in with the claimed address). The pending-auth record is already
  set, so the sign-in offers the right address; what is missing is a line saying so. Fix: on a network failure from
  `verifyOtp`, read `getUser`; on `session_not_found` raise one distinct failure the sheet renders as "That address is
  confirmed. Sign in with a code."
- **19-M3. The arm survives a wrong code for two minutes** (`20261206000002:64`, the trigger deletes the arm only on a
  match). A guest who types a wrong code leaves the arm live; for two minutes anyone holding the right code (the mailbox
  owner on another device, the ruling-30 partner) can confirm that claim without the claimer's phone. The window is
  narrow and needs the code, so the server's rule is much stronger than before, but ruling 30's "on the device that
  claimed" is not exact. Fix: arm for 30 seconds instead of 120 (the app arms immediately before it verifies, so a normal
  attempt needs a few seconds), and say in the migration's header that a failed attempt leaves the arm.
- **19-M4. Any 500 "Error confirm email" reads as a wrong code** (`auth-rules.ts:79-82`). The auth server uses that bare
  message for every failure inside the confirmation, not only the trigger's refusal. A real server fault during a correct
  code shows "that code is wrong", and the user retypes a good code. The two causes cannot be told apart from the answer, so
  this is the price of not revealing whose code it is; it is worth a line in the spec's "As built" and a log event
  (`claim_confirm_refused`) so a hosted spike of 500s is visible.
- **19-M5. A paid mark is not carried over from the old device-wide flag** (`revenuecat.ts:35-42`). The earlier build set
  `gp:device:customer-cached` for any read; the new key is per user and set only by a customer with a purchase after a
  successful log-in. A payer who updates the app and opens it first while the store is unreachable has no mark and sees
  every stage locked, which is the trap ruling 31 exists to avoid. Whether this can happen depends on whether
  `getCustomerInfo` serves its cache offline (not checkable here). Fix: when the old flag is set and no per-user mark
  exists, set the mark for the user held at the first successful read that has a purchase (do not infer from the old flag
  alone). Also true by design: a payer whose subscription lapsed gets every stage while the store is unreadable.
- **19-M6. A persisted handled-links list silences a repeated spent-link error** (`use-auth-link.ts:22-30`). The error
  redirect (`goodpartner://#error=access_denied&error_code=otp_expired&...`) carries no token, so every expired link
  produces the same URL. The first one is handled and remembered across launches (20 newest); the second, a week later,
  is "not fresh" and shows nothing. D2's point was that a spent link says so. Fix: remember only URLs that carry a
  credential (`access_token`, `refresh_token`, `code`), and let error URLs through (the effect's in-run `handled` set
  already stops a loop).
- **19-M7. The handled-links list stores whole URLs, tokens included, and keeps them after sign-out**
  (`use-auth-link.ts:28`, plain AsyncStorage). A session link's URL holds an access and a refresh token. The refresh token
  dies with its session at sign-out, so this is not a live secret, but it is a second copy of auth material outside the
  Supabase key, kept on purpose across sign-out. Fix: store a short hash (a SHA-256 of the URL, first 16 hex characters).
- **19-M8. Four checks pass without proving their wiring.** `incomingRoute` always returns "/", so its case cannot fail;
  nothing checks that `+native-intent.tsx` exports `redirectSystemPath` or calls it. `roomLift`'s case proves the formula,
  not that `KeyboardRoom` calls it with an unlifted measure. `firstTime`, `adoptConfirmedClaim` and the dead-session effect
  have no case at all (their ordering is the whole risk in 19-I1 and 19-M1). Fix: a source-text case like the existing
  `TextInput` scan for the first two; extract the dead-session decision (`readAgain`, `signOutNow`) into a pure planner in
  `nav-rules.ts` style and cover it.
- **19-M9. The hosted push is the unknown that the fail-open trigger depends on.** `claim_needs_arm` matches one update
  shape (email taken from `email_change`, `email_change` cleared, in one `UPDATE`) as `auth` v2.198.0 writes it. If a later
  hosted server splits that into two updates, the trigger stops matching and a confirmation is no longer refused; nothing
  in the migration would say so. `check:auth` would catch it locally after an upgrade, but the hosted server is upgraded by
  Supabase. Fix: run `check:auth`'s two-guest case (with `API_URL` pointed at a hosted scratch project, which the script now
  refuses on purpose) once after the push and after every Supabase auth upgrade, and add that line to the release checklist.

## Sound, looked at hard

- **The arm migration.** The trigger is `before update of email, email_change`, row level, with a `when` that needs all of:
  an old pending address, a cleared new one, `email` set equal to the old pending address, and `email` changed. That is the
  code confirmation and nothing else. The Apple or Google link (email set alone, then tokens cleared with `email` unchanged)
  does not match either update; sign-in by code, refresh, metadata, a new claim, an admin update and a delete change no
  email from a pending one. A refused update raises inside the auth server's transaction, so the `is_anonymous` update and
  the session deletion before it roll back with it (case 23 and `check:auth` case 3 compare the guest before and after).
  `arm_claim` and `claim_needs_arm` are `security definer`, `search_path ''`, every name qualified; `arm_claim` is executable
  by `authenticated` and `service_role` only (the service role has no `auth.uid()`, so it raises); the trigger function has
  no client grant. `claim_arms` has no grant to any API role. The arm is keyed by user, spent by the confirmation that uses
  it (and restored if the transaction rolls back), upserted so it is not reused, and swept on the next arm. Another guest's
  arm lets only that guest's own claim through. An arm older than 120 s is refused (case 4).
- **The live-session policies.** One restrictive `all` policy per table on the six tables with RLS (`profiles`,
  `user_programs`, `user_action_completions`, `user_days`, `user_swaps`, `user_event_queue`); no other table in `public` or
  `private` has a grant to an API role. `session_alive` is stable, definer, `search_path ''`, requires the session row and
  its `user_id` to be the token's `sub`, and returns false for a token with no `session_id` (the anon key and a hand-made
  token read nothing). Evaluated as `(select ...)`, it is one primary-key lookup per statement (case 24 asserts the index
  scan). The service role bypasses RLS; the edge function asks the auth server who the caller is and then calls
  `take_analysis_call` as the service role, so it is untouched. Definer triggers (`complete_events`, `apply_swap`, ...) run as
  the owner and are not subject to the policy. The loop revoking `execute` on every `private` function, and granting back
  the two validators the table checks call, leaves nothing the app needs unexecutable (the whole of `check:db` passes). Only
  new `private` functions created later default to public execute: a future migration should revoke them.
- **auth.ts's order.** Held user read, then `arm_claim`, then verify on the side client, then user checks, then adopt. An
  arm failure throws before anything is confirmed. A refusal (500 "Error confirm email") is `badCode`, not network, and not
  retried. A taken address (500 with `users_email_partial_key`) is checked first. Nothing is stored on a failed step:
  `setPendingAuth` is written only after a successful re-claim, and `clearPendingAuth` only after the adoption fits.
- **The dead-session path otherwise.** A failed or offline read rejects, `again` is `undefined`, and nothing is signed
  out. A read made with a session just replaced is repeated with the current one. A write refused by an ended session
  invalidates the profile through the mutation cache, so the device lands signed out at once rather than at the next
  foreground. Token refresh keeps the session id, so a refresh does not read as ended. Only 19-I1's gap is open.
- **Links.** `redirectSystemPath` returns "/" for every URL, and `+not-found` redirects to "/": no crafted URL can reach a
  route but the shell. `useAuthLink` still reads the raw URL and passes it through `mayAdopt` and `adoptedFits` unchanged;
  the new `%23` reading hands the same tokens to the same checks. `token_hash` links stay refused. A repeated link is
  dropped, never honoured twice.
- **The store rules.** A payer cannot be locked out by another user's mark, and a user who never paid gets no mark, so
  an unreadable store locks them (`unread`) as ruling 31 wants. `held` now needs the pressed key, so "bought without
  buying" cannot end a press on the wrong program. The restore path (no target) keeps `gainedAccess`.
- **The smaller UI fixes.** `LetterField` calls `useColorScheme` before any return (it has none); `PaywallScreen`'s
  `noOfferingFoot` is a plain function, not a hook; the claim sheet's effect sits among the other hooks. No component is
  resolved into a render-scoped variable. `clockOf` now goes through `clock`, one display form. `spokenJoin` drops empty
  parts and double full stops. `letterSpacingOf` is on every `TextInput` (the scan walks `src/` and fails on a missing
  one); the code field's tracking moved from a class to the style, which is the point of S1. Lint and typecheck are clean.

## Would each new check fail without its fix?

- `loop_smoke_test.sql` case 23 and `check:auth` cases 3 and 4: yes. Without the trigger the unarmed confirmation returns
  200 and the guard `assert false` or `status 500` fails; the stale-arm case fails the same way.
- Case 24 and `check:auth` case 5 (and case 1's `profiles(g.at) == []`): yes. Without the policies a deleted session still
  reads rows; the "no `session_id`" read fails the same way. Cases 1 to 22 now carry a `session_id` in their claims, so they
  would not fail on their own without the policies; case 24 is the guard.
- `store-rules`, `outcome`, `model`, `nav-rules`, `time`, `spoken` and `caret` cases: yes, each asserts the new behaviour
  and the old one gives a different value. `input-letters` and `caret` also scan the source, so a new `TextInput` that
  omits them fails.
- `incomingRoute`, `roomLift` (as wired), `firstTime`, `adoptConfirmedClaim`, the dead-session effect: see 19-M8.

## Cannot verify from the diff

1. **The hosted project's behaviour for both migrations:** that `postgres` may create a trigger on `auth.users` and read and
   delete `auth.sessions` under `db push`, and that hosted auth writes the confirmation as one update (19-M9).
2. **A real Apple or Google link onto a guest on a device:** the spike shows neither update matches; a real id token is
   not available here.
3. **D3 on a device:** the lift formula is checked against the builder's measured frames only.
4. **Whether the RevenueCat SDK serves its cache offline for the same user** (19-M5).
5. **The Sanity dataset's `onboardingFlow.account.body`:** the schema default and the generated copy changed; whether the
   published document still reads "sign-in link" is not in this range (no write was made).
6. **The hosted mail template and rate limits** on `/verify` and sends (review 18's release item).
7. **The effect of `session_alive` under load on the hosted instance:** one primary-key lookup per statement, measured only
   on the local stack.
8. **Screen readers and the AX layout** for the spoken labels, the confirm row's gap and the no-offering card.

## Re-review of the fix round (`eea2565..a2f8f93`)

Package: `git diff eea2565..a2f8f93` (nine commits, 22 files). Read: every changed source file, the new migration, the
live database's function definitions after it, auth-js 2.116.0's `handleError`, `_getUser` and `AuthSessionMissingError`,
and the new cases. Run here against the local stack: a script that calls the real `supabase-js` `getUser()` on a session
whose row was deleted (throwaway guest, deleted after), and a comparison of `linkMark` with Node's SHA-256 over 14 inputs.
I did not re-run the suites; the coordinator's counts stand.

**Spec compliance: not yet.** Two of the fixes do not do what they say: the lost-answer path (19-M2) can never fire against
the real auth client, and migration 4 silently removed ruling 35's check from `arm_claim`.
**Quality: changes needed.** Both are small, one-line fixes. The rest of the round is sound.

Counts of new findings: **Critical 0, Important 2, Minor 3.**

### Status of review 19's findings

| Finding | Status | Evidence |
| --- | --- | --- |
| 19-I1 (dead-session wipe in the claim gap) | **Fixed** | `confirmClaim` counts itself in `claimsInFlight` from before the arm to a `.finally` (`auth.ts:236-277`), so a throw cannot leave it set; the effect stands down while it is set and is re-run by `onClaimSettled` (an `invalidateQueries(["db"])`, which bumps `dataUpdatedAt` even on a repeated null); `planDeadSession` signs out only when the empty read and the session are the same token (`nav-rules.ts`). A genuinely ended session still lands on Welcome. Only a verify that never settles holds the flag (19-N3). |
| 19-M1 (kept tokens outlive sign-out) | **Fixed** | `signOut()` clears `unadopted`; `keptClaimStep` adopts for the same user, drops for another, and adopts for no session only from the claim's own screens. A bare foreground with no session waits and does not strand anyone: the user is on Welcome and signs in by code. |
| 19-M2 (lost verify answer) | **Not fixed** | `isSessionGone` reads `code === "session_not_found"`, but auth-js 2.116.0 turns that answer into `AuthSessionMissingError`, whose `code` is `undefined` (checked live: `{name:"AuthSessionMissingError", status:400, code: undefined}`). It is never true for a real error. See 19-N1. |
| 19-M3 (arm lasts two minutes) | **Fixed, with a regression** | both functions use 30 seconds (live definitions checked); the docs and cases say 30 and 31. The migration also dropped a check (19-N2). |
| 19-M4 (500 reads as wrong code) | **Fixed as asked** | `track("claim_confirm_refused")` on that answer, and a line in spec 10. |
| 19-M5 (paid mark lost on update) | **Fixed, one narrow hole** | the carry marks the held user only with the old flag set, a purchase in the read, and no store user; see 19-N4. |
| 19-M6 (repeated error link silent) | **Fixed** | `firstTime` returns true at once for any `error` link. |
| 19-M7 (tokens in the handled list) | **Fixed** | the list holds 16 hex characters of the URL's SHA-256. The hand-written hash equals Node's for empty, one and multi-byte characters, surrogate pairs, 55, 56, 63, 64, 119, 120 and 5,000 bytes, and a 900-character multi-byte URL (0 mismatches). An old stored whole URL, a number or an upper-case string fails the `^[0-9a-f]{16}$` filter, so it is dropped on first read; the next write replaces the list. |
| 19-M8 (checks without wiring) | **Fixed** | source-text cases for `+native-intent` and `KeyboardRoom`; `planDeadSession` and `keptClaimStep` are pure and covered. The wiring of the planner in `app-shell.tsx` is not text-checked (minor, not raised). |
| 19-M9 (hosted two-guest run) | **Fixed (process)** | release checklist lines added. Nothing to run here. |

### Important

#### 19-N1. The lost-answer detection never matches, so M2 is unchanged, and its check asserts a shape the real client does not produce

`good-partner/src/utils/supabase/api/auth-rules.ts` (`isSessionGone`), used at `auth.ts` (`sessionGone`, in `confirmClaim`),
with `auth-rules.check.mjs` ("isSessionGone ...").

**What is wrong.** In auth-js 2.116.0 `handleError` throws `new AuthSessionMissingError()` when the server's `error_code` is
`session_not_found` (`lib/fetch.ts:127-132`), and that class passes `undefined` as its code (`lib/errors.ts:134-138`). I
ran the real client against the local stack with a deleted session: the error is `AuthSessionMissingError`, status 400,
`code` undefined, message "Auth session missing!". `isSessionGone` tests `codeOf(e) === "session_not_found"` and so is
false. The unit case passes only because it feeds a hand-made `{ code: "session_not_found" }`.

**Failing scenario.** A guest types the right code and the verify answer is lost. The server has confirmed and ended the
guest's session. `confirmClaim` reads `getUser`, gets `AuthSessionMissingError`, `sessionGone()` is false, and the original
network failure is thrown: the sheet says no connection. The user retries; `getUser` fails the same way; within moments the
dead-session path signs out and wipes the device. They never see the "sign in with a code" line.

**Fix.** `isSessionGone(e)` is `isAuthError(e) && e.name === "AuthSessionMissingError"` (or `e?.name === ...` to stay pure),
and the case feeds the real shape `{ name: "AuthSessionMissingError", status: 400 }`. A plain offline state is
`AuthRetryableFetchError` (status 0) and stays false; but note `getUser` with no stored session also gives this name
without a request, which cannot happen here because the held user was read just before. Note too that auth-js removes the
stored session when it returns this error (`GoTrueClient.ts:3274-3278`): the device is then signed out without the shell's
SQLite wipe (19-N5).

#### 19-N2. Migration 4 replaced `arm_claim` with migration 2's body, so an ended session can arm again (ruling 35, a regression)

`supabase/migrations/20261206000004_claim_arm_thirty_seconds.sql:19-35`, against `20261206000003:62-80`.

**What is wrong.** Migration 3 redefined `arm_claim` to refuse a token whose session has ended
(`if me is null or not private.session_alive()`). Migration 4 re-creates it from migration 2's text, with
`if me is null` only, and its header says "both functions are otherwise as they were". The live definition confirms it has
no `session_alive` call. Grants, `security definer` and `search_path ''` are kept (checked: `authenticated` and
`service_role` execute, `anon` does not; `claim_needs_arm` has no client grant). `delete_account` still has its check.
Neither `check:db` case 24 nor `check:auth` exercises an ended session calling `arm_claim`, so nothing failed.

**Failing scenario.** A device whose session was ended ("Sign out of other devices", or a claim confirmed elsewhere) still
holds an unexpired token. Ruling 35 says it does nothing. It can call `arm_claim` and arm the claim of the user it belonged
to, so for 30 seconds a confirmation of that user's pending address goes through without the live device arming it. It
needs the right code as well, so the reach is small, but it is exactly the case ruling 35 closes.

**Fix.** A migration 5 (or an edit before the push) restores `if me is null or not private.session_alive()` in
`arm_claim` with the 30-second sweep. Add to `check:db` case 24: delete the session, then `perform public.arm_claim()` must
raise 42501.

### Minor

- **19-N3. A verify that never settles holds the claim flag** (`auth.ts:236`, `app-shell.tsx:203`). The flag clears in
  `.finally`, so a throw cannot stick it; a request that hangs (no timeout on the side client's fetch) keeps the shell's
  dead-session effect standing down, and a genuinely ended session would not land on Welcome until it settles. React
  Native's own request timeout bounds it, so this is a wait, not a trap. Fix: give the side client's fetch an
  `AbortSignal.timeout(20_000)`.
- **19-N4. The carry-over can mark a non-payer from another user's purchases** (`revenuecat.ts:39-44`,
  `store-rules.ts`). With the old flag set and no store user (log-in not done), a customer read that has a purchase marks the
  user held. If the SDK is still logged in as a previous payer (an account switch with no sign-out between) and the new
  user's log-in failed, that read is the payer's, and the new user is marked. Narrow. Fix: carry only when
  `await Purchases.isAnonymous()` is true at that read.
- **19-N5. An empty read with no session left keeps without wiping** (`nav-rules.ts`, `planDeadSession`, `current === null`
  gives "keep"). If auth-js has already removed the session (its failed refresh, or the `getUser` of 19-N1), the shell lands
  on Welcome but `localTeardown` and `nukeLocalDatabase` never run, so the ended account's on-device answers can carry into
  the next onboarding, which the effect exists to prevent. Fix: for a null current session after a dead read, run the
  teardown (not `signOut`).

### Would the new checks fail without their fixes?

- `planDeadSession`, `keptClaimStep`, `linkMark` (against Node's SHA-256, including multi-byte), `linkCarriesCredential`,
  the old-URL drop, `paidMarkOf` carry, the two source-text wiring cases: yes.
- The 30-second cases (`check:db` 23 and `check:auth` case 4 with a 31-second arm): yes; a 31-second arm passed under the old
  120-second rule, so they fail on the old migration. They do not check `arm_claim`'s own sweep interval.
- `isSessionGone`: **no**. It passes, and would pass if the function were never wired, because it feeds a shape the real
  client never produces (19-N1).
- Nothing covers `arm_claim` on an ended session (19-N2).

### Could not check

The planner's wiring in `app-shell.tsx` (no text case), a hung verify on a device, and the hosted run of migration 4.
