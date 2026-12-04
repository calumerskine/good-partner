---
name: v1-revision-feedback-round-3
description: Round 3 of feedback on the v1 revision lab (pulled 2026-12-04 13:30 UTC). Five notes pinned by Valentin on build dpl_EtUobC1FnjFm3Lwaha6e3FGugbPP, the one that carries round 2: one-tap answers in the quiz, the pinned button on Done, a real celebration for Did it, tomorrow's card as one line, and a gentler soft offer. Read before changing the quiz's advance, Today's Done state, the Feedback sheet's timing, the soft offer, or when replying to or resolving the five threads listed here.
---

# v1 revision lab: feedback round 3

Pulled 2026-12-04 13:30 UTC (`docs/lab-feedback/v1-revision/digest.md`). Five new threads, all
Valentin's, all made on 2026-12-03 on build `dpl_EtUobC1FnjFm3Lwaha6e3FGugbPP`. No reopened thread
and no new reply from him on an older one: his five round 2 answers are already in round 2, and
the sixth (which browser showed the mirrored card, `c_64b2959e4a`) is still not answered.

No sign-off exists. No media was sent outside the pipeline: `docs/lab-feedback/v1-revision/media/`
still holds only round 2's drawing.

**Is any note about a build that has since changed?** No. The build id is the deployment that
carried round 2 (commit `e815997`, deployed 2026-12-02; the commit after it, `12d6814`, only
touched docs). That mapping is read from the handover and the dates, not looked up in Vercel. All
five notes are about the lab as it stands in this worktree, and each was checked against it by
rendering the section (the `after`, `states`, `ob-quiz` and `offer` sections, headless Chrome).

This file is the spec for the lab round. Each change moves to the app in the phase that owns its
screen (design §15).

One question went back to him (on `c_351c312ade`). Nothing else waits on him: every other change
is decided here, and each decision is marked reversible.

## The round at a glance

| Id | Where | His words, in short | Kind | Decision | Detail |
| --- | --- | --- | --- | --- | --- |
| `c_cc366a869f` | Questions, on the line "No auto-advance. The build moved on 350 ms after a tap..." | "I kind of liked the one tap validation, I thought it was nice and smooth" | Rule | Bring the one-tap move-on back, as in the 26 November build: a pick goes on after 350 ms. Continue stays in the foot. Not with a screen reader on | §1 |
| `c_86b9160025` | `today.done`, on "One more today / Add a note" | The pinned button sat in front of the "39 → 40" card and hid it. Show it when scrolled to the bottom, not always | Look | On Done only, the buttons leave the foot and sit at the end of the page. Short page: they rest at the bottom of the screen. Long page: they follow the content | §2 |
| `c_f51cd577c1` | `sheet.feedback · feeling` | The completion celebration is almost nonexistent, replaced at once by the Feedback. Anything more celebratory? | Look | Yes. A 1.2 s beat on Today before the Feedback rises: the stamp lands with weight, a ring and a burst, the tile fills, the line arrives. Tap skips. The second action of a day gets a short form | §3 |
| `c_351c312ade` | `today.done · with a note`, on tomorrow's card | The card repeats what is at the top. Two ways: a plain "Next · tomorrow at 9:00" on the background, centred and tappable; or a dotted "loading" state of the next action's card | Look | His first way. A centred line, no card, no stage, no meta row. The time still opens the morning time. **Asked** whether to drop "Together / On your own" and the next stage's preview, which his Today spec put on that card | §4 |
| `c_fc1cda64c2` | The paywall, on the section's lead paragraph | "Paywall appears a bit too abruptly after first action is completed" | Rule | The soft offer waits: 8 s on the Done card after the Feedback closes (was 2.6 s), restarting on any touch, and it rises from the foot over a dimmed Today instead of cutting in | §5 |

Kinds: Rule 2, Look 3, Copy 0, Question 0, Not this lab 0. Nothing is declined.

---

## 1. One tap on a question

