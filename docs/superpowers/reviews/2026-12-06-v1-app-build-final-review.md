---
name: v1-app-build-final-review
description: Final whole-branch review of feat/v1-app before the merge to master (head fdc2c5b, 2026-12-06). Reads the seams between slices, security and privacy across the whole (auth, RLS, the edge function, secrets, deletion, analytics), data integrity under retries, the parked items in aggregate, and release readiness. One critical (an email claim confirmed by its owner stays open to the device that claimed it), four important, six minor, eight release items the blocked list and the smoke checklist do not name. Read before the merge, before any build goes outside the team, or before a fix round on the email claim.
---

# v1 app build: final whole-branch review

Branch `feat/v1-app` at `fdc2c5b`, against `master`. Read by seam, not as one diff: the architecture, the ledger
(rulings 1 to 29), the blocked list, both migrations, the edge function, `supabase/config.toml` and the mail
templates, the F1 api layer and the hand-written `Database` type, the loop hooks and rules, the shell and nav, Today,
the paywall hosts, notifications, the account machine and auth rules, Me's sheets, the ending path, analytics, the
dev door, and `auth-js` 2.116.0 and the PostHog pod where a claim depended on them. I did not read the
`5832e67..HEAD` hunks line by line (review 17 has them).

Run here, at `fdc2c5b`, from `good-partner/`: `npm run typecheck` 0 errors, `npm run lint` 0 errors and 0 warnings,
`npm run check` 854 pass, 0 fail. Nothing else was run: no app, no simulator, no Supabase, no Sanity, nothing hosted.

## Verdict

**Ready with the listed fixes.** The slices fit together. Types, day keys, query keys, retries and the ownership of
each state transition hold across every path I followed, and the database refuses what the client should not do.
Nothing in the tree blocks the merge itself.

One thing must not reach anyone outside the team as it is: **C1**, the email claim. It is a property of the design
(spec 10 §4.6 relies on it), not a slip in one file, which is why no slice review could grade it. I would fix C1 and
I1 together (one change to the claim, one small migration) before the merge, because the fix amends the account spec
and adds a migration, and both are cheaper to land before `master` moves. I2 to I4 can follow the merge but come
before a TestFlight build to outsiders.

Counts: **Critical 1, Important 4, Minor 6.** Release-readiness items not already named: **8.**

## Critical

### C1. An address claimed by one device and confirmed by its owner stays open to the device that claimed it

`good-partner/src/utils/supabase/api/auth.ts:158-183` (`claimEmail`), `supabase/templates/email-change.html:9`
(`{{ .ConfirmationURL }}`), `supabase/config.toml:225`, `good-partner/src/utils/supabase/api/auth-rules.ts:118-122`
(`sessionKind`), spec 10 §4.6 ("A claim link opened on a laptop still confirms the address server-side; the phone's
session sees it on its next refresh").

**What is wrong.** A guest claims any address with `updateUser({ email })`. Nothing proves the guest controls that
mailbox, and the app lets the guest straight in (`linked`, then enrol, then Today). The mail's link is a GET on the
auth server's `/verify`, which confirms the address on the guest's user before it redirects. The device that claimed
keeps its session through that confirmation; the design depends on exactly this, so that a claim confirmed on a
laptop carries on the phone. Rulings 17 and 21 guard what this app does with a link. They do not, and cannot, guard
the server-side confirmation, which has already happened by the time the app sees the redirect.

**Failing scenarios.**

1. *A partner.* A knows B's address. A installs the app, runs onboarding and types B's address at the account step.
   A's device is now inside an account whose pending address is B's. B gets "Confirm your email for The Good
   Partner" and opens it (A has said "I signed you up", or B has just installed the app and expects such a mail).
   The account is now confirmed as B's address, and A's device still holds a live session on it. When B signs in
   with that address (a new install, a second device, or after a sign-out), `claimEmail` finds the address taken,
   sends the sign-in code, and B lands in that account (ruling 22: a user with a run enters without enrol). Every
   note, the sealed letter ("Only you can see this.") and the free text B writes from then on is readable on A's
   device. Nothing shows B that another device is signed in, and sign-out is `local` (blocked list, product row 6),
   so B cannot end A's session. If B had already claimed the same address on their own guest, B's own claim can no
   longer confirm (the address now exists), Me's "Send the link again" fails for good, and B's first account is
   orphaned.
2. *A typo and a link scanner.* A user mistypes their address and it is a real mailbox at a company whose mail
   gateway opens links (this is common, and is why Supabase advises codes over links). The GET confirms the claim.
   Me shows the account as confirmed, on an address the user does not own. The mailbox's owner can sign in to the
   user's account by code at any time.

**Why no slice review saw it.** S3b's reviews (review 10, findings 1, N1, N2, M1) all concern a link the attacker
mails to the victim, and they fixed that well. This is the reverse: the genuine mail, from the genuine server, for a
claim the attacker made. It needs F1's template and config, S3b's claim, S4's Me row, ruling 22 and the product
default on sign-out scope read together.

**Fix.** Three parts; the second is the one that closes it.

1. Confirm a claim only by its six-digit code, typed in the app on the device that claimed:
   `verifyOtp({ email, token, type: 'email_change' })`, then refuse unless the returned user is the guest held.
   Remove `{{ .ConfirmationURL }}` from `email-change.html` (and from `confirmation.html` if a claim can ever send
   it), so no GET can confirm an address. This also makes the mail's own sentence true (see I1).
2. A third migration: when a user stops being anonymous, or its address becomes confirmed by an email change, end
   that user's other sessions (delete from `auth.sessions` for that user in a trigger on `auth.users`, security
   definer, as `delete_account` already reaches `auth`). Then a device that claimed an address it does not control
   holds nothing once the owner confirms. Prove on the local stack, with a `check:db` case, that the session issued
   by the confirming `verifyOtp` survives the trigger (the trigger must run before that session is inserted).
