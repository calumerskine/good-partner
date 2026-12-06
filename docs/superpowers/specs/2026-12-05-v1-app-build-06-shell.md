---
name: v1-app-build-06-shell
description: Build spec for slice F4 Shell (wave 2) of the v1 app build, revised after its review and the contract rulings. The one stage and its two scenes, the navigation API of architecture §6.6 as a routing table over pure rules, the full-screen host and frame, the two hosting forms for sheets and screens and how they are proven on stubs, every hook and mutation (useLoop, useLoopActions, entitlements, the store offer, settings, account, letter, milestones, next offer, enrol, complete onboarding, sign out, delete), the adapters between database instants and the rules' wall-clock times, the fixtures and the sandboxed gallery, the dev door and dev panel, the analytics event list, and every stub file the feature slices replace. Read before building F4, and before any wave 3 slice compiles against the shell.
---

# v1 app build 06: the shell (F4)

5 December 2026, revised the same day from the shell review and the contract amendments. Wave 2,
alone, cut from `feat/v1-app` after D0, F1, F2, F3 and F5 have merged. Worktree
`.claude/worktrees/v1-shell`, branch `feat/v1-shell`, commit scope `shell`. "A" is the
architecture (`2026-12-05-v1-app-build-00-architecture.md`), "D" the design, "M" the data model,
`NN §x` a sibling build spec, "Rulings" the file `2026-12-05-v1-app-build-contract-amendments.md`,
which wins over this spec wherever they differ. Paths are under `good-partner/src/` unless they
start elsewhere.

## 1. Goal and scope

When F4 is done:

- `app/index.tsx` renders one stage with two scenes. A user with no session or no run is on the
  onboarding scene (a stub). A user with a run is on the home scene: Today, the program screen and
  Me as stub regions, the tab bar, and every full screen reachable.
- A §6.6 exists as ruled, all of it: `useAppNav`, `FullScreenFrame`, `useStillness`, every hook and
  mutation real, and every stub file with its final export, so each wave 3 slice replaces files and
  never edits the shell.
- A fixture exists for each named state of A §10, a check proves each one, and the gallery renders
  one stub scenario per slice from them in a sandboxed query client.
- On a dev build a door signs in a seeded user or makes a guest from a fixture, and a panel drives
  the camera, the full screens, the loop, the clock and the entitlements.
- `npm run typecheck`, `npm run lint`, `npm run check`: zero errors, zero warnings.

Out of scope: anything a region, sheet or full screen draws (S1 to S7); the rules (`utils/loop`,
F2); rows and SQL (F1); content and copy (F3); parts (F5); the purchase itself, packages and prices
(S6); scheduling notifications (S5); auth calls and the deep link (S3b).

## 2. Sources

Precedence: the Rulings, then the owner's feedback rounds ("As built" first), then D and M, then
the lab, then the old app. For F4: D §7 (guest, link first, enrol second, the existing account
wins), §8.2 and §8.3, §10 (what a tap opens), §11 (access, variants, when the paywall shows, the
letter once), §12 (the order after action 20), §13; M §3, §4.1, §4.2, §4.4, §4.5, §4.7;
traceability §3 (the two bugs); round 3 §5 and round 4 (the soft offer).

Lab, `docs/design/ledge/v1-revision-lab.js`: `run` and `HANDS` (routing), `openPaywall`,
`closeOffer`, `HANDS.buy`, `resume`, `toEnd`, `startNext`, `tapNote`, `softReady`, `phoneHtml`
(which chrome a full screen covers), `softLayer`; the fixture builders `newSim`, `scenario`,
`finished`, `second`, `returning`, `unpaid`, `lastAction`, `withLetter`, `meMid`; `START`. Styles
in `ledge.css`: `screenUp`, `.r1over`, `.r1dim`.

Built code this spec fits exactly: `utils/loop/**` (F2: types from `utils/loop/types.ts`, each rule
from its own module), `utils/supabase/api/**` (F1: row types in `api/rows.ts`, `DB_ERROR`,
`dbErrorKind`), `utils/sanity/api/**` with their query keys, `constants/copy` (`Copy`,
`COPY_FALLBACK`), `hooks/use-{copy,programs,actions,sequences,app-config,onboarding-content}.ts`
(F3).

## 3. What exists

Old files, read with `git show master:good-partner/src/<path>`:

| Old file | Kept | Cut |
| --- | --- | --- |
| `app/index.tsx` | `AppShell`'s gates; `AppStage`: one controller, the `fresh` latch, the layout-effect cut when the scene flips, the HUD following the camera | Retake, the trial gate, `useAccess`, `useReminder` |
| `components/scenes/home-scene.tsx` | The four regions, the tab bar calling `snap()` then `go(t, { kind: 'pan', ...Motion.camera.tabPan })`, tabs away on `next`, Android back, sheets hosted in the HUD overlay | The celebration host, check-in, the paywall gate, the three old sheets, `BoardBack` |
| `contexts/auth-context.tsx` | `onAuthStateChange`, RevenueCat log-in and log-out, `identify`, `resetAnalytics` | The profile fetch and `refreshProfile` (the profile is a query), `queryClient.clear()` |
| `hooks/use-subscription.ts`, `hooks/use-access.ts`, `utils/revenuecat.ts` | The customer-info listener, "no key means unconfigured", the entitlement id from env | `useIsPremium`, the trial, purchase and restore (S6) |
| `hooks/use-sign-out.ts` (in the tree) | Track, flush, sign out, `nukeLocalDatabase(db)` (it reloads the app) | Nothing |
| `utils/supabase/api/onboarding.ts`, `components/onboarding/wizard.tsx` `handleComplete` | Nothing. Read for the bug path only (§4.11) | All |
| `utils/local/last-dealt.ts` | The pattern: synchronous `expo-sqlite/kv-store`, every call in try and catch | The keys |
| `components/dev/capture-fixtures.ts`, `capture-scenarios.tsx` | The scenario shape, the gallery's test ids | The data |

