# v1 app build: spec review, features B (09, 10, 13, 14)

5 December 2026. Review of the four specs for the way in, the money and the ending, before they are
built. Builders read each row as a binding correction to their spec. Line numbers are from the spec
files on `feat/v1-app` as reviewed. Old app code is read with `git show master:good-partner/src/<path>`.

| Spec | Verdict | Must fix | Should fix |
| --- | --- | --- | --- |
| 09 Onboarding (S3a) | ready with fixes | 1 | 5 |
| 10 Account (S3b) | ready with fixes | 4 | 2 |
| 13 Paywall (S6) | ready with fixes | 1 | 4 |
| 14 Letter and ending (S7) | ready with fixes | 1 | 3 |

Checked and correct, so not in the tables: in 09, Welcome (logo 162 of 216, three centred lines),
the typed steppers, the intro's six tokens, the 350 ms one tap guarded by `moves` and never with a
screen reader, Results naming no program, one Start here, "N left" reading 15 on Setup and 1 on the
last question, and the three personas' numbers recomputed with the lab's rules; in 10, every
`@supabase/supabase-js` claim against the installed 2.116.0 (`signInAnonymously`, the `linkIdentity`
id-token overload, `updateUser`, `verifyOtp`, `resend`, `functions.invoke` with `signal` and
`timeout`, the implicit flow, the error codes) and the Anthropic call (`claude-haiku-5-5`, Messages
API, no prefill, no temperature, a refusal treated as the fallback); in 13, every
`react-native-purchases` claim against the installed 10.9.0, the variants and blocks against the lab
and `paywallBlocks`, the soft offer (once, 4000 ms default, restarts on touch), and the RevenueCat
runbook against the live project (it only adds; `default`, its paywall and the existing products are
untouched); in 14, the order of D §11.5 and §12, the letter asked once and given back once, and no
program started by a non-subscriber without a purchase.

---

## 09 Onboarding (S3a)

**Verdict: ready with fixes.**

