---
name: v1-app-build-07-today
description: Build spec for slice S1 Today (wave 3) of the v1 app build. Every state of Today from `today()`, its controls and sheets, the deal, the beat of Did it, the Feedback, Done in round 4's order, One more today, swaps, the locked card, the stage moment, the rest state after a program, the evening notification's Did it, and the hand-over to the ending at slot 20. Read with the architecture file before building `components/today/**`.
---

# v1 app build 07: Today (S1)

5 December 2026. Slice S1 of `2026-12-05-v1-app-build-00-architecture.md` ("A"). Paths are relative
to `good-partner/src/` unless they start with `good-partner/` or `docs/`. "The lab" is
`docs/design/ledge/v1-revision-lab.js`; "D" is the design file, "M" the data model.

---

## 1. Goal and scope

When the slice is done, `TodayRegion` on the `today` region draws every value of `TodayView` from
`useLoop()` exactly as the lab's `todayBody` does, every control on it works through
`useLoopActions()` and `useAppNav()`, and the four once-a-day moments are staged as scenes: the card
dealt on arrival and on One more today, the beat of Did it, the score stepping outward when the
Feedback closes, and the stage moment at 5, 10 and 15. At slot 20 the Feedback closes onto
`nav.openEnding()`.

The slice is built in two serial parts in one worktree (A §5, risk 10):

- **Part A: states, controls and sheets.** The header, the corner, the card in Waiting, Active,
  Closed and carried over, the first time, the deal, the When sheet with Later today and Custom, the
  ask, Remind me, Not today, swaps, the locked card, the skeleton, the rest state, no program, error.
- **Part B: the beat and what follows it.** Did it and I did it after all, the beat, the Feedback
  and the note, Done in round 4's order, the score step, One more today, the stage moment, slot 20,
  the evening notification's `didIt` intent.