In the tree and used as they are: `components/stage/**` (`Stage`, `Region`, `useStageController`,
`StageHud`, `useCoverHud`, `useModalOverlay`, `useHudInsets`, `HUD_ROW`, `RegionIdCtx`,
`useOptionalStage`), `components/sheet.tsx`, `components/state-view.tsx`, `components/tab-bar.tsx`
(F4's; it already sets `testID="tab-today"` and `tab-profile`), `components/dev/{ui-capture,
capture-client,time-scale}.tsx`, `components/dev/spike/**`, `utils/analytics/{index,redact}.ts`,
`utils/query-client.ts` (`queryClient`), `utils/sqlite/client.ts` (`DB_NAME`, `migrateDbIfNeeded`,
`nukeLocalDatabase`), `hooks/use-onboarding-state.ts` (untouched), `app/_layout.tsx` (providers
kept), `constants/motion.ts`, the parts `IconButton`, `Button`, `ThemedText`, `Spinner`. New code
reads chrome copy through `useCopy().chrome`, never `useChrome()` (Rulings §0.1).

## 4. What is built

### 4.1 The shell (`components/shell/app-shell.tsx`, `app/index.tsx`)

`app/index.tsx` renders `<AppShell />`. `app/_layout.tsx` keeps its providers and calls
`configureRevenueCat()` once (§4.8). Gates in `AppShell`, every hook above the first return:

| # | Condition | Renders |
| --- | --- | --- |
| 1 | `useAuth().isLoading`, or `useAppConfig()` loading | `null` (the splash overlay holds) |
| 2 | App config error or no data | `StateView kind="error"` centred on canvas: `Copy.chrome.genericErrorState.heading` and `.body`, action `Copy.chrome.retryCta` calling `refetch()` |
| 3 | **Only until `AppStage` has mounted once** (a `useRef` latch): a session whose profile or runs query has no data yet | `null`. Either query failed: the same `StateView`, retry refetches both |
| 4 | Dev build and the gallery is open | `UiCapture` |
| 5 | Otherwise | `AppStage` |

After the latch a session that appears or changes (the guest made at Results, a sign-in at step 8,
the dev door) never unmounts the stage: gate 3 no longer applies, and a profile or runs error is
the scene's to show.

`AppStage` holds one `useStageController(scene === 'home' ? 'today' : 'wizard')`, calls
`useOnboardingScene` and `useHomeScene` on every render, and passes `<Stage>` the HUD of the scene
the camera is on (`controller.region === 'wizard'` picks onboarding's), with the shell's own overlay
(§4.5's host on home; the dev panel on both) appended to that HUD's `overlay`. Both scenes' regions
are children of the one `Stage`. `NavProvider` (§4.3) wraps `Stage`. `useAuthLink()` (S3b), the
clock driver (§4.7), the entitlements mirror (§4.8) and the milestone replay (§4.3) are mounted
here once.

**Scene** (Rulings §4.5). `anyRun` is `runs.some(r => r.status !== 'abandoned')`, from
`useRuns()` (`hooks/use-profile.ts`: `useQuery` on `runsQueryKey(userId)` over `fetchRuns`). The
target is `home` when there is a session, `anyRun`, and no hand-off is held; otherwise
`onboarding`. With no session the scene is `onboarding` at once. With a session whose profile or
runs query has no data yet, the scene stays what it last was. An onboarded profile with no run
(every account made before the migration, which dropped the runs) is in onboarding. On a scene
change a layout effect cuts the camera (ported from master's `AppStage`): `controller.snap()`, a cut
to `today` or `wizard`, and `controller.setNight(false)` on arriving home.

**The stamp, healed.** When `anyRun`, the profile has data, `onboardingCompletedAt` is null and no
hand-off is held, the shell writes `updateProfile({ onboardingCompletedAt })` in the background,
once per user per launch, sets the returned row into the cache, and ignores a failure.

**A dead session.** When the profile query succeeds with `null` for a session (the account was
deleted on another device): `supabase.auth.signOut({ scope: 'local' })`, then `useSignOut`'s local
teardown without its analytics event (§4.12).

**Hand-off** (`components/shell/hand-off.ts`, a module store read with `useSyncExternalStore`):
`useCompleteOnboarding` calls `beginHandOff()` when it starts and `failHandOff()` if it rejects.
While held the scene stays `onboarding` although a run now exists. `onComplete()` (called by the
onboarding scene when the user leaves it, 09) releases the hold and sets `fresh = true` in the same
update. `HAND_OFF_RELEASE_MS` (2000) after the mutation resolves with no `onComplete()` the hold
releases itself the same way. A user who is never held (an account with a run signing in inside
onboarding) flips on the runs query, `fresh` stays false, and a late `onComplete()` is ignored.
`fresh` is passed to `TodayRegion` and cleared by its `onArrived()`.

**Foreground.** On `AppState` `active`: `bumpClock()`; invalidate `['db']` and `['revenuecat']`;
and when `useAccount()` is `via: 'email'` and not `confirmed`, `supabase.auth.refreshSession()`
(a failure is ignored), so a link confirmed in another app shows on Me.

**Dev chips** (dev builds, top right under the safe area, above everything): "UI" (kept:
`testID="open-ui-capture"`, label "Open UI capture"), "Dev" (`testID="open-dev-panel"`), and
`DevTimeScaleButton`. The shell draws them on both scenes, so the door never depends on the
onboarding scene.

### 4.2 The home scene (`components/scenes/home-scene.tsx`)

`useHomeScene(o: { controller: StageController; fresh: boolean; onArrived(): void }): { hud: StageHud; regions: ReactNode }`.

| Region | Renders | Notes |
| --- | --- | --- |
| `today` | `<TodayRegion fresh onArrived />` | Kept |
| `board` | `<ProgramRegion />` | Kept. The shell draws no back icon here; the live form draws its own |
| `profile` | `<MeRegion />` | Kept |
| `next` | `<NextProgramRegion />` | Draws its own close, calling `nav.goToday()` |

On a dev build each kept region also holds `<RegionSheetProbe id />` as the last child of the
`Region` (§4.14).

HUD: `tabs` is `<TabBar active={region === 'profile' ? 'profile' : 'today'} onChange labels />`,
labels `Copy.chrome.todayTabLabel` and `Copy.chrome.profileTabLabel`, `onChange` calling
`nav.goToday()` or `nav.goMe()` (on `board` the Today tab is the active one and pressing it pans
back). `tabsAway` on `next`. No `top`, no `footer`: each region draws its own. The tab bar is not
drawn under a full screen (the host covers the HUD).

`overlay`, in this order (later is above): `<NotificationsHost />`, `<SoftOfferHost />`,
`<DoneActionSheet target={nav.doneAction} onClose />`, `<ClockSettingSheet which={nav.clockSetting}
onClose />`, `<FullScreenHost />`. The two sheets are mounted once here, outside the regions, so
Today and the program screen share them; their state is private to the nav.

Android back: the shell's one `BackHandler` for the four home regions, by `planBack` (§5.1).
`board` calls `closeProgram()`; `next` and `profile` call `goToday()`; `today` lets the system act.
No region registers its own. A full screen and an open sheet handle back themselves and win, being
registered later.

### 4.3 Navigation (`components/shell/nav.tsx`, `nav-rules.ts`)

```ts
export type FullScreen = { screen: 'paywall'; variant: PaywallVariant; presentation: 'full' | 'over'
  trigger: PaywallTrigger }                              // `trigger` added by the Rulings §4.2
  | { screen: 'letterWrite' } | { screen: 'moment'; runId: string } | { screen: 'letterReturn' }
```

`AppNav` is A §6.6's. `NavProvider` holds `{ full, doneAction, clockSetting, intent, held }` in
state; `region` is the controller's. Camera moves are always `controller.snap()` then
`controller.go(to, { kind: 'pan', ...Motion.camera.tabPan })`.

**Facts.** Every decision is taken on `NavFacts` (§5.1) built by one function, `readFacts()`, from
the query cache and the clock: `readLoop(queryClient, userId)` (§4.9), `readEntitlements` and the
store offer through `storeOfferOf` (§4.8), the cached profile, runs and pending events, and
`nowDate()`. Nothing is taken from a value captured at render: `purchased()` and `closeLetter()`
decide after an `await`, when the render's values are stale (a just-bought upgrade would otherwise
reopen the paywall). `ready` below means the home scene is mounted and the loop is ready.

| Method | Does nothing when | Otherwise |
| --- | --- | --- |
| `goToday()`, `goMe()` | A full screen is up | Clears `doneAction` and `clockSetting`; pans if the camera is elsewhere |
| `openProgram()` | A full screen is up, the camera is not on `today`, or there is no run | Pans to `board` |
| `closeProgram()` | The camera is not on `board` | Pans to `today` |
| `openPaywall(trigger)` | `planPaywall` says closed (§5.1) | Writes the stamp the plan names (below), sets `full = { screen: 'paywall', variant, presentation, trigger }`, tracks `paywall_viewed` |
| `closePaywall()` | `full` is not the paywall | `full = null`; tracks `paywall_dismissed`. The camera stays where it was |
| `purchased()` | `full` is not the paywall, or a call is already running | Awaits a refetch of `customerInfoQueryKey` (a failure is ignored: the listener delivers). Then, on fresh facts, `afterPurchase({ letterAsked })`: `letter` sets `full = { screen: 'letterWrite' }`; `today` runs `resume()` |
| `closeLetter()` | `full` is not `letterWrite` | `resume()` |
| `openEnding()` | Not `ready`, or the run in hand is not `completed` | The step of `programEndStep` (below) |
| `openDoneAction(target)`, `openClockSetting(which)` | A full screen is up | Sets the sheet's state; its `onClose` clears it |
| `handleNotification(type, action?)` | `planNotification` says drop | Below |
| `consumeIntent()` | | `intent = null` |

`resume()` (internal): `full = null`; then, on fresh facts, if the run in hand is `completed`,
`openEnding()`; else pan to `today` if the camera is elsewhere. **The shell never calls `oneMore`**
(pulling the next card after a purchase is S1's, 07 §4.10b) and **never opens the paywall by
itself** at action 6: only a caller's `openPaywall`, a notification tap, or the `upgrade` step do.
A deferred purchase that lands with no paywall up opens no letter in this build (Rulings §4.5).

**The soft offer and sheets.** The nav is outside the stage, so it cannot see a region sheet.
`NavFacts.sheetOpen` is `doneAction !== null || clockSetting !== null`. Region sheets are kept out
by the caller: `SoftOfferHost` (inside the stage) fires only on `useStillness`, which is false
while `useModalOpen()` is true (§4.6).

**Stamps.** `softOfferSeenAt` is `nowDate().toISOString()`, written when the soft offer rises.
`paywallFirstSeenAt` is written only when null: for `gate`, today's loop key; for `reminder`, the
day the lock began (`sequenceAnchor`'s key). A day key crosses the timestamp column as local noon
of that day (`stampForKey`) and is read back by calendar date (`keyOfStamp`, §5.2), so the variant
rule compares day keys whatever the morning time. A stamp patches the cached profile at once and
is written with `updateProfile` in the background; a failed write is retried once after 5 s and
tracked as `stamp_failed`, and never blocks the screen. The nav keeps the `firstSeenOn` and `key`
it opened with beside `full`, for the host (§4.5).

**The ending.** `openEnding()` reads fresh facts. While the events query has no data it sets
`full = null` and stops (the `pending` outcome: the moment is never skipped on unread events).
Otherwise `programEndStep({ momentSeen, letter: { sealed, opened }, entitlements, completedIds })`:

| Input | Value |
| --- | --- |
| `momentSeen` | No pending `program_complete` names the run, or `ProgramMoment`'s `onContinue` has fired for it this session |
| `letter.sealed` | `sealedLetterAt !== null` and the letter was sealed before this run completed (`sealedLetterAt < run.completedAt`): a letter written in a purchase made at the end waits for the next action 20 (D §11.5). One line, `LETTER_WAITS_FOR_NEXT_END`, restores the lab's form |
| `letter.opened` | `sealedLetterOpenedAt` is set, or `LetterReturn`'s `onContinue` has fired this session |
| `completedIds` | The program ids of completed runs |

The two "this session" marks mean a failed acknowledgement or write cannot trap the user in a loop.

| Step | The shell does |
| --- | --- |
| `moment` | `full = { screen: 'moment', runId }`. `ProgramMoment`'s `onContinue` calls `openEnding()` again |
| `letter` | `full = { screen: 'letterReturn' }`. Its `onContinue` calls `openEnding()` again |
| `pending` | `full = null`. Today rests on the finished program; its button calls `openEnding()` again |
| `choose` | `full = null`, pan to `next` |
| `upgrade` | `openPaywall('finished')`, replacing the screen that is up |
| `start` | `full = null`, `enrol({ programId })`, then pan to `today`. A failed enrolment is tracked and leaves the finished state |

**Notifications.** `planNotification` (§5.1). `hold`: the call is kept (one slot, the latest wins)
and replayed on fresh facts when the loop is ready and, for a type that opens a paywall,
entitlements have loaded; it is dropped after 10 s. For any other plan than `drop` and `hold` the
nav first clears `doneAction` and `clockSetting` (the lab's `tapNote` closes every sheet), then, in
order: `notToday` calls `actions.notToday('notification')` with no change of region or screen; `go`
pans to `today`; `intent` sets `{ kind: 'didIt' }`; `paywall` calls `openPaywall` with that
trigger. Tracks `notification_opened`. This is 12 §6's reading of the lab's `tapNote`.

**Milestone replay.** `planReplay` (§5.1), run when home is ready **and the events query has
succeeded**, and marked spent for the launch only after it has decided on loaded events: a pending
`program_complete` for the run in hand, with that run `completed` and no full screen up, calls
`openEnding()` (the moment plays); a pending event of either type for a run that is not the one in
hand is acknowledged silently. `stage_complete` for the run in hand is S1's to acknowledge.

**Analytics.** `screen_viewed` on each change of `region` and of `full.screen`.

### 4.4 The two hosting forms, and their proof

| Form | Where it lives | Who uses it |
| --- | --- | --- |
| Overlay | The HUD's `overlay` layer: outside the camera, above the world, under the HUD (which the host or sheet covers with `useCoverHud`) | Full screens; the shell's two sheets; the notification ask sheet; the dev panel |
| Region | A `Sheet` rendered as a direct child of its `Region`, after the screen's `ScreenShell`, never inside scroll content (Rulings §0.2) | Every other sheet of S1, S2, S4, S7 |

The region form fails as the kit stands: `Sheet` calls `useModalOverlay`, and `Stage` then hides
the whole world from the screen reader (`stage.tsx` line 643), which hides the sheet with it. Three
edits to two frozen files fix that, every signature kept (Rulings §4.1 A1):

1. `components/stage/stage.tsx`: `useModalOverlay(open)` called under a `RegionIdCtx` counts in a
   second counter that does not hide the world. A new export `useModalOpen(): boolean`, held in
   `StageCtx`, is true while either counter is above zero (false with no stage). The world is
   hidden only by overlay modals.
2. `components/sheet.tsx`: (a) a sheet inside a region calls `onClose()` when it is open and the
   camera's region stops being its own; (b) its HUD cover and modal count follow
   `mounted && (regionId === null || controller.region === regionId)`, the region read through
   `useOptionalStage()` (null in the gallery, where nothing closes), so a `locked` sheet whose owner
   ignores `onClose` does not keep the tab bar hidden after the camera has gone; (c) in a region
   its root `KeyboardAvoidingView` carries `accessibilityViewIsModal`.

No edit to `region.tsx`. Android has no screen-reader isolation for a region sheet in this build
(§11); if TalkBack escapes, wave 4 moves region sheets to an overlay portal behind the same props.

Proof on stubs, with no feature built: the overlay form by `FullScreenHost` raising each stub
screen and by the shell's two stub sheets (real `Sheet`s); the region form by `RegionSheetProbe`, a
dev-only `Sheet` inside each kept region opened from the dev panel. Task 12 walks both.

### 4.5 The full-screen host and frame

`components/shell/full-screen-host.tsx`, in the home scene's overlay, renders `nav.full`. The host
draws no frame: each screen draws itself in `FullScreenFrame` (Rulings §0.2).

| `full.screen` | Renders | Wired |
| --- | --- | --- |
| `paywall` | `<PaywallScreen variant presentation onClose onPurchased />` | `nav.closePaywall`, `nav.purchased` |
| `letterWrite` | `<LetterWrite onDone />` | `nav.closeLetter` |
| `moment` | `<ProgramMoment runId onContinue />` | `nav.openEnding` (and marks the moment seen this session) |
| `letterReturn` | `<LetterReturn onContinue />` | `nav.openEnding` (and marks the letter opened this session) |

**The paywall's variant.** `full.variant` is fixed at open with the store's `launch` of that
moment. When it is `launch` or `standard` and `useStoreOffer().status` is `loading`, the host
passes `paywallVariant({ trigger, launch: store.launch, firstSeenOn, key })` recomputed with the
nav's kept `firstSeenOn` and `key`, and freezes the value once the status is `ready` or `none`. The
stamp decision stays at open.

While any screen is up the host calls `useCoverHud(true)` and `useModalOverlay(true)` and registers
a `BackHandler` that swallows back (a screen's own handler, registered later, wins).

Motion (`components/shell/motion.ts`: `FULL_SCREEN = { rise: 36, inMs: 320, outMs: Motion.duration.sheetOut }`),
for `presentation: 'full'` and the three other screens: entering, opacity 0 to 1 and translateY
`rise` to 0 over `inMs`, `Motion.easing.out`; leaving, the reverse over `outMs`, `Motion.easing.in`,
unmounted when it ends. When one screen replaces another the new one rises over the old, which is
unmounted when the entrance ends. Reduce Motion: opacity only, `Motion.reduce.fade`.
**`presentation: 'over'` is drawn bare**: the host mounts `PaywallScreen` in an absolute-fill
`box-none` view with no ground or motion, and unmounts it the moment `full` changes; the screen
draws its scrim, panel and both motions and calls `onClose` after its exit.

`components/shell/full-screen-frame.tsx`, `FullScreenFrame`, top to bottom:

1. Root: `flex-1`, `accessibilityViewIsModal`, ground `bg-canvas dark:bg-canvas-dark`. With
   `night`: the stage's night ground colour in both themes. **Night is counted**
   (`components/shell/night-count.ts`): a night frame increments a module counter on mount and
   decrements it on unmount, and `useOptionalStage()?.setNight(count > 0)` follows the count, so
   the ground and status bar stay night while `LetterReturn` replaces `ProgramMoment`.
2. Only when `onClose` is given: a row `HUD_ROW` high under the top inset holding an `IconButton`
   (close icon, label `Copy.chrome.closeCta`, `testID="full-screen-close"`) at the left edge, and a
   `BackHandler` calling `onClose`. Without it the content starts 16 under the top inset.
3. `children` in a `flex-1` box. The child brings its own scroll view.
4. `footer` when given: pinned, `px-5 pt-3.5`, bottom padding `max(insets.bottom, 22)`, the frame's
   ground. The frame avoids the keyboard as `sheet.tsx` does (`padding` on iOS).

Under a screen reader, focus moves to the close button, else to the content box, when the frame
mounts (as `sheet.tsx` does for its panel). The frame works with no stage (the gallery).

### 4.6 `useStillness` (`components/shell/use-stillness.ts`)

The shell wraps the stage in a view whose `onTouchStart` calls `noteTouch()`
(`components/shell/touch.ts`, a module store). `useStillness(ms, armed)` is true once `ms` has
passed with no touch, counted from the latest of: `armed` turning true, the last touch, the last
sheet closing, the keyboard hiding. It is false while `armed` is false, while `useModalOpen()` is
true, and while the keyboard is up. One timeout, cleared on every restart. It is called inside the
stage (the overlay), where `useModalOpen()` resolves.

### 4.7 The clock, the session, the profile

**`utils/local/clock.ts`**: `nowDate(): Date` (the real time plus the dev offset), `bumpClock()`,
`subscribeClock(fn)`, `readWall(): WallMs` (the reading taken at the last bump, stable between
bumps), `setDevOffset(ms)`. All F4 code reads time through it; nothing else calls `Date.now()`.
The driver in the shell bumps on foreground, at each minute boundary, and after every loop action.
**`useNow()`** (`hooks/use-now.ts`) is `useSyncExternalStore(subscribeClock, readWall)`, or the
fixture's clock inside a fixture. So `loop.now` and `loop.key` are re-read within a minute of the
morning boundary and at once on foreground.

**`contexts/auth-context.tsx`** exports `AuthContext` and provides `{ session, user, userId,
isLoading, purchaserReady }`. On a change of user id (including a guest replaced by an existing
account), in this order: `purchaserReady = false`; remove the `['db']` and `['revenuecat']`
queries; `logInPurchaser(userId).catch(() => null).finally(() => purchaserReady = true)`;
`identify(userId)`. A failed log-in (offline at launch) therefore still enables the entitlements
query, which reads the SDK's cached customer, and the query never runs under the previous user's
id. On no session: remove the same queries, `logOutPurchaser()`, `resetAnalytics()`. Content
queries (`['sanity']`) are never cleared.

**`hooks/use-profile.ts`**: `useProfile()` (`useQuery` on `profileQueryKey(userId)` over
`fetchProfile`, `enabled: !!userId`) and `useRuns()` (the same over `runsQueryKey`, `fetchRuns`).
**`useAccount()`** (`hooks/use-account.ts`) is `accountOf(AuthContext.user)` (§5.5) and re-exports
`Account`.

**`utils/local/`**: `kv.ts` (`getItem`, `setItem`, `removeItem` over `expo-sqlite/kv-store`,
synchronous, each in try and catch, a failure reading as null); `today.ts`, synchronous:
`getDealtMark(userId: string, runId: string): string | null`, `setDealtMark(userId, runId, mark:
string): void`, `hasSeenNotToday(userId: string): boolean`, `markNotTodaySeen(userId: string):
void`; `dev-overrides.ts` (§4.14); `clear.ts` `clearLocal(userId)` removing every key of that user.

### 4.8 Entitlements and the store offer

**`utils/revenuecat.ts`** is the only file that imports `react-native-purchases`:
`isRevenueCatConfigured`; `configureRevenueCat()` (configure, then
`Purchases.addCustomerInfoUpdateListener(info => queryClient.setQueryData(customerInfoQueryKey, info))`);
`logInPurchaser(userId)` (`Purchases.logIn`, seeding the cache with the returned info),
`logOutPurchaser()` (only when the purchaser is not anonymous), `fetchCustomerInfo()`, and

```ts
export type StoreOfferings = PurchasesOfferings                    // the SDK's own object, unmapped
export function fetchOfferings(): Promise<StoreOfferings | null>   // null with no key
```

Each is a no-op resolving null with no key. **Keys** (`hooks/query-keys.ts`):
`customerInfoQueryKey = ['revenuecat', 'customer-info']`, `storeOfferingsQueryKey =
['revenuecat', 'offerings']`.

**`useEntitlements()`** returns `Entitlements & { managementUrl: string | null; source: 'store' |
'open' | 'override' }`, by this precedence. `readEntitlements(queryClient)` in the same file
applies rows 2 to 6 outside React, for `readFacts()` and `readLoop`.

| # | Case | Value |
| --- | --- | --- |
| 1 | Inside a fixture | The fixture's, `source: 'override'` |
| 2 | Dev build with an override other than `store` | §4.14's, `source: 'override'` |
| 3 | No RevenueCat key | `{ loading: false, premium: true, programs: [], everPurchased: false }`, `source: 'open'` (M §4.7) |
| 4 | Query loading (enabled once `purchaserReady`) | `{ loading: true, premium: false, programs: [], everPurchased: false }`, `source: 'store'` |
| 5 | Query failed with nothing cached | As 3 |
| 6 | Customer info in hand | `entitlementsOf(info)` (§5.4), `source: 'store'` |

The mirror, mounted in the shell: when `source` is `store`, not loading, and
`profile.subscriptionStatus` differs from `premium || programs.length > 0 ? 'paid' : 'free'`, it
writes the new value with `updateProfile`, once per change, failure ignored.

**The store offer: one query, one owner, one shape** (Rulings §4.2). F4 owns the query; S6 reads it
and declares no key and no fetcher. The cache under `storeOfferingsQueryKey` holds what
`Purchases.getOfferings()` returned and nothing else.

```ts
// hooks/use-store-offer.ts
export const storeOfferingsQuery   // queryOptions({ queryKey: storeOfferingsQueryKey, queryFn: fetchOfferings,
                                   //   enabled: isRevenueCatConfigured, staleTime: 5 min, retry: 1 })
export type StoreOffer = { status: 'loading' | 'ready' | 'none'; launch: boolean
  launchEnds: DayKey | null; headline: string | null; offeringId: string | null }
export function useStoreOffer(): StoreOffer
```

Inside a fixture it returns the fixture's. Else `status` is `none` with no key or a failed fetch,
`loading` while the query is pending, and otherwise `storeOfferOf(data)` (§5.4). The shell reads
`launch`; S5 reads `launch` and `launchEnds`; S6 reads all of it and the cached object for its
packages. `hooks/use-store.ts` is S6's file and F4 creates nothing there.

### 4.9 `useLoop` (`hooks/use-loop.ts`, `hooks/loop/derive-loop.ts`, `hooks/loop/adapt.ts`)

Queries read, all through F1's and F3's fetchers and keys:

| Query | Key | Needed for `ready` |
| --- | --- | --- |
| Profile | `profileQueryKey(userId)` | Yes |
| Runs | `runsQueryKey(userId)` | Yes |
| Completions (every run, by `completed_at`) | `completionsQueryKey(userId)` | Yes |
| Days, swaps of the run in hand | `daysQueryKey(runId)`, `swapsQueryKey(runId)` | Yes when there is a run |
| Programs, actions, app config | F3's `usePrograms`, `useActions`, `useAppConfig` | Yes |
| Copy | `useCopy()` (never loading) | |
| Entitlements | §4.8 | No: while loading they reach the rules as `pending` |

`status` is `loading` with no user id or while a needed query has no data; `error` when one has
failed with no data, **or when the run in hand's `sequence.length !== 20`** (a content error:
`today()` is never called on it); else `ready`. F3's content hooks throw `ContentError` on bad or
missing content (they never return an empty list, and never retry that error), so the `error`
state is the only guard needed; the screen's retry refetches. `useLoop` reads no sequence document
(the run's 20 ids are frozen), so a program whose sequences are unusable never fails the loop. While not ready the other fields hold `run: null`,
`history: []`, `row` Waiting, `view: { kind: 'pending' }`, nulls, and the real `now`, `key`,
`settings`, `entitlements`. The hook is `deriveLoop(inputs)` (§5.3) over the query data, `useNow()`
and `useEntitlements()`. **`readLoop(queryClient, userId)`**, exported from `use-loop.ts`, builds
the same inputs from `queryClient.getQueryData`, `nowDate()` and `readEntitlements`, and returns
`Omit<Loop, 'status'> & { ready: boolean }`: the nav and the loop actions decide on it.

Field by field: the **run in hand** is the `active` run, else the latest `completed`, else null
(`abandoned` is ignored); `history` is the completed runs before it, oldest first, with `swaps: []`.
**Each run's `completions` are that run's own (`c.runId === run.id`), sorted by slot**, for the run
in hand and each history run, before `toLoopRun` and before they are put on `Run.completions`
(`fetchCompletions` returns every run's, by time; F2's `today()` counts and indexes the array).
`settings` is `toSettings(profile, defaults)` with the defaults from
`Copy.today.notifications.morningDefault` and `.eveningDefault`. `key = dayKey(now, settings,
run?.enrolledOn ?? null)`. `row` is today's day row through `toDayRows`, else Waiting. `access(slot)`
is `resolveAccess({ slot, programId: run.programId, entitlements })`. `view = today({ run:
toLoopRun(...), days, key, access })`. `position` is F2's with `target:
Copy.today.position.weeklyTarget` and `earlier` the history's completions; null with no run.
`program` is the CMS program of `run.programId`. `action(slot)` is `actions[run.sequence[slot - 1]]`
or null (an id the CMS lacks keeps its slot as a placeholder in the rules). `baseline` is
`profile.baselineScores`. `scores` is F2's `scores` over every completion of every run, `steps`
from the app config's `scoreSteps`, `completedPrimaries` the primary dimension of each completed
run's program. `startScores` is the same over the history only (the scores before this run's first
completion). Both are null while the baseline is null.

### 4.10 `useLoopActions` (`hooks/use-loop-actions.ts`)

Each action: reads `readLoop` when called (never a stale render); throws `LoopError(reason)` when
its precondition fails; writes through F1; sets the returned row into the cache; awaits the listed
refetches; calls `bumpClock()`. Nothing is optimistic. Rules for all eight:

- **One in flight per action.** A call while the same action runs returns the running promise (a
  double tap on Did it makes one insert and one event).
- **A thrown database error** (anything but `LoopError` and `SandboxError`): `await
  queryClient.invalidateQueries({ queryKey: ['db'] })`, `bumpClock()`, then rethrow the original
  error, so a device made stale by another device catches up and the same tap does not fail twice.
  Callers read `dbErrorKind`. **No error signs the user out**, `denied` included (`42501` also
  covers a row-security refusal).
- Inside a fixture every action rejects with `SandboxError` (`hooks/overrides.ts`) before any call.
- Day writes are `upsertDay({ runId, dayKey: key, slot, ... })`; fields not passed are kept by F1.

| Action | Precondition (else `LoopError`) | Write | Refetch |
| --- | --- | --- | --- |
| `onIt(o)` | A card (`no-card`) | Day: `state: 'active'`, `onItAt: wallToInstant(now)`, `remindAt: wallToInstant(o.remindAt)` or null. Tracks `on_it` | Days |
| `remind(at)` | An Active card | Day: `remindAt`. Tracks `reminder_set` | Days |
| `notToday(by)` | A Waiting or Active card | Day: `state: 'closed'`, `remindAt: null`, `closedBy: by ?? 'user'`. Tracks `not_today` | Days |
| `didIt()` | A card | Below | Completions, runs, days; events when a milestone landed |
| `saveFeedback(id, f)` | | `updateCompletion(id, { feedback: f })`. Tracks `feedback_given` | Completions |
| `saveNote(id, n)` | Trimmed length at most `Copy.today.feedback.noteLimit` (`too-long`) | `updateCompletion(id, { note })`, trimmed, empty as null. Tracks `note_saved` | Completions |
| `oneMore()` | A Done view with `canOneMore` and not `opensPaywall` (`no-more`) | Day: `slot: view.nextSlot`, `state: 'waiting'`, `oneMore: true`, `remindAt: null`, `onItAt: null`. Tracks `one_more_pulled` | Days |
| `swap(reason)` | A card; the slot not yet swapped (`already-swapped`); swaps made under `Copy.today.swap.perProgram` (`no-swaps-left`); a target exists (`no-swap-target`) | Below | Runs, swaps, days |

**`didIt`.** The line is `celebrationLine({ slot, carried: view.carried, action, pools, recent,
noRepeat, pick }).line`, with: `pools` the eight `string[]` members of
`Copy.today.celebrationLines` (`everyDay`, `reaction`, `feeling`, `vulnerable`, `firstAction`,
`stageEnd`, `programEnd`, `backAfterGap`; the section also holds `noRepeatWithin` and
`programEndStats`, which are not pools); `recent` the stored non-empty `celebrationLine`s of every
completion of every run, ordered by `completedAt` then slot, **oldest first, newest last**, cut to
the last `noRepeat`; `noRepeat: Math.max(1, noRepeatWithin)`; `pick` uniform random. Then
`insertCompletion({ runId, slot, actionId: run.sequence[slot - 1], dimension: the action's, dayKey:
key, pulledForward: view.pulled, celebrationLine: line })`. The result's `line` is
`completion.celebrationLine ?? line` (a repeat keeps the stored one), `milestone` is `'program'` at
slot 20, `'stage'` at 5, 10 and 15, else null, `beat` is `beatOf({ oneMore: view.pulled })`. At a
milestone the events refetch is awaited before the promise resolves, so `useMilestones().pending`
holds the event when S1 or the shell looks. Tracks `action_completed`, and `stage_completed` or
`program_completed`; a failure tracks `action_complete_failed`.

**`swap`.** Reads the program's sequences with `queryClient.fetchQuery({ queryKey:
sequencesQueryKey(run.programId), queryFn: () => fetchSequences(run.programId), retry:
retryUnlessContent })` (`utils/sanity/retry`). A `ContentError` there (the program has no usable
sequence) rejects with `LoopError('content')`, which S1 shows as its content error with retry; it
never fails the screen. It takes the entry of `run.profile` at the slot, `swapTarget({ backup, alternate }, run.sequence)`, then
`insertSwap({ runId, slot, originalActionId, replacementActionId, kind, reason, programId,
profile })` (the trigger rewrites the sequence but not the day row). **Only when today's row is
`active`** it is reset: `state: 'waiting'`, `remindAt: null`, `onItAt: null`. Resolves
`{ replacement: actions[target], left }` where `left` is the swaps left **after this one**:
`perProgram - (swapsBefore + 1)`, `swapsBefore` the run's swap count read before the insert.
Tracks `swap_made`.

### 4.11 `useEnrol` and `useCompleteOnboarding`

**`useEnrol()({ programId, state? })`** (`hooks/use-enrol.ts`):

1. Read fresh (stale time 0): the user, profile, runs; programs, actions, and the program's
   sequences through `fetchQuery` (`retry: retryUnlessContent`). A `ContentError` from the
   sequences (a published program with no usable sequence) rejects with `EnrolError('no-sequence')`:
   this program cannot start; nothing else fails.
2. `planEnrolment` (§5.6) with `state ?? profile.relationshipState` and `priorRuns` the **count**
   of completed runs. `existing` resolves with no write (a repeat is safe).
3. Only now, when the plan is `insert` and a given `state` differs from the profile's, it is saved
   (`updateProfile`): the answer is saved when a program is started, not before (D §12).
4. `insertRun({ userId, programId, programName, profile, sequence, enrolledOn:
   keyOf(toWall(nowDate())) })`: the 20 ids are frozen here and never re-read.
5. Await the refetch of runs; invalidate completions and days. Track `program_started`.

**`useCompleteOnboarding()(result)`** (`hooks/use-complete-onboarding.ts`; Rulings §4.5), link
first, enrol second, the stamp last:

1. `beginHandOff()`. Read the user fresh from `supabase.auth.getUser()`. A bare guest
   (`accountOf(user).via === 'guest'`) rejects with `OnboardingError('guest')`: no run is ever made
   for a session that is not linked. A claimed guest (an email given, not yet confirmed) passes.
2. Read the profile and runs fresh. `completeOnboardingSteps({ onboarded, anyRun })` (§5.7):

   | `anyRun` | `onboarded` | Steps |
   | --- | --- | --- |
   | no | either | `answers`, `enrol`, `stamp` |
   | yes | no | `stamp` |
   | yes | yes | none: it resolves having written nothing (the existing account wins) |

3. `answers`: one `updateProfile` with `onboardingProfilePatch(result, profile)`: living situation,
   state, blind spot, all six baseline scores, months together and the free text in the same
   update. The patch function throws on an incomplete or out-of-range result; it never skips. It
   leaves `baselineScores` out when one already stands (the server would refuse it), so a retry and
   a pre-migration account never rewrite it. The returned row is checked (six scores equal to the
   result's unless a baseline already stood, months equal) and set into the profile cache; a
   mismatch throws `OnboardingError('write-mismatch')`.
4. `enrol`: the core of `useEnrol` with `result.programId`.
5. `stamp`: `updateProfile({ onboardingCompletedAt })`, only when the column is null. **A failed
   stamp does not reject**: the run exists, the user is in, and §4.1's background write heals it
   (tracked as `stamp_failed`).
6. The profile and runs are refetched and awaited, then it resolves. Track `onboarding_completed`
   when `enrol` ran. A throw in steps 1 to 4 calls `failHandOff()` and leaves the user on the
   account step, where a retry starts again at step 1 and writes only what is missing.

**The two bugs.** #42 and #51 (dimensions empty after the quiz): on master `saveOnboardingAnswers`
returned silently when `answers.dimensionScores` was absent, `completeOnboarding` still stamped, and
the profile cached before the write was never refreshed on the account path. Here the scores are a
required typed field, an incomplete set throws before any write, the baseline rides in the same
update as the rest, the server refuses a partial set, and the cache is set from the written row and
refetched before the scene can change. "120 years": master's `toMonths` accepted any integer up to
32767 from an unbounded quiz field. Here months are an integer from 1 to `TOGETHER_MONTHS_MAX`
(1200, the server's bound) or the write throws. §5.7's check holds each case.

### 4.12 The other hooks

Each write sets the returned row into the profile cache; inside a fixture each rejects with
`SandboxError`.

| Hook | Reads | Writes and rules |
| --- | --- | --- |
| `useSettings()` | Profile, `loop.key` | `settings` is `toSettings` plus `offers: profile.offersOptIn`. `changedToday` is `settings.morningChangedOn === loop.key`. `setMorning(t)` writes `morningTime` and `morningTimeChangedOn: loop.key`; `setEvening(t)` writes `eveningTime`; either rejects a time equal to the other. `setOffers(on)` writes `offersOptIn`. These three are optimistic with rollback. Tracks `settings_changed` |
| `useAccount()` | `AuthContext.user` | None |
| `useLetter()` | Profile | `asked` is `sealedLetterAskedAt !== null`. `seal(text)` requires `letterOk(text, Copy.paywall.sealedLetter.limit)` and writes the trimmed text, `sealedLetterAt` and `sealedLetterAskedAt`. `skip()` writes `sealedLetterAskedAt`. `markOpened()` writes `sealedLetterOpenedAt` when sealed and unopened. Tracks `letter_sealed`, `letter_skipped`, `letter_opened` |
| `useMilestones()` | `eventsQueryKey(userId)` over `fetchPendingEvents` | `acknowledge(ids)`: `acknowledgeEvents(ids)`, drop them from the cache, await the refetch, then resolve. A failure rejects and leaves the cache as it was |
| `useNextOffer(state?)` | Programs, runs, `loop.scores`, profile, copy, app config, and the sequences of every program not yet completed (`useQueries` over `sequencesQueryKey(id)`, `retry: retryUnlessContent`) | `nextOfferOf` (§5.8) with `state ?? profile.relationshipState` and `cannotStart` the ids whose sequences query failed with `ContentError`: such a program is left out of every list, never an error (inside a fixture `cannotStart` is the override's and no sequence query is read). `NextOffer` carries a required `status`: `loading` while a needed query is pending, `error` when one failed with anything but a `ContentError`, else `ready`; while not ready the lists are empty |
| `useSignOut()` | | Track `signed_out`, flush, then the **local teardown**: `await clearDeviceNotifications()` (S5's, from `utils/notifications/device.ts`), `clearLocal(userId)`, `setDevOffset(0)`; then `signOut()` and `nukeLocalDatabase(db)` (reloads the app) |
| `useDeleteAccount()` | | Track `account_deleted`, flush, `deleteAccount()` (a failure rejects here and nothing is cleared), then the same teardown with `supabase.auth.signOut({ scope: 'local' })` |

`signOut()` in `auth.ts` is S3b's file and signs out with supabase-js's default scope, which ends
the session on every device; the Rulings (row 74) give S3b the change to `local`. F4 calls it as it
stands and says so in the hand-back.

### 4.13 Fixtures, the sandbox, the gallery

**`components/dev/fixtures.ts`** (pure, checked; values imported by relative path).

```ts
export type FixtureName = 'first' | 'waiting' | 'active' | 'closed' | 'done' | 'doneNoMore' | 'carried'
  | 'stageOneDoneFree' | 'locked' | 'subscriberMid' | 'oneShot' | 'lapsed' | 'finished' | 'secondProgram'
export type FixtureSpec = { programId: number; living: LivingSituation; state: RelationshipState
  entitlements: Entitlements; done: number; today: number; dayState: DayState; remind: Clock | null
  gap: number; time: Clock; finished: boolean; second: null | { done: number; state: RelationshipState }
  letter: 'none' | 'skipped' | 'sealed' | 'opened'; momentSeen: boolean; paywallSeenDaysAgo: number | null
  togetherMonths: number; account: Account; launch: boolean }
export type FixtureContent = { programs: Program[]; actions: Record<string, Action>
  sequences: Record<number, ProgramSequence[]>; copy: Copy; config: AppConfig
  onboarding: OnboardingContent | null }
export type Fixture = { name: string; now: WallMs; userId: 'fixture-user'; profile: ProfileRow; runs: RunRow[]
  completions: CompletionRow[]; days: DayRowDb[]; swaps: SwapRow[]; events: MilestoneEvent[]
  entitlements: Entitlements; storeOffer: StoreOffer; account: Account }
export const FIXTURES: Record<FixtureName, FixtureSpec>
export function buildFixture(spec: FixtureSpec, content: FixtureContent): Fixture
export function fixture(name: FixtureName, content: FixtureContent, patch?: Partial<FixtureSpec>): Fixture
```

`buildFixture` ports the lab's `scenario()` day arithmetic exactly. Enrolment is at `START`
(`Date.UTC(2026, 11, 1, 19, 40)` as `WallMs`, a Tuesday). For each of `done - today` actions: a
completion at the clock, then the clock moves to the next morning plus 75 minutes. Then `gap` more
such moves. If `done` or `gap` is above zero the clock is set to `time` on the loop's day. Then
`today` completions on that day (the second with the day row's `oneMore`). `dayState` `active`
writes today's row with `onItAt` now and `remindAt` at `remind`; `closed` writes it closed.
`finished` moves the clock to the next morning plus 60 minutes. `second` enrols the first of
`nextPrograms`' ranking for `second.state` at that clock and repeats the loop for `second.done`.
Stored instants are `wallToInstant` of the wall times. The sequence is the program's document for
`profileKey(living, state)`, else the first 20 action ids in sorted order; **with fewer than 20
actions it throws `Error('fixture content: fewer than 20 actions')`**. Feedback cycles through the
type's values by index; `celebrationLine` is F2's rule with `pick` the first line. Defaults (the
lab's `newSim`): program 2, `cohabitants`, `strained`, free and never purchased, 76 months, an
Apple account, `time` 10:15, baseline `{ presence 42, expression 38, initiative 51, resilience 60,
curiosity 55, reliability 47 }`, blind spot `expression`, times at the copy defaults,
`softOfferSeenAt` set once `done >= 2`, `sealedLetterAskedAt` set when the letter is not `none`,
`paywallFirstSeenAt` from `paywallSeenDaysAgo`, `launch: true`. Events: none pending, except a
`program_complete` for the finished run while `momentSeen` is false.

| Fixture | Spec over the defaults | `now` | The view it must give |
| --- | --- | --- | --- |
| `first` | `done: 0` | 1 Dec 19:40 | Card 1, Waiting |
| `waiting` | `done: 1` | 2 Dec 10:15 | Card 2, Waiting, not carried |
| `active` | `done: 1`, `dayState: 'active'`, `remind: '18:30'` | 2 Dec 10:15 | Card 2, Active, `remindAt` 2 Dec 18:30 |
| `closed` | `done: 1`, `dayState: 'closed'` | 2 Dec 10:15 | Card 2, Closed |
| `done` | `done: 2`, `today: 1` | 2 Dec 10:15 | Done 2, `canOneMore`, not `opensPaywall`, `nextSlot` 3 |
| `doneNoMore` | `done: 3`, `today: 1` | 3 Dec 10:15 | Done 3, not `canOneMore` (action 4 is `vulnerable`) |
| `carried` | `done: 1`, `gap: 2` | 4 Dec 10:15 | Card 2, Waiting, carried |
| `stageOneDoneFree` | `done: 5`, `today: 1` | 5 Dec 10:15 | Done 5, `opensPaywall` |
| `locked` | `done: 5` | 6 Dec 10:15 | Locked, slot 6, `doneSlot` 5 |
| `subscriberMid` | Program 3, `ldr`, `drifting`, premium, `done: 11`, 33 months, an email account, letter `sealed` | 12 Dec 10:15 | Card 12, Waiting |
| `oneShot` | `done: 7`, `programs: [2]`, ever purchased, letter `skipped` | 8 Dec 10:15 | Card 8, Waiting |
| `lapsed` | `done: 8`, nothing held, ever purchased, letter `skipped` | 9 Dec 10:15 | Locked, slot 9 |
| `finished` | `done: 20`, premium, `finished`, letter `skipped`, `momentSeen: true` (the lab's `finished`) | 22 Dec 10:00 | Complete |
| `secondProgram` | `finished` plus `second: { done: 2, state: 'drifting' }`, letter `opened` | 24 Dec 10:15 | Card 3, Waiting, of a second run; `history.length` 1 |

No slice adds a fixture (Rulings §0.3): "lapsed at 20" and "one-shot finished" are `finished` with
`patch: { entitlements }`; anything else goes through `Scenario.edit` and `.content`.

**`components/dev/sandbox-client.ts`**: `createSandboxClient(fixture, content)`, a port of
`capture-client.ts` (queries never fetch, retries off, mutations throw). It seeds the content under
F3's keys (`copyQueryKey`, `programsQueryKey`, `actionsQueryKey`, `sequencesQueryKey(id)` for each
id in `content.sequences`, `appConfigQueryKey`, `onboardingQueryKey`) and the profile, runs,
completions, the days and swaps of the run in hand, and events, under F1's keys for
`fixture.userId`.

**`components/dev/fixture-provider.tsx`**: `FixtureProvider({ fixture, content, region = 'today',
bare, nav, children })` nests the sandbox client, `AuthContext` (a signed-in `fixture-user`),
`OverridesCtx` (`hooks/overrides.ts`: the clock, entitlements, store offer, account, and
`cannotStart`, the program ids with no entry in `content.sequences`, which every F4
hook reads first), an inert nav (`region` fixed, `full: null`, every method a no-op unless `nav`
overrides it) and, unless `bare`, a `Stage` with the one `Region`. It also exports
`useFixture(): Fixture | null` (null outside a fixture).

**Scenarios.** `components/dev/scenario.ts`:

```ts
export type Scenario = { id: string; group: string; label: string
  fixture?: FixtureName | { name: FixtureName; patch: Partial<FixtureSpec> }   // default 'first'
  content?: (c: FixtureContent) => FixtureContent           // applied first
  edit?: (f: Fixture, c: FixtureContent) => Fixture         // applied after buildFixture
  region?: RegionId; bare?: boolean /* no stage: a full screen */; nav?: Partial<AppNav>
  render(): ReactNode }   // any component; called inside the FixtureProvider
