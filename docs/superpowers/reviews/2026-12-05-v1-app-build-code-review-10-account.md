---
name: v1-app-build-code-review-10-account
description: Code review of slice S3b Account and sign-in as merged into feat/v1-app (6fc7a6a..e176c44), against the contract amendments §0, §7 and §8, review B's "10 Account (S3b)" and "Across these specs", spec 10 with its "As built", and architecture §3, §4.1 and §9. Spec compliance passes. All four must-fixes are built as corrected, and every contract name matches. Three important defects need a fix round. First, an attacker-supplied `goodpartner://` link signs the device in to the attacker's account, and at the account step it enrols the victim's answers into it. Second, nothing limits what one guest token can make the edge function spend. Third, on iOS the code screen's Verify button sits under a number pad that has no return key. Seven minor findings.
---

# v1 app build: code review, S3b Account and sign-in

Spec compliance: pass
Quality: changes needed

Read: the diff `6fc7a6a..e176c44` (12 commits; the docs are excluded) and the merged tree on `feat/v1-app`. I read it
against amendments §0, §7 and §8, review B's "10 Account (S3b)" and "Across these specs", spec 10 (all of it,
including "As built"), Arch §3, §4.1 and §9, and the code it plugs into: `account-slot.tsx`, `onboarding-scene.tsx`,
`app-shell.tsx`, `hand-off.ts`, `stage/region.tsx`, `use-complete-onboarding.ts`, `use-sign-out.ts`,
`use-delete-account.ts`, `screen-shell.tsx` and `supabase/config.toml`. I re-ran the four checks (`machine`,
`analysis`, `auth-rules`, `analysis-view`): 40 pass.

**What holds.**

- **The contract.** `AccountStep({ result, onDone, onSignIn, registerBack })` and
  `SignInFlow({ onSignedIn, onBack, registerBack })` match. So does
  `useAnalysis(input, cached): { status, text }`. `useAuthLink(): void` matches, and so does every
  `api/auth.ts` function, including `signInWithApple` and `signInWithGoogle` as `AuthOutcome`, with `AuthFailure`
  re-exported. `auth-rules.ts` holds exactly amendment B's list and no `accountOf`. `sessionKind` takes F4's
  `UserLike`. `Existing = { onboarded, anyRun }` and `enrolPlan` follow Rulings §8. `readExisting` uses
  `status !== 'abandoned'`.
- **The four must-fixes.**
  - Row 1: `callerOk` requires `role === 'authenticated'` and a non-empty `sub`. It runs before the body is read,
    and it has its cases in the check.
  - Row 2: no top row, and `registerBack` works as ruled.
  - Row 3:
    - (a) `form` + `signedInElsewhere` goes to `reading`, and both screens listen in every state.
    - (b) `claimEmail` calls `getUser()` after `ensureGuestSession()` and refuses with `not_a_guest` before
      `updateUser`.
    - (c) The walk asserts that no email `auth` follows a `signedInElsewhere`.
  - Row 4: the prompt check tests only for the em dash.
- **The should-fixes.** Both are built. The grep of row 5 prints nothing. For row 6, the spike's step 10 showed
  that `resend({ type: 'email_change' })` sends nothing for a guest. So `resendConfirmation` re-runs `updateUser`,
  which the spike showed does send.
- **The function.**
  - The key is read only from `Deno.env`.
  - There is no `EXPO_PUBLIC_ANTHROPIC` or `sk-ant` anywhere outside the spec's own prose.
  - Each request logs one line, which holds only the outcome. Error lines hold only a status or an error name.
  - `parseInput` rejects every bound that M §3.9 names. Its months bound is 1200, per amendments §1.
  - The function's `<their_words>` wrapper strips the closing tag out of the free text.
  - Its `accepts` is the same text as F2's `analysisAccepts`. The agreement corpus catches a change to the
    60-word bound, the sentence count, the em dash, digits and names.
- **Sign-out** uses `scope: 'local'`.
- **Ownership.** Every path is S3b's. The extra `use-account-machine.ts` is inside `account/`. `config.toml` and the
  migrations are untouched.
- **Hooks.** Every hook in `AccountStep`, `SignInFlow` and the fields runs before any early return.
- **Copy.** It comes from `useCopy()` or `copy-gaps/account.ts`.

