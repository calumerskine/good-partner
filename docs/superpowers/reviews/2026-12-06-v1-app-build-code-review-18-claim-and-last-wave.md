---
name: v1-app-build-code-review-18-claim-and-last-wave
description: Code and security review of the last fix wave on feat/v1-app (6437b48..9df4aaf: the claim by code, the migration that ends other sessions, sign out of other devices, the offline sign-out, ruling 31's entitlement narrowing, the day key at noon UTC, the RevenueCat log-in before buy, review 17's and the final review's minors). One critical (a claim code typed on another guest's device still confirms that guest's claim on the server; the app refuses only afterwards), one important (ended sessions keep reading and writing for up to an hour, so "Sign out other devices" is not yet true), ten minor. Read before closing C1, before any outside tester gets the email claim, or before a fix round on auth.ts, the claim migration, use-store.ts or the cached-customer flag.
---

# Code review 18: the claim by code and the last fix wave

Package: `scratchpad/final/last-wave.diff` (`6437b48..9df4aaf`, 22 commits, 69 files). Read: the whole diff; the
final review (C1, I1, I2, M1 to M6); review 17 (I1, I2, M1 to M7); rulings 17, 21, 22, 25, 30 and 31; review 10;
both builders' reports, with the claim report's spike taken as the ground truth for the auth server; spec 10's
"The claim by code"; and, in the tree, `auth-js` 2.116.0's `_signOut` and `handleError`, `supabase-js` 2.116.0's
default storage key, `config.toml`'s auth settings, the other three local sign-outs, `accountOf`, `kv.ts`,
`clear.ts`, `nukeLocalDatabase`, and every reader of the entitlement source and of `keyOfStamp`.

Run here, from `good-partner/`: `npm run check` 889 pass, 0 fail (on the tree as it stands; it includes phase B's
checks). Nothing else was run.

**The tree already differs from the package** in five later commits, not reviewed here: `985145d` (case 22 also
asserts the trigger's shape and the function's privileges; its message says phase B applied the migration and proved
by HTTP that the confirming session works, the claiming one is refused, `scope=others` keeps the caller's session,
and a second guest's code is 500 `users_email_partial_key`), `c624e0b` (incoming URLs and spent auth links),
`98673ec` (the account step's body line, which this review's M8 names), `e14363a` (spoken labels).

## The final review's findings

- **C1: closed for both of its scenarios, not closed against ruling 30.** No link confirms a claim (the template
  has none; the confirming GET needs a hash only the code yields), and the trigger ends the claimer's sessions when
  the owner confirms, so the partner and the link-scanner scenarios both fail now. But the server confirms a claim
  with the address and the code from anywhere, and two guests can hold one address: a code typed in Me on a device
  that did not make that claim confirms the other guest's account before the app refuses it (18-C1).
- **I1: closed.** Me offers "Enter the code", "Send a new code" (which re-claims and voids the earlier code) and
  "Use a different address" for a guest whose only address is unconfirmed. Ruling 30 puts the code in Me only, so
  the account step has no code field; that matches the ruling.
- **I2: closed.** `signOut` reads the stored key afterwards and removes what auth-js left. The explicit
  `AUTH_STORAGE_KEY` equals supabase-js 2.116.0's own default (`sb-<first host label>-auth-token`,
  `SupabaseClient.ts:333`), so no install loses its session on update. The key can hold only this client's session.

## Verdicts

**Spec compliance: not yet.** Rulings 31, 17, 21, 22 and 25 hold; review 17's I1, I2 and M1 to M7 and the final
review's M1 to M6 are done as briefed (M3's time-zone half was not briefed). Ruling 30's first sentence ("confirmed
only by its code, typed in the app on the device that claimed") is enforced by the app alone, and the server acts
before the app judges (18-C1).