3. Give a signed-in user a way to end other sessions (a second action beside sign-out, `scope: 'others'` or
   `'global'`). This settles product row 6 as "both", and is the recovery for anyone already exposed.

Grade: critical because a privacy promise the app prints is broken by one click on a genuine mail. It needs the
victim's click (or a mail gateway's), which is why I state the likelihood here and do not rest on the grade alone.
The server's behaviour (the claiming session survives confirmation) is taken from spec 10's spike and §4.6, not run
here.

## Important

### I1. An unconfirmed claim is a dead end: the mail asks for a code the app has no field for, and a wrong address can never be changed

`good-partner/src/utils/supabase/api/auth.ts:198-204` (`verifyEmailCode` sends `type: "email"` only; nothing in
`src` sends `email_change`), `auth.ts:158-170` (`claimEmail` refuses any session that is not a bare guest),
`auth.ts:211-228` (`resendConfirmation` re-sends to `user.new_email` only),
`good-partner/src/components/onboarding/account/machine.ts` (`linking`: a `linked` outcome goes to `reading`, never
to `code`), `good-partner/src/components/me/confirm-row.tsx`, `supabase/templates/email-change.html:6`.

**Failing scenario.** A user types `jo@gmial.com` at the account step. The app takes them in at once, so nothing
tells them. Me shows "confirm your email" with one action, "Send the link again", which mails the same wrong address.
There is no field for the code and no way to enter another address: `claimEmail` refuses them (`not_a_guest`) and no
screen offers it. The account is real, has a run, and is kept by the sweep, but it has no address, so it cannot be
signed in to from anywhere. A new phone, a reinstall or a restore from backup without the keychain loses the run,
the notes and the letter, with no warning (only the sign-out sheet warns). The same holds for a user with the right
address who reads the mail on a laptop: it says "Enter this code in the app", and the app has nowhere to enter it.

**Why no slice review saw it.** The template is F1's, the claim S3b's, the row S4's. Each is right against its own
spec; the spec gives a claim no code screen and no second claim.

**Fix.** With C1's first part: a code field for a claim (on the account step after `linked`, and behind Me's confirm
row). Let a guest whose only address is an unconfirmed `new_email` claim again with a different address, and give
the confirm row "Use a different address".

### I2. Signing out offline after the app has been idle does not sign out

`good-partner/src/utils/supabase/api/auth.ts:235-239` (`signOut` ignores the result),
`good-partner/src/hooks/use-sign-out.ts:44-46`, `node_modules/@supabase/auth-js/src/GoTrueClient.ts` (`_signOut`:
`if (sessionError && !isAuthSessionMissingError(sessionError)) return this._returnResult({ error: sessionError })`,
before `_removeSession`).

