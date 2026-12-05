---
name: v1-app-build-06-shell
description: Build spec for slice F4 Shell (wave 2) of the v1 app build. The one stage and its two scenes, the navigation API of architecture §6.6 as a routing table over pure rules, the full-screen host and frame, the two hosting forms for sheets and screens and how they are proven on stubs, every hook and mutation (useLoop, useLoopActions, entitlements, the store offer, settings, account, letter, milestones, next offer, enrol, complete onboarding, sign out, delete), the adapters between database instants and the rules' wall-clock times, the fixtures and the sandboxed gallery, the dev door and dev panel, the analytics event list, and every stub file the feature slices replace. Read before building F4, and before any wave 3 slice compiles against the shell.
---

# v1 app build 06: the shell (F4)

5 December 2026. Wave 2, alone, cut from `feat/v1-app` after D0, F1, F2, F3 and F5 have merged.
Worktree `.claude/worktrees/v1-shell`, branch `feat/v1-shell`, commit scope `shell`. "A" is the
architecture (`2026-12-05-v1-app-build-00-architecture.md`), "D" the design, "M" the data model,
`NN §x` a sibling build spec. Paths are under `good-partner/src/` unless they start elsewhere.

## 1. Goal and scope

When F4 is done:

- `app/index.tsx` renders one stage with two scenes. A signed-out or not yet onboarded user is on
  the onboarding scene (a stub). An onboarded user is on the home scene: Today, the program screen
  and Me as stub regions, the tab bar, and every full screen reachable.
- A §6.6 exists, all of it: `useAppNav`, `FullScreenFrame`, `useStillness`, every hook and mutation
  real, and every stub file with its final export, so each wave 3 slice replaces files and never
  edits the shell.
- A fixture exists for each named state of A §10, a check proves each one, and the gallery renders
  one stub scenario per slice from them in a sandboxed query client.
- On a dev build a door signs in a seeded user or makes a guest from a fixture, and a panel drives
  the camera, the full screens, the loop, the clock and the entitlements.
- `npm run typecheck`, `npm run lint`, `npm run check`: zero errors, zero warnings.

Out of scope: anything a region, sheet or full screen draws (S1 to S7); the rules (`utils/loop`,
F2); rows and SQL (F1); content and copy (F3); parts (F5); the purchase itself, packages and prices
(S6); scheduling notifications (S5); auth calls and the deep link (S3b).

## 2. Sources

Precedence as A §2: the owner's feedback rounds ("As built" first), then D and M, then the lab, then
the old app. For F4: D §7 (guest, link first, enrol second, the existing account wins), §8.2 and
§8.3 (what each control leads to), §10 (what a tap opens), §11 (access, variants, when the paywall
shows, the letter once), §12 (the order after action 20), §13; M §3, §4.1, §4.2, §4.4, §4.5, §4.7;
traceability §3 (the two bugs); round 3 §5 and round 4 (the soft offer).