**Quality: good, with fixes.** The claim code is careful (side client, two user checks, review 10's pins kept), the
migration is narrow and correct in shape, and the non-claim work is sound with cases that can fail. The gaps are
what the server does before the app looks, and a few error mappings.

Counts: **Critical 1, Important 1, Minor 10.** Cannot verify from the diff: **10.**

## Critical

### 18-C1. A claim code typed on another guest's device still confirms that guest's claim; the app refuses only after the server has acted

`good-partner/src/utils/supabase/api/auth.ts:227-247` (`confirmClaim`), with the server's verify as the spike found
it (claim report rows 2, 3, 4v: `POST /verify {email, token}` needs no session; two guests may hold one pending
address, each with its own code; a code finds the user it was issued to).

**What is wrong.** `confirmClaim` sends the typed code to the server on a side client, and only then checks that the
user it confirmed is the guest held. By then the server has confirmed that user, the trigger has deleted that user's
sessions, and the session issued for it is signed out by the app. So "on the device that claimed" holds for the
session the app adopts, not for the confirmation. The code sheet opens only for the held guest's own pending address,
but the code typed in it can belong to another guest pending on the same address, and both mails look the same.

**Failing scenario.** A couple share one address, or one partner types the other's. A and B each run onboarding on
their own phone and each claims `x@…`; two mails arrive, the same subject and body, different codes. B opens Me and
types the code from the newest mail, which is A's. The server confirms A's guest as `x@…`; the trigger deletes A's
sessions; B's side client signs the new session out; B's sheet says the generic failure line. B tries the other code:
500, "That email already has an account". B's own guest can now never confirm that address. A's phone keeps working
until its access token expires (up to an hour), then is signed out, with A's run, notes and sealed letter in an
account only the mailbox opens. When B signs in with `x@…` (after signing out of the guest, which loses B's own
progress), B lands in A's account (ruling 22) and reads A's notes and letter. A user loses access, and the ruling's
property is not held. A partner who wants this outcome can also time a claim just after the other's so that theirs is
the newest mail.

**Fix.** Make the server refuse a confirmation that the claiming guest's own session did not ask for:

1. A migration adds `private.claim_arms(user_id uuid primary key, at timestamptz)` and a `security definer`,
   `search_path ''` RPC `arm_claim()` that upserts `(auth.uid(), now())` only for an anonymous caller with a
   pending `email_change` (granted to `authenticated` only; the `Database` type gains it by hand).
2. A `BEFORE UPDATE` row trigger on `auth.users`, for the email-change confirmation of an anonymous user only
   (`old.is_anonymous and old.email_change <> '' and new.email is distinct from old.email`), raises a distinctive
   error unless an arm for `new.id` exists from the last few minutes, and deletes the arm when it passes. It must not
   touch the Apple or Google link (which changes `is_anonymous` without an email change).
3. `confirmClaim` calls `arm_claim()` on the app's client (the held guest's session) right before `verifyOtp`, and
   maps the trigger's 500 (by its message, as `isClaimTaken` does) to a line that says the code is not this
   account's.
4. A `check:db` case: an armed guest confirms; an unarmed second guest pending on the same address does not, and
   keeps its sessions. Rerun the spike's two-guest row over HTTP.

An edge function that compares the caller's `email_change_token_new` with the code's hash before calling verify would
also do it, but depends on the auth server's hash format. Until either lands, the email claim should not reach
outside testers (the final review's release item 7 already holds it back for SMTP).

## Important

### 18-I1. An ended session keeps reading and writing for up to an hour, so "Sign out other devices" is not yet true

`good-partner/src/utils/supabase/api/auth.ts:322-332` (`signOutOthers`, whose comment states the window),
`supabase/migrations/20261206000001_claim_ends_other_sessions.sql:15-16`, `supabase/config.toml:161`
(`jwt_expiry = 3600`), copy `me.identity.signOutOthersBody` and `signOutOthersDone`.

**What is wrong.** Ending a session deletes its row and refresh tokens. PostgREST checks only the JWT, so an access
token already issued keeps passing RLS until it expires. The other phone's app does not notice until its next refresh
(auth-js refreshes near expiry), so for up to an hour it keeps loading and writing as before. The ledger logs this as
accepted for the claim trigger, but "Sign out other devices" is the recovery C1 asked for, and its words say the other
phone "is signed out".

**Failing scenario.** B finds a partner's phone signed in to B's account. B taps Sign out other devices and reads
"Your other devices are signed out." B writes tonight's note. The partner's phone, untouched, refetches on focus and
shows it, and can complete or swap B's action, for up to the rest of that token's hour. The same window follows a
claim confirmed by its owner after another device claimed it.

**Fix.** Close it in the database, where the gap is: a `stable security definer` helper
`private.session_alive()` returning `exists (select 1 from auth.sessions where id = (auth.jwt()->>'session_id')::uuid)`,
added as `and (select private.session_alive())` to the six tables' policies and to `delete_account()` (one indexed
lookup per statement), with a `check:db` case that a deleted session's JWT reads nothing. If that waits, cut
`jwt_expiry` to 300 to 600 seconds locally and on the hosted project before outside testers, and have Valentin soften
the two lines ("within a few minutes").

## Minor

