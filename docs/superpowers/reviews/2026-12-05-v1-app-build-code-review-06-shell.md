---
name: v1-app-build-code-review-06-shell
description: Code review of slice F4 Shell as merged into feat/v1-app (f076572 and before), against 06, the contract amendments §0 and §4, and architecture §3 and §6.6. Spec compliance passes; four important defects in the full-screen back handling, the nav's view of the home scene, the loop actions' in-flight guard and the app-config gate send a fix round back.
---

# v1 app build: code review, F4 Shell

Spec compliance: pass
Quality: changes needed

Read against 06 (including its "As built"), amendments §0 and §4, Arch §3 and §6.6, the F1 migration
`20261205000001_v1_revision.sql` and F2's `utils/loop/**`. Line numbers are on `feat/v1-app` at
`70f46c7`. I ran every F4 check (`nav-rules` 24, `derive-loop` 9, `adapt` 10, `adapt-zone` 2,
`fixtures` 19, `onboarding-patch` 7, `enrol-plan` 8, `store-rules` 9, `account-of` 6, `next-offer-of` 6,
`sandbox-client` 5): all pass. I did not run typecheck, lint, Metro or a simulator.

**Contracts.** Every export of A §6.6 as the Rulings leave it is there, with the ruled shapes:
`FullScreen` with `trigger`, `AppNav`, `NavIntent`, `useAppNav`, `FullScreenFrame`, `useStillness`,
`Loop` and `Run` (completions scoped and sorted, `history[n].swaps` `[]`), `LoopActions` and
`DidItResult`, `LoopError` with the eight reasons, `useEntitlements` with `source`,
`customerInfoQueryKey`, `storeOfferingsQuery`/`storeOfferingsQueryKey`/`StoreOfferings`/`useStoreOffer`,
`useSettings`, `useAccount`/`Account`/`UserLike`/`accountOf`, `useLetter`, `useMilestones`,
`NextOffer` with a required `status`, `OnboardingResult`, `useCompleteOnboarding`, `useEnrol`,
`useSignOut`, `useDeleteAccount`, `useNow`, `toShape`, `utils/local/today.ts`, `useProfile`, `useRuns`,
`AuthContext`, `Scenario`/`fixture`/`FixtureName`/`FixtureSpec`/`FixtureContent`/`useFixture`. All 22
stub files exist with the §6.6 export and the §4.14 body; `ProgramScreenProps.showOthers` and
`ClockSettingSheet.initial` are the granted additions; `SignInFlow` takes `registerBack`. `useEnrol`
resolving `RunRow` is assignable to the `Promise<void>` contract. No `hooks/use-store.ts`.
`react-native-purchases` is imported only by `utils/revenuecat.ts`.

**Ownership.** The stat touches only §7's paths, the 22 stubs and the spec's "As built". The foreign
edits keep every exported signature: `stage.tsx` adds `useModalOpen` and two context fields,
`sheet.tsx` adds edits (a) to (c) with `SheetProps` unchanged, `auth.ts` adds the seven stubs and
`AuthOutcome` and leaves `signOut`, `signInWithApple`, `signInWithGoogle` alone. `app/_layout.tsx`
was not edited because it already calls `configureRevenueCat()`.

**Checks.** They assert real behaviour and would fail if their rule broke: `nav-rules` builds its
facts from the fixtures through `deriveLoop`, covers each trigger opening and each closed reason, the
nine notification types against three users, and the replay waiting on unread events;
`onboarding-patch` names #42/#51 and "120 years" and each guard's removal fails its case;
`derive-loop` holds the 20 + 2 two-run case and the 19-long sequence; `sandbox-client` reads the
sources so a renamed key fails it. What the checks cannot reach is React timing, which is where the
findings below sit.

## Findings