```

Each `components/dev/scenarios/{today,program,onboarding,account,me,notifications,paywall,ending}.tsx`
exports `scenarios: Scenario[]` holding one entry `{ id: '<slice>.stub', group: '<slice>', ... }`
that renders the slice's stub from a fitting fixture (`today.stub` from `waiting`, `program.stub`
from `subscriberMid`, `me.stub` from `subscriberMid`, `paywall.stub` from `locked`, `ending.stub`
from `finished`, the rest from `first`). The file then belongs to the slice. `ui-capture.tsx` lists
`components/dev/scenarios.ts` (the eight lists joined). Before the first scenario renders it
fetches every content query (copy, programs, actions, app config, onboarding, and the sequences of
every program) with `fetchQuery`, showing a `Spinner` meanwhile and the error `StateView` with
retry on a failure, and builds `FixtureContent` from them. A program whose sequences throw
`ContentError` is simply absent from `content.sequences` (it is not a failure of the gallery). For each scenario it applies `content`,
then `fixture(name, content, patch)`, then `edit`, and renders in a `FixtureProvider`. Its test ids
and labels are unchanged (`ui-capture-index`, `ui-capture-item-<id>`, `ui-capture-current`,
`ui-capture-next`, `ui-capture-end`), so `maestro/capture-ui.yaml` and `capture-loop.yaml` run as
they are.

### 4.14 The dev door, the dev panel, the stubs

Dev builds only. Dev text is literal: it is not user-facing copy.

**`utils/local/dev-overrides.ts`**: a module store, mirrored to `kv`, of `{ entitlements: 'store' |
'free' | 'oneShot' | 'premium' | 'lapsed' | 'loading'; clockOffsetMs }`. `oneShot` holds the run in
hand's program; `lapsed` is nothing held with `everPurchased: true`. This is how locked states are
reached with no RevenueCat key (A §12 row 12).

**`components/shell/dev-door.ts`**. Both doors are offered only when the host of
`EXPO_PUBLIC_SUPABASE_URL` is loopback or a private LAN address (`localhost`, `127.`, `10.`,
`192.168.`, `172.16.` to `172.31.`), so the door never writes fixture users to the hosted project.

| Function | Does |
| --- | --- |
| `signInSeeded(which: 'a' or 'b')` | `supabase.auth.signInWithPassword` with 02 §4.12's users (`test@goodpartner.local`, `free@goodpartner.local`, the seed's password). A failure is shown in the panel |
| `guestFromFixture(name)` | `supabase.auth.signInAnonymously()`, then `writeFixture` |
| `writeFixture(userId, fixture)` | Shifts every date by whole days so the fixture's day is today; writes through F1 only: the profile answers and baseline, each run with `insertRun` (history first), its day rows where a second action shares a day, its completions with `insertCompletion` in slot order, the letter and stamp fields, `onboardingCompletedAt` last; acknowledges every event the fixture does not hold pending; sets the entitlement override to the fixture's and the clock offset so `nowDate()` reads the fixture's time of day |

**`components/dev/dev-panel.tsx`**: a `Sheet` in the shell's overlay behind the "Dev" chip. Signed
out or in onboarding it shows the door (two seeded users, a guest from each fixture) and the clock.
On home it adds: a readout (user id, account, run, slot, view, key, now, entitlements and their
source); the camera (`today`, `board`, `profile`, `next`); each full screen forced without a stamp
and each `openPaywall` trigger for real; the two shell sheets; the region sheet probe; the loop
actions; the entitlement override; the clock (+1 h, next morning, +1 day, +1 week, reset);
`handleNotification` for each type and action; pending milestones with acknowledge; reset the
device flags; sign out. **`components/dev/region-sheet-probe.tsx`**: a `Sheet` holding one line,
open while the panel's probe names its region.

**Stubs.** Each file has the A §6.6 export (as ruled) and this body. `StubLabel`
(`components/dev/stub.tsx`) draws the name centred on canvas with `testID="stub-<name>"` and any
buttons given. The four ending stubs and `NextProgramRegion` are created in task 1 calling only
their callback (the hooks they chain through do not exist yet) and get the bodies below in task 9.

| File | Export | Stub body |
| --- | --- | --- |
| `components/today/today-region.tsx` | `TodayRegion` | `StubLabel`; an effect calls `onArrived()` when `fresh` |
| `components/program/program-region.tsx` | `ProgramRegion` | `StubLabel` with a button calling `nav.closeProgram()` |
| `components/program/program-screen.tsx` | `ProgramScreen`, `ProgramScreenProps` | `StubLabel`; in the locked form a button calling `onStart` |
| `components/program/other-programs-sheet.tsx` | `OtherProgramsSheet` | A `Sheet` (`open`, `onClose`) holding `StubLabel` |
| `components/program/done-action-sheet.tsx` | `DoneActionSheet` | A `Sheet` open while `target` is set |
| `components/scenes/onboarding-scene.tsx` | `useOnboardingScene` | `{ hud: {}, regions: <Region id="wizard"><StubLabel /></Region> }`. Not the door |
| `components/onboarding/account/account-step.tsx` | `AccountStep` | `StubLabel` with a button calling `onDone` |
| `components/onboarding/account/sign-in-flow.tsx` | `SignInFlow` (with the optional `registerBack`) | `StubLabel` with a button calling `onBack` |
| `hooks/use-analysis.ts` | `useAnalysis`, `AnalysisInput` | `{ status: 'fallback', text: input?.fallback ?? '' }` |
| `hooks/use-auth-link.ts` | `useAuthLink` | Nothing |
| `utils/supabase/api/auth.ts` (edit) | `ensureGuestSession`, `linkApple`, `linkGoogle`, `claimEmail`, `sendSignInEmail`, `verifyEmailCode`, `resendConfirmation`, `AuthOutcome` | Each of the seven rejects with `Error('not built')`. `signInWithApple`, `signInWithGoogle` and `signOut` exist and are left as they are; F4 calls neither sign-in |
| `components/me/me-region.tsx` | `MeRegion` | `StubLabel` |
| `components/me/clock-setting-sheet.tsx` | `ClockSettingSheet` | A `Sheet` open while `which` is set |
| `components/notifications/notifications-host.tsx` | `NotificationsHost` | `null` |
| `hooks/use-notification-ask.ts` | `useNotificationAsk`, `useCanRemindLater` | `{ due: false, ask: async () => 'notNow' }`; `true` |
| `hooks/use-notification-permission.ts` | `useNotificationPermission` | `{ status: 'undetermined', request: async () => false, openSettings() {} }` |
| `utils/notifications/device.ts` | `clearDeviceNotifications(): Promise<void>` | Resolves, does nothing |
| `components/paywall/paywall-screen.tsx` | `PaywallScreen` | `full`: a `FullScreenFrame onClose` with a button calling `onPurchased`. `over`: a panel pinned to the bottom with the same two buttons |
| `components/paywall/soft-offer-host.tsx` | `SoftOfferHost` | `null` |
| `components/ending/letter-write.tsx` | `LetterWrite` | A frame with a button: `await useLetter().skip()`, then `onDone()` |
| `components/ending/program-moment.tsx` | `ProgramMoment` | A `night` frame with a button: acknowledge the run's pending `program_complete`, then `onContinue()` |
| `components/ending/letter-return.tsx` | `LetterReturn` | A `night` frame with a button: `await markOpened()`, then `onContinue()` |
| `components/ending/next-program-region.tsx` | `NextProgramRegion` | `StubLabel` with a close (`nav.goToday()`) and a button: `useEnrol` for `useNextOffer().recommended`, then `nav.goToday()` |

The stubs in a chain change state before they hand back, so the stub app walks the whole ending.

### 4.15 Analytics (`utils/analytics/index.ts`)

`AnalyticsEvent` becomes this list; `track`, `identify`, `flushAnalytics`, `resetAnalytics`,
`errorReason` and `redact` are kept. Properties are ids, enums and counts, never text a user wrote.
A slice that needs another event adds it here as a listed foreign edit.

| Area | Events |
| --- | --- |
| Auth | `guest_started`, `account_linked`, `signed_in`, `signed_out`, `account_deleted`, `auth_failed` |
| Onboarding | `onboarding_started`, `onboarding_step_viewed`, `analysis_shown`, `program_picked`, `onboarding_completed` |
| Loop | `on_it`, `reminder_set`, `not_today`, `action_completed`, `action_complete_failed`, `feedback_given`, `note_saved`, `one_more_pulled`, `swap_made`, `stage_completed`, `program_completed`, `program_started` |
| Notifications, settings | `notification_asked`, `notification_opened`, `settings_changed` |
| Paywall, letter | `paywall_viewed`, `paywall_dismissed`, `purchase_started`, `purchase_completed`, `purchase_failed`, `restore_completed`, `letter_sealed`, `letter_skipped`, `letter_opened`, `stamp_failed` |
| Shell | `screen_viewed` |

## 5. Rules and checks

Every module here is pure, imports `@/...` only as `import type`, and imports `utils/loop/*.ts` and
its siblings by relative path with the extension. Each has a `*.check.mjs` beside it.

### 5.1 `components/shell/nav-rules.ts`

```ts
export type NavFacts = { home: boolean /* the home scene is mounted */; ready: boolean /* the loop is ready */
  eventsReady: boolean /* the events query has data */
  region: RegionId; full: FullScreen | null; sheetOpen: boolean; view: TodayView; runStatus: 'active' | 'completed' | null; entitlements: Entitlements
  access(slot: number): Access; key: DayKey; anchorKey: DayKey | null   // sequenceAnchor's
  softOfferSeen: boolean; firstSeenOn: DayKey | null; launch: boolean; letterAsked: boolean }