| # | Severity | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `hooks/use-auth-link.ts` 10 to 24, 31 to 42; `account/account-step.tsx` 136 to 139; `account/machine.ts` 77 | **Login CSRF through the deep link.** Any `goodpartner://#access_token=…&refresh_token=…` link is accepted, and so is any `?token_hash=…&type=magiclink` link. The handler calls `setSession` or `verifyOtp` with whatever the link carries. Nothing ties the link to a sign-in or a claim started on this device, or to the user it already holds. Only the `code` form is safe, because it needs the PKCE verifier stored on the device. Review B row 3 (a) added `form` + `signedInElsewhere` → `readUser` → `enrol`, which turns this into a data leak. | An attacker signs up to their own account and copies its session tokens, or an unused magic-link `token_hash`. They send the victim a link: "confirm your email". The victim is on the account step's form, or opens the app at it, and taps the link. The device now holds the attacker's session, and `signedInElsewhere` reads it. The attacker's account has no run, so `enrolPlan` enrols, and `useCompleteOnboarding` writes the victim's scores, together-months, state and program into the attacker's profile. The shell then takes the victim home in the attacker's account, where every later completion is also written. The same link opened by a signed-in user switches accounts silently. That skips sign-out's teardown: notifications, device flags, SQLite and the dev overrides stay. | Accept an auth link only when it fits what this device is doing. (1) Decode the access token's payload; no verification is needed, because the server verifies on use. If a settled session is held and the payload's `sub` differs from it, refuse: emit `failed`, and call no `setSession`. (2) If a guest or no session is held, accept only while a sign-in mail or a claim is pending. `sendSignInEmail` and `claimEmail` record the pending address in AsyncStorage, so a cold start still has it. The token's `email`, or for a claim its `sub`, must match that address or the guest. For a `tokenHash`, run `verifyOtp` and check the user it returns the same way. If it does not match, sign out locally and restore nothing. Put the decision in a pure `linkFits({ link claims, held user, pending })` in `auth-rules.ts`, with check cases. Note the residual risk in "As built" (switching to PKCE would close it fully). |
| 2 | important | `supabase/functions/results-analysis/index.ts` 31 to 74; `input.ts` 75 to 86 | **Nothing bounds what one caller can spend.** `callerOk` keeps out the bare anon key, but anyone holding that public key can mint a guest. The rate limit is 30 guests an hour per IP. One guest token, which refreshes indefinitely, can then call the function without limit. Each call is a Haiku request with up to about 7 k characters in and 300 tokens out. Neither the function nor the hand-back says anything about spend or a cap. | `signInAnonymously()` from a script with the bundled key, then a loop of POSTs with a valid body under that one token. Every call reaches the model, and the owner's key pays. | Within the slice: a per-`sub` throttle in the function. It needs storage F1 owns, so it is an amendment. The function holds the service key only as the platform's default secret. Until then: (a) say it plainly in the hand-back: one guest can call without limit. Ask the owner to set a monthly spend limit on the Anthropic workspace that holds `ANTHROPIC_API_KEY`, before `supabase secrets set`. (b) Add an in-isolate `Map<sub, timestamps>` that answers the fallback (outcome `throttled`) past, for example, 5 calls a minute per `sub`. It is weak across isolates but stops a naive loop. (c) Ask F1 for a counter table or `pg_net`-free rpc in the second migration. |
| 3 | important | `account/code-screen.tsx` 31 to 45; `account/field.tsx` 139 to 153; `onboarding/screen-shell.tsx` 78, 130 | **On iOS the code screen's only submit is under the keyboard, and the keyboard has no return key.** `CodeField` has `autoFocus` and `keyboardType="number-pad"`, which on iOS has no return or done key. `ScreenShell`'s footer does not ride the keyboard (`footerRidesKeyboard` defaults to `false`; only the scroll view insets). The code is never submitted on the sixth digit (Risks 8). "As built" judges the footer by the email field, which does submit on "go". That does not hold for the code field. | An existing address at the account step leads to the code screen, and the number pad comes up at once. The user types or autofills six digits. "Continue" is hidden behind the pad. The only way to it is to tap blank space so the keyboard drops, which nothing on screen suggests. This is the only way in for a taken address that does not use the link. | Keep the button and lift it. Inside `CodeScreen`, which is S3b's, pad the footer by the keyboard height with Reanimated's `useAnimatedKeyboard` (iOS only, since Android resizes). The S3a HUD lift is not needed for a footer the screen draws itself. Or add `returnKeyType="done"` with an `InputAccessoryView` "Continue" on iOS. Either way, keep the device pass item. Doing the same for the account form's footer is optional, since "go" covers it. |
| 4 | minor | `account/machine.ts` 103, 109; `account/account-step.tsx` 71 to 72; `sign-in-flow.tsx` 58 to 59 | Results are not tagged with the request that produced them. A failed **resend** is dispatched as `failed`, and in `verifying` that means "the verify failed". It returns the screen to `code` while the verify is still out. The verify's later `outcome signedInExisting` then arrives in `code`, which ignores it. The resend link is not guarded while its own request is out either. | On the code screen, the user taps "Send it again". The remote `max_frequency` is 1 minute, so the request comes back `rateLimited` a moment later. In that moment the user autofills the code and taps Continue. The resend failure moves `verifying` to `code` with "Too many emails". The verify then succeeds, but its outcome is dropped. The device is signed in and the screen stays on the code screen. A second Continue spends a used code and shows "wrong code". | Give the resend its own result events (`resent` and `resendFailed`). In `verifying`, take only the verify's `failed`. Ignore `resend` while a resend is out: add `sending: boolean` to the `code` state. Add a walk property: "in `verifying`, no event but `outcome`, `failed`-from-verify or `signedInElsewhere` leaves it". |
| 5 | minor | `account/machine.ts` 83 to 92; `utils/supabase/api/auth.ts` 145 to 156 | `linking` has no `signedInElsewhere` row, so a link that settles the user while a claim is out is dropped. The claim then either fails with `not_a_guest`, or (the window between `getUser()` and `updateUser`) runs `updateUser` under the new account. In that second case `double_confirm_changes` mails both addresses, so nothing changes without the owner confirming, but the mail still goes out. | The user is in `linking('email')` and opens a sign-in link from an earlier attempt. The form shows "That didn't go through". Every later "Continue with email" fails the same way, because the session is no longer a guest. Leaving needs Back and then forward, where `arrived settled` reads the user. | Add `linking` + `signedInElsewhere`: remember it (`linking` gains `settled: true`), so the claim's result leads to `readUser`. In the component, treat `AuthFailure('unknown', 'not_a_guest')` as `signedInElsewhere`. In `claimEmail`, pass the guest's access token from `getSession()` before `getUser`, so that `updateUser` cannot run under a different session. If the held session's user id changed in between, refuse. |
| 6 | minor | `account/account-step.tsx` 74 to 97; `components/stage/region-kept.ts`; `components/shell/hand-off.ts` 30 to 52 | This is the builder's question about leaving before `onDone`. As traced, it mostly does not lose `onDone`. The wizard region unmounts when the shell cuts home, but `run` is a closure, and `onDone` is `host.finish` from `useOnboardingScene`, which lives in `AppStage`. So the resolved `readUser` still calls `finish()`, which clears SQLite and then `onComplete()`. A release with nothing held is ignored. Two real gaps remain. (a) If `readExisting` or `complete()` rejects after the unmount, the dispatch goes to a dead machine, nobody presses retry, and the answers stay in SQLite until sign-out. (b) Take an account with a run but no stamp. The shell flips it home, then `enrol` calls `beginHandOff()`. `held` flips the scene back to onboarding, which remounts a fresh `AccountStep` that reads and enters too. The scene goes home, then onboarding, then home, and `finish()` runs twice. | (b): sign in at the account step with Apple to an account whose stamp write once failed. | (a) Harmless, so note it in "As built". (b) In `AccountStep`, skip `enrol` when `read.existing.anyRun`, since F4's call would only write the stamp and the shell already heals it. Or make `finish` idempotent on the scene side. |
| 7 | minor | `hooks/use-analysis.ts` 38 to 49 | The query function uses `signal`, so react-query v5 cancels the fetch when Results unmounts before an answer. The query goes back to idle, and the next mount fetches again. The function may already have spent a model call on the first request. "Once per input" holds only while Results stays mounted. | Results shows the skeleton. The user goes back to the free-text step within the 4 s and returns unchanged, with the same key. A second POST goes to the function. | Do not hand `signal` to `invoke` (the `timeout` already bounds the fetch). Or settle the key as `fallback` on unmount while it is still loading. |
| 8 | minor | `supabase/functions/results-analysis/input.ts` 71 to 86 | `callerOk` never checks the signature. Its safety rests on the gateway's `verify_jwt`, which is a default and is not pinned in `config.toml` (F1's file). The app's `.env.local` carries an `sb_publishable_…` key, and with the new signing keys the platform's guidance is to deploy with `--no-verify-jwt` and verify in the function. If that is ever done, a hand-made unsigned token with `role: authenticated` passes. Finding 2 makes the gain small, since anyone can mint a guest anyway. This is a suspicion about the hosted project, not something traced on it. | Deploy with `--no-verify-jwt`, then `curl` with `Bearer <base64url({})>.<base64url({role:"authenticated",sub:"x"})>.x`. The call reaches the model. | Verify in the function: `createClient(SUPABASE_URL, SUPABASE_ANON_KEY).auth.getClaims(token)` (JWKS), or `auth.getUser(token)`, before `callerOk`'s role test. Keep `callerOk` as the pure role and `sub` rule. Write in the hand-back that `verify_jwt` must stay on until then. |
| 9 | minor | `account/field.tsx` 141, 148 | `maxLength={6}` cuts the raw text before `onChangeText` strips non-digits. A pasted `123 456` or `123-456` becomes `12345`. | The user pastes the code from a mail client that inserts a space. | Drop `maxLength` and keep `.replace(/\D/g, "").slice(0, 6)`. |