**Failing scenario.** The access token has expired (the app was last active over an hour ago) and the phone is
offline. The user taps Sign out. `localTeardown` clears notifications and device flags; `signOut()` tries to load the
session, the refresh fails on the network, and `auth-js` returns that error without removing the stored session;
the result is not read; `nukeLocalDatabase` reloads. The app starts again signed in as the same user. The user has
been told nothing and believes they are out. On a shared phone that is the account left open. The comment at
`auth.ts:231-232` ("Supabase drops the stored session even when the call fails") is true only while the token is live.

**Why no slice review saw it.** It is the library's branch for an unusable session, reached only through S4's
sequence around S3b's call.

**Fix.** In `signOut`, read the result; if a session is still held afterwards, remove the persisted session key
directly before the reload (the reload is what makes that safe). Add a rule case beside `auth-rules`.

### I3. A Sanity write token is in the history that is already on `origin`, and the v1 lists no longer carry it

Commits `bee46bd` and `9e0c968` (both reachable from `origin/master`) add a Sanity `sk…` token under
`good-partner/`; `49e0e84` removes it from the tree. `docs/status.md:81` records it as "still live and still in
local git history". It is not only local: the remote holds it.

**What follows.** Anyone who can read the repository can write to the Sanity project: every line the app shows, the
legal URLs, the programs and the order of actions. `CLAUDE.md` binds "no committed secrets". The item sits in the
old half of `status.md`; the v1 "What is left", the blocked list and the smoke checklist do not name it, and
blocked row 5 invites another push.

**Why no slice review saw it.** It predates the branch; no slice touched it. Only a whole-repository sweep finds it.

**Fix.** Revoke the token in the Sanity project (rewriting history does not help; it has been pushed). Add the row
to the blocked list under "Needs Calum" and to the checklist's preconditions. I could not check whether the token is
still live.

### I4. Quiz answers and the free text go to a third-party model with nothing said to the user

`good-partner/src/components/onboarding/derive.ts:102-131` (`analysisInput`: thirteen questions with the chosen
answers, the free text, the relationship's state, living situation and length), sent by `fetchAnalysis` to
`supabase/functions/results-analysis/index.ts`, which sends them to Anthropic. The free-text step's copy
(`onboarding.freeText.subtext`): "There are no wrong answers. This helps us personalise your program."

**Failing scenario.** Every user who reaches Results with the function live. The step does not say the words leave
the device for a model provider, and there is no choice. Apple's guideline 5.1.2(i) asks for clear disclosure and
permission before personal data goes to a third-party AI; a relationship app's free text is the plainest case. The
privacy URL is the site's home page (blocked list), so the policy does not cover it either.

**Why no slice review saw it.** S3a wrote the step against its copy, S3b wrote the function against its bounds.
What leaves the device is only visible end to end.

**Fix.** One line on the free-text step, or before Results, that says the answers are sent to an AI service to
write the analysis, with a way to decline (the authored fallback already exists and is what a decline shows). Name
Anthropic in the privacy policy. Valentin owns the words.

## Minor

- **M1. Access is open whenever the store cannot be read and nothing is cached, and whenever the build has no
  RevenueCat key** (`good-partner/src/hooks/use-entitlements.ts:19,47-50,66`, design M §4.7). A first launch on a
  network that cannot reach RevenueCat (a filtering DNS, a captive portal) gives every stage with no paywall, and
  the completions are written. Access is enforced only on the client; no trigger checks an entitlement, by design.
  Fine for a user who paid and is offline; wrong for one who never did. Fix: open only when a customer was ever
  cached on this device; with none, a locked stage shows the store-trouble panel with Retry (stages 1 and the free
  slots are untouched). See "Rulings".
- **M2. `stampForKey` is not zone-proof** (`good-partner/src/hooks/loop/adapt.ts:25-32`). A day key is stored as
  local noon; read back in a zone more than 12 hours away it is the day before or after. It feeds
  `paywall_first_seen_at` (the return or launch variant) and the reminder anchor. The comment says any zone reads
  the same date. Fix: store the key's noon in UTC, or correct the comment and accept it.
- **M3. Scheduled notifications outlive two changes they should follow**
  (`good-partner/src/components/notifications/use-notification-sync.ts:23`). After a time-zone change with the app
  closed they fire at the old zone's instants until the next open. After a session lost without sign-out (a refresh
  token refused) the old user's reminders stay scheduled; taps are ignored (`uid`), but the banners still show.
  Fix for the second: clear device notifications when the session goes to none outside sign-out.
