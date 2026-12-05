---
name: v1-app-build-01-ground
description: Build spec for slice D0 Ground (wave 0) of the v1 app build (2026-12-05). The exact deletion list in five stages as git commands, the keep list, the trim to every kept file that imported something deleted, the placeholder app/index.tsx, types/domain.ts, and what content.check.mjs and the dev gallery are cut to. Proven by a dry run on a copy of the tree.
---

# v1 app build 01: Ground (D0)

5 December 2026. Wave 0, runs alone. Architecture: `2026-12-05-v1-app-build-00-architecture.md`
("A"). Paths are relative to `good-partner/src/` unless they start with `good-partner/`, `docs/`,
`supabase/` or `studio-gp/`.

Every list here was proven by a dry run: the tree was copied to a scratch folder, each stage below
applied in order, and after the last stage `npm run typecheck`, `npm run lint` and `npm run check`
were all at zero (162 checks pass, from 471) and `npm run check:content` passed against `revision`
(9352 checks, 107 actions). 214 files are deleted, 9 are trimmed, 1 is replaced, 1 is created. If
the builder's tree differs from what this spec says (a path missing, an extra error), the tree has
moved since 2026-12-05 01:40: stop and report rather than improvise.

---

## 1. Goal and scope

When D0 is done:

- The app is its kit: the stage, the frozen shared kit (A §4.1), the UI parts F5 owns, the
  onboarding machinery S3a keeps, the table poses S1 and S7 adapt, auth, analytics, RevenueCat
  configuration, SQLite, the app-config read and the dev gallery.
- `app/index.tsx` is a placeholder: the auth and config gates, one empty stage resting on `today`,
  and the two dev buttons (UI capture, time scale).
- `types/domain.ts` exists, verbatim from A §6.1.
- Nothing imports the old Sanity types, the old Supabase api, the old data hooks or `Copy`, except
  `hooks/use-app-config.ts` (which imports `Copy` and the app-config trio).
- `npm run typecheck`, `npm run lint`, `npm run check` at zero errors and zero warnings;
  `npm run check:content` runs and passes.

Out of scope, and who owns it:

| Not D0's | Owner |
| --- | --- |
| Any new behaviour, any rewrite of a kept file beyond the trims in §4.3 | Every later slice |
| `constants/copy.ts` (stays as it is) | F3 replaces |
| `utils/supabase/types/database.ts` (stays as it is) | F1 replaces |
| The shell, the fixtures, the scenario lists | F4 |
| `good-partner/maestro/**` and `scripts/capture-ui.sh` (they name test ids of deleted screens; no check runs them) | F4 |
| `supabase/**`, `studio-gp/**`, `docs/**` | Not touched |
| `package.json`, `bun.lock`, `app.json`, `eas.json` | Frozen (A §3.10) |

---

## 2. Sources

Precedence as A §2. For this slice the binding sources are A §4.2 (the fate table), A §4.1 (who
owns what after), A §5 "D0 Ground", A §6.1, D §14 ("Removed") and M §5 (which checks go). No lab
renderer applies: D0 draws nothing new.

---

## 3. What exists

The tree on `feat/v1-app` at `7ab6b01`: 348 files under `src/`, typecheck 0, lint 0,
`npm run check` 471 pass (ledger baseline). Nothing is ported by D0. Every file D0 deletes that a
later slice ports is read by that slice from `git show master:good-partner/src/<path>` (A §3.12).

---

## 4. What is built

### 4.1 Deleted (214 files, five stages)

Run from `good-partner/src/`. Each stage ends with `npm run typecheck && npm run lint && npm run check`
from `good-partner/`, and a commit. The stages go consumers first, so each one leaves typecheck at
zero; if a stage shows an error only in a file a later stage deletes, note it and go on.

**Stage 1. Screens and the old capture catalog (23 files).** A §4.2 rows: home scene, check-in,
onboarding scene, celebrations, reminder card, dev capture; `table/side-deck` moves here from the
table row because it imports `scenes/home/today-controller`.

```sh
git rm -r components/scenes components/celebrations
git rm components/reminder-card.tsx components/table/side-deck.tsx \
  components/dev/capture-scenarios.tsx components/dev/capture-fixtures.ts \
  components/dev/capture-fixtures.check.mjs components/dev/capture-write.ts
```

`components/scenes` holds exactly `home-scene.tsx`, `home/` (seven files), `check-in.tsx`,
`onboarding-scene.tsx`. `components/celebrations` holds `action-end`, `celebration-error`,
`celebration-host`, `director` and its check, `program-end`, `week-end`.

**Stage 2. Onboarding, paywall, program offer, the tray (34 files), then the auth trim.**