## The builder's questions, judged

- **Leaving before `onDone`.** See finding 6. `onDone` still runs after the unmount, so SQLite is cleared on the
  normal path.
- **Property 3.** The check counts any effective settling event between `needsCode` and `enrol`. **Property 4**
  lets `enter` follow a failed `enrol` when the retry's re-read finds the account complete. Both are sound. The
  literal forms reject legal paths: Back, then Apple onto the guest; and a lost response whose writes landed.
  Property 2 still forces `enrolFailed`, then `retry`, then `read` between two enrols.
- **The walk.** It extends only events that change the state or emit an effect. That is sound: a no-op leaves the
  state as it was, so dropping it reaches no new state, and a property that asks for an earlier event is then
  stricter, not looser. The weakness is elsewhere. The model treats every `outcome` and `failed` as belonging to
  the current request, which is how finding 4 slips past it.
- **The events `resend`, `resent` and `edit`.** They are needed and correct, apart from finding 4.
- **The resend re-running `updateUser` for a guest's claim.** Correct, and backed by the spike's steps 10 and 10b.
  The account step's own resend, for a taken address, correctly re-sends the sign-in mail.
- **The footer not riding the keyboard.** Acceptable on the email screens, which submit on "go". It is not
  acceptable on the code screen: see finding 3.