- **M1. A claim taken by another account reads "no connection" whenever the message does not match, and every
  other 500 does too** (`good-partner/src/utils/supabase/api/auth-rules.ts:61-78`). auth-js turns any 500 into
  `AuthRetryableFetchError`, which `isNetwork` reads as `network`. The claim report and spec 10 say the fallback is
  `account.failed`; the check case itself asserts `network` (`auth-rules.check.mjs`, "something else"). If the hosted
  server words the 500 differently, the user is told to check a connection that is fine, and retries for ever. Fix:
  read a retryable error with a status of 500 or above and a message as `unknown`, keep `network` for status 0, 502
  to 504 and fetch failures, and correct the spec's sentence.
- **M2. "Send a new code" on an address taken since gives the generic line, skips review 10's pins, and keeps a
  branch that would mail a link** (`auth.ts:280-297`, `resendConfirmation`). It calls `updateUser` directly, so the
  422 `email_exists` maps to `unknown` under `during: "send"` rather than `addressTaken`, and the guest-identity pins
  that `claimOn` holds are not applied. Its `signup` branch sends `confirmation.html`, which still carries
  `{{ .ConfirmationURL }}`; no claim reaches that branch today. Fix: resend through `claimOn(user.new_email, held.id)`
  and map its taken answer as `claimDifferentAddress` does; delete the `signup` branch, or take the link out of
  `confirmation.html` too.
- **M3. A confirm whose answer is lost leaves the user misled** (`auth.ts:235-246`). If `verifyOtp`'s response is
  lost or `setSession` fails (it calls `GET /user`), the server has confirmed, the old session is gone and the code is
  spent. The sheet says no connection; the retry says the code is wrong; within the hour the app is signed out, with
  nothing saying the address is now the way in. `claimDifferentAddress` also leaves the pending-auth record on the
  first address, so the app cannot offer the right one. Fix: keep the verified tokens and retry `setSession`; when a
  confirm fails on the network, read `getUser` before the next try and, on `session_not_found`, route to sign-in with
  the claimed address; `claimDifferentAddress` calls `setPendingAuth(address)`.
- **M4. A log-in before buy that brings any access ends the press as bought, even when it is not what was pressed**
  (`good-partner/src/hooks/use-store.ts:114-122`, then `:156-161`). `gainedAccess(before, after)` is true for any new
  key. A user who once bought program 3, whose launch log-in failed, presses program 4's one-shot: the log-in brings
  `program_3`, the press returns `bought` without buying, the screen closes as a purchase (the letter path, a
  purchase event), and the stage stays locked. No money is taken wrongly. Fix: `held` only when the keys gained cover
  the target (premium for annual, monthly and upgrade; `program_N` for that one-shot); otherwise go on to `buy`.
- **M5. The cached-customer flag is per device and set by any read, a never-paying customer's included**
  (`good-partner/src/utils/revenuecat.ts:24-35`). Ruling 31 is met as worded. But on a phone where anyone once
  reached RevenueCat, a later user who never paid, behind a network that blocks RevenueCat, gets every stage
  (the SDK has nothing cached for the new app user id, so the read fails and the flag opens). Fix: set the flag only
  when the customer read holds a purchase (`allPurchasedProductIdentifiers.length > 0`), so it marks a device where a
  payer must not be trapped.
- **M6. A release build with no RevenueCat key is still open and silent** (`revenuecat.ts:39-44`). The warning is
  `__DEV__` only, so it cannot catch the release build that ruling 31 and the final review's release item 5 worry
  about. Fix: fail `app.config` when `EAS_BUILD_PROFILE` is `production` and either key is missing.
- **M7. The store-trouble paywall stamps `paywall_first_seen_at`** (`good-partner/src/components/shell/nav.tsx:309`).
  Opened unread, nothing can be sold, but tomorrow's gate reads the stamp and shows the `return` variant
  (`utils/loop/paywall.ts:18`) instead of launch or standard. Fix: no stamp while `entitlements.source` is `unread`
  (the builder asked for this decision).