export type PaywallPlan = { open: false } | { open: true; variant: PaywallVariant
  presentation: 'full' | 'over'; stamp: null | { soft: true } | { firstSeenOn: DayKey } }
export function planPaywall(trigger: PaywallTrigger, f: NavFacts, internal?: boolean): PaywallPlan
export type NotificationPlan = 'drop' | 'hold'
  | { notToday: boolean; go: boolean; intent: boolean; paywall: PaywallTrigger | null }
export function planNotification(type: NotificationType, action: 'didIt' | 'notToday' | undefined, f: NavFacts): NotificationPlan
export function planReplay(i: { eventsReady: boolean; pending: MilestoneEvent[]; full: FullScreen | null
  run: { id: string; status: 'active' | 'completed' } | null }): 'wait' | { ending: boolean; acknowledge: string[] }
export function planBack(f: Pick<NavFacts, 'region'>): 'closeProgram' | 'goToday' | 'system'
```

`planPaywall`: closed unless `home` and `ready`, and when a full screen is up unless `internal`
(the `upgrade` step). Then by trigger:

| Trigger | Opens when | Variant, presentation, stamp |
| --- | --- | --- |
| `soft` | The camera is on `today`, `sheetOpen` is false, `softOfferWindow({ view })`, `softOfferDue({ slot, shown: softOfferSeen, entitlements })` | `soft`, `over`, `{ soft: true }` |
| `gate` | Entitlements are not loading and the next slot (a Locked view's `slot`, a Done view's `nextSlot`) resolves `locked` | `paywallVariant({ trigger, launch, firstSeenOn, key })`, `full`, `{ firstSeenOn: key }` when `firstSeenOn` is null |
| `reminder` | `anchorKey` is not null | The same call, `full`, `{ firstSeenOn: anchorKey }` when null |
| `finished` | `runStatus` is `completed` and not `premium` | The same call, `full`, no stamp |

`planNotification`, in order: `drop` when not `home`; `hold` while not `ready`, or while
entitlements load for a type that opens a paywall (the nav drops a held call after 10 s); with a
full screen up, `drop`, except that the `notToday` action still gives `{ notToday, go: false,
intent: false, paywall: null }`. Else by
`notificationOpens(type)`: `today` gives `go` and `intent: action === 'didIt' && view.kind ===
'card'`; `paywall` and `return` give `go` and `paywall: anchorKey === null ? null : (return ?
'reminder' : 'gate')`. `notToday` is true only for that action on a Waiting or Active card.

`planReplay`: `wait` while `eventsReady` is false (the replay is not spent). Else `acknowledge` is
the ids of every pending event whose run is not the one in hand, and `ending` is true when a
pending `program_complete` names the run in hand, that run is `completed`, and no full screen is
up.

Check cases: each trigger opening and each reason it stays closed (one case per row above and per
closed reason); `gate` on the fixtures `stageOneDoneFree` and `locked` gives `launch` with `launch`
true and `standard` without; `fixture('locked', c, { paywallSeenDaysAgo: 3 })` gives `return` (the
lab's `returning`); a stamp is named only when none stood; a `reminder` stamps the anchor and not
today; a tap on each of the nine types against a locked user, an open user and a full screen up;
`didIt` sets the intent only on a card; `planReplay` waits on unread events, plays the moment for
the run in hand, acknowledges an older run's events, and does neither for a `stage_complete` of
the run in hand; `planBack` for the five regions.

### 5.2 `hooks/loop/adapt.ts`

```ts
export function instantToWall(i: Instant): WallMs                       // toWall(new Date(i))
export function wallToInstant(ms: WallMs): Instant                      // fromWall(ms).toISOString()
export function stampForKey(key: DayKey): Instant                       // wallToInstant(msOfKey(key) + 12 h)
export function keyOfStamp(i: Instant | null): DayKey | null            // keyOf(instantToWall(i))
export function toSettings(p: ProfileRow | null, d: { morning: Clock; evening: Clock }): Settings
export function toLoopRun(run: RunRow, completions: CompletionRow[], actions: Record<string, Action>, primary: DimensionId): LoopRun
export function toDayRows(rows: DayRowDb[]): Record<DayKey, DayRow>
export function toShape(p: Program): ProgramShape   // { id: programId, primary: primaryDimension,
  // supporting: supportingDimension, eligibility: eligibilityCriteria,
  // minCompleted: minCompletedPrograms, reason: reasonInDifficulty }. The one adapter (09 builds none)