- **The 32 pt code field.** Acceptable. Six digits at 32 pt with 10 px tracking fit inside 343 pt. Record the
  difference from the lab's 28 pt for wave 4's UI review.
- **The Apple and Google fallback.** It re-prompts only when the reused token's refusal maps to `unknown`, so a
  network failure or a rate limit is shown rather than re-prompted. That is right. Whether Google's SDK returns
  the same cached token on the second prompt can only be seen on a device.
- **The onboarding review's note on Results' announcement.** With nothing cached, `useAnalysis` returns
  `loading` on its first render. The query has no data and no error yet, and the timer runs in an effect, so this
  holds even at `timeoutMs` 0. It returns text on the first render only when the key has been seen before:
  through `cached`, the module `settled` map, or react-query's cache (`gcTime: Infinity`). So "announce only when
  the text followed the skeleton" is a correct test for a first showing.

## Could not verify without a device or the hosted project

- Sign in with Apple and Google, linked onto a real guest, and each `identity_already_exists` path. Also whether the
  hosted auth server accepts a reused ID token, and what Google's second prompt returns.
- Whether the hosted project's JWT signing keys and `verify_jwt` let a guest's token through the gateway, and
  refuse the publishable key (finding 8). Also whether the hosted `updateUser` on a taken address answers
  `email_exists` as it does locally.
- The claim and sign-in links opened on the phone, warm and from a cold start. Whether expo-router does anything
  with a `goodpartner://#access_token=…` URL besides `useAuthLink`.
- The keyboard over the code field (finding 3), and iOS one-time-code autofill into it.
- The edge runtime's request-size cap before `req.json()` reads the body.
- The analysis with a real key: its words, its latency against 4 s, and the refusal and `max_tokens` paths.
- VoiceOver hearing the failure notices, and Android back inside S3a's host on both side screens.

## Re-review of fix round 1 (e176c44..8f5554f)