```sh
git rm -r components/onboarding/steps components/paywall components/program
git rm components/onboarding/{round-plate.tsx,rounds.ts,rounds.check.mjs,shelved.ts,use-shelve.ts,program-meta.tsx,wizard.tsx,wizard-trail.ts,wizard-trail.check.mjs,flatten-steps.ts,flatten-steps.check.mjs,step-registry.tsx,step-types.ts,step-hud.tsx,note-card.tsx,spider-graph.tsx} \
  components/onboarding/inputs/{select-one-input.tsx,select-many-input.tsx} \
  components/ui/{tray.tsx,tray-motion.ts,tray-motion.check.mjs}
```

`components/onboarding/steps` holds exactly the ten files A §4.2 names (`welcome`, `quiz`, `note`,
`results`, `program-overview`, `bridge`, `paywall`, `account-creation` steps, `post-auth-route` and
its check). `ui/tray` moves here from stage 3 because it imports `onboarding/step-hud`. Then apply
the `api/auth.ts` trim (§4.3).

**Stage 3. Table and UI parts (40 files), then the motion trim.**

```sh
git rm components/table/{cascade.tsx,cascade-pose.ts,cascade-pose.check.mjs,chips.tsx,figure-burst.tsx,plaque.tsx,book.tsx,emblem.tsx,popup-page.tsx,week-badge.tsx,week-pose.ts,week-pose.check.mjs,program-deck.tsx,corner-envelope.tsx,welcome-field.tsx,welcome-field-layout.ts,welcome-field-layout.check.mjs,landing.check.mjs,stamp.tsx,use-stamp.ts}
git rm components/ui/{streak-piece,day-numeral,week-track,board,tile,diary-list,history-list,future-week-sheet,extra-card,shuffle-sheet,tomorrow-card,kept-card,best-match-tag,score-rows,card-line,dealt-card,action-tags,kept-day-sheet,check-in-offer,score-delta-row}.tsx
```

Then apply the `constants/motion.ts` and `constants/motion-rounds.ts` trims (§4.3).

**Stage 4. Data hooks (24 files).**

```sh
git rm hooks/{use-access,use-subscription,use-check-ins,use-reminder,use-action,use-library,use-onboarding-steps,use-pages,use-programs,use-complete-day,use-completed-programs,use-completions,use-day-arrival,use-day-key,use-done-arrival,use-event-queue,use-extras,use-lifetime-stats,use-onboarding-note,use-profile-row,use-reflection-counts,use-save-note,use-shuffle-day,use-user-progress}.ts
```

**Stage 5. Rules and the old data layer (93 files).**

```sh
git rm -r utils/program utils/scoring utils/profile utils/onboarding utils/local utils/notifications utils/paywall utils/action
git rm utils/sanity/api/{action,library,onboarding-steps,pages,programs}.ts \
  utils/sanity/queries/{action,library,onboarding,pages,programs}.ts \
  utils/sanity/types/{action,library,onboarding,pages,paywall,program}.ts
git rm utils/supabase/api/{check-ins,completions,event-queue,extras,next-program,notes,onboarding-note,onboarding,profile,subscription,swaps,to-months,user-progress}.ts \
  utils/supabase/api/to-months.check.mjs \
  utils/supabase/types/{completions,event-queue,user-progress}.ts
```

`utils/program` is 33 files, `utils/scoring` 8, `utils/action` 5, `utils/paywall` 4,
`utils/notifications` 3, `utils/local` 3, `utils/profile` 2, `utils/onboarding` 2.

**Deleted beyond A §4.2** (for the hand-back), each by A's rule "stays only if it still compiles":

| File | Why it cannot stay |
| --- | --- |
| `components/onboarding/inputs/select-one-input.tsx`, `select-many-input.tsx` | Import `utils/sanity/types/onboarding`; their only reader was `quiz-step` |
| `hooks/use-complete-day`, `use-completed-programs`, `use-completions`, `use-day-arrival`, `use-day-key`, `use-done-arrival`, `use-event-queue`, `use-extras`, `use-lifetime-stats`, `use-onboarding-note`, `use-profile-row`, `use-reflection-counts`, `use-save-note`, `use-shuffle-day`, `use-user-progress` | Each imports the old Supabase api or `utils/program`; F4 writes their successors (A §6.6) |

(`use-action`, `use-library`, `use-onboarding-steps`, `use-pages`, `use-programs` are A §4.2's
"their hooks" of the Sanity row; `use-access`, `use-subscription`, `use-check-ins`, `use-reminder`
are named there.)

**Not deleted though A §4.2 names it:** `constants/motion-rounds.ts`. It is trimmed instead (§4.3),
because the kept kit reads three of its six exports. See "Contract amendments requested".