| # | Severity | Where in the spec | What is wrong | Evidence (source file and section or line) | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | must fix | §4.4 item 8 (line 347), §4.6 step 4, §6 tightening 4 | `SignInFlow.onSignedIn` clears SQLite and calls `onComplete()`. For an account that signs in but was never onboarded (Apple or Google with no account creates one; an earlier enrol that failed) the answers are lost and the user is sent back to Welcome. Spec 10 §4.5 (lines 279 to 281) expects the opposite. | 10 §4.5; D §7 (answers survive to the account step) | `onSignedIn` never clears SQLite. It dispatches: if every answer is in the flow state (the quiz and setup are complete), go to the account step, where `AccountStep`'s `arrived(settled)` either enters (already onboarded) or enrols with these answers; else go to Setup. The shell routes an onboarded account home by itself. SQLite is cleared only by `AccountStep.onDone` (and by sign out, as on `master`). Remove "and `onSignedIn`" from §4.6 step 4 and tightening 4. |
| 2 | should fix | §4.6 step 3, §5.1 `encodeSaved`/`decodeSaved`, check 3 | The codec does not fit the kept SQLite API: `upsertOnboardingState` takes an object and stringifies it, and `getOnboardingState` returns the answers already parsed (bad JSON becomes `{}`). `encodeSaved` returning a string fails typecheck; `decodeSaved(json: string)` never sees a string. | `master:good-partner/src/utils/sqlite/onboarding.ts` (`upsertOnboardingState(db, id, currentStep, answers: Record<string, unknown>)`, `JSON.parse` with a catch) | `encodeSaved(s: FlowState): SavedFlow & Record<string, unknown>` returns a plain object; `decodeSaved(raw: unknown): SavedFlow \| null` takes `row.answers`. Check 3: an object round trip, and `decodeSaved({})`, `decodeSaved({ i: 3 })` (no `v: 2`), `decodeSaved(null)` each give null. |
| 3 | should fix | §9 tasks 8 to 10 against task 11 | Tasks 8 to 10 are proved by scenarios built on the personas (`setup · all three set`, the quiz and free-text stills), but `personas.ts` is only created in task 11. Those tasks cannot end green. | §8 rows "drifting's setup", "thriving, question 3"; §9 task 11 | Move `personas.ts` (`PERSONAS`, `filled`) into Part A as its own step before task 7. `derive.ts` and its check stay in task 11. |
| 4 | should fix | §5.1 `Ctx`, the `together` event, check 9 | The reducer clamps years to `maxYears`, a CMS value, but `Ctx` is `{ steps; questions13 }` (line 124), so it has no way to read it. | §4.1 lines 124 and 132; F2 `setup.ts` `stepTogether(t, field, delta, maxYears?)` | `Ctx = { steps; questions13; maxYears: number }`, filled from `Copy.onboarding.setup.maxYears`, 70 when unset, and passed to `stepTogether` and `typeTogether`. Check 9 builds its ctx with `maxYears: 70`. |
| 5 | should fix | §8 intro, §6 tightening 1 | The preview still calls `useOnboardingContent`, `usePrograms`, `useAppConfig`. The architecture promises scenarios over F4's user-state fixtures in a sandboxed query client; nothing promises CMS content there. If absent, every onboarding scenario renders its loading state. | Arch §10 "The states of a screen"; §6.6 has no content fixture | Task 1 records in "As built" whether the gallery's client reaches `revision`. If it does not, `preview` gains `content?: { questions; programs; dimensions }` and the scenarios pass it in; raise it as a contract amendment to F4, not a foreign edit. |
| 6 | should fix | §10 acceptance 2 against §9 task 1 | Task 1 writes into this spec's "As built", but acceptance 2 allows only §7's paths in the diff. A faithful build fails its own acceptance. | §7, §9 task 1, §10 item 2 | Add this spec file ("As built" only) to §7. |
| 7 | note | §4.1 `handsFree` (`use-hands-free.ts`) | Android has no change event for accessibility services, only `isAccessibilityServiceEnabled()`; and any service (a password manager) turns the one tap off. | `react-native/Libraries/Components/AccessibilityInfo/AccessibilityInfo.d.ts` lines 14 to 22, 116 | Re-read `isAccessibilityServiceEnabled()` whenever `AppState` turns `active`. List "any Android service turns the one tap off" in the hand-back as a changeable default. |
| 8 | note | §5.2 `derive({ order })` | The lab's `ORDER` is `tokens.js` `DIMS` order; the config order differs (curiosity, reliability, resilience at the end). `strongest` breaks ties by order. | `docs/design/ledge/tokens.js:147`; `v1-revision-onboarding.js:13`; `onboarding-spec.md:51` | `order` is `useAppConfig().data.dimensions.map(d => d.id)` everywhere, never the lab's `DIMS`. |
| 9 | note | §5.2 derive check fixture | The persona numbers hold only with options ordered rarely, sometimes, often, almost_always scoring 10, 35, 62, 90, and a blind-spot question whose option values are the six dimension ids. Case 4's "equal lowest" needs a tie no persona has. | Recomputed with `v1-revision-loop.js` over `v1-revision-lab-data.js` | `derive.check` reuses `flow.check`'s fixture with exactly those values; case 4 builds its own tie (two programs with equal primary scores). |

---

## 10 Account (S3b)

**Verdict: ready with fixes.**