Read: the review package (8 commits, the full diff), the second builder's report, rulings 17 and 18, amendments §4.5
and the `machine.ts` contract block, `supabase/config.toml` (auth and templates), `supabase/templates/*.html`,
`migrations/20261205000001_v1_revision.sql` (the `private` schema and `email_checks`), `screen-shell.tsx`,
`keyboard-lift.ts`, `onboarding-hud.tsx`, `use-analysis.ts`, `api/analysis.ts`, `auth-context.tsx`,
`use-delete-account.ts`, and `GoTrueClient._setSession` in `node_modules/@supabase/auth-js`. Nothing was run.

Spec compliance: fail (ruling 17 does not hold for the session actually adopted: new defect N1)
Quality: changes needed

| # | State | What the code does now |
| --- | --- | --- |
| 1 | partly | `linkFits` judges the link's access-token payload, and a `token_hash` link with no fresh pending record makes no call. But the session `setSession` adopts is not necessarily the payload's user: see N1. The rest holds: an attacker's real tokens are refused at the plain form, while signed in, and with a pending record for another address; the walk shows an unchecked link moves nothing and no `enrol` follows it |
| 2 | fixed | Verify, then `take_analysis_call`, then the model (asserted by order in the check). Fails closed on a missing env secret, a missing function (404), any non-200, a non-boolean body, a fetch error or a 1 s timeout. The count is taken before the model call. The day row is locked `for update` first, so parallel calls serialise and cannot both take the last slot. Execute is revoked from `public, anon, authenticated` and granted to `service_role`. The tables sit in `private`, whose usage the existing migration revokes from `anon` and `authenticated`. The service key goes only into the RPC's headers, and is never logged or returned. The SQL qualifies every name under `search_path = ''`. It is not idempotent (`create table` without `if not exists`), which is fine for a one-shot migration placed after `20261205000001` (that migration creates `private`). Accepted by design: fresh guests (30 an hour per IP) can use up the 500 for everyone, which caps the spend and turns the rest of the day into the fallback |
| 3 | fixed (device pass) | `KeyboardFooter` pads the footer by the keyboard's overlap on iOS. `footerRidesKeyboard` turns the scroll view's own inset off, so nothing is counted twice, and `keepEndInView` keeps the field in view. Continue sits above the number pad. On Android it renders the children unchanged, so there is no double avoidance (see "cannot verify") |
| 4 | fixed | `resendFailed` is its own event. `sending` rides through `code` and `verifying`, a second resend is ignored, and `verifying` is left only by its own answer or a checked link. `code` + `failed` is now a no-op |
| 5 | partly (residual acceptable) | `linking.settled`, and `not_a_guest` is read as `signedInExisting`. `claimEmail` pins `guestId` across `getUser`, `getSession` and the `updateUser` answer. The gap between `getSession()` and `updateUser` remains (judged below) |
| 6 | fixed, with a deviation | (b) `reading` + `read { anyRun: true }` enters without `enrol`. (a) is noted in "As built". The deviation from the amendments is N5 |
| 7 | fixed | No `signal` goes to `invoke`, and the `timeout` still aborts at `timeoutMs`. `settled` disables the query once the view has left `loading`, so a timed-out key is not asked again on remount |
| 8 | fixed | `GET /auth/v1/user` under the caller's token, read by `verifiedOf`. A forged or unsigned token gets 401, an unreachable auth server gets the fallback, and the anon key is already refused by `callerOf` |
| 9 | fixed | `maxLength` is gone. `.replace(/\D/g, "").slice(0, 6)` keeps `123 456` |

### New defects