export function pickRun(runs: RunRow[]): { inHand: RunRow | null; history: RunRow[] }
```

`toLoopRun` takes the run's own completions and sorts them by slot itself. It maps each id through
the library; an id the CMS no longer holds becomes `{ id, intensity: 'easy', feedbackType:
'reaction', dimension }` with the dimension of that slot's completion, else `primary` (the view
still derives; `loop.action(slot)` is null).

`adapt.check.mjs` sets `process.env.TZ = 'Europe/London'` on its first line:

1. `2026-12-02T10:15:00.000Z` reads as wall 10:15 on 2 December and writes back the same instant.
2. `2027-07-01T08:00:00.000Z` reads as wall 09:00 (summer time) and writes back the same instant.
3. A reminder set at wall 18:30 on 28 March 2027 (the day the clocks go forward) is stored as
   17:30Z and reads back 18:30.
4. Wall 01:30 on 28 March 2027 (inside the gap) round-trips to 02:30: within one hour, never a day.
5. Wall 01:30 on 31 October 2027 (ambiguous) takes the earlier instant and reads back 01:30.
6. `keyOfStamp(stampForKey(k)) === k` for `2027-03-27`, `-28`, `-29`, `2027-10-31`, `2026-12-31`.
7. `toSettings(null, d)` is the defaults; a profile's times and `morningTimeChangedOn` map across.
8. `toDayRows` keys by day and converts both instants; `toLoopRun` given completions out of order
   returns them in slot order, maps the three fields, and gives the placeholder for a missing id.
9. `pickRun`: active wins over a later completed; with none active the latest completed is in hand
   and the earlier ones are history, oldest first; an abandoned run is in neither.
10. `toShape` maps the six fields.

`adapt-zone.check.mjs` sets `Pacific/Chatham` and repeats 1 (it reads as wall 00:00 on 3 December,
UTC+13:45, and writes back the same instant) and 6.

### 5.3 `hooks/loop/derive-loop.ts`

```ts
export type LoopInputs = { now: WallMs; profile: ProfileRow | null; runs: RunRow[]; completions: CompletionRow[]
  days: DayRowDb[]; swaps: SwapRow[]; programs: Program[]; actions: Record<string, Action>
  steps: ScoreSteps; weeklyTarget: number; defaults: { morning: Clock; evening: Clock }; entitlements: Entitlements }