- **M8. The account step still promises a sign-in link** (copy `onboarding.account.body`, "We'll email you a sign-in
  link"): a claim now sends a code to be typed in Me. The tree already differs (`98673ec`).
- **M9. The confirm row's two links share touch area once they wrap** (`good-partner/src/components/me/confirm-row.tsx:33`).
  An accent `Link` has 10 pt of vertical `hitSlop`; with `gap-y-[4px]`, at large text the second line's slop covers
  the bottom 6 pt of "Enter the code", where the later sibling wins the touch. Fix: `gap-y-[20px]`, or a column.
- **M10. Case 22 proves a simulated sequence, not the auth server's** (`supabase/loop_smoke_test.sql`, case 22). It
  confirms with one combined update; the server makes separate updates (the email change, then `is_anonymous`) before
  it inserts the session, and the Apple or Google grant does the same. Both orders are covered by an `AFTER` trigger,
  and phase B's HTTP run shows it once, but nothing repeats that run. Fix: keep the spike's HTTP rows (confirming
  session works, claiming one refused, second guest 500, `scope=others`) as a `check:all` script.

## Sound, looked at hard

- **The migration.** `security definer`, `search_path ''`, `auth.sessions` fully qualified; refresh tokens go by
  cascade. A trigger function cannot be called from a client, `private` is not exposed, and execute is revoked
  anyway. The `WHEN` clause fires on the three transitions and not on a claim, a resend, a sign-in's
  `last_sign_in_at`, metadata, or a token refresh. An `AFTER` row trigger runs inside the update, before the server
  inserts the confirming session, so it cannot end the session it must keep. No `Database` change is owed.
- **The returned-user check.** The side client stores nothing; a user other than the held guest is refused and its
  new session ended on the server (`scope: 'local'` calls `/logout`); `setSession` is checked again. No session but
  the held guest's can be kept.
- **Stale codes.** A re-claim or a different address voids the earlier code (spike rows 5v and 7); a spent code is
  403.
- **What the answers reveal.** "Taken" at a claim (422 `email_exists`) says an address has an account, as the
  onboarding switch to a sign-in code and `noAccount` already did; the 500 needs a valid code. Wrong and expired
  codes are one answer. Nothing new is learned.
- **Links.** The claim template has no link; `magic-link.html` keeps its sign-in link under rulings 17 and 21. A
  hand-made verify link needs the code's hash, so it is no easier than the code.
- **Offline sign-out.** It cannot remove another user's session; if the reload fails the storage is already clear and
  the next launch is signed out.
- **Entitlements.** `storeAccess` decides once; with no key it is open, with a customer it is the store, before the
  first answer it is loading, and an unread store opens only with the flag. The mirror writes only from the store's
  own answer. The soft offer is disarmed and the paywall sells nothing while unread. No other reader of the old rule
  is left.
- **The day key.** Noon UTC read back as UTC is the key in every zone. A row in the old form is exactly noon UTC only
  when written at offset 0, where both readings agree. The only reader is `paywall_first_seen_at`.
- **`nav.stamp()`.** The cache listener's own `setQueryData` comes back with the stamp present, so it stops after one
  pass; the server's value wins.
- **The rest.** The swap clamp (fallback and CMS both, 0 allowed); notifications cleared on a user-to-none change that
  no sign-out or delete halted, no double clear; `Link`'s `busy` (announced, no press, a spinner on quiet and danger)
  and the removed `external`; the stat row's width rule; the guards' new reach. Copy is all CMS fields, hooks come
  before any return, and the rules are pure with cases seen failing.

## Cannot verify from the diff

1. **The trigger on an Apple or Google link onto a guest:** that the session the id-token grant returns survives and
   the device stays signed in (needs a real token, on a device).
2. **The migration on the hosted project:** whether `postgres` may create a trigger on `auth.users` and delete from
   `auth.sessions` there under `db push`.
3. **The hosted server's 500 for a taken claim:** whether its message still names `users_email_partial_key` (M1).
4. **Hosted rate limits on `/verify` and on sends:** a six-digit code is guessable only with many addresses at once;
   `[remotes.production]` pins none (the final review's release item 6).
5. **The RevenueCat SDK offline:** whether `getCustomerInfo` fails, or returns the SDK's cached customer, for the
   same app user id, which decides how often the flag's `open` is reached (M5).
6. **Sandbox purchase after a failed launch log-in:** that `ensurePurchaser` attaches the purchase to the Supabase
   user, and that a launch log-in still in flight does not race it.
7. **The stat row at AX3 and above** on a 375 pt phone: the focus tile's 30% floor with a long dimension name, and
   the truncated labels.
8. **Session-loss clearing:** a refused refresh clears the reminders; a later sign-in schedules again (the host's
   `prepareDevice` resets `halted`).
9. **I2 on a device:** expired token, offline, sign out, and the app restarts signed out.
10. **Screen readers and layout:** `Link`'s busy state and spinner in VoiceOver and TalkBack; Welcome's "Sign in"
    keeps its place in the `LinkRow`; the sealed letter's rule cut; the account stills with `HudTop`.
