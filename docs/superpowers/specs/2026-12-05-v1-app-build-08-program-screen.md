---
name: v1-app-build-08-program-screen
description: Build spec for slice S2 of the v1 app build (wave 3): the program screen in its two forms (the live form on the `board` region, the locked form onboarding and the next-program screen use), the other-programs sheet in each program's dimension colours, and the done-action sheet with its note editing. Read before building or reviewing `components/program/**`.
---

# v1 app build 08: the program screen (S2)

5 December 2026. One slice of `2026-12-05-v1-app-build-00-architecture.md` ("the architecture",
"A" below). Paths are relative to `good-partner/src/` unless they say otherwise.

## 1. Goal and scope

When this slice is done:

- Today's pill pans to the `board` region and shows the **live form**: the program's name under
  "Your program", four stage rows with their tiles in the user's real state, a back icon, and for a
  user without access the lock on stages 2 to 4 with "Continue my program" pinned. A done tile, here
  or on Today, opens the **done-action sheet**.
- Onboarding step 7 and the next-program screen can draw the **locked form** of any program with
  its one reason, and open the **other-programs sheet**, whose rows are pieces in each program's
  primary dimension colours, with flat grey rows for locked programs last.
- The done-action sheet shows the action, its number and stage, the Feedback given, "Your note"
  with Add or Edit, and Why this works. Editing a note happens in the same sheet and saves through
  `useLoopActions().saveNote`.
- Nothing shows an action before its day.

Out of scope, and who owns it:

| Not here | Owner |
| --- | --- |
| Ranking programs, choosing the reason, deciding which rows the sheet lists, enrolling | S3a (onboarding), S7 (next program): they pass `program`, `reason`, `rows`, `locked` in |
| The step's top row (Back, the count) and step motion around the locked form | S3a |
| The pan to and from `board`, the HUD, the tab bar, mounting `DoneActionSheet`, the paywall route | F4 |
| The Feedback sheet after Did it and the Done card's note | S1 |
| `StageRow`, `StageTiles`, `Sheet`, `SheetHeader`, `LinedField`, `Notice`, `Skeleton`, `Ledge`, `DimensionToken`, `Icon`, `Button`, `IconButton`, text styles | F5 and the frozen kit |

## 2. Sources

Precedence as A §2: the owner (rounds 2 and 4), then the lab as built, then D and M, then A.

| Source | What it settles here |
| --- | --- |
| Round 4 §1, "As built" | The locked form's free block reads `Copy.today.programScreen.freeBlock` (the new line is in `revision`; F3's fallback carries it). Same place, same part, pinned with the button |
| Round 2 §3 | The reason in its own white card (`card-flat`) under the title, the program's primary dimension token on its left, nothing else in it. Locked form only |
| Round 2 §4 | Other-programs rows as pieces in the primary dimension's face, deep edge as slab, the set's ink for everything on the face, glyph left, chevron right, ranking order; locked programs flat and grey; the recommended program stays the one navy card (that card is S7's `nextPickR1`; it is never a row) |
| Round 2 §1.2 | Tile looks, presses and spoken labels; a done tile opens that action's sheet |
| D §9 | Both forms, the done-action sheet's contents, "upcoming actions are never shown before their day" |
| D §6 | Text roles: `display` title, `overline` eyebrow, `subhead` stage title, `body` intent, `meta` meta line |
| The lab, live form | `docs/design/ledge/v1-revision-lab.js`: `programBody` (l. 296), `sheetFor` cases `action` and `note` (l. 342 to 363), hands `tile`, `note`, `saveNote`, `back`, `paywall`, `close` (l. 657 to 695), stills l. 855 to 857 |
| The lab, locked form | `v1-revision-onboarding.js`: `screen(o)` at `st.kind === "program"` (l. 121 to 128), hands `obOthers`, `obPick`, `obCloseSheet`; stills l. 276 to 279 |
| The lab, sheet with locked rows | `v1-revision-ending.js`: `othersSheet` (l. 58 to 63) |
| Parts | `docs/design/ledge/parts.js`: `stageRowR1` (l. 394), `stageTilesR1` (l. 275), `reasonCardR1` (l. 429), `freeBlockR1` (l. 439), `programRowR1` (l. 443), `lockedRowR1` (l. 518), `sheetR1` (l. 346), `effortBars`, `metaRow` |
| Styles | `docs/design/ledge/ledge.css`: `.stagerow` (l. 728 to 732), `.stagerow.preview`, `.freeblock`, `.progrow`, `.reasoncard`, `.option.dimrow` (l. 793 to 802), `.lockedrow` (l. 914 to 915), `.r1links`, `.r1sheet` (l. 703 to 716) |

## 3. What exists

D0 deletes all of these before this slice is cut. Read them with `git show master:good-partner/src/<path>`.

| `master:` path | Kept | Cut |
| --- | --- | --- |
| `components/ui/kept-day-sheet.tsx` | The shape of a read sheet inside `Sheet` (header clear of the pinned close, cards on `bg-canvas` inside the card-coloured panel); `PostHogMaskView` around the user's text; the editor holding its own text state so a keystroke redraws only the field; Save with `loading` | Day and date title, the dimension token beside the title, "Kept", sources, the delete button, the local draft, the 160-character `CardLine` |
| `components/scenes/home/board-region.tsx` | `ScreenShell` as the region's scroll; `useRegionHeading` on the title; holding the last target while a sheet animates out | The board, the diary, the future-week sheet, check-ins, celebrations taking the region |
| `components/scenes/home/board-back.tsx` | Nothing: the live form draws its back icon in its own content (§4.2) | All |
| `components/program/program-offer.tsx` | `AlternativeRow`'s accessibility label (`name. reason`) and `LockedRow`'s (`name. label`, disabled) | `ProgramHero`, the navy hero, the deck backs, `matchReason` |
| `components/onboarding/steps/program-overview-step.tsx` | Nothing | `MiniTrack`, `WeekPath`, the hero |

Kit used as it is (after F5): `Sheet` (`components/sheet.tsx`: its own close, scrim, drag, Android
back, `field`, `locked`), `ScreenShell` (S3a's, props frozen; its `footer` prop pins a button inside
the region), `StateView`, `Skeleton`, `Ledge`, `Card`, `Button`, `IconButton`, `Icon`,
`DimensionToken`, `StageRow`, `SheetHeader`, `LinedField`, `Notice`, `ThemedText`,
`useRegionHeading`, `resolveDimension` (`utils/theme/dimension-style.ts`), `Families`
(`theme`), `fill` (`utils/fill.ts`), `stageTitle` and `actionMeta` (`utils/content/format.ts`).

## 4. What is built

### 4.1 Values every form reads

| Value | From |
| --- | --- |
| The run, its completions, today's view, access | `useLoop()`: `run`, `history`, `view`, `access(slot)`, `program`, `status` |
| Writes | `useLoopActions().saveNote(completionId, note)` |
| Navigation | `useAppNav()`: `closeProgram`, `openDoneAction`, `openPaywall('gate')`, `region`, `full` |
| Actions by id, programs by id, dimension names | `useActions()`, `usePrograms()`, `useAppConfig().data.dimensions` |
| Every line | `useCopy()`, plus `constants/copy-gaps/program.ts` (§7) |

Stage titles always go through `stageTitle(copy, n, stage.theme)`. A dimension's name is
`dimensions.find(d => d.id === id)?.name ?? ""`.

### 4.2 The live form (`ProgramScreen` with `form: 'live'`, inside `ProgramRegion`)

`ProgramRegion` renders `<ProgramScreen form="live" />` and, while `nav.region === 'board'` and
`nav.full === null`, registers Android's back to call `nav.closeProgram()` (a sheet opened later
registers after it and wins). It draws nothing else.

