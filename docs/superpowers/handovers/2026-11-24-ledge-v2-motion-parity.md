---
name: ledge-v2-motion-parity-handover
description: Handover for matching the app's Table motion (table-flow, mark-done-commit, celebrate-action) to the DS effects page on Android. Read when picking up Ledge v2 device tuning, comparing app motion to the DS, or recording slowed-down device/emulator captures.
---

# Ledge v2 — motion parity with the DS (handover, 2026-11-24)

Branch `feat/ledge-v2`. **Nothing below is committed** — see "Changed files". Lint, typecheck and
`npm run check` are clean (224/0) as of the end of this session.

The goal: the app's motion on Android should match the DS effects page
(`docs/design/ledge/effects.html`, hosted at good-partner-ds.vercel.app/effects), especially the
**full `table-flow` card** (Transitions), `deal-in`, `mark-done-commit` and `celebrate-action`.
The owner tests on a physical Android phone (Samsung, 1080×2340, 360 dp wide, **system font scale
1.15** — text is ~25% larger relative to the screen than the DS's 390 px phone; keep that in mind
before calling anything "too big").

## How to compare (the method that worked)

Describing motion in words failed; **frame-matched sheets** worked. Tooling is in
`good-partner/scripts/motion/` (Python needs Pillow; tesseract and ffmpeg via Homebrew):

1. **Reference frames, deterministic.** `node scripts/motion/ref-capture.mjs <outDir> <seg1|flow|commit>`
   drives the DS page in headless Chrome with `requestAnimationFrame`, `performance.now` and
   `setTimeout` replaced by a virtual clock, and screenshots the `table-flow` phone every 20 ms of
   animation time (`..._t0140.png`). `seg1` = Q1→Q2→results, `flow` = through to Today, `commit` =
   flow + Mark as done (stamp, toss, cascade). The DS clips are seeked Web Animations, so this is exact.
2. **App frames with their own clock burned in.** In a dev build, the chip left of the "UI" chip
   (`src/components/dev/time-scale.tsx`) cycles **1× → ¼× → ⅒×**; while slowed it shows `t NNN`,
   the clock of the clip that ran last (`useClip` writes `DEV_CLIP_T`). It slows Reanimated's own
   clock on the UI runtime, so clips, `withTiming` and `withSpring` all slow together; JS timers
   (`setTimeout`, e.g. the 350 ms auto-advance) do not.
3. Record: `adb shell screenrecord --time-limit 180 /sdcard/x.mp4` (3-minute cap — record moves in
   short takes), stop with `adb shell pkill -INT screenrecord`, `adb pull`.
4. `python3 scripts/motion/clipt.py x.mp4 <start_s> <dur_s> <dir> 25` extracts frames and OCRs the
   `t` readout (crop box is for a **1080-wide** phone; adjust for other sizes). OCR sometimes doubles
   a trailing 0 (`5320` for `532`); `cmp.py` corrects it.
5. `python3 scripts/motion/cmp.py out.png "<refdir>/*q1-to-q2" <dir> <dir>.txt 0,140,200,...`
   builds REF-over-APP rows at the same clip times. `sheet.py` makes any labelled contact sheet.
6. **Find where things move** in a long take:
   `ffmpeg -i x.mp4 -vf "scale=180:-1,select='gt(scene,0.004)',showinfo" -f null - 2>&1 | grep pts_time`.

Smoothness (dropped frames) must be judged on a **release** build; dev builds drop frames on their
own. Placement and order are fine to judge in dev at ¼×.

### Without the owner: emulator + UI gallery

- AVD `Pixel_8_Pro` (1344×2992, 448 dp) has a dev-client build from 2026-11-24 05:56; it loads
  current JS from Metro: `emulator -avd Pixel_8_Pro`, `adb reverse tcp:8081 tcp:8081`, then
  `adb shell am start -a android.intent.action.VIEW -d "goodpartner://expo-development-client/?url=http%3A%2F%2F10.0.2.2%3A8081" com.goodpartner.app`.
  Rebuild with `npx expo run:android` if native code has changed.