His note is on the lab's own sentence, "No auto-advance. The build moved on 350 ms after a tap.
Now an answer can be changed before Continue." He says he liked the one tap and found it smooth.
He asks for nothing in words, and the sentence he pinned it to is a call the lab made, not his
(design §7 step 4: "the 350 ms auto-advance goes"). Read as the preference of the owner, it is a
decision to bring the one tap back. The mis-tap cost is small: Back returns to the question with
its answer showing.

**Decided (reversible):** the 26 November build's behaviour, unchanged.

- A tap on an answer selects it and, 350 ms later, goes on to the next question. The picked row
  shows selected during that 350 ms, so the user sees what was taken.
- Continue stays in the foot as it is on every question: disabled until a pick, live after one. It
  is the way on when a question already has an answer (after Back), and the only way on with a
  screen reader or Switch Control on, where **nothing advances by itself**.
- It applies to all 13, the blind spot included (its next step is the free text). It does not
  apply to Setup, the intro or the free text, which are not single picks.
- Back, then a different answer: it selects and goes on again after 350 ms. Back, then Continue
  with the answer left alone: goes on at once.
- The swap between questions stays the short cross-slide the lab has (it is seen thirteen times in
  a row; FB Open "Animation"). The count ("10 left") drops when the question is answered, as now.
- The lab has no screen reader, so it always advances. The rule is written so the app can switch it
  off (`quizAdvances`, below).

Lands in:

- `v1-revision-onboarding.js`: `obAnswer` schedules `go(o, o.i + 1)` through `later(350, ...)`,
  once, cancelled if the user presses Back or Continue first. The panel's "What changed" bullet
  "**No auto-advance.**..." in `v1-revision-lab.js` (section `ob-quiz`, line ~916) becomes "**One tap
  moves on.** A pick goes on after 350 ms, as in the 26 November build. Continue and Back are
  still there to change an answer."
- `v1-revision-loop.js`: `quizAdvances({ step, screenReader })`: true for the 13 single-pick
  questions, false for any other step and false when `screenReader` is true. Check: the three
  cases, and that the free text and Setup never advance by themselves.
- Smoke run: answer a question and `wait()`: the step is the next one. Press Back and Continue
  inside the 350 ms: the step moves once, not twice.
- Design §7 step 4 is rewritten to match (the "350 ms auto-advance goes" half of the sentence).
  The stills `question · no answer yet`, `question · answered` are unchanged: a still shows the
  rest state.
- Add a line to the lab's "For Valentin" section: "The one tap is back."

## 2. Done: the buttons follow the page

His report: after finishing an action the green card was bigger (a longer celebration line; the
one he met wraps to two lines), and the main button sat in front of the "39 → 40" card, hiding
it. He asks for the button to appear when the screen is scrolled to the bottom, not always.

**What the lab does.** The phone's body scrolls and the foot is pinned under it. On the live
phone (844 px, with the tab bar) the body area is about 580 px; Done's header, card and score
strip together are taller than that, so the strip, which is the reward, sits at or below the
fold with the buttons pinned right under the card. I could not reproduce the exact overlap he saw
(unverified: a live phone in a specific scroll position), but the geometry explains why the
reward is hidden and a taller card makes it worse.

**Decided (reversible):** his idea, done as "at the end of the page" rather than "hidden until
the bottom", because a button that appears from nowhere has no cue to scroll for.

- **Done only.** In the Done state the foot is empty. "One more today" and "Add a note" move into
  the body, after tomorrow's line (§4), as its last block. The notice ("That's what days off
  are for" and its kin) moves with them, above the button.
- **Short page:** the block rests at the bottom of the screen (`margin-top: auto` in the body's
  column), so a Done page that fits looks as it does now.