Layout, top to bottom, in `ScreenShell` (no `topInset`; the content starts under the HUD inset):

| # | Element | Detail |
| --- | --- | --- |
| 1 | Back icon | `IconButton name="back"`, left, its own row. Calls `nav.closeProgram()`. Label: gap `backA11y` |
| 2 | Eyebrow | `overline`, muted: `Copy.today.programScreen.eyebrow` |
| 3 | Title | `display`: `loop.program.name`. `accessibilityRole="header"`, `ref={useRegionHeading()}`. 4 pt under the eyebrow |
| 4 | Four stage rows | `StageList` (§4.5), 24 pt under the title. Rows from `programRows` (§5.1). Each `StageRow` gets `title` = `stageTitle(...)`, `intent`, `intensity`, **no** `intensityWord`, `tiles`, `locked`, `lockLabel` = gap `stageLocked`, `onPressDone(n)` = `nav.openDoneAction({ runId: run.id, slot: n })`, `tileLabel` from the three tile gaps (§4.6) |
| 5 | Pinned foot | Only when `anyLocked` (§5.1): `Button` filled primary, `Copy.today.locked.cta`, calls `nav.openPaywall('gate')`. Passed as `ScreenShell`'s `footer`, so it does not scroll |

There is no reason card, no meta line, no free block and no intensity word on the live form.