| # | Grade | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| N1 | important | `hooks/use-auth-link.ts` 24 to 27; `api/auth-rules.ts` 160, 181 | **`linkFits` checks the access token's unverified payload, but `setSession` may adopt a different user.** In `auth-js` `_setSession`, an access token whose `exp` is missing or past is never verified: the client calls `_callRefreshToken(refresh_token)` and saves whatever session that returns. The link carries both tokens, so an attacker controls both. | The attacker mails the victim `goodpartner://#access_token=<b64({alg:"none"})>.<b64({sub:"x",email:"sam@example.com"})>.x&refresh_token=<the attacker's own fresh refresh token>`. The victim claimed or asked for a sign-in in the last hour, so `gp.auth.pending` holds `sam@example.com` (after a successful claim it stays there, see N3). `linkFits` matches on the address, and `setSession` refreshes into the attacker's account. The device emits `signedIn`, the machine reads the attacker's account and enrols the victim's answers into it (or, at home, switches accounts silently). The attacker needs only the victim's address, which they have because they are mailing it, and a refresh token per mail, which is free. This is finding 1's scenario inside a one-hour window, against a fix that ruling 17 says closes it. | (1) Before `setSession`, refuse a token whose `exp` is missing or not in the future (`jwtClaims` also returns `exp`). `setSession` then takes the `_getUser` branch, which verifies the token on the server. (2) After `setSession`, run `linkFits` again on `data.user` (`{ sub: id, email }`, which the server returned), exactly as the `token_hash` path already does, and sign out locally plus return `notOurs` on a mismatch. Add both to the check: a no-`exp` payload, a past `exp`, and a post-adoption mismatch. |
| N2 | minor | `hooks/use-auth-link.ts` 33 to 43 | The templates send only `{{ .ConfirmationURL }}` (the implicit `#access_token` form), so a `token_hash` link reaching the app is always hand-made. With a fresh pending record, `verifyOtp` replaces the session before the check. `onAuthStateChange` then logs the attacker's id into RevenueCat and analytics (`identify`), and the shell sees a settled user for a moment. The local sign-out then drops the victim's guest. | The victim is on the code screen. The attacker sends a link carrying their own unused magic-link `token_hash`. The guest is lost, and the shell flickers through the attacker's account. | Treat a `token_hash` link as `notOurs` without a call, since no template produces one. If the controller wants the ruling's wording kept, at least say in "As built" that the guest is lost and the attacker's id reaches RevenueCat and analytics. |
| N3 | minor | `account/account-step.tsx` 106; `account/sign-in-flow.tsx` (the `readUser` case); `api/auth.ts` 149 | The pending record is not cleared when the step succeeds. That covers `enter` after a `linked` claim, and an Apple or Google sign-in in either flow. "As built" says it goes on "leaving the account step", but only Back from the form (`leave`) clears it. After a claim the record serves no purpose, because the claim's own link matches by `sub`. It stays fresh for an hour while the user is at home, which is N1's window. | Claim at step 8 and land home. For the next hour, any session link carrying that address is judged on the address. | Clear it in the `enter` effect and in `SignInFlow`'s `readUser`. Correct the "As built" sentence. |
| N4 | minor | `supabase/functions/results-analysis/index.ts` 21, 102 | The worst case is now 1 s (verify) + 1 s (RPC) + 3.5 s (model) = 5.5 s, against the app's 4 s. The app does fall back cleanly on timeout: `invoke`'s `timeout` aborts, the view settles to `fallback`, and nothing is called again. But a model call that was counted and paid for is then thrown away. | A cold auth server (about 800 ms) followed by a 3 s model answer: the app has shown the fallback at 4 s, and the answer arrives at about 4.1 s. | Give the model what is left of a 3.5 s budget: `timeout: Math.max(0, 3500 - (Date.now() - start))`, and skip the call below about 1 s. Or cut `ASIDE_MS` to 500. |
| N5 | minor | `account/machine.ts` 137 | `reading` + `read { onboarded: false, anyRun: true }` enters without enrolling. The amendments (the `machine.ts` contract note) say "a run without a stamp ... goes through `enrol`", and `enrolPlan` (unchanged, and still checked as the "four combinations") still answers `["enrol","enter"]`. Behaviour is safe, because amendments §4.5 has the shell write the stamp in the background. But the step and its exported plan now disagree, and the amendment is not changed. | None for the user. It is a contract drift that wave 4's review would flag. | Ask the controller to ratify the deviation in the amendments, or put the rule in `enrolPlan` itself (and its check) so the exported plan and the step agree. The other option the review gave, making `finish` idempotent on the scene side, keeps the amendment as written. |
| N6 | minor | `good-partner/src/utils/supabase/api/pending-auth.ts` (new) | A new file in F1's `utils/supabase/api/`, outside S3b's paths (architecture §4: `api/auth.ts`, `api/analysis.ts`, plus `auth-rules.ts` by amendment B), and not listed under "Foreign edits". | None at runtime. | Move the three functions into `api/auth.ts`, or list the file as a foreign edit. |

### The builder's leftovers, judged

- **Finding 1, "an address match is accepted; PKCE would close it".** As stated, this residual is acceptable. With
  `enable_confirmations = true`, nobody can hold a genuine session for the victim's address without the victim's
  mailbox. It understates the risk today, though, because of N1. Once N1 is fixed, the statement is accurate and
  the residual is fine to ship. PKCE remains the full fix: it needs `flowType: 'pkce'` and templates using
  `{{ .TokenHash }}` or the code.