- **Long page** (a long line, the stage moment's full graph, a note): the block follows the
  content, so the score strip is read first and the button is met after it. Scrolling to the
  bottom shows it.
- The tab bar stays pinned: it is the app's, and it is not the thing he saw hide the card.
- Every other state keeps its pinned foot, the locked card included. Nothing else has content the
  button covers.
- A screen reader reads the page in order, so the button is after the reward.

This breaks "The main button is pinned in the phone's foot" in the handover's design calls, and
`docs/design-system.md`'s "Pinned CTAs" (a screen's main action goes in `Screen`'s `footer`, and
Today routes through it). It is a deliberate exception for Done. In the app, Done's main action
goes inside the scroll content, with no `footer`. Both documents get the exception when built.

Lands in:

- `todayBody` in `v1-revision-lab.js`, the `v.kind === "done"` branch: return the buttons in `body`
  inside a block `<div class="r1tail">` and an empty `foot`. `.r1tail { margin-top: auto; display:
  flex; flex-direction: column; gap: 8px; padding-top: 8px; }` in the "v1 revision" section of
  `ledge.css`. `.r1phone .body` is already a column with `flex: 1`, so `margin-top: auto` works.
- A still of a short Done (`today.done`) now has no foot rule above its button, as the foot is
  gone. A still of the stage end (`today.done · stage end`) shows the tail after the graph.
- Check in the smoke run: the Done state's `foot` is empty and its body ends with the tail.
- Design §8.1 (layout) and the Today spec's "one main button pinned" line get the exception.

His note also touches the thread `c_cf162c5d18` ("Love this" on `today.done`): the Done card, the
score strip and the note are unchanged. What moves is the foot, tomorrow's block (§4) and the
timing in front of it (§3).

## 3. Did it: a celebration

His note is on `sheet.feedback · feeling`, the still where the Feedback sits over the Done card.
It says the completion celebration is almost nonexistent, "instantly replaced by this feedback
popup".

**He is right, and the cause is a number.** The stamp is 380 ms (`.donecard.fx-stamp`) and the
Feedback sheet rises on a 420 ms delay (`.r1sheet.late`, `v1-revision-lab.css`). The card stamps
under a sheet that arrives as the stamp ends, and the celebration line, the thing FB 14 asks to
change daily, is under the sheet. Design §8.3 moved the reward onto Today itself ("Once a day is
a moment that earns its show, and it now plays where the user already is") and the show was then
built as only the stamp.

**Decided (reversible):** a short, skippable beat on Today, before the Feedback. It follows the
design system's daily-celebration rule ("Frequency sets volume: the daily one is short and
skippable", at most 1.5 s to settled, tap anywhere skips, Reduce Motion shows the end state at
once) and the ledge style port's `mark-done-commit` (press, slam, hit-stop, ring).

| t (ms) | Beat | Haptic |
| --- | --- | --- |
| 0 | Did it presses in. The card lifts a hair (scale 1.02, 90 ms) | `press` |
| 110 | The card slams flat and turns mint, with the stamp's squash (the existing `stamp`, now starting here). The page holds 70 ms (hit-stop) and dips 3 px | `thud` |
| 180 | The check drops into the stamp ring (the existing `dropIn`) | none |
| 260 | A ring in mint spreads once from the stamp ring (420 ms, fading) and **a burst of 24 pieces** leaves it: each on its own angle flies 80 to 180 px in 420 ms (ease out), then drops about 60 px and fades by 1100 ms | `success` |
| 340 | The header's tile for this action turns mint with its tick (the existing `just` pop) | `tap` |
| 560 | "Done for today" and the celebration line rise 12 px and fade in. The line is on the card now, where he can read it | none |
| 1200 | The Feedback sheet rises (`sheetUp`, 300 ms). The card is at rest behind it | none |

- **Settled at 1.2 s, the sheet fully up at 1.5 s.** A tap anywhere on the phone before 1.2 s
  ends the beat on the spot and raises the sheet at once (the daily rule: skippable).