export function deriveLoop(i: LoopInputs): Omit<Loop, 'status'> & { contentError: boolean }
```

`completions` is every run's, in any order; the function scopes and sorts them (§4.9). A run in
hand whose `sequence.length !== 20` gives `contentError: true` and `view: { kind: 'pending' }`
without calling `today()`; the hook turns it into `status: 'error'`.

Check cases: no runs gives `no-program`, `position: null`, `scores` the baseline; a null baseline
gives null `scores` and `startScores`; loading entitlements give `pending` before a locked slot;
`scores` adds `perAction` for each completion and `completionBonus` for each completed run's
primary; **a finished run of 20 plus a second run with 2, the 22 completions passed in time order,
gives the second run's Card 3 and not `complete`**, with `run.completions.length` 2; `startScores`
of that second run equals the first run's final `scores`; `history` holds the finished run with its
20 completions in slot order; a run with a sequence of 19 gives `contentError` and does not throw.
The fixtures check (5.9) covers the views.

### 5.4 `hooks/store-rules.ts`

```ts
export function entitlementsOf(info: { entitlements: { active: Record<string, unknown> }
  allPurchasedProductIdentifiers: string[]; managementURL: string | null }, premiumId?: string):
  Entitlements & { managementUrl: string | null }
export function storeOfferOf(o: { current: { identifier: string; metadata?: Record<string, unknown>
  availablePackages?: { identifier: string }[] } | null } | null): StoreOffer
```

`premiumId` defaults to `process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID ?? 'premium'`.
`programs` are the `n` from 1 to 8 with `program_<n>` active, ascending. `everPurchased` is a
non-empty `allPurchasedProductIdentifiers`.

`storeOfferOf` takes 13 §4.1's rules exactly (it never returns `loading`; the hook does):

- `status`: `none` for null, for no current offering, and for a current offering with no
  `$rc_annual` package; else `ready`.
- `launch`: `metadata.pricing === 'launch'`, or, only when `metadata.pricing` is absent,
  `identifier === 'launch'`. False unless `ready`.
- `launchEnds`: `metadata.launchEnds` when a real `YYYY-MM-DD`, else null. `headline`:
  `metadata.headline` trimmed and non-empty, else null. `offeringId`: the identifier.

Cases: premium alone; `program_3` and `program_1` give `[1, 3]`; `program_9` and `program_x`
ignored; nothing active with one past purchase gives the lapsed shape. For `storeOfferOf`, 13
§4.1's cases and at least: null; no current; no annual package; `pricing: 'launch'`; `pricing:
'standard'` on an offering named `launch` is not launch; no `pricing` on an offering named `launch`
is launch; `launchEnds` of `"soon"` and of `2026-02-30` give null; a headline of spaces gives null.

### 5.5 `hooks/account-of.ts`

The one home of `accountOf` (S3b builds none; Rulings §4.4):

```ts
export type Account = { via: 'apple' | 'google' | 'email' | 'guest'; email: string | null
  confirmed: boolean; hidden: boolean }
export type UserLike = { is_anonymous?: boolean; email?: string | null; new_email?: string | null
  email_confirmed_at?: string | null; app_metadata?: { providers?: string[] } }
export function accountOf(user: UserLike | null): Account | null
```

Cases, as 10 §5.1 lists them: null gives null; a bare guest (anonymous, no `email`, no `new_email`)
is `{ via: 'guest', email: null, confirmed: false, hidden: false }`; a guest with `new_email` is
`via: 'email'`, unconfirmed, with that address; a provider list holding `apple` is `apple`,
confirmed, `hidden` by F2's `hiddenEmail` on the same facts; `google` likewise and never hidden; a
confirmed email account.

### 5.6 `hooks/enrol-plan.ts`

```ts
export type EnrolReason = 'no-profile' | 'active-run' | 'already-done' | 'locked' | 'store-pending' | 'no-program'
  | 'no-sequence' /* thrown by the hook on a ContentError, §4.11 */ | 'bad-sequence'
export class EnrolError extends Error { constructor(readonly reason: EnrolReason) }
export type EnrolPlan = { kind: 'existing' } | { kind: 'insert'; profile: ProfileKey; sequence: string[]; programName: string }
export function planEnrolment(i: { programId: number; living: LivingSituation | null; state: RelationshipState | null
  runs: RunRow[]; programs: Program[]; sequences: ProgramSequence[]; actionIds: string[]; entitlements: Entitlements }): EnrolPlan