- **Finding 5, the gap between `getSession()` and `updateUser`.** Acceptable. `setSession` and `updateUser` both
  take auth-js's session lock, so the window is a single await. If it is hit, the post-check on
  `claimed.data.user.id` refuses the claim. `double_confirm_changes` means the stray change mail confirms
  nothing alone, and the only link that can settle the device in that window is one that passed `linkFits`.
- **Finding 6 (a), noted rather than changed.** Agreed: it is harmless. Sign-out's teardown wipes SQLite.

### Exported names and shapes

Unchanged against the amendments:

- `AccountStep` and `SignInFlow` props.
- `useAnalysis(input, cached)`.
- `useAuthLink(): void`.
- Every `api/auth.ts` export and `AuthOutcome`.
- `Existing` and `enrolPlan`'s signature.
- `fetchAnalysis`.
- `callerOk`, which is kept beside the new `callerOf`.

`auth-rules.ts` gains `jwtClaims`, `linkFits`, `pendingOf`, `pendingFresh`, `PENDING_TTL_MS`, `PendingAuth` and
`LinkClaims`. These are additive in a file S3b owns, and nothing outside S3b imports them. `LinkEvent` gains
`notOurs`, and the machine's `signedInElsewhere` gains `checked`. Both are internal to `account/`: no other slice
imports `link-events.ts` or `machine.ts` events.

### Outside this round

- `hooks/use-delete-account.ts` 23 calls `supabase.auth.signOut` directly, so a pending record survives an account
  deletion. The one-hour TTL bounds it. Clear it in `localTeardown`, or call `api/auth.signOut`.