**Out of scope, and who owns it:** the program screen and the done-action sheet (S2, opened through
`nav.openProgram`, `nav.openDoneAction`); the notification ask sheet and the planner (S5, through
`useNotificationAsk`, `useCanRemindLater`, `useNotificationPermission`); the morning time sheet
(S4, through `nav.openClockSetting('morning')`); every paywall and the soft offer (S6, through
`nav.openPaywall`; the soft offer's stillness is `SoftOfferHost`'s); the program moment, the letter
and the next-program screen (S7, through `nav.openEnding()`); every write and query (F4's hooks);
every rule in `utils/loop` (F2); every line of copy (F3). S1 writes no SQL, no CMS field and no rule
that `utils/loop` already has.

---

## 2. Sources

Precedence (A §2): the owner's notes and rounds 2 to 4 ("As built" sections win), then the lab as
built, then D and M, then A, then `docs/product/specs/today-spec.md` for wording as held in the CMS.

| What | Where |
| --- | --- |
| Behaviour | D §8 (all), §10.1 to §10.2 (the ask, at most two), §11.4, §12 (rest state); M §4.1 to §4.3, §4.8; round 2 §1.1 to §1.6; round 3 §2 to §4 and its "As built"; round 4 §2, §3 |
| Renderer | The lab: `derive`, `head`, `nextLine`, `todayBody`, `restBody`, `sheetFor` (branches `when`, `later`, `custom`, `feedback`, `note`, `swap`), `HANDS` (`imOnIt`, `when`, `remind`, `later`, `laterGo`, `didIt`, `fb`, `fbSkip`, `openNote`, `note`, `saveNote`, `oneMore`, `notToday`, `swap`, `reason`, `swapGo`, `tile`, `time`, `paywall`, `next`), `complete`, `goActive`, `notToday`, `pullOneMore`, `swap`, `proceed`, `afterFeedback`, `skipBeat`, `gallery()` |
| Parts | `docs/design/ledge/parts.js`: `todayHeadR1`, `stageTilesR1`, `todayCornerR1`, `actionCardR1`, `doneCardR1`, `burstR1`, `lockedCardR1`, `nextLineR1`, `finishedCardR1`, `noticeR1`, `sheetR1`, `timeStepR1`, `metaRow` |
| Styles | `docs/design/ledge/ledge.css`, section "v1 revision" (lines 558 to 740), including "Did it: the beat" (637 to 673) and the reduced-motion block (734 to 739) |
| Rules | `docs/design/ledge/v1-revision-loop.js`: `today`, `position`, `beatOf`, `BEATS`, `laterOptions`, `canRemindLater`, `typedLater`, `parseClock`, `clockOf`, `clock`, `swapTarget`, `daysTaken`, `celebrationLine` (F2 ports each under its name) |
| Motion | A §8; `docs/design/ledge/feel/effects-catalog.md` (`deal-in`, `card-flip`, `today-ring-pulse`, `mark-done-commit`, `day-rollover`); `feel/feel-profile.md` (tiers, haptic gap) |
| Copy | `studio-gp/schemaTypes/pages/today/loop.ts` (the v1 `todayPage` sections), read through F3's `Copy.today` |

---

## 3. What exists

### 3.1 Ported from `master` (D0 deletes them; read with `git show master:good-partner/src/<path>`)

| `master:` path | Kept | Cut |
| --- | --- | --- |
| `components/scenes/home/today-region.tsx` | The one-branch-per-kind body, `Rollover` (`day-rollover`), the skeleton handoff (`useLoadHandoff`, `AfterSkeleton`), `RiseSettled`/`Rise` arrival, finishing the deal on a press | Masthead, `WeekTrack`, `Board`, check-in, side deck, `TomorrowCard`, `KeptCard`, Shuffle, the celebration slot |
| `components/scenes/home/today-controller.ts` | The pattern: one hook owns busy, notice and the press handlers | Everything day-number, streak, week and check-in |
| `components/ui/dealt-card.tsx` | The two faces sharing one slab, the flip (`card-flip`, swap at 90°, Reduce Motion cross-fade), `bindNotice`, the deal pose hook-up, both faces mounted for height | The dimension token and name on the front, the dimension disc on the corner (the front's corner figure is the accent), `swapNote` |
| `components/ui/action-tags.tsx`, `utils/action/action-tags.ts` | Nothing: the meta line is F3's `actionMeta(copy, a)` plus F5's three bars | All |
| `utils/action/source-forms.ts` and its check | `sourcesLine` for the card's back, moved to `components/today/source-forms.ts` | `moment-labels.ts` |
| `components/table/stamp.tsx`, `use-stamp.ts` | The gate (the card waits at the top of its lift while the write is out; a failed write settles it back) | The toss into the tile, the footprint, the ink |
| `components/ui/kept-card.tsx` | Nothing beyond its role, taken by `done-card.tsx` | All |

### 3.2 Kept in place and adapted (S1 owns them)

| Path | Becomes |
| --- | --- |
| `components/table/deck.tsx` | The corner piece (`todayCornerR1`): a decoration that is also where a dealt card comes from. Exports `Deck` (props `anchorRef` only) and `DECK_CARD`. No card backs, no count, no carry slot |
| `components/table/use-deal.ts` | The deal for Today only: kinds `arrive`, `oneMore`, `swap`, `fade`, `none`. `first-run` and the bridge are gone |
| `components/table/stamp-pose.ts` and check | `beatPose`: the card's lift, slam, hit-stop and settle on the beat's clock (§5.3). The toss is gone |

### 3.3 Used as they are

Frozen kit: `components/stage/**`, `components/{animation,sheet,state-view}.tsx`,
`components/table/{deal-pose.ts,card-back.tsx}`, `constants/motion.ts`, `utils/{haptics,fill,cn,haptic-gap}.ts`,
`utils/theme/**`. F5: `ThemedText` (`todayTitle`, `subhead`, `body`, `meta`, `label`, `button`),
`Button`, `Ledge`, `Icon`, `IconButton`, `Skeleton`, `SkeletonGroup`, `AfterSkeleton`,
`useLoadHandoff`, `EffortBars`, `SelectMarker`, `Pill`, `Spider`, `StageTiles`, `ClockStepper`,
`Notice`, `LinedField`, `ScoreDelta`, `SheetHeader`. S3a: `ScreenShell` (frozen props; `footer`,
`flying`, `deck`). F3: `useCopy`, `useAppConfig`, `useSequences`, `stageTitle`, `actionMeta`. F2:
the `utils/loop` functions named in §2. F4: §6.

---

## 4. What is built

`TodayRegion` reads `useLoop()` once and draws one of the bodies below. Every body is a
`ScreenShell`; every body but Done passes its controls as `footer` (pinned); Done passes no footer
(round 3 §2, round 4 §3). Sheets are `Sheet`s rendered by the region (A §6.5). Every line comes from
`useCopy()`; a line the CMS lacks is in `constants/copy-gaps/today.ts` (§4.14).

### 4.1 The header (every state but the skeleton)

Top to bottom, `todayHeadR1` and ledge.css 574 to 595:

| Part | Value | Press | Accessibility |
| --- | --- | --- | --- |
| Corner piece | `Deck` from `table/deck.tsx`, absolute over the region's top right (top −46, right −52, 172 by 150, radius 26, rotated −11°, a 9 pt ledge), under the content | Nothing. `pointerEvents="none"` | Hidden from the screen reader |
| Program pill | `Ledge` soft, `d-sm`, card face; `loop.program.name` in `label` with one-line ellipsis, a chevron; max width the row minus 92 | `nav.openProgram()`, `tap` | Label: the name; hint `gaps.today.pillHint` |
| Stage title | `stageTitle(copy, position.stage, program.stages[stage − 1].theme)` in `todayTitle`; wraps | none | `accessibilityRole="header"` |
| Stage intent | `program.stages[stage − 1].intent`, `body`, muted | none | |
| Tiles | `StageTiles variant="today"` from `position.tiles`; `justDone` set only during the beat (§4.9) | A done tile: `nav.openDoneAction({ runId: run.id, slot: n })`. Current and later: inert | `label(n, state)` from `gaps.today.tileDone`, `tileToday`, `tileLater` ("Action {n} of {total}, done") |

The stage and tiles are the card on screen's (D §17 call 15): `position` from `useLoop()` already
says so. Locked shows the finished stage with five mint tiles; the rest state shows stage 4.

### 4.2 Choosing the body (`todayScreen`, §5.1)

| `loop.status` / `view.kind` | Body |
| --- | --- |
| `loading`, or `view.kind === 'pending'` | Skeleton (§4.11) |
| `error` | `StateView kind="error"` with `gaps.today.errorHeading`, `errorBody` and a `Copy.chrome.retry` action that calls `queryClient.refetchQueries({ type: 'active' })` |
| `no-program` | `StateView kind="empty"`, `gaps.today.noProgramHeading`, `noProgramBody`, no button (risk 4) |
| `card` | Card body (§4.3) |
| `done`, `final` false | Done body (§4.10) |
| `done`, `final` true, or `complete` | Rest body (§4.12) |
| `locked` | Locked body (§4.11) |

The rows of M §4.2 reach these bodies through F2's `today()`; `today-screen.check.mjs` drives
`today()` itself for each row (§5.1).

### 4.3 The card body: Waiting, Active, Closed, carried over, first time

Body, top to bottom: header; the carried line `Copy.today.position.carriedOver` in `body` muted,
centred (`.aboveline`), only when `view.carried && view.state !== 'closed'`; the card. The action
card keeps its own height; the space falls between it and the foot (round 2 §1.1).

**The card** (`action-card.tsx`, `actionCardR1`), the action is `loop.action(view.slot)`:

- **Front:** navy `Ledge` at card depth, the accent quarter figure in the top right corner (never a
  dimension colour); in Active, a row with the `Copy.today.states.activeBadge` pill (check icon) and,
  when `view.remindAt`, `fill(Copy.today.states.reminderSet, { time: clockOf(view.remindAt) })`
  with a bell icon; the title (`subhead`, right padding 44 to clear the figure); the description
  (`body`); a foot row with the meta (`actionMeta(copy, action)` in `meta` and `EffortBars` for the
  intensity) and the flip hint (`Copy.today` kept-card hint for the front, flip icon).
- **Back:** card ground with the dimension's spine: `DimensionToken` 28, then
  "{flip hint} · {dimension name}" in `meta`, the rationale (`body` 15/22 medium), the sources line
  (`sourcesLine`, the first source and "+N"), the back hint.
- **Flip:** a tap on either face, `card-flip` as on `master`. Flipped state resets on a new slot,
  a swap and Did it.
- **Closed:** `closed-card.tsx`, flat (`restcard`): navy-2 ground, the title, then
  `Copy.today.states.closed` muted, then the meta row at 80%. No flip, no press.

**Controls (pinned footer), `cardControls`:**

| State | Main button | Quiet links, left to right |
| --- | --- | --- |
| Waiting | `states.imOnIt` (indigo) | `states.notToday`, swap link |
| Active | `states.didIt` (green hue, `haptic="press"`) | `states.remindMe` (§4.5), `states.notToday`, swap link |
| Closed | none | `states.didItAfterAll` |

The notice (§4.13) sits above the main button. The swap link is
`fill(Copy.today.swap.link, { n: left })`, where `left = Copy.today.swap.perProgram − run.swaps.length`,
shown only while `left > 0`, the slot has no row in `run.swaps`, and `swapTarget(entry, run.sequence)`
is not null for the slot's entry in `useSequences(run.programId)` at `run.profile` (risk 6).

**First time** (D §8.6, round 4 §2): no different layout and no intro line. Tiles show 1 current.
The card is dealt on arrival (§4.4). The only difference is the ask at the first "I'm on it"
(§4.5), which is S5's sheet.

### 4.4 The deal (once a day: on arrival and on One more today)

`use-deal.ts` (adapted) with `deal-pose.ts` (frozen): the card starts face down under the corner
piece, winds up, flies to its slot turning face up by 60% of the flight, lands with
`Motion.spring.card`'s give, its shadow separating as it rises. Its kind is chosen by
`dealKindOf` (§5.5) from a device mark (`<dayKey>:<slot>`, §8 amendment 1) written when a deal
starts:

| Kind | When |
| --- | --- |
| `arrive` | The card body mounts for a `(key, slot)` the mark has not seen, including `fresh` |
| `oneMore` | `actions.oneMore()` has resolved and the pulled card mounts |
| `swap` | `actions.swap()` has resolved and the replacement mounts |
| `fade` | Same `(key, slot)` as the mark, on a cold start |
| `none` | Same `(key, slot)`, a tab return or a foreground, or Reduce Motion with a `fade` |

Cue tables (numbers in `components/today/motion.ts`, the deal's own shape from `Motion.deal`):

**Arrive** (and `fresh` from onboarding):

| t (ms) | Cue | Haptic |
| --- | --- | --- |
| 0 | Header rises in reading order (`riseIn` 240): pill and title at 0, intent at 50, the tiles as one block at 100 | none |
| 160 | The card leaves from under the corner piece: wind-up, then the flight | none |
| contact (`dealContact`, about 410) | The card lands with its give; the stack under the corner does not move | none (opening the app is not a touch) |
| 320 | The footer's controls rise | none |
| 420 | `today-ring-pulse` on the current tile, once | none |
| about 750 | Settled. `onArrived()` was called when the deal started | |

Any touch-down finishes it (`useOnArrivalTouch` → `deal.skip()`); the card is pressable from frame 0.
Reduce Motion: header in place, the card fades in over `Motion.reduce.fade`.

**One more today:**

| t (ms) | Cue | Haptic |
| --- | --- | --- |
| 0 | The press. Done's blocks under the header fade and drop 8 pt (`Motion.duration.fast`, ease-in) | `tap` (the button's) |
| 0 | Header: the title cross-fades if the stage changes (slot 5 to 6); the next tile becomes current | none |
| 160 | The new card leaves from under the corner | none |
| contact | It lands | `tap` |
| contact + 10 | `today-ring-pulse` on the new current tile | none |
| contact + 60 | Footer controls rise | none |

**Swap:** 0, the sheet closes and the old card goes back toward the corner (the flight reversed,
220 ms, ease-in, face down by 40%); 220, the replacement is dealt as in One more today with no ring
pulse and no landing haptic; the notice rises with the controls. `tap` on Swap it only.

**Day rollover while visible** (`loop.key` changes under a Done body): `Rollover` from `master`, the
Done group fades out over `Motion.duration.fast`, then the arrive table from its 0.

### 4.5 "I'm on it", the When sheet, Later today, Custom, the ask, Remind me

`imOnIt` (lab `HANDS.imOnIt`, `proceed`, `finishAsk`):

1. If `view.pulled` and permission is `granted` and `useCanRemindLater()` is false: no sheet;
   `actions.onIt()`; done.
2. Otherwise open the When sheet.

**When sheet** (`when-sheet.tsx`, page `when`): title `Copy.today.whenSheet.title`; two option rows,
`whenSheet.now` and `whenSheet.laterToday`. Later today is hidden when the later page would be
empty (no `laterOptions` choice and no Custom). Close icon and scrim close it with nothing written.

**Later page** (page `later`, title `whenSheet.laterToday`): one row per `laterOptions({ now, settings,
enrolledOn: run.enrolledOn, sheet: Copy.today.whenSheet })` item, labelled `whenSheet[item.id]`
with `clockOf(item.at)` on the right; each is hidden when its time has passed or falls at or after the
next morning (F2's rule). Then `whenSheet.custom` while `nextMorning − now > 45 min`.

**Custom page** (page `custom`, title `whenSheet.custom`): a `ClockStepper` (step 15) on a held
`WallMs`, initial `customStart(now)` (§5.4); `accept` refuses a typed time that `typedLater` would
refuse; `onChange` moves the held time through `typedLater({ typed, held, now, end })` where
`end = nextMorning − 15 min`. Sub line `gaps.today.customTomorrow` when the held time is on the next
calendar date. Button `fill(Copy.today.notifications.askCta, { time: clock(held) })`, following the
typed value.

**Picking a time or Now** gives `at: WallMs | null`, then `commitOnIt(at)`:

| Situation | Does | Notice |
| --- | --- | --- |
| `useNotificationAsk().due` | Close the When sheet; `await ask()` (S5 raises its sheet and, on yes, the system prompt and the morning time); then as the next three rows by the permission after it | as below |
| Permission `granted` | `actions.onIt({ remindAt: at })` | none |
| Not granted, `at` set | `actions.onIt({ remindAt: null })` | `Copy.today.states.notificationsOff` |
| Not granted, Now | `actions.onIt()` | none |

**Remind me** (Active): shown while `useCanRemindLater()` or `view.remindAt` is set. It opens the
When sheet at page `later`. A pick calls `actions.remind(at)` when permission is `granted`; otherwise
nothing is written and the `notificationsOff` notice shows.

### 4.6 Not today and I did it after all

`notToday`: `actions.notToday('user')`; the card body goes Closed. If the device flag "Not today
seen" is unset (§8 amendment 1), show `Copy.today.states.firstNotToday` and set it. I did it after
all runs the Did it flow (§4.8) from the closed card.

### 4.7 Swaps

Swap link → `swap-sheet.tsx`: title `Copy.today.swap.title`; the reasons
(`Copy.today.swap.reasons`) as `Pill`s, single select, a second tap clears; button `swap.cta`.
`Swap it`: `actions.swap(reason)`, the sheet `locked` until it resolves; then the swap deal (§4.4) and
the notice `swap.leftOne` while `left > 0`, else `swap.leftNone`. F4 writes the row and resets an
Active day to Waiting with no reminder (M §4.2); the replacement is always Waiting. A failure keeps
the sheet open with `gaps.today.writeFailed` in a `Notice` under the button, `warn`.

### 4.8 Did it, and the evening notification's intent

`didIt` (the Active button, I did it after all, or the intent):

1. Capture `before = startScores` and the slot; start the beat's lift (§4.9).
2. `actions.didIt()`. Never optimistic. The beat's gate opens when it has resolved **and**
   `loop.view` shows that slot done (`done` with that slot, or `done` `final`, or `complete`).
3. On a rejection: the card settles back from the lift (90 ms), `haptics.warn()`, notice
   `gaps.today.writeFailed`, the button usable again. Nothing turns mint.
4. While waiting, a second press is ignored; after `Motion.delay.spinner` the button shows its
   spinner.

**Intent** (`nav.intent`, the evening notification's Did it, A §6.6): `intentStep` (§5.1) on every
render: `wait` while `loop.status` is not `ready` or the view is `pending`; `run` when the view is a
`card` (any state): `nav.consumeIntent()`, finish any deal, then the Did it flow with the full beat;
`drop` otherwise (`done`, `locked`, `complete`, `no-program`): `nav.consumeIntent()` only.

### 4.9 The beat of Did it

The form is `result.beat` from `didIt()` (`'full' | 'short'`, F2's `beatOf`), or `reduced` when
Reduce Motion or a screen reader is on (§5.2). The cues are §5.2's table. Pieces:

- **The card:** the action card lifts on the press (`beatPose`); at the gate the body becomes the
  Done body (§4.10) with its Done card mounted at beat time 90, still navy and lifted, and slams
  mint at 110. The blocks after the card (score, note, line, tail) are not drawn until the
  Feedback closes (`.donecard.fx-stamp ~ * { visibility: hidden }`).
- **The page dip:** the region's content group translates 3 pt down and back (ledge.css `dip`).
- **The stamp ring and check:** `dropIn` at 180.
- **The ring:** a 3 pt mint-ledge circle over the stamp, scale 1 to 3.4, opacity .9 to 0.
- **The burst** (`burst.tsx`, full form only): 24 `Animated.View`s, 6 by 10, radius 2, from
  `burstPieces(24)` and `burstPose` (§5.3); colours mint face, mint ledge, accent and white only;
  above the card, never over the footer, `pointerEvents="none"`, hidden from the screen reader.
- **The tile:** `StageTiles justDone={slot}` from its cue: today's ring until then, then mint, pop,
  tick. It does not pop again when the Feedback closes.
- **The line:** `Copy.today.states.doneStatus` and the completion's `celebrationLine` rise 12 pt.
- **Skip:** from the slam to the Feedback cue, a transparent press catcher covers the region
  (not the tab bar). A tap jumps every cue to its end, drops the haptics not yet fired, and raises
  the Feedback at once. Before the gate opens a tap does nothing.
- **Screen reader:** the reduced form, and `AccessibilityInfo.announceForAccessibility` of
  "{doneStatus}. {line}".

At slot 20 the beat plays the same way on the rest body's finished card (§4.12; round 3 "As built").

### 4.10 The Feedback, the note, and Done

**The Feedback** (`feedback-sheet.tsx`, lab `sheetFor` `feedback`), rising at `feedbackAt(form)`:
title `Copy.today.feedback.reactionQuestion` or `feelingQuestion` by the action's `feedbackType`;
the options (`reactionOptions` or `feelingOptions`) as soft `Ledge` rows with a round
`SelectMarker`; under them the links `feedback.addNote` (hidden once the note is open) and
`feedback.skip`. A tap on an option: `actions.saveFeedback(id, value)` and close, unless the note is
open, in which case it only selects. Add a note opens, inside the same sheet, a `LinedField`
(placeholder `notePromptReaction` or `notePromptFeeling`, limit `feedback.noteLimit`, counter none)
with `feedback.notePrivacy` under it and `feedback.noteSave`, which saves the picked answer (if any)
and the note (`saveNote(id, text || null)`) and closes. Skip, the scrim, the close icon, a drag and
Android's back close it with nothing more written. The sheet is `locked` while a save is out; a
failed save shows `gaps.today.writeFailed` in the sheet and keeps it open.

**When it closes:** at slot 20, `nav.openEnding()` at once and nothing else. Otherwise the blocks
under the card rise and the score steps (§5.2, "After the Feedback"); focus moves to the Done card.

**Done body** (lab `todayBody` `done`, round 4 §3), top to bottom, no footer:

1. Header (the slot's stage; its tile mint; no tile current).
2. **The Done card** (`done-card.tsx`, `doneCardR1`): mint (`success` face and ledge tokens), the
   stamp ring (dark ink disc, check), `doneStatus` in `meta`, the `celebrationLine` in `subhead`, a
   rule, the action title in `meta`. `accessibilityRole` summary, live region polite.
3. **The score**: at slots 5, 10, 15 the stage moment (§4.10a); otherwise the strip
   (`score-strip.tsx`, `.scorestrip`): `Spider` size 92, no labels, `step` from `stepFor` (§5.4),
   beside it the dimension name in `meta` and `ScoreDelta` `from → to`, `tone="success"`.
4. **"Your note"** when the completion has one: flat card, `feedback.yourNote` in `meta` with a
   `feedback.editNote` link (opens `note-sheet.tsx`), the note in `body`.
5. **Tomorrow's line** (`next-line.tsx`, `nextLineR1`): shown when `view.nextSlot` is set and at
   most 20. `fill(Copy.today.nextCard.label, { time })` in `meta`, centred, the time in the accent
   and underlined, `time = clock(loop.settings.morning)`. One button at least 44 pt tall:
   `nav.openClockSetting('morning')`. Label `fill(nextCard.a11y, { time })`.
6. **The button section** (`.r1tail`, `mt-auto`, gap 8): the notice when there is one; One more today
   when `view.canOneMore` (§4.10b); `feedback.addNote` as a quiet link when there is no note (opens
   `note-sheet.tsx`). On a page shorter than the screen it rests at the bottom; on a longer one it
   follows the line.

Two done today: no One more today (`canOneMore` false). Next is vulnerable: likewise.

**Note sheet** (`note-sheet.tsx`, lab `note`): title `feedback.yourNote` when one exists, else
`feedback.addNote`; the `LinedField`, the privacy line, `feedback.noteSave` → `saveNote`; `field`
and `locked` props of `Sheet`.

**4.10a The stage moment** (`stage-moment.tsx`, slots 5, 10, 15): in place of the strip, a card
holding `Spider` size 290 with `labels`, `printed`, `ghost={loop.startScores}`, `draw` and `active`
set when the Feedback closes, and `step` on the action's dimension from `stepFor`. When it has
played (or at once on a later mount), `useMilestones().acknowledge` every pending `stage_complete`
event of `run.id` whose slot is at most the run's completion count. The program moment is S7's and
acknowledges `program_complete` itself.

**4.10b One more today:** with `view.opensPaywall`: `nav.openPaywall('gate')` and remember
"pull after purchase" for this `(key, slot)`; when `access(view.nextSlot)` turns `open` while
`nav.full` is null and the view is still this Done, call `actions.oneMore()` and deal; clear the
memory when `nav.full` returns to null with access still locked. Without: `actions.oneMore()`, then
the One more today deal (§4.4). The card arrives Waiting (F4 resets the row, M §4.2).

### 4.11 Locked, skeleton

**Locked** (`locked-card.tsx`, `lockedCardR1`): header (finished stage, five mint tiles), then a
flat card: a lock disc, `stageTitle(copy, stage of view.slot, theme)` in `subhead`, that stage's
intent muted, and the button `Copy.today.locked.cta` → `nav.openPaywall('gate')`. No swap, no Not
today, no One more. Footer: only the notice. Today does not open the paywall by itself (risk 2).

**Skeleton** (`today-skeleton.tsx`): a pill (52% by 46), a title bar (64% by 30), an intent bar (92%
by 20), five tiles (60 tall), a card (300), a button (56), pulsing as one (`SkeletonGroup` labelled
`Copy.chrome.loading`); paper only for `Motion.delay.spinner`; cross-fade to Today.

### 4.12 The rest state after a finished program

For `complete`, and for `done` `final` (action 20 the same day). Header (stage 4, five mint tiles),
then the finished card (`finished-card.tsx`, `finishedCardR1`): the Done card's shape with the
program's name in `meta`, the slot 20 completion's `celebrationLine` in `subhead`, and
`fill(Copy.today.celebrationLines.programEndStats, { n: 20, days: daysTaken(run) })` in `meta`.
Under it a card with `Spider` 290, `labels`, `printed`, `ghost={loop.startScores}`, at rest.
Footer: `Copy.today.locked.nextProgramCta` → `nav.openEnding()`, disabled while
`loop.entitlements.loading`. No other control.

### 4.13 Notices

One `Notice` at a time, held in the flow hook, cleared by the next press on Today. Where: above the
main button in the card body's footer; first in Done's button section; the locked body's footer.
Lines: `firstNotToday`, `notificationsOff`, `swap.leftOne`, `swap.leftNone`, `gaps.today.writeFailed`.

### 4.14 Copy gaps (`constants/copy-gaps/today.ts`)

`pillHint`, `tileDone`, `tileToday`, `tileLater` (with `{n}`, `{total}`), `errorHeading`,
`errorBody`, `noProgramHeading`, `noProgramBody`, `writeFailed`, `customTomorrow`, `cardFrontA11y`
("{title}. Tap for why this works."), `cardBackA11y`. Before adding one, look in `Copy.today` (F3
may have kept `errorState`, `noProgramState`, `writeFailedNotice` or the tile labels): use F3's line
where it exists and list only the rest. Every gap goes in the hand-back.

### 4.15 Dark theme and accessibility, all bodies

Every colour is a semantic token with its dark variant. The navy card and the closed card are the
same in both themes; the corner piece uses `accent-soft` and `accent` with dark variants; the mint
Done card uses the success tokens; burst whites stay white. Tap targets at least 44 pt. Reading
order is the visual order; Done's button section is read after the reward. Every sheet has an
`accessibilityLabel` equal to its title.

---

## 5. Rules and checks

Each module is pure, sits in `components/today/` (or `components/table/` for `stamp-pose.ts`), has a
`*.check.mjs` beside it, imports `@/…` only as `import type`, and imports siblings and `utils/loop`
modules by relative path with `.ts` (A §3.3).

### 5.1 `today-screen.ts`

```ts
export type Body = 'skeleton' | 'error' | 'noProgram' | 'card' | 'done' | 'rest' | 'locked'
export function bodyOf(status: 'loading' | 'error' | 'ready', view: TodayView): Body
export type CardControls = { main: 'imOnIt' | 'didIt' | null
  links: ('notToday' | 'swap' | 'remindMe' | 'didItAfterAll')[]; above: 'carriedOver' | null }
export function cardControls(i: { state: DayState; carried: boolean; swapShown: boolean
  remindShown: boolean }): CardControls
export function swapShown(i: { perProgram: number; swapsUsed: number; slotSwapped: boolean
  target: string | null }): boolean
export type DoneBlock = 'card' | 'score' | 'stageMoment' | 'note' | 'nextLine' | 'tail'
export function doneBlocks(i: { slot: number; hasNote: boolean; nextSlot: number | null }): DoneBlock[]
export function tailItems(i: { notice: boolean; canOneMore: boolean; hasNote: boolean }): ('notice' | 'oneMore' | 'addNote')[]
export function laterShown(i: { options: number; custom: boolean }): boolean
export function customShown(now: WallMs, nextMorning: WallMs): boolean        // more than 45 min
export function intentStep(i: { intent: NavIntent | null; status: Loop['status']; view: TodayView }): 'none' | 'wait' | 'run' | 'drop'
export type DealKind = 'arrive' | 'oneMore' | 'swap' | 'fade' | 'none'
export function dealKindOf(i: { mark: string | null; key: DayKey; slot: number
  cause: 'mount' | 'coldStart' | 'oneMore' | 'swap' | 'return'; reduced: boolean }): DealKind
export const dealMark: (key: DayKey, slot: number) => string
```

Cases `today-screen.check.mjs` must hold. The M §4.2 rows are driven through F2's `today()`
(`../../utils/loop/today.ts`) and `bodyOf`:

1. No run → `noProgram`.
2. Next slot 6 or later, access `pending` → `skeleton`; slot 3 with access `pending` → `card`.
3. 20 completions, the last on an earlier key → `rest`; the last on today's key → `done` final → `rest`.
4. Nothing done today, next slot 6, locked → `locked`, with `position` on stage 1, five done tiles.
5. Nothing done today → `card` in the row's state, for each of `waiting`, `active`, `closed`; no row → `waiting`.
6. One done today, `oneMore` set → `card` for the next slot, `pulled` true, state `waiting` after the pull.
7. One done today, `oneMore` unset → `done`; next action vulnerable → `canOneMore` false; next slot 6
   and locked → `canOneMore` true, `opensPaywall` true.
8. Two done today → `done`, `canOneMore` false.
9. The three transitions: after a pull the row is `{ state: 'waiting', oneMore: true, remindAt: null }`
   and the view is the next slot Waiting; a swap on an Active row gives Waiting with `remindAt` null;
   completion 20 makes `complete` win on the next key.
10. Carried: slot 1 enrolled yesterday → `carried`; last completion two keys back → `carried`; a pulled
    card left undone, next key → `carried`; Closed carried → `above` null.
11. `cardControls`: Waiting → main `imOnIt`, links `notToday`, `swap`; Active → `didIt`, `remindMe`,
    `notToday`, `swap`; Closed → main null, links `didItAfterAll` only, whatever the flags.
12. `swapShown`: false at 0 left, false on a swapped slot, false with no target, true otherwise.
13. `doneBlocks`: slot 2 with a note → card, score, note, nextLine, tail (round 4 order); slot 5 →
    stageMoment in place of score; no note → no note block; `nextSlot` null or 21 → no nextLine;
    never a block after `tail`.
14. `tailItems`: order notice, oneMore, addNote; addNote absent when there is a note.
15. `laterShown` false with no options and no custom; `customShown` false at 45 min, true at 46.
16. `intentStep`: no intent → none; loading or pending → wait; card in each state → run; done,
    locked, complete, no-program → drop.
17. `dealKindOf`: unseen mark → arrive (also on cold start); same mark cold start → fade; same mark
    return → none; oneMore → oneMore; swap → swap; reduced turns arrive, oneMore, swap into fade.

### 5.2 `beat.ts`: the beat's cue table

```ts
export type BeatForm = 'full' | 'short' | 'reduced'
export type BeatCueId = 'lift' | 'slam' | 'hold' | 'dip' | 'check' | 'ring' | 'burst' | 'tile' | 'line' | 'title' | 'settled' | 'feedback'
export type BeatCue = { id: BeatCueId; at: number; ms: number; haptic: 'thud' | 'success' | 'tap' | null }
export function beatCues(form: BeatForm): BeatCue[]       // ordered by `at`, on the clock from the press
export function feedbackAt(form: BeatForm): number        // 1200, 600, 400 (after the gate)
export function contactAt(writtenAt: number): number      // max(110, writtenAt + 20): the gate
export function shiftFromContact(cues: BeatCue[], contact: number): BeatCue[]  // every cue at or after 110 moves by contact − 110
export function skipTo(cues: BeatCue[], t: number): { fire: BeatCue[]; drop: BeatCue[] }  // at a tap: what ends now, which haptics are dropped
```

The timeline (round 3 §3, "As built"; A §8.3). Times are from the press with the write landed by
90 ms; a later write moves every row from 110 on by the same amount (`contactAt`).

| Cue | Full | Short | Reduced | What | Haptic |
| --- | --- | --- | --- | --- | --- |
| `lift` | 0, 90 | 0, 90 | none | The card lifts: scale 1.02, y −3, ease-out. Holds at its top until the gate | none here: `press` is the button's own, on the press frame, in every form |
| `slam` | 110 | 110 | at the gate | Scale .965, y +3; navy to mint at once | `thud` (full, short); `success` (reduced) |
| `hold` | 110, 70 | 110, 70 | none | Hit-stop: the pose holds | |
| `dip` | 110, 240 | 110, 240 | none | The page dips 3 pt and returns | |
| settle | 180, 280 | 180, 280 | none | Back to rest with a small overshoot (stampBeat 39% to 100%) | |
| `check` | 180, 360 | 180, 360 | none | The check drops into the stamp ring (`dropIn`) | |
| `ring` | 260, 420 | none | none | Mint ring, scale 1 to 3.4, opacity .9 to 0 | |
| `burst` | 260, 840 | none | none | 24 pieces out in 420 ms, then a 60 pt drop and fade by 1100 | `success` |
| `tile` | 340, 420 | 240, 420 | none | Header tile turns mint, pops; tick at +140 | `tap` (full, short) |
| `line` | 560, 300 | 300, 300 | none | `doneStatus` and the line rise 12 pt and fade in | |
| `title` | 620, 260 | 360, 260 | none | The title under the rule fades in | |
| `settled` | 1200 | 600 | at the gate | Everything at rest | |
| `feedback` | 1200, 300 | 600, 300 | gate + 400 | The Feedback rises (`sheetUp`); its scrim with it | |

Cases `beat.check.mjs` must hold: full equals the table row by row; short has no `ring` or `burst`,
`line` at 300, `tile` at 240, `feedback` at 600, haptics `thud` and `tap` only; reduced has no
`lift`, only `slam`, `settled` and `feedback` (at 400), haptic `success` only; full's haptics are `thud`, `success`, `tap`; in every form each
cue ends at or before `feedback`'s `at` except `feedback`; any two haptics are at least 80 ms apart
(`utils/haptic-gap`'s rule); `contactAt(40)` is 110, `contactAt(400)` is 420, and
`shiftFromContact` moves `lift` not at all and `feedback` to 1510 for a contact at 420; `skipTo(cues,
300)` fires every cue and drops the `tap` at 340.

### 5.3 `components/table/stamp-pose.ts` and `components/today/burst-pose.ts`

```ts
// stamp-pose.ts (worklet-safe)
export type BeatPose = { scale: number; y: number; mint: number /* 0..1 */; check: number; ringScale: number
  ringOpacity: number; lineY: number; lineOpacity: number; titleOpacity: number; pageY: number }
export function beatPose(t: number, form: 'full' | 'short' | 'reduced', s: BeatShape): BeatPose
// burst-pose.ts (worklet-safe)
export type Piece = { x: number; y: number; r: number; s: number; hue: 'mintFace' | 'mintLedge' | 'accent' | 'white' }
export function burstPieces(n?: number): Piece[]          // burstR1's maths, the same every time
export function burstPose(t: number, p: Piece): { x: number; y: number; rotate: number; scale: number; opacity: number }
```

`BeatShape` holds the numbers of §5.2 and lives in `components/today/motion.ts`; the check passes
literals. Cases: `beatPose` at 0 is rest and navy; at 87 scale 1.02, y −3; at 110 to 180 scale .965,
y 3, mint 1; at 460 scale 1, y 0, mint 1; reduced at 0 is mint 1, scale 1, line and title opacity 1;
short and full give the same card pose; `ringOpacity` is 0 in short and reduced. `burstPieces(24)`
has 24 pieces, no piece with `x < −52`, distance 80 to 180, hues only from the four, two calls equal;
`burstPose` at 0 has opacity 0 and scale .3, at 420 is at `(x, y)`, at 840 is at `(x, y + 60)` with
opacity 0.

### 5.4 `score-step.ts` and `custom-time.ts`

```ts
export function stepFor(i: { start: number; perAction: number; doneInRun: number }): { from: number; to: number }
// from = min(100, start + perAction × (doneInRun − 1)); to = min(100, start + perAction × doneInRun)
export function customStart(now: WallMs): WallMs          // now + 30 min, up to the next quarter hour
export function customAccepts(i: { typed: Clock; held: WallMs; now: WallMs; end: WallMs }): boolean  // typedLater(...) !== held
export function onNextDate(at: WallMs, now: WallMs): boolean
```

`doneInRun` is the number of the run's completions with that dimension up to and including the slot;
`start` is `loop.startScores[dimension]`; `perAction` is `useAppConfig().scoreSteps.perAction`.
Cases: start 42, one done, per 1 → 42 to 43; three done → 44 to 45; start 99, two done → 100 to 100;
start 100 → 100 to 100; `customStart` at 10:07 → 10:45, at 10:15 → 10:45; `customAccepts` refuses
"2500", a time past `end`, and accepts "1830" at 10:15 with end 08:45 next day; `onNextDate` true
for 00:30 seen at 22:00.

### 5.5 `source-forms.ts`

Ported with its check from `master:good-partner/src/utils/action/source-forms.ts`, unchanged but
for its path and imports.

---

## 6. Contracts

| Consumes (A §) | What S1 relies on |
| --- | --- |
| §6.6 `useLoop` | `status`, `now`, `key`, `run` (with `completions`, `swaps`, `sequence`, `profile`, `programId`, `enrolledOn`), `row`, `view`, `position`, `program`, `action(slot)`, `scores`, `startScores`, `entitlements`, `access`, `settings` |
| §6.6 `useLoopActions` | `onIt`, `remind`, `notToday`, `didIt` (its `beat`, `completion.celebrationLine`), `saveFeedback`, `saveNote`, `oneMore`, `swap` |
| §6.6 `useAppNav` | `openProgram`, `openDoneAction`, `openClockSetting('morning')`, `openPaywall('gate')`, `openEnding`, `intent`, `consumeIntent`, `full` |
| §6.6 others | `useMilestones` (`pending`, `acknowledge`); S5's `useNotificationAsk`, `useCanRemindLater`, `useNotificationPermission` |
| §6.4 | `useCopy` (`today`, `chrome`, `formats`), `useAppConfig` (`scoreSteps`), `useSequences`, `stageTitle`, `actionMeta`, the `Action` and `Program` types |
| §6.3 | `today`, `position` (checks only), `beatOf`, `laterOptions`, `canRemindLater` (via S5's hook), `typedLater`, `clockOf`, `clock`, `nextMorning`, `swapTarget`, `daysTaken` |
| §6.5 | `Spider`, `StageTiles`, `ClockStepper`, `Notice`, `LinedField`, `ScoreDelta`, `SheetHeader`, `Sheet` |

**Provides:** `TodayRegion(p: { fresh: boolean; onArrived(): void })` (A §6.6). Tightened: `fresh` is
true only on the first mount after onboarding; the card body then plays the arrive deal and calls
`onArrived()` once, when the deal starts (or at once when there is no card body). S1 consumes
`nav.intent` `{ kind: 'didIt' }` per §4.8 and calls `nav.openEnding()` when the Feedback of slot 20
closes, and from the rest state's button.

**Tightened, not changed:**

- `Loop.startScores` is read as "the scores before this run's first completion" (bonuses of earlier
  runs included); `stepFor` and the stage moment's ghost depend on it.
- `SpiderProps.size`: Today's score strip passes 92 (the lab's `spiderR1(..., { size: 92 })`), not
  the 160 in A §6.5's comment; the stage moment and the rest state pass 290.
- `useLoopActions.swap` is never called when `swapShown` is false, so S1 needs no "no fit" error.

---

## 7. Files

| File | Action | Job |
| --- | --- | --- |
| `components/today/today-region.tsx` | Rewrite (F4's stub) | `TodayRegion`: reads `useLoop`, picks the body (`bodyOf`), mounts the sheets and the press catcher |
| `components/today/use-today-flow.ts` | Create | Sheet page, notice, busy, the press handlers of §4.5 to §4.10, the intent, "pull after purchase" |
| `components/today/use-beat.ts` | Create | The beat's clock, gate, haptics and skip, from `beat.ts` and `beatPose` |
| `components/today/today-screen.ts`, `.check.mjs` | Create | §5.1 |
| `components/today/beat.ts`, `.check.mjs` | Create | §5.2 |
| `components/today/burst-pose.ts`, `.check.mjs` | Create | §5.3 |
| `components/today/score-step.ts`, `.check.mjs` | Create | §5.4 `stepFor` |
| `components/today/custom-time.ts`, `.check.mjs` | Create | §5.4 Custom bounds |
| `components/today/source-forms.ts`, `.check.mjs` | Port | §5.5 |
| `components/today/motion.ts` | Create | S1's numbers: `BeatShape`, the deal and score-step cue times |
| `components/today/today-head.tsx` | Create | §4.1 |
| `components/today/action-card.tsx` | Port | §4.3 front, back, flip, deal pose |
| `components/today/closed-card.tsx` | Create | §4.3 Closed |
| `components/today/card-body.tsx` | Create | §4.3 body and footer |
| `components/today/done-card.tsx` | Create | §4.10 item 2 with the beat's pose |
| `components/today/burst.tsx` | Create | §4.9 pieces |
| `components/today/done-body.tsx` | Create | §4.10 order, `mt-auto` tail |
| `components/today/score-strip.tsx` | Create | §4.10 item 3 |
| `components/today/stage-moment.tsx` | Create | §4.10a |
| `components/today/next-line.tsx` | Create | §4.10 item 5 |
| `components/today/locked-card.tsx` | Create | §4.11 |
| `components/today/finished-card.tsx`, `rest-body.tsx` | Create | §4.12 |
| `components/today/today-skeleton.tsx` | Create | §4.11 |
| `components/today/when-sheet.tsx` | Create | §4.5 pages `when`, `later`, `custom` |
| `components/today/feedback-sheet.tsx`, `note-sheet.tsx`, `swap-sheet.tsx` | Create | §4.10, §4.7 |
| `components/today/scenario-seed.tsx` | Create | Dev only: a context that seeds the flow's sheet, page, notice, flip and a held beat time for scenarios |
| `components/table/deck.tsx` | Rewrite | The corner piece and the deal's anchor |
| `components/table/use-deal.ts` | Adapt | Kinds of §4.4 |
| `components/table/stamp-pose.ts`, `.check.mjs` | Rewrite | `beatPose` |
| `components/dev/scenarios/today.tsx` | Fill (F4's empty list) | §8 scenarios |
| `constants/copy-gaps/today.ts` | Fill (F3's empty file) | §4.14 |

**Foreign edits (only if F4 has not provided them):** `utils/local/today.ts` with the four functions
of amendment 1, listed in the hand-back.

---

## 8. Gallery scenarios

One per lab still, same id, in `components/dev/scenarios/today.tsx`, rendering `TodayRegion` from
F4's fixtures in the sandboxed query client. "Seed" is `scenario-seed.tsx`; "patch" is a change to
the fixture's data through F4's fixture override (or composed in the scenario file if F4 has none).

| Still id (lab group) | Fixture | Patch or seed |
| --- | --- | --- |
| `today.waiting` (states) | `waiting` | none |
| `today.active` (states) | `active` | none |
| `today.active · reminder set` (states) | `active` | row `remindAt` 18:30 today |
| `today.done` (states) | `done` | none |
| `today.closed` (states) | `closed` | none |
| `today.carried-over` (states) | `carried` | none |
| `today.first-time` (first) | `first` | none |
| `sheet.when` (first) | `first` | seed sheet `when` |
| `sheet.later-today` (first) | `waiting` | clock 10:15; seed sheet `later` |
| `sheet.notification-time` (first) | `first` | seed: the flow has called `ask()` after Now (S5's sheet draws itself; until S5 merges, its stub) |
| `today.active · notifications refused` (first) | `active` | permission `denied`; seed notice `notificationsOff` |
| `today.done · the stamp` (after) | `done` | seed beat `full` held at 380 ms |
| `sheet.feedback · feeling` (after) | `done` | the action's `feedbackType` `feeling`, feedback null; seed sheet `feedback` |
| `sheet.feedback · reaction, with a note` (after) | `done` | `feedbackType` `reaction`, feedback `smiled`, a note; seed sheet `feedback` with the note open |
| `today.done · with a note` (after) | `done` | a note on the completion |
| `today.done · stage end` (after) | `stageOneDoneFree` | entitlements premium |
| `today.one-more · dealt` (after) | `done` | row `oneMore` true |
| `today.done · two today` (after) | `doneNoMore` | two completions today |
| `today.done · next is vulnerable` (after) | `done` | next action's intensity `vulnerable` |
| `sheet.swap` (swaps) | `waiting` | seed sheet `swap`, reason `too_much` |
| `today.waiting · after a swap` (swaps) | `waiting` | a swap row on slot 2; seed notice `swap.leftOne` |
| `card.back · why this works` (swaps) | `waiting` | seed flipped |
| `today.locked` (locked) | `locked` | none |
| `today.waiting · action 6, after the letter` (letter) | `stageOneDoneFree` | entitlements premium, clock the next morning |
| `today.waiting · the second program` (ending) | `secondProgram` | none |
| `today.program-complete` (endings) | `finished` | none |
| `today.pending` (no still) | `locked` | entitlements `loading` |

The lab's gallery group `waiting` holds three paywall stills (S6's); this slice's "waiting" stills
are the `today.waiting · …` ids above. The `locked` group's `program.*` and `sheet.done-action`
stills are S2's.

---

## 9. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` at zero from `good-partner/` and a
commit (`feat(today): …`).

**Part A: states, controls and sheets**

1. **The deal from the corner** (riskiest of part A). Rewrite `table/deck.tsx` as the corner piece
   with its anchor; adapt `use-deal.ts` to §4.4's kinds; write `today-screen.ts`'s `dealKindOf` and
   `dealMark` with their cases. True after: `use-deal` compiles against `deal-pose.ts` with no
   `first-run`. Proof: `node --test src/components/today/today-screen.check.mjs`.
2. **`today-screen.ts` complete** with every case of §5.1, driving F2's `today()`. Proof: the check.
3. **`motion.ts`, `custom-time.ts`, `source-forms.ts`** with checks. Proof: the checks.
4. **The header and skeleton**: `today-head.tsx`, `today-skeleton.tsx`, the copy gaps for tiles and
   pill. Proof: typecheck.
5. **The card**: `action-card.tsx` (port), `closed-card.tsx`, `card-body.tsx` with the footer
   controls and the carried line. Proof: typecheck, lint.
6. **`TodayRegion` and `use-today-flow.ts`, part A**: `bodyOf`, error, no program, locked, rest body
   (`finished-card.tsx`, `rest-body.tsx`, without the beat), the notice, Not today with the first-ever
   line, `fresh` and `onArrived`, the arrive, fade and rollover. Proof: the three checks.
7. **When sheet**: pages `when`, `later`, `custom`, the ask (`commitOnIt`), Remind me, the pulled-card
   shortcut. Proof: typecheck.
8. **Swaps**: `swap-sheet.tsx`, `swapShown` with `useSequences`, the swap deal and notices. Proof:
   the check.
9. **Scenarios, part A**: every still of §8 that does not need Done or the beat. Proof: typecheck.

**Part B: the beat, the Feedback, Done, the stage moment** (starts after task 9 is committed)

10. **The beat as data**: `beat.ts`, `stamp-pose.ts` (`beatPose`), `burst-pose.ts`, with every case of
    §5.2 and §5.3. Proof: the three checks.
11. **`use-beat.ts`**: the clock on `useClip`, the gate on the write and the view, haptics from the
    cues, skip, the reduced and screen-reader forms, the failure path. Proof: typecheck, lint.
12. **`done-card.tsx`, `burst.tsx`, the tile's `justDone`**, wired into the Did it flow from Active,
    from Closed (I did it after all) and on the rest state's card at slot 20. Proof: typecheck.
13. **The Feedback and note sheets**, timed by `feedbackAt`; slot 20 closes onto `nav.openEnding()`.
    Proof: typecheck.
14. **Done body**: `done-body.tsx` in round 4's order, `score-step.ts` and `score-strip.tsx`,
    `next-line.tsx`, the tail with `mt-auto`, the score step's cues. Proof: the check.
15. **One more today**: the deal, the gate case with "pull after purchase". Proof: typecheck.
16. **The stage moment**: `stage-moment.tsx` and the acknowledgement of `stage_complete`. Proof:
    typecheck.
17. **The intent**: `intentStep` wired to `nav.intent`. Proof: the check.
18. **Scenarios, part B** and the copy-gap file's final list. Proof: the three commands; the
    hand-back lists every gap and any foreign edit.

---

## 10. Acceptance

From `good-partner/`:

1. `npm run typecheck`, `npm run lint`, `npm run check`: zero errors, zero warnings.
2. `node --test src/components/today/*.check.mjs src/components/table/stamp-pose.check.mjs` passes,
   including every M §4.2 row and the three transitions (§5.1 cases 1 to 10), the beat in full,
   short and reduced (§5.2), and Done's order (§5.1 case 13).
3. `rtk proxy grep -rn "from '@/" src/components/today/*.ts src/components/table/stamp-pose.ts`
   shows `import type` only.
4. `git diff --name-only feat/v1-app...HEAD` lists only `src/components/today/**`,
   `src/components/table/{deck.tsx,use-deal.ts,stamp-pose.ts,stamp-pose.check.mjs}`,
   `src/components/dev/scenarios/today.tsx`, `src/constants/copy-gaps/today.ts`, and any listed
   foreign edit.
5. `components/dev/scenarios/today.tsx` exports a scenario for every id in §8.
6. No user-facing string literal in `src/components/today/*.tsx`: every `ThemedText` child and every
   `accessibilityLabel` comes from `copy`, `gaps` or a value.
7. `components/today/motion.ts` holds every S1 number; `constants/motion.ts` is unchanged.

---

## 11. Left for the device pass

The weight of the deal from the corner and its landing `tap`; the beat in the hand (`press`, `thud`,
`success`, `tap` 80 ms apart, so a late frame may drop the `tap`); the burst's look and frame rate on
Android; whether the jump from the tall action card to the shorter Done card at the slam reads as
one object; the hold at the top of the lift on a slow network; Done's button section at the fold on
an 844 pt phone with a two-line line (round 4 §3); the evening notification's Did it from a cold
start; the day rolling over while Today is open.

## 12. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | D §8.3 wants the write before the beat; round 3's table starts the beat at the press | The lift plays at the press and holds at its top until the write has landed and the view shows Done; everything from the slam shifts by the wait |
| 2 | D §11.4 says the gate paywall opens on the next morning's open; the lab opens it only from Continue my program or One more today | The lab: Today never opens a paywall by itself. One constant, `AUTO_GATE = false` in `components/today/motion.ts`, would open it once on the first locked view with `profile.paywallFirstSeenAt` null |
| 3 | Where the dealt card comes from: the lab drops it from above; the Ledge deal is from a deck | From under the corner piece, which acts as the deck and never moves |
| 4 | D §14 keeps a button on the no-program state; no nav call exists for it | No button: the shell sends a user with no run to onboarding |
| 5 | Haptics under Reduce Motion | Kept, thinned to `press` and `success` |
| 6 | The lab shows the swap link and then "No other action fits this slot." | The link is hidden when `swapTarget` has nothing for the slot |
| 7 | Remind me when two notifications are already set | Hidden unless the card already has a reminder (replacing one keeps the count) |
| 8 | Spider size on the score strip: A §6.5's comment says 160, the lab 92 | 92 |
| 9 | One more today bought through the gate | The pulled card is dealt as soon as access opens and no full screen is up (the lab's `afterBuy`) |
| 10 | Stage events left pending after a kill | Acknowledged without a show once their slot is done; the Done state's graph is the replay that day |
| 11 | A Feedback left open across a tab move | The sheet is modal over the stage; nothing special |
| 12 | Tomorrow's line wording after midnight and before the morning time | As the lab: "tomorrow" |

## Contract amendments requested

1. **`utils/local` (F4): four device functions for Today.** A §6.6 says the first "Not today" is a
   device flag in `utils/local` but names no function, and the once-a-day deal needs a device mark
   (`effects-catalog` `deal-in`). Requested in `utils/local/today.ts`:
   `getDealtMark(userId: string, runId: string): string | null`,
   `setDealtMark(userId: string, runId: string, mark: string): void`,
   `hasSeenNotToday(userId: string): boolean`, `markNotTodaySeen(userId: string): void`, synchronous
   over `expo-sqlite/kv-store`. Built on this form; if F4 ships without them, S1 adds the file as a
   listed foreign edit.
2. **A §5 S1 acceptance, "gallery groups … `waiting`".** The lab's `waiting` group is three paywall
   stills (S6). Requested reading: S1's acceptance covers the `today.waiting · …` stills outside
   `states` (§8) and `today.program-complete`; the `waiting` group stays with S6.

## As built

Built on `feat/v1-today` from `feat/v1-app` in 13 commits. From `good-partner/`, `npm run typecheck`,
`npm run lint` and `npm run check` are at zero errors and zero warnings; `check` runs 515 tests, up
from the baseline of 471.

### What was built

- **Pure modules, each with a check.** `today-screen.ts` (17 cases, §5.1), `beat.ts`,
  `table/stamp-pose.ts` (rewritten as `beatPose`), `burst-pose.ts`, `score-step.ts`, `custom-time.ts`
  and `source-forms.ts` (ported).
- **The region.** `today-region.tsx` and `use-today-flow.ts`; `use-beat.ts`; and `motion.ts`, which
  holds `TodayMotion`, `BEAT_SHAPE`, `BEAT_GATE` and `AUTO_GATE = false`.
- **The parts.** `rise.ts`, the header, the skeleton, the action card (ported), the closed card, the
  card body, the Done card and the burst, the Done body, the score strip, the stage moment, tomorrow's
  line, the locked card, and the finished card with the rest body.
- **The sheets.** When (pages `when`, `later`, `custom`), swap, Feedback and note.
- **Dev only.** `scenario-seed.tsx`.
- **Table pieces.** `table/deck.tsx` is rewritten as the corner piece. `table/use-deal.ts` is adapted
  to the kinds `arrive`, `oneMore`, `swap`, `fade` and `none`.
- **Gallery.** 26 scenarios: every id in §8 except `sheet.notification-time`, which is S5's.

### Differences from this spec, and why

1. **One shell for every program body.** The card, Done, locked and rest bodies stand on a single
   `ScreenShell`. It holds the corner piece (`backdrop`), the header and a body group keyed on body
   and day. This keeps the header in place when Done gives way to One more today's card, so the title
   can cross-fade. It also lets the corner piece outlive every card, so a deal can measure it. The
   skeleton, error and no-program states each have their own shell. Done still passes no footer.
2. **Corner piece colours.** It uses its own tokens, `corner` and `corner-ledge` (light `#D3CBF2` on
   `#ADA5ED`, dark `#3D3C69` on `#6A65AF`): the lab's `.r1corner` mixes the action face into the canvas,
   38% for the piece and 72% for its ledge. (It first used `action-soft`, which is periwinkle, not the
   lab's lavender; screen review I-2.) It is mounted under the content through
   `backdrop`, not over it through `deck`.
3. **Where the deal is chosen.** It is chosen once per card, in a render-phase latch in the region, so
   the card mounts already knowing how it arrives. The arrive header rise is done by remounting
   `TodayHead` under a new key. `useDeal` now takes the corner piece's anchor ref (`deckRef`) instead
   of owning it. The mark is written when the deal starts. In a fixture the kind is always `none`, and
   the mark is never read or written.
4. **`today-ring-pulse` is not built.** `StageTiles` has no prop for it. This is a gap for F5 or
   wave 4.
5. **The intent does not finish a deal in flight.** The region has no handle on it. The beat's lift is
   applied on a wrapper outside the deal's transforms, so the two compose. Intent and pull-after-purchase
   run on the next frame (`requestAnimationFrame`), because lint forbids calling `setState` from an
   effect.
6. **The tile lands on the beat's `tile` cue** (fix round 1, review important 2). `StageTiles` is
   told the slot from the press, with a hold long enough to keep today's look, and a delay of 0 when
   the clip's `tile` cue fires: 340 (full) or 240 (short) on the beat's clock, which waits at the gate.
   That is independent of when the completion reaches the cache. It is let go when the Feedback rises,
   so a remount of the header later does not pop it again.
7. **The beat uses one `useClip` for full and one for short**, each with its own cue table. A skip
   fires the `tile` and `feedback` peaks and drops the haptics that `skipTo` names. The reduced form
   moves nothing and does not run through `useClip`, whose Reduce Motion path would fire every cue at
   once. At the gate it plays `success`, and the Feedback rises 400 ms later (a timer, cleared on skip
   and unmount). `contactAt` and `shiftFromContact` stay as §5.2 specifies them, but the runtime gate
   is `useClip`'s, which freezes the clock at 90 instead of shifting the cues.
8. **Error copy.** Errors use `Copy.chrome.genericErrorState` and `retryCta`. Failures use
   `Copy.today.status.saveFailed`. There are no `errorHeading`, `errorBody`, `writeFailed` or
   `noProgramHeading` gaps; `status.noProgramTitle` is used instead.
9. **`customAccepts({ typed, now, end })`** follows review fix 6. It takes a typed time when
   `parseClock` reads it and its next occurrence falls no later than `end`. The time already held is
   accepted too.
10. **Pure-module imports.** Every pure module imports `@/` as types only (acceptance 3). The hooks
    (`use-today-flow.ts`, `use-beat.ts`), `motion.ts` and `rise.ts` import `@/` values, as hooks and
    tokens must. The burst's numbers stay in `burst-pose.ts` because its node check cannot import
    `motion.ts`; `motion.ts` re-exports them as `BURST_TIMING`.
11. **Stage events.** The region acknowledges every pending `stage_complete` event of the run whose
    slot is at most the completion count, once Done has been revealed. That covers the stage moment
    and risk 10 in one rule. Each id is acknowledged once. In a fixture nothing is acknowledged.
12. **Slot 20.** The rest body's button stays hidden until the Feedback has closed. Closing the
    Feedback calls `nav.openEnding()`.
13. **Scenario seeds.** Notices are seeded by key, for example `notificationsOff` or `swap.leftOne`.
    `today.active` patches `remind: null`, because the `active` fixture already has 18:30;
    `… · reminder set` uses the fixture as it is. `… · notifications refused` cannot set the
    permission to `denied` while S5's hook is a stub, so it only seeds the notice. Feedback type and
    intensity are patched on every action in the content. `today.one-more · dealt` adds the pulled
    day row.
14. **Formatting.** Files are formatted with the repo's `.prettierrc`.

### Foreign edits

- `components/ui/ledge.tsx` (fix round 1): an optional `accessibilityHint` prop, passed to the
  pressable form only. Every export is unchanged. The program pill uses it for `pillHint`.

F4 already provided `utils/local/today.ts` with the four functions of amendment 1.

### Copy gaps (`constants/copy-gaps/today.ts`)

| Key | Notes |
| --- | --- |
| `pillHint` | |
| `tileDone`, `tileCurrent`, `tileLater` | Shared keys (Rulings §0.1) |
| `noProgramBody` | |
| `customTomorrow` | |
| `cardFrontA11y`, `cardBackA11y` | |
| `cardBackHead` | "{hint} · {dimension}" |
| `clockEarlier`, `clockLater`, `clockField` | Shared keys |
| `clockDone` | "Done", the bar over the number pad; shared with `me.ts` |
| `scoreA11y` | "{dimension}, {from} to {to}" |
| `chartA11y` | |

The card back's sources line uses `"{source}"` as its template, plus `Copy.today.card.sourcesMore`. Since
screen review m-3 it draws the first citation whole (it wraps) and the count in bold, as the lab does.

### Pending for the database

Nothing. There is no migration, and no Sanity write.

### Left for the device pass

§11 still applies in full. In addition:

- Whether remounting the header for the arrive rise flashes a frame.
- The swap's exit to the corner: Reanimated `exiting` on the keyed card.
- The navy wash on the Done card before the slam.
- Where the burst sits over the stamp.
- The press catcher, which covers the region but not the tab bar.
- The score strip's layout at 92.
- Pull after purchase with the real paywall.
- A cold start's `fade` against a tab return's `none`.

### Fix round 1

These are the review's 13 findings (`2026-12-05-v1-app-build-code-review-07-today.md`). Each is
fixed except minor 11, which is the kit gap of item 4.

- **Custom page.** It passes `field`, takes `clockDone` and follows the typed time through
  `customChosen`.
- **Header tile.** It lands on the cue.
- **Reduced form.** The Feedback rises at the gate plus 400 ms.
- **Feedback sheet.** It closes once, and its links wait while a save is out.
- **Focus.** It moves to the Done card when the Feedback closes.
- **Flip.** It resets on every new card.
- **Closed card.** It lifts on I did it after all.
- **Rest chart.** It waits for the Feedback.
- **Did it on a stale device.** When another device already saved the action, Did it lands on Done
  and shows no failure.
- **Intent.** It waits while a write is out (`intentStep`'s `busy`).
- **Pill hint.** It is passed as a real hint.
- **Burst.** Its cue and its white come from `motion.ts` and the theme.
- **Remind me.** It hides when the later page would be empty.


### Wave 4 (parked kit gap)

- **`today-ring-pulse` is built** (closes "As built" 4 and review 07 minor 11). `StageTiles` takes `pulse?: number`
  (the tile, by its number as `justDone`) and `pulseDelay?: number`: a second ring, the steady ring's outline, leaves
  from behind it once per value, 1 to `Motion.scale.ringPulse` (1.22) and `Motion.alpha.ringPulse` (0.5) to 0 over
  `duration.slow`, ease-out; only on the current tile; border Views, no shadow; nothing under Reduce Motion; never
  loops. Pure parts: `pulses` and `ringPulseFrame` (`stage-tile-look.ts`, 2 cases) and `ringPulseOf` in
  `today-screen.ts` (the current tile at `TodayMotion.ringPulse.arrive` = 420 on an arrive, `.dealt` = contact + 10
  after One more today, none on a swap, a fade or no deal), all seen failing first. The gallery has a replayable
  "tile 8, its ring pulses once at 420 ms". **Device pass:** the pulse's look against the lab, its timing against the
  deal (counted from the header's mount, not the deal's clock), and that a touch that skips the deal does not cut it
  (the catalogue's "snaps with the arrival" is not wired: the pulse has no skip handle).
- **Fix round 1 of the tidy review (review 16, m1):** the pulse now snaps with the arrival. The tile's progress
  value takes `useSnapOnTouch`, so the touch-down inside the screen's `ArrivalScope` that finishes the deal puts it
  at 1, where `ringPulseFrame` draws nothing (the case `at(1)` gives opacity 0 already holds). This works whether the
  pulse is still waiting on its delay or mid-flight. Off a scope it does nothing. Device pass: touch at about 100 ms
  on an arrive; no ring should leave.

### Screen review fixes (`2026-12-05-v1-app-build-screens-today.md`)

- **Corner piece (I-2).** `corner` / `corner-ledge` tokens with the lab's mixed values, light and dark.
- **Flip at rest (I-3).** The card and its back face are turned only while the flip turns (`flipTurn`,
  `today/flip-turn.ts`, 5 cases, seen failing first): once the side settles at 0 or 1 both are at 0°, so
  the back face is drawn flat and its text crisp. The turn, the 90° swap and the Reduce Motion cross-fade
  are unchanged. Device pass: the back face crisp at rest, and no jump at the end of a flip.
- **Sources line (m-3).** `sourcesLine` returns the first citation whole and the "+n" apart
  (`source-forms.check.mjs`, seen failing first); the card draws the line unclipped and the count bold.
- **Back hint (m-4).** "Back to the action" and its icon are in the content colour, as the lab's
  `.card-piece.back .fliphint`.
- **Carried-over line (m-2).** Left-aligned, in the content colour, 600 15/22 (`.aboveline`), through a
  new `objectType.aboveLine` (added to spec 05's object type table).
- **Done's room (I-4).** Today's blocks are 18 apart, the lab's `.r1phone .body` (`TodayLayout.gap`,
  `today/layout.ts`; it was the older `.phone`'s 24), in the region, the body group and Done. The score
  strip's card pads 12 by 16 (`.scorestrip`) and the stage moment's 14/12/16 with a 6 gap (`.stagemoment`).
  The block order already matched the lab. On frame 18 this lifts One more today by about 36 pt, so Add a
  note comes above the fold without the tab bar; the lab's own stills of 18 and 22 are 946 and 1024 pt
  tall, so with the tab bar, or with a note, the tail is met by scrolling there too (the lab's note: "after
  ... a note they are met once those are read"). Recheck once line heights apply.
- **The note card (m-6).** "Edit" is the accent link (`.link`, sized to its text, with a hit slop), and the
  card's rows are 4 apart (`.stack.g4`).
- **The card footer's gap (with program/onboarding M1).** 4 apart, the lab's `.r1phone .foot`, and 6 more under a
  notice (`.foot .notice`); it was 12. Measured on lab-12: the links' row starts 4 pt under I'm on it's slab.

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **The Did it burst crashed on the device's UI thread.** `burstPose` defaulted a parameter to the
  module's `BURST`, which the worklets plugin does not capture, so every burst threw. `BURST` is read in
  the body now, and `components/worklet-defaults.check.mjs` fails on any worklet default that is not a
  literal. Only the gallery was checked afterwards; Did it through the real app is on the device list.
- **The ring pulse** on today's tile (wave 4) passes through `StageTiles`' `pulse`, and a touch that
  skips the deal ends it.
- **Copy:** `constants/copy-gaps/today.ts` is empty since wave 4's content pass; the lines listed above
  are CMS fields read through `useCopy()` (spec 04).

### Last fix round (the final review; 2026-12-06)

| Finding | As built now |
| --- | --- |
| M5, the CMS's swaps per program above the database's 2 | `mergeCopy` takes `ceilings` (`COPY_CEILINGS` in `merge-copy.ts`, `today.swap.perProgram`: 2, checked); a CMS figure inside the Studio's bounds (0 to 5) but above 2 is clamped to 2, so the link and its "left" count never offer a swap the trigger refuses (GP102). The swap itself stays two writes (the swap row, then the day back to Waiting), as the review allows: a failed second write leaves the card on the replacement until the next refetch |