Lab, `docs/design/ledge/v1-revision-lab.js`: `run` and `HANDS` (routing), `openPaywall`,
`closeOffer`, `HANDS.buy`, `resume`, `toEnd`, `startNext`, `tapNote`, `softReady`, `phoneHtml`
(which chrome a full screen covers), `softLayer`; the fixture builders `newSim`, `scenario`,
`finished`, `second`, `returning`, `unpaid`, `lastAction`, `withLetter`, `meMid`; `START`. Styles
in `ledge.css`: `screenUp`, `.r1over`, `.r1dim`. Rules: F2's port of `v1-revision-loop.js` (03).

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
(F4's, kept; gains test ids `tab-today`, `tab-profile`), `components/dev/{ui-capture,capture-client,
time-scale}.tsx`, `components/dev/spike/**`, `utils/analytics/{index,redact}.ts`,
`utils/query-client.ts`, `utils/sqlite/client.ts` (`DB_NAME`, `migrateDbIfNeeded`,
`nukeLocalDatabase`), `hooks/use-onboarding-state.ts` (untouched), `app/_layout.tsx` (providers
kept), `constants/motion.ts`, F5's `IconButton`, `Button`, `ThemedText`, `Spinner`.

## 4. What is built

### 4.1 The shell (`components/shell/app-shell.tsx`, `app/index.tsx`)

`app/index.tsx` renders `<AppShell />`. `app/_layout.tsx` keeps its providers and calls
`configureRevenueCat()` once (§4.8). Gates in `AppShell`, every hook above the first return:

| # | Condition | Renders |
| --- | --- | --- |
| 1 | `useAuth().isLoading`, or `useAppConfig()` loading | `null` (the splash overlay holds) |
| 2 | App config error or no data | `StateView kind="error"` centred on canvas: `Copy.chrome.genericErrorState.heading` and `.body`, action `Copy.chrome.retryCta` calling `refetch()` |
| 3 | A session and `useProfile()` loading | `null`. Error: the same `StateView`, retry refetches the profile |
| 4 | Dev build and the gallery is open | `UiCapture` |
| 5 | Otherwise | `AppStage` |

`AppStage` holds one `useStageController(scene === 'home' ? 'today' : 'wizard')`, calls
`useOnboardingScene` and `useHomeScene` on every render, and passes `<Stage>` the HUD of the scene
the camera is on (`controller.region === 'wizard'` picks onboarding's), with the shell's own overlay
(§4.5 full-screen host on home; the dev panel on both) appended to that HUD's `overlay`. Both
scenes' regions are children of the one `Stage`. `NavProvider` (§4.3) wraps `Stage`. `useAuthLink()`
(S3b), the clock driver (§4.7), the entitlements mirror (§4.8) and the milestone replay (§4.3) are
mounted here once.

**Scene.** `scene = 'home'` when there is a session, `profile.onboardingCompletedAt` is set and no
hand-off is held; otherwise `'onboarding'`. On a scene change a layout effect cuts the camera
(ported from master's `AppStage`): `controller.snap()`, then a cut to `today` or `wizard`, and
`controller.setNight(false)` on arriving home.

**Hand-off** (`components/shell/hand-off.ts`, a module store read with `useSyncExternalStore`):
`useCompleteOnboarding` calls `beginHandOff()` when it starts and `failHandOff()` if it rejects.
While held the scene stays `onboarding` although the profile now says onboarded. `onComplete()`
(called by the onboarding scene when the user leaves it, 09) releases the hold and sets
`fresh = true` in the same update. Two seconds after the mutation resolves with no `onComplete()`
the hold releases itself the same way. An onboarded account that signs in inside onboarding is
never held: the scene flips on the profile, `fresh` stays false, and a late `onComplete()` is
ignored. `fresh` is passed to `TodayRegion` and cleared by its `onArrived()`.

**Foreground.** On `AppState` `active`: `bumpClock()`, then invalidate `['db']` and `['revenuecat']`.

**Dev chips** (dev builds, top right under the safe area, above everything): "UI" (kept:
`testID="open-ui-capture"`, label "Open UI capture"), "Dev" (`testID="open-dev-panel"`), and
`DevTimeScaleButton`. They are drawn by the shell on both scenes, so the door never depends on the
onboarding scene (09 amendment 2).

### 4.2 The home scene (`components/scenes/home-scene.tsx`)

`useHomeScene(o: { controller: StageController; fresh: boolean; onArrived(): void }): { hud: StageHud; regions: ReactNode }`.

| Region | Renders | Notes |
| --- | --- | --- |
| `today` | `<TodayRegion fresh onArrived />` | Kept |
| `board` | `<ProgramRegion />` | Kept. The shell draws no back icon here; the live form draws its own (08 amendment 3) |
| `profile` | `<MeRegion />` | Kept |
| `next` | `<NextProgramRegion />` | Draws its own close, calling `nav.goToday()` |

On a dev build each kept region also holds `<RegionSheetProbe id />` after the feature (§4.14).

HUD: `tabs` is `<TabBar active={region === 'profile' ? 'profile' : 'today'} onChange labels />`,
labels `Copy.chrome.todayTabLabel` and `Copy.chrome.profileTabLabel`, `onChange` calling
`nav.goToday()` or `nav.goMe()` (on `board` the Today tab is the active one and pressing it pans
back). `tabsAway` on `next`. No `top`, no `footer`: each region draws its own. The tab bar is not
drawn under a full screen (the host covers the HUD).

`overlay`, in this order (later is above): `<NotificationsHost />`, `<SoftOfferHost />`,
`<DoneActionSheet target={nav.doneAction} onClose />`, `<ClockSettingSheet which={nav.clockSetting}
onClose />`, `<FullScreenHost />`. The two sheets are mounted once here, outside the regions, so
Today and the program screen share them (08 amendment 1); their state is private to the nav.

Android back, one `BackHandler` in the scene: `planBack` (§5.1). `board` calls `closeProgram()`;
`next` and `profile` call `goToday()`; `today` lets the system act. A full screen and an open sheet
handle back themselves and win, being registered later.

### 4.3 Navigation (`components/shell/nav.tsx`, `nav-rules.ts`)

`NavProvider` holds `{ full, doneAction, clockSetting, intent, held }` in state; `region` is the
controller's. It reads `useLoop`, `useEntitlements`, `useStoreOffer`, `useLetter`, `useMilestones`
into a ref each render, so every method is stable and decides on the latest facts through the pure
functions of §5.1. Camera moves are always `controller.snap()` then
`controller.go(to, { kind: 'pan', ...Motion.camera.tabPan })`. "Home" below means the home scene is
mounted and `loop.status === 'ready'`.

| Method | Does nothing when | Otherwise |
| --- | --- | --- |
| `goToday()`, `goMe()` | A full screen is up | Clears `doneAction` and `clockSetting`; pans if the camera is elsewhere |
| `openProgram()` | A full screen is up, the camera is not on `today`, or there is no run | Pans to `board` |
| `closeProgram()` | The camera is not on `board` | Pans to `today` |
| `openPaywall(trigger)` | `planPaywall` says closed (§5.1) | Writes the stamp the plan names (below), sets `full = { screen: 'paywall', variant, presentation }`, tracks `paywall_viewed` |
| `closePaywall()` | `full` is not the paywall | `full = null`; tracks `paywall_dismissed`. The camera stays where it was |
| `purchased()` | `full` is not the paywall, or a call is already running | Awaits a refetch of `customerInfoQueryKey` (a failure is ignored: the listener delivers). Then `afterPurchase({ letterAsked: letter.asked })`: `letter` sets `full = { screen: 'letterWrite' }`; `today` runs `resume()` |
| `closeLetter()` | `full` is not `letterWrite` | `resume()` |
| `openEnding()` | Not home, or the run in hand is not `completed` | The step of `programEndStep` (below) |
| `openDoneAction(target)`, `openClockSetting(which)` | A full screen is up | Sets the sheet's state; its `onClose` clears it |
| `handleNotification(type, action?)` | `planNotification` says drop | Below |
| `consumeIntent()` | | `intent = null` |

`resume()` (internal): `full = null`; if the run in hand is `completed`, `openEnding()`; else pan to
`today` if the camera is elsewhere. **The shell never calls `oneMore`**: pulling the next card after
a purchase made from "one more today" is S1's (07 §4.10b), which watches access open with no full
screen up. **The shell never opens the paywall by itself** at action 6 (07): only a caller's
`openPaywall`, a notification tap, or the `upgrade` step do.

**Stamps.** `softOfferSeenAt` is `new Date(nowDate()).toISOString()`, written when the soft offer
rises. `paywallFirstSeenAt` is written only when null: for `gate`, today's loop key; for `reminder`,
the day the lock began (`sequenceAnchor`'s key). A day key crosses the timestamp column as local
noon of that day (`stampForKey`) and is read back by calendar date (`keyOfStamp`, §5.2), so the
variant rule compares day keys whatever the morning time. A stamp patches the cached profile at
once and is written with `updateProfile` in the background; a failed write is retried once after
5 s and tracked as `stamp_failed`, and never blocks the screen.

**The ending.** `programEndStep({ momentSeen, letter: { sealed: profile.sealedLetterAt !== null,
opened }, entitlements, completedIds })`, with `completedIds` the program ids of completed runs,
`momentSeen` true when no pending `program_complete` names the run or the moment's `onContinue`
has fired for it this session, and `opened` true when `sealedLetterOpenedAt` is set or
`LetterReturn`'s `onContinue` has fired this session (so a failed acknowledgement or write cannot
trap the user in a loop).

| Step | The shell does |
| --- | --- |
| `moment` | `full = { screen: 'moment', runId }`. `ProgramMoment`'s `onContinue` calls `openEnding()` again |
| `letter` | `full = { screen: 'letterReturn' }`. Its `onContinue` calls `openEnding()` again |
| `pending` | `full = null`. Today rests on the finished program; its button calls `openEnding()` again |
| `choose` | `full = null`, pan to `next` |
| `upgrade` | `openPaywall('finished')`, replacing the screen that is up |
| `start` | `full = null`, `enrol({ programId })`, then pan to `today`. A failed enrolment is tracked and leaves the finished state |

**Notifications.** `planNotification` (§5.1). `hold`: the call is kept (one slot, the latest wins)
and replayed when home is ready and, for a type that opens a paywall, entitlements have loaded; it
is dropped after 10 s. Otherwise, in order: `notToday` calls `actions.notToday('notification')` with
no change of region or screen; `go` pans to `today`; `intent` sets `{ kind: 'didIt' }`; `paywall`
calls `openPaywall` with that trigger. Tracks `notification_opened`. This is 12 §6's reading of the
lab's `tapNote`.

**Milestone replay.** Once per launch, when home is first ready with no full screen: a pending
`program_complete` for the run in hand, with that run `completed`, calls `openEnding()` (the moment
plays); a pending event of either type for a run that is not the one in hand is acknowledged
silently. `stage_complete` for the run in hand is S1's to acknowledge (07 §4.10a).

**Analytics.** `screen_viewed` on each change of `region` and of `full.screen`.

### 4.4 The two hosting forms, and their proof

| Form | Where it lives | Who uses it |
| --- | --- | --- |
| Overlay | The HUD's `overlay` layer: outside the camera, above the world, under the HUD (which the host or sheet covers with `useCoverHud`) | Full screens; the shell's two sheets; the notification ask sheet; the dev panel |
| Region | A `Sheet` rendered by the owning screen inside its `Region`, under the camera (A §6.5) | Every other sheet of S1, S2, S4, S7 |

The region form fails as the kit stands: `Sheet` calls `useModalOverlay`, and `Stage` then hides
the whole world from the screen reader (`stage.tsx` line 643), which hides the sheet with it. Two
foreign edits fix that with every signature kept (amendment A1):

1. `components/stage/stage.tsx`: `useModalOverlay(open)` called under a `RegionIdCtx` counts in a
   second counter that does not hide the world; a new export `useModalOpen(): boolean` is true while
   either counter is above zero (false with no stage). The world is hidden only by overlay modals.
2. `components/sheet.tsx`: a sheet inside a region calls `onClose()` when it is open and the
   camera's region stops being its own, so no sheet stays open off camera holding the HUD covered.

Proof on stubs, with no feature built: the overlay form by `FullScreenHost` raising each stub
screen and by the shell's two stub sheets (real `Sheet`s); the region form by `RegionSheetProbe`, a
dev-only `Sheet` inside each kept region opened from the dev panel. What the proof can show without
a device is §9 task 12 and amendment A2.

### 4.5 The full-screen host and frame

`components/shell/full-screen-host.tsx`, in the home scene's overlay, renders `nav.full`:

| `full.screen` | Renders | Wired |
| --- | --- | --- |
| `paywall` | `<PaywallScreen variant presentation onClose onPurchased />` | `nav.closePaywall`, `nav.purchased` |
| `letterWrite` | `<LetterWrite onDone />` | `nav.closeLetter` |
| `moment` | `<ProgramMoment runId onContinue />` | `nav.openEnding` (and marks the moment seen this session) |
| `letterReturn` | `<LetterReturn onContinue />` | `nav.openEnding` (and marks the letter opened this session) |

While any is up the host calls `useCoverHud(true)` and `useModalOverlay(true)` and registers a
`BackHandler` that swallows back (a screen's own handler, registered later, wins).

Motion (`components/shell/motion.ts`: `FULL_SCREEN = { rise: 36, inMs: 320, outMs: Motion.duration.sheetOut }`),
for `presentation: 'full'` and the three other screens: entering, opacity 0 to 1 and translateY
`rise` to 0 over `inMs`, `Motion.easing.out`; leaving, the reverse over `outMs`, `Motion.easing.in`,
unmounted when it ends. When one screen replaces another the new one rises over the old, which is
unmounted when the entrance ends. Reduce Motion: opacity only, `Motion.reduce.fade`.
**`presentation: 'over'` is drawn bare** (13 amendment A3): the host mounts `PaywallScreen` in an
absolute-fill `box-none` view with no ground, frame or motion, and unmounts it the moment `full`
changes; the screen draws its scrim, panel and both motions and calls `onClose` after its exit.

`components/shell/full-screen-frame.tsx`, `FullScreenFrame`, top to bottom:

1. Root: `flex-1`, `accessibilityViewIsModal`, ground `bg-canvas dark:bg-canvas-dark`. With
   `night`: the stage's night ground colour in both themes, and `useOptionalStage()?.setNight(true)`
   while mounted (false again on unmount), so the status bar follows.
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
true (13 amendment A2), and while the keyboard is up. One timeout, cleared on every restart.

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
account): remove the `['db']` and `['revenuecat']` queries, `logInPurchaser(userId)` then
`purchaserReady = true`, `identify(userId)`. On no session: remove the same queries,
`logOutPurchaser()`, `resetAnalytics()`. Content queries (`['sanity']`) are never cleared.
**`useProfile()`** (`hooks/use-profile.ts`): `useQuery({ queryKey: profileQueryKey(userId), queryFn:
() => fetchProfile(userId), enabled: !!userId })`. **`useAccount()`** is `accountOf(user)` (§5.5).

**`utils/local/`**: `kv.ts` (`getItem`, `setItem`, `removeItem` over `expo-sqlite/kv-store`,
synchronous, each in try and catch, a failure reading as null); `today.ts` with 07 amendment 1's
four functions, `getDealtMark(userId, runId)`, `setDealtMark(userId, runId, mark)`,
`hasSeenNotToday(userId)`, `markNotTodaySeen(userId)`; `dev-overrides.ts` (§4.14);
`clear.ts` `clearLocal(userId)` removing every key of that user.

### 4.8 Entitlements and the store offer

**`utils/revenuecat.ts`**: `isRevenueCatConfigured`; `configureRevenueCat()` (configure, then
`Purchases.addCustomerInfoUpdateListener(info => queryClient.setQueryData(customerInfoQueryKey, info))`);
`logInPurchaser(userId)` (`Purchases.logIn`, seeding the cache with the returned info),
`logOutPurchaser()` (only when the purchaser is not anonymous), `fetchCustomerInfo()` (the
entitlements query's function), `fetchOfferings()`; each a no-op
resolving null with no key. **Keys** (`hooks/query-keys.ts`): `customerInfoQueryKey =
['revenuecat', 'customer-info']`, `storeOfferingsQueryKey = ['revenuecat', 'offerings']` (S6's
`use-store.ts` reads the same cache).

**`useEntitlements()`** returns `Entitlements & { managementUrl: string | null; source: 'store' |
'open' | 'override' }`, by this precedence:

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

**`useStoreOffer()`** (`hooks/use-store-offer.ts`, real; answers 13 A1 and 12 A1 with one hook):

```ts
export type StoreOffer = { status: 'loading' | 'ready' | 'none'; launch: boolean
  launchEnds: DayKey | null; headline: string | null; offeringId: string | null }
export function useStoreOffer(): StoreOffer
```

Inside a fixture: the fixture's. No key: `status: 'none'`, the rest false or null. Else a query on
`storeOfferingsQueryKey` over `fetchOfferings()`, mapped by `storeOfferOf` (§5.4). The shell reads
`launch` for the variant; S5 reads `launch` and `launchEnds`; S6 reads all of it.

### 4.9 `useLoop` (`hooks/use-loop.ts`, `hooks/loop/derive-loop.ts`, `hooks/loop/adapt.ts`)

Queries read, all through F1's and F3's fetchers and keys:

| Query | Key | Needed for `ready` |
| --- | --- | --- |
| Profile | `profileQueryKey(userId)` | Yes |
| Runs | `runsQueryKey(userId)` | Yes |
| Completions (every run) | `completionsQueryKey(userId)` | Yes |
| Days, swaps of the run in hand | `daysQueryKey(runId)`, `swapsQueryKey(runId)` | Yes when there is a run |
| Programs, actions, app config | F3's `usePrograms`, `useActions`, `useAppConfig` | Yes |
| Copy | `useCopy()` (never loading) | |
| Entitlements | §4.8 | No: while loading they reach the rules as `pending` |

`status` is `loading` with no user id or while a needed query has no data, `error` when one has
failed with no data, else `ready`. While not ready the other fields hold `run: null`, `history: []`,
`row` Waiting, `view: { kind: 'pending' }`, nulls, and the real `now`, `key`, `settings`,
`entitlements`. The hook is `deriveLoop(inputs)` (§5.3) over the query data, `useNow()` and
`useEntitlements()`; the derivation is pure so the fixtures check runs it.

Field by field: the **run in hand** is the `active` run, else the latest `completed`, else null
(`abandoned` is ignored); `history` is the completed runs before it, oldest first, each with its
completions and `swaps: []`. `settings` is `toSettings(profile, defaults)` with the defaults from
`Copy.today.notifications.morningDefault` and `.eveningDefault`. `key = dayKey(now, settings,
run?.enrolledOn ?? null)`. `row` is today's day row through `toDayRows`, else Waiting. `access(slot)`
is `resolveAccess({ slot, programId: run.programId, entitlements })`. `view = today({ run:
toLoopRun(...), days, key, access })`. `position` is F2's with `target:
Copy.today.position.weeklyTarget` and `earlier` the history's completions; null with no run.
`program` is the CMS program of `run.programId`. `action(slot)` is `actions[run.sequence[slot - 1]]`
or null. `baseline` is `profile.baselineScores`. `scores` is F2's `scores` over every completion of
every run, `steps` from the app config, `completedPrimaries` the primary dimension of each completed
run's program. `startScores` is the same over the history only (the scores before this run's first
completion, 07). Both are null while the baseline is null.

### 4.10 `useLoopActions` (`hooks/use-loop-actions.ts`)

Each action re-derives the loop from the cache and `nowDate()` when called (never from a stale
render), throws `LoopError(reason)` when its precondition fails, writes through F1, then sets the
returned row into the cache, awaits the listed refetches, and calls `bumpClock()`. Nothing is
optimistic. Database errors pass through as thrown (callers read `dbErrorKind`). Inside a fixture
every action rejects with `SandboxError` before any call. Day writes are
`upsertDay({ runId, dayKey: key, slot, ... })`; fields not passed are kept by F1.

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

**`didIt`.** The line is `celebrationLine({ slot, carried: view.carried, action, pools:
Copy.today.celebrationLines` (its pools), `recent` (the last `noRepeat` stored lines across all
runs, newest first), `noRepeat: Copy.today.celebrationLines.noRepeatWithin`, `pick` (uniform
random) })`. Then `insertCompletion({ runId, slot, actionId: run.sequence[slot - 1], dimension:
the action's, dayKey: key, pulledForward: view.pulled, celebrationLine: line })`. The result's
`line` is `completion.celebrationLine ?? line` (a repeat keeps the stored one), `milestone` is
`'program'` at slot 20, `'stage'` at 5, 10 and 15, else null, `beat` is `beatOf({ oneMore:
view.pulled })`. At a milestone the events refetch is awaited before the promise resolves, so
`useMilestones().pending` holds the event when S1 or the shell looks. Tracks `action_completed`,
and `stage_completed` or `program_completed`; a failure tracks `action_complete_failed`.

**`swap`.** Reads the program's sequences with `queryClient.fetchQuery({ queryKey:
sequencesQueryKey(run.programId), queryFn: () => fetchSequences(run.programId) })`, takes the
entry of `run.profile` at the slot, `swapTarget({ backup, alternate }, run.sequence)`, then
`insertSwap({ runId, slot, originalActionId, replacementActionId, kind, reason, programId,
profile })` (the trigger rewrites the sequence). If today's row is not Waiting it is put back:
`state: 'waiting'`, `remindAt: null`, `onItAt: null` (02's hand-over note). Resolves `{ replacement:
actions[target], left: perProgram - swaps made }`. Tracks `swap_made`.

### 4.11 `useEnrol` and `useCompleteOnboarding`

**`useEnrol()({ programId, state? })`** (`hooks/use-enrol.ts`):

1. Read fresh (stale time 0): the user, profile, runs; programs, actions, and the program's
   sequences through `fetchQuery`.
2. A given `state` that differs from the profile's is saved first (`updateProfile`), and used.
3. `planEnrolment` (§5.6). `existing` resolves with no write (a repeat is safe).
4. `insertRun({ userId, programId, programName, profile, sequence, enrolledOn:
   keyOf(toWall(nowDate())) })`: the 20 ids are frozen here and never re-read.
5. Await the refetch of runs; invalidate completions and days. Track `program_started`.

**`useCompleteOnboarding()(result)`** (`hooks/use-complete-onboarding.ts`), link first, enrol
second, the stamp last (10 amendment C, 11's three conditions):

1. `beginHandOff()`. Read the user fresh from `supabase.auth.getUser()`. A bare guest
   (`accountOf(user).via === 'guest'`) rejects with `OnboardingError('guest')`: no run is ever made
   for a session that is not linked.
2. Read the profile and runs fresh. `completeOnboardingSteps` (§5.7) gives the steps. An onboarded
   profile with an active run gives none: the existing account wins and nothing is written.
3. `answers`: one `updateProfile` with `onboardingProfilePatch(result, profile)`: living situation,
   state, blind spot, all six baseline scores, months together and the free text in the same
   update. The patch function throws on an incomplete or out-of-range result; it never skips. The
   returned row is checked (six scores equal to the result's unless a baseline already stood,
   months equal) and set into the profile cache; a mismatch throws `OnboardingError('write-mismatch')`.
4. `enrol`: the core of `useEnrol` with `result.programId`, skipped when a run is already active.
5. `stamp`: `updateProfile({ onboardingCompletedAt })`, the returned row set into the cache, then
   the profile, runs and completions refetched and awaited. Only now can the scene become home.
6. Track `onboarding_completed`. Any throw calls `failHandOff()` and leaves the user on the account
   step, where a retry starts again at step 1 and writes only what is missing.

**The two bugs.** #42 and #51 (dimensions empty after the quiz): on master `saveOnboardingAnswers`
returned silently when `answers.dimensionScores` was absent, `completeOnboarding` still stamped, and
the profile cached before the write was never refreshed on the account path. Here the scores are a
required typed field, an incomplete set throws before any write, the baseline rides in the same
update as the rest, the server refuses a partial set (02 §6), and the cache is set from the written
row. "120 years": master's `toMonths` accepted any integer up to 32767 from an unbounded quiz
field. Here months are an integer from 1 to `TOGETHER_MONTHS_MAX` (1200, the server's bound) or the
write throws. §5.7's check holds each case.

### 4.12 The other hooks

Each write sets the returned row into the profile cache; inside a fixture each rejects with
`SandboxError`.

| Hook | Reads | Writes and rules |
| --- | --- | --- |
| `useSettings()` | Profile, `loop.key` | `settings` is `toSettings` plus `offers: profile.offersOptIn`. `changedToday` is `settings.morningChangedOn === loop.key`. `setMorning(t)` writes `morningTime` and `morningTimeChangedOn: loop.key`; `setEvening(t)` writes `eveningTime`; either rejects a time equal to the other. `setOffers(on)` writes `offersOptIn`. These three are optimistic with rollback. Tracks `settings_changed` |
| `useAccount()` | `AuthContext.user` | None |
| `useLetter()` | Profile | `asked` is `sealedLetterAskedAt !== null`. `seal(text)` requires `letterOk(text, Copy.paywall.sealedLetter.limit)` and writes the trimmed text, `sealedLetterAt` and `sealedLetterAskedAt`. `skip()` writes `sealedLetterAskedAt`. `markOpened()` writes `sealedLetterOpenedAt` when sealed and unopened. Tracks `letter_sealed`, `letter_skipped`, `letter_opened` |
| `useMilestones()` | `eventsQueryKey(userId)` over `fetchPendingEvents` | `acknowledge(ids)`: `acknowledgeEvents(ids)`, drop them from the cache, await the refetch, then resolve (14). A failure rejects and leaves the cache as it was |
| `useNextOffer(state?)` | Programs, runs, `loop.scores`, profile, copy, app config | `nextOfferOf` (§5.8) with `state ?? profile.relationshipState`. Returns `NextOffer & { status: 'loading' or 'error' or 'ready' }` (14 A4); while not ready the lists are empty |
| `useSignOut()` | | Track `signed_out`, flush, `await clearDeviceNotifications()` (12 A2), `clearLocal(userId)`, `setDevOffset(0)`, `signOut()`, `nukeLocalDatabase(db)` (reloads the app) |
| `useDeleteAccount()` | | Track `account_deleted`, flush, `deleteAccount()` (a failure rejects here and nothing is cleared), then the same teardown with `supabase.auth.signOut({ scope: 'local' })` |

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
  sequences: Record<number, ProgramSequence[]>; copy: Copy; steps: ScoreSteps }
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
`profileKey(living, state)`, else the first 20 action ids in sorted order. Feedback cycles through
the type's values by index; `celebrationLine` is F2's rule with `pick` the first line. Defaults
(the lab's `newSim`): program 2, `cohabitants`, `strained`, free and never purchased, 76 months, an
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

**`components/dev/sandbox-client.ts`**: `createSandboxClient(fixture, live: QueryClient)`, a port of
`capture-client.ts` (queries never fetch, retries off, mutations throw). It copies every query whose
key starts `['sanity']` from the live client and seeds the profile, runs, completions, days and
swaps of the run in hand, and events, under F1's keys for `fixture.userId`.

**`components/dev/fixture-provider.tsx`**: `FixtureProvider({ fixture, region = 'today', bare,
nav, children })` nests the sandbox client, `AuthContext` (a signed-in `fixture-user`),
`OverridesCtx` (`hooks/overrides.ts`: the clock, entitlements, store offer and account every F4
hook reads first), an inert nav (`region` fixed, `full: null`, every method a no-op unless `nav`
overrides it) and, unless `bare`, a `Stage` with the one `Region`.

**Scenarios.** `components/dev/scenario.ts`:

```ts
export type Scenario = { id: string; group: string; label: string
  fixture?: FixtureName | { name: FixtureName; patch: Partial<FixtureSpec> }   // default 'first'
  region?: RegionId; bare?: boolean /* no stage: a full screen */; nav?: Partial<AppNav>
  render(): ReactNode }   // any component; called inside the FixtureProvider