| # | Severity | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `components/shell/full-screen-host.tsx` 55 to 59; `full-screen-frame.tsx` 63 to 70 | The host's back swallow is registered in a `useEffect` on `[up]`. React runs a commit's passive effects child first, so on the commit that raises the first screen, the frame's (or the screen's own) `BackHandler` registers **before** the host's. RN calls back handlers last-registered first (`BackHandler.android.js` line 30), so the host's `() => true` runs first and the screen's handler never does. The spec's premise "a screen's own handler, registered later, wins" holds only for a screen that replaces another (when `up` is already true). | Android: Today, tap "Continue my program" at action 6, the `gate` paywall rises. Hardware back does nothing; only the close icon closes it. The same for `LetterWrite`, and for any handler S6 or S7 register in their own components. Over a replacement (moment then letter) it works, so the defect looks intermittent. | Register the swallow in `useLayoutEffect` (all layout effects of a commit run before any passive effect, so the host is always registered first and every screen's handler after it). Keep `[up]` as the dependency. |
| 2 | important | `components/shell/nav.tsx` 397 to 400 (and 248, 295, 408); `nav-rules.ts` 102 | `m.current.home` is written in the provider's `useEffect`. `NavProvider` is the ancestor of the stage, the HUD overlay and every region, so in the commit where home appears (the camera cut off `wizard`) every child's mount effect runs while `m.current.home` is still `false`. Any decision taken there reads `home: false`: `planNotification` returns `drop` (not `hold`), `planPaywall` and `openEnding` return closed. | S5 (12 §4.5) reads `getLastNotificationResponse()` on host mount, de-duplicates by `tapId` and drains when `loop.status === 'ready'`. On a cold start from a tapped notification where the loop's queries are already cached (gate 3 waited for the profile and runs; `MilestoneReplay` keeps the rest live), the host mounts in the home commit, drains at once, and `handleNotification` drops the tap: the user lands on Today and the tap is lost, never held. The same lag makes `MilestoneReplay`'s first `replay()` a no-op when events are already cached, delaying the unplayed moment until the next clock tick (up to a minute). | Write the ref in a `useLayoutEffect` (parent layout effects still run before any child passive effect), and retry the held tap from there. Or drop the ref and derive `home` inside `readFacts()` from `here() !== 'wizard'` plus the cached runs. Add a note to 12's builder that taps must not be drained from a layout effect. |
| 3 | important | `hooks/use-loop-actions.ts` 56 to 64, used at 140, 243, 253 | `once(name)` is keyed by the action's name only, so a second call **with different arguments** while the first is in flight gets the first call's promise and its own write is dropped silently. That is right for `didIt`, `onIt`, `oneMore`, `swap` (no arguments that matter), and wrong for `saveFeedback(id, f)`, `saveNote(id, n)` and `remind(at)`. | S1's Feedback: the user taps "Smiled", then "Talked" 200 ms later. The second call resolves with the first's promise; the completions refetch puts "Smiled" back on screen, or S1 shows "Talked" while the row holds "Smiled". The same for two quick note saves and for changing a reminder time twice. | Key the guard by the arguments for these three (`saveFeedback:${id}:${f}`, `saveNote:${id}:${n}`, `remind:${at}`), or serialise them (chain the next call on the running promise) so the last value always lands. Keep name-only keys for the other five. |
| 4 | important | `components/shell/app-shell.tsx` 75 | Gate 2 renders the error screen on `config.isError \|\| !config.data`. In react-query v5 a failed **background** refetch sets `isError` while keeping `data`. The app config is stale after 5 minutes (`utils/query-client.ts`), and every new `useAppConfig` observer (each `useLoop` caller mounting, the dev readout, `useNextOffer`) refetches it. Once the stage has mounted this unmounts the whole stage. | A user offline for more than 5 minutes opens a sheet or screen whose component calls `useLoop`: the refetch fails after its retries, and the app is replaced by the generic error screen, losing the camera, any open sheet, the nav's state and the hand-off. A CMS publish that makes `fetchAppConfig` throw `ContentError` does the same to every user in the app, and Retry cannot recover until the CMS is fixed, although the cached config was good. | Gate on data, not on status: `if (!config.data) return config.isError ? <ErrorState/> : null`. A refetch error with data in hand leaves the stage alone (the loop already treats `failed` as "errored with no data"). |
| 5 | minor | `components/shell/nav.tsx` 331 to 340 | The ending's `start` step has no in-flight guard. Today's button calls `openEnding()` again while the first `enrolProgram` is writing. | A double tap starts two enrolments; both plan `insert` on fresh runs, the second hits `user_programs_one_active` (23505) and is tracked as `program_start_failed`. No harm to data, but a false failure event. | Keep a `starting` flag in `m.current` (as `purchasing` is) and return while it is set. |
| 6 | minor | `hooks/use-complete-onboarding.ts` 30 to 83 | No single-flight. Two overlapping calls both read "no run", both write the answers (the second is refused by the baseline trigger, `GP201`) and the loser's `failHandOff()` releases the winner's hold while it is still enrolling. | A double tap on the account step that S3b does not guard: the scene can flip home before `onComplete()`, without `fresh`, and the user sees an error on a step they have left. | Return the running promise for a second call, as `useLoopActions` does. |
| 7 | minor | `utils/local/dev-overrides.ts` 32 to 33; `hooks/use-sign-out.ts` 16 | `localTeardown` sets the in-memory offset to 0, but the door's offset and entitlement override are persisted in `kv` and reloaded by `load()` after `nukeLocalDatabase` reloads the app. Dev builds only. | Door into `finished`, sign out from the panel: the app reloads with the fixture's clock offset and `premium` override still applied to the next user, which will confuse the wave 4 walk. | In `localTeardown`, under `__DEV__`, reset the override store (`setDevClockOffset(0)`, `setDevEntitlements('store')`), or have the door's offsets live in memory only. |
| 8 | minor | `components/shell/full-screen-frame.tsx` 52 to 55 | Suspicion, not traced on a device. The night effect depends on `stage.setNight`, a method of the controller object `useStageController` rebuilds when its state changes (`region`, `leaving`, `arrivals`). Each rebuild runs the cleanup (count to 0, `setNight(false)`) then the setup (count to 1, `setNight(true)`). | The ending's `choose` step pans to `next` while the moment is leaving; each arrival rebuilds the controller and can flick the night ground for a frame. | Depend on `night` only and read `setNight` through a ref updated each render. |
| 9 | minor | `hooks/use-entitlements.ts` 58 to 62; `hooks/use-store-offer.ts` 27; `components/dev/sandbox-client.ts` 38 to 42 | The sandbox's "queries never fetch" rests on `staleTime: Infinity`, but hooks that pass an explicit `enabled` override the client's `enabled: false`. The customer-info and offerings queries are not seeded, so with a RevenueCat key every gallery scenario calls RevenueCat; any refetch or invalidation inside a scenario reaches Supabase with the developer's session. Harmless today (the overrides answer first). | A slice's scenario whose component invalidates `['db']` replaces the seeded rows with what RLS returns for `fixture-user` (nothing), and the scenario empties itself. | Seed `customerInfoQueryKey` and `storeOfferingsQueryKey` with null, and give the sandbox a `queryFn` default that rejects (`queryFn: () => Promise.reject(new SandboxError())`) so nothing can fetch. Add that case to `sandbox-client.check.mjs`. |
| 10 | minor | `hooks/use-next-offer.ts` 34 to 41; `components/scenes/home-scene.tsx` 66 to 68 | `NextProgramRegion` is mounted for the app's life, on both scenes, and `useNextOffer` fetches the sequences of every program not completed. S7's real region calls the same hook. | Every launch, including a guest in onboarding, makes up to eight Sanity sequence requests (again every 5 minutes on remount) for a screen the user sees once per program. | Fetch the sequences only when the offer can be shown: `enabled` while `loop.run?.status === 'completed'` or the caller passes a state (the paywall's `upgrade` and the `next` region). |
| 11 | minor | `components/shell/nav.tsx` 152, 206 to 215 | `replaySpent` and the session marks (`momentSeen`, `letterOpened`) are per launch, not per user. A user switch without a reload (S3b's sign-in at step 8 replacing a guest, the dev door) keeps them. | Dev door from a home user into `finished` patched `momentSeen: false`: the replay is already spent and the moment does not play at launch (Today's button still opens it). In production the only switch happens in onboarding, where nothing was marked. | Reset the three when `userId` changes (key `NavProvider` on `userId`, or clear them in an effect on it). |

### The four points the builder asked about

- **The dev door** (`dev-door.ts`). Traced against F1's triggers and policies: runs are inserted
  oldest first and run 1's twentieth completion closes it (the trigger), so run 2's insert passes
  `user_programs_one_active` and `user_programs_once`; completions go in slot order, one per day
  except the `oneMore` day's second, which the fixture marks `pulledForward` (GP002, GP004 and GP005
  hold); `updateCompletion` touches only `feedback` and `note` (GP010 holds); the baseline is written
  once to a fresh guest's null column (GP201 holds); events are acknowledged except the ones the
  fixture keeps; `acknowledgeEvents([])` makes no call. The writes happen after the runs query has
  read empty, so the scene stays on onboarding until the final invalidation. I found nothing that
  should fail, but it has never run, and the fixture's feedback values come from the live CMS copy
  (they must match the `feedback` check constraint). Finding 7 is its only defect.