### 4.2 Kept (134 files)

| Directory | Files | Owner after D0 (A §4.1) |
| --- | --- | --- |
| `app/` | `_layout.tsx` (untouched), `index.tsx` (placeholder) | F4 |
| `components/` | `animated-icon.tsx`, `animated-icon.web.tsx`, `animation.tsx`, `app-status-bar.tsx`, `sanity-sync-provider.tsx`, `screen.tsx`, `sheet.tsx`, `state-view.tsx` | Frozen |
| `components/` | `tab-bar.tsx` | F4 |
| `components/` | `themed-text.tsx` | F5 |
| `components/dev/` | `capture-client.ts` and check, `primitives-gallery.tsx` (trimmed), `time-scale.tsx`, `ui-capture.tsx` (trimmed), `spike/` (eight files) | F4 (gallery: F5) |
| `components/onboarding/` | `hud-guard.ts`, `keyboard-lift.ts` and check, `move-ms.ts`, `screen-shell.tsx`, `step-motion.tsx`, `step-transition.ts` and check; `inputs/{field,number-input,option-row,text-input}.tsx` | S3a |
| `components/stage/` | all thirteen files | Frozen |
| `components/table/` | `card-back.tsx`, `deal-pose.ts` and check | Frozen |
| `components/table/` | `deck.tsx`, `use-deal.ts`, `stamp-pose.ts` and check | S1 |
| `components/table/` | `confetti.tsx`, `note-pose.ts` and check, `program-pose.ts` and check, `question-card.tsx`, `seal-view.ts` and check | S7 |
| `components/ui/` | `apple-button`, `button`, `card`, `dimension-tile`, `dimension-token`, `effort-meter`, `envelope`, `google-button`, `icon-button`, `icon`, `inline-notice`, `ledge`, `link`, `mark-art`, `navy`, `pill`, `section`, `select-mark`, `skeleton`, `spinner`, `stat-tiles` (21) | F5 |
| `constants/` | `copy.ts` (untouched) | F3 |
| `constants/` | `motion.ts`, `motion-rounds.ts` (both trimmed) | Frozen |
| `contexts/` | `auth-context.tsx` (untouched) | F4 |
| `hooks/` | `use-app-config.ts` (F3); `use-auth`, `use-color-scheme`, `use-color-scheme.web`, `use-onboarding-state`, `use-reduce-motion`, `use-screen-reader`, `use-sign-out` (trimmed) | F4 |
| `theme/` | `index.ts` and four checks | F5 |
| `types/` | `domain.ts` (new) | D0, then frozen |
| `utils/` | `cn`, `fill` and check, `haptic-gap` and check, `haptics`, `query-client`, `splash` | Frozen |
| `utils/` | `revenuecat.ts` (trimmed); `analytics/{index,redact}.ts` and check (untouched) | F4 |
| `utils/content/` | `filled.ts` and check | Frozen |
| `utils/sanity/` | `client.ts`, `invalidate.ts`, `{api,queries,types}/app-config.ts` (types trimmed) | F3 |
| `utils/sqlite/` | `client.ts`, `onboarding.ts` (untouched) | S3a |
| `utils/supabase/` | `client.ts`, `api/auth.ts` (trimmed) | S3b |
| `utils/supabase/types/` | `database.ts` (untouched) | F1 |
| `utils/theme/` | `dimension-style`, `family`, `ledge-state`, each with its check | Frozen |
| `global.css` | | F5 |

`hooks/use-onboarding-state.ts` is not named in A §4.2. It still compiles (it reads only
`utils/sqlite/onboarding`), so it stays by A's rule; F4 and S3a decide its fate.

The 23 check files left: `capture-client`, `keyboard-lift`, `step-transition`, `camera`,
`carry-owners`, `clip`, `region-kept`, `deal-pose`, `note-pose`, `program-pose`, `seal-view`,
`stamp-pose`, the four in `theme/`, `redact`, `filled`, `fill`, `haptic-gap`, `dimension-style`,
`family`, `ledge-state`. They hold 162 tests.

### 4.3 Trims to kept files

Each trim removes an import of a deleted module and whatever the import fed. No signature a later
slice relies on changes, except where "Contract amendments requested" says so.