```

Each `components/dev/scenarios/{today,program,onboarding,account,me,notifications,paywall,ending}.tsx`
exports `scenarios: Scenario[]` holding one entry `{ id: '<slice>.stub', group: '<slice>', ... }`
that renders the slice's stub from a fitting fixture (`today.stub` from `waiting`, `program.stub`
from `subscriberMid`, `me.stub` from `subscriberMid`, `paywall.stub` from `locked`, `ending.stub`
from `finished`, the rest from `first`). The file then belongs to the slice. `ui-capture.tsx` lists
`components/dev/scenarios.ts` (the eight lists joined), builds `FixtureContent` from the live cache
(first fetching the sequences of programs 2 and 3 and showing a `Spinner` until they settle), and
renders the chosen scenario in a `FixtureProvider`. Its test ids and labels are unchanged
(`ui-capture-index`, `ui-capture-item-<id>`, `ui-capture-current`, `ui-capture-next`,
`ui-capture-end`), so `maestro/capture-ui.yaml` and `capture-loop.yaml` run as they are.

### 4.14 The dev door, the dev panel, the stubs

Dev builds only. Dev text is literal: it is not user-facing copy.

**`utils/local/dev-overrides.ts`**: a module store, mirrored to `kv`, of `{ entitlements: 'store' |
'free' | 'oneShot' | 'premium' | 'lapsed' | 'loading'; clockOffsetMs }`. `oneShot` holds the run in
hand's program; `lapsed` is nothing held with `everPurchased: true`. This is how locked states are
reached with no RevenueCat key (A §12 row 12).

**`components/shell/dev-door.ts`**:

| Function | Does |
| --- | --- |
| `signInSeeded(which: 'a' or 'b')` | `supabase.auth.signInWithPassword` with 02 §4.12's users (`test@goodpartner.local`, `free@goodpartner.local`, the seed's password). Local stack only; a failure is shown in the panel |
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

**Stubs.** Each file has the A §6.6 export and this body. `StubLabel` (`components/dev/stub.tsx`)
draws the name centred on canvas with `testID="stub-<name>"` and any buttons given.

| File | Export | Stub body |
| --- | --- | --- |
| `components/today/today-region.tsx` | `TodayRegion` | `StubLabel`; an effect calls `onArrived()` when `fresh` |
| `components/program/program-region.tsx` | `ProgramRegion` | `StubLabel` with a button calling `nav.closeProgram()` |
| `components/program/program-screen.tsx` | `ProgramScreen`, `ProgramScreenProps` | `StubLabel`; in the locked form a button calling `onStart` |
| `components/program/other-programs-sheet.tsx` | `OtherProgramsSheet` | A `Sheet` (`open`, `onClose`) holding `StubLabel` |
| `components/program/done-action-sheet.tsx` | `DoneActionSheet` | A `Sheet` open while `target` is set |
| `components/scenes/onboarding-scene.tsx` | `useOnboardingScene` | `{ hud: {}, regions: <Region id="wizard"><StubLabel /></Region> }`. Not the door |
| `components/onboarding/account/account-step.tsx` | `AccountStep` | `StubLabel` with a button calling `onDone` |
| `components/onboarding/account/sign-in-flow.tsx` | `SignInFlow` (with optional `registerBack`, 09) | `StubLabel` with a button calling `onBack` |
| `hooks/use-analysis.ts` | `useAnalysis`, `AnalysisInput` | `{ status: 'fallback', text: input?.fallback ?? '' }` |
| `hooks/use-auth-link.ts` | `useAuthLink` | Nothing |
| `utils/supabase/api/auth.ts` (edit) | `ensureGuestSession`, `linkApple`, `linkGoogle`, `claimEmail`, `sendSignInEmail`, `verifyEmailCode`, `resendConfirmation`, `signInWithApple`, `signInWithGoogle` (10 A), `AuthOutcome` | Each new function rejects with `Error('not built')`; what exists is kept |
| `components/me/me-region.tsx` | `MeRegion` | `StubLabel` |
| `components/me/clock-setting-sheet.tsx` | `ClockSettingSheet` | A `Sheet` open while `which` is set |
| `components/notifications/notifications-host.tsx` | `NotificationsHost` | `null` |
| `hooks/use-notification-ask.ts` | `useNotificationAsk`, `useCanRemindLater` | `{ due: false, ask: async () => 'notNow' }`; `true` |
| `hooks/use-notification-permission.ts` | `useNotificationPermission` | `{ status: 'undetermined', request: async () => false, openSettings() {} }` |
| `utils/notifications/device.ts` | `clearDeviceNotifications` (12 A2) | Resolves, does nothing |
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
  region: RegionId; full: FullScreen | null; sheetOpen: boolean; view: TodayView; runStatus: 'active' | 'completed' | null; entitlements: Entitlements
  access(slot: number): Access; key: DayKey; anchorKey: DayKey | null   // sequenceAnchor's
  softOfferSeen: boolean; firstSeenOn: DayKey | null; launch: boolean; letterAsked: boolean }
export type PaywallPlan = { open: false } | { open: true; variant: PaywallVariant
  presentation: 'full' | 'over'; stamp: null | { soft: true } | { firstSeenOn: DayKey } }
export function planPaywall(trigger: PaywallTrigger, f: NavFacts, internal?: boolean): PaywallPlan
export type NotificationPlan = 'drop' | 'hold'
  | { notToday: boolean; go: boolean; intent: boolean; paywall: PaywallTrigger | null }
export function planNotification(type: NotificationType, action: 'didIt' | 'notToday' | undefined, f: NavFacts): NotificationPlan
export function planBack(f: Pick<NavFacts, 'region'>): 'closeProgram' | 'goToday' | 'system'
```

