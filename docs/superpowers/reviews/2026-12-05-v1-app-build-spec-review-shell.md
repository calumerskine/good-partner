# Spec review: v1 app build, 06 shell (F4)

5 December 2026. Reviewed against the tree on `feat/v1-app` after D0, F1 and F2 merged: the built
`good-partner/src/utils/loop/**`, `utils/supabase/api/**`, `supabase/migrations/20261205000001_v1_revision.sql`,
the kit files `components/stage/stage.tsx`, `components/stage/region.tsx`, `components/sheet.tsx`, the
old app through `git show master:…`, the architecture (A), the design (D), the data model (M), the lab
(`docs/design/ledge/v1-revision-lab.js`) and specs 02, 03, 07, 10, 11, 13 and 14 where 06 meets them.

## 06 shell

**Verdict: not ready.** The structure is sound and most of it is buildable as written, but nine points
would ship wrong behaviour or strand a user: completions not scoped to the run, the celebration line's
history reversed, the stage unmounting when the guest session is created mid-onboarding, nav decisions
taken on stale render facts after an await, the moment lost when events load late, entitlements stuck
loading when the RevenueCat log-in fails, a user with a run and no stamp held in onboarding for good, a
cache key shared with S6 under two data shapes, and the night ground switched off between two night
screens. Each has a narrow correction below.

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | must fix | §4.9 "Field by field", §5.2 `toLoopRun`, §5.3 | Nowhere says the run in hand's completions are only that run's, in slot order. `fetchCompletions(userId)` returns every run's completions ordered by `completed_at`. F2's `today()` counts `run.completions.length`, takes `completions[done - 1]` as the last one and `openedOn` reads `sameDay[0]`; with a history run's 20 completions mixed in, a second program reads as `complete` from its first day, and `position`, `daysTaken` and `sequenceAnchor` go wrong with it | `utils/supabase/api/completions.ts` `fetchCompletions`; `utils/loop/today.ts` lines 31 to 48; `utils/loop/position.ts` | In `deriveLoop`, for the run in hand and for each history run: `completions.filter(c => c.runId === run.id).sort((a, b) => a.slot - b.slot)` before `toLoopRun` and before it is put on `Run.completions`. Say it in §4.9 and in `toLoopRun`'s doc ("takes the run's own completions; sorts them by slot"). Add a `derive-loop.check` case: a finished run of 20 plus a second run with 2 gives the second run's Card 3, not `complete` (the `secondProgram` fixture already covers it once this is stated) |
| 2 | should fix | §4.9, §5.2 | No guard for a sequence shorter than the next slot. `today()` reads `run.sequence[next - 1].intensity` and throws a TypeError on a short array. F1's `valid_sequence` holds 20 on the server, but the gallery builds `FixtureContent` from the live cache and `buildFixture` falls back to "the first 20 action ids", which is fewer with a thin dataset | `utils/loop/today.ts` line 47; `supabase/migrations/20261205000001_v1_revision.sql` `private.valid_sequence` | `deriveLoop`: a run in hand whose `sequence.length !== 20` gives `status: 'error'` (the hook) and `view: { kind: 'pending' }` (the pure function), never a call to `today()`. `buildFixture` throws `Error('fixture content: fewer than 20 actions')` before building. One check case each |
| 3 | must fix | §4.10 `didIt` | `recent` is passed "newest first". F2's `celebrationLine` takes `recent` newest **last**: it blocks `recent.slice(-noRepeat)` and, when the pool runs dry (the `vulnerable` pool has two lines), picks the line with the lowest `lastIndexOf`, the one shown longest ago. Newest first makes the dry-pool fallback pick the line just shown | `utils/loop/celebration-line.ts` doc and lines 33 to 36 | `recent` = the stored non-empty `celebrationLine`s of every completion of every run, ordered by `completedAt` then slot, **oldest first**, cut to the last `noRepeat`. Take `.line` of the result (it returns `{ pool, line }`) |
| 4 | must fix | §4.1 gate 3 | "A session and `useProfile()` loading renders `null`" also fires after start: the guest session is created at Results (D §7) and the auth context removes the `['db']` queries on every user-id change, so the profile has no data, `AppShell` returns null and `AppStage` unmounts mid-onboarding (controller, wizard state and the camera gone), then remounts. The same happens on a sign-in to an existing account from step 8 and on the dev door. Master never did this: its profile lived in the auth context | D §7 "A guest session is created the first time the server is needed, which is Results"; master `app/index.tsx` `AppShell` | Gate 3 applies only until `AppStage` has mounted once (a `useRef` latch in `AppShell`). After that, a profile with no data keeps `scene` as it was (`onboarding` stays `onboarding`; the hand-off and the profile query flip it to `home` when data arrives) and a profile error after mount is the scene's to show, not the shell's |
| 5 | must fix | §4.3 opening paragraph, `purchased()`, `closeLetter()`, `resume()`, `openEnding()` | The nav decides "on the latest facts" from a ref filled **each render**. `purchased()` awaits the customer-info refetch and then calls `afterPurchase` and `resume()` in the same tick, before React has re-rendered: the ref still holds the old entitlements, so an upgrade bought at the end runs `programEndStep` on the pre-purchase entitlements, gets `upgrade` again and reopens the paywall. `closeLetter()` after `seal()`/`skip()` has the same race on the profile | `utils/loop/program-end.ts` reads `entitlements` directly; spec §4.3 lines 146 to 148 | Give the nav one `readFacts()` that builds `NavFacts` and the end-step inputs from `queryClient.getQueryData` (profile, runs, completions, days, events, customer info through `entitlementsOf`) and `nowDate()`, exactly as `useLoopActions` re-derives (§4.10). Every method that runs after an `await` (`purchased`, `closeLetter`, `resume`, `openEnding`, the `start` step, the held notification replay) calls `readFacts()`; the render ref is used only for synchronous taps |
| 6 | must fix | §4.3 "Milestone replay", "The ending" (`momentSeen`) | "Once per launch, when home is first ready": home-ready is `loop.status === 'ready'`, which does not wait for the events query (`useMilestones` is not in §4.9's ready list). If events arrive after the loop, the replay sees no pending `program_complete`, spends its once, and the moment of a user killed at action 20 is never played; `openEnding()` with events still loading also reads `momentSeen: true` and skips the moment | §4.9 query table; §4.3 replay paragraph; M §4.2 "replayed from the event queue if the app was killed in front of them" | The replay runs when home is ready **and** the events query has succeeded, and marks itself spent only after deciding on loaded data. `openEnding()` does nothing (the `pending` step: `full = null`) while the events query has no data. Add both to `nav-rules` as facts (`eventsReady: boolean`) with a check case |
| 7 | must fix | §4.7 auth context, §4.8 row 4 | `purchaserReady` is set only after `logInPurchaser(userId)` resolves. Offline at launch, `Purchases.logIn` rejects, `purchaserReady` stays false, the entitlements query never runs and row 4 holds `loading: true` for the session: Today stays on its skeleton from action 6 and "Choose your next program" waits forever. It is also never reset on a user change, so the query can run under the previous user's RevenueCat id and cache that customer under the shared key | M §4.7 "a paying user must never be trapped by a network error"; old `contexts/auth-context.tsx` (`.catch(() => {})`) | On a change of user id: `purchaserReady = false` first, remove the queries, then `logInPurchaser(userId).catch(() => null).finally(() => set purchaserReady true)`. The query then reads the SDK's cached customer (rows 5 and 6 decide the rest) |
| 8 | must fix | §4.11, §6 row "10 C" | Contract clash with 10 that strands a user. F4 says a repeat for "an active run and no stamp" still writes the stamp, but S3b's `enrolPlan` sends `onboarded || activeRun` to `['enter']` and never calls `useCompleteOnboarding` in that case. A user whose stamp write failed after the run was inserted is then sent to `onDone()` with `onboarding_completed_at` null: the scene stays `onboarding`, the hand-off was never begun, and every retry repeats it | `2026-12-05-v1-app-build-10-account.md` §5.2 line 492 `enrolPlan`; spec 06 §4.11 step 5 | One line for the reconciler: 10's `enrolPlan` must send `activeRun && !onboarded` to `['enrol', 'enter']` (F4's call writes only the stamp). Until that lands, F4's `scene` treats a session whose runs hold an active run as onboarded for routing (`home`), and the shell stamps `onboardingCompletedAt` in the background when it is null, so the user is never held |
| 9 | must fix | §4.8 `useStoreOffer`, `storeOfferingsQueryKey`; §6 "Refused" row | Contract clash with 13 that breaks at runtime, not only on paper. Both slices put a query on `['revenuecat', 'offerings']` with different query functions and data: F4 caches `fetchOfferings()` mapped by `storeOfferOf`, S6 caches a `StoreSnapshot` (and keeps the SDK packages in a side map filled by its own query function). Whichever fetches first owns the cache entry; the other reads the wrong shape, and S6's package map is never filled if F4's function ran. The two `launch` rules also differ (13: `pricing` wins when present, identifier only when `pricing` is absent; F4: either), and 13's `none` also covers "no annual package" | `2026-12-05-v1-app-build-13-paywall.md` §4.1 lines 117 to 165 | One line for the reconciler: one query, one owner. F4 owns the query and stores S6's `StoreSnapshot` shape (`utils/paywall/offer.ts` types are S6's, so F4 defines the snapshot type in `hooks/store-rules.ts` and S6 imports it) and `useStoreOffer` derives from it with 13's exact rules (`pricing` first, identifier only when `pricing` is absent; `none` with no annual package). S6 fills its package map from the same query function F4 calls (`fetchOfferings` returns `{ snapshot, packages }`). `storeOfferOf`'s check takes 13's cases |
| 10 | must fix | §4.5 `FullScreenFrame` item 1, the host's replacement rule | `night` calls `setNight(true)` on mount and `setNight(false)` on unmount. When `LetterReturn` (night) replaces `ProgramMoment` (night), the new frame mounts first and the old one unmounts when the entrance ends, so its cleanup turns the ground and the status bar to day under a night screen | §4.5 "When one screen replaces another the new one rises over the old, which is unmounted when the entrance ends"; `stage.tsx` `setNight` is a plain setter | Count night frames: a module or context counter; a frame increments on mount and decrements on unmount, and `setNight(count > 0)` follows the count. A check is not possible here; say it in the hand-back and walk moment to letter in task 12 |
| 11 | should fix | §4.10 opening paragraph | "Database errors pass through as thrown" with no refetch. With two devices, the stale device's write fails on a rule (`GP002` out of order, `GP003` wrong action after a swap elsewhere, `GP004` day full, `GP001` run no longer active, `GP103` swap on a done slot) and its screen stays on the stale card until the next foreground, so the same tap fails again | `utils/supabase/api/errors.ts` `DB_ERROR`; M §3.3, §3.5 triggers | Every loop action, on any thrown error other than `SandboxError` and `LoopError`: `await queryClient.invalidateQueries({ queryKey: ['db'] })`, then `bumpClock()`, then rethrow the original error. A `repeat` that F1 resolves never throws, so nothing changes for a retried write |
| 12 | should fix | §4.10 `swap` result | `left: perProgram - swaps made` is ambiguous about the swap just made. Counted before the insert it reads 2 after the first swap, and S1 shows `swap.leftOne` only while `left > 0` and the count | D §8.4 "shows the replacement in Waiting with '1 swap left in this program'"; `07-today.md` line 269 | `left = perProgram - (swapsBefore + 1)`, where `swapsBefore` is the run's swap count read before the insert; or the count after the awaited swaps refetch. Say which and add it to the action table |
| 13 | should fix | §5.7 `completeOnboardingSteps`; §12 risk 9 | Two holes. (a) `onboarded: true, activeRun: false` (an existing account that finished a program) is not given; the natural reading gives `enrol`, which writes answers over the existing account and tries a run `canStart` may refuse. (b) Risk 9 calls "onboarded with no run" unreachable, but the migration drops `user_programs` and keeps `onboarding_completed_at`, so every account made before it reaches home on `no-program`, where `openProgram()` is a no-op and nothing leads anywhere | `20261205000001_v1_revision.sql` section 3 (`drop table … user_programs`) and section 4 (profiles kept) | (a) `completeOnboardingSteps`: `onboarded` with any run that is not abandoned gives `[]`; add the case. (b) `scene` is `home` only when the profile is onboarded **and** a run that is not abandoned exists; an onboarded profile with no run goes to `onboarding`, and `completeOnboardingSteps({ onboarded: true, anyRun: false })` gives `['answers', 'enrol', 'stamp']` with the baseline left out when one stands (the patch already does that). Rewrite risk 9 to say so |
| 14 | should fix | §4.1 scene, §4.7 | A session whose profile row is gone (`fetchProfile` returns null: the account was deleted on the other device and the access token has not expired) reads as not onboarded: the user is put in onboarding on a dead session, and every write fails with `PGRST116`. Two devices and delete account both reach it | `utils/supabase/api/profile.ts` (null only when no row exists); F1 "After `deleteAccount`, sign out locally" | When the profile query succeeds with `null` for a session: `supabase.auth.signOut({ scope: 'local' })`, then the same local teardown as `useSignOut` (without the analytics event). Route to onboarding only after that |
| 15 | should fix | §5.1 `planPaywall` `gate`, `reminder`; §4.8 `useStoreOffer` | The variant is fixed in `full` when the paywall opens, with `launch` from `useStoreOffer()`. While offerings are still loading `launch` is false, so a launch-period user gets `standard` for that showing (S6 draws the header from the variant) | `utils/loop/paywall.ts` `paywallVariant`; 13 §4.2 header row | Store the trigger in `full` beside the variant, and let the host pass `variant = paywallVariant({ trigger, launch: store.launch, firstSeenOn, key })` recomputed while `store.status === 'loading'`, frozen once it is `ready` or `none`. The stamp decision stays at open |
| 16 | should fix | §4.3, §5.1 `NavFacts.sheetOpen` | No source for `sheetOpen`. `NavProvider` wraps `Stage`, so it is outside `StageCtx` and `useModalOpen()` there is always false; a region sheet (swap, done tile) open on Today would not stop the soft offer | §4.1 "NavProvider wraps Stage"; `stage.tsx` `useModalOverlay` reads `StageCtx` | `planPaywall('soft')` takes `sheetOpen` from its caller: `SoftOfferHost` (in the overlay, inside the stage) calls `nav.openPaywall('soft')` only when `useModalOpen()` is false, and `NavFacts.sheetOpen` is `doneAction !== null || clockSetting !== null`. Say both |
| 17 | should fix | §4.13 `Scenario`, `FixtureSpec` | A scenario can change only `FixtureSpec` fields. The three slices checked need data the spec cannot express: 07 needs a day row's `remindAt` and `oneMore`, a swap row on slot 2, a note and a feedback on a completion, an action's `feedbackType` and the next action's intensity; 11 needs `baseline: null`; 14 needs "program 7, program 2 in history" (the `second` field always enrols the first of the ranking). `render()` gets no access to the built fixture or the content, so a slice cannot build its own | `07-today.md` §8 table; `11-me.md` §8 (`me · no scores`); `14-letter-and-ending.md` §8 (`next-program · nothing left that fits`) | Add `edit?: (f: Fixture, c: FixtureContent) => Fixture` and `content?: (c: FixtureContent) => FixtureContent` to `Scenario`, applied after `buildFixture` (content first, then the fixture) by `ui-capture`; export `useFixture(): Fixture | null` from `fixture-provider.tsx`. With these no slice edits the shell for its stills |
| 18 | should fix | §9 tasks 1, 6, 7 | Two orderings do not end green. Task 1 creates every stub, but the stubs for `LetterWrite` (`useLetter().skip`), `ProgramMoment` (acknowledge), `LetterReturn` (`markOpened`) and `NextProgramRegion` (`useEnrol`, `useNextOffer`) call hooks made in tasks 8 and 9. §5.9 puts a `planPaywall('gate')` case in `fixtures.check.mjs` (task 6), but `nav-rules.ts` is task 7 | §4.14 stub table; §5.9 last sentences | Task 1's four ending stubs call their callback only; task 9 gives them the chained bodies of §4.14 (and says so). Move the `paywallSeenDaysAgo: 3` case to `nav-rules.check.mjs` in task 7 |
| 19 | should fix | §4.3 `handleNotification` | A tap only pans and may raise a paywall; it leaves the shell's two sheets open, and a region sheet stays open behind a raised paywall when the camera is already on Today. The lab's `tapNote` closes every sheet first | lab `HANDS.tapNote` (`u.sheet = null; u.pending = null`) | For any plan other than `drop` and `hold`, clear `doneAction` and `clockSetting` before acting. Region sheets close by A1 edit 2 only when the camera moves; say in §11 that a sheet already on Today stays under the paywall |
| 20 | should fix | §4.4 amendment A1, edit 1 | The edit gives the region form **no** screen-reader isolation on either platform, not only Android. `accessibilityViewIsModal` on the sheet's panel hides only the panel's siblings (the scrim); the region's content is a sibling of the sheet's root `KeyboardAvoidingView`, so VoiceOver reaches it too. Today the `modals` counter supplies both `accessibilityElementsHidden` (iOS) and `importantForAccessibility` (Android) on the world | `sheet.tsx` lines 158 to 185; `stage.tsx` lines 640 to 646 | Keep edit 1, and in `sheet.tsx` also put `accessibilityViewIsModal` on the `KeyboardAvoidingView` root when the sheet is in a region, with the rule (in §4.4 and the hand-back) that a region sheet is rendered as the last child of the screen's root view. For Android, give `Region` a content wrapper whose `importantForAccessibility` is `no-hide-descendants` while its own region modal count is above zero, and render region sheets into a slot beside that wrapper (a small per-region portal). If that is too much for wave 2, say in §11 and A1 that the region form has no isolation on either platform |
| 21 | note | §4.5, §4.3 `purchased()` | A letter sealed in the purchase that follows an `upgrade` at the end of a run is opened at once: `resume()` calls `openEnding()`, which sees `sealed && !opened` and raises `LetterReturn` with the letter just written. The lab does the same (`HANDS.seal` then `resume` then `toEnd`); D §11.5 says it opens "at the next action 20 the user reaches". Only reachable by finishing a run with no purchase (no key, or the store failing open) | lab `HANDS.buy`, `HANDS.seal`, `resume`; D §11.5 | Owner's call. The changeable default that matches D: `letter.sealed` is `sealedLetterAt !== null && sealedLetterAt < run.completedAt` |
| 22 | note | §4.12 `useSignOut` | F1's `signOut()` calls `supabase.auth.signOut()` with the default scope, which is `global` in supabase-js v2: signing out on one phone revokes the other device's session | `utils/supabase/api/auth.ts` `signOut` | For S3b (owner of `auth.ts`): `signOut({ scope: 'local' })` unless signing out everywhere is wanted. Flag it in the hand-back |
| 23 | note | §4.14 stub table, §6 row "10 A" | `signInWithApple` and `signInWithGoogle` already exist in `auth.ts` (returning the session data or null) and A §6.6 says "the two id-token calls exist". The spec both keeps "what exists" and lists them as stubs that reject | `utils/supabase/api/auth.ts` lines 14 and 36 | Keep the two existing functions as they are; stub only the seven that do not exist. S3b rewrites all of them |
| 24 | note | §3, §7 `components/tab-bar.tsx` E | `TabBar` already sets `testID={\`tab-${tab.id}\`}`, so `tab-today` and `tab-profile` exist | `components/tab-bar.tsx` line 48 | Drop the edit from §7 |
| 25 | note | §4.11 `useEnrol` step 2 | The new state is saved before `planEnrolment` runs, so a refused start (locked, already done) has already changed the profile. D §12: "The state answered is saved when a program is started, not before" | D §12 | Save the state after `planEnrolment` returns `insert` and before `insertRun` |
| 26 | note | §4.10 | No in-flight guard: a double tap on Did it runs two inserts (the second resolves as a repeat) and tracks `action_completed` twice | `insertCompletion` repeat path | One in-flight flag per action in `useLoopActions`; a call while it runs returns the running promise |
| 27 | note | §4.10 `swap` | "If today's row is not Waiting it is put back" also reopens a Closed day. M §4.2 and D §8.4 name only an Active card | M §4.2 "A swap on an Active card resets state to waiting" | Reset only when the row's state is `active` |
| 28 | note | §4.14 `guestFromFixture` | The guest door works against whatever Supabase URL the dev build has, including the hosted project | §12 risk 10 | Show the guest door only when `EXPO_PUBLIC_SUPABASE_URL` is a loopback or LAN address, as the seeded door already is |

### What was checked and holds

- **Calls into `utils/loop`.** `dayKey(now, settings, enrolledOn)`, `resolveAccess`, `today({ run, days, key, access })`,
  `position` with `target` and `earlier`, `scores` with `steps` and `completedPrimaries`, `programEndStep` with
  `letter` and `completedIds`, `paywallVariant` with `firstSeenOn` and `key`, `softOfferDue`, `softOfferWindow`,
  `sequenceAnchor`, `afterPurchase`, `letterOk`, `swapTarget(entry, ids)`, `beatOf`, `canStart` (pass the
  **count** of completed runs as `priorRuns`), `notificationOpens`, `nextPrograms`, `programReason`, `hiddenEmail`:
  every required input of 03's "As built" is named, except the two points in findings 1 and 3.
- **Calls into `utils/supabase/api`.** Every function and key the spec names exists with that name and shape:
  `fetchProfile`, `updateProfile`, `fetchRuns`, `insertRun` (retry-safe), `fetchCompletions`, `insertCompletion`
  (retry-safe), `updateCompletion`, `fetchDays`, `upsertDay` (requires `slot`, which every day write passes),
  `fetchSwaps`, `insertSwap` (retry-safe), `fetchPendingEvents`, `acknowledgeEvents`, `deleteAccount`, `dbErrorKind`,
  and the five query keys. F4 never calls `emailInUse`, so `GP301` is S3b's; `dbErrorKind` already maps it.
- **Email confirmations on.** A claimed guest is anonymous with `new_email`; `accountOf` makes it `via: 'email'`,
  unconfirmed, and `useCompleteOnboarding` lets it through (only a bare guest is refused), which matches 10's
  `sessionKind`. The seeded door signs in confirmed users.
- **`useLoop` against M §4.** The run in hand, history, settings, day key with both floors, Today's derivation,
  the One more today and swap row rewrites, scores with the bonus and abandoned runs counted, `startScores`: right
  once finding 1 is applied. Writes are not optimistic (D §8.3), so no rollback is needed there; settings are
  optimistic with rollback. The day rolls over within a minute while open and at once on foreground; a new key
  needs no refetch because every day row of the run is cached.
- **Cold start.** No session: onboarding. Guest mid-onboarding: onboarding (resume is S3a's). Claimed guest or
  account with a run: home. Run ended: home on `complete`, the moment replayed (finding 6). Signed out: the app
  reloads into onboarding. The gaps are findings 4, 8, 13 and 14. No loop found once those are applied.
- **Paywall routing.** Never opened by the shell at action 6 (07 risk 2 and the lab agree); purchase and restore
  go through `purchased()`; the ending follows the lab's `toEnd`; the stamps follow M §3.1 and the lab's
  `openPaywall` (gate stamps today, reminder stamps the anchor, soft and finished stamp nothing on that column).
- **Entitlements.** No price anywhere in F4. No key: open, `source: 'open'`, the mirror silent, locked states from
  the dev override. Store unreachable with nothing cached: open (M §4.7); with cached customer info, that info.
  Reinstall: `logIn(userId)` brings the entitlement back. A bare guest cannot reach a paywall (no run before
  linking), and a claimed guest keeps its user id when the email is confirmed, so its purchase follows.
- **Sign-out and delete.** The reload clears the query cache and in-memory state; `nukeLocalDatabase` clears the
  SQLite answers and the analysis cache; `clearLocal` the user's marks; S5's `clearDeviceNotifications` its list
  and schedule; the RevenueCat log-out and analytics reset run on the signed-out start. Delete clears nothing when
  the RPC fails and signs out locally after it succeeds, as F1 asks.
- **Fixtures.** The fourteen fixtures were walked through the lab's day arithmetic by hand; each gives the view
  §4.13's table names (for example `finished`: the 20th completion on 20 December, the clock to 21 December 10:15,
  then the next morning plus 60 minutes, 22 December 10:00, `complete`).

### Amendment A1: do the two kit edits work, and are they safe

- **Edit 1 (`stage.tsx`).** Correct and safe for every current caller: `Sheet` is the only user of
  `useModalOverlay` in the tree, and `RegionIdCtx` is provided only by `Region`, so overlay sheets, the full-screen
  host and the dev panel keep hiding the world. `useModalOpen()` belongs in `StageCtx` as state beside `modals`.
  It removes all screen-reader isolation from region sheets on both platforms (finding 20), which the spec
  under-states.
- **Edit 2 (`sheet.tsx`).** Workable: `controller.region` changes when a move starts (`go` calls `setRegion` at
  once), so the close runs as the pan begins and the dismissal plays while the region leaves. Two things to state:
  read the region through `useOptionalStage()` (null in the gallery, where nothing closes), and make the HUD cover
  and the modal count follow `mounted && (regionId === null || controller.region === regionId)`, so a `locked`
  sheet whose owner ignores the `onClose` (a save in flight) does not keep the tab bar hidden after the camera has
  gone. No current caller is affected: no sheet is rendered inside a region in the tree today.

## Across the spec

- Three contract clashes for the reconciler, one line each: the store-offer query shared with 13 (finding 9);
  10's `enrolPlan` never calling `useCompleteOnboarding` for a run without a stamp (finding 8); 13 rewriting
  `hooks/use-store.ts` to hold `useStoreOffer` while 06 places it in `hooks/use-store-offer.ts`.
- One pattern to carry into the hand-back for every wave 3 slice: anything that decides after an `await` reads
  the query cache, not a value captured at render (finding 5). S1's pull of the next card after a purchase
  (07 §4.10b) has the same exposure.

## Re-review of the revision

Scope: `git diff a8c070a..HEAD -- docs/superpowers/specs/2026-12-05-v1-app-build-06-shell.md` (commit
`d138279`), against the Rulings (`2026-12-05-v1-app-build-contract-amendments.md` §0 and §4) and the
built F1, F2 and F3 code. Only what changed was read.

**Verdict: ready.**

| # | Finding | Status | Where |
| --- | --- | --- | --- |
| 1 | Completions scoped to the run and sorted by slot | Fixed | §4.9 "Field by field", §5.2 `toLoopRun`, §5.3 (the two-run check case) |
| 2 | A sequence shorter than 20 | Fixed | §4.9 `status`, §5.3 `contentError`, §4.13 (`buildFixture` throws), §5.9 |
| 3 | `recent` oldest first, `.line` taken | Fixed | §4.10 `didIt` (also the eight pools named against F3's `Copy`, `noRepeat` floored at 1) |
| 4 | Gate 3 unmounting the stage when a session appears | Fixed | §4.1 gate 3 (mount latch) and the paragraph under it |
| 5 | Decisions after an `await` on stale render facts | Fixed | §4.3 "Facts" (`readFacts`), §4.9 `readLoop`, §4.8 `readEntitlements` |
| 6 | Replay and `openEnding` before events load | Fixed | §4.3 "The ending" and "Milestone replay", §5.1 `planReplay` and `eventsReady` |
| 7 | `purchaserReady` on a failed log-in and on a user change | Fixed | §4.7 auth context |
| 8 | A run with no stamp held in onboarding | Fixed, as ruled (§4.5): the scene follows `anyRun`, the shell heals the stamp, and S3b's `enrolPlan` now sends it through `enrol` | §4.1 "Scene", "The stamp, healed"; §4.11 |
| 9 | The offerings query shared with S6 | Fixed, as ruled (§4.2): F4 owns it and caches the SDK's object; 13's `launch` and `none` rules | §4.8, §5.4 |
| 10 | Night ground switched off between two night screens | Fixed | §4.5 item 1 (`night-count.ts`), §10 walk |
| 11 | Refresh after a refused write | Fixed | §4.10 rules list |
| 12 | `swap().left` | Fixed | §4.10 `swap` |
| 13 | Onboarded with or without a run; pre-migration accounts | Fixed, as ruled | §4.1, §4.11 step 2, §5.7 case 7, §12 risk 9 |
| 14 | A session whose profile row is gone | Fixed | §4.1 "A dead session" |
| 15 | Variant frozen while offerings load | Fixed | §4.3 (`trigger`, kept `firstSeenOn` and `key`), §4.5 "The paywall's variant" |
| 16 | Source of `sheetOpen` | Fixed | §4.3 "The soft offer and sheets", §4.6 |
| 17 | Scenarios cannot edit fixture data | Fixed | §4.13 `Scenario.content`, `.edit`, `useFixture`; content seeded under F3's keys |
| 18 | Task order (chained stubs, the `planPaywall` case) | Fixed | §4.14 stubs paragraph, §9 tasks 1, 7, 9, §5.1 check cases |
| 19 | A notification tap leaving the shell's sheets open | Fixed | §4.3 "Notifications"; the region-sheet remainder is in §11 |
| 20 | Region-sheet screen-reader isolation | Fixed as ruled (A1 (c) on iOS; Android left to the device pass, no `region.tsx` edit) | §4.4, §11 |

Notes 21 to 28 are all taken (21 as `LETTER_WAITS_FOR_NEXT_END`, risk 6; 22 as risk 14 for S3b).

**Checked against the built code.** Every F3 name the revision uses exists as written:
`copyQueryKey`, `programsQueryKey`, `actionsQueryKey`, `sequencesQueryKey(id)`, `appConfigQueryKey`,
`onboardingQueryKey`, `fetchSequences`, `ContentError` (`utils/sanity/normalise.ts`),
`retryUnlessContent` (`utils/sanity/retry.ts`), `COPY_FALLBACK` in `constants/copy/generated.ts`
(no imports, so a check can load it by relative path), `AppConfig`, `ScoreSteps`,
`OnboardingContent`, `ProgramSequence`. F3's hooks cache the normalised objects under those keys,
so the sandbox's seeding matches what the hooks read. `Copy.today.celebrationLines` holds exactly
the eight `string[]` pools plus `noRepeatWithin` and `programEndStats`, as §4.10 says. The F1 and
F2 calls are unchanged from the first review. The revision matches Rulings §4.1 to §4.6 point for
point, and §0.2's drawers.

**No new contradiction.** One note, no fix needed: the dead-session path (§4.1) runs `useSignOut`'s
local teardown, which does not reload or delete the SQLite answers, so a deleted account's
onboarding answers can seed the next onboarding on that device. If that is unwanted, end the path
with `nukeLocalDatabase(db)` as sign-out does.