- **M4. A failed RevenueCat `logIn` at launch leaves `purchaserReady` true on an anonymous store customer**
  (`good-partner/src/contexts/auth-context.tsx:49-54`). A purchase in that session attaches to the anonymous id and
  nothing retries until the next launch or auth change. Fix: retry `logIn` before `buy`, or hold `purchaserReady`.
- **M5. A swap is two writes** (`good-partner/src/hooks/use-loop-actions.ts:308-330`): the swap row, then the day's
  reset to Waiting. If the second fails the card stays Active on the replacement until a refetch. And the CMS's
  `perProgram` can be set above the database's fixed 2, where the third swap is refused with GP10x and shown as a
  plain failure. Fix: clamp the CMS figure to 2 in `normalise`.
- **M6. `nav.stamp()` does not put its result in the cache** (`good-partner/src/components/shell/nav.tsx:174-185`):
  after two failed writes the soft offer can rise again on the next refetch. Fix: keep the optimistic value until a
  write succeeds.

Stale words, one line: `docs/status.md:37` says 850 checks (854); `good-partner/src/hooks/use-sign-out.ts:32-33`
says `signOut` ends every device (it is `local`); `good-partner/src/app/_layout.tsx:46-47` says the provider starts
touch autocapture (with no `autocapture` prop it does not, which is the better outcome).

## Seams looked at hard and found sound

- **RLS and client-callable functions.** All six tables: own rows only, no delete, `user_programs` insert only as
  `active`; `freeze_baseline`, `freeze_completion`, `freeze_event` hold what must not change. `delete_account()` is
  authenticated only; `take_analysis_call` is service role only; `email_in_use` is gone. A client can write
  `subscription_status`, and nothing reads it for access.
- **The hand-written `Database` type** matches both migrations, column for column, with the unions kept.
- **Retried and doubled writes.** Enrol (fresh re-read, 23505 returns the run only if program and `enrolled_on`
  match), complete (trigger stamps `completed_at`, 23505 reads back, never optimistic), swap (read back), feedback
  and note (updates of one row), letter seal (limit equal on client and constraint), next program (single flight,
  the unique indexes behind it).
- **Client day against database day.** The database trusts the client's `day_key` and only counts per key; a wrong
  clock, travel east or west and a morning-time change all leave a card the user can act on, never a refusal that
  strands.
- **First run to Today.** Answers, enrol, stamp, each only when owed; SQLite answers cleared on finish and wiped
  with the database on sign-out, delete and a dead session.
- **Did it to the next day,** across stage boundaries and slot 20: events are acknowledged after their reveal, and
  a kill before the moment replays it at launch.
- **End of run to the next program:** moment, letter, choose, upgrade, start, with a purchase or restore arriving at
  each; `nav.purchased()` acts only while a paywall is up; the soft offer never rises over a sheet.
- **User switch.** `['db']` and `['revenuecat']` caches are dropped, the purchaser and the analytics identity
  follow; device flags are keyed by user.
- **Notification taps.** `uid` and day key are checked; a stale Did it cannot complete another card; the cold-start
  tap drains from a passive effect.
- **Deep links** as rulings 17 and 21 state them (app side). See C1 for what they cannot reach.
- **The edge function.** POST only, authenticated role, token verified with the auth server, the cap taken with the
  service key before the model call, inputs bounded, `max_tokens` 300, only `{fn, outcome}` logged. The caller
  controls the prompt's question and answer text, but the output returns only to that caller and the count is
  capped, so it buys nothing. `claude-haiku-5-5` with `thinking: disabled` at `effort: low` is a valid request by
  the current API reference.
- **Secrets in the tree.** Only publishable keys under `EXPO_PUBLIC_*`; no tracked env file but the two examples; no
  token pattern in the tree (history: I3).
- **Analytics.** Events pass `redact`; on iOS the replay masks every React Native text view when
  `maskAllTextInputs` is on (read in the pod), so notes and the letter are masked with or without `PostHogMaskView`.