`planPaywall`: closed unless `home` and `ready`, and when a full screen is up unless `internal`
(the `upgrade` step). Then by trigger:

| Trigger | Opens when | Variant, presentation, stamp |
| --- | --- | --- |
| `soft` | The camera is on `today`, no sheet is open, `softOfferWindow({ view })`, `softOfferDue({ slot, shown: softOfferSeen, entitlements })` | `soft`, `over`, `{ soft: true }` |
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

Check cases: each trigger opening and each reason it stays closed (one case per row above and per
closed reason); `gate` on the fixtures `stageOneDoneFree` and `locked` gives `launch` with `launch`
true, `standard` without, and `return` when `firstSeenOn` is an earlier key (the lab's `returning`);
a stamp is named only when none stood; a `reminder` stamps the anchor and not today; a tap on each
of the nine types against a locked user, an open user and a full screen up; `didIt` sets the intent
only on a card; `planBack` for the five regions.

### 5.2 `hooks/loop/adapt.ts`

```ts
export function instantToWall(i: Instant): WallMs                       // toWall(new Date(i))
export function wallToInstant(ms: WallMs): Instant                      // fromWall(ms).toISOString()
export function stampForKey(key: DayKey): Instant                       // wallToInstant(msOfKey(key) + 12 h)
export function keyOfStamp(i: Instant | null): DayKey | null            // keyOf(instantToWall(i))
export function toSettings(p: ProfileRow | null, d: { morning: Clock; evening: Clock }): Settings
export function toLoopRun(run: RunRow, completions: CompletionRow[], actions: Record<string, Action>, primary: DimensionId): LoopRun
export function toDayRows(rows: DayRowDb[]): Record<DayKey, DayRow>
export function toShape(p: Program): ProgramShape
export function pickRun(runs: RunRow[]): { inHand: RunRow | null; history: RunRow[] }
```

`toLoopRun` maps each id through the library; an id the CMS no longer holds becomes `{ id,
intensity: 'easy', feedbackType: 'reaction', dimension }` with the dimension of that slot's
completion, else `primary` (the view still derives; `loop.action(slot)` is null).

`adapt.check.mjs` sets `process.env.TZ = 'Europe/London'` on its first line:

1. `2026-12-02T10:15:00.000Z` reads as wall 10:15 on 2 December and writes back the same instant.
2. `2027-07-01T08:00:00.000Z` reads as wall 09:00 (summer time) and writes back the same instant.
3. A reminder set at wall 18:30 on 28 March 2027 (the day the clocks go forward) is stored as
   17:30Z and reads back 18:30.
4. Wall 01:30 on 28 March 2027 (inside the gap) round-trips to 02:30: within one hour, never a day.
5. Wall 01:30 on 31 October 2027 (ambiguous) takes the earlier instant and reads back 01:30.
6. `keyOfStamp(stampForKey(k)) === k` for `2027-03-27`, `-28`, `-29`, `2027-10-31`, `2026-12-31`.
7. `toSettings(null, d)` is the defaults; a profile's times and `morningTimeChangedOn` map across.
8. `toDayRows` keys by day and converts both instants; `toLoopRun` keeps slot order, maps the
   three fields, and gives the placeholder for a missing id.
9. `pickRun`: active wins over a later completed; with none active the latest completed is in hand
   and the earlier ones are history, oldest first; an abandoned run is in neither.

`adapt-zone.check.mjs` sets `Pacific/Chatham` and repeats 1 (it reads as wall 00:00 on 3 December,
UTC+13:45, and writes back the same instant) and 6.

### 5.3 `hooks/loop/derive-loop.ts`

```ts
export type LoopInputs = { now: WallMs; profile: ProfileRow | null; runs: RunRow[]; completions: CompletionRow[]
  days: DayRowDb[]; swaps: SwapRow[]; programs: Program[]; actions: Record<string, Action>
  steps: ScoreSteps; weeklyTarget: number; defaults: { morning: Clock; evening: Clock }; entitlements: Entitlements }
export function deriveLoop(i: LoopInputs): Omit<Loop, 'status'>
```

Check cases: no runs gives `no-program`, `position: null`, `scores` the baseline; a null baseline
gives null `scores` and `startScores`; loading entitlements give `pending` before a locked slot;
`scores` adds `perAction` for each completion and `completionBonus` for each completed run's
primary; `startScores` of a second run equals the first run's final `scores`; `history` holds the
finished run with its completions. The fixtures check (5.9) covers the views.

### 5.4 `hooks/store-rules.ts`

```ts
export function entitlementsOf(info: { entitlements: { active: Record<string, unknown> }
  allPurchasedProductIdentifiers: string[]; managementURL: string | null }, premiumId?: string):
  Entitlements & { managementUrl: string | null }
export function storeOfferOf(o: { current: { identifier: string; metadata?: Record<string, unknown> } | null } | null): StoreOffer
```

`premiumId` defaults to `process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID ?? 'premium'`.
`programs` are the `n` from 1 to 8 with `program_<n>` active, ascending. `everPurchased` is a
non-empty `allPurchasedProductIdentifiers`. `storeOfferOf`: null or no current offering is `status:
'none'`; else `ready`, `launch` when `metadata.pricing === 'launch'` or the identifier is `launch`
(13's default), `launchEnds` only when `metadata.launchEnds` is a real `YYYY-MM-DD`, `headline`
only when a non-empty string. Cases: premium alone; `program_3` and `program_1` give `[1, 3]`;
`program_9` and `program_x` ignored; nothing active with one past purchase gives the lapsed shape;
each `storeOfferOf` branch, and a `launchEnds` of `"soon"` gives null.

### 5.5 `hooks/account-of.ts`

`accountOf(user: UserLike | null): Account | null`, reading `is_anonymous`, `email`, `new_email`,
`email_confirmed_at`, `app_metadata.providers`. Cases, as 10 §5.1 lists them: null gives null; a
bare guest is `via: 'guest'`; a guest with `new_email` is `via: 'email'`, unconfirmed, with that
address; a provider list holding `apple` is `apple`, confirmed, `hidden` by F2's `hiddenEmail`;
`google` likewise and never hidden; a confirmed email account. S3b later points `useAccount` at its
own `accountOf` (10's foreign edit) and deletes this file.

### 5.6 `hooks/enrol-plan.ts`

```ts
export type EnrolReason = 'no-profile' | 'active-run' | 'already-done' | 'locked' | 'store-pending' | 'no-program' | 'bad-sequence'
export class EnrolError extends Error { constructor(readonly reason: EnrolReason) }
export type EnrolPlan = { kind: 'existing' } | { kind: 'insert'; profile: ProfileKey; sequence: string[]; programName: string }
export function planEnrolment(i: { programId: number; living: LivingSituation | null; state: RelationshipState | null
  runs: RunRow[]; programs: Program[]; sequences: ProgramSequence[]; actionIds: string[]; entitlements: Entitlements }): EnrolPlan
```

In order: no living situation or state throws `no-profile`; an active run of this program is
`existing`, of another throws `active-run`; a completed run of this program throws `already-done`;
`canStart({ programId, priorRuns: completed runs, entitlements })` `locked` or `pending` throws
`locked` or `store-pending`; the program must exist; the profile is `profileKey(living, state, k =>
sequences.some(s => s.profile === k))`; the sequence is that document's 20 `action` ids, which must
be 20, distinct and all in `actionIds`, else `bad-sequence`. Cases: one per branch; `ldr` and
`drifting` take `ldr-drifting` when it exists and fall back as F2's rule does; a sequence of 19, a
repeated id and an unknown id each throw.

### 5.7 `hooks/onboarding-patch.ts`

```ts
export const TOGETHER_MONTHS_MAX = 1200
export type OnboardingReason = 'guest' | 'scores-incomplete' | 'together-out-of-range' | 'write-mismatch'
export class OnboardingError extends Error { constructor(readonly reason: OnboardingReason) }
export function onboardingProfilePatch(r: OnboardingResult, existing: { baselineScores: Scores | null }): Partial<ProfileRow>
export function completeOnboardingSteps(i: { onboarded: boolean; activeRun: boolean }): ('answers' | 'enrol' | 'stamp')[]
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
7. `completeOnboardingSteps`: fresh gives `answers, enrol, stamp`; an active run with no stamp
   gives `answers, stamp`; onboarded with an active run gives `[]`; in every result `stamp` is last
   and never precedes `enrol`.

### 5.8 `hooks/next-offer-of.ts`

`nextOfferOf(i: { programs: Program[]; state: RelationshipState; scores: Scores; completedIds:
number[]; after: number[]; copy: ReasonCopy; nameOf(d: DimensionId): string }): NextOffer`. It is
F2's `nextPrograms` over `toShape`d programs, `after` being the finished program's `nextPrograms`;
`recommended` is the first of the ranking with `programReason`, `others` the rest in order with
theirs, `locked` as returned. `copy` is `Copy.today.programScreen.scoreReason` and `.otherReason`.
Cases: a finished program is never offered; the first of the ranking is recommended; an empty
ranking gives `recommended: null` and `others: []`; `locked` carries `toGo`.

### 5.9 `components/dev/fixtures.check.mjs`, `sandbox-client.check.mjs`

Synthetic content built in the check: eight programs, forty actions whose dimensions cycle the
six, every sequence's slot 4 `vulnerable` and the rest `easy`, sequences for `canonical` and
`drifting`. For each of the fourteen fixtures: `deriveLoop` over its data gives exactly the view in
§4.13's table; its `now` is the table's; its profile carries six baseline scores and months in
range; every completion's `dayKey` is `dayKey` of its own time. Also: `finished` gives
`programEndStep` `choose`, with `momentSeen: false` gives `moment`, with letter `sealed` gives
`letter`; `finished` holding only `programs: [2]` gives `upgrade`; `secondProgram` has `startScores` above the baseline in the first
program's primary; `fixture('locked', c, { paywallSeenDaysAgo: 3 })` gives `return` from
`planPaywall('gate')`. `sandbox-client.check.mjs` is the old `capture-client` check on the new
name: seeded keys read back, nothing fetches, a mutation throws.

## 6. Contracts

**Provides** A §6.6, all of it, with these tightenings (no name or shape there changes):

| Point | Tightening |
| --- | --- |
| `AppNav.purchased`, `closeLetter` | Never pull the next card; S1 does (07 §4.10b) |
| `AppNav.openPaywall` | A no-op when its plan is closed; callers need not pre-check |
| `FullScreen` `presentation: 'over'` | Drawn bare by the host (13 A3) |
| `useStillness` | False while a sheet or the keyboard is up; restarts on arming (13 A2) |
| `Loop.history[n].swaps` | Always `[]`; `Loop.startScores` is the scores before this run's first completion |
| `LoopActions` | Throw `LoopError` (`hooks/loop/loop-error.ts`: `not-ready`, `no-card`, `no-more`, `no-swaps-left`, `already-swapped`, `no-swap-target`, `too-long`) or the database error; `SandboxError` inside a fixture |
| `useEntitlements` | Adds `source` |
| `useMilestones().acknowledge` | Resolves after the refetch |
| `NextOffer` | Adds `status` |
| `useCompleteOnboarding` | Answers, then the run, then the stamp; safe to repeat; rejects a bare guest |
| `Account` | No longer provisional (10 D) |
| Stubs | `SignInFlow` accepts an optional `registerBack`; `useOnboardingScene`'s stub is not the dev door |
| `stage_complete` | Acknowledged by S1; `program_complete` by S7's `ProgramMoment` |

Added, real (amendment A3): `useStoreOffer`, `StoreOffer`, `storeOfferingsQueryKey`, `useProfile`,
`utils/local/today.ts`'s four functions, `AuthContext`, `Scenario`, `fixture`, `FixtureName`.

**Consumes** A §6.1 (types), §6.2 with 02's added keys and its retry-safe inserts, §6.3 with 03's
added functions (`softOfferDue`, `softOfferWindow`, `afterPurchase`, `letterOk`, `sequenceAnchor`,
`nextPrograms`, `programReason`, `beatOf`, `hiddenEmail`, `together`), §6.4 with 04's fetchers,
query keys and `COPY_FALLBACK`, §6.5 (`IconButton`, `Button`, `ThemedText`, `Spinner`, `Sheet`).

**Requests from sibling specs, and what F4 did with each:**

| Request | Answer |
| --- | --- |
| 07 A1: `utils/local/today.ts` | Taken as written |
| 07: no automatic paywall at action 6; `startScores` meaning | Taken |
| 08 A1: `DoneActionSheet` mounted once by the home scene | Taken, first form (state private to the nav) |
| 08 A3: no back icon on `board` from the shell | Taken; Android back stays the shell's |
| 09 A1: `SignInFlow.registerBack` | The stub accepts it; who draws Back is between 09 and 10 |
| 09 A2: the dev door outside the onboarding stub | Taken: the shell's "Dev" chip, on both scenes |
| 10 A: `signInWithApple`, `signInWithGoogle` | Stubbed to reject. `AuthFailure` is S3b's to add |
| 10 B, D: `accountOf` in S3b's `auth-rules.ts` | F4 ships `hooks/account-of.ts` on the same cases so `useAccount` is real in wave 2; S3b swaps the import |
| 10 C: the run before the stamp, a repeat safe | Taken, with one difference: a repeat for a user with an active run and no stamp still writes the stamp (writing nothing would strand them in onboarding) |
| 11: the write throws, the baseline in the same update, the profile refreshed before Today | Taken (§4.11) |
| 11: a scenario renders any component in the sandbox | Taken (`Scenario.render`) |
| 12 A1, 13 A1: launch pricing | One real hook, `useStoreOffer()` in `hooks/use-store-offer.ts`. **Refused:** the name `useLaunchPricing`, and stubbing S6's `hooks/use-store.ts` (S6 keeps that file for packages and purchases and reads this hook) |
| 12 A2: `clearDeviceNotifications` awaited at sign-out and delete | Taken; F4 creates the no-op stub |
| 12 §6: `handleNotification` routing | Taken as stated |
| 13 A2: `useStillness` and sheets | Taken; the reader is `useModalOpen()` in `stage.tsx` |
| 13 A3: `over` drawn bare | Taken |
| 14 A4, and `acknowledge` after the refetch | Taken |
| 01: Maestro flows and `capture-ui.sh` name deleted ids | Fixed in §7 |

## 7. Files

All under `good-partner/src/` unless shown. C create, R rewrite, E edit, D delete.

| File | | Job |
| --- | --- | --- |
| `app/index.tsx` | R | Renders `AppShell` |
| `app/_layout.tsx` | E | `configureRevenueCat()` with the listener; providers kept |
| `components/shell/app-shell.tsx` | C | Gates, `AppStage`, the scene, the cut, the dev chips, the mounted-once hooks |
| `components/shell/hand-off.ts` | C | The onboarding hand-off store |
| `components/shell/nav.tsx` | C | `NavProvider`, `useAppNav`, the types of A §6.6 |
| `components/shell/nav-rules.ts`, `.check.mjs` | C | §5.1 |
| `components/shell/full-screen-host.tsx`, `full-screen-frame.tsx`, `motion.ts` | C | §4.5 |
| `components/shell/use-stillness.ts`, `touch.ts` | C | §4.6 |
| `components/shell/dev-door.ts` | C | §4.14 |
| `components/scenes/home-scene.tsx` | C | §4.2 |
| `components/tab-bar.tsx` | E | Two test ids |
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
| `components/dev/ui-capture.tsx` | E | Lists the scenarios, renders through `FixtureProvider` |
| `components/dev/dev-panel.tsx`, `region-sheet-probe.tsx`, `stub.tsx` | C | §4.14 |
| The 22 created stub files of §4.14 | C | Then each belongs to its slice |
| `good-partner/maestro/02-profile.yaml`, `capture-signed-in.yaml`, `capture-tabs.yaml` | D | They name screens that are gone |
| `good-partner/maestro/shell-smoke.yaml` | C | Dev panel, guest from `waiting`, `stub-today`, the two tabs, each full screen up and closed |
| `good-partner/scripts/capture-ui.sh` | E | Comments and any id that no longer exists; the flow is unchanged |

**Foreign edits** (A §3.9; signatures kept, listed in the hand-back):

| File (owner) | Edit |
| --- | --- |
| `components/stage/stage.tsx` (frozen kit) | §4.4 edit 1: the region modal counter and `useModalOpen()` |
| `components/sheet.tsx` (frozen kit) | §4.4 edit 2: close when the camera leaves the sheet's region |
| `utils/supabase/api/auth.ts` (S3b) | The stubbed new functions and `AuthOutcome` |
| `utils/sanity/types/app-config.ts` (F3) | Remove `AppDimension` if nothing imports it (04 §4.5) |

## 8. Gallery scenarios

F4 draws no lab still. It ships the eight `<slice>.stub` scenarios of §4.13, which each slice
replaces with its own list.

## 9. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` green and a commit.

1. **The two hosting forms on stubs** (the riskiest). The two kit edits; every stub file of §4.14;
   `stub.tsx`; `app-shell` with the gates and one stage; `home-scene` with stub regions and the tab
   bar; `nav.tsx` with the camera methods and a bare `full` state; `full-screen-host`, the frame,
   `motion.ts`; `region-sheet-probe`; a first dev panel (camera, force each full screen, the probe,
   the two shell sheets). True after: the stub app compiles end to end. Proof: the three commands;
   `stage`'s and `region-kept`'s checks still pass.
2. **Adapters and the derivation.** `adapt.ts`, `derive-loop.ts`, `loop-error.ts` and their three
   checks. Proof: `node --test src/hooks/loop/*.check.mjs`.
3. **Clock, local, session.** `utils/local/**`, `use-now`, the auth context, `use-profile`,
   `overrides.ts`. True after: the scene follows the session and the profile.
4. **Store.** `utils/revenuecat.ts`, `store-rules` + check, `use-entitlements`, `use-store-offer`,
   the mirror, `dev-overrides`. Proof: the check; `rtk proxy grep -rln "react-native-purchases" src`
   lists only `utils/revenuecat.ts`.
5. **`useLoop` and `useLoopActions`.**
6. **Fixtures and the gallery.** `fixtures.ts` + check, the sandbox client + check,
   `fixture-provider`, `scenario.ts`, the eight scenario files, `ui-capture`. Proof:
   `node --test src/components/dev/fixtures.check.mjs` (fourteen fixtures and the extra cases).
7. **Routing.** `nav-rules` + check, the full `NavProvider`, stamps, the ending, notifications, the
   milestone replay, `use-stillness`, Android back.
8. **Enrol and complete onboarding.** `enrol-plan`, `onboarding-patch` and checks, the two hooks,
   `hand-off.ts`. Proof: the two checks, naming the bug cases in their titles.
9. **The other hooks.** Settings, account (+ check), letter, milestones, next offer (+ check), sign
   out, delete.
10. **The dev door and the full dev panel.**
11. **Analytics, Maestro, the capture script.**
12. **The walk and the hand-back.** If amendment A2 is granted: one Metro, one simulator, the local
    stack as F1 left it, and §10's walk by hand and with `shell-smoke.yaml`. If not: nothing is
    run, and "As built" says so. Then fill "As built".

## 10. Acceptance

- `npm run typecheck`, `npm run lint`, `npm run check` from `good-partner/`: zero errors, zero
  warnings, every check passing.
- `node --test src/components/dev/fixtures.check.mjs`: each of the fourteen fixtures gives the view
  §4.13 names.
- `node --test src/hooks/onboarding-patch.check.mjs`: the cases titled for #42/#51 and "120 years"
  pass, and each fails if its guard is removed.
- Every file of §4.14's table exists with its export: each is imported by the shell, the home
  scene, the host or a stub scenario, so `npm run typecheck` proves the exports, and `ls` shows
  the paths.
- `git diff --stat feat/v1-app...` touches only §7's paths.
- The gallery lists eight scenarios, `today.stub` to `ending.stub`, one per slice.
- The walk (task 12): from a fresh install the "Dev" chip opens the door; a guest from `waiting`
  lands on `stub-today`; the tab bar pans to `stub-me` and back; the dev panel pans to
  `stub-program` and `next`; each of the four full screens rises and closes (the paywall by its
  close and by its purchase button, which raises the letter stub once and never again); with the
  `finished` fixture the ending walks moment, letter, `next`; the region probe opens and closes on
  each kept region and closes itself when the camera is moved from the panel; the entitlement
  override turns the `locked` fixture's view from Locked to a card; "+1 day" moves the day key.

## 11. Left for the device pass

A sheet inside a region under the camera on both platforms, and whether TalkBack stays inside it
(the region form has no Android isolation after edit 1); the full screen's rise and the soft
offer's panel over a live Today; the keyboard inside `FullScreenFrame`; hardware back on each
screen; a cold-start notification tap held until the loop is ready; real customer info, a guest's
purchases following the account when it is linked, and a restore on a second device; the morning
boundary crossed with the app open, and a time-zone change; sign out and delete reloading cleanly.

## 12. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | Sheets under the camera cannot be seen working in wave 2 (A §12 row 8) | The region form with the two kit edits; the shell's own sheets in the overlay. If the device pass fails the region form, wave 4 moves `Sheet` to an overlay portal behind the same props |
| 2 | How a day key crosses a timestamp column | Local noon of the key, read back by calendar date (§4.3). One function pair to change |
| 3 | The onboarding hand-off needs `onComplete()` after the mutation | Held, with a 2 s release (`HAND_OFF_RELEASE_MS`) |
| 4 | A lost stamp write | The offer may show once more in a later session. Accepted |
| 5 | `everPurchased` (A §12 row 12) | `allPurchasedProductIdentifiers` non-empty; with no key access is open and locked states come from the dev override |
| 6 | Launch pricing's source | `metadata.pricing === 'launch'` or the identifier `launch` (13); unknown is standard |
| 7 | Months together: the floor and ceiling | 1 to 1200 (`TOGETHER_MONTHS_MAX`, the server's bound); S3a's steppers stop lower |
| 8 | The clock ticks each minute, so `useLoop` consumers re-render each minute | Accepted; the boundary is at most a minute late |
| 9 | An onboarded user with no run (`no-program`) | Unreachable through the app (the stamp follows the run). Today's region shows what S1 draws for it |
| 10 | A seeded sign-in needs email and password enabled on the local stack | The guest door works on any stack; the seeded door shows the error |
| 11 | Dev strings and stub labels are literals | Not user-facing; dev builds and stubs only |
| 12 | The first "Not today" as a device flag (A §6.6, provisional) | A device flag, in `utils/local/today.ts` |
| 13 | A fixture's "one more" depends on action 4 being `vulnerable` | True in the check's content and in `revision` for program 2 today; the gallery shows what the dataset holds |

## As built

## Contract amendments requested

**A1. Two edits to frozen kit for the region form of sheets (A §6.5).** In
`components/stage/stage.tsx`: `useModalOverlay(open)` called inside a region counts apart and does
not hide the world from the screen reader, and a new export `useModalOpen(): boolean` reports
either count. In `components/sheet.tsx`: a sheet inside a region calls `onClose()` when the camera
leaves its region. Every existing signature is kept. Why: as the kit stands a sheet inside a region
hides itself from VoiceOver and TalkBack (the world it lives in is hidden while it is open), and a
sheet left open in a kept region keeps the HUD covered after the camera has gone. `useModalOpen` is
also the reader 13 A2 asks for. Built on in §4.4, §4.6.

**A2. A §3.8 for F4 only: one Metro and one simulator.** Wave 2 holds one slice, so the machines
are not shared. Why: F4's acceptance (A §5) and risk 8 ask that the app reach the stubs and that
the hosting forms be proven, which cannot be shown by compiling. If refused, task 12 runs nothing
and wave 4 walks §10. Built either way.

**A3. Additions to A §6.6, F4, real.** `hooks/use-store-offer.ts`: `StoreOffer`, `useStoreOffer()`
(§4.8), with `storeOfferingsQueryKey` in `hooks/query-keys.ts`, in place of 12 A1's
`useLaunchPricing` and 13 A1's stub in `hooks/use-store.ts`. `useEntitlements()` gains `source`.
`NextOffer` gains `status`. `hooks/use-profile.ts`: `useProfile()`. `utils/local/today.ts`:
`getDealtMark`, `setDealtMark`, `hasSeenNotToday`, `markNotTodaySeen`. `contexts/auth-context.tsx`
exports `AuthContext`. `components/dev/scenario.ts`: `Scenario`; `components/dev/fixtures.ts`:
`fixture`, `FixtureName`, `FixtureSpec`. Why: each is read by two or more slices (§6's table).

**A4. Additions to A §6.6's stub list.** `utils/notifications/device.ts`
`clearDeviceNotifications(): Promise<void>` (S5); `signInWithApple()` and `signInWithGoogle()` in
`utils/supabase/api/auth.ts` (S3b); the optional `registerBack` on `SignInFlow`. Why: 12 A2, 10 A,
09 A1.

**A5. Meanings in A §6.6.** `useCompleteOnboarding`'s comment becomes "the answers, then the run,
then `onboarding_completed_at`; safe to repeat; rejects a bare guest". `purchased()` does not pull
the next card (S1 does). `presentation: 'over'` is drawn bare by the host. The stub of
`useOnboardingScene` is a label, and the dev door is the shell's. `stage_complete` is acknowledged
by S1. The shell draws no back icon on `board`. Why: §6's table; each is how two specs already meet.