| File | Stage | Trim |
| --- | --- | --- |
| `components/state-view.tsx` | 0 | Drop `import type { ScreenState } from "@/utils/sanity/types/pages"`. Declare it locally above `StateViewProps`: `type ScreenState = { heading?: string; body?: string; cta?: string };` with a one-line doc comment. Not exported. The frozen kit then imports no Sanity type at all |
| `utils/sanity/types/app-config.ts` | 0 | Drop the same import; declare and export `ScreenState` with the same three optional fields in its place. `AppChrome.genericErrorState` keeps its type |
| `hooks/use-sign-out.ts` | 0 | Drop `cancelReminders` (import and the `await cancelReminders()` line). S5 puts the cancel back through its own module. Order otherwise unchanged: track, flush, sign out, nuke SQLite |
| `utils/revenuecat.ts` | 0 | Drop `syncSubscription` and the whole `Purchases.addCustomerInfoUpdateListener(...)` block with its comment. `isRevenueCatConfigured` and `configureRevenueCat()` keep their signatures; the function now sets the log level and configures. F4 owns what listens after |
| `components/dev/ui-capture.tsx` | 0 | See §4.5 |
| `components/dev/primitives-gallery.tsx` | 0 | See §4.5 |
| `good-partner/scripts/content.check.mjs` | 0 | See §4.6 |
| `utils/supabase/api/auth.ts` | 2 | Delete `signUpWithEmail` and `signInWithEmail` (password sign-up goes, D §14). Left: `signInWithApple`, `signInWithGoogle`, `signOut`, unchanged, with the file's header comment |
| `constants/motion.ts` | 3 | The import becomes `import { NOTE, RISE, TURN } from "./motion-rounds";`. Delete `Motion.table.round`, `Motion.table.trayToRows`, `Motion.table.trayLeave` and their three doc comments. `Motion.table.turn`, `.rise` and `Motion.note` are unchanged |
| `constants/motion-rounds.ts` | 3 | Delete `ROUND`, `TRAY_TO_ROWS`, `TRAY_LEAVE` and their doc comments. Keep `TILT`, `SEALED_RZ`, `TURN`, `RISE`, `NOTE` byte for byte. In the header comment, the sentence naming what `Motion` spreads in reads `Motion.table.turn`, `.rise` and `Motion.note` |

Readers that keep `motion-rounds.ts` alive (proof it cannot go): `constants/motion.ts`,
`components/table/program-pose.ts` (`NOTE`), `components/onboarding/step-transition.check.mjs`
(`RISE`, `TURN`), `components/table/note-pose.check.mjs` and `seal-view.check.mjs` (`NOTE`); and
through `Motion.table.turn`, `.rise` and `Motion.note`: `question-card.tsx`, `move-ms.ts`.