- The dev **UI gallery** (chip "UI", top right) has the moments as scenarios, no account needed:
  `today.commit-ok` (Mark as done · write resolves 700 ms), `commit-slow`, `commit-fail`,
  `celebration.action`, `celebration.action-more`, week/program live variants, and every
  onboarding step. Taps: `scripts/motion/emu.sh tap X Y` (dp on a 448×997 screenshot,
  `emu.sh shot name`), or `tap.py SERIAL "text" --scroll N` (uiautomator — **fails on animated
  screens** such as welcome: "could not get idle state"; use coordinates there).
  `commit-run.sh` records a Mark as done in the open `commit-ok` scenario and prints the
  `[cascade-geom]` log.
- Limits: the gallery doesn't render the ¼× chip, the emulator's `screenrecord` falls back to
  720×1280 and is choppy (timing unusable), and the app gets killed under memory pressure. Use it
  for **geometry and logs**; use the phone (owner, ¼×) for timing.

## Done this session

Owner decisions are marked ★.

**Crashes / breakage**
- Results screen crashed on Android (`TypeError: undefined is not a function` in
  `nativeStyleMapping`): react-native-css 3.0.7 (and 3.1.0-rc.1) breaks any **TextInput** with a
  `text-left/right/center` class. Alignment is now inline (`score-rows.tsx`). Don't put `text-*`
  alignment classes on a TextInput.
- Results count-up snapped back to **0** after landing (a re-render hands an animated TextInput
  its first text back): finished rows now render plain text (`score-rows.tsx`).
- Card **flip blanked the screen** (verified fixed on device): Android judges `backfaceVisibility`
  from a view's own rotation, so the pre-turned back never drew. Faces now swap by opacity only;
  the back's "why" is body type (the 22 px `whyline` is for one-line whys; CMS rationales are
  ~250 chars and made the card huge) — `dealt-card.tsx`.
- **The whole table blinked on the first commit** (fixed, not yet re-verified): day 1's first kept
  day started the kept-day titles query with nothing to show → Today counted as loading → skeleton
  swap → fade back. Titles now only hold Today's *first* arrival (`today-controller.ts`, `arrived`).

**table-flow**
- `ScreenShell`: a ScrollView clips, so dealt cards only appeared below the quiz bar. While a card
  moves (`!useStepSettled()` or `flying`), the ScrollView is `overflow: visible`; the layout never
  changes (an earlier version moved the HUD padding in and out and made content jump — removed).
- Deck z-order matches the DS (`.deck` z 3 over `.body`): the drawn card comes from under the stack.
- Deck never sits higher than the DS's (`deck.tsx`, `deckTop`): a 28 dp status bar had lifted it
  24 dp off-screen and hidden the first ~50 ms of every draw.
- Question cards have the DS `.cshadow` (rest 0.16; lifts and fades with draws and throws) —
  `question-card.tsx`.
- ★ **Quiz deal is deliberately quicker than `QDEAL`** (owner: the landing jiggle was tedious over
  15+ cards): draw at 100, wind 50, flight 300, arc 24, no press/squash/rock; lands at 450 ms
  (`Motion.table.draw`). The day's `deal-in` keeps the full landing. Verified on device.
- **Results are drawn from the deck as one card** (`step-transition.ts`: last question → scores is
  a `deck` move; `results-step.tsx` scores in a `QuestionCard` with the quiz deck). Bars start
  420 ms after the landing (`Motion.reveal.barsAt` 870, `washAt` 1470). Verified on device.
- **Low-score tokens flew a screen to the left**: the wizard backed the pan offset out of a slot
  measurement that never included it. **`measureInWindow` does not see Reanimated UI-thread
  transforms** on this stack (pans, camera) — don't correct for them. Verified: tokens now cross to
  the program card. *(Superseded 2026-11-25: it sees them as of the last React commit, so the
  result was racy; see `ScopeFrame` below.)*
- ★ **"Choose this program" commits**: it (and the "Or start with" row) skip the overview to
  account → paywall → bridge; "Preview" opens the overview (`onCommit` in `step-types.ts`,
  `handleNext(pastOverview)` in `wizard.tsx`).
