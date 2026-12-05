---
name: v1-app-build-code-review-14-letter-and-ending
description: Code review of slice S7 Letter and ending as merged into feat/v1-app (7c9f5f5..c1581a6, merge c1581a6). Read before a fix round on components/ending, the five components/table files S7 owns, or scenarios/ending.tsx.
---

# v1 app build: code review, S7 Letter and ending

Spec compliance: pass
Quality: changes needed

Diff `7c9f5f5..c1581a6` (13 commits, 20 files, docs included). I read it against the spec
`2026-12-05-v1-app-build-14-letter-and-ending.md` with its "As built", the spec-14 rows of spec review
features B, amendments §0 and §12, and Arch §3, §4.1 and §8. I also read the code it runs on:
`use-clip.ts` and `clip.ts`, `use-letter.ts`, `use-milestones.ts`, `use-next-offer.ts`, `use-enrol.ts`,
`use-loop.ts` with `derive-loop.ts` and `adapt.ts` (`pickRun`), `full-screen-frame.tsx`,
`full-screen-host.tsx`, `nav.tsx` (`openEnding`'s facts), `home-scene.tsx` (`HomeBack`), `ui/button.tsx`,
`utils/loop/access.ts` (`canStart`), `utils/loop/paywall.ts` (`letterOk`), `fixtures.ts` and
`ui-capture.tsx`.

## What holds

- **Ownership.** All 20 paths are S7's under §4.1: `components/ending/**`, the five `components/table/`
  files with their checks, `scenarios/ending.tsx`, `copy-gaps/ending.ts`, and the spec's own "As built".
  No foreign edit, and none was needed: F5 shipped `Envelope.scheme`. `package.json` and `bun.lock` are
  not in the diff.
- **The `table/` rewrites and the deletion.** None of the removed exports has an importer left
  (`exchangePose`, `parkedPose`, `headingLeave`, `ExchangeShape`, the old `ProgramShape`, `programCues`,
  `bookAt`, `leafAt`, `gatherAt`, `emblemAt`, `faceAt`, `ctaAt`, `QuestionCard`, `NOTE_PAPER`). The
  only mentions outside S7's files are prose: a comment in S3a's `step-motion.tsx:93`, and
  `constants/motion.ts`/`motion-rounds.ts`, which review row 1 says to leave alone. `EnvelopePose` is
  unchanged, and `ui/envelope.tsx` still imports it. `seal-view.ts` is untouched.
- **Pure modules.** `rules.ts` imports `@/` as types only. `note-pose.ts` and `program-pose.ts` import
  only `deal-pose.ts`. No `Motion.note` or `Motion.program` under `src/components`. Every case §5 lists
  is in the checks, with literals. The `-0` sweeps cover 0, each cue and the end.
- **Review rows applied.** Row 2: `daysTaken` in §0.4's form, and the stats line is left out on null.
  Row 3: `bonusStep` gets history plus run completions and every completed primary. Row 4: `asked`,
  and the letter in `LetterReturn`, are captured once after every hook, so a write's refetch neither
  cuts a scene short nor hands back twice. Row 5: Continue waits while loading and is live on error.
  Row 6: code points throughout (`cutToLimit`, `letterLength`, `letterOk`). Rulings §12: `play` for
  A2, `night` on the Spider, no `BackHandler` on `next`, S7 closes the sheet on a pick, and
  `priorRuns` counts completed runs.
- **Hooks order and React Compiler.** All three full screens call every hook before their early
  returns, and the render-phase latches (`askedAtStart`, `start`, `entered`, `finished`) are
  conditional `setState`s, not refs read in render. Each early return renders the same
  `FullScreenFrame` at the root, so the frame and its night hold are not remounted when the data
  arrives.
- **Once only.** `LetterWrite.onDone`, `ProgramMoment.onContinue` and `LetterReturn.onContinue` each
  go through a `handed` ref. A seal's failure is matched to its own run (`run.current`), so a late
  rejection cannot drag a newer seal back. `fail` is registered before `finish`'s await, so a failed
  write always reaches `fail` first. The seal's `go`, a tap and the Reduce Motion hold can all call
  `finish`, and only one hands back. `markOpened`'s promise is kept, Continue retries it once, and a
  second rejection shows the notice.
- **A start pressed twice.** `Button` ignores presses while `loading`. A second `enrol` would plan
  `existing` and write nothing, which earlier reviews (08) also accepted.
- **Failed background refetch.** The moment reads `loop.status` (an error only with no data),
  `programs.data` and `config.data`. The next-program screen reads `programs.isLoading`, the offer's
  `status` (A4, an error only with no cached data) and `loop.status`. Neither screen unmounts when a
  refetch fails while data is cached. The next-program screen always passes a state, so the offer never
  drops to `loading` while a start lands.
- **Motion rules.** Each scene runs on one `useClip`, can be skipped after the 400 ms guard, and has
  a Reduce Motion form. The seal cross-fades, fires `thud` as a peak and holds for 1600 ms. The moment
  is at rest, with no confetti, and fires `triumph`. The opening cross-fades. Overshoot appears only on
  things that land: the tick dots, the graph, the envelope and the note. The confetti canvas unmounts
  with `playing`. Timers and listeners are cleaned up (the hold, the keyboard listener,
  `cancelTriumph`, and useClip's own timer).
- **Privacy.** The letter's text appears in no `track` payload (`letter_sealed`, `letter_opened`
  carry none), in no log, and in no notification or share path. It is a screen-reader label only on
  the opened card, which is the point of the card.
- **Copy.** No user-facing literal: every line comes from `useCopy()` or the six gap keys, each with
  a draft and a proposed CMS home.

## Spec compliance: the departures

Declared in "As built", each judged:

| Departure | Holds? |
| --- | --- |
| Field and counter in code points (review 6) | Yes |
| `chrome.continueCta` for the sealed hint; the moment's button on `programEnd.continueCta` | Yes (§0.1) |
| Graph `min(330, width, height − bonus row)` | Yes. 330 is kept as the cap |
| `ScoreDelta play` | Yes (Rulings §12) |
| Continue waits while loading | Yes (review 5), but see finding 1 for what "loading" covers |
| `useNextOffer` always given a state | Yes. The hook stays `loading` with an active run and no state (checked in `use-next-offer.ts` 38, 56) |
| Overline captured on entry; offer held while starting | Yes. Both stop the card or the head from re-dealing under the pan |
| Retry refetches every active query | Yes. See the builder's questions below |
| Segmented and Link wrapped inert | Holds for touch. Not for accessibility: finding 4 |
| No `BackHandler` on `next` | Yes (§0.2). See finding 5 for the gap it leaves |
| `priorRuns` = run in hand + history | Yes. `pickRun` keeps only completed runs in `history`, and the run in hand is completed on entry |
| Scenario `LETTER` from `FIXTURE_LETTER` | Yes |
| "Nothing left that fits" via `Scenario.edit` | Yes (§0.3 allows it) |

Not declared, all small:

- The seal's envelope and the opening's note land on springs that run to `go` (2600) and to `end`
  (960) and snap there. They do not run over the `envelope.ms` (520) and `note.ms` (560) legs the spec
  tables give. Both fields are dead (finding 7). The visible landing matches the spec, because the
  residual at the snap is under a pixel.
- The opening's "0 ms: the disc presses" is not drawn: the returned envelope arrives already pressed.
  The spec contradicts itself here (§5.2 check 6 requires `press: 1` on arrival), and the build follows
  the check. That is the right choice.

## Findings

### Critical

None.

### Important

| # | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- |
| 1 | `components/ending/program-moment.tsx` 68 to 70, 187 | `loading` means "not ready and nothing errored", not "a query is still pending". When the loop, programs and config have all settled but the scene still cannot be drawn, `loading` stays true for good: the Button holds its spinner, every press is ignored, the frame has no close, and the host swallows Android back. The user is stuck on a night screen. Three things cause it: the run's program is missing from `programs.data`, `loop.baseline` or `loop.scores` is null, or `runId` is in neither `run` nor `history`. | A program is unpublished or renamed out of the `revision` dataset while a user is on it. `deriveLoop` still reports `ready`, because `contentError` checks only the frozen sequence's length. The user does action 20 and the Feedback closes. The moment rises with a spinner that never ends, and the only way out is to kill the app. The event is still unacknowledged, so Today's "Choose your next program" (S1) opens the same screen again. | Separate pending from missing: `const pending = loop.status === "loading" \|\| programs.isPending \|\| config.isPending;` and `loading = pending && !ready`. Once everything has settled and `view` is still null, draw the not-ready ground with Continue live, as on `error`. Continue then acknowledges and goes on. Optionally, `ready` could fall back to `loop.program` when the program is missing, but Continue being live is what matters. |

### Minor

| # | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- |
| 2 | `components/ending/letter-return.tsx` 95 to 103 | Focus moves to the date line only on the `foot` cue. Under Reduce Motion (`play()` jumps to the end and fires only peaks, and there are none) and after a skip, `foot` never fires and `onEnd` moves no focus. The envelope button that held focus is now `accessibilityElementsHidden`. | VoiceOver with Reduce Motion on. The user activates "Open your letter". The envelope is hidden, focus is left on a hidden element, and nothing reads the date or the note. Spec §4.3 says "Opened: focus moves to the date line". | In `onEnd`, also `sendAccessibilityEvent(dateLine.current, "focus")`. Or move focus in the `phase === "open"` effect, guarded so it runs once. |
| 3 | `components/ending/letter-write.tsx` 125 to 129 | Under Reduce Motion, `clip.play()` fires the `seal` peak synchronously, inside the press handler. The sealed scene's `Pressable` is not mounted yet (phase is still `writing` in the committed tree), so `scene.current` is null and focus does not move. The ScrollView and foot that held focus become hidden. | VoiceOver with Reduce Motion on: Seal it. The announcement plays, but focus sits on the hidden Seal it button until `finish` hands back 1.75 s later. A double tap in that window does nothing. | Move the focus to an effect on `phase === "sealed"` (the `Pressable` is mounted by then). Keep the announcement in the cue. |
| 4 | `components/ending/next-program-region.tsx` 177, 229 to 230 | While a start is pending, the state control and "See other programs" are inert only through `pointerEvents="none"` and a dimmed opacity. They are not announced as disabled. The Link's `onPress` has no `pending` guard, and TalkBack's click action does not go through hit testing. This is the same gap as S2's finding 08 #3. | TalkBack: Start this program, then double tap "See other programs" while the enrol runs. The sheet opens over a region that is about to pan away. (`changeState` is guarded; the link is not.) | Guard the link: `onPress={() => { if (!pending) setSheet(true); }}`. Wrap both in a view that is `accessible`, carries their role and label, and sets `accessibilityState={{ disabled: pending \|\| loading }}`. Or ask F5 for a `disabled` on `Link` and `Segmented`. |
| 5 | `next-program-region.tsx` 141 to 158, with F4's `home-scene.tsx` 93 to 108 | The close icon is disabled while a start is pending, but Android back on `next` is the shell's `HomeBack`, which goes to Today regardless. If the start then fails, its notice and `haptics.warn()` land on a region that has left. | Android: Start this program, press back at once. The camera pans to Today. The enrol fails (offline). The user sees Today's rest state and is never told the start failed. Pressing "Choose your next program" again recovers, so nothing is lost. | Either S7 registers a `BackHandler` that only swallows while `pending` (a narrow exception to §0.2, declared), or F4's `planBack` asks the region for a hold. Report it to F4 either way. |
| 6 | `components/ending/letter-write.tsx` 153 against `hooks/use-letter.ts` 53 | The screen gates Seal it on `letterOk(text, letterLimit(sl.limit))`, clamped to 40..160. F4's `seal` re-checks against the raw CMS `limit`. Today the CMS holds 160, so they agree. | An editor sets `paywall.sealedLetter.limit` to 30. The field accepts 40 code points and Seal it is live at 35. `seal` throws `LetterError`, the scene cross-fades back with "Couldn't seal your letter", and the same happens on every retry. | Have the hook take the same `letterLimit` (an F4 fix: export or duplicate the clamp), or pass the limit into `seal`. Report it to F4. |
| 7 | `components/table/note-pose.ts` 118, 188; `ending/motion.ts` (`SEAL.envelope.ms`, `OPEN.note.ms`) | The envelope's landing spring runs to `go` and the note's spring to `end`, then each snaps to rest. `envelope.ms` is read nowhere, and `note.ms` only sets the 30% fade-in. Changing either number on the device pass does nothing to the landing. | Tuning on the device: someone sets `SEAL.envelope.ms` to 360 for a snappier landing. Nothing changes. | Rest the springs at `envelope.at + envelope.ms` and `note.at + note.ms`. Add a check case (pose at `at + ms` equals pose at `go`/`end`) so the tunable is real. Or delete the fields and say so in the shape's doc. |

## The builder's questions, judged

- **Retry refetches every active query.** Sound. S1 (`today-region.tsx:346`) and S2
  (`program-screen.tsx:192`) do the same. `offer.status === "error"` can come from the loop (the profile
  or runs), the programs, the config or a sequence. Refetching only the programs would leave three of
  those four failures unrecoverable. The cost is one round of refetches of whatever is mounted, and only
  on a press. Keep it.
- **The "nothing left that fits" fixture throws without program 7.** Acceptable. `programOf` throws
  inside `ScenarioView`'s `useState` initializer, and the capture screen has no error boundary, so a
  missing program 7 would take down the dev capture screen when that one scenario opens. It cannot
  affect the app. The lab's `revision` data has programs 1 to 8, so it holds today. If you want it
  robust, add `scenario.content` to check for program 7 and fall back to the last program id, or catch
  in `ScenarioView` and render a label. That is optional. Whether the ranking leaves nothing open for
  `strained` with programs 2 and 7 done can only be seen in the gallery.
- **The injected program-2 run has no completions.** Fine for that still. It is about the empty
  state, and no graph is drawn on it.
- **The deletions and rewrites under `components/table/`.** They were S7's to make. §4.1 gives S7
  `note-pose.ts`, `seal-view.ts`, `question-card.tsx`, `confetti.tsx` and `program-pose.ts`.
  Amendments §3.4 and §12 say `question-card.tsx` is deleted cleanly. Nothing imports any removed name
  (see "What holds"). `EnvelopePose` is unchanged for F5's `Envelope`. `seal-view.ts` is unchanged, and
  only its check's fixture moved. `Confetti` has one caller, the moment. The frozen
  `constants/motion.ts` and `motion-rounds.ts` are untouched, as review row 1 asked.
- **Prettier.** Not a finding. Lint is the bar, and it is clean.
- **`npm install` by mistake.** No trace in this diff: `package.json` and `bun.lock` are unchanged.
  The stray `node_modules` changes were in the `v1-ending` worktree, not here.
- **`fix(ending)` as a scope.** Fine. It is a fix, and the scope is right.

## Could not verify without a device or the hosted project

- The seal's weight: the 70 ms hit-stop with `thud`, the 3 px dip and its release, and the keyboard
  going down while the card folds. The moment's four ticks, and `triumph` against the bonus landing.
- 54 confetti pieces (108 derived values a frame) on the lowest device. 27 is one constant away.
- The night ground and the light status bar rising over Today, and the night held across the
  moment-to-letter handover (the host keeps the moment's layer until the letter's has entered).
  `FullScreenFrame` paints the ground `Colors[scheme].navy`. If the dark navy differs, "identical in
  both themes" (§4.2) is the frame's to settle, not S7's.
- The controlled `TextInput` cutting by code points: caret jumps at the limit, and IME composition
  (Japanese, Chinese) with a controlled value. The card's end scrolling above the keyboard on a small
  phone.
- The envelope's press target under `scale: 1.3` (the transform scales the hit area on iOS; check
  Android). Paper light values on night in dark mode.