- **The hold and the replay** (`nav.tsx` 352 to 402, 405 to 424, 531 to 541). The hold watches the
  query cache, releases before it replays, drops after 10 s, and keeps one tap; it is sound apart
  from finding 2, which also delays the replay. `MilestoneReplay` calling `useLoop()` is a fair fix
  for the stubs; it re-renders each minute and its effect re-runs each render, which `replaySpent`
  makes cheap. The hidden coupling is that `readLoop` is ready only while some component observes
  the days and swaps queries (gc after 5 minutes otherwise): keep `MilestoneReplay` mounted after
  S1 lands, and say so in its comment.
- **`useNextOffer`'s defaults** (`thriving`, level scores). Both arise only with no profile answer or
  no baseline, and with no run the loop is not ready, so the hook returns `loading` before the
  defaults are read. No finding beyond 10.
- **`useEnrol` resolving the new run.** Sound: `existing` returns the active run of that program
  (the plan only says `existing` when it is there), `insert` returns `insertRun`'s row after the runs
  refetch. It is assignable to the `Promise<void>` contract.

## Could not verify without a device

- Finding 1's back behaviour, and the back order generally: `HomeBack`, the host's swallow, the
  frame, open sheets and S6's own handlers.
- Finding 2's cold-start tap, which depends on when S5's host drains.
- The region form of a sheet: VoiceOver staying inside on iOS with `accessibilityViewIsModal` on the
  root, TalkBack escaping on Android, the sheet closing when the camera leaves, and the tab bar not
  staying hidden after a locked sheet's camera leaves.