| # | Severity | Where in the spec | What is wrong | Evidence (source file and section or line) | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | must fix | §4.9 "Authentication" (lines 352 to 353) | `verify_jwt` only checks the signature. The anon key is itself a signed JWT (role `anon`) and is bundled in the app, so anyone holding it can call the function and spend the owner's Anthropic key with no session. | M §3.9 ("Authenticated callers only (a guest session counts)"); `EXPO_PUBLIC_SUPABASE_ANON_KEY` ships in the bundle | In `index.ts`, before parsing input: read `Authorization: Bearer`, base64url-decode the payload (the gateway has verified the signature), require `role === 'authenticated'` and a non-empty `sub`, else 401 `{ "error": "unauthorized" }` and log outcome `unauthorized`. Put it in a pure `callerOk(header: string \| null): boolean` in `input.ts`, with cases in `analysis.check.mjs` (anon token false, authenticated with sub true, missing or malformed false). Task 5 adds a curl with the anon key that must return 401. |
| 2 | must fix | §2 and §4.5 `SignInFlow` draws its own back row (line 263); Risks 7 | Spec 09 §4.2 (line 198) and §6 tightening 2 have the onboarding HUD draw Back above `SignInFlow`, as the lab does (the side screens use the same `stepTopR1` top, `v1-revision-onboarding.js` lines 76 to 84). Built as written, the screen shows two back icons. | Lab lines 76 to 84, 164 (`obBack` on a side screen); 09 §4.2, §6, amendment 1 | `SignInFlow` draws no top row. It takes the optional `registerBack?(h: (() => boolean) \| null): void` (09 amendment 1), whose handler on `code` goes back to `start` (address kept) and returns true, and on `start` returns false so the host goes back. `onBack` stays in the props and is called only if the host has no Back of its own. |
| 3 | must fix | §5.2 `step` table, §4.2 "Deep link while on `code`", §4.4 `claimEmail` | The user reaches the code screen for a taken address, presses Back to `form`, then opens the emailed link: `useAuthLink` sets the existing account's session. `form` has no `signedInElsewhere` row, so the form stays. A later "Continue with email" runs `claimEmail`, whose `ensureGuestSession()` returns the held (real) session, and `updateUser({ email })` changes the existing account's email. | Spec lines 187 to 188, 248, 252, 499 to 503; D §7 (the existing account wins) | (a) Add `form` + `signedInElsewhere` goes to `reading` with effect `readUser`; `AccountStep` subscribes to `link-events` in every state. (b) In `claimEmail`, after `ensureGuestSession()`, read the user; if `sessionKind(user) !== 'guest'`, throw `AuthFailure('unknown')` and never call `updateUser`. (c) `machine.check.mjs` property: no `auth` effect with `via: 'email'` follows a `signedInElsewhere`. |
| 4 | must fix | §5.3 check 4 (line 571) | "`SYSTEM_PROMPT` has no em dash and no digit", but the mandated prompt (lines 397 to 405) contains "60" and the list markers "1." to "5.". The check fails as written and the builder may not change the prompt. | Spec lines 397 to 405 against 571 | Check 4: "`SYSTEM_PROMPT` has no em dash (U+2014)". Drop the digit assertion. |
| 5 | should fix | §10 acceptance 6 | The grep covers all of `good-partner/src`; F4's dev door signs in the seeded user with `signInWithPassword`, so acceptance fails on code S3b does not own. | 02-database.md line 343; Arch §5 F4 "Hands over" | Scope it: `rtk proxy grep -rn "signUpWithEmail\|signInWithPassword\|secureTextEntry" good-partner/src/components/onboarding/account good-partner/src/utils/supabase/api/auth.ts good-partner/src/hooks/use-auth-link.ts` prints nothing. |
| 6 | should fix | §4.4 `resendConfirmation`; §4.1 spike | `/resend` carries no session JWT (only email and type). Nothing proves the server finds an anonymous user's pending `email_change` by address alone; if not, the Me tab's "Send the link again" fails silently. | `@supabase/auth-js` `GoTrueClient.js` lines 2274 to 2297 | Spike step 10: a claimed, unconfirmed client calls `resend({ type: 'email_change', email })`; check Mailpit for a second mail. If none, `resendConfirmation` calls `updateUser({ email: user.new_email }, { emailRedirectTo: AUTH_REDIRECT })` under the session instead. Record it in "As built". |
| 7 | note | §4.8 against §7 `api/analysis.ts` row (lines 327, 624) | Two signatures for `fetchAnalysis`. | Spec lines 327 to 328, 624 | `fetchAnalysis(body, signal, timeoutMs)` in both places. |
| 8 | note | §4.1 spike script under `src/components/onboarding/account/spike/` | It uses `process` and `execSync` under `src/`, which lint covers; task 1's proof is lint at zero. | Spec lines 114 to 118, 690 | Give the file the Node environment in a top-of-file ESLint comment; do not move it out of S3b's paths. |
| 9 | note | §4.8 `analysisView` with `cached` | The view returns `fallback` when `cached` equals `input.fallback`; spec 09 tightening 3 expects `ready` for any non-empty `cached`. Only the status differs. | 09 §6 line 514 | Keep 10's behaviour (a cached fallback shows as `fallback`) and say so in the hand-back for S3a. |