- `linkApple` and `linkGoogle` do not pin the guest id the way `claimEmail` now does. A checked link landing
  mid-prompt would link the identity onto that (the user's own) account. This is harmless as things stand.
- On Android the code field's submit relies on the window resizing. S3a's `KeyboardRoom` handles a window that
  does not resize, which can happen under edge-to-edge, and `KeyboardFooter` does not.

### Cannot be verified without a device or the hosted project

- The keyboard footer on iOS over the number pad and the email keyboard: the measured bottom edge if the region
  is moving vertically when it lays out, and Reduce Motion when the keyboard is already up at mount (with no
  `keyboardWillChangeFrame`, `snapped` stays 0). Also Android with edge-to-edge: does the window resize, so that
  Continue clears the pad?
- Whether the hosted function's environment still carries `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`
  under the new key system, and whether PostgREST accepts an `sb_secret_…` key as `Bearer`. If not, the function
  answers `cap:unread` for good.
- The latency of the two added round trips on the hosted project against 4 s (N4).
- A claim link and a sign-in link opened on the phone, warm and cold, that are adopted. A link for another
  address that is refused. The N1 crafted link, which should be refused once fixed.
- The pending SQL applied by wave 4's migration, and `check:db` after it.

## Re-review of fix round 2 (8f5554f..3e10964)

Read: the review package (5 commits, the full diff), the builder's report, rulings 21 and 22, and the merged tree at
`fd9537c`. I also read `GoTrueClient.setSession`, `_setSession` and `_getUser` in
`node_modules/@supabase/auth-js`, and `auth-context.tsx`. I re-ran `auth-rules.check.mjs`: 33 pass.

Spec compliance: pass
Quality: approved (one minor, optional)

| # | State | What the code does now |
| --- | --- | --- |
| N1 | fixed | `mayAdopt` runs before any server call and needs `tokenLive`, which requires a numeric, finite `exp` later than now; `jwtClaims` turns a non-number into null. A live `exp` sends `_setSession` down its `_getUser(access_token)` branch, so the server verifies the signature. An unsigned or forged token, whatever its `exp` (a huge one included), fails there: `setSession` returns an error, `open` throws, nothing is saved, and the screen gets `failed`. A missing or past `exp` is refused before the refresh branch can run, which closes the attack from the last re-review. After `setSession`, `adoptedFits` judges the user the server returned against the token's `sub` and the held user or pending record as they were before the link. On a mismatch the device signs out locally and the link is `notOurs`. For a session to be adopted it must be a genuine token for the held user, or for the pending address, and with confirmations on nobody holds the second without the victim's mailbox. The one remaining gap is a race that ends in a sign-out, not a takeover (M1) |
| N2 | fixed | `mayAdopt` is false for every `token_hash` link. `open` returns `notOurs` with no `verifyOtp` and no other server call; it reads only the local session and AsyncStorage. The typed code (`verifyEmailCode`) is untouched |
| N3 | fixed | `clearPendingAuth()` now runs in `AccountStep`'s `enter` (`account-step.tsx` 108) and in `SignInFlow`'s `readUser` (`sign-in-flow.tsx` 71). A claim's own link still fits afterwards by `sub`. "As built" is corrected |
| N4 | fixed (device pass) | The budget is 3.5 s from the moment the handler is entered. Before the count, the function checks that 1 s would be left even if the count took its full 1 s, so a call that will be skipped is never counted. The model then gets what is left of the 3.5 s as its `timeout`. Two delays fall outside that budget: cold start before the handler runs, and the app's own `ensureGuestSession` before `invoke`. Only the device pass can show whether the remaining 0.5 s margin covers them |
| N5 | fixed | `enrolPlan` returns `["enter"]` whenever `anyRun`, and `step` follows it with no clause of its own. A check walks all four `Existing` values through both. The amendments still carry the old wording at line 485 and in decision row 33; ruling 22 amends them, and the amendments are the controller's file to edit |
| N6 | fixed | `pending-auth.ts` is listed under "Foreign edits", as ruling 22 accepts |

### N1 attacked again

- **An `exp` that is not a number, `NaN`, or a string**: refused before any call. **A huge `exp`** passes
  `tokenLive`, but the server rejects the signature. **A forged token with a live `exp`**: `_getUser` fails,
  `setSession` returns the error, and nothing is stored or announced. **Clock skew**: `tokenLive` and `_setSession`
  read the same device clock, so skew alone opens nothing. The only gap is the time that passes between the two
  reads (M1).
- **What listeners see between `setSession` and the post-check.** In the paths that can be reached, the adopted
  user is the token's verified `sub`, which already passed `linkFits`, so the post-check can only disagree in
  edge cases. One is a genuine token whose `email` claim is out of date. The other is the M1 race. When it does
  disagree, `onAuthStateChange` has already fired `SIGNED_IN`, and `AuthProvider` has run `dropUserQueries`,
  `logInPurchaser(id)` and `identify(id)` for that user. The local sign-out then fires `SIGNED_OUT`, which runs
  `logOutPurchaser` and `resetAnalytics`. Nothing is enrolled in that time: the link event is `notOurs`, and the
  machine moves only on `signedIn`.
- **What the local sign-out does to the victim.**
  - A guest's session is lost for good (it is anonymous). The answers stay in SQLite, because this path does not
    run sign-out's teardown, and the next claim or analysis makes a new guest.
  - A settled user is signed out and signs in again.
  - A claimed guest whose address is not yet confirmed can only get back in after confirming. Confirming happens
    on the server's `/verify`, before the redirect, so that path still works even though the app then refuses
    the link.

### New defects

| # | Grade | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| M1 | minor | `api/auth-rules.ts` 200 to 203; `hooks/use-auth-link.ts` 26 to 33 | `tokenLive` accepts an `exp` only just ahead of now. `setSession` first awaits `initializePromise` and the auth lock, and then `_setSession` reads the clock again. A token that expires during that wait takes the refresh branch, which uses the link's refresh token. `adoptedFits` catches the switch, but only by signing the device out. | An attacker sends a token for the pending address with `exp` about 1 s ahead and their own refresh token, and the victim opens it while the lock is held, for example by an auto-refresh tick. The attacker's account is adopted for a moment: RevenueCat logs in and analytics identifies that id. The device is then signed out, and a guest is lost. Hitting that window from a mailed link is close to impossible, and the worst result is a sign-out, not a takeover. | Require a margin in `tokenLive`: `exp * 1000 > now + 60_000`. Genuine links carry an `exp` an hour ahead. Add a check case at `now + 59 s`. |

Nit, not counted: in the fix round 1 row 1 of the spec's "As built", the sentence "…post-adoption checks (N1, N2)
PKCE `code` links…" is missing a full stop.

The three items from the last re-review's "outside this round" remain open, as "As built" says: deleting an account
leaves the pending record, `linkApple` and `linkGoogle` do not pin the guest id, and `KeyboardFooter` relies on
Android resizing the window under edge-to-edge.