- The full screen's rise, a replacement rising over the screen below, the bare `over` form, the
  night ground held from the moment to the letter (on stubs `StubLabel` paints canvas over it) and
  finding 8's possible flicker.
- The dev door against the local stack, the stage not unmounting when the guest appears, and the
  `locked` fixture turning into a card under the entitlement override.
- Real customer info: the listener, `logIn` offline at launch, the mirror's write, a purchase
  refetching `customerInfoQueryKey` before `afterPurchase` decides.
- The clock driver at the morning boundary with the app open, and foreground's `refreshSession()`.
- Sign out and delete reloading cleanly, and the dead-session path.

## Re-review of fix round 1

Fix diff `f076572..36eef6b` (merged at `2591328`), read against the eleven findings above. I ran
`in-flight.check.mjs` (4 pass) and `sandbox-client.check.mjs` (7 pass), and a scratch script against
`createGuard` for the case in row 3.

Spec compliance: pass
Quality: approved

| # | Verdict | What I checked |
| --- | --- | --- |
| 1 | fixed | `full-screen-host.tsx` registers the swallow in `useLayoutEffect` on `[up]`. Every layout effect of a commit runs before any passive one, so on the commit that raises the first screen the host is registered before the frame's (passive) handler and the frame's wins. A screen that registers its own handler from a layout effect would still lose on the first commit; none does, and the comment says to use a passive effect. |
| 2 | fixed | `m.current.home` and `handleRef` are written in the provider's layout effects, which run before any child's passive effect, so S5's drain on host mount and `MilestoneReplay`'s first `replay()` read `home: true` in the commit where home appears. The remaining limit (a child must not decide from its own layout effect) is stated in the code and in "As built". S5's builder should be told: 12 §4.5's drain must stay in a passive effect. |
| 3 | partly fixed | `createGuard().inOrder` serialises each lane, so "Smiled" then "Talked" writes both, in order, and the last lands (checked). **New defect, minor:** a call shares any running call with the same arguments, not only the lane's latest. Smiled, Talked, Smiled in quick succession: the third call returns the first's promise while Talked is queued behind it, so the rows end on "Talked" while the user's last choice was "Smiled". My script gives `written: ['smiled', 'talked']`, with the third promise identical to the first. The same holds for a note edited A, B, A, or a reminder time changed back. Fix: share only when the running call with those arguments is the lane's tail (keep the tail's key beside it in `tails`); otherwise queue a new call. Add the A, B, A case to `in-flight.check.mjs`. `didIt`, `onIt`, `notToday`, `oneMore` and `swap` keep the name-only `once`. |
| 4 | fixed | Gate 2 is now `!config.data`, with the error state only when `isError`; a refetch error with data keeps the stage. Gate 3 uses the same rule for profile and runs, which only matters before the latch and is correct there. |
| 5 | fixed | `m.current.starting` guards the `start` step and is cleared in `finally`, after either outcome. |
| 6 | fixed | A module-level `running` promise makes `useCompleteOnboarding` single-flight. It is cleared in `finally`, so a failed call can be retried. A second call while one runs gets the first's result even if its `result` differs; that is the double-tap case it is meant for, and S3b's button disables while pending anyway. |
| 7 | fixed | Under `__DEV__`, `localTeardown` calls `setDevClockOffset(0)` and `setDevEntitlements('store')`, which also rewrite the `kv` mirror, so the reload starts clean. The dead-session and delete paths share it. |
| 8 | fixed | The hold depends on `[night, onStage]` and calls `setNight` through a ref updated in a passive effect declared before it, so it reads the current controller. A camera move no longer releases and retakes the count. |
| 9 | fixed | `defaultQueryOptions` is wrapped so every query (observers, `useQueries`, `fetchQuery`, `prefetchQuery`) gets `enabled: false` and a rejecting `queryFn`, overriding the hook's own options. `pending()` and `failed()` skip the wrap through a synchronous `building` flag (`fetchQuery` takes its options synchronously, so the flag is set for the whole read). The two store queries are seeded with null. The check holds a hook that passes `enabled: true` and `staleTime: 0`, an invalidation of `['db']`, a full refetch and a `fetchQuery`, with nothing fetched and the seed intact. |
| 10 | fixed | The sequence queries are `enabled` only when the caller names a state or the run in hand is completed; otherwise the hook returns `status: 'loading'` with empty lists and fetches nothing. In a fixture it still reads `o.cannotStart`. The consumers are unaffected: S6 reads it only for `upgrade`, where the run is completed, and S7's region is on camera only after a completed run or with `chosen` set. Worth one line in 06's contract table: with an active run and no state, `loading` means "not asked", not "on its way". |
| 11 | fixed | `replaySpent`, `momentSeen` and `letterOpened` live in the nav's ref with a `user` field, and a layout effect on `userId` clears them when the user changes. |

**Contract.** No exported name, prop or hook return shape that a feature slice compiles against
changed. `useNextOffer`, `useLoopActions`, `useCompleteOnboarding` and `FullScreenFrame` keep their
signatures. The new exports are internal: `createGuard` (`hooks/loop/in-flight.ts`), `SANDBOX_FETCH`,
and the `customerInfo` and `offerings` fields of `SANDBOX_KEYS`.

**Introduced by the fixes.** One minor defect, row 3's A, B, A case. Nothing else.

**Notes outside the fix round.** None new.