---

## 13 Paywall (S6)

**Verdict: ready with fixes.**

| # | Severity | Where in the spec | What is wrong | Evidence (source file and section or line) | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | must fix | §4.6 copy-gaps table (`loading`, `unavailableTitle`, `unavailableBody`, `purchaseFailed`, `restoreNothing`); §4.2 "No offering"; amendment A4; risk 10 | These lines, and `termsUrl`/`privacyUrl`, are already in F3's `Copy.paywall`. Duplicates land in the gaps file and the terms and privacy links are hidden for no reason. | 04-content.md lines 118, 149, 150 (`paywallPage.legal.termsUrl, .privacyUrl`; `paywallPage.store.loading, .noOfferingTitle, .noOfferingBody, .noOfferingCta, .purchaseError, .restoreError`) | Read `Copy.paywall.store.loading` (skeleton label), `.noOfferingTitle`, `.noOfferingBody` (panel), `.noOfferingCta` (the no-offering close link's label, not `chrome.close`), `.purchaseError`, `.restoreError` (restore found nothing); `Copy.paywall.legal.termsUrl`, `.privacyUrl` (empty hides the link). Drop A4 and risk 10. `paywallGaps` keeps only `restoreFailed`, `pending`, `monthlyPrice`. |
| 2 | should fix | §5 `prices.ts` `pricesFor({ snapshot, oneShotProgram })`; `paywallModel` takes one `prices`; §4.2 rows 3 and 5 | On upgrade with credit, `{oneShot}` means the finished program's package in the maths box and the recommended program's in the one-shot line. One `Prices` map fills one of them with the wrong price. | `paywall-and-pricing.md` line 106; spec §4.2 rows 3, 5 | `paywallModel` takes `pricesFinished` (`oneShotProgram: run.programId`) and `pricesNext` (`oneShotProgram: next?.programId ?? null`): maths box from the first, the upgrade one-shot line from the second. Add a model case where the two `priceString` values differ. |
| 3 | should fix | §9.2, §12, risk 15 | The dev `.env.local` holds a real iOS key (`appl_…`) and the iOS app has no products; every package the runbook creates is a Test Store product. With that key the screen is always `none`, and wave 4's "Test Store purchase" cannot happen. | RevenueCat `list-products` (products only on the Test Store app and Android); spec §9.1; Arch §10 step 4 | Add to §12 and the hand-back: for the device pass the dev build's `.env.local` carries the Test Store app's public SDK key (`list-app-public-api-keys` on the Test Store app, prefix `test_`) as `EXPO_PUBLIC_REVENUECAT_IOS_KEY`; publishable, never on the production EAS environment. Until then `status: 'none'` is expected. |
| 4 | should fix | §7 foreign edits; amendment A2; task 8 | If F4 did not build A2, S6 must, but `StageCtx` exposes only `setModals`; reading the count needs an export in frozen `components/stage/stage.tsx`, which is not listed. | `master:good-partner/src/components/stage/stage.tsx` lines 396 to 403 | List `components/stage/stage.tsx` as a possible foreign edit: one exported `useModalCount(): number` over the existing `modals` state, no signature change. Note the soft layer's own `useModalOverlay(true)` counts too, harmless because the host has already fired. |
| 5 | should fix | §1 last bullet, §11 last bullet, risk 15 | Leaving `default` current is right, but its consequences are not said: until the switch, a dev build reads `default`, which carries `$rc_monthly`, so "See other options" shows an unpriced monthly; once `launch` is current, `master` builds lose the RevenueCat paywall they present from `default`. | RevenueCat `list-offerings` (`default`: `$rc_monthly`, `$rc_annual`, paywall `pwedb3efd8a4514ba7`); `paywall-and-pricing.md` line 39 | In §9.2 add for wave 4: make `launch` current only once no `master` build is with testers, and log it in the ledger. Until then "See other options" on a build reading `default` is expected, not a bug. |
| 6 | note | §4.3 `pending` row | A deferred (Ask to Buy) purchase that lands later never calls `onPurchased`, so the letter shown "once, immediately after any purchase" is skipped. | D §11.5; Arch §6.6 `purchased()` | Say in the hand-back that F4's customer-info listener should call `nav.purchased()` when access changes outside a running purchase. |
| 7 | note | §8 row `paywall.upgrade · a lapsed subscriber` | "`lapsed` at 20" is probably not a fixture: `lapsed` is a subscriber locked mid-program. | Arch §10 fixtures; lab line 871 | Use `finished` with entitlements `{ premium: false, programs: [], everPurchased: true }`, as the lab does. |
| 8 | note | §4.1 `StoreOverride` in `hooks/use-store.ts` | A `.ts` file cannot hold JSX. | Arch §4.1 fixes the name | Build it with `createElement(Ctx.Provider, …)`; keep the file name. |
| 9 | note | §4.2 foot item 3 | "The separator the CMS field's description names" is `" · "`. | `studio-gp/schemaTypes/pages/paywall/offer.ts` line 34 | Set the constant to `' · '`. |