- **The burst is not in dimension colours.** Dimension colour stays out of the daily flow. The
  pieces are mint (`--green-face`, `--green-ledge`), white and the accent (`--indigo-face`); mint
  is completion and the accent is the app's. The pieces are small rounded rectangles (the
  `.confetti i` shape at 6 by 10 px), above the card, never covering the buttons, and
  `pointer-events: none`.
- **Seen twice in a day** (One more today, then Did it again): the short form. The press, the
  slam, the tick and the tile, with no ring and no burst, and the Feedback rises at 600 ms. A
  motion repeated within a day is kept quick (the owner's own rule from the quiz cards).
- **After the Feedback closes** the second beat is unchanged: the score steps outward and
  "39 → 40" lands (`fx-step`), then at 5, 10 and 15 the full graph draws.
- **Reduce Motion:** the card is mint with its line, the tile is mint, no ring, no burst. The
  Feedback rises after 400 ms so the state is seen.
- **Action 20** is unchanged: its Done state is the program moment (design §12), which has its own
  show.
- **Two beats now, not one:** the stamp (this) and the score (round 2). They do not overlap: the
  second only starts when the sheet closes.

Lands in:

- `ledge.css`, "v1 revision": `.donecard.fx-stamp` retimed (110 ms delay, a 70 ms hit-stop is a
  keyframe hold), `.r1burst`, `.r1burst i` with `--a` (angle) and `--d` (distance) as custom
  properties, a `@keyframes burst`; the reduced-motion block lists them. `.r1sheet.late`'s
  420 ms becomes 1200 ms (the delay belongs with the sheet's other rules in `ledge.css`, not the
  lab's CSS, as it is an app rule).
- `parts.js`: `burstR1(n = 24)`, scattered the same every time like `confettiR1`. It is drawn
  inside `doneCardR1`'s wrapper only when `fx` is `fx-stamp` and the beat is `full`.
- `v1-revision-lab.js`: `HANDS.didIt` sets `ui.fx = "stamp"` and `ui.beat = LOOP.beatOf(...)`, and
  `sheetFor` gives the Feedback `rise late` (1200) or `rise soon` (600). A press anywhere in
  `#live` while `ui.beat` is set clears it and re-renders (skip). `afterFeedback` is unchanged.
- `v1-revision-loop.js`: `beatOf({ oneMore })`: `"full"` for the first completion of a day,
  `"short"` when the day's row has `oneMore` set. Check both.
- A new still, `today.done · the stamp` (`shot("new", ...)`, in section `after`, before
  `sheet.feedback · feeling`): the beat held at 380 ms, card mint, ring out, pieces in flight, the
  tile mint, the line not yet in. It is drawn with a `fx-hold` class that pauses the animations at
  that time, as the handover's "part-way through" trick does. The section's lead and a new table
  with the beats above go into the lab's `after` section.
- Design §8.3 step 1 is rewritten from "The stamp lands" to the beat. Handover's "Round 3 as
  built" gets the timings.
- App phase: the beat is Reanimated; the haptics are the app helper's `press`, `thud`, `success`,
  `tap`. The pieces are Skia or plain views, as the program moment's confetti is.

## 4. Tomorrow, as one line

His note is on `today.done · with a note`. The card ("Next · tomorrow at 9:00", the stage line
"Stage 1 · Small signals", the meta row "5 min · Together" with the intensity bars) repeats what
the header already says. He offers two ways: (1) "Next · tomorrow at 9:00" straight on the
background, outside any card, centred, and tappable to set tomorrow's notification; (2) the next
action's block in a new dotted-outline "state", used as the loading state of the second action's
card. He asks to be told whether that is clear.

It is clear. **Decided (reversible): the first.**

| | 1. A centred line | 2. A dotted card standing in for tomorrow's |
| --- | --- | --- |
| Done screen | Shorter by about 110 px | The same height or taller: a card-shaped block |
| Repeats the header | No | No, if it holds only the time |
| Fits the note above (`c_86b9160025`) | Yes: a short page is what makes the tail visible | Works against it: more height above the button |
| Costs | Drops the stage preview and the meta row | A new card state, and it must turn into the real card when dealt |
| For | Calm, and the time stays tappable | A game-like slot that One more today could fill |

Choosing the first costs nothing he cannot reverse: the second can be built on top of the same
line later. It is also what he listed first, with the extra he suggested.

- **The line:** "Next · tomorrow at 9:00" in the meta style, muted, centred on the page ground
  (no card, no border, no padding box), the time in the accent colour and underlined as now. It is
  the same field, `todayPage.nextCard.label` ("Next · tomorrow at {time}"). No copy changes.
- **It presses.** The whole line is one button of at least 44 pt, opening the morning time sheet
  (`sheet.morning`), as the time does now. This is his "click on it to customise tomorrow's
  notification". It is the same setting as the Me tab's morning time.
- **Where:** in Done only (round 2 §1.5, unchanged), after the score strip or the stage moment and
  the note card, before the buttons of §2.
- **Stage end (actions 5, 10, 15):** the same line. The header's title stays on the finished stage
  until the next card is dealt (round 2 §1.2), so a preview of the next stage's name would not be
  a repeat there. Built without it until he answers (below).
- A screen reader hears "Tomorrow's action arrives at 9:00. Change the time."
- Carried-over days: tomorrow is the action after the carried one; the line has no action in it,
  so nothing changes.

**The question that went back** (posted on `c_351c312ade`): Today's spec put two more things on
that card: "Together" or "On your own" ("because it helps the user plan: tomorrow needs the partner
around") and, at a stage change, the next stage's name ("a small preview of what's next"). The
plain line drops both. Asked below; default built is the drop.

Lands in:

- `nextCardR1` in `parts.js` becomes `nextLineR1({ label, act })`: one `<button class="nextline">`.
  Its `stage` and `meta` arguments go, as does `nextCard`'s `stageLabel` and `metaOf` call in
  `v1-revision-lab.js`. `.nextcard` in `ledge.css` becomes `.nextline` (no border, centred, 44 pt
  hit area). Design §8.1 and the Today spec's "Tomorrow" table row are amended when built.
- Stills: `today.done`, `today.done · with a note`, `today.done · stage end`, `today.done · two
  today` and `today.done · next is vulnerable` all change.
- Smoke run: the line is in Done and in no other state (the round 2 check stays), and a press opens
  the morning time.
- CMS: the section "Tomorrow's Card" (`studio-gp/schemaTypes/pages/today/loop.ts`, line 142) keeps
  its one label. Its description is reworded to "The one line under Done." No field leaves.

## 5. The soft offer waits

His note is on the paywall section's lead ("Stage 1 is free, so nobody is asked for money before
they have done something..."), and says the paywall appears "a bit too abruptly after first
action is completed". The only paywall that can appear after the first action is the soft offer
(design §11.3: once, after action 1's Done state has played).

**What happens now.** The Feedback closes, the Done card starts its score step (about 1.1 s), and
2.6 s after the close the soft offer takes the whole phone (`softLater`, `v1-revision-lab.js`,
line ~580). The user is looking at their reward, the celebration line and the score, and the
screen changes under them 1.5 s after the reward finishes. That is the abruptness.

**It is not a conflict.** FB 23 asks for the soft offer "after the Done state of action 1", once,
dismissible. It does not give a delay. Waiting longer keeps every word of it.

**Decided (reversible):**

- **It waits 8 s** on the Done card, counted from when the Feedback closes (was 2.6 s). That is
  past the score step and long enough to read the line, the score and tomorrow's time.
- **Any touch on Today restarts the 8 s:** a scroll, a press on the note, the time line. The
  offer never rises while the user is acting. Pressing One more today cancels it for good (the
  next card is action 2; the soft offer belongs to action 1's Done state).
- **It rises, it does not cut in.** The paywall screen slides up from the foot over Today, which
  dims behind it (the sheet's `sheetUp` motion at 420 ms, with the scrim), instead of replacing
  the screen. Closing it slides it back down onto the Done card, so the user returns to what they
  were reading. Only the soft variant moves this way: the others are asked for by a tap or at a
  new action.
- **It counts as shown when it rises, not when it is scheduled.** Today the flag
  (`flags.softOffer`) is set when the timer is set, so a user who presses Me or One more today
  within 2.6 s loses the offer without seeing it. It is now set when the screen rises. A user who
  leaves Today and comes back before the next morning gets the 8 s again; once the day turns to
  action 2 the offer's window has closed, as `softOfferDue` (`slot === 1`) already says.
- Reduce Motion: it appears without the slide, after the same 8 s.

Lands in:

- `v1-revision-lab.js`: `softLater` (8000 ms; restart on `run()`; sets the flag inside the
  timer's callback, in `openPaywall("soft")`), `afterFeedback` (no longer sets the flag),
  and the `soft` variant's entrance class.
- `v1-revision-loop.js`: `SOFT_OFFER_WAIT = 8000`, exported with `softOfferDue`; a check that the
  flag stays unset until the offer has risen (a pure `softOfferShown`).
- `ledge.css`: `.fx-screen.rise-over` (slide up with the scrim, 420 ms; reduced-motion off). The
  paywall's stills are unchanged (a still shows the rest state).
- The lab's `offer` section, "When each one shows", first bullet: "once, 8 seconds after action 1's
  Done card has played, and only while the user is still. It slides up over Today."
- Design §11.3 table row `soft` gets the 8 s and the slide. The preset "Action 1 done: the soft
  offer" waits 8 s too: a short "Show me → Soft offer" button in the panel (`showOffer`) opens it
  at once, as it does now, so the viewer need not wait.

---

## Conflicts

His rule: the feedback doc wins, and the newest item wins. A lab note is newer and stands for
what it says, but it does not silently reverse a Resolved item. None of the five reverses an item
in `feedback.txt`. Two touch his other documents and one touches ours.

| Newer | Older | Built as | Asked |
| --- | --- | --- | --- |
| `c_351c312ade`: tomorrow is one plain line | Today spec, "Tomorrow" row and the bullets under it: the card shows the stage line, "Together" or "On your own" (which "stays, because it helps the user plan"), the intensity, and the next stage's name at a stage change. Round 2 §1.5 and design §8.1, which restate them. FB 1 only removes the dimension label from that card, which still holds | The note. The plain line drops both | **Yes, on the thread.** It is his own spec's stated reason, so he is asked once. If he says keep "Together", the line becomes "Next · tomorrow at 9:00 · Together" and nothing else changes |
| `c_cc366a869f`: one tap moves on | Design §7 step 4: "the 350 ms auto-advance goes". That is a call made in the lab, not his: onboarding spec step 4 says only "Continue, active once an answer is picked", which still holds | The note | No: it is his word against ours |
| `c_86b9160025`: Done's button is not always on | Handover's design call "The main button is pinned in the phone's foot", and `docs/design-system.md`'s "Pinned CTAs" (Today routes through the footer). Neither is his | The note, for Done only | No. The design system's line is amended when this is built in the app |

Not a conflict, though it looks like one: more celebration (§3) against FB Open's "Motion is a
reward, not decoration. Keep it on the tile fill and the score bars; tone it down on repeated
transitions". Nothing under Open becomes decided. The beat is on the tile fill and the score, is
once a day and short on the second, and the quiz's repeated swap stays quiet (§1).

## Answers

None new. Round 2's six questions: five answered (in round 2), and the sixth, which browser showed
the mirrored card (`c_64b2959e4a`), is still open and blocks nothing.

## Signed off

No section is signed off, in this round or before it.

Four sections he read are changed by this round and will need his eye again once deployed:

| Section | What this round changes |
| --- | --- |
| Questions (`ob-quiz`) | The one tap is back (§1) |
| Day states (`states`) | Done: the foot, the Next line, the beat (§2, §3, §4) |
| After Did it (`after`) | The beat, the Feedback's timing, the Next line (§3, §4) |
| The paywall (`offer`) | The soft offer's timing and entrance (§5) |

Nothing was agreed, so nothing is invalidated. No reply asks him for a sign-off.

The twelve round 2 threads are still open: round 2 is built and deployed, and they are waiting
for Calum's word to be answered and resolved ("resolve on sight"). They are not touched here.

## Open questions

One reply was posted, with Calum's leave, on 2026-12-04.

| Thread | The question, verbatim | Default built if he does not answer |
| --- | --- | --- |
| `c_351c312ade` (reply `c_1e4672e723`) | "Clear, thanks. We will go with your first idea: a plain "Next · tomorrow at 9:00" centred on the background, and tapping it still opens the morning time. It drops two things your Today spec put on that card: whether tomorrow's action is "Together" or "On your own", and the next stage's name when a new stage starts. Fine to drop both?" | Drop both. The line is "Next · tomorrow at 9:00" and nothing else. "Together" and the stage's name are on the card when it is dealt |

Still open from round 2, not re-asked: `c_64b2959e4a`, "Which browser and device showed the mirrored
card? Safari?" The rebuilt turn is still to be checked in Safari before that thread closes.

## Where it lands

| Change | Lab | CMS | Specs to amend when built | App phase (design §15) |
| --- | --- | --- | --- | --- |
| §1 One tap | `obAnswer` and its timer in `v1-revision-onboarding.js`; the `ob-quiz` panel bullet | None | Design §7 step 4 | 4 |
| §2 Done's tail | `todayBody`'s done branch; `.r1tail` in `ledge.css` | None | Design §8.1; Today spec's layout; the handover's pinned-button call; `docs/design-system.md` "Pinned CTAs" | 3 |
| §3 The beat | `burstR1` in `parts.js`; `.donecard.fx-stamp`, `.r1burst`, `.r1sheet.late` in `ledge.css`; `HANDS.didIt`, `sheetFor`, a skip press; one new still; the `after` section's table; `LOOP.beatOf` | None | Design §8.3 | 3 |
| §4 Next line | `nextLineR1` in `parts.js`; `nextCard()` in `v1-revision-lab.js`; `.nextline` in `ledge.css`; five stills | The "Tomorrow's Card" description only | Design §8.1; Today spec "Tomorrow" row | 3 |
| §5 Soft offer | `softLater`, `afterFeedback`, `openPaywall` in `v1-revision-lab.js`; `.fx-screen.rise-over`; `SOFT_OFFER_WAIT`, `softOfferShown` in `v1-revision-loop.js` | None | Design §11.3 | 5 |

**Scope of the round:** the lab, and one CMS description. Nothing touches `production`, and
nothing in `good-partner/` changes until its phase.

New checks: `quizAdvances` for a question, a non-question and a screen reader; `beatOf` for a first
and a second completion in a day; the soft offer's flag unset until it has risen and the wait at
8000; Done's foot empty with the tail in the body; the Next line only in Done.

## Calls made here that the notes do not make

1. The one tap applies to all 13 questions and not to Setup, the intro or the free text (§1).
2. The one tap is off with a screen reader on, as in the 26 November build (§1).
3. Done's buttons sit at the end of the page, not hidden until the bottom (§2).
4. The tab bar stays pinned (§2).
5. The beat is 1.2 s, tap-skippable, with a short form for the day's second completion (§3).
6. The burst is mint, white and the accent, never dimension colours (§3).
7. The Feedback's delay moves from the lab's CSS to `ledge.css` (§3).
8. His first way for tomorrow's card, and the stage preview dropped for now (§4).
9. The Next line is one 44 pt button, and has no card, border or fill (§4).
10. The soft offer waits 8 s, restarts on touch, rises over a dimmed Today, and counts as shown only
    when it rises (§5).
11. The soft offer's panel button still opens it at once, so a viewer need not wait (§5).

## Build order

1. §4 (the Next line) and §2 (Done's tail) together: they change the same `todayBody` branch and
   the same five stills.
2. §3 (the beat): the part, the keyframes, the hand, the skip, the new still and the section's
   table. Look at it in a real browser: a held frame says nothing about how it feels.
3. §5 (the soft offer): the timer, the flag, the entrance.
4. §1 (the one tap): the smallest, and independent of the rest.
5. `LOOP` checks as listed, extend the smoke run, then `design-gp`'s build. Each change adds its
   line to the lab's "For Valentin" section and a "Round 3 as built" to the handover.
6. When Calum says: deploy, then reply and resolve per `docs/lab-feedback/README.md`
   (`c_cc366a869f`, `c_86b9160025`, `c_f51cd577c1`, `c_fc1cda64c2` on sight; `c_351c312ade` once his
   answer is in and the line is up).

## As built (2026-12-04)

Built the same day, in the working tree. Where this section and the text above disagree, this
section is what the lab does.

- **§1, one tap.** As written. The cancel is a guard, not a cleared timer: the move is dropped
  when the step has changed or anything has moved since the pick (`o.moves`).
- **§2, Done's buttons.** Not as written. The buttons do leave the foot, but they sit **right
  under the score**, and tomorrow's line closes the page under them. At the very bottom, on an
  844 pt phone, One more today was below the fold on every ordinary day, with nothing cut by the
  fold to say the page went on. Under the score it is in sight on an ordinary day, covers
  nothing, and is met after the content on a long page. `.r1tail` has no `margin-top: auto`;
  `.nextline` has it.
- **§3, the beat.** Timings as written. The mechanics differ: there is no `ui.beat`. The sheet is
  set at once and waits by `animation-delay` (`.r1sheet.beat`, `.short`), the form comes from
  `LOOP.beatOf({ oneMore: row.oneMore })` at render, and the skip moves the running animations
  (`skipBeat`) without touching state. Every delay is `--at` plus its own time, so `.fx-hold`
  holds the whole beat for the still. The burst opens up and to the right of the stamp (`--x`,
  `--y`, `--r`, `--s` per piece, not `--a` and `--d`). The header's tile keeps today's look until
  340 ms and does not pop again when the Feedback closes. **Action 20 plays the beat too**, then
  the Feedback, then the program moment: one rule for Did it.
- **§4, tomorrow's line.** As written, placed last on the page (see §2). The owner has not
  answered whether the stage and the meta row may go; built as dropped.
- **§5, the soft offer.** As written. The pure rule is `LOOP.softOfferWindow({ view })` beside the
  existing `softOfferDue`; the timer lives in the lab (`softLater`, run after every press and on
  any touch, scroll or key in the phone).

**Settled alongside, so that nothing in the lab is left open** (Calum: "fully up to date with
everything solved"). Each is a recommended default and one change to undo; design §17 calls 36 to
45 and traceability §6.8 hold the list. In short: deleting an account, the opened letter kept on
the Me tab, "Signed in with Apple" for a hidden email, the long absence as the Today spec itself
proposes (five mornings, every other day to day 13, one last line on day 15), no evening check
within an hour of "I'm on it", a truthful chip on the soft offer, Return naming the locked stage,
program 7's own reason line, and "Edit" and "No answer" moved into the CMS. Kept as the owner
wrote them, with the decision recorded: the four purchase reminders and guideline 4.5.4, the
blind spot's 15 points, silence for a lapsed subscriber and between two programs, and the stage
intensity words.

**Checks:** 56 rules (`v1-revision-loop.check.mjs`), and the smoke run now walks the one tap
(alone, with Continue inside the 350 ms, and with Back), the beat and its short form, Done's
order, the soft offer's wait, the kept letter, deleting an account, the hidden email, the evening
floor and the two weeks of an absent user.

**Not done:** no commit, no deploy, no reply or resolve on any thread. The burst and the haptics
need a device, and nothing here has been seen in Safari.