- **Dev door, gallery and panel:** rendered only under `__DEV__`; the door also refuses any non-local Supabase URL.
- **Logs:** `console` calls carry errors, never content.
- **Fixed findings spot-checked as still fixed:** review 10 findings 1, 5 and 7 and N1 to N3; review 16 m2; the
  spend cap (ruling 18); ruling 19's buy controls; ruling 25's landing.

## Parked and minor findings in aggregate

The slice reviews' parked items were cleared by the tidy pass (review 16), and what the ledger still lists is small:
the copy-fault paywall panel's words, arrival focus on three onboarding screens, a cold tap dropped after 10 s.
None of those should hold the release. Two things change grade when read together:

- **Custom SMTP (blocked row 4) is a precondition, not a default.** Without it the claim mail reaches only team
  addresses, yet the app lets every claimant in. Every outside tester who chooses email becomes the account in I1:
  unconfirmed, with no way back in from another device.
- **Sign-out scope (product row 6)** stops being a matter of taste once C1 is read: with `local` only, a user has no
  way to end a session they did not start.

## Rulings

I would overturn none of rulings 1 to 29 outright. Three need amending:

- **17 and 21** (links honoured only on the device that asked; `token_hash` never): keep both, and add that a claim
  is never confirmed by a link at all. They defend the app; C1 is on the server.
- **22** (a user with a run enters without enrol): keep, but say so on screen when the answers just given are set
  aside, so that landing in an account one did not set up is visible.
- **M §4.7** (not a numbered ruling: access open with no key or an unreadable store): narrow it to devices that have
  ever cached a customer (M1).

## Release readiness: not named in the blocked list or the smoke checklist

1. Revoke the Sanity write token that is in `origin`'s history (I3).
2. Say that answers go to an AI service and offer a decline before the analysis is asked for; name the processors
   (Anthropic, PostHog, RevenueCat) in the privacy policy (I4).
3. Decide whether session replay is on for outside testers. It starts whenever `EXPO_PUBLIC_POSTHOG_KEY` is set,
   with no choice for the user, and belongs on the App Privacy label. Its recordings, the PostHog person and the
   RevenueCat customer all survive account deletion.
4. Sign in with Apple: deleting an account must revoke the Apple token (guideline 5.1.1(v)); `delete_account()`
   removes the user and revokes nothing.
5. The EAS environment's contents. A production build with no RevenueCat key ships with everything free and no
   paywall, silently (M1). `.env.local` also holds `SUPABASE_DB_PASSWORD` and a local Supabase URL, so
   `eas env:push production --path .env.local` (as `CLAUDE.md` words it) would upload both; use a separate file.
6. Anonymous sign-ins on the hosted project have no captcha, and `[remotes.production]` pins no rate limits. Guest
   minting grows `auth.users` (a guest with a run is never swept) and can use up the day's 500 analysis calls from
   one address in a few hours, so that every new user sees the fallback.
7. Custom SMTP before any outsider, for the reason under "Parked" above; and C1 with I1 before the mail goes out.
8. `supabase/seed.sql` (two users with a known password) must never run against the hosted project; `docs/commands.md` (line 150, the hosted changes) should say that `db push` goes without the seed.

## Cannot verify here

- C1's server half: that the claiming session survives confirmation, and that a trigger can end the other sessions
  without ending the confirming one. Spec 10's spike and §4.6 say the first; the second needs the local stack.
- Whether the Sanity token is still live; whether the repository on `origin` is private.
- The edge function end to end: it has never been served, so the model call, its cold start against the 3.5 s
  budget inside the app's 4 s, and the `capped` and `late` paths are unmeasured. A wrong parameter would fall back
  for ever with only `error:<status>` in the log, so watch the first real calls.
- Session replay's masking on Android, and what a recording of the letter and the Done card looks like.
- RevenueCat: aliasing after a failed `logIn` (M4), a purchase made by an unconfirmed account that is later lost,
  restore across accounts.
- Whether `revision` is a public dataset. If it needs `EXPO_PUBLIC_SANITY_TOKEN`, that token ships in the bundle
  and must be read-only, and production then reads the API instead of the CDN.
- Everything the smoke checklist already holds for a device: delivery of notifications, the keychain across a
  reinstall, the store sheets, the day rolling over with the app open.