---

## 14 Letter and ending (S7)

**Verdict: ready with fixes.**

| # | Severity | Where in the spec | What is wrong | Evidence (source file and section or line) | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | must fix | §9 task 4 proof; §3 row `question-card.tsx`; §10 acceptance | `rtk proxy grep -rn "question-card\|motion-rounds" src` returning nothing can never pass: frozen `constants/motion.ts` line 2 imports `./motion-rounds`, and S3a's kept `step-transition.ts` names it. `primitives-gallery.tsx` (F5's) imports `QuestionCard`, so deleting `question-card.tsx` may break typecheck. | 01-ground §4.3 (lines 201 to 207); `constants/motion.ts:2`; `primitives-gallery.tsx:19, 819`; 05-parts §4.13 | Scope the proof: `rtk proxy grep -rn "question-card\|motion-rounds\|Motion.note\|Motion.program" src/components/table src/components/ending` returns nothing. Task 4 first runs `rtk proxy grep -rn question-card src`; if `primitives-gallery.tsx` still imports it, remove that import and its demo block as a listed foreign edit. Leave `constants/motion.ts`, `motion-rounds.ts` and `Motion.note` alone. |
| 2 | should fix | §4.2 Data, `days = daysTaken(run)`, item 5 | F2's `daysTaken(run: LoopRun)` takes `sequence: LoopAction[]`; F4's `Run` has `sequence: string[]`, so this fails typecheck. The null case is not said. | 03-rules line 312; Arch §6.3 `LoopRun`, §6.6 `Run` | `daysTaken({ programId: run.programId, enrolledOn: run.enrolledOn, sequence: [], completions: run.completions.map(c => ({ slot: c.slot, dayKey: c.dayKey, dimension: c.dimension })) })`; on null leave out the `programEndStats` line. |
| 3 | should fix | §4.2 Data, `step = bonusStep(...)` | The arguments are elided. A wrong `completedPrimaries` gives a wrong "52 → 57" the check cannot catch. | Lab `scoresOf` lines 94 to 98; Arch §6.3 `scores` | `bonusStep({ baseline: loop.baseline, completions: [...history.flatMap(r => r.completions), ...run.completions], steps: useAppConfig().data.scoreSteps, completedPrimaries: the primary of every run with status 'completed' (this one included), from usePrograms(), primary: program.primaryDimension, score: scores })`. "As built" check: `to === loop.scores[primary]` on the `finished` fixture. |
| 4 | should fix | §4.1 "If `asked` is already true at mount, it calls `onDone()` once and renders nothing" | `seal` and `skip` set `sealed_letter_asked_at` and `useLetter` refetches. Read reactively, the refetch cuts the 2.6 s seal scene short and calls `onDone` twice; a plain early return before the clip's hooks breaks the hooks rule. | Arch §3.4; §6 "called once"; lab `seal` line 707 | Capture `asked` once in a ref on the first render where `useLetter` has data, after every hook; only that value decides the early `onDone()`. Later changes to `asked` are ignored. |
| 5 | note | §4.2 "Not ready", Continue live while loading | Continue acknowledges `program_complete`, which ends the once-only moment; a press during a short load means it is never seen. | D §12 step 2; lab line 60 | While `loop.status === 'loading'`, Continue is disabled with the spinner. Keep it live on `error` (the only way out). |
| 6 | note | §4.1 counter and `maxLength={limit}` | F2's `letterOk` counts code points; `maxLength` counts UTF-16 units, so with emoji the field, counter and rule disagree. | 03-rules line 429 | Count with `[...text].length`; in `onChangeText` cut to `limit` code points instead of relying on `maxLength`. |
| 7 | note | §4.3 `LetterReturn` on `night` | Arch §8.5 says night is for Welcome and the program moment only; the lab draws `letterBack` and `letterOpen` on the night ground too, and the lab wins. No change; noted so wave 4's UI review does not flag it. | `v1-revision-ending.js` lines 38 to 41; handover lines 190, 424 | None. |