Tiles (drawn by F5's `StageTiles` in its `program` variant): done is a mint piece with a tick and
presses; current is the accent face with its ring and does nothing; later is a flat grey tile with
its number and is inert. A locked row shows the lock before its title and dims its intent and tiles
to 55% (A amendment 2 keeps this distinct from the locked form). Done tiles inside a locked row
still press.

States:

| `loop.status`, data | Shows |
| --- | --- |
| `loading` | Back icon, then `Skeleton` bars: eyebrow (96 x 14), title (220 x 32), and four row blocks (title 180 x 20, two intent lines 100% and 70% x 14, a row of five 44 pt tiles). No foot |
| `error` | Back icon, then `StateView kind="error"` with `Copy.chrome`'s generic error heading and its retry label; retry calls `queryClient.refetchQueries({ type: 'active' })` |
| `ready`, `run === null` | Back icon only (unreachable: the pill exists only with a run) |
| `ready`, `loop.program === null` (CMS missing the program) | Back icon, then `StateView kind="plain"` with the generic error heading, no action |
| `ready`, a completed run (rest state after action 20) | Every tile done, no current, no lock, no foot. Each done tile still opens its sheet |
| `ready`, access `pending` for slot 6 (store not answered) | No lock and no foot until the store answers; rows and tiles as normal |

Motion: none of its own. The camera pans in and out (F4, `Motion.camera.tabPan`); the region is
opened often, so nothing rises or staggers on arrival. Tile presses are the `Ledge` press.

### 4.3 The locked form (`ProgramScreen` with `form: 'locked'`)

Props (A §6.6, tightened in §6): `program`, `reason`, `starting?`, `onStart()`,
`onSeeOthers()`, and the optional `showOthers?: boolean` (default `true`).

`ProgramScreen` draws its own `ScreenShell`. The host draws the step's top row in its HUD and
publishes no HUD footer (S3a).

Body, top to bottom:

| # | Element | Detail |
| --- | --- | --- |
| 1 | Eyebrow | `overline`, muted: `Copy.today.programScreen.eyebrow` |
| 2 | Title | `display`: `program.name`, header role, 4 pt under the eyebrow |
| 3 | Reason card | `ReasonCard` (§4.5), 12 pt under the title: `DimensionToken dimensionId={program.primaryDimension} size={40}` then `body` text `reason`. Nothing else in it |
| 4 | Meta line | `meta`, muted: `fill(Copy.today.programScreen.meta, { stages: 4, actions: 20 })` (4 = `program.stages.length`, 20 = stages x 5), 12 pt under the card |
| 5 | Four stage rows | `StageList`, 24 pt under the meta line. Tiles all `later` numbered `i*5+1` to `i*5+5`; stage 1 open, stages 2 to 4 `locked`; every row gets `intensityWord` = `Copy.chrome`'s effort word for its intensity; no `onPressDone` |

Pinned foot (`ScreenShell`'s `footer`), gap 12:

| # | Element | Detail |
| --- | --- | --- |
| 1 | Free block | `FreeBlock`: `Copy.today.programScreen.freeBlock` |
| 2 | Start | `Button` filled primary, `Copy.today.programScreen.startCta`, `loading={starting}`, calls `onStart()` |
| 3 | See other programs | Only when `showOthers`. A centred text button in the quiet link style (`.r1links`: muted, 15/20 semibold, 40 pt tall): `Copy.today.programScreen.otherProgramsCta`, calls `onSeeOthers()`. Disabled while `starting` |

A locked row on this form keeps its title and intent at full strength and dims only its tiles (the
lab's `preview`). No price anywhere. The strained form is the same screen; only the `reason` the
host passes differs (the program's own `reasonInDifficulty`).

When `program.programId` changes while mounted (a pick from the sheet), the scroll returns to the
top without animation and the body fades in over `PROGRAM_SWAP.fadeMs` (§5.4). Reduce Motion: it is
simply there.

### 4.4 The other-programs sheet (`OtherProgramsSheet`)

`Sheet open onClose accessibilityLabel={title}`. Content, gap 16:

1. `SheetHeader title={title}`.
2. `rows`, in the order given, each a `ProgramRow`; then `locked`, each a `LockedRow`. Rows stack
   with 12 pt between them.

`ProgramRow` (`programRowR1` with `dim`): a `Ledge` with `family={program.primaryDimension}`,
`tone={rowTone(...)}` (§5.2: `solid` for all six today), radius `card`, depth `control`, face
`flex-row items-center gap-[14px] px-[16px] py-[12px] min-h-[64px]`. On the face: the dimension's
glyph (`Icon name={resolveDimension(id).glyph} size={26}`), then a column with the name (`label`,
16/22 bold) and the reason (`meta`), then `Icon name="chev" size={18}`. Text and both icons take the
family's `on` colour for `solid` (`Families[family][scheme].on`, through `FAMILY[family].onText`),
or its `ink` for `soft`. `accessibilityRole="button"`, label `name. reason`. Press calls
`onPick(program.programId)`; the sheet does not close itself (the host closes it and swaps the
program, as the lab's `obPick`).

`LockedRow` (`lockedRowR1`): a plain `View`, `min-h-[64px] rounded-[16px] border-2 border-dashed
border-border-strong dark:border-border-strong-dark px-[16px] py-[10px]`, `flex-row items-center
gap-[12px]`: `Icon name="lock" size={18}` muted, then name (`label`, muted) over `label` (`meta`).
`accessible`, label `name. label`, `accessibilityState={{ disabled: true }}`. Never presses.

With no rows and no locked rows the sheet shows the header only (hosts hide the link then).

Motion: the `Sheet`'s own. Rows do not stagger (A §8.4).

### 4.5 Parts this slice owns

| Part | File | Look (lab part) |
| --- | --- | --- |
| `ReasonCard({ dimensionId, reason })` | `reason-card.tsx` | `Card` (white, `bg-card dark:bg-card-dark`, flat), `flex-row items-center gap-[14px] px-[16px] py-[14px]`; token 40 hidden from the reader; the card is `accessible` with label `reason` (`reasonCardR1`) |
| `FreeBlock({ text })` | `free-block.tsx` | `rounded-[14px] px-[14px] py-[10px] bg-accent-soft dark:bg-accent-soft-dark`, text 14/20 semibold `text-accent dark:text-accent-dark`, centred (`freeBlockR1`). Uses the `label` control style with the size set by class, or the nearest F5 role if `label` is not 14/20 |
| `ProgramRow`, `LockedRow` | `program-row.tsx` | §4.4 |
| `StageList({ rows, form, ... })` | `stage-list.tsx` | The four `StageRow`s, 20 pt apart, a 2 pt `bg-border dark:bg-border-dark` rule between rows with 20 pt above and below (`.stagerow + .stagerow`) |
| `NoteBlock`, `NoteEditor` | `done-action-sheet.tsx` (local) | §4.6 |

### 4.6 The done-action sheet (`DoneActionSheet`)

Props (A §6.6): `target: { runId, slot } | null`, `onClose()`. Mounted once by F4 (§6). It keeps
the last non-null target in state so its content stays while the sheet animates out, and resets to
reading mode each time a new target arrives.

The view comes from `doneActionView` (§5.3) over `loop.run`, `loop.history`, `useActions().data`
and `usePrograms().data`. `null` (target unknown, or data not yet in the cache) keeps the `Sheet`
closed.

**Reading** (`sheetR1` with the `action` case):

| # | Element | Detail |
| --- | --- | --- |
| 1 | Header | `SheetHeader title={action.title} sub={fill(gap doneActionSub, { number: fill(Copy.today.position.actionNumber, { n: slot, total }), stage: stageTitle(copy, stage, theme) })}` |
| 2 | Meta row | `actionMeta(copy, action)` (`meta`) with the three intensity bars after it, as on the card front |
| 3 | Description | `body`: `action.description` |
| 4 | The Feedback | A flat card on `bg-canvas dark:bg-canvas-dark`, `rounded-[16px] p-[14px] gap-[4px]`: the action's question (`meta`) from `Copy.today.feedback.reactionQuestion` or `feelingQuestion` by `action.feedbackType`, then (`label`) the label of the option whose `value` equals `completion.feedback`, from `reactionOptions` or `feelingOptions`, or `Copy.today.feedback.noAnswer`. Read only |
| 5 | Your note | The same flat card: a row with `Copy.today.feedback.yourNote` (`meta`) on the left and a text `Button` on the right reading `editNote` when there is a note, else `addNote`; under it, when there is a note, the note (`body`) inside `PostHogMaskView`. The button switches to writing |
| 6 | Why this works | Row: `DimensionToken dimensionId={action.dimension} size={28}` (hidden from the reader), then `meta`: `fill(gap whyLine, { label: Copy.today.programScreen.whyLabel, dimension: name })`. Under it, 8 pt, `body`: `action.rationale` |

Gap 16 between blocks (the `Sheet` panel's own gap applies around them). No sources, no
dimension on the header, no "Kept" mark, no delete. The Feedback is not changed here.

`Sheet` props while reading: `accessibilityLabel={action.title}`, `field={false}`, `locked={false}`.

**Writing** (`sheetR1` with the `note` case), the same `Sheet`, content swapped:

| # | Element | Detail |
| --- | --- | --- |
| 1 | Header | `SheetHeader title={note ? yourNote : addNote}`, no sub |
| 2 | Field | `LinedField value onChange placeholder={notePromptReaction or notePromptFeeling by feedbackType} limit={Copy.today.feedback.noteLimit} accessibilityLabel={the header title}`, no counter, autofocused, inside `PostHogMaskView`. Opens with the saved note, or empty |
| 3 | Privacy | `meta`, muted: `Copy.today.feedback.notePrivacy`, 4 pt under the field |
| 4 | Error | `Notice text={gap noteSaveFailed}` only after a failed save; the text stays |
| 5 | Save | `Button` filled primary, `Copy.today.feedback.noteSave`, `loading` while saving |

`Sheet` props while writing: `field`, and `locked` while the save is in flight.

Save runs `noteChange(saved, typed, limit)` (§5.3). If it says nothing changed, it returns to
reading without a write. Otherwise it awaits `saveNote(completion.id, value)`; on success it returns
to reading (the query refresh shows the new note); on failure it stays writing with the notice. An
empty or blank save clears the note (`null`), and the card then offers Add a note again.

Closing while writing (the close icon, the scrim, a drag, Android back) closes the whole sheet and
drops the typed text, as the lab's `close`. Reopening starts in reading.

Accessibility: the header is the sheet's heading; the Edit button's label is its line; the note
card's text is read in order; focus moves to the field on entering writing and back to the header on
returning (`AccessibilityInfo.setAccessibilityFocus` on the header's node).

Reduce Motion: the `Sheet`'s fade form; the swap between reading and writing has no motion in
either mode.

### 4.7 What is never shown

- An action's title, description or anything else before it is done: later and current tiles
  carry only a number, and only done tiles open a sheet. There is no week sheet, no preview of a
  stage's actions, no diary list.
- On the live form: the reason, the meta line, the free block, the intensity word, any price.
- On the locked form: any price, any action, any completion state.
- Dimension colour outside the reason card's token, the sheet rows, and the done-action sheet's
  Why token.

### 4.8 Dark theme

Semantic tokens with `dark:` pairs throughout. The program rows use the family's face and `on`,
which are the same in both schemes (§5.2 holds them to 4.5:1 in both). `DimensionToken` draws its
rim in dark by itself. The flat cards inside the sheet use `bg-canvas dark:bg-canvas-dark` against
the panel's `bg-card dark:bg-card-dark`.

## 5. Rules and checks

Each module imports `@/...` as `import type` only and siblings by relative path with `.ts`
(A §3.3). Each has a `.check.mjs` beside it.

### 5.1 `components/program/program-rows.ts`

```ts
import type { Access, TileState, TodayView } from '@/utils/loop/types'
export type StageRowModel = { stage: 1 | 2 | 3 | 4; first: number
  tiles: { n: number; state: TileState }[]; locked: boolean }
/** The live form's four rows. done: the slots completed in this run. */
export function programRows(i: { done: number[]; view: TodayView; access: (slot: number) => Access }):
  { rows: StageRowModel[]; anyLocked: boolean }
/** The locked form's four rows: every tile later, stages 2 to 4 locked. */
export function previewRows(): StageRowModel[]
```

Rules: tile `n` is `done` when `n` is in `done`; else `current` when `view.kind === 'card'` and
`view.slot === n`; else `later`. A row is `locked` when its first slot is 6 or more,
`access(first) === 'locked'`, and at least one of its tiles is not done (a fully done stage is never
shown as locked). `anyLocked` is any row locked.

`program-rows.check.mjs` holds:

| Case | Expect |
| --- | --- |
| Free, done 1 and 2, card at 3 (`active`) | 1, 2 done; 3 current; 4 to 20 later; rows 2 to 4 locked; `anyLocked` |
| Free, done 1 to 5, view `locked` | 1 to 5 done; no current; rows 2 to 4 locked |
| Free, done 1 to 5, store pending (`access` returns `pending`) | No row locked; `anyLocked` false |
| Subscriber, done 1 to 12, card at 13 | 13 current; nothing locked |
| Subscriber, done 1 to 7, view `done` at 7 | No current tile |
| Card `closed` at 4 (and `carried`) | 4 stays current |
| Lapsed, done 1 to 12, access locked from 6 | Row 2 not locked (all done); rows 3 and 4 locked; 11, 12 done in row 3 |
| Completed run, done 1 to 20, view `complete` | All done; nothing locked |
| Stage 2's numbers | 6 to 10 (round 2 §1.2) |
| `previewRows()` | 20 later tiles numbered 1 to 20; row 1 open, rows 2 to 4 locked |

### 5.2 `components/program/row-tone.ts`

```ts
/** WCAG contrast ratio of two #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number
/** A program row's face: the set's face carrying its `on` ink where that reads at 4.5:1, else its tint with its ink (round 2 §4). */
export function rowTone(roles: { face: string; on: string }): 'solid' | 'soft'
```

`row-tone.check.mjs` holds: white on black is 21; equal colours are 1; a pair below 4.5 gives
`soft`; and, reading the six dimension families' light and dark roles as text from `theme/index.ts`
(as `tokens.check.mjs` reads it), every one gives `solid` today and every `soft` fallback pair
(`soft` with `ink`) reads at 4.5:1 or better. Today's ratios: presence 12.1, expression 4.6,
initiative 8.8, resilience 6.4, curiosity 12.8, reliability 5.2.

### 5.3 `components/program/done-action.ts`

```ts
import type { CompletionRow } from '@/utils/supabase/api/completions'
import type { Run } from '@/hooks/use-loop'
import type { Action, Program } from '@/utils/sanity/types'   // F3's paths
export type DoneActionView = { completion: CompletionRow; action: Action
  stage: 1 | 2 | 3 | 4; theme: string; total: number }
export function doneActionView(i: { target: { runId: string; slot: number } | null
  runs: Run[]; actions: Record<string, Action> | undefined; programs: Program[] | undefined }): DoneActionView | null
/** What Save does: trims, caps at `limit`, blank becomes null; `save` false when nothing changed. */
export function noteChange(saved: string | null, typed: string, limit: number): { save: boolean; value: string | null }
```

Rules: the run is found by id among the runs passed (the host passes `[run, ...history]`); the
completion by `slot`; the action by `completion.actionId` (the action actually done, which a swap
may have changed); the stage is `ceil(slot / 5)` and its theme is the run's program's stage
`theme`; `total` is the run's `sequence.length`. Any missing piece gives `null`.

`done-action.check.mjs` holds: a target in the run in hand; a target in an earlier run; a swapped
slot reads the completion's `actionId`, not the sequence's original; slot 5 is stage 1 and slot 6
stage 2; an unknown run, an undone slot, actions not loaded, or a program missing each give `null`;
`noteChange`: same text is no save, whitespace around a saved note is no save, blank over a note is
`null` and a save, blank over no note is no save, text over the limit is cut to the limit.

### 5.4 Motion numbers (`components/program/motion.ts`)

```ts
export const PROGRAM_SWAP = { fadeMs: 180 } as const   // the locked form's body when the program changes
```

No timeline here has more than two cues, so there is no cue table.

## 6. Contracts

**Provides** (A §6.6, unchanged): `ProgramRegion`, `ProgramScreen`, `ProgramScreenProps`,
`OtherProgramsSheet`, `DoneActionSheet`, in the four stub files F4 created.

Tightened here (meanings and one optional field, no change to required shapes):

- `ProgramScreenProps` locked: `reason` is shown verbatim in the reason card; `starting` puts the
  Start button in its loading state and disables "See other programs"; adds **optional
  `showOthers?: boolean`** (default `true`), so a host with nothing else to offer hides the link.
- `ProgramScreen` draws its own `ScreenShell` and pinned foot in both forms; the host does not wrap
  it in another scroll and publishes no footer of its own.
- `OtherProgramsSheet`: `rows` are drawn in the order given; `onPick` does not close the sheet;
  `locked[].label` is drawn as given.
- `DoneActionSheet`: works for a slot of any run in `useLoop()`'s `run` or `history`; `null` target
  or unknown data keeps it closed.

**Consumes:** `useLoop`, `useLoopActions().saveNote`, `useAppNav` (`closeProgram`,
`openDoneAction`, `openPaywall`, `region`, `full`) (A §6.6); `useCopy`, `useAppConfig`,
`useActions`, `usePrograms`, `stageTitle`, `actionMeta` (A §6.4); `StageRow`, `StageTiles`'s
`program` variant, `SheetHeader`, `LinedField`, `Notice`, `ThemedText` roles (A §6.5); `Access`,
`TileState`, `TodayView` (A §6.3).

Who calls this slice: S1 (`nav.openDoneAction` from Today's tiles, which F4 routes to this sheet),
S3a (`ProgramScreen` locked, `OtherProgramsSheet`), S7 (`OtherProgramsSheet` with `locked`).

## 7. Files

| File | Job |
| --- | --- |
| `components/program/program-region.tsx` | Rewrite stub: the live form on `board`, Android back |
| `components/program/program-screen.tsx` | Rewrite stub: both forms, their states and pinned feet |
| `components/program/other-programs-sheet.tsx` | Rewrite stub: the sheet |
| `components/program/done-action-sheet.tsx` | Rewrite stub: reading and writing a done action |
| `components/program/stage-list.tsx` | Four `StageRow`s with the rule between them |
| `components/program/reason-card.tsx` | The reason in its own card |
| `components/program/free-block.tsx` | The lavender free block |
| `components/program/program-row.tsx` | `ProgramRow`, `LockedRow` |
| `components/program/program-rows.ts`, `.check.mjs` | §5.1 |
| `components/program/row-tone.ts`, `.check.mjs` | §5.2 |
| `components/program/done-action.ts`, `.check.mjs` | §5.3 |
| `components/program/motion.ts` | §5.4 |
| `constants/copy-gaps/program.ts` | The lines the CMS lacks (below), in the shape F3's empty file sets; if it sets none, `export const programGaps = { ... } as const` with a comment per line naming its proposed CMS path |
| `components/dev/scenarios/program.tsx` | §8 |

Copy gaps (proposed path under `todayPage.programScreen` unless said):

| Key | Line | Used for |
| --- | --- | --- |
| `backA11y` | Back to Today | The live form's back icon |
| `tileDone` | Action {n} of {total}, done | A done tile, spoken |
| `tileCurrent` | Action {n} of {total}, today's | The current tile, spoken |
| `tileLater` | Action {n} of {total} | A later tile, spoken |
| `stageLocked` | Locked | `StageRow`'s `lockLabel` |
| `doneActionSub` | {number} · {stage} | The done-action sheet's sub line |
| `whyLine` | {label} · {dimension} | The sheet's Why this works label |
| `noteSaveFailed` (`todayPage.feedback`) | Couldn't save your note. Try again. | The editor's notice |

The three tile lines are the same ones S1 needs for Today's tiles: wave 4 should land one set.

Foreign edits: none planned. If F4 has not mounted `DoneActionSheet` (amendment 1), the minimal fix
in F4's home scene is listed in the hand-back.

## 8. Gallery scenarios

In `components/dev/scenarios/program.tsx`, in the shape F4's empty list sets, rendered in the
sandboxed query client. Locked-form scenarios are props-driven: they read programs through
`usePrograms()` in the sandbox and build the reason with F2's `programReason` (the lab's name) over
the fixed scores below, as the lab's `derive(o)` does.

Fixed scores for the locked form: thriving `{ presence 61, expression 57, initiative 54, resilience
63, curiosity 38, reliability 58 }` (curiosity lowest, so program 5 is recommended); strained the
same with `state: 'strained'` (programs 2 and 7 only).

| Id | Group | Source | Renders |
| --- | --- | --- | --- |
| `program · locked form` | locked | thriving scores, the recommended program | `ProgramScreen` locked |
| `program · strained` | locked | strained, program 2, its own reason | `ProgramScreen` locked |
| `sheet.other-programs` | locked | thriving, rows = the ranking minus the one on screen | `ProgramScreen` locked with `OtherProgramsSheet` open |
| `program · another one picked` | locked | thriving, program 4 with its `otherReason` | `ProgramScreen` locked |
| `program.live` | live | fixture `subscriberMid` | `ProgramRegion` |
| `program.live · stages locked` | live | fixture `stageOneDoneFree` | `ProgramRegion` |
| `sheet.done-action` | live | `subscriberMid`, target slot 5, the completion's note set to the lab's ("He noticed the tea before I said anything.") through the fixture's override | `ProgramRegion` with `DoneActionSheet` open |
| `program.live · mid stage 1` (A §5) | live | fixture `active` (free, action 2 or 3 open) | `ProgramRegion` |
| `sheet.done-action · no note` (A §5) | live | `subscriberMid`, target slot 5, no note | `DoneActionSheet` |
| `sheet.done-action · writing` | live | as `sheet.done-action`, opened in writing | `DoneActionSheet` |
| `sheet.other-programs · locked rows` | locked | thriving after program 1: the ranked rows (3, 4, 5, 6) and program 8's locked row with `lockedLabelOne` (one more program to go) | `OtherProgramsSheet` |

The lab's `sheet.other-programs · next` still is S7's (the next-program screen); the last row above
proves the locked rows from this slice's side without taking its id. If F4's fixture API takes no
override, `sheet.done-action` renders without the note, and the hand-back says so.

## 9. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` from `good-partner/` at zero,
and a commit (`feat(program): ...`).

1. **Read what landed.** In the slice's worktree, read F4's four stubs, `components/shell/nav.tsx`,
   `hooks/use-loop.ts`, `components/dev/fixtures.ts` and `scenarios/program.tsx`, F5's `StageRow`,
   `StageTiles`, `SheetHeader`, `LinedField`, `Notice`, F3's `Copy` type and `copy-gaps/program.ts`.
   Confirm: who mounts `DoneActionSheet` (amendment 1); whether `StageRow` separates the two locked
   looks (amendment 2); whether the HUD draws a back icon on `board` (amendment 3); the `Copy`
   paths named here. Write each answer into "As built" before coding. No commit unless a note.
2. **Rules.** `program-rows.ts`, `row-tone.ts`, `done-action.ts`, `motion.ts` with their checks.
   Proof: `npm run check` lists the three new files passing.
3. **Copy gaps.** `constants/copy-gaps/program.ts`. Proof: `constants/copy.check.mjs` passes (no em
   dash, no retired word).
4. **The done-action sheet, reading then writing.** `done-action-sheet.tsx`. The riskiest UI: a
   field inside a `Sheet` with the keyboard, the save lock, and the content held through the
   dismissal. Proof: the three `sheet.done-action` scenarios compile; typecheck.
5. **The live form.** `stage-list.tsx`, `program-screen.tsx` (live branch and its states),
   `program-region.tsx`. Proof: `program.live`, `program.live · stages locked`,
   `program.live · mid stage 1` compile.
6. **The locked form.** `reason-card.tsx`, `free-block.tsx`, the locked branch of
   `program-screen.tsx`, the program-change fade. Proof: the three locked scenarios compile.
7. **The other-programs sheet.** `program-row.tsx`, `other-programs-sheet.tsx`. Proof: both sheet
   scenarios compile.
8. **Scenarios and the hand-back.** Fill the remaining scenarios; fill "As built" (amendment
   answers, copy gaps, any foreign edit, what the device pass must look at).

## 10. Acceptance

- Constraint 2: `npm run typecheck`, `npm run lint`, `npm run check` at zero errors and warnings.
- `git diff --name-only feat/v1-app...` lists only §7's files (plus listed foreign edits).
- `node --test src/components/program/*.check.mjs` passes every case in §5.
- `rtk proxy grep -rn "from '@/" src/components/program/*.ts` shows `import type` only.
- `rtk proxy grep -rnE "\"[A-Z][a-z]+ [a-z]" src/components/program/*.tsx` finds no user-facing
  literal (every line is `useCopy()` or the gap file).
- Every scenario in §8 is in `scenarios/program.tsx` with its id, and the gallery compiles.
- Observable on the device pass (wave 4): Today's pill shows the live form; a done tile opens its
  sheet; a free user sees the lock on 2 to 4 and "Continue my program" opens the gate paywall; a
  note is added, edited and cleared; the locked form shows round 4's line; the sheet's rows are in
  their dimension colours with the right ink, locked rows grey and flat.

## 11. Left for the device pass

How the pan to `board` and the back icon feel together; the sheet with the keyboard up while
writing a note on a small phone (the field and Save above the keyboard); the program change fade on
the locked form; the row colours in sunlight and dark (contrast is checked, feel is not); the
spoken tile labels with VoiceOver and TalkBack.

## 12. Risks and defaults

| # | Open point | Default built |
| --- | --- | --- |
| 1 | `programScreen.feedbackLabel` ("The Feedback", DRAFT) says it labels the answer on this sheet; the lab labels it with the action's own question | The lab: the question. The field has no reader; reported so wave 4 can retire it or the owner can choose |
| 2 | The lab draws a lapsed subscriber's fully done stage 2 with a lock | A fully done stage is never locked (§5.1); the lab never draws this case |
| 3 | The lab's sheet shows no sources; the old sheet did | No sources, as the lab and D §9 |
| 4 | Closing the sheet while writing loses the typed text | As the lab. One local flag would keep a draft if the device pass asks |
| 5 | The Feedback cannot be changed after the fact | As the lab: read only here |
| 6 | Where the live form's back icon lives | In the content's first row (the lab's `programBody`), so it scrolls away; F4's HUD draws none on `board` (amendment 3) |
| 7 | Spoken labels for tiles and the lock have no CMS line | Copy gaps (§7), shared with S1's need |
| 8 | "Continue my program" shows from action 1 for a free user | As the lab (`anyLocked`), and D §9 |
| 9 | `FreeBlock`'s 14/20 semibold is not one of the six content roles | It is a control-style label inside a part, as the lab draws it |
| 10 | Locked-form scenarios need programs in the sandbox | They read `usePrograms()` there; if F4's sandbox has no content, they are listed as blocked in the hand-back |

## Contract amendments requested

1. **Who mounts `DoneActionSheet`** (A §6.6 is silent). Requested: F4's home scene mounts
   `<DoneActionSheet target={...} onClose={...} />` once, outside the regions so Today and the
   program screen share it, with the target set by `nav.openDoneAction` and cleared by `onClose`.
   If F4 prefers it public, add to `AppNav`: `doneAction: { runId: string; slot: number } | null;
   closeDoneAction(): void`. This spec is built on the first form (S2 never mounts it).
2. **`StageRowProps` (A §6.5): the two locked looks.** The lab dims a locked row's intent and tiles
   on the live form but only its tiles on the locked form (`.stagerow.preview`). Requested meaning:
   a `locked` row **with `intensityWord`** keeps its title and intent at full strength and dims only
   its tiles; **without** it, intent and tiles dim to 55%. No new prop. §4.2 and §4.3 rely on it.
3. **The back icon on `board`.** Requested: F4's HUD draws no back icon on `board`; `ProgramScreen`'s
   live form draws its own (§4.2). If F4 already draws one, S2 drops row 1 of §4.2 and keeps the
   label line for F4.

## As built


5 December 2026, on `feat/v1-program`.

### Task 1: what landed, read before coding

| Question | Answer in the code |
| --- | --- |
| Who mounts `DoneActionSheet` (amendment 1) | F4: `components/scenes/home-scene.tsx` `ShellSheets` mounts it once in the overlay, `target={internal.doneAction}`, `onClose={internal.closeDoneAction}`; the target is private to the nav (`NavInternal`). S2 mounts it only in scenarios |
| The two locked looks (amendment 2) | F5's `StageRow` has `preview` (Rulings §6): the locked form passes `preview` and `intensityWord`, the live form neither |
| A HUD back icon on `board` (amendment 3) | None: the home scene's HUD is the tab bar and the overlay. Android back on `board` is the home scene's one `HomeBack` (`planBack` gives `closeProgram`), so `ProgramRegion` registers no `BackHandler` (Rulings §0.2) |
| Copy paths | All present in `constants/copy/generated.ts`: `today.programScreen.{eyebrow, meta, freeBlock, startCta, otherProgramsCta, whyLabel, ...}`, `today.locked.cta`, `today.position.actionNumber`, `today.feedback.*`, `chrome.effortLabels`, `chrome.genericErrorState`, `chrome.retryCta`, `chrome.loadingLabel`. `copy-gaps/program.ts` exports an empty `gaps` |

### What was built

Every file of §7, with the exports of §6. Tasks 1 to 8 in order, each green.

- **Rules** (`program-rows.ts`, `row-tone.ts`, `done-action.ts`, `motion.ts`): every case of §5, plus three
  from the code review that kill its surviving mutations (the slot-6 guard, `access(first)`, `total`): 28 in
  all. `npm run check`: 499 pass (471 before).
- **The live form** on `board`: back icon in its own first row, eyebrow, the name as the region's heading,
  `StageList` from `programRows`, a done tile calling `nav.openDoneAction`, Continue my program pinned when
  `anyLocked`. The loading skeleton, the error view with retry (`refetchQueries({ type: 'active' })`), no run,
  no program, the completed run, and the store not answered each take §4.2's form.
- **The locked form**: §4.3 top to bottom, `preview` and `intensityWord` on every row, the pinned free block,
  Start and the quiet link, `showOthers`.
- **The other-programs sheet**: `ProgramRow` (a `Ledge` in the primary dimension's family, tone by
  `rowTone`), `LockedRow` (flat, dashed, never presses), rows in the order given, `onPick` leaves it open.
- **The done-action sheet**: reading and writing in one `Sheet`, the content held through the dismissal, a
  new target resets to reading, Save through `noteChange` and `saveNote`, locked in flight, the notice and
  the text kept on failure, focus back to the header on return.
- **Scenarios**: all eleven ids of §8 in `components/dev/scenarios/program.tsx` (the shell's `program.stub`
  replaced). The locked ones read programs and config from the sandbox and build reasons with F2's
  `rankPrograms`/`programReason` over §8's scores; a pick in their sheet swaps the program, so the fade can
  be seen. The done-action ones set slot 5's note through `Scenario.edit`.

### Where it differs from the spec, and why

| Point | As built | Why |
| --- | --- | --- |
| `ProgramRegion` and Android back | Renders `ProgramScreen form="live"` and nothing else; no `BackHandler` | Rulings §0.2: the home scene's `HomeBack` owns back on `board` (§4.2's first paragraph is superseded) |
| `StageList` | Passes `divider` on rows two to four and draws no rule itself; takes `stages`, `form`, `total`, `onPressDone` | Rulings §6. `total` feeds the spoken tile lines |
| Live rows' spoken intensity | `intensityLabel` = the effort word (no `intensityWord`, no `preview`) | Rulings §6 forbids the word and `preview` on the live form, not the spoken label; without it the bars are silent |
| The Edit / Add a note control | `TextAction` (`components/program/text-action.tsx`): `Link`'s accent look, announced as a button, on the right of the note card's row, not a full-width text `Button` | `Button` is full width at 19/24 bold; the lab's `.link` is accent 14/20. It acts in place, so it is a button, not a link (review 4) |
| See other programs while starting | `TextAction tone="quiet"` in a `LinkRow`: the `.r1links` look, role button, `disabled` with `accessibilityState` and 0.5 opacity while starting | `Link` has no `disabled`; a local part keeps F5's file untouched (review 3) |
| A done tile whose sheet cannot be drawn | Once the loop is ready and actions and programs are loaded, a non-null target with no view (an action retired after it was done) calls `onClose()`; the sheet stays closed, as §4.6's `null` row says | Otherwise the nav kept `doneAction` set and the soft offer read a sheet as up (review 2). The tile still presses; it now does nothing visible |
| The locked form's scroll to top on a new program | `ScreenShell` is keyed on `programId`, so a new program is a new scroll view at its top | `ScreenShell` (S3a, frozen props) exposes no scroll ref. The footer remounts with it, which shows nothing |
| The fade on a new program | Reanimated `FadeIn.duration(PROGRAM_SWAP.fadeMs)` as `entering` of the body, only after the program has changed since mount; none under Reduce Motion | §4.3 |
| Text sizes off the six roles | `ProgramRow`'s name is `button` with `text-[16px] leading-[22px]` (16/22 bold); `FreeBlock` is `objectType.link` with `text-[14px]` (14/20 semibold) | Neither names a Gabarito family outside `ThemedText` |
| Opening the done-action sheet writing (gallery) | `done-action-sheet.tsx` also exports `DoneActionPanel` (`startWriting`), which `DoneActionSheet` wraps with `false` | The contract's props are fixed; `sheet.done-action · writing` needs the second mode |
| The header for focus | The reading header is `SheetHeader` inside an `accessible` header view (title and sub read as one) with right padding clear of the pinned close | `SheetHeader` takes no ref |
| `sheet.other-programs · locked rows` | Rows are the whole of `nextPrograms(...).ranked` after program 1 (the spec's "3, 4, 5, 6"), locked rows its `locked` with `lockedLabelOne`/`lockedLabelOther` | Computed from the content, not hard-coded ids |
| Locked-form scenarios' region | The default (`today`): the stage only places the region | No onboarding scene in the sandbox |

### Foreign edits

| File (owner) | Edit |
| --- | --- |
| `components/ui/stage-row.tsx` (F5) | `onPressDone` passed to `StageTiles` in a locked row too (was `locked ? undefined : onPressDone`). §4.2 and the lab (`stageTilesR1` keeps every done tile's act) both let a done tile in a locked row open its sheet: a lapsed subscriber's stage 3 with 11 and 12 done. Signature unchanged; no check covers it. The locked form passes no `onPressDone`, so nothing else changes |
| `components/ui/lined-field.tsx` (F5) | Optional `autoFocus?: boolean` (default false) passed to the `TextInput`, so the note field takes focus and the keyboard on entering writing (§4.6). Every existing call is unchanged; no check covers it |

### Copy gaps (`constants/copy-gaps/program.ts`, export `gaps`)

`backA11y` "Back to Today", `tileDone` "Action {n} of {total}, done", `tileCurrent` "Action {n} of {total},
today's", `tileLater` "Action {n} of {total}" (the three tile keys are S1's too, Rulings §0.1, proposed at
`todayPage.position.*`), `stageLocked` "Locked", `doneActionSub` "{number} · {stage}", `whyLine`
"{label} · {dimension}", `noteSaveFailed` "Couldn't save your note. Try again." (proposed at
`todayPage.feedback`). `programScreen.feedbackLabel` still has no reader (risk 1).

### For the database

Nothing: no column, no migration, no pending SQL.

### Left for the device pass

§11, plus: the note field's `autoFocus` raising the keyboard inside the rising sheet (and the panel riding
it on a small phone); VoiceOver and TalkBack focus returning to the header after Save; the See other
programs control while Start is in flight; the other-programs sheet with seven or
more rows on a small phone (the `Sheet` does not scroll); the locked form's remount on a new program (no
flash of the footer); a lapsed subscriber's done tiles in a locked row opening their sheet; review note 2
(a free user's lock appears only once the store answers).

### Screen review fixes (`2026-12-05-v1-app-build-screens-program-onboarding.md`)

- **M2: the current tile, as the lab builds it.** On the program screen the current tile is a flat lavender face with
  a 2 pt `action-soft-ledge` outline, no ring and no lift: it stands on the row's baseline, 4 pt under its neighbours'
  faces. That is the lab as built, not spec 05's ring wrapper: the v2 `.solid > .face` shadow overrides
  `.tile-piece.today`'s ring, and `.ledge.static` has neither slab nor margin (sampled from lab-31, light and dark).
  `tileLook("program", "current")` now gives `ring: false`, `lift: 0` and a new `softEdge: true`, which `StageTiles`
  draws through the face's border class (`stage-tile-look.check.mjs` changed first, seen failing). Today's tiles are
  unchanged. Spec 05's "every face on one floor" rule now excludes this tile.
- **M1, the foot's gaps (the rule above the foot is another builder's).** The locked form's pinned foot is 4 apart,
  the lab's `.r1phone .foot { gap: 4px }`, where §4.3 said 12; it is wrapped in its own View so `ScreenShell`'s
  footer is untouched. The same rule is applied to Today's card footer (with the lab's 6 under a notice), the HUD
  footer, the account form's and the code screen's foot.

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **`TextAction` moved to `components/ui/text-action.tsx`** in wave 4's tidy pass; the table above
  names its first home, `components/program/`. It is used here, in the done sheet and on the
  next-program screen.
- **Copy:** `constants/copy-gaps/program.ts` is empty since wave 4's content pass; its lines are CMS fields
  (spec 04).