Files left untouched that a reader might expect D0 to change: `contexts/auth-context.tsx` (imports
only the Supabase client, analytics and RevenueCat; still selects `profiles.onboarding_completed_at`,
which F1 keeps), `utils/analytics/index.ts` (its event list is F4's), `app/_layout.tsx`,
`components/sanity-sync-provider.tsx`, `components/tab-bar.tsx`, `hooks/use-app-config.ts`,
`constants/copy.ts`. Comments in kept files that name deleted modules stay as they are; the frozen
kit is not reworded.

### 4.4 `app/index.tsx`, the placeholder

Replaces the file whole. Written in stage 0, so the old scene graph loses its root importer before
anything is deleted.

```tsx
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { DevTimeScaleButton } from '@/components/dev/time-scale'
import { UiCapture } from '@/components/dev/ui-capture'
import { Region } from '@/components/stage/region'
import { Stage, useStageController } from '@/components/stage/stage'
import { StateView } from '@/components/state-view'
import { ThemedText } from '@/components/themed-text'
import { useAppConfig, useChrome } from '@/hooks/use-app-config'
import { useAuth } from '@/hooks/use-auth'

function DevCaptureButton({ onPress }: { onPress: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <Pressable
      accessibilityLabel="Open UI capture"
      testID="open-ui-capture"
      onPress={onPress}
      className="absolute right-3 z-50 rounded-sm bg-content px-2 py-1 dark:bg-content-dark"
      style={{ top: insets.top + 4 }}
    >
      <ThemedText type="overline" className="text-canvas dark:text-canvas-dark">
        UI
      </ThemedText>
    </Pressable>
  )
}

/**
 * The ground between D0 and F4: the auth and config gates, one empty stage
 * resting on `today`, and the dev buttons. F4 replaces this file with the shell.
 */
function AppShell() {
  const { isLoading: authLoading } = useAuth()
  const { data: config, isLoading: configLoading, isError: configError, refetch } = useAppConfig()
  const chrome = useChrome()
  const controller = useStageController('today')
  const [uiCapture, setUiCapture] = useState(false)

  if (authLoading || configLoading) return null

  if (configError || !config) {
    return (
      <View className="flex-1 justify-center bg-canvas px-6 dark:bg-canvas-dark">
        <StateView
          kind="error"
          heading={chrome.genericError.heading}
          body={chrome.genericError.body}
          action={{ label: chrome.retry, onPress: () => void refetch() }}
        />
      </View>
    )
  }

  if (__DEV__ && uiCapture) return <UiCapture onClose={() => setUiCapture(false)} />

  return (
    <View className="flex-1">
      <Stage controller={controller}>
        <Region id="today">
          <View className="flex-1 bg-canvas dark:bg-canvas-dark" />
        </Region>
      </Stage>
      {__DEV__ ? <DevCaptureButton onPress={() => setUiCapture(true)} /> : null}
      {__DEV__ ? <DevTimeScaleButton /> : null}
    </View>
  )
}

export default function Index() {
  return <AppShell />
}
```

Every hook is called before the first return (A §3.4). The old file's one user-facing literal
("Failed to load app config") is gone: the error state reads `useChrome().genericError` and
`.retry`, which fall back to `Copy.chrome`. The dev chip's "UI" and its label are the old file's,
dev only.

### 4.5 The dev gallery

**`components/dev/ui-capture.tsx`.** Keeps the sandbox (`ScenarioView`, `createCaptureClient`), the
list, the per-scenario chrome, the theme cycle, the spike entry and every `testID`. Changes:

1. Imports: drop `useAuth`, `useOnboardingFlow`, the three page hooks, `usePrograms`, the four
   deleted query keys, and `./capture-scenarios`. Add `type QueryClient` to the react-query import,
   `import type { ReactNode } from "react"`, and `import { PrimitivesGallery } from "./primitives-gallery"`.
2. Declare and export `Scenario` here, the old shape with `group` widened to `string`:
   `{ id: string; group: string; label: string; render: () => ReactNode; seed?: (qc: QueryClient) => void }`.
   F4 replaces it with its own when it rebuilds the catalog from fixtures.
3. `CONTENT_KEYS = [appConfigQueryKey]`.
4. A module constant `SCENARIOS: Scenario[]` with one entry, the old `primitives.all` exactly
   (id `primitives.all`, group `Primitives`, label `Ledge: families, states, depths, long labels, a 32px piece`,
   `render: () => <PrimitivesGallery />`). So the gallery stays reachable, under the same id the
   capture script and Maestro knew.
5. In `UiCapture`: the only query mounted is `useAppConfig()`; `loading = config.isLoading`;
   `scenarios = SCENARIOS` (no `useMemo`, no `buildScenarios`). The "Task 19" comment above the
   spike state becomes "Outside the scenario list, so the capture run's numbering is untouched."
   The rest of the component is unchanged.

**`components/dev/primitives-gallery.tsx`.** Cut to the parts that survive D0. F5 rebuilds it.

| Remove | What it drew |
| --- | --- |
| Imports of `Board`, `DayNumeral`, `actionTags`, `DealtCard`, `HistoryList`, `KeptCard`, `StreakPiece`, `Tile`, `Tray`, `WeekTrack`, `BestMatchTag`, `ScoreRows`, `type TileState` | |
| `SCORE_ROWS`; in `DimensionPieces`, everything from `<Heading>Best match · ...` to the end of the second `ScoreRows` block | Best match tag, score rows |
| `TILE_STATES`, `tileLabel`, `weekLabel`, `TileStatesRow`, `Muted` | Tiles, week track, board |
| `ACTION`, `TAGS`, `NAMES`, `DealtPair`, `FlipDemo`, `TRAY_DIMS`, `TrayRow`, `TRAY_STOPS`, `Trays`, `HISTORY` | Dealt card, tray, history list |
| `DayPieces`, replaced by `StatPieces()` (no props) holding only the `<Heading>Stat tiles · ...` block and its two `StatTiles`, in a fragment, with the doc comment "The stat tiles: the one day piece kept through D0." The call `<DayPieces press={press} />` becomes `<StatPieces />` | Day numeral, streak piece, kept card |

Everything else stays: Ledge families, states, depths, button shapes, long labels, the 32 px
piece, buttons, sign-in stack, icon buttons, option rows, fields, card, navy card, pills, wrap
row, white on navy, section, the four state views, skeleton, dimension tokens, labels, tiles and
effort meters, and the question card and card back. After the cut, lint flags any helper left
unused; delete it.

### 4.6 `good-partner/scripts/content.check.mjs`

Cut to what still imports. F3 completes it. Left after the cut, in this order:

1. Imports: `createClient`, `appConfigQuery` (`../src/utils/sanity/queries/app-config.ts`),
   `checkRevision` (`./content-revision.mjs`). Drop the other eight imports, `filled` included (its
   only reader was the required-fields section).
2. The constants, the client, `problems`, `checks`, `check`. Drop `warnings` and its comment.
3. One `Promise.all` of three fetches: `appConfigQuery`, `*[_type == "action"].actionId`, and the
   sourceless-actions query. Destructure `[config, actionIds, sourceless]`.
4. The config section: `config` published, six dimensions, each with an id and `scoreBands`. Drop
   the `onboardingFlow` and `programs` presence checks.
5. Retitle the "programs and the actions they point at" banner to the actions. Keep
   `publishedActionIds` and its non-empty check; drop the per-program loop.
6. Drop: locks and transitions, the new-user start check, the coverage report, swap coverage,
   day-1 actions, the whole onboarding-flow section (questions, profile questions, blind spot,
   rounds, bridge step), and the required-fields section (`REQUIRED`, `STEP_FIELDS`, the four
   screen-state checks, `quizMessages`).
7. Keep: the sources check, the taxonomy section (tags, legacy values, unknown values, "all" mixed,
   retired single-value tags), duplicate action ids, `checkRevision`, and the report.
8. Report: drop the swap-coverage warning block; the pass line reads
   `` `content: ${checks} checks passed (${publishedActionIds.size} actions)` ``.

`content-revision.mjs` is not touched (F3's).

### 4.7 `types/domain.ts`

Created in stage 0 at `good-partner/src/types/domain.ts`, verbatim from A §6.1:

```ts
export type DimensionId = 'presence' | 'expression' | 'initiative' | 'resilience' | 'curiosity' | 'reliability'
export type Scores = Record<DimensionId, number>
export type RelationshipState = 'thriving' | 'drifting' | 'strained'
export type LivingSituation = 'cohabitants' | 'ldr' | 'separated'
export type ProfileKey = 'canonical' | 'ldr' | 'separated' | 'drifting' | 'ldr-drifting' | 'separated-drifting'
export type Intensity = 'easy' | 'moderate' | 'vulnerable'
export type Moment = 'solo' | 'presence' | 'conversation' | 'all'
export type FeedbackType = 'reaction' | 'feeling'
export type Feedback = 'noticed' | 'smiled' | 'talked' | 'nothing_yet' | 'lighter' | 'clearer' | 'not_sure'
export type SwapReason = 'not_for_us' | 'too_much' | 'already_do'
export type DayState = 'waiting' | 'active' | 'closed'
/** "YYYY-MM-DD": the device's local day, by the morning time (M 4.1). */
export type DayKey = string
/** "HH:MM", 24-hour. */
export type Clock = string
/** Local wall-clock time written as if it were UTC milliseconds. Every rule in utils/loop takes
 *  and returns this, as the lab does. Only `toWall` and `fromWall` know the device's zone. */
export type WallMs = number
/** ISO 8601 with offset, as Postgres writes a timestamptz. */
export type Instant = string
```

Types only, no imports, no check (nothing to run). Nothing imports it in D0; it compiles under the
project `include`.

---

## 5. Rules and checks

D0 adds no pure function and no check. It removes 38 check files with their modules:

`celebrations/director`, `dev/capture-fixtures`, `onboarding/{flatten-steps,rounds,wizard-trail,steps/post-auth-route}`,
`table/{cascade-pose,landing,week-pose,welcome-field-layout}`, `ui/tray-motion`,
`utils/action/{action-tags,source-forms}`, `utils/notifications/reminder-dates`,
`utils/onboarding/note`, `utils/paywall/{access,merge-packages}`, `utils/profile/profile-facts`,
`utils/program/{assign-swaps,board-weeks,celebration-plan,compute-day,day-arrival,done-arrival,line,shuffle,side-deck,streak,tile-state,today-day,today-kind,tomorrow,write-outcome}`,
`utils/scoring/{calculate-scores,check-in,match-program,weakest}`, `utils/supabase/api/to-months`.

M §5's fates for them (rewritten, renamed, deleted) are carried out by F2, F1 and S3a/S3b from
`master:`; D0 only removes. No motion timeline.

---

## 6. Contracts

| Direction | What | Where |
| --- | --- | --- |
| Provides | `types/domain.ts`, verbatim | A §6.1 |
| Provides | A tree with no old data layer: nothing imports the old Sanity types, Supabase api, data hooks or `Copy` except `hooks/use-app-config.ts` | A §5 D0 "Hands over" |
| Provides (tightened) | `components/dev/ui-capture.tsx` exports `Scenario` (shape in §4.5) and draws a module-level `SCENARIOS` list; F4 replaces both | A §6.6 "the gallery" |
| Relies on, for the next waves | `hooks/use-app-config.ts` keeps exporting `useChrome()` (read by `components/sheet.tsx`, `components/ui/button.tsx` and the placeholder) | See amendment 2 |
| Consumes | Nothing | |

---

## 7. Files

| File | Action | Job after D0 |
| --- | --- | --- |
| `types/domain.ts` | Create | The shared unions (A §6.1) |
| `app/index.tsx` | Replace | Placeholder: gates, empty stage, dev buttons |
| `components/state-view.tsx` | Trim (foreign: frozen kit) | `ScreenState` declared locally |
| `utils/sanity/types/app-config.ts` | Trim (foreign: F3) | `ScreenState` declared and exported here |
| `hooks/use-sign-out.ts` | Trim (foreign: F4) | No reminder cancel |
| `utils/revenuecat.ts` | Trim (foreign: F4) | Configure only, no listener |
| `utils/supabase/api/auth.ts` | Trim (A §4.2) | Apple, Google, sign out |
| `constants/motion.ts` | Trim (foreign: frozen kit) | No round or tray tokens |
| `constants/motion-rounds.ts` | Trim (A §4.2 says delete; amendment 1) | `TURN`, `RISE`, `NOTE` |
| `components/dev/ui-capture.tsx` | Trim (foreign: F4) | One scenario, `primitives.all` |
| `components/dev/primitives-gallery.tsx` | Trim (foreign: F5) | Only parts that exist |
| `good-partner/scripts/content.check.mjs` | Trim (A §4.2) | Config, actions, taxonomy, revision |
| The 214 files of §4.1 | Delete | |

All "foreign" trims are D0's by A §5 ("every deletion and trim in §4.2 marked D0") read with A's
rule for what is not named; none changes an exported signature except amendment 1.

---

## 8. Gallery scenarios

None added. After D0 the gallery lists one scenario, `primitives.all`.

---

## 9. Tasks

Worktree `.claude/worktrees/v1-ground`, branch `feat/v1-ground`, cut from `feat/v1-app` with the
ledger's worktree helper. All commands from `good-partner/` unless a stage says `src/`. Commit
scope `ground`, house style (A §3.11), attribution trailer.

| # | Do | Files | True after | Proof |
| --- | --- | --- | --- | --- |
| 0 | Record the baseline | | typecheck 0, lint 0, check 471 pass | `npm run typecheck && npm run lint && npm run check` |
| 1 | Write the placeholder and the stage 0 trims: `state-view`, `sanity/types/app-config`, `use-sign-out`, `revenuecat`, `ui-capture`, `primitives-gallery`, `content.check.mjs`; create `types/domain.ts`. Riskiest first: the gallery and the capture list are the largest hand edits | §4.3 to §4.7 | The old scene graph has no root importer; nothing kept imports a stage 1 to 5 file except through it | The three checks at zero (check still 471: nothing deleted yet); `npm run check:content` passes |
| 2 | Stage 1 | §4.1 | Screens and old capture gone | The three checks at zero |
| 3 | Stage 2, then the `auth.ts` trim | §4.1, §4.3 | Old onboarding, paywall, program offer, tray gone | The three checks at zero |
| 4 | Stage 3, then the two motion trims | §4.1, §4.3 | Old parts gone; `Motion.table` has no round or tray tokens | The three checks at zero |
| 5 | Stage 4 | §4.1 | 8 hooks left | The three checks at zero |
| 6 | Stage 5 | §4.1 | Old rules and data layer gone | The three checks at zero; check reads 162 pass |
| 7 | Acceptance and hand-back | | §10 holds | §10's commands |

The ledger records the merge; D0 is merged into `feat/v1-app` before wave 1 is cut (A §7).

---

## 10. Acceptance

From `good-partner/`:

1. `npm run typecheck`, `npm run lint`: zero errors, zero warnings.
2. `npm run check`: 23 files, 162 tests, 0 fail.
3. `npm run check:content`: exits 0 against `revision` (dry run: "9352 checks passed (107 actions)";
   the number moves with the dataset).
4. `rtk proxy grep -rl "utils/program\|utils/scoring\|scenes/home\|celebrations/" src` prints
   nothing.
5. `rtk proxy grep -rln -E "constants/copy|utils/sanity/(types|api|queries)/|utils/supabase/api/" src`
   prints exactly four files: `src/hooks/use-app-config.ts` (`Copy`, the app-config fetcher),
   `src/utils/sanity/api/app-config.ts` (the trio), `src/components/dev/ui-capture.tsx`
   (`appConfigQueryKey`) and `src/hooks/use-sign-out.ts` (`api/auth`'s `signOut`).
6. `find src -type f | wc -l` prints 135 (134 kept plus `types/domain.ts`).
7. `git diff --stat feat/v1-app` touches nothing outside `good-partner/src/` and
   `good-partner/scripts/content.check.mjs`.
8. The hand-back lists the 17 files of §4.1 "Deleted beyond A §4.2", the kept `motion-rounds.ts`,
   and both amendments.

---

## 11. Left for the device pass

The placeholder boots to an empty stage with the two dev chips, and the UI chip opens the gallery
with `primitives.all`. D0 runs no Metro or simulator (nothing in its acceptance needs one); F4 is
the first slice whose app is driven end to end, in wave 4 (A §12 risk 1).

## 12. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | A §4.2 deletes `constants/motion-rounds.ts`, but frozen and kept files read `TURN`, `RISE`, `NOTE` | Kept, trimmed to those three; amendment 1 |
| 2 | F3 rewrites `hooks/use-app-config.ts`; `sheet.tsx` and `ui/button.tsx` read `useChrome().loading` and `.closeCta` | Amendment 2 asks F3 to keep `useChrome()` |
| 3 | `hooks/use-onboarding-state.ts` is unnamed and still compiles | Kept by A's rule; S3a or F4 decide |
| 4 | The dev gallery would be unreachable with an empty list | One scenario, `primitives.all`, under its old id |
| 5 | Maestro flows and `capture-ui.sh` name test ids of deleted screens | Left; F4 owns both, and no check runs them |
| 6 | Old comments in kept files name deleted modules | Left; the frozen kit is not reworded |
| 7 | The placeholder's error state could have kept the old literal | It reads `useChrome()` instead (A §3.5) |
| 8 | The tree moved after this spec was proven | Stop and report a missing path or an unexpected error rather than widen a stage |

## 13. Contract amendments requested

1. **A §4.2, row `components/onboarding/: round-plate, ...; constants/motion-rounds.ts`.** Change
   "Delete" for `constants/motion-rounds.ts` to "Trim to `TURN`, `RISE`, `NOTE` (D0); frozen with
   `constants/motion.ts`", and add `constants/motion-rounds.ts` to the Frozen row of A §4.1. And A
   §5 D0 "Must not touch": allow D0 to remove `Motion.table.round`, `.trayToRows`, `.trayLeave`
   from `constants/motion.ts` and to replace a deleted type import in `components/state-view.tsx`
   with the same three-field local type. Why: `step-transition.ts` and its check (S3a, kept in
   place), `note-pose` and `seal-view` checks and `program-pose.ts` (S7), and `question-card.tsx`
   and `move-ms.ts` through `Motion` all read the three kept exports; deleting the file breaks the
   frozen kit. The three removed tokens have no reader after stage 3. (Built as requested in §4.3.)
2. **A §6.4, the F3 hooks.** Add: `hooks/use-app-config.ts` keeps exporting
   `useChrome(): { loading: string; closeCta: string; retry: string; genericError: { heading: string; body: string; cta: string } }`
   (it may return more), backed by `useCopy().chrome` once F3's `Copy` exists. Why:
   `components/sheet.tsx` (frozen) reads `.closeCta`, `components/ui/button.tsx` (F5) reads
   `.loading`, and D0's placeholder reads `.retry` and `.genericError` until F4 replaces it. F3
   and F5 run in parallel; without this, F3's rewrite breaks two files it does not own. F5 may move
   `button.tsx` to `useCopy()` only after F3 merges, which wave 1 does not allow. (D0 builds on the
   `useChrome()` that exists today.)

## As built

Built exactly as specified; no path was missing and no unpredicted error appeared.

- Five stages and the stage 0 trims applied in order, one commit each. Stage 1 left one typecheck
  error (`bridge-step.tsx` importing `scenes/home/today-controller`), in a file stage 2 deletes, as
  the spec predicts.
- Both contract amendments applied: `constants/motion-rounds.ts` kept and trimmed to `TILT`,
  `SEALED_RZ`, `TURN`, `RISE`, `NOTE`; `state-view.tsx` has a local `ScreenState`;
  `hooks/use-app-config.ts` untouched and still exports `useChrome()`.
- The 17 files "Deleted beyond A §4.2" are deleted as listed in §4.1.
- Foreign edits: the trims of §4.3 (`state-view`, `sanity/types/app-config`, `use-sign-out`,
  `revenuecat`, `ui-capture`, `primitives-gallery`, `constants/motion`, `constants/motion-rounds`).
- Copy gaps: none. Pending SQL: none. Blocked: nothing.
- Device pass: none run (no Metro or simulator).

Final checks, from `good-partner/`:

- `npm run typecheck`: 0 errors. `npm run lint`: 0 errors, 0 warnings.
- `npm run check`: tests 162, pass 162, fail 0.
- `npm run check:content`: `content: 9352 checks passed (107 actions)`.
- Acceptance 4: empty. Acceptance 5: the four named files. Acceptance 6: 135 files.
