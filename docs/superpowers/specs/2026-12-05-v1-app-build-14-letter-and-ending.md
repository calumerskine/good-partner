---
name: v1-app-build-14-letter-and-ending
description: Build spec for slice S7 (wave 3) of the v1 revision app build. The sealed letter written after a purchase, the program moment at action 20, the letter given back and opened, and the next-program screen that starts a second run. Cue tables for the moment, the seal and the opening, with their checks, haptics, skip rules and Reduce Motion forms.
---

# v1 app build 14: the letter and the ending (S7)

5 December 2026. Wave 3, cut from `feat/v1-app` after F4 merges. Worktree `.claude/worktrees/v1-ending`,
branch `feat/v1-ending`, commit scope `ending`. Paths are relative to `good-partner/src/` unless they
start with `good-partner/`, `docs/` or `studio-gp/`. "Arch" is
`docs/superpowers/specs/2026-12-05-v1-app-build-00-architecture.md`.

---

## 1. Goal and scope

When this slice is done:

- Right after the first purchase a user ever makes, a paper screen asks for the letter. They write up to
  160 characters on the note card and press Seal it, or Skip. Sealing plays a short scene: the note goes
  into the envelope, the envelope lands, the seal is pressed in, "Opens at action 20" rises, and the app
  goes on to Today by itself (or at once on a tap). Either way the letter is never asked again.
- When the Feedback closes on action 20, the program moment plays on the night ground: the four stage
  names tick in, the graph arrives with the dashed outline of where the program started, the completion
  bonus lands mint on the program's dimension with its step written under the graph, confetti falls
  once, the title and the days rise. One button, Continue, and no close. Continue acknowledges the
  `program_complete` event.
- If a letter was sealed and not opened, it comes back next, sealed, on the night ground. The user opens
  it (the button or a press on the envelope); the note comes out under "You wrote this on {date}" and
  the question it answered. It is stamped opened, never shown here again, and is from then on the Me
  tab's to show (S4).
- A subscriber then reaches the next-program screen on the `next` region: the state asked again, one
  recommended program as the screen's one navy card, "Start this program", the others behind "See other
  programs" (S2's sheet, locked rows last). Starting saves the state answered and enrols a second run
  through `useEnrol`; Today then deals its first action.

**Out of scope, and whose it is.** Routing between these screens: the shell (F4) through
`nav.openEnding()`, `nav.purchased()`, `nav.closeLetter()` and `programEndStep`. Today's rest state on a
finished program and its "Choose your next program" button: S1. The upgrade paywall: S6's `upgrade`
variant. The other-programs sheet and its rows: S2. The Me tab's "Your letter" row and sheet: S4. The
hooks `useLetter`, `useMilestones`, `useNextOffer`, `useEnrol`, `useLoop`: F4. Ranking, `canStart`,
`programEndStep`, `letterOk`, `scores`, `daysTaken`: F2. Every line of copy: F3 and the CMS.

## 2. Sources

Precedence (arch §2): the owner's notes and rounds 1 to 4, then the lab as built, then D and M, then arch.