- **Program card shelved into the deck** (`toBridge`): flies to the deck corner, shrinking, turning
  to 9°, crossfading to its back (`carry.tsx`: `turn`, `back`, `toRect`, `useCarryOut`, slot `style`,
  `*/name` hidden key). Starts **on the press** to a computed deck box (`useDeckRect`), camera follows
  60 ms later (`Motion.table.shelve`); a guard stops a double press skipping a step. Back reverses it
  (wizard effect). Account, paywall and bridge show the program's deck (`program-deck.tsx`,
  `PROGRAM_SLOT`). First version verified on device; the press-time version is not.
- **One deck held still** in pans between account / paywall / bridge (`deckHeld` in `StepMotion`;
  wizard draws one `Deck` over the layers; `ScreenShell` hides the steps' own). Not yet verified.
- Bridge: "Why this one" moved below the dealt card, so day 1 is dealt into view. Verified.

## Done 2026-11-25 (emulator-verified; not yet on the phone)

- **Results card sat ~20 dp higher than the question cards.** The HUD's top row was
  `min-h-[44px]` *including* its padding, so a row with only the bar (or nothing) was 20 dp
  shorter than one with the 44 dp back icon, and the scores dropped the row entirely. Now every
  paper step keeps a 64 dp row (`onboarding-scene.tsx`), so the card lands in the questions' slot
  (measured: question 108, results 108). Same fix stops the **bridge content jumping ~50 dp up on
  Commit** (it hid the back icon → the row collapsed) and sign-up's pending state.
- **Quiz bar leaves like the DS**: `barLeaves` HUD flag; `QuizBar leaving` fades and lifts 14 px over
  260 ms from 420 ms (`Motion.table.barLeave`).
- **Tokens flew to the wrong place** (the user's "badges not animating"). Root cause:
  **`measureInWindow` sees a Reanimated transform as it stood at the last React commit** — racy:
  the back pan measured the scores slots at x = −406 (the pan's first frame), my first forward take
  landed ~300 dp right (a partial offset), and `Rise`'s initial +12 made them land low then jump.
  Fix: `StepLayer` registers a `ScopeFrame` (the moving layer + an untransformed twin box); a carry
  measures the slot and both boxes in one pass and places the slot by its offset in the layer
  (`carry.tsx` `inFrame`). Verified: both ends measure exactly at rest, forward and back.
  The old note "measureInWindow does not see UI-thread transforms" is wrong — it sees stale ones.
- **Every token of the program card travels**, not only the two lowest: a match not built on the
  two lowest (verified: lowest Expression + Presence, program Presence + Initiative) now carries
  both of its tokens from their own rows.
- **Content no longer rises during pans** (old #3): `RiseSettled` — a `Rise` mounted in a step
  arriving by pan starts in place.
- **Deck landing pop** (old #6): the program deck drops in from (−6, 8) on `spring.pop` when the
  shelved card lands (`CarrySlot onShow` → `Deck`).
- **Today skeleton on the day-1 hand-off**: Today waited for the new enrolment's completions, which
  were never cached → skeleton under the pan, fade-in after. `handleComplete` now prefetches them
  alongside the progress invalidations. Verified: Today arrives drawn. Costs at most one extra
  round trip, in parallel, before the pan.
- Cascade on a real day-1 commit measured correctly on the emulator (tile 1 at its place); the
  `[cascade-geom]` log stays for a phone take.

## Outstanding (in priority order)

1. **Verify on the phone** (¼×, `t` readout): press-time shelving and its lag; the held deck through
   login; token landing (it landed low then jumped — that was the old ScrollView padding switch, now
   gone); the day-1 commit no longer blinks; **the cascade burst position**.
2. **Cascade burst in the top-left corner** (phone, real day-1 commit; `celebration.*`/`commit-ok`
   in the gallery measure correctly — tile at its true place). Likely the same root cause as the
   blink: the cascade measured its root while Today was cross-fading back from the skeleton. A dev
   log prints `[cascade-geom]` (origin, tile, plaque) in `cascade.tsx` `start()` — read it with
   `adb logcat | grep cascade-geom` on a real day-1 commit; remove the log once settled.
3. ~~**Content rises during pans**~~ (done 2026-11-25) (`Rise` runs on mount, so the incoming screen fades and slides
   while the camera moves; the DS's regions are already on the table). Likely: hold `Rise` until the
   step settles, or skip it when arriving by pan.
4. **Footer vanishes during pans** (the DS keeps it and relabels it, e.g. "Choose this program" at
   200 ms). Scores → program: by design in the app (the program step has no footer; the choice is
   the card's own button). Owner call whether to follow the DS.
5. ~~**Quiz bar**~~ (done 2026-11-25) disappears instantly on results; the DS fades it and lifts it 14 px over 260 ms from 420 ms.
6. ~~**Deck landing pop**~~ (done 2026-11-25) when the shelved card lands (DS: `spring-pop` from (−6, 8)); `Deck` has a
   `give` prop that could be reused.
7. **Commit**: the tile turns mint only when the cascade starts (DS: on the landing, pressing in to
   0.86 and releasing on `spring-pop`). The toss looked "stretched" on the phone — the pose maths
   matches the DS; the Today card at font scale 1.15 is taller than the viewport, so its bottom
   emerges from behind the footer as it lifts. A layout/size question, not motion.
8. **Hand-off to Today** dropped to ~3 frames in 600 ms in a dev build (Today + tab bar mount during
   the pan). Judge on a **release build** (`eas build --profile production-apk`) before optimising.
9. Other flows not yet compared: `celebrate-week`, `celebrate-program`, tab pans, `deal-in` on a new day.

**Owner questions still open**
- Program matching (seen again 2026-11-25: bridge says "Expression was your lowest score… Showing
  up fully opens on it" over a Presence card): a best match not built on the user's two lowest (e.g. lowest Initiative +
  Curiosity, matched program Presence + Initiative) means only one token can travel and the subtitle
  ("Built around Initiative and Curiosity, your two lowest") contradicts the card. The DS's best match
  is always built on the two lowest. Matching/copy, not motion.
- Day-1 commit waits ~250 ms on the write before handing off; the DS pans at once. Optimistic + roll
  back on failure is a product call.
- Whether to cap font scaling (currently respected; 1.15 makes cards much taller than the DS).

## Changed files (uncommitted)

```
src/app/index.tsx                                  dev ¼× chip mounted
src/components/dev/time-scale.tsx            (new) slow-mo + clip clock readout
src/components/stage/use-clip.ts                   writes DEV_CLIP_T in __DEV__
src/components/stage/carry.tsx                     turn/back/toRect, useCarryOut, slot style, */name
src/components/table/deck.tsx                      slot, PROGRAM_SLOT, deckTop/useDeckRect
src/components/table/program-deck.tsx        (new) the program's deck after Choose
src/components/table/question-card.tsx             ground shadow
src/components/table/cascade.tsx                   [cascade-geom] dev log (temporary)
src/components/ui/dealt-card.tsx                   flip fix, body-size why
src/components/ui/score-rows.tsx                   TextInput crash fix, count-up reset fix
src/components/onboarding/screen-shell.tsx         overflow while moving, deck z/hold
src/components/onboarding/step-motion.tsx          deckHeld
src/components/onboarding/step-transition.ts(+check) scores drawn from the deck
src/components/onboarding/step-types.ts            onCommit
src/components/onboarding/wizard.tsx               commit path, token fix, back shelve, held deck
src/components/onboarding/steps/results-step.tsx   scores card, hero slot, Choose shelves on press
src/components/onboarding/steps/bridge-step.tsx    flying, deck slot, insight below the card
src/components/onboarding/steps/{account-creation,paywall}-step.tsx  program deck
src/components/scenes/home/today-region.tsx        flying for deal-in
src/components/scenes/home/today-controller.ts     no skeleton swap after first arrival
src/constants/motion.ts                            draw, shelve, reveal, barLeave, deck.land
src/components/animation.tsx                       RiseSettled
src/components/ui/quiz-bar.tsx                     leaving
src/components/onboarding/step-hud.tsx             barLeaves
src/components/scenes/onboarding-scene.tsx         constant 64 dp top row, leaving bar
scripts/motion/*                             (new) comparison tooling (above)
```