---

## Across these specs

1. **09 and 10 disagree on two seams** (the must fixes 09 #1 and 10 #2 above). Who draws `SignInFlow`'s
   Back: the onboarding HUD, as in the lab. What follows `onSignedIn`: no SQLite clear; the account
   step when the answers are complete, else Setup. Both builders apply their row; neither waits on
   the other.
2. **One `ScreenShell` per screen.** 09 §4.4 item 8 says `AccountStep` and `SignInFlow` "render inside
   `ScreenShell` with no footer of S3a's"; 10 draws `AccountForm` and the sign-in screens in their own
   `ScreenShell` with a footer. S3a must not wrap them in a second one: it renders them bare in the
   step's slot and draws only the top row.
3. **`analysisKey` exists twice** (09 §5.2 and 10 §5.3) with different inputs. Harmless as long as S3a
   uses its own only for its SQLite comparison and never imports 10's `account/analysis-view.ts`
   (not a contract file, Arch §4.1).
4. **13 and 14 agree** on the purchase path: S6 never shows the letter, calls `onPurchased` once; the
   upgrade one-shot line buys `program_<recommended>`, and `purchased()` then `openEnding()` gives
   `start`. S7's scenarios `ending · one program bought` and `ending · a lapsed subscriber` render
   S6's `PaywallScreen` (a contract file) but need a fake offering, which lives in S6's
   `utils/paywall/fake-store.ts` (not a contract file). S7 renders them with no store override and
   accepts the `none` form, unless 13's amendment A1 (`hooks/use-store.ts` as a contract stub with
   `StoreOverride`) is accepted, in which case it uses that.
5. **For the contract reconciler, one line each:** F4 must not leave onboarding before
   `AccountStep.onDone` (else SQLite is never cleared); on a repeat, `useCompleteOnboarding` must not
   rewrite a non-null `baseline_scores` (M §3.1's freeze trigger would make `enrolFailed` loop); 13 A1
   (`use-store.ts` has no stub in §6.6, yet F4's `openPaywall` and S5's planner need `launch`); 09
   amendment 2 (the dev door must survive S3a replacing the onboarding stub, since wave 4's smoke
   goes through it).