| Source | What it gives this slice |
| --- | --- |
| D §11.5, §12; calls 19 to 23, 38, 45 | The rules: letter once after any purchase; the moment as a night screen; the letter returned sealed and opened by the user; the next program by entitlement; a second run from the first's scores |
| M §3.1 (`sealed_letter*`), §3.6, §4.4, §4.6, §4.7 | The letter's columns and 160 cap; the event queue; scores with the bonus; ranking after a program; `canStart` |
| Handover "Slice 3 as built" (the seal, 2.6 s), "Slice 4 as built", "Design calls made so far" | The as-built behaviour; paper on the night ground keeps its light values in both themes |
| `docs/design/ledge/v1-revision-offer.js`: `letter(s)` | LetterWrite: writing and sealed states |
| `docs/design/ledge/v1-revision-ending.js`: `moment`, `letterBack`, `letterOpen`, `next`, `othersSheet`, `offer`, `statsOf` | The three night and paper screens and the sheet's contents |
| `docs/design/ledge/v1-revision-lab.js`: `toEnd`, `startNext`, `HANDS` (`seal`, `skipLetter`, `letterDone`, `openLetter`, `nextRel`, `nextPick`, `startNext`, `closeNext`), `withLetter`, `finished`, `second`, the gallery groups `letter`, `ending`, `endings`, and the moment's beat table in section `end` | Behaviour, stills, the cue table's numbers |
| `docs/design/ledge/v1-revision-loop.js`: `programEndStep`, `canStart`, `nextPrograms`, `programReason`, `repeats`, `letterOk`, `afterPurchase`, `daysTaken` | The rules S7 calls (F2's modules) |
| `docs/design/ledge/parts.js`: `noteCardR1`, `letterMetaR1`, `envelopeR1`, `confettiR1`, `stageSealsR1`, `bonusR1`, `programMomentR1`, `letterBackR1`, `letterOpenR1`, `nextPickR1`, `lockedRowR1`, `segR1`, `closeTopR1`, `stepHeadR1` | Layout of every piece |
| `docs/design/ledge/ledge.css`: `.notecard`, `.envelope`, `.sealscene`, `.fx-seal`, `.endscene`, `.stageseals`, `.sseal`, `.momentgraph`, `.bonusline`, `.fx-moment`, `.letterscene`, `.letterback`, `.openscene`, `.fx-open`, `.nextpick`, `.picklist`, `.lockedrow`, and the Reduce Motion blocks at lines 858 and 935 | Sizes, colours, keyframes and delays |
| `docs/design/ledge/feel/feel-profile.md` (T4, haptics), `effects-catalog.md` (`celebrate-program`, `confetti-fall`, `night-enter`, rule 15) | Tier, budgets, arrival guard |

`repeats` drives only the lab's panel table; no screen uses it and S7 does not port it.

## 3. What exists

Read each old file with `git show master:good-partner/src/<path>` if D0 deleted it. Whatever of these is
in the tree at the cut, S7 owns it (arch §4.1) and leaves it in the shape below.

| Old file | Kept | Cut |
| --- | --- | --- |
| `components/table/note-pose.ts` | `EnvelopePose` **unchanged** (F5's `ui/envelope.tsx` imports it), `seg`, `lerp`, `Ease`, `openPose`, `arrivePose`, the worklet and `+ 0` conventions | `exchangePose`, `parkedPose`, `ExchangeShape` (the corner deck is gone); `sealPose` and `SealShape` are rewritten to the lab's seal (§5.2) |
| `components/table/seal-view.ts` | All of it: `sealView(mix, pose, lean, tilt)` is the cross-fade for Reduce Motion and for a failed write | Nothing |
| `components/table/program-pose.ts` | `confettiAt`, `textAt`, `CONFETTI_LAYOUT`, `q01`, `spx`, `lerp`, `clamp01` | The book, leaves, caption, gather, emblem, faces, CTA and `programCues`; the import of `constants/motion-rounds.ts`. Rewritten to the moment (§5.1) |
| `components/table/confetti.tsx` | The one Skia canvas, `Piece`, decoration rules | `Motion.program`: shape and count come in as props; colours are the light faces always (the night ground is the same in both themes) |
| `components/table/question-card.tsx` | `NOTE_PAPER` (moves to `components/ending/note-paper.tsx`) | The rest. The file is deleted (no slice may import it; the quiz card is S3a's own) |
| `components/onboarding/note-card.tsx` | `useNoteLean`, the `TextInput` setup (no autofocus, no inner scroll, style not classes on Android, never logged) | The onboarding props. Ported into `components/ending/letter-field.tsx`; the original is S3a's to delete |
| `components/celebrations/program-end.tsx` | The clip wiring (`useClip`, cues to haptics, `triumph`'s cancel on unmount), the 400 ms guard, the night status bar, `AccessibilityInfo` announce | The book, the board, the emblem, "See how you've changed" |
| `components/scenes/home/next-program-region.tsx` | The entry latch on `stage.region === "next"` (each entry starts from the profile's state), hardware back, the start mutation's pending rules (button loading, control and close disabled), the failed-start notice and announce, `RiseHold`/`Rise` on landing | The old api, ranking, prefetches and `ProgramHero`/`AlternativeRow` |

**Kit used as is:** `components/stage/{use-clip,clip,stage,region}`, `components/animation` (`Rise`,
`RiseHold`), `components/sheet`, `components/state-view`, `components/table/deal-pose.ts` (`bezierAt`,
`springAt`), `utils/haptics.ts`, `utils/fill.ts`, `hooks/use-reduce-motion`, `hooks/use-screen-reader`,
`constants/motion.ts` (only `Motion.spring`, `Motion.easing`, `Motion.duration`, `Motion.reduce`,
`Motion.camera.hitStop`, `Motion.delay.triumph`; never `Motion.note` or `Motion.program`, which D0 may
have trimmed). F5 parts: `Button`, `Link`, `IconButton`, `Icon`, `NavyCard`, `EffortBars`, `Envelope`,
`Spider`, `ScoreDelta`, `Segmented`, `Notice`, `ThemedText`. Contract components: S2's
`OtherProgramsSheet`; for scenarios only, S1's `TodayRegion` and S6's `PaywallScreen`.

## 4. What is built

Each of the four contract files exports its contract component and a `*Content` component holding the
hooks and the screen, with optional `initial*` props the gallery uses to open a state. The contract
component renders its `*Content` with no `initial*` props.

### 4.1 `LetterWrite({ onDone })`

Drawn in F4's `FullScreenFrame` with no `onClose` (no way back), on paper. Hardware back does nothing.

**Data.** `useLetter()`: `asked`, `seal(text)`, `skip()`. `Copy.paywall.sealedLetter`: `title`, `body`,
`privacy`, `cta`, `skip`, `envelope`, `limit`. `limit = letterLimit(sealedLetter.limit)` (§5.4).
If `asked` is already true at mount, it calls `onDone()` once and renders nothing.

**Writing state, top to bottom** (lab `letter(s)`, `stepHeadR1`, `noteCardR1`, `letterMetaR1`):

1. `sealedLetter.title` as `display`, `accessibilityRole="header"`; under it `sealedLetter.body` as `body`,
   muted.
2. The note card: `NotePaper` (lined card stock, one squared top-left corner, leaning `LEAN` degrees,
   straightening on focus through `useNoteLean`) holding `LetterField`: multiline, `maxLength={limit}`,
   no placeholder, no autofocus, `accessibilityLabel={sealedLetter.title}`.
3. The meta row, between: lock icon and `sealedLetter.privacy` (`meta`), and the count
   (`gaps.letterCount` filled with `{count}` and `{limit}`, `meta`, `accessibilityLiveRegion="polite"`).
4. Foot (`FullScreenFrame` `footer`): `Button` `sealedLetter.cta`, `haptic="press"`, disabled unless
   `letterOk(text, limit)`; under it `Link` `sealedLetter.skip`.

**Seal it.** Trim the text; `Keyboard.dismiss()`; start `seal(text)` and the seal clip (§5.2) together.
The chrome (title, body, meta, foot) fades out over the clip's `chrome` leg. The clip's `go` cue (2600)
and any tap on the sealed scene after the 400 ms guard both call `finish()`: it awaits the write, then
`onDone()`. If the write rejects at any point: `clip.halt()`, the scene cross-fades back to the writing
state over `SEAL.back` ms through `sealView` (text intact), `haptics.warn()`, and `Notice` with
`gaps.sealError` rises under the meta row; Seal it is live again.

**Sealed state** (lab `envelopeR1` in `.sealscene`, "full bare", centred): the `Envelope` (F5) with label
`sealedLetter.envelope`, at rest rotated `SEAL.envelope.restRz` (-6). The whole scene is one `Pressable`,
`accessibilityRole="button"`, `accessibilityLabel={sealedLetter.envelope}`,
`accessibilityHint={Copy.chrome.continue}`; on reaching the sealed state the label is announced.

**Skip.** `await skip()`, then `onDone()`. On a rejection: `haptics.warn()`, `Notice` with
`gaps.saveError`, stays.

**Reduce Motion.** Seal it cross-fades to the sealed rest over `Motion.reduce.fade` (useClip's reduced
form; `sealView` with `mix` from 0 to 1), the `seal` peak's `thud` fires, the sealed state holds
`SEAL.reducedHold` (1600 ms) then `finish()`; a tap goes on at once.

**Dark.** Day paper with dark variants throughout (`bg-card dark:bg-card-dark` and the lines). The
envelope follows the theme here.

### 4.2 `ProgramMoment({ runId, onContinue })`

`FullScreenFrame night` with no `onClose`; the frame raises the night ground (the second and last use of
it, with Welcome). Status bar light while it is up (the frame's job; if it does not, S7 renders
`<StatusBar style="light" />`). Hardware back does nothing.

**Data.** `useLoop()`: the run is `loop.run` when `loop.run?.id === runId`, else the matching entry of
`loop.history`. `program` is that run's program from `usePrograms()`; `dimensions` from `useAppConfig()`;
`scores = loop.scores`; `ghost = loop.startScores` when the run is `loop.run`, else null. `step =
bonusStep(...)` (§5.4) gives `{ dimension, from, to }`. `days = daysTaken(run)` (F2). `useMilestones()`
gives the event to acknowledge: `programCompleteEvent(pending, runId)` (§5.4).

**Layout, top to bottom** (lab `moment`, `programMomentR1`; text in stage ink, muted in stage muted):

1. The program's name as `overline`, muted.
2. `StageSeals` (S7's part): the four stage themes in a two-column grid, each a mint tick dot and the
   theme (`label` style, stage ink). One element to a screen reader: `role="image"`, label
   `gaps.stagesDoneA11y` filled with `{count}` 4 and `{names}` (the themes joined by ", ").
3. The graph, centred, taking the free height: `Spider` with `dimensions`, `scores`, `size={330}`,
   `labels`, `printed`, `ghost`, `step`, `active` (false until the `bonus` cue),
   `accessibilityLabel` = `gaps.momentGraphA11y` filled with `{dimension}`, `{from}`, `{to}`.
4. Under it the bonus: `ScoreDelta` with `name` (the dimension's name), `from`, `to`, `tone="mint"`.
5. The title: the slot-20 completion's stored `celebrationLine`, else
   `Copy.today.celebrationLines.programEnd[0]`, as `display`, centred; under it
   `celebrationLines.programEndStats` filled `{n}` 20, `{days}`, `meta`, muted.
6. Confetti over everything, behind the text (`zIndex` 0, `pointerEvents="none"`).
7. Foot: `Button` `Copy.today.programEnd.continueCta`.

**Behaviour.** The moment clip (§5.1) plays on mount. A tap anywhere but the button, after the guard,
skips to rest (`clip.skip()`: the confetti is gone, an unfired `bonus` peak fires once). Continue is live
from the first frame, inside the 400 ms guard a press is ignored. Continue: `clip.halt()`, then
`await acknowledge([eventId])` when an event was found, then `onContinue()`. If acknowledging rejects:
`haptics.warn()`, `Notice` with `gaps.continueError` above the button, the button stays (a second press
retries). Focus: the title takes accessibility focus at mount; `AccessibilityInfo.announceForAccessibility`
reads the title, the stats and the graph's label once.

**Not ready.** While `loop.status !== "ready"` or the program or config has not loaded: the night ground,
a centred `Spinner`, and Continue live (it acknowledges and goes on). On `error` the same.

**Reduce Motion.** The scene is at rest behind `Motion.reduce.fade`, no confetti, `Spider` `active` true at
once, `triumph` fires once. **Dark.** Identical in both themes.

### 4.3 `LetterReturn({ onContinue })`

`FullScreenFrame night`, no `onClose`, hardware back does nothing. The paper on it (envelope and note
card) keeps its light values in both themes (§9, amendment A3).

**Data.** `useLetter()`: `text`, `sealedAt`, `openedAt`, `markOpened()`. With `text` null at mount it calls
`onContinue()` once and renders nothing. With `openedAt` already set it opens in the opened state at rest.
Reading needs no store: nothing here touches entitlements.

**Back state** (lab `letterBack`, `letterBackR1`, `.letterback`): the envelope, scaled `BACK.scale` (1.3),
centred vertically, landing by `arrivePose` (§5.2) on mount. The envelope is a `Pressable`,
`accessibilityRole="button"`, label `Copy.today.programEnd.openLetterCta`, `haptics.tap()` on press. Foot:
`Button` `programEnd.openLetterCta`. Both open it.

**Open.** On the press: `markOpened()` starts (its promise is kept), the open clip (§5.2) plays: the seal
breaks, the flap opens, the envelope drops away, the note comes out. A tap during the clip skips to rest.

**Opened state** (lab `letterOpen`, `letterOpenR1`): `Copy.today.programEnd.letterDate` with `{date}` =
`longDate(sealedAt)` as `overline`, muted; `Copy.paywall.sealedLetter.title` as `display` (stage ink); the
note card read only (`NotePaper` with the text as `body` at the paper's 19/34, no field); the lock icon and
`sealedLetter.privacy`, `meta`, muted. Foot: `Button` `programEnd.continueCta`, which cross-fades in at the
clip's `foot` cue. Continue awaits the kept `markOpened` promise; if it rejected it retries once; if that
fails: `haptics.warn()`, `Notice` `gaps.continueError`, stays. Then `onContinue()`.

**Focus.** Back: the envelope button takes focus. Opened: focus moves to the date line, and the note's
text is read as one element.

**Reduce Motion.** Back: the envelope at rest. Open: a cross-fade over `Motion.reduce.fade` to the opened
rest.

### 4.4 `NextProgramRegion()`

On the `next` region (F4 places it), drawn with S3a's `ScreenShell` like every region, on paper with dark
variants. Every entry (the latch on `stage.region === "next"`) starts from the profile's state with no pick
and the sheet closed.

**Data.** `useLoop()`: `program` (the finished one, captured at entry for the overline so it does not
change while a start lands), `entitlements`, `run`, `history`. `useNextOffer(chosen ?? undefined)`: `state`,
`recommended`, `others`, `locked`. `useEnrol()`. `nextChoice(...)` (§5.4) gives the card's program, the
sheet's rows and its locked rows. `canStart({ programId, priorRuns, entitlements })` with
`priorRuns = priorRunCount(loop.run, loop.history)`.

**Layout, top to bottom** (lab `next`, `closeTopR1`, `segR1`, `nextPickR1`):

1. `IconButton` `x`, top left, label `Copy.today.nextProgram.backA11y`: `nav.goToday()`. Disabled while a
   start is pending. Hardware back does the same while the region is on camera.
2. `nextProgram.overline` with `{program}` (the finished program) as `overline`; `nextProgram.title` as
   `display`, the region's heading (`useRegionHeading`).
3. `Segmented<RelationshipState>`, label `nextProgram.stateLabel`, options thriving, drifting, strained
   with `Copy.onboarding.setup.stateOptions` labels, value `chosen ?? offer.state`. A change sets
   `chosen`, clears the pick, re-deals the card quickly. Disabled while a start is pending.
4. The card: `NavyCard` (the screen's one navy anchor; flat, it does not press). Inside: the program's
   name as `subhead`; its reason (from `useNextOffer`) at 16/24 on navy white; `programScreen.meta` filled
   `{stages}` 4, `{actions}` 20, `meta`; a rule; the four stages, each a row of
   `stageTitle(copy, n, theme)` and `EffortBars` (tone `navy`, filled 1, 2 or 3 by intensity). Each row's
   `accessibilityLabel` is the stage title and the effort word from `Copy.chrome`.
5. Under the card, when a start failed: `Notice` with `nextProgram.startError` filled `{program}`, also
   announced.
6. Foot, pinned: `Button` `nextProgram.chooseCta`, `haptic="press"`, `loading` while pending, disabled
   unless `canStart(...) === "open"`. Under it, when the sheet would have any row, `Link`
   `programScreen.otherProgramsCta` opens the sheet.

**Sheet.** S2's `OtherProgramsSheet` rendered in this region: `title` `programScreen.otherProgramsTitle`,
`rows` and `locked` from `nextChoice`, `onPick(id)` sets the pick, closes the sheet and re-deals the card.

**Start.** `await enrol({ programId: shown.programId, state: chosen ?? offer.state })` (this is where the
state answered is saved), then `nav.goToday()`. On a rejection: `haptics.warn()`, the notice, the button
live again. A failure belongs to the offer it was tried on: a state change or a pick clears it.

**Empty** (no recommended program, lab `next-program · nothing left that fits`): the head and the control
stay; in the card's place `StateView` `kind="empty"` with `nextProgram.emptyState.heading`; the foot is
`Button` `nextProgram.emptyState.cta`: `nav.goToday()`.

**Loading.** Until the offer can be read (amendment A4's `status`, else `usePrograms().isLoading` or
`loop.status === "loading"`): the head, the control disabled, a `Skeleton` card, the button disabled.
**Error:** `StateView` `kind="error"` with `Copy.chrome.retry` refetching programs.

**Motion.** On landing (camera at rest, `RiseHold` released) the head, the control, the card and the foot
rise in order (`Rise` full pace, once per entry). A state change or pick re-deals only the card (`Rise`
quick). Under a screen reader nothing is held. Reduce Motion: the Fade.

### 4.5 How each entitlement case routes (the shell's, for reference)

`nav.openEnding()` asks `programEndStep({ momentSeen, letter, entitlements, completedIds })` one step at a
time; each of S7's `onContinue` calls `nav.openEnding()` again (F4 wires it). `momentSeen` is "no
unacknowledged `program_complete` for the run", so Continue on the moment must acknowledge before it
hands back.

| User at action 20 | Steps | Ends on |
| --- | --- | --- |
| Subscriber, letter sealed | moment, letter, choose | `NextProgramRegion` |
| Subscriber, letter skipped | moment, choose | `NextProgramRegion` |
| Bought this program on its own | moment, (letter), upgrade | S6 `PaywallScreen` `upgrade`. Annual: `purchased()` then `openEnding()` gives choose. The one-shot line buys the recommended program: `purchased()` then `openEnding()` gives `start` |
| Already holds a program not done | moment, (letter), start | The shell calls `useEnrol({ programId })` with no state, then Today. No check-in (call 21) |
| Lapsed subscriber | moment, (letter), upgrade | As the one-shot holder, never the maths box |
| Store not answered | moment, (letter), pending | Today's rest state; its button waits (S1) |

`purchased()` shows `LetterWrite` first only if the letter was never asked (`afterPurchase`).

## 5. Rules and checks

Every module below is pure, worklet-safe where a style calls it, imports `@/…` only as `import type`,
and imports siblings by relative path with `.ts`. Its `*.check.mjs` sits beside it. Numbers come in as
arguments from `components/ending/motion.ts` (literals in the checks). No `-0` anywhere (`+ 0`).

### 5.1 The program moment: `components/table/program-pose.ts`

The lab's beat table (section `end`) and `.fx-moment`, as one clip on `useClip`. `t` is ms from mount.

| Cue id | At (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- | --- |
| (frame) | 0 | Night ground | The frame's rise and `night-enter` over Today | none |
| `tick0` to `tick3` | 200 + 110 i, landing at + 160 | Stage tick dot i | Drops in: scale 0.4 to 1 on `spring.pop` (overshoot, it lands), opacity 0 to 1 over 80 ms | `tick(i)` at each landing: 360, 470, 580, 690 |
| | 240 + 110 i | Stage name i | Rises 12 px, 260 ms, ease out | none |
| `graph` | 680 | The graph | Scale 0.82 to 1 on `spring.bounce`, opacity over 200 ms, whole, ghost included | none |
| | 1150 | The bonus line | Rises 12 px, 300 ms (alone, or the whole `ScoreDelta`: A2) | none |
| `bonus` (peak) | 1500 | The bonus | `Spider` `active`: the point steps out and lands mint, its ring bursts, the number counts up; `ScoreDelta`'s new number drops in | `triumph` |
| | 1500 + d(i), d in 0 to 560 | Confetti, 54 pieces, six dimension faces | One fall, 2400 ms on `easing.fall`, from the landing | none |
| | 1950 | Title and stats | Rise 12 px, 360 ms | none |
| `settled` | 2310 | | Everything but the confetti at rest | |
| (end) | 4460 | | Last piece gone; the canvas unmounts | |

Guard 400 ms (rule 15). Peaks `["bonus"]`. Skip: tap anywhere outside the button. Reduce Motion: rest
state, no confetti, `bonus` fires.

```ts
export type MomentShape = {
  ticks: { at: number; apart: number; land: number; from: number; fade: number }
  names: { at: number; apart: number; ms: number; rise: number }
  graph: { at: number; from: number; fade: number }
  bonusLine: { at: number; ms: number; rise: number }
  bonus: { at: number }
  title: { at: number; ms: number; rise: number }
  confetti: { count: 54 | 27; spread: number; ms: number; from: number; fall: number; spin: number; fadeIn: number; fadeOut: number }
  settled: number; end: number; guard: number }
export function momentCues(s: MomentShape): { at: number; id: string }[]
export function tickAt(t: number, i: number, s: MomentShape, pop: SpringCfg): { opacity: number; scale: number }
export function riseAt(t: number, at: number, ms: number, rise: number, out: Bezier): { opacity: number; y: number }
export function graphAt(t: number, s: MomentShape, bounce: SpringCfg): { opacity: number; scale: number }
export function bonusLanded(t: number, s: MomentShape): boolean
export function confettiAt(t: number, i: number, height: number, s: MomentShape, fall: Bezier)
  : { x: number; y: number; rotate: number; opacity: number; hue: number }   // starts at bonus.at
```

`program-pose.check.mjs` must hold:

1. `momentCues` returns `tick0..tick3`, `graph`, `bonus`, `settled`, in time order, the ticks `apart` from
   each other, `bonus` at `bonus.at`, every cue inside `[0, end]`.
2. `tickAt` is opacity 0 before its start; past its landing its scale never exceeds 1.2; at `settled` it
   is exactly `{ opacity: 1, scale: 1 }` for all four.
3. `riseAt` is `{ 0, rise }` before `at` and `{ 1, 0 }` from `at + ms`; never `-0`.
4. `graphAt` is opacity 0 before `graph.at`, scale starts at `graph.from`, at rest by `settled`.
5. `bonusLanded` is false at `bonus.at - 1` and true at `bonus.at`.
6. No confetti piece is visible before `bonus.at`; every piece is invisible at `end`; the same `(t, i)`
   gives the same values twice; `count` 27 takes an even spread of the 54 layout; `hue` is 0 to 5.
7. The pose at `end` equals the Reduce Motion form (every tick, name, graph and title at rest, confetti
   at 0), so a skip and Reduce Motion land on the same frame.

### 5.2 The seal, the return and the opening: `components/table/note-pose.ts`

**The seal** (lab `.sealscene.fx-seal`, handover "Slice 3 as built"). `t` from the press of Seal it.

| Cue id | At (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- | --- |
| | 0 | Seal it | The button's own `press` | `press` (the Button's) |
| | 0 to 150 | Chrome (title, body, meta, foot) | Fades out | none |
| | 0 to 420 | The note card | Folds into the envelope: scale 1 to 0.42, y 0 to 70, rz lean to -6, ease in; opacity 1 to 0 from 280 | none |
| | 300 to 820 | The envelope | Lands, shut: from y -34, rz -11, scale 0.9, opacity 0 (over 120 ms) to rest y 0, rz -6, scale 1 on `spring.bounce` | none (arrivals are silent, feel-profile) |
| | 860 to 1000 | The seal disc | Comes down from y -40, opacity 0 to 1 over 80 ms, ease in | none |
| `seal` (peak) | 1000 | Contact | Hit-stop `Motion.camera.hitStop` (a freeze); the disc presses its slab (press 0 to 1 over 90 ms); the envelope dips 3 px and releases on `spring.settle` | `thud` |
| | 1200 to 1500 | "Opens at action 20" | Fades and rises in | none |
| `go` | 2600 | | `finish()` | none |

Guard 400 ms for the tap that goes on. Peaks `["seal"]`. Freezes `[{ at: 1000, ms: hitStop }]`.

**The return** is two cues and needs no table: the envelope lands from 120 to 640 ms (`arrivePose`: from
y -34, rz `restRz` - 5, scale 0.9, opacity 0, to rest at `restRz`), silent.

**The opening.** `t` from the press.

| Cue id | At (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- | --- |
| | 0 | Press | The disc presses (press 0 to 1, 90 ms) | `tap` (the Button's, or the envelope's own) |
| | 90 to 210 | The seal disc | Breaks: lifts 6 px and fades | none |
| | 180 to 300 | The flap | Opens (1 to -1), ease in-out | none |
| | 260 to 780 | The envelope | Drops away: y 0 to 150, rz -6 to -14, scale 1 to 0.8, opacity 1 to 0, ease in | none |
| `note` | 300 to 860 | The note card | Comes out: from y 46, scale 0.42, rz -6, opacity 0 to y 0, scale 1, rz `LEAN` (-1.2), on `spring.bounce` (it lands); opacity full by 30% of its leg | none |
| `head` | 700 | Date and title | Rise 12 px, 260 ms | none |
| `foot` | 860 | Foot | Open your letter gives way to Continue (150 ms cross-fade) | none |

Skip: a tap during the clip lands on the end. Reduce Motion: a cross-fade to the opened rest.

```ts
export type EnvelopePose = /* unchanged */
export type SealShape = { chrome: { ms: number }
  fold: { ms: number; scale: number; y: number; toRz: number; fadeAt: number }
  envelope: { at: number; ms: number; fade: number; y: number; fromRz: number; from: number; restRz: number }
  disc: { at: number; ms: number; y: number; fade: number }
  press: { at: number; ms: number; dip: number }
  label: { at: number; ms: number }
  go: number; spring: { bounce: SpringCfg; settle: SpringCfg }; ease: Ease }
export function sealPose(t: number, s: SealShape): { chrome: number
  card: { scale: number; opacity: number; text: number; rz: number; y: number }
  heading: { opacity: number; x: number }; envelope: EnvelopePose; titleAt: number }
export function sealCues(s: SealShape): { cues: { at: number; id: string }[]; freezes: { at: number; ms: number }[] }
export type ArriveShape = { at: number; ms: number; y: number; rz: number; from: number; restRz: number; ease: Ease }
export function arrivePose(t: number, s: ArriveShape): EnvelopePose
export type OpenShape = /* as before, plus */ { envelope: { at: number; ms: number; drop: number; rz: number; to: number }
  note: { at: number; ms: number; y: number; from: number; fromRz: number; rz: number }
  head: number; foot: number; end: number }
export function openPose(t: number, s: OpenShape, bounce: SpringCfg)
  : { envelope: EnvelopePose; note: { y: number; scale: number; rz: number; opacity: number } }
export function openCues(s: OpenShape): { at: number; id: string }[]
```

`sealPose` keeps the `card`, `heading`, `envelope`, `titleAt` fields `sealView` reads (`seal-view.ts` is
unchanged), and adds `chrome` and `card.y`.

`note-pose.check.mjs` must hold:

1. `sealPose` at 0: card at rest, envelope opacity 0, chrome 1. At `fold.ms`: card opacity 0.
2. Envelope opacity 0 before `envelope.at`, 1 from `envelope.at + envelope.fade`; at rest its pose is
   `{ x: 0, y: 0, rz: restRz, scale: 1, flap: 1 }`; the flap is 1 at every `t` (it arrives shut).
3. `disc.press` is 0 before contact and 1 from contact + `press.ms`; the envelope's `y` is 0 again by
   `go`; `label` is 0 before `label.at` and 1 from `label.at + label.ms`.
4. Any `t` past `go` equals the pose at `go`.
5. `sealCues` gives `seal` at `press.at` and `go` at `go`, and one freeze at `press.at`.
6. `arrivePose` starts at opacity 0 and ends at `restRz`, scale 1, `disc.press` 1 (it comes back sealed).
7. `openPose` at 0 equals `arrivePose` at rest; at `end` the envelope is at opacity 0 and the note is
   `{ y: 0, scale: 1, rz: LEAN, opacity: 1 }`; `openCues` gives `note`, `head`, `foot` in order.
8. No `-0` in any pose at 0, at each cue, or at the end.

`seal-view.check.mjs` stays, with its fixture shapes moved to the new `SealShape`.

### 5.3 `components/ending/motion.ts`

Every number above, as `MOMENT: MomentShape`, `SEAL: SealShape`, `BACK: ArriveShape & { scale: 1.3 }`,
`OPEN: OpenShape`, plus `LEAN` (-1.2, the note's rest), `SEAL.back` (150, the cross-fade on a failed
write), `SEAL.reducedHold` (1600), `GUARD` (400). Springs and curves are taken from `Motion.spring` and
`Motion.bezier` by reference, never copied. `MOMENT.confetti.count` is 54; 27 is the culling floor
(feel-profile) behind one constant.

### 5.4 `components/ending/rules.ts`

```ts
export const LETTER_MAX = 160                     // M §3.1, the column's cap
/** The letter's limit: the CMS number, never above the column's cap, never below 40. */
export function letterLimit(cms: number | null | undefined): number
/** The completion bonus as the moment draws it: the run's primary before and after its bonus. */
export function bonusStep(i: { baseline: Scores; completions: { dimension: DimensionId }[]
  steps: { perAction: number; completionBonus: number }
  completedPrimaries: DimensionId[]     // every completed run's primary, this one included
  primary: DimensionId
  score: (i: { baseline: Scores; completions: { dimension: DimensionId }[]
    steps: { perAction: number; completionBonus: number }; completedPrimaries: DimensionId[] }) => Scores
}): { dimension: DimensionId; from: number; to: number }
/** The event Continue acknowledges: this run's program_complete, else null. */
export function programCompleteEvent(pending: MilestoneEvent[], runId: string): string | null
export function priorRunCount(run: { id: string } | null, history: { id: string }[]): number
/** What the next-program screen draws from the offer and the pick. */
export function nextChoice(i: { recommended: Offered | null; others: Offered[]
  locked: { program: Program; toGo: number }[]; pick: number | null
  lockedLabel: (toGo: number) => string }): { shown: Offered | null; rows: Offered[]
  locked: { program: Program; label: string }[]; showLink: boolean }
export function lockedLabel(toGo: number, copy: { one: string; other: string }): string   // fill {count}
```

`Offered` is `{ program: Program; reason: string }`. `bonusStep` takes F2's `scores` as an argument (the
component passes it) so the module stays free of value imports outside its folder; `from` is `score` with
the last occurrence of `primary` removed from `completedPrimaries`.

`rules.check.mjs` imports F2's `utils/loop/scores.ts` by relative path and must hold:

1. `letterLimit`: `undefined` and `null` give 160; 500 gives 160; 120 gives 120; 10 gives 40.
2. `bonusStep`, the lab's example: baseline resilience 47, five resilience completions, steps 1 and 5,
   this run's primary resilience: `{ resilience, 52, 57 }`.
3. `bonusStep` at the cap: from 98 gives `{ 98, 100 }`; from 100 gives `{ 100, 100 }`.
4. A second program starts where the first left: with run 1 (primary resilience, 20 completions) done
   and run 2 (primary expression) done, `from` for run 2 includes run 1's bonus on resilience and
   excludes only run 2's own; and the scores before run 2's first action equal run 1's `to` picture.
5. `programCompleteEvent`: picks the run's `program_complete`; ignores `stage_complete` and other runs;
   null on an empty list.
6. `priorRunCount`: null run and no history is 0; a run and one earlier is 2.
7. `nextChoice`: no pick shows the recommended and lists the others in order; a pick of an other shows
   it and lists the recommended first, then the rest, without the shown one; a pick not in the list (the
   state changed) shows the recommended; no recommended gives `shown: null`, no rows; `showLink` is false
   only when there are no rows and no locked rows; locked rows keep their order and get their labels.
8. `lockedLabel`: 1 gives `one`; 2 gives `other` with `{count}` 2.

`longDate(instant)` (a `toLocaleDateString` with day, month and year, the device's locale) lives in the
component file, unchecked.

## 6. Contracts

**Consumes** (arch §6): §6.1 `types/domain.ts`; §6.2 `MilestoneEvent`; §6.3 `canStart` (`utils/loop/access.ts`),
`letterOk` (`paywall.ts`), `scores` (`scores.ts`), `daysTaken` (`position.ts`), as the rules spec (03)
places them; `stageTitle` (`utils/content/format.ts`); S2's `OtherProgramsSheet` does not close itself
on `onPick` (08), so S7 closes it; §6.4 `Program`, `useCopy`,
`usePrograms`, `useAppConfig`; §6.5 `Spider`, `ScoreDelta`, `Segmented`, `Notice`, and the kept
`Envelope`, `NavyCard`, `EffortBars`; §6.6 `useAppNav` (`goToday`), `FullScreenFrame`, `useLoop`,
`useLetter`, `useMilestones`, `useNextOffer`, `useEnrol`, `OtherProgramsSheet`, `ScreenShell`.

**Provides** (§6.6, unchanged): `LetterWrite`, `ProgramMoment`, `LetterReturn`, `NextProgramRegion`.
Tightened, not changed:

- `LetterWrite.onDone` is called once, after a successful `seal` or `skip`, or at once when the letter
  was already asked.
- `ProgramMoment.onContinue` is called once, after the run's `program_complete` event (if any) is
  acknowledged.
- `LetterReturn.onContinue` is called once, after `markOpened` has succeeded, or at once with no letter.
- `NextProgramRegion` calls `nav.goToday()` on its close, its empty state's button and after `useEnrol`
  resolves; it never calls `openEnding`.

## 7. Files

| File | Action | Job |
| --- | --- | --- |
| `components/ending/letter-write.tsx` | Rewrite the stub | `LetterWrite`, `LetterWriteContent` (`initialText`, `initialPhase`): writing and sealed states |
| `components/ending/program-moment.tsx` | Rewrite the stub | `ProgramMoment`, `ProgramMomentContent` (`initialAtRest`) |
| `components/ending/letter-return.tsx` | Rewrite the stub | `LetterReturn`, `LetterReturnContent` (`initialPhase`) |
| `components/ending/next-program-region.tsx` | Rewrite the stub | `NextProgramRegion`, `NextProgramContent` (`initialState`, `initialSheet`) |
| `components/ending/note-paper.tsx` | Create | `NOTE_PAPER` and `NotePaper`: lined card stock, light values on night |
| `components/ending/letter-field.tsx` | Create | `useNoteLean`, `LetterField` (ported from `note-card.tsx`) |
| `components/ending/stage-seals.tsx` | Create | The four ticked stage names on the clip's clock |
| `components/ending/motion.ts` | Create | §5.3 |
| `components/ending/rules.ts`, `rules.check.mjs` | Create | §5.4 |
| `components/table/program-pose.ts`, `.check.mjs` | Rewrite | §5.1 |
| `components/table/note-pose.ts`, `.check.mjs` | Rewrite | §5.2 |
| `components/table/seal-view.ts`, `.check.mjs` | Keep; check fixtures updated | The cross-fade |
| `components/table/confetti.tsx` | Adapt | Shape and count as props; light faces |
| `components/table/question-card.tsx` | Delete | `NOTE_PAPER` moved |
| `components/dev/scenarios/ending.tsx` | Fill | §8 |
| `constants/copy-gaps/ending.ts` | Fill | `letterCount` ("{count} / {limit}"), `sealError`, `saveError`, `continueError`, `stagesDoneA11y`, `momentGraphA11y`, each with a draft line and its CMS home |

**Foreign edits** (constraint 9, listed in the hand-back): `components/ui/envelope.tsx`, an optional
`scheme?: "light" | "dark"` prop (A3), only if F5 has not added it.

## 8. Gallery scenarios

One per lab still in the `letter`, `ending` and `endings` groups, with the still's id. A scenario names an
F4 fixture and the overrides F4's scenario API allows; a state no fixture reaches is opened through the
`*Content` component's `initial*` prop. The letter's sample text is the lab's `LETTER` string, held in the
scenario file as dev data. Screens that are another slice's are rendered through its contract component.

| Still id | Fixture and overrides | Renders |
| --- | --- | --- |
| `sealed-letter · empty` | `stageOneDoneFree`, entitlements premium, letter not asked | `LetterWriteContent` |
| `sealed-letter · written` | the same | `LetterWriteContent initialText={LETTER}` |
| `sealed-letter · sealed` | the same | `LetterWriteContent initialText={LETTER} initialPhase="sealed"` |
| `today.waiting · action 6, after the letter` | `waiting` at action 6, premium, letter asked | S1 `TodayRegion` |
| `program.moment` | `finished`, premium, letter sealed unopened, moment not acknowledged | `ProgramMomentContent initialAtRest` |
| `letter · back at action 20` | the same, moment acknowledged | `LetterReturnContent` |
| `letter · opened` | the same | `LetterReturnContent initialPhase="open"` |
| `next-program` | `finished`, premium, program 1, thriving | `NextProgramContent` |
| `next-program · it feels better now` | `finished`, premium (program 2, strained) | `NextProgramContent initialState="drifting"` |
| `sheet.other-programs · next` | `finished`, premium, program 1, thriving | `NextProgramContent initialSheet` |
| `today.waiting · the second program` | `secondProgram` | S1 `TodayRegion` (the second run from the first's scores) |
| `today.program-complete` | `finished`, premium | S1 `TodayRegion` |
| `ending · one program bought` | `oneShot` finished, program 3, drifting, standard offering | S6 `PaywallScreen variant="upgrade"` |
| `ending · a lapsed subscriber` | `lapsed` (finished, holds nothing), standard offering | S6 `PaywallScreen variant="upgrade"` |
| `next-program · still strained` | `finished`, premium (program 2, strained) | `NextProgramContent` |
| `next-program · nothing left that fits` | `finished`, premium, program 7, strained, program 2 in history | `NextProgramContent` (empty) |

## 9. Tasks

Each is one commit (`feat(ending): …`). Every task ends with
`cd good-partner && npm run typecheck && npm run lint && npm run check` green.

1. **Read the contracts as built, before any code.** In the worktree, read F4's `use-letter`,
   `use-milestones` (does `acknowledge` resolve after the refetch?), `use-next-offer` (a loading signal?
   the finished program's `nextPrograms` as `prefer`?), `use-enrol` (does `state` save?),
   `full-screen-frame` (`night`, status bar, hardware back with no `onClose`), `nav`'s `openEnding` (does
   each `onContinue` call it?), the fixtures and the scenario API; F5's `Spider` (`step` against `active`),
   `ScoreDelta`, `Envelope`; F3's `Copy.today.nextProgram`, `programEnd`, `celebrationLines`,
   `paywall.sealedLetter`, `onboarding.setup.stateOptions`; where F2 exports `daysTaken`, `canStart`,
   `letterOk`, `scores`. Write each mismatch with the form you will build under "As built" and, if it
   touches §11, in the hand-back. Proof: the notes are committed.
2. **The rules.** `components/ending/rules.ts` and its check (§5.4). Proof:
   `node --test src/components/ending/rules.check.mjs`.
3. **The moment's pose.** Rewrite `program-pose.ts` and its check (§5.1); adapt `confetti.tsx`; add
   `MOMENT` to `components/ending/motion.ts`. Proof: `node --test src/components/table/program-pose.check.mjs`.
4. **The seal and the opening.** Rewrite `note-pose.ts` and its check; update `seal-view.check.mjs`; add
   `SEAL`, `BACK`, `OPEN`, `LEAN` to `motion.ts`; move `NOTE_PAPER` to `note-paper.tsx`; delete
   `question-card.tsx`. Proof: both checks, and `rtk proxy grep -rn "question-card\|motion-rounds" src`
   returns nothing.
5. **Copy gaps.** Fill `constants/copy-gaps/ending.ts`. Proof: `node --test src/constants/copy.check.mjs`.
6. **`ProgramMoment`** with `StageSeals`, the clip, skip, guard, haptics, acknowledge, not-ready and
   Reduce Motion (§4.2). Proof: the three checks.
7. **`LetterWrite`** with `NotePaper`, `LetterField`, the seal clip, the failed write and Skip (§4.1); the
   `Envelope` foreign edit if A3 is still open. Proof: the three checks.
8. **`LetterReturn`**: back, open, opened, the night paper (§4.3). Proof: the three checks.
9. **`NextProgramRegion`**: head, control, card, sheet, start, empty, loading, error, motion (§4.4).
   Proof: the three checks.
10. **Scenarios** (§8). Proof: typecheck; each still id appears once in `scenarios/ending.tsx`.
11. **Hand-back.** Fill "As built"; list foreign edits, copy gaps, contract amendments taken or not.
    Proof: §10.

## 10. Acceptance

- `npm run typecheck`, `npm run lint`, `npm run check` at zero errors and warnings, from `good-partner/`.
- `node --test` passes `program-pose.check.mjs`, `note-pose.check.mjs`, `seal-view.check.mjs` and
  `rules.check.mjs`, with every case listed in §5.
- `git diff --name-only feat/v1-app...HEAD` lists only `good-partner/src/components/ending/**`, the five
  `components/table/` files and their checks, `components/dev/scenarios/ending.tsx`,
  `constants/copy-gaps/ending.ts`, this spec's "As built", and the listed foreign edits.
- `scenarios/ending.tsx` holds the 16 still ids of §8, each once.
- `rtk proxy grep -rn "from '@/" src/components/ending/rules.ts src/components/table/*-pose.ts` shows
  `import type` only.
- No string literal a user reads in `components/ending/**` (every line from `useCopy()` or the gap file);
  `rtk proxy grep -rn "Motion.note\|Motion.program" src/components` returns nothing.
- `ProgramMoment` and `LetterReturn` render `FullScreenFrame` with `night` and no `onClose`; `LetterWrite`
  renders it with neither.

## 11. Left for the device pass

The weight of the seal's contact (hit-stop and `thud`), the bonus landing with `triumph` and the four
rising ticks; confetti at 54 pieces on the lowest device (27 is one constant away); the night ground and
status bar rising over Today from the Feedback; the keyboard over the note card on a small phone; the
envelope's press target at 1.3 scale; the paper's light values on night in dark mode.

## 12. Risks and defaults

| # | Open point | Default built |
| --- | --- | --- |
| 1 | `Spider`'s `step` may play on mount, not on `active` | A1. Until granted, `Spider` is mounted with `scores` before the bonus and `step` null, and swapped to `scores` after with `step` at the `bonus` cue |
| 2 | `ScoreDelta` cannot show the old number alone | A2. Until granted, the whole `ScoreDelta` drops in at the `bonus` cue and nothing rises at 1150 |
| 3 | Paper on night keeps light values; NativeWind cannot scope a scheme | `NotePaper` takes `onNight` and uses `Colors.light` by style; `Envelope` gets `scheme` (A3) |
| 4 | `acknowledge` may resolve before `useMilestones` refetches, so `openEnding` would see the moment again | Continue awaits `acknowledge`; if F4's does not refetch first, report it to F4 and build as if it did |
| 5 | The feel profile says the seal's contact fires no haptic (written for the quiz's note) | `thud` on contact: the seal is now once per user, and rule 1 puts a rarer event above daily ones |
| 6 | The lab has Continue live from frame 0; the catalogue hides the finale's CTA until 1240 ms | The lab wins: live from frame 0, behind the 400 ms guard |
| 7 | `useNextOffer` has no loading flag | A4. Until granted, loading is `usePrograms().isLoading` or `loop.status === "loading"` |
| 8 | `Copy.today.nextProgram` is a legacy `todayPage` field, possibly outside the `v1:` sections F3 mirrors | Read it from `Copy` if F3 carries it; otherwise each line goes in the gap file under the same key |
| 9 | F4's fixtures may not reach every still (a finished user with an unopened letter, two programs done) | The `*Content` `initial*` props and the scenario's own overrides; anything still unreachable is listed in the hand-back |
| 10 | D0 may have deleted or left the five `table/` files broken | §3: rebuild each from `master:` to the shape here |
| 11 | The moment's title | The slot-20 completion's stored line, so it matches what Did it showed; else the pool's first |
| 12 | The opened letter's look differs from the Me tab's `LetterPaper` | S7 draws its own card, since the opening animates the card alone; S4 keeps `LetterPaper` |
| 13 | `repeats` | Not built: it serves only the lab's panel |

## Contract amendments requested

| # | Where | Exact change | Why |
| --- | --- | --- | --- |
| A1 | §6.5 `SpiderProps` | `step` plays when `active` turns true; while `active` is false the point and its number rest at `step.from` | The bonus must land on the clip's 1500 ms cue, after the graph has arrived at 680 |
| A2 | §6.5 `ScoreDeltaProps` | Add `reveal?: boolean` (default true). False draws the name and `from` alone; true brings the arrow and `to` in, `to` dropping in on `spring.pop` | The lab holds the old score alone from 1150 ms and drops the new one in at 1500 |
| A3 | F5's `ui/envelope.tsx` (not in §6.5) | Add `scheme?: "light" \| "dark"`, default the device's | Paper on the night ground keeps its light values in both themes (handover) |
| A4 | §6.6 `NextOffer` | Add `status?: "loading" \| "error" \| "ready"` | An empty offer while loading would show "nothing left that fits" |

Places built on these forms: §4.2 items 3 and 4 (A1, A2), §4.3 and §4.1's envelope (A3), §4.4 loading (A4).

## As built


5 December 2026, on `feat/v1-ending`.

### Task 1: the contracts as built, read before coding

| Question | Answer in the code | Built as |
| --- | --- | --- |
| `useLetter` | `text`, `sealedAt`, `openedAt`, `asked`, `seal(text)`, `skip()`, `markOpened()`. `seal` checks `letterOk` against the CMS's `limit` (not `letterLimit`) and rejects with `LetterError`; `markOpened` reads the cache and returns at once when there is no letter or it is already opened; every write rejects with `SandboxError` inside a fixture | `asked`, `text` and `openedAt` are captured once (review 4), so a write's refetch never cuts a scene short |
| `useMilestones().acknowledge` | Resolves after the events refetch | Risk 4 closed: Continue awaits it, then hands back |
| `useNextOffer(state?)` | `status` is required (A4). With an active run and no `state` it fetches nothing and stays `loading`; `after` is the finished program's `nextPrograms` | `NextProgramRegion` always passes a state (`chosen`, else the profile's), so the offer never falls back to `loading` while a start lands |
| `useEnrol()` | Saves a changed state only when a run is inserted; resolves the `RunRow` after the runs refetch | As §4.4 |
| `FullScreenFrame` | `night` holds the counted night ground and renders `<StatusBar style="light" />`; no `onClose` registers no back handler, so the host's swallow makes Android back do nothing; the body is a `KeyboardAvoidingView` (`padding` on iOS, nothing on Android) with the footer pinned under the content | S7 registers no back handler of its own on the three full screens. Each draws its own ground-coloured content (no `StubLabel` canvas), so the night shows between the moment and the letter |
| `nav` | The host wires `LetterWrite.onDone` to `closeLetter()`, `ProgramMoment.onContinue` to `momentSeen(runId)` then `openEnding()`, `LetterReturn.onContinue` to `letterOpened()` then `openEnding()`. Android back on `next` is the home scene's `HomeBack` (to Today) | `NextProgramRegion` registers no `BackHandler` (Rulings §0.2) |
| F5 parts | `Spider.step` plays when `active` turns true (A1); `ScoreDelta.play` (A2 as ruled); `Envelope.scheme` (A3) | No foreign edit to `envelope.tsx` |
| Copy | Every path is in `Copy`: `paywall.sealedLetter.*`, `today.programEnd.*`, `today.celebrationLines.{programEnd, programEndStats}`, `today.nextProgram.*`, `today.programScreen.*`, `onboarding.setup.stateOptions`, `chrome.continueCta`, `chrome.retryCta`, `formats.stageLine` (through `stageTitle`) | Gaps only for the six lines of §7 |
| F2 | `daysTaken` in `position.ts` (a `LoopRun`), `canStart` in `access.ts`, `letterOk` in `paywall.ts`, `scores` in `scores.ts` | `daysTaken` in Rulings §0.4's form |
| Fixtures | `finished` is premium, letter skipped, moment seen; `FixtureSpec` has `letter` and `momentSeen`, and an unseen moment adds the run's `program_complete` event; `FIXTURE_LETTER` is the lab's `LETTER` | The letter and moment stills patch `finished`; "nothing left that fits" adds a completed run of program 2 through `Scenario.edit` |
| `question-card.tsx` | Nothing imports it (the primitives gallery no longer does) | Deleted with no foreign edit |
| `Segmented`, `Link` | Neither takes `disabled` | While a start is pending the control ignores a change and the link is inert and dimmed |
| The `next` region | Not kept: it unmounts when the camera leaves | The entry latch still resets on a return while it is leaving |

### Tasks 2 to 10, as built

| Task | Commit | What was built |
| --- | --- | --- |
| 2 The rules | `ba30cfb` | `rules.ts` with §5.4's six functions, plus `cutToLimit` and `letterLength` (review 6: the field and the counter count code points, as `letterOk` does). 13 cases in `rules.check.mjs`, the lab's 52 to 57 and the second program among them |
| 3 The moment's pose | `ef0047c` | `program-pose.ts` rewritten to §5.1 (8 cases); `confetti.tsx` takes `shape` and `dimensionIds`, light faces always; `MOMENT` in `motion.ts`, `count` 54 with 27 one constant away |
| 4 The seal and the opening | `f9cd8ee` | `note-pose.ts` rewritten to §5.2 (8 cases); `seal-view.check.mjs` on the new `SealShape` (7 cases); `SEAL`, `BACK`, `OPEN`, `LEAN`, `GUARD` in `motion.ts`; `NOTE_PAPER` moved to `note-paper.tsx`; `question-card.tsx` deleted. Review 1's scoped grep returns nothing |
| 5 Copy gaps | `d62ab69` | The six keys of §7 in `constants/copy-gaps/ending.ts`, each with its draft and proposed CMS home |
| 6 `ProgramMoment` | `3b52046`, `f7df7b1` | As §4.2, on one clip; `bonusStep` with review 3's arguments; `daysTaken` in Rulings §0.4's form, the stats line left out on null (review 2); Continue waits with the spinner while loading and is live on error (review 5) |
| 7 `LetterWrite` | `f3e9858` | As §4.1; `asked` read once (review 4); no foreign edit (F5 shipped `Envelope.scheme`) |
| 8 `LetterReturn` | `9a64789` | As §4.3; the letter read once, so the opened stamp's refetch never jumps the scene |
| 9 `NextProgramRegion` | `7e7ef71`, `f7df7b1` | As §4.4 |
| 10 Scenarios | `030c5e5` | The 11 still ids of §8 that are S7's (Rulings §0.3 moved the other five to S1 and S6), each once, in `scenarios/ending.tsx` |

Between tasks 9 and 10 the branch merged `feat/v1-app` (`06a128d`, no conflicts). Of what landed, only
`useNextOffer` touches this slice (a failed background refetch keeps the cached offer); nothing here
needed changing for it.

### Departures from the spec

| Where | Built | Why |
| --- | --- | --- |
| §4.1 counter, `maxLength` | The field cuts to `limit` code points in `onChangeText`; the count is `[...text].length` | Review 6 |
| §4.1 sealed hint, §4.2 foot | `chrome.continueCta` for the hint; the moment's button is `today.programEnd.continueCta` | Rulings §0.1; the moment first shipped with `chrome.continueCta` and `f7df7b1` put it on the path §4.2 names (same words today) |
| §4.2 graph size | `Spider` takes `min(330, the free width, the free height less the bonus row)` | 330 is the lab's; a small phone has less room under the seals |
| §4.2 bonus line | `ScoreDelta play={false}` from 1150, `play` true at the `bonus` cue; omitted at rest | Rulings §12 (A2 became `play`) |
| §4.2 Not ready | Continue waits with its spinner while loading, live on an error | Review 5 |
| §4.4 data | `useNextOffer(chosen ?? profile's state)`: always a state | With an active run and no state the hook stays `loading`; a start landing would otherwise blank the card under the pan |
| §4.4 overline | The finished program's name is captured on entry, only while the run in hand is completed | It must not change to the new run's name while a start lands |
| §4.4 start | The offer started on is held on screen (`starting`) until `goToday()` | The new run makes the offer re-rank under the pan |
| §4.4 error | Retry refetches every active query, not only programs | The failure may be a program's sequences; S1 and S2 retry the same way |
| §4.4 control and link while pending | Wrapped inert and dimmed | Neither `Segmented` nor `Link` takes `disabled` |
| §4.4 hardware back | No `BackHandler`, except one that swallows back while a start is pending (fix round 1) | Rulings §0.2: the shell's `planBack` on `next`; the narrow exception keeps a failed start's notice on the screen it was tried on |
| §4.4 `priorRuns` | `priorRunCount(loop.run, loop.history)`: the run in hand and the history | `history` holds completed runs only (`pickRun`) and the run in hand is completed here, so it is the count of completed runs Rulings §12 asks for |
| §5.2 the seal's and the opening's springs | Until fix round 1 the envelope's landing spring ran to `go` (2600) and the note's to `end` (960), snapping to rest there; `envelope.ms` and `note.ms` tuned nothing. Since `bded59c` each rests at its leg's end (`at + ms`) | Undeclared at first (code review, "not declared"); the residual at the snap is under a pixel either way |
| §5.2 the opening at 0 ms | The disc is not drawn being pressed at the opening's start: the returned envelope arrives already pressed (`press: 1`) and the opening starts from that | The spec contradicts itself: §5.2 check 6 requires `press: 1` on arrival; the build follows the check |
| §8 `LETTER` | The scenario reads the fixtures' `FIXTURE_LETTER` (the lab's `LETTER`) | One copy of the dev string; the sealed stills read the same words from the profile |
| §8 "nothing left that fits" | `finished` at program 7, strained, with `Scenario.edit` putting a completed run of program 2 (no completions) before the fixture's own | No fixture has two programs done; it goes first so the fixture's run stays the one in hand |

### Copy gaps added

`constants/copy-gaps/ending.ts`: `letterCount`, `sealError`, `saveError`, `continueError`,
`stagesDoneA11y`, `momentGraphA11y`. Every other line is in `Copy` (Rulings §0.1).

### Foreign edits

`hooks/use-letter.ts` (F4's), in fix round 1: `seal` checks `letterOk` against `letterLimit(...)`, the clamp
the screen gates on, not the raw CMS number. One import and one line; the exported shape is unchanged.
Otherwise none. `question-card.tsx` (S7's per §3) was deleted with nothing importing it; `envelope.tsx` was not
touched (F5 shipped `scheme`).

### Contract amendments

A1, A3, A4 taken as granted; A2 taken as `play` (Rulings §12).

### Left for the device pass

Nothing in this slice has been run on a device or simulator. Unseen:

- The seal's contact (hit-stop and `thud`), the bonus landing with `triumph`, the four ticks.
- Confetti at 54 pieces on the lowest device (27 is one constant away).
- The night ground and light status bar rising over Today from the Feedback; the moment handing to
  the letter's return with the night held between them.
- The keyboard over the note card on a small phone (the body scrolls the card's end into view).
- The envelope's press target at 1.3; the paper's light values on night in dark mode.
- The next-program screen's entry rise, the card's quick re-deal on a state change or pick, the
  sheet over the region, and a start landing (pan to Today while the new run deals).
- Every gallery still of §8, in particular "nothing left that fits" (program 7 must exist in the CMS
  and rank nothing open for strained once programs 2 and 7 are done) and "it feels better now".

### Fix round 1

From `docs/superpowers/reviews/2026-12-05-v1-app-build-code-review-14-letter-and-ending.md`, after merging
`feat/v1-app`.

| # | Finding | Commit | Fix |
| --- | --- | --- | --- |
| 1 | The moment's Continue held a spinner for good when its data had settled but the scene could not be drawn | `41ef233` | `momentShows` (rules.ts, 4 new cases, failing first): `scene`, `waiting` only while the loop, programs or config is pending, else `ground` with Continue live (an error included, even with another query pending). A program missing from the CMS, a null baseline or scores, or an unknown run now leave a way on |
| 2 | The opened letter's focus moved only on the `foot` cue, which Reduce Motion and a skip never fire | `7c46a8d` | Focus moves once the phase is `open`, the path every opening ends on, a letter already opened included |
| 3 | Under Reduce Motion the sealed scene's focus was sent before its button existed | `bc338b9` | An effect on the `sealed` phase moves focus; the announcement stays on the cue |
| 4 | Controls held during a start were inert to touch only | `a86763c` | See other programs is S2's `TextAction`, disabled and guarded; the state control is one element said as disabled while inert |
| 5 | Android back during a pending start panned away from the failure | `e49df63` | A `BackHandler` registered only while pending swallows back (the latest listener wins over the shell's `HomeBack`); `home-scene.tsx` untouched |
| 6 | `useLetter.seal` checked the raw CMS limit | `6aabd5b` | Foreign edit above |
| 7 | `SEAL.envelope.ms` and `OPEN.note.ms` governed nothing | `bded59c` | The springs rest at `at + ms`; 2 new cases in `note-pose.check.mjs`, failing first |

### Wave 4 (parked items)

- **`TextAction` is a shared part:** moved from `components/program/text-action.tsx` to
  `components/ui/text-action.tsx` unchanged; the program screen, its done sheet and `next-program-region.tsx` import
  it from there (re-review N1).
- **`letterLimit` lives beside `letterOk`** in `utils/loop/paywall.ts` (with `LETTER_MAX`); `hooks/use-letter.ts`
  and `letter-write.tsx` import both from there, so the hook no longer reaches into this slice. Its cases moved to
  `paywall.check.mjs`, plus a case that a CMS 30 is a 40 limit for the gate and the seal alike (seen failing first:
  the export was missing).
- **The pending start's hold is capped (re-review N2):** `startHoldLeft(since, now)` and `START_HOLD_MS` (10 s, the
  nav's tap hold) in `rules.ts`, 7 cases seen failing first. Back is swallowed and the close disabled only while the
  hold has time left; then both work. The start's `since` and a failure that lands after the region was left
  (`late`) are kept in a small module store in `next-program-region.tsx`, so a region that comes back still shows the
  start pending, or shows the late failure's notice; a late success no longer pans a user who left. Device pass:
  stall a start (a captive portal), wait 10 s, back, return.
- **Fix round 1 of the tidy review (review 16, I1 and m3):** a start's settle is driven by the store, not by the
  closure of the screen that began it. The pure `startStep` (start; a second start refused while one is pending;
  settle; taken) and `startReaction` (none, fail, today, drop) live in `rules.ts`, 2 tests with 23 asserts, seen
  failing first. The start writes `{ kind: "failed", message }` or `{ kind: "landed", runId }`. The screen on
  display, whether the original or one mounted on a return, shows the failure with its haptic or pans to Today, then
  marks the outcome taken. A failure is tied to the completed run and the user it was tried from, and a landing to
  its new run while that run is active, so a stale outcome is dropped rather than shown at a later program's end. A
  landing waits while the loop is still on the old run (the refetch reaching it). Device pass: stall, back after
  10 s, re-enter, let it fail; and the same letting it succeed.
- **Fix round 2 of the tidy review (re-review C1 and m5):** `startReaction` now takes the loop's `ready`. A loop
  that is loading or in error is never a reason to drop. After the runs refetch, the new run's days and swaps are
  still loading, and the loop reads `loading` with no run. A same-user landing therefore goes to Today at once. It
  is dropped only when the loop is ready on a third run, or on the new run already completed (a later program's end:
  kept from round 1 so a stale landing never pans away from a later ending). A failure waits while the loop is not
  ready, then shows on its run or drops. Another user's outcome is dropped either way. The cases were rewritten,
  and the m5 case was seen failing first. Device pass: an unstalled start reaches Today on the first tap.

### Screen review fixes (review `2026-12-05-v1-app-build-screens-paywall-ending.md`)

| Finding | As built now |
| --- | --- |
| I4, the opened letter's layout | The lab's `letterOpenR1`: date and title, the note card and the lock line stacked from the top, 20 apart (`.endscene`), no longer a `flex-1 justify-center` box with the lock line at the foot. The envelope layer covers the whole scene, so the back state is centred on it (`letterBackR1`, `mid`). The scene's height and the note's middle are measured on layout; the opening's note rise (`OPEN.note.y` to 0) carries the extra travel from the scene's middle to the note's rest, so the card comes out of the envelope's place and settles up into the stack. Device pass: the rise over the longer travel (the spring's overshoot grows with it) |
| M4, the letter's date | "6 December", no year: the Me model's `longDate` (en-GB day and month, checked in `me-model.check.mjs`), the same formatter the Me tab's letter row uses. Replaces §5.4's `year: "numeric"` |
| M3, the sealed envelope above centre | The envelope layer is over the frame's body and shifted to the middle of the screen (§4.1, the lab's `full bare` `mid`, which has no foot; the app's faded footer keeps its room), not over the card offset by `SEAL.fold.y`. `measureInWindow` against `useWindowDimensions().height` gives the shift (on the body's layout) and the fold's travel (the screen's middle less the card's, at the press and on any layout), and the pose's `card.y` is scaled by the travel, so the card still folds into the envelope. Device pass: the rest on both platforms (Android's window height), the fold with the keyboard up at the press, a scrolled card |

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **The next-program screen's close** was a capsule the full height of the screen, with the screen's
  content pushed below it, until `IconButton` passed `fit` (spec 05).
- **Copy:** `constants/copy-gaps/ending.ts` is empty since wave 4's content pass; `saveError` became
  `paywallPage.sealedLetter.skipError`, which `letter-write.tsx` shows when a skip fails.
- **`seal`** checks against `letterLimit(...)` (fix round 1, then `letterLimit` moved beside `letterOk` in
  wave 4); the `useLetter` row above predates that.
- **A same-user landing goes to Today at once** unless the loop is ready on another run (ledger
  ruling 25).

### Last fix round (review 17, the final review; 2026-12-06)

| Finding | As built now |
| --- | --- |
| Review 17 M1, the rule above the sealed letter's empty foot | `FullScreenFrame` takes `footerRule` (default on). `LetterWriteContent` passes `footerRule={writing}`: from the press of Seal the rule is transparent (its 2 pt of room stays, so nothing moves), so sealing and sealed are the lab's `full bare`. The rule is cut at the press while the foot's contents fade. The other frames are unaffected: the moment and the letter coming back are on the night ground, which has no rule, and the paywall's foot never fades |
| Review 17 M6, the date's home | `longDate` lives in `utils/content/format.ts` (checked there), read by the Me model and by `letter-return.tsx`; the ending no longer imports the Me slice |