```

In order: no living situation or state throws `no-profile`; an active run of this program is
`existing`, of another throws `active-run`; a completed run of this program throws `already-done`;
`canStart({ programId, priorRuns: the count of completed runs, entitlements })` `locked` or
`pending` throws `locked` or `store-pending`; the program must exist; the profile is
`profileKey(living, state, k => sequences.some(s => s.profile === k))`; the sequence is that
document's 20 `action` ids, which must be 20, distinct and all in `actionIds`, else `bad-sequence`.
Cases: one per branch; `ldr` and `drifting` take `ldr-drifting` when it exists and fall back as
F2's rule does; a sequence of 19, a repeated id and an unknown id each throw.

### 5.7 `hooks/onboarding-patch.ts`

```ts
export const TOGETHER_MONTHS_MAX = 1200
export type OnboardingReason = 'guest' | 'scores-incomplete' | 'together-out-of-range' | 'write-mismatch'
export class OnboardingError extends Error { constructor(readonly reason: OnboardingReason) }
export function onboardingProfilePatch(r: OnboardingResult, existing: { baselineScores: Scores | null }): Partial<ProfileRow>
export function completeOnboardingSteps(i: { onboarded: boolean; anyRun: boolean }): ('answers' | 'enrol' | 'stamp')[]
```

The patch requires every one of the six `DimensionId`s as an integer from 0 to 100 and months as an
integer from 1 to `TOGETHER_MONTHS_MAX`; trims the free text, empty as null, cut to 1000 characters;
omits `baselineScores` when one already stands (it is write-once on the server). Cases:

1. A full result gives a patch whose `baselineScores` has exactly the six ids.
2. A result missing `curiosity`, one with `{}`, one with `NaN`, one with 101 each throw
   `scores-incomplete` (**#42, #51**: master returned silently here and still stamped).
3. 1440 months, 0 and 12.5 throw `together-out-of-range`; 1 and 1200 pass (**"120 years"**).
4. 120 months passes and reads `{ n: 10, unit: 'years' }` through F2's `together` with the same
   key for `sinceKey` and `nowKey`.
5. An existing baseline is left out of the patch; the other fields are still written.
6. Free text of spaces is null; 1200 characters are cut to 1000.
7. `completeOnboardingSteps`, the four inputs: no run and not onboarded gives `answers, enrol,
   stamp`; no run and onboarded (a pre-migration account) gives the same three; a run and not
   onboarded gives `stamp` alone; a run and onboarded gives `[]`. In every result `stamp` is last
   and never precedes `enrol`.

### 5.8 `hooks/next-offer-of.ts`

`nextOfferOf(i: { programs: Program[]; state: RelationshipState; scores: Scores; completedIds:
number[]; after: number[]; cannotStart: number[]; copy: ReasonCopy; nameOf(d: DimensionId): string
}): Omit<NextOffer, 'status'>`. Programs in `cannotStart` are dropped first. It is then F2's
`nextPrograms` over `toShape`d programs, `after` being the finished
program's `nextPrograms`; `recommended` is the first of the ranking with `programReason`, `others`
the rest in order with theirs, `locked` as returned. `copy` is
`Copy.today.programScreen.scoreReason` and `.otherReason`. Cases: a finished program is never
offered; the first of the ranking is recommended; an empty ranking gives `recommended: null` and
`others: []`; `locked` carries `toGo`; a program in `cannotStart` appears in no list, and the next
in the ranking is recommended in its place.

### 5.9 `components/dev/fixtures.check.mjs`, `sandbox-client.check.mjs`

Synthetic content built in the check (`copy` is `COPY_FALLBACK`, imported from
`constants/copy/generated.ts` by relative path): eight programs, forty actions whose dimensions
cycle the six, every sequence's slot 4 `vulnerable` and the rest `easy`, sequences for `canonical`
and `drifting`. For each of the fourteen fixtures: `deriveLoop` over its data gives exactly the
view in §4.13's table; its `now` is the table's; its profile carries six baseline scores and months
in range; every completion's `dayKey` is `dayKey` of its own time. Also: `finished` gives
`programEndStep` `choose`, with `momentSeen: false` gives `moment`, with letter `sealed` gives
`letter`; `finished` holding only `programs: [2]` gives `upgrade`; `secondProgram` has
`startScores` above the baseline in the first program's primary; content with 19 actions and no
sequence document throws the "fewer than 20 actions" error. `sandbox-client.check.mjs` is the old
`capture-client` check on the new name: seeded keys (F1's and F3's) read back, nothing fetches, a
mutation throws.

## 6. Contracts

**Provides** A §6.6 as the Rulings leave it (§13 below maps each ruling to its section here). The
points a wave 3 builder meets most:

| Point | As built here |
| --- | --- |
| `FullScreen` (paywall) | Carries `trigger`. Consumers test only `nav.full === null` and `.screen` |
| `AppNav.purchased`, `closeLetter` | Never pull the next card; S1 does |
| `AppNav.openPaywall` | A no-op when its plan is closed; callers need not pre-check. Never opened by the shell at action 6 |
| `presentation: 'over'` | Mounted bare by the host; the screen draws scrim, panel and motion |
| `FullScreenFrame` | Drawn by the screen itself; the host draws none |
| `useStillness` | False while a sheet or the keyboard is up; restarts on arming |
| `Loop` | `run.completions` and each `history[n].completions` are that run's, in slot order; `history[n].swaps` is `[]`; `startScores` is the scores before this run's first completion; `status: 'error'` also covers a sequence that is not 20 long |
| `LoopActions` | Throw `LoopError` (`hooks/loop/loop-error.ts`: `not-ready`, `no-card`, `no-more`, `no-swaps-left`, `already-swapped`, `no-swap-target`, `too-long`, `content`) or the database error after refreshing; `SandboxError` inside a fixture. `swap().left` counts the swap just made |
| `useEntitlements` | Adds `source` |
| `useStoreOffer`, `storeOfferingsQuery`, `storeOfferingsQueryKey`, `StoreOfferings` | §4.8: the one offerings query |
| `useMilestones().acknowledge` | Resolves after the refetch |
| `NextOffer.status` | Required |
| `useCompleteOnboarding` | §4.11; safe to repeat; a failed stamp does not reject |
| `Account`, `UserLike`, `accountOf` | `hooks/account-of.ts`, final |
| `toShape` | `hooks/loop/adapt.ts`, the one adapter |
| `Scenario`, `fixture`, `FixtureName`, `FixtureSpec`, `FixtureContent`, `useFixture` | §4.13 |
| `useProfile`, `useRuns`, `AuthContext`, `utils/local/today.ts` | §4.7 |
| Sheets in a region | A direct child of the `Region`, after `ScreenShell` (§4.4) |

**Consumes** A §6.1 (types); §6.2 as built (`api/rows.ts` types, the five query keys, retry-safe
inserts, `DB_ERROR`, `dbErrorKind`); §6.3 as built (`today`, `dayKey`, `resolveAccess`, `canStart`,
`position`, `scores`, `celebrationLine`, `beatOf`, `swapTarget`, `profileKey`, `paywallVariant`,
`softOfferDue`, `softOfferWindow`, `afterPurchase`, `letterOk`, `programEndStep`, `sequenceAnchor`,
`notificationOpens`, `nextPrograms`, `programReason`, `hiddenEmail`, `together`, `toWall`,
`fromWall`, `keyOf`, `msOfKey`); §6.4 as built (the six hooks, the fetchers and their query keys,
`Copy`, `COPY_FALLBACK`); §6.5 (`IconButton`, `Button`, `ThemedText`, `Spinner`, `Sheet`).

## 7. Files

All under `good-partner/src/` unless shown. C create, R rewrite, E edit, D delete.

| File | | Job |
| --- | --- | --- |
| `app/index.tsx` | R | Renders `AppShell` |
| `app/_layout.tsx` | E | `configureRevenueCat()` with the listener; providers kept |
| `components/shell/app-shell.tsx` | C | Gates, `AppStage`, the scene, the cut, the healed stamp, the dead session, the dev chips, the mounted-once hooks |
| `components/shell/hand-off.ts` | C | The onboarding hand-off store |
| `components/shell/nav.tsx` | C | `NavProvider`, `useAppNav`, `readFacts`, the types of A §6.6 |
| `components/shell/nav-rules.ts`, `.check.mjs` | C | §5.1 |
| `components/shell/full-screen-host.tsx`, `full-screen-frame.tsx`, `night-count.ts`, `motion.ts` | C | §4.5 |
| `components/shell/use-stillness.ts`, `touch.ts` | C | §4.6 |
| `components/shell/dev-door.ts` | C | §4.14 |
| `components/scenes/home-scene.tsx` | C | §4.2 |
| `contexts/auth-context.tsx` | R | §4.7 |
| `hooks/use-loop.ts`, `use-loop-actions.ts`, `loop/derive-loop.ts`, `loop/adapt.ts`, `loop/loop-error.ts`, with `derive-loop`, `adapt`, `adapt-zone` checks | C | §4.9, §4.10, §5.2, §5.3 |
| `hooks/use-now.ts`, `use-profile.ts`, `overrides.ts`, `query-keys.ts` | C | §4.7, §4.8, §4.13 |
| `hooks/use-entitlements.ts`, `use-store-offer.ts`, `store-rules.ts` + check | C | §4.8, §5.4 |
| `hooks/use-settings.ts`, `use-account.ts`, `account-of.ts` + check, `use-letter.ts`, `use-milestones.ts`, `use-next-offer.ts`, `next-offer-of.ts` + check, `use-delete-account.ts` | C | §4.12, §5.5, §5.8 |
| `hooks/use-sign-out.ts` | R | §4.12 |
| `hooks/use-enrol.ts`, `enrol-plan.ts` + check, `use-complete-onboarding.ts`, `onboarding-patch.ts` + check | C | §4.11, §5.6, §5.7 |
| `utils/local/{kv,clock,today,dev-overrides,clear}.ts` | C | §4.7, §4.14 |
| `utils/revenuecat.ts` | R | §4.8 |
| `utils/analytics/index.ts` | E | §4.15 |
| `components/dev/fixtures.ts` + check, `sandbox-client.ts` + check, `fixture-provider.tsx`, `scenario.ts`, `scenarios.ts`, `scenarios/*.tsx` (eight) | C | §4.13 |
| `components/dev/capture-client.ts`, `capture-client.check.mjs` | D | Replaced by `sandbox-client` |
| `components/dev/ui-capture.tsx` | E | Fetches the content, lists the scenarios, renders through `FixtureProvider` |
| `components/dev/dev-panel.tsx`, `region-sheet-probe.tsx`, `stub.tsx` | C | §4.14 |
| The 22 created stub files of §4.14 | C | Then each belongs to its slice |
| `good-partner/maestro/02-profile.yaml`, `capture-signed-in.yaml`, `capture-tabs.yaml` | D | They name screens that are gone |
| `good-partner/maestro/shell-smoke.yaml` | C | Dev panel, guest from `waiting`, `stub-today`, the two tabs, each full screen up and closed |
| `good-partner/scripts/capture-ui.sh` | E | Comments and any id that no longer exists; the flow is unchanged |

**Foreign edits** (A §3.9; signatures kept, listed in the hand-back):

| File (owner) | Edit |
| --- | --- |
| `components/stage/stage.tsx` (frozen kit) | §4.4 edit 1: the region modal counter and `useModalOpen()` in `StageCtx` |
| `components/sheet.tsx` (frozen kit) | §4.4 edit 2 (a), (b), (c) |
| `utils/supabase/api/auth.ts` (S3b) | The seven stubbed functions and `AuthOutcome`; nothing that exists changes |
| `utils/sanity/types/app-config.ts` (F3) | Remove `AppDimension` only if it is still there and nothing imports it |

## 8. Gallery scenarios

F4 draws no lab still. It ships the eight `<slice>.stub` scenarios of §4.13, which each slice
replaces with its own list.

## 9. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` green and a commit.

1. **The two hosting forms on stubs** (the riskiest). The three kit edits; every stub file of
   §4.14, the four ending stubs and `NextProgramRegion` calling only their callback for now;
   `stub.tsx`; `app-shell` with the gates and one stage; `home-scene` with stub regions and the tab
   bar; `nav.tsx` with the camera methods and a bare `full` state; `full-screen-host`, the frame,
   `night-count`, `motion.ts`; `region-sheet-probe`; a first dev panel (camera, force each full
   screen, the probe, the two shell sheets). True after: the stub app compiles end to end. Proof:
   the three commands; `stage`'s and `region-kept`'s checks still pass.
2. **Adapters and the derivation.** `adapt.ts`, `derive-loop.ts`, `loop-error.ts` and their three
   checks, with the two-run case and the short-sequence case. Proof:
   `node --test src/hooks/loop/*.check.mjs`.
3. **Clock, local, session.** `utils/local/**`, `use-now`, the auth context (the `purchaserReady`
   order), `use-profile` with `useRuns`, `overrides.ts`; then the scene on `anyRun`, the mount
   latch on gate 3, the healed stamp, the dead session. True after: the scene follows the session
   and the runs, and a session appearing never unmounts the stage.
4. **Store.** `utils/revenuecat.ts`, `store-rules` + check, `use-entitlements` with
   `readEntitlements`, `use-store-offer`, the mirror, `dev-overrides`. Proof: the check;
   `rtk proxy grep -rln "react-native-purchases" src` lists only `utils/revenuecat.ts`.
5. **`useLoop`, `readLoop` and `useLoopActions`**, with the in-flight guard and the refresh on a
   database error.
6. **Fixtures and the gallery.** `fixtures.ts` + check, the sandbox client + check,
   `fixture-provider` with `useFixture`, `scenario.ts` with `content` and `edit`, the eight
   scenario files, `ui-capture`. Proof: `node --test src/components/dev/fixtures.check.mjs`.
7. **Routing.** `nav-rules` + check (it imports `fixtures.ts`, built in task 6), `readFacts`, the
   full `NavProvider`, stamps, the ending, notifications, the milestone replay, `use-stillness`,
   Android back, the host's variant re-read.
8. **Enrol and complete onboarding.** `enrol-plan`, `onboarding-patch` and checks, the two hooks,
   `hand-off.ts`. Proof: the two checks, naming the bug cases in their titles.
9. **The other hooks, and the chained stubs.** Settings, account (+ check), letter, milestones,
   next offer (+ check), sign out, delete. Then `LetterWrite`, `ProgramMoment`, `LetterReturn` and
   `NextProgramRegion` get §4.14's bodies.
10. **The dev door and the full dev panel.**
11. **Analytics, Maestro, the capture script.**
12. **The walk and the hand-back** (Rulings §4.1 A2). For this task only: one Metro, one simulator
    and Maestro's `shell-smoke.yaml`, against the local stack as F1 left it (no `supabase db
    reset`; guests may be signed up), on a development build already installed (none is built).
    Walk §10 by hand and with the flow, including moment to letter for the night ground. If the
    simulator does not boot, has no development build, or the app does not connect after two tries,
    the walk moves to wave 4's integration, "As built" says so, and the slice closes on the three
    commands. Then fill "As built".

## 10. Acceptance

- `npm run typecheck`, `npm run lint`, `npm run check` from `good-partner/`: zero errors, zero
  warnings, every check passing.
- `node --test src/components/dev/fixtures.check.mjs`: each of the fourteen fixtures gives the view
  §4.13 names.
- `node --test src/hooks/loop/derive-loop.check.mjs`: a second run beside a finished one reads its
  own card, and a short sequence is an error state, not a throw.
- `node --test src/hooks/onboarding-patch.check.mjs`: the cases titled for #42/#51 and "120 years"
  pass, each fails if its guard is removed, and the four step inputs give §4.11's table.
- `node --test src/components/shell/nav-rules.check.mjs`: the replay waits on unread events.
- Every file of §4.14's table exists with its export: each is imported by the shell, the home
  scene, the host or a stub scenario, so `npm run typecheck` proves the exports, and `ls` shows
  the paths.
- `git diff --stat feat/v1-app...` touches only §7's paths.
- The gallery lists eight scenarios, `today.stub` to `ending.stub`, one per slice.
- The walk (task 12, when it runs): from a fresh install the "Dev" chip opens the door; a guest
  from `waiting` lands on `stub-today` without the stage unmounting; the tab bar pans to `stub-me`
  and back; the dev panel pans to `stub-program` and `next`; each of the four full screens rises
  and closes (the paywall by its close and by its purchase button, which raises the letter stub
  once and never again); with the `finished` fixture and its moment unseen the ending walks
  moment, letter, `next`, the ground staying night between the two; the region probe opens and
  closes on each kept region and closes itself when the camera is moved from the panel; the
  entitlement override turns the `locked` fixture's view from Locked to a card; "+1 day" moves the
  day key.

## 11. Left for the device pass

A sheet inside a region under the camera on both platforms. Android has no screen-reader isolation
for a region sheet in this build, and on iOS it rests on `accessibilityViewIsModal` on the sheet's
root as the region's last child: whether VoiceOver and TalkBack stay inside is judged on a device.
A region sheet already open on Today stays under a paywall raised by a notification tap (it closes
only when the camera moves). The full screen's rise and the soft offer's panel over a live Today;
the night ground held from the moment to the letter; the keyboard inside `FullScreenFrame`;
hardware back on each screen; a cold-start notification tap held until the loop is ready; real
customer info, offline at launch with a cached customer, a guest's purchases following the account
when it is linked, and a restore on a second device; the morning boundary crossed with the app
open, and a time-zone change; a second device made stale and catching up after a refused write;
sign out and delete reloading cleanly.

## 12. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | Sheets under the camera cannot be judged without a device (A §12 row 8) | The region form with the three kit edits; the shell's own sheets in the overlay. If the device pass fails the region form, wave 4 moves `Sheet` to an overlay portal behind the same props |
| 2 | How a day key crosses a timestamp column | Local noon of the key, read back by calendar date (§4.3). One function pair to change |
| 3 | The onboarding hand-off needs `onComplete()` after the mutation | Held, with a 2 s release (`HAND_OFF_RELEASE_MS`) |
| 4 | A lost stamp write (`softOfferSeenAt`, `paywallFirstSeenAt`) | The offer may show once more in a later session. Accepted |
| 5 | `everPurchased` (A §12 row 12) | `allPurchasedProductIdentifiers` non-empty; with no key access is open and locked states come from the dev override |
| 6 | A letter sealed in a purchase made at the end of a run | Waits for the next action 20 (D §11.5), by `LETTER_WAITS_FOR_NEXT_END`; the lab opens it at once. Owner's call |
| 7 | Months together: the floor and ceiling | 1 to 1200 (`TOGETHER_MONTHS_MAX`, the server's bound); S3a's steppers stop lower |
| 8 | The clock ticks each minute, so `useLoop` consumers re-render each minute | Accepted; the boundary is at most a minute late |
| 9 | An onboarded profile with no run (every pre-migration account) | The onboarding scene; completing it writes the answers without the baseline, enrols and stamps (§4.11) |
| 10 | The door against a hosted project | Both doors hidden unless the Supabase URL is loopback or LAN |
| 11 | Dev strings and stub labels are literals | Not user-facing; dev builds and stubs only |
| 12 | The first "Not today" as a device flag (A §6.6) | A device flag, in `utils/local/today.ts` |
| 13 | A fixture's "one more" depends on action 4 being `vulnerable` | True in the check's content and in `revision` for program 2 today; the gallery shows what the dataset holds |
| 14 | `signOut()` ends the session on every device | S3b's file and S3b's change (Rulings row 74); flagged in the hand-back |
| 15 | A deferred purchase landing with no paywall up | Opens no letter in this build (Rulings §4.5) |

## 13. Contracts as ruled

No request is open. `2026-12-05-v1-app-build-contract-amendments.md` rules on every one (§0 for
all slices, §4 for F4, §13 for the full list) and wins over this spec. Where each ruling lives here:

| Ruling | Here |
| --- | --- |
| A1: three edits to `stage.tsx` and `sheet.tsx`; no `region.tsx` edit | §4.4, §7, §11 |
| A2: one Metro and one simulator for task 12; a failed boot moves the walk to integration | §9 task 12 |
| A3, §4.2: the one offerings query, the SDK's object, 13's `launch` and `none` rules | §4.8, §5.4 |
| A3, §4.4: `accountOf` and `toShape` in F4; `NextOffer.status` required; `utils/local/today.ts`; `refreshSession()` on foreground | §5.5, §5.2, §4.12, §4.7, §4.1 |
| A4: seven auth stubs, the two sign-in calls kept; `clearDeviceNotifications` stub; `registerBack` | §4.14 |
| A5, §4.5: scene on `anyRun`, the mount latch, the healed stamp, `completeOnboardingSteps({ onboarded, anyRun })`, a failed stamp does not reject | §4.1, §4.11, §5.7 |
| §4.3: completions scoped and sorted, the short sequence, the pools, `recent` order, `noRepeat`, `priorRuns`, `swap`, no sign-out on an error | §4.9, §4.10, §5.3 |
| §4.6: `Scenario.content`, `.edit`, `useFixture()`, content seeded under F3's keys | §4.13 |
| §0.2: one drawer for each screen-level thing | §4.2, §4.4, §4.5 |

## As built

5 December 2026, on `feat/v1-shell`. Tasks 1 to 11 are built and green; the walk (task 12) moved to
wave 4 (below).

### What was built

Every file of §7, with the exports §4 and §6 name. The stub app runs end to end: the shell's gates,
one stage with both scenes, the home scene's four stub regions and tab bar, `NavProvider` deciding
on `readFacts()` (cache and clock at the moment of the call), the full-screen host with its rise and
the bare `over` form, `FullScreenFrame` with the night count, `useStillness`, the two shell sheets in
the overlay and the region probe in each kept region, every hook and mutation of §4.7 to §4.12, the
fourteen fixtures and the sandboxed gallery with its eight `<slice>.stub` scenarios, the dev door
and the full dev panel, the analytics list, `maestro/shell-smoke.yaml`.

Checks: `nav-rules` (24 cases), `adapt`, `adapt-zone`, `derive-loop`, `store-rules`, `account-of`,
`enrol-plan`, `onboarding-patch` (the #42/#51 and "120 years" cases by title), `next-offer-of`,
`fixtures`, `sandbox-client`. `npm run check`: 471 pass.

### Where it differs from the spec, and why

| Point | As built | Why |
| --- | --- | --- |
| `MilestoneReplay` | Calls `useLoop()` and the events query itself, always mounted inside `NavProvider` | Nothing else keeps the loop's queries (completions, days, swaps) live while the regions are stubs, so `readLoop` would never be ready and the replay, the paywall and the ending would never decide. A leaf, so the nav does not re-render on every loop change |
| A held notification tap | Watches the query cache (and the home scene arriving) and replays when its plan stops being `hold`; a `setTimeout` drops it after 10 s | No `Date.now()` outside `utils/local/clock.ts` (§4.7) |
| `useMilestones` | Built in task 7, not 9; also exports `eventsQuery(userId)` | The replay needs the same query options |
| The ending's `start` step failing | Tracked as `program_start_failed`, added to `AnalyticsEvent` | §4.3 asks for it to be tracked; no listed event fit |
| The paywall variant re-read | In `full-screen-host.tsx` (`Paywall`); a stray `shell/paywall-variant.ts` from task 1 deleted | It was outside §7 |
| Shell-only nav exports | `NavInternal`, `useNavInternal`, `InertNavProvider`, `MilestoneReplay` from `nav.tsx` | The host, home scene, dev panel and fixture provider read the sheets' state, the kept paywall facts and the session marks; slices use only `useAppNav` |
| `useEnrol()` | Resolves the `RunRow` (A §6.6 says `void`); `enrolProgram(qc, userId, input)` is its core, also used by the nav's `start` step and `useCompleteOnboarding` | Assignable to the contract; saves a refetch in callers that want the run |
| `useSettings` | Rejects an equal time with `SameTimeError`; exports `SettingsValue` | §4.12 names no error |
| `useLetter` | `seal` rejects a bad letter with `LetterError`; `markOpened` reads the cache, not the render | Decides after an `await` (Rulings §0.4) |
| `useNextOffer` | With no relationship state reads `thriving`; with a null baseline ranks on level scores (the tie-breaks decide) | Neither happens after onboarding; the spec leaves both open |
| `sealedLetterAt < run.completedAt` | Compared with `Date.parse` | The two strings may not share a format |
| Dev door | `guestFromFixture(qc, name, content)` (the panel loads content with the gallery's exported `loadContent`); `doorOpen()` exported. Completions' `completedAt` is the server's clock, so they are not shifted; every key and the other instants are. Feedback and notes are written after each insert | F1's trigger sets `completed_at`; the door needs the content to build a fixture |
| Dev panel | Adds "close any" (`force(null)`) and `openEnding` | A forced moment on an active run has no way out (its `openEnding` is a no-op by §4.3) |
| `localTeardown(userId)` | Exported from `use-sign-out.ts`; the dead session uses it and then `nukeLocalDatabase`, so a deleted account's SQLite onboarding answers go too | Carried from another slice's note |

### Fix round 1 (code review 06)

| # | Fix | Where |
| --- | --- | --- |
| 1 | The host's back swallow registers in a layout effect, so every screen's own handler (passive, registered later) wins, also on the first screen | `full-screen-host.tsx` |
| 2 | The nav writes `home` and its latest notification handler in layout effects: a child's mount effect on the commit home appears reads `home: true`, so a cold-start tap is held, not dropped, and the replay decides at once. **S5: drain taps from a passive effect, never a layout effect** (a child's layout effect runs before the nav's) | `nav.tsx` |
| 3 | `saveFeedback`, `saveNote` and `remind` run in order per action, each with its own value (a call shares only the newest call with the same value, so A, B, A writes A last); the other five stay one at a time. The guard is the pure `hooks/loop/in-flight.ts` with `in-flight.check.mjs` | `use-loop-actions.ts` |
| 4 | Gate 2 shows the error screen only with no config at all; gate 3 likewise only with no profile or runs | `app-shell.tsx` |
| 5 | The ending's `start` step is single-flight (`m.current.starting`) | `nav.tsx` |
| 6 | `useCompleteOnboarding` returns the running promise to a second call | `use-complete-onboarding.ts` |
| 7 | `localTeardown` resets the dev clock offset and entitlement override on a dev build | `use-sign-out.ts` |
| 8 | The night hold depends on `night` only; `setNight` is read through a ref | `full-screen-frame.tsx` |
| 9 | The sandbox forces every query disabled with a rejecting `queryFn` (over a hook's own) and seeds the two store queries with null; its check gains the case | `sandbox-client.ts` |
| 10 | `useNextOffer` reads sequences only when the run in hand is completed or a state is given; otherwise it fetches nothing and stays `loading` | `use-next-offer.ts` |
| 11 | The moment and letter marks and the spent replay live in the nav's ref and are reset when the user changes without a reload | `nav.tsx` |

**Round 2.** `planPaywall('gate')` opens whenever the user has a locked stage ahead, not only from a
Locked view or a Done whose next slot is locked: when neither gives a locked slot it takes the first
locked stage opening (6, 11, 16; F2 exports no stage constant, so `nav-rules.ts` derives them from
stage 1's five slots). So the program screen's "Continue my program" opens the paywall for a free
user on actions 1 to 4, with the variant and the `firstSeenOn` stamp as before. Loading entitlements
and nothing locked still close it. The in-flight guard shares a call only with the action's newest
one (A, B, A writes A last).

**Round 3.** A query's error counts only when it has no data (react-query v5 keeps the cached data
beside a failed refetch's error): `useStoreOffer` and `readStoreOffer` decide through the pure
`storeOfferFromQuery` in `store-rules.ts` (checked), and `useNextOffer` reads programs, config and
sequences the same way. Gates 2 and 3, `useLoop` and `useEntitlements` already did.

`MilestoneReplay` must stay mounted after S1 lands: `readLoop` is ready only while something observes
the days and swaps queries.

### Foreign edits

| File (owner) | Edit |
| --- | --- |
| `components/stage/stage.tsx` (frozen kit) | §4.4 edit 1: `setRegionModals` counted apart under a `RegionIdCtx`; `useModalOpen()` in `StageCtx`. `stage` and `region-kept` checks pass |
| `components/sheet.tsx` (frozen kit) | §4.4 edit 2 (a), (b), (c) |
| `utils/supabase/api/auth.ts` (S3b) | The seven stubbed functions and `AuthOutcome`; `signOut` unchanged and still global in scope (Rulings row 74 gives S3b the change to `local`) |
| `utils/sanity/types/app-config.ts` (F3) | None: `AppDimension` is no longer there |

### The walk (task 12): moved to wave 4

No simulator on this machine has any app installed (two checks: the simulator list, then a search
of every simulator's bundle containers for the app), so there is no development build to walk and
building one is not allowed. The slice closes on the three commands, as Rulings A2 says. The one
Metro already running belongs to the main checkout and was left alone. Wave 4 runs
`maestro test maestro/shell-smoke.yaml` against the local stack and walks §10's list by hand,
including the `finished` fixture with its moment unseen (moment, letter, `next`, the ground night
between the two), the entitlement override turning `locked` into a card, and "+1 day".

### Left for the device pass

All of §11, plus everything the walk would have shown: the door against the local stack (the
fixture write through F1's triggers has not run against a real database), the stage never
unmounting when the guest appears, the hold of a notification tap across a cold start, and the
night ground held between `ProgramMoment` and `LetterReturn` (the stub's `StubLabel` paints canvas
over the frame's ground, so on stubs only the status bar shows night).

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **The gallery, fixed for capture:** its chrome rides above the keyboard; a scenario that renders a
  modal screen sits in its own `View collapsable={false}` so the gallery's controls stay in the
  accessibility tree; the plan previews clear the status bar (`scenarios/notifications.tsx`); the capture
  loop's first scroll waits as long as `capture-one.yaml`'s. The capture then took every scenario, light
  and dark, on an iOS 26.3 simulator.
- **The walk** (`maestro/shell-smoke.yaml`) is written and has still never been run.
- **The local stack** is started once and shared by every worktree. Its gateway mounts the email
  templates from the path it was started in, so it died when the `v1-db` worktree that started it was
  removed; it was restarted from the `v1-app` worktree, and after the merge to `master` it should be
  restarted from the main checkout (`docs/commands.md`).
- An app built with Xcode 27 does not launch on iOS 27 (UIScene life cycle); blocked list row 7.

### Last fix round (the final review; 2026-12-06)

| Finding | As built now |
| --- | --- |
| M2, `stampForKey` not zone-proof | A day key is stored as its noon in UTC (`2026-12-06T12:00:00.000Z`) and a stamp at exactly noon UTC is read as UTC, so every zone reads the same date (`adapt-zone-east` at UTC+14 and `adapt-zone-west` at UTC-12, each seen failing first). Any other instant is a row in the old form (the writer's local noon) and is read on the device's wall clock as before. The only stamp written this way is `paywall_first_seen_at`; the reminders' anchor is a completion's day key and never crosses a timestamp column. Replaces §5.2's `wallToInstant(msOfKey(key) + 12 h)` |
| M6, `nav.stamp()` lost to a refetch | A stamp is held (by user, for the launch) until a write succeeds; `NavProvider` watches the query cache and puts a held stamp back into any profile row that arrives without it (`heldStamps`, `nav-rules.ts`, checked: the server's own value wins). After both writes fail it stays held, so the soft offer cannot rise again before the next launch; `stamp_failed` is still tracked |