- What VoiceOver and TalkBack actually read when the moment both focuses the title and announces
  title, stats and graph at mount: an announcement can be cut off by the focus change.
- The `program_complete` acknowledgement and the profile writes against the hosted project. RLS on
  `acknowledgeEvents` and `updateProfile` for the letter columns.
- Every gallery still. They were type-checked and never drawn. In particular, "nothing left that fits"
  depends on the hosted ranking, and "it feels better now" on `finished` defaulting to program 2,
  strained (it does, in `fixtures.ts`).

---

## Re-review of fix round 1

Fix diff `9a2f76f..8d81d63`, merged as `f3f2c84` (7 fix commits and the "As built" note; 10 files). I read
it against the seven findings above and against the code it relies on: `use-clip.ts`, `BackHandler`'s
last-registered-wins order, S2's `components/program/text-action.tsx`, and the imports of
`components/ending/rules.ts`. Checks on the merged tree: typecheck 0, lint 0, `npm run check` 810 pass.

Spec compliance: pass
Quality: approved

| # | Verdict | What I checked |
| --- | --- | --- |
| 1 | fixed | `momentShows` (`rules.ts`) returns `scene` only when every input is there. It returns `ground` on a loop error, checked first, so an error while another query is still pending still leaves Continue live. It returns `waiting` only while the loop is `loading` or programs or config `isPending`. In every other case it returns `ground`. `program-moment.tsx` now uses `waiting` alone as `loading`. **Every settled-but-undrawable case has a way on:** a missing program, a null baseline or scores, an unknown run, or missing dimensions all give `ground`, and there the not-ready branch draws Continue live with no spinner. It acknowledges if the event is in `pending` and hands back. **No flash while merely pending:** `useLoop` cannot be `ready` until programs and config have data (both are in `needed`). So while any of the three is pending the answer is `waiting`, and `ground` appears only once everything has settled. A failed background refetch with cached data leaves `isPending` false and `loop.status` ready, so the scene stays. The four new check cases cover each branch. |
| 2 | fixed | Focus now moves to the date line from an effect gated on `phase === "open"`, behind a once-ref. `onEnd` sets that phase on the normal end, a skip and Reduce Motion's fade. A letter already opened sets it in the render-phase capture. The date line is mounted and no longer hidden in that phase. Focus now lands at 960 ms rather than 860 on the played path, which is harmless. |
| 3 | fixed | The focus call moved to an effect on `phase === "sealed"`. The scene's `Pressable` renders whenever the phase is not `writing`, so it is mounted when the effect runs. This holds under Reduce Motion, where the `seal` peak fires inside `play()`, and on the played path at 1000 ms. The announcement stays on the cue. |
| 4 | fixed | "See other programs" is now `TextAction` with `disabled={pending}` (`accessibilityState` disabled, `Pressable` disabled), and its press is also guarded by `pending`, so TalkBack's click cannot open the sheet. While inert, the state control's wrapper is one accessible element (role radiogroup, label "question, answer", disabled), and `changeState` still guards `pending`. See new minor N1 on where `TextAction` comes from. |
| 5 | fixed | A `BackHandler` returning true is added only while `pending`. It is added after `HomeBack`'s, and RN calls the last-added listener first, so it wins. It is removed by the effect cleanup when `pending` turns false, which `finally` does on success and on failure, and on unmount. The `next` region unmounts once the camera has left. `home-scene.tsx` is untouched. See N2 for the one path where it stays. |
| 6 | fixed | `use-letter.ts` `seal` checks `letterOk(text, letterLimit(cms))`, the same clamp the screen gates on. **No cycle, no UI pulled in:** `components/ending/rules.ts` has only `import type` statements (`@/types/domain`, the Sanity `Program` type, the Supabase `MilestoneEvent` type), so the hook gets one pure function and nothing at runtime. Nothing in `rules.ts` imports a hook, so there is no cycle with `letter-write.tsx`, which imports both. A hook (F4's) now depends on a slice's folder, which reverses the usual direction. It is declared as a foreign edit, and the builder's suggestion stands: in wave 4, move `letterLimit` next to `letterOk` in `utils/loop/paywall.ts` and have both import it from there. |
| 7 | fixed | Each spring now rests at `at + ms`: the envelope at 820 and the note at 860. **No visible jump.** The bounce spring (damping 16, stiffness 200, ζ ≈ 0.57, decay 8/s) has at most about 1.9% left at 520 ms and about 1.4% at 560 ms, after the 1/√(1−ζ²) factor. For the envelope that is ≤ 0.65 px in y, ≤ 0.002 in scale and ≤ 0.1° in turn. For the note it is ≤ 0.65 px in y and ≤ 0.008 in scale (about 1.3 px per side on a card some 320 px wide) at 860 ms, on the same frame Continue's label cross-fades in. That is sub-pixel to barely a pixel, so it stays on the device-pass list and is not a defect. Both legs still end before their scenes' clamps (820 < 2600, 860 < 960), so check 7's "at rest at `end`" still holds. The two new check cases fail if `ms` is ignored. |

### New in the code this diff touches

No critical or important defects.

| # | Severity | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| N1 | minor | `components/ending/next-program-region.tsx` 4 (`import { TextAction } from "@/components/program/text-action"`) | `TextAction` is S2's local part, not a contract file (Arch §6.6). §4.1 lets a slice import only another slice's contract files, and this import is not declared in "As built". S7 is its only importer outside `components/program/`. | S2 restyles or renames `TextAction` for its own screen (for example, drops `quiet`). S7's foot changes or breaks without S2 knowing it has a consumer. | Declare it in "As built" as a cross-slice import for wave 4 to promote, along with `disabled` on F5's `Link`, which is the real fix. Alternatively keep a local copy in `components/ending/`. |
| N2 | minor (a suspicion) | `next-program-region.tsx` 118 to 126 | The swallow lasts as long as `pending`. `enrolProgram` chains several fetches with no timeout. If one stalls (a captive portal, a half-open socket), back stays swallowed and the close icon stays disabled until the request settles. Before the fix, back was the only way out. | A stalled network on Start this program. The button spins, the close is disabled and back does nothing, so the user must wait for the OS socket timeout or kill the app. | Cap the hold: swallow back only for a bounded time (for example the nav's 10 s hold), or let back through once the start has been pending that long. On a release while still pending, keep `starting`, so a late failure lands with the shell's usual handling. Wave 4 can also give `enrolProgram` a timeout. |

Not a defect: the inert control's label joins the question and the answer with a literal `", "`.
That is punctuation, not copy, so it is acceptable under Arch §3.5.
