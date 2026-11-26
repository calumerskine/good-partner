# Flow feel: Today (the daily loop)

Tokens, haptics and effect names: `effects-catalog.md`. Tiers and reasoning: `feel-profile.md`. This file choreographs; every effect, token and haptic is cited by its catalogue name.

Time unit: ms, with frames at 60 fps after a slash (`160 / 10`). "T0" is the write resolving, never the press.

---

## 1. Intent

Today is the screen the user opens most.

- **Kind**: the daily open is **dealt a card, not nagged**. Nothing on Today loops, bobs or badges. A new day-number gets one quiet arrival; every other open is nearly still. A failed load or write says "your streak is safe" and never moves.
- **Landing**: only the card (`deal-in`), the kept tile (`kept-flip`) and the pieces' release spring overshoot. Text, the masthead and the sheet never do.
- **Earned**: opening the app earns a fade at most; flipping a card earns a `tap`; keeping the day earns the whole Kept signature (S1), once.
- **Weighty**: every piece presses 90 ms (`dur-press`). No effect delays or blocks input.

Presence is `Present` (feel-profile §4). The only `Performing` window is `celebrate-action`, short and skippable. Signature S2 (the deal) plays on the first open of a day; S1 (Kept) starts when the write resolves. They never share a screen (catalogue rule 8).

### Volume by frequency

| Event | Frequency | Tier | Motion budget | Haptics |
| --- | --- | --- | --- | --- |
| Foreground the app, same day | many a day | none | nothing animates | none |
| Switch back to Today from Profile | many a day | `tab-switch` (native) | nothing animates | none |
| Cold launch, day already dealt | about daily | T0 | one `dur-fast` fade | none |
| First open of a new day-number | once a day | T1 | `day-arrival`, settled in about 0.8 s, any touch snaps | none |
| Flip the card | optional | T1 | `card-flip` | `tap` (press frame) |
| Mark as done | once a day | T2 then T3 | `mark-done-commit` then `celebrate-action`, 1.5 s, skippable | `press`, `success`, `tap` |
| Open a kept day | optional | T1 | `sheet-open` | `tap` (the tile's own) |
| A load or write fails | rare | T1 | inline, no motion on the rest | `warn` only if a press caused it |

A full daily loop is at most five haptics (`press`, `success`, `tap` at the turn, `select`, `tap` on Continue), each answering a touch or a record change. The arrival is silent.

---

## 2. State machine

### 2.1 States

"Dealt" means the card is on screen.

| # | State | Reference frame | What is on screen | First visible moment of a day? |
| --- | --- | --- | --- | --- |
| S0 | Booting | n/a | Splash overlay (600 ms) over a mounting tab | no |
| S1 | Loading | `today.loading` | Skeleton in the shape of masthead, five tiles and card. Tab bar static | no |
| S2 | First run | `today.first-run` | Day 1, empty track, card, "Begin day 1" + caption | no: **no `deal-in`** (day 1 is dealt by "Commit to day 1", which sets `lastDealtDay = 1`) |
| S3 | Active (undone) | `today.mid-streak` | The deck at the top right (no count: it thins as the days go), masthead (track with the Board piece), dealt card with its tag line (front or reason side; sources line on the back), "Mark as done". No history list: kept days live in the board's diary | yes if `lastDealtDay` differs from the day-number |
| S4 | Done | `today.done` | Masthead (today's tile mint, Board piece), then the done blocks, top to bottom: the **kept card** with a text button, "Add a line" ("Your line" once one exists); the **check-in offer** on days 5, 10 and 15 only; the **tomorrow card** (face down: dimension, minutes, moment and effort, never the title; on a week's last day a band, "New week · {theme}"; "Last day" on day 19; absent on day 20 or if tomorrow's action is missing); the **side deck** ("Draw an extra"; absent until the library and profile are read, or if the pool is empty). No footer. History moved to the board (S10) | no |
| S5 | Program complete | `today.program-complete` | Masthead (Board piece), board (20 mint tiles), kept card ("Add a line"), and the week-4 check-in offer under it while untaken. No tomorrow card, no side deck. No footer | no |
| S6 | No action | `today.no-action` | Masthead, track, inline `StateView`, no footer | yes for the masthead, **never consumes the deal** |
| S7 | Error | `today.error` | Full-screen `StateView` (error mark), "Try again" | no; never consumes the deal |
| S8 | No program | `today.no-program` | Full-screen `StateView` (sparkle mark), "Finish the quiz" | no |
| S9 | Kept-day sheet | `today.kept-day` | S3, S4 or S5 with the sheet open over a scrim; also in edit mode for the day's line (field under "How it felt", "Save", and "Delete line" once one exists) | overlay, not a state change |
| S10 | The board | `board` region | The board region the Board piece pans down to: each week's theme line, the check-in row where one waits, future weeks as chips, and the diary (kept days, newest first). Reached by `camera.tabPan`, not a route; the HUD back icon, the Today tab or Android back pan up | not an arrival of Today |

Sub-states of S3: front or reason side (`card-flip`); idle, pending write (`button-loading`), write failed (`inline-notice`). Sub-states of the side deck in S4: stack (3, 2 or 1 draws left), drawn (card face up with its buttons), saved (spine mint, a check), spent ("That's the deck for today."). Overlays above any state: `celebrate-action`, `celebrate-week`, `celebrate-program`, week-one paywall, the weekly check-in (takes the region over from S4, S5 or the board).

### 2.2 Transitions

| From | To | Trigger | Effects, in order |
| --- | --- | --- | --- |
| S0 | S1 | Splash unmounts, data not ready | `skeleton-pulse` (after `delay-spinner` hold, §3.7) |
| S0 | S3, S2, S4, S5, S6 | Splash unmounts, data ready | New day-number: `day-arrival`. Same day-number: one `dur-fast` fade. No skeleton |
| S1 | S3, S4, S5, S6 | Data arrives | 150 ms cross-fade; then, on a new day-number, `deal-in` + CTA + `today-ring-pulse` (§3.7) |
| S1 | S2 | Data arrives, `completedActions` 0 | 150 ms cross-fade; first-run form of `day-arrival` (§3.1) |
| S1 | S7 | A required fetch fails | 150 ms cross-fade to `StateView`. No haptic |
| S1 | S8 | Data arrives, no active program | 150 ms cross-fade to `StateView` |
| S7 | S1/S3.. | "Try again", fetch succeeds | `button-loading`, then 150 ms cross-fade into the S1-to-content form (§3.6) |
| S7 | S7 | "Try again", fetch fails | `button-loading` ends, `warn`, `inline-notice` above the button |
| S3 | S3 (reason side) | Tap card | `ledge-press` (card), `tap`, `card-flip` (§3.4) |
| S3 | S3 (pending) | Press "Mark as done" | `ledge-press` (button), `press`, then `button-loading` after `delay-spinner` |
| S3 | S3 (failed) | Write fails or budget spent | `button-loading` ends, `inline-notice`, `warn` |
| S3, S2 | Celebrating | Write resolves (T0) | `overlay-fade` (150), then `celebrate-action` (day 20: `night-enter`, `celebrate-program`) |
| Celebrating | S4 | Continue (last event) | `overlay-fade` exit, then the done arrival from T0 (§3.3c): kept card `content-rise`, `streak-roll` at +200, the blocks present as `content-rise` from +600, 80 ms apart |
| Celebrating | Celebrating | Continue, day 5 | `overlay-fade` cross-fade, no exit, `celebrate-week` |
| Celebrating (week) | Paywall | Continue, trial, `completedActions` = 5 | `overlay-fade` (250) cross-fade; Today stays covered |
| Celebrating (program) | Profile | "See how you've changed" | `night-exit`, tab switch under it, `spider-draw`. Today becomes S5 unseen |
| S3, S4, S5 | S9 | Tap a kept tile | `ledge-press` (tile), `tap`, `sheet-open` |
| S4, S5 | S9 (edit) | "Add a line" / "Your line" | `ledge-press` (text button), `tap`, `sheet-open`, the line field focused |
| S2 to S6 | S10 | Board piece | `ledge-press` (`press-sm`), `tap`, then `camera.tabPan` down. The HUD back icon fades in (`dur-fast`) when the pan lands |
| S10 | previous | Back icon, Today tab, Android back | `camera.tabPan` up; the icon fades out as it starts |
| S4, S5, S10 | Check-in | The offer's "Check in" (or the board row's) | `ledge-press`, `tap`; the region's content fades (`dur-fast`) and two question cards are dealt (`table.draw`, thrown with `table.throw`); `score-bars-grow` and `count-up` on the result. Back leaves without saving |
| S4 | S4 (drawn) | Stack in the side deck | `ledge-press` (`press-sm`), `tap`, then `table.draw.shape`, face up by 55% of the flight |
| S9 | previous | Close, scrim, drag, Android back | `sheet-dismiss` |
| S4 | S3 | Day rolls over (resume or focus) | `dur-fast` fade out, then `day-arrival` incl. `deal-in` (§3.8) |
| S6 | S3 | Action appears (refetch, resume) | `StateView` fades `dur-fast`, `deal-in` into the empty card slot, CTA `content-rise` |
| S3 | S3 | Resume, same day-number | Nothing |
| any | Profile / Today | Tab bar | `tab-switch` (native), nothing replays |

---

## 3. Beat sheets

"Input live? yes" means the control acts on its press frame at that moment. Catalogue rule 6: a touch-down anywhere snaps the pending beats of an arrival; the snapping touch does not press a control that has not yet appeared.

### 3.1 First open of a new day (cold launch or first foreground of a new day-number)

T0 = the later of data ready and the splash gone. No haptics. `lastDealtDay` is written at 160 ms.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Day numeral, streak piece | `content-rise` (single block; `dist-rise`, `dur-base`, `ease-out`). No streak piece at streak 0 | Tab bar and status bar static | none | yes; touch snaps |
| 80 / 5 | Week track: five tiles, caption, pips | `content-rise` (`stagger-base`) | Tiles do not stagger inside the block | none | yes; kept tiles press from here |
| 160 / 10 | Dealt card | `deal-in`: `dist-deal` 48 and `rot-deal` −7° to 0 on `spring-card`; opacity over `dur-fast`. Writes `lastDealtDay` | History rows below the fold render in place | none | card pressable from 160 (§3.4 for a flip during the deal) |
| 320 / 19 | Footer CTA ("Mark as done") | `content-rise` (single block). Inert until here | | none | yes from 320; before that a touch only snaps |
| ~410 / 25 | Dealt card | Landed (rest about 250 ms after start; 5% give of a couple of pixels) | | none | yes |
| 420 / 25 | Today's tile | `today-ring-pulse`: second ring `scale-ring` 1 to 1.22, opacity 0.5 to 0, `dur-slow`. Once. Steady ring stays | Adjacent tiles unchanged | none | yes |
| ~820 / 49 | Settled | The ring's fade is the tail | | none | |
| settle | VoiceOver focus | To the day numeral, when the arrival ends | | none | |

First-run form (S2): the same **minus the `deal-in` row**; the card takes its own `content-rise` at 160 ms. "Commit to day 1" already set `lastDealtDay = 1`, so the rule "deal on a new day-number" skips it. The CTA is "Begin day 1" with the caption beneath; no streak piece.

S6 (no action): rows 0, 80 and 420 play; the `StateView` takes the card's slot with `content-rise` at 160; no CTA; **`lastDealtDay` is not written**, so the deal still plays when the action arrives.

### 3.2 Re-open on the same day (cold launch)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Whole screen content | Opacity 0 to 1, `dur-fast`, `ease-out`. No rise, no deal, no ring pulse | Tab bar static | none | yes from frame 0 |
| 150 / 9 | Settled | | | none | |

Foreground on the same day-number: **nothing animates** (§3.8). Tab focus: nothing (`tab-switch`).

### 3.3 Mark as done, through to the done state

**(a) Press to T0.** Time is from touch-down.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | "Mark as done" button | `ledge-press`: face to depth `press-control` 6 over `dur-press` | Nothing else on Today changes | `press` on press-in | accepted |
| finger-up | Button | Release on `spring-bounce`, no earlier than `hold-press-min` 60. The write starts | | none | a second press is ignored |
| +150 after finger-up / 9 | Button label | `button-loading` (label fades `dur-fast`, spinner in), only if the write has not resolved (`delay-spinner`) | Face at rest, not dimmed. Width fixed | none | card flip, tiles, tabs stay live |
| T0 | | The write resolves (the insert returns the completion row) | | | |

**(b) T0 to settled** (`celebrate-action`; the shell mounts from the completion payload, no loading text).

| t from T0 ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Overlay on opaque paper ground | `overlay-fade` (`dur-fast`). Continue is live. Today beneath is hidden and inert | Today's cache patch waits until 150 (§6) so the swap never shows through the fade | none | Continue yes |
| 150 / 9 | Today beneath | Becomes S4 (CTA gone, kept card, track tile mint, history row added) while covered. No animation | | none | |
| 200 / 12 | Day's tile, 196 px | `tile-drop` (`spring-bounce`, `scale-drop-from` 0 to peak 1.12) | Copy waits | none | |
| 420 / 25 | Ring in the tile's figure colour | `ring-burst` (`scale-ring` 0.7 to 1.35, `dur-slow`) | Tile does not react | `success` | |
| 600 / 36 | "Another day kept" | `content-rise` | | none | |
| 680 / 41 | Line | `content-rise` | | none | |
| 760 / 46 | Week track, today's tile lavender | `content-rise` | | none | |
| 1040 / 62 | Today's tile on the track | `kept-flip` out half (`dur-flip-out`, `ease-in`) | Other tiles do not move | none | |
| 1160 / 70 | Turn | `kept-flip` swap to mint with check | | `tap` | |
| 1240 / 74 | "How did that feel?" + three pills | `content-rise`. Pills inert until visible | | none | pills yes from 1240; pick = `select-mark` + `select` |
| 1320 / 79 | Today's tile | `kept-flip` in half ends (`dur-flip-in`, `ease-out`, no overshoot) | | none | |
| 1490 / 89 | Settled | | | none | |
| any time | Skip | A tap anywhere but Continue or a visible pill snaps every beat to its end. `success` fires once at the skip if not yet fired | | `success` once | Continue yes |

A skip between 1040 and 1320 lands the tile mint at once. VoiceOver: heading announced at 600, focus to the heading at settle; `accessibilityViewIsModal`.

**(c) Continue and the done arrival.** The done state's blocks wait for **T0 = Today visible and uncovered**, not for Continue as such:

- an ordinary day: T0 is Continue's finger-up (the overlay starts to leave);
- days 5, 10 and 15: Continue cross-fades onto `celebrate-week`; T0 is when that celebration's pan back up lands (`camera.tabPan`, 460 ms after its Continue);
- when the week-one paywall follows: T0 is when the paywall is dismissed. While Today is covered nothing plays; the blocks sit laid out and unseen (`wait`), so nothing moves at T0.

The clock is one pure latch (`useDoneArrival`, `stepDoneArrival`) with three cues: `wait` (a celebration or the paywall has the table), `play` (T0 has passed; each block present at T0 rises from its own `at`), `rest` (everything in place). Leaving Today before T0 (Profile, the finale), a cold launch, a re-open, a tab return and a new day-number all land on `rest`. **The play-to-rest latch:** `play` decays to `rest` `doneSettleMs` after T0 (the last beat's start plus one `dur-base`), or on any touch-down (which lands every beat). A block that mounts after T0 (tomorrow's action loading late, the side deck once the library is read) is simply there and never rises on its own.

| t from T0 ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| (touch-down) | Continue button | `ledge-press` (button) | | `tap` on press-in; cancels pending haptics | |
| Continue's finger-up | Overlay | `overlay-fade` exit (`dur-fast`, `ease-in`). Overlay goes `pointerEvents: none` at once. Acknowledge fires and is **not awaited** | Today beneath already S4 and settled | none | Today is live from T0 |
| 0 / 0 | Kept card (with "Add a line") | `content-rise` (single block), as the overlay starts to leave. **On a week's last day it is already at rest:** drawn from the action's Continue, as the camera drops to the board, so there is never an empty slot while the camera is away; only the blocks below it wait for T0. Kept days are not listed on Today (the board's diary holds them) | The track's tile is already mint | none | yes |
| 200 / 12 | Streak piece | `streak-roll` if streak increased: old number up and out (`dur-fast`, `ease-in`), new in `dur-base` from +60, piece squashes `scale-squash` on `spring-pop`. 0 to 1: the piece appears via `content-rise` (no roll). In this build the piece already carries its new number before Continue (the cascade's roll), so nothing further moves here | Piece is auto-width; grows on `LinearTransition` | none | |
| 600 + 80 i / 36 + 5 i | The i-th block present, in reading order: check-in offer (days 5, 10, 15), tomorrow card, side deck (i from 0) | `content-rise`, one block each (`stagger-base` apart), no flight and no deal: a quiet beat after the roll | An absent block leaves no gap: the next takes its slot in the stagger | none | each from its rise |
| ~850 to ~1010 / 51 to 61 | Settled (one block present: 850; three: 1010) | The last block's rise ends one `dur-base` after its start; the cue latches to `rest` | | none | |
| settle | VoiceOver focus | To the kept card heading | | none | |

Tomorrow's card *appears*; it is not drawn off the deck, and the deck is not on screen in the done state, so the deck count is untouched. Under Reduce Motion each block takes the Fade form (`reduce.fade`, no travel, no delay).

If a paywall follows (week one), T0 is its dismissal: the kept card's rise (where it is not already at rest) and the blocks start then.

### 3.4 Card flip (and a flip during the deal)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Card container | `ledge-press` (card), depth `press-card` 10 | Both faces are the same height | `tap` on press-in only (none at the midpoint) | accepted |
| F (finger-up) | Inner view | `card-flip`: rotateY 0 to 180° on `spring-card` (about 9° past flat) | Footer CTA, tiles unchanged | none | a tap mid-flip reverses from the current angle |
| F + ~110 / 7 | Faces | At 90° swap the visible face and the face that takes touches (`pointerEvents`, `accessibilityElementsHidden`). Read the angle from the shared value, not a timer | | none | |
| F + ~460 / 28 | Settled | | | none | |
| F + 110 | VoiceOver | Focus to the newly visible face; its label says how to flip back | | none | |
| second tap | | Mirrored (`tap`, `card-flip` back) | | `tap` | |

**Flip during the deal** (touch-down between 160 and ~410 ms after arrival start):

| t | What happens |
| --- | --- |
| touch-down | The deal snaps to its end, the card's press begins from the snapped pose, `tap` on that frame. The remaining arrival beats (CTA, ring pulse) snap too. |
| finger-up | `card-flip` starts. The deal's transform (translate, z-rotation) and the flip (rotateY on the inner view) never run together, so the card never skews. |
| before 160 | The slot is empty. The touch snaps the arrival and is consumed; it does not flip a card that is not yet visible. |

The flip state survives tab switches and resets to the front when the day-number changes. Flipping never touches `lastDealtDay`.

### 3.5 Kept-day sheet

Build as a native `formSheet` route (catalogue `sheet-open`); the tokens below apply to the fallback, as the native sheet supplies its own spring, drag and dismissal. Content comes from cache on frame 0 (day, date, reflection; the action's title and dimension). No loading state inside the sheet.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Kept tile | `ledge-press` (tile), depth `press-sm` 4 | | `tap` on press-in | accepted |
| finger-up | Tile | Release on `spring-bounce` (under the scrim) | | none | a second tap on the tile is ignored |
| 0 after release | Scrim | Opacity 0 to `alpha-scrim` over `dur-base` | Today does not move | none | scrim tap dismisses, even mid-open (reverses from the current offset) |
| 0 after release / 0 | Sheet | translateY height to 0 on `spring-glide`, within 2% by about 265 ms / 16, no overshoot. No inner stagger | | none | drag live from 0 |
| ~265 / 16 | VoiceOver | Focus to the sheet title (day and date) | | none | |
| drag | Sheet | `sheet-drag`: 1:1 down, upward rubber-banded at 0.15, scrim follows. Release past 30% of height or faster than 800 pt/s dismisses, else `spring-glide` back | | none | |
| dismiss | Sheet, scrim | `sheet-dismiss`: sheet to height over `dur-sheet-out` 220 / 13, `ease-in` (drag velocity carried); scrim over `dur-fast` | Today unchanged | none (the close icon button has its own `tap`) | a touch mid-dismiss re-opens from the current offset |

No reflection: the "How it felt" row is omitted, not shown empty. The sheet is read-only, except for the day's line: it also shows "Why it works" with the action's full sources, and under "How it felt" either "Add a line" (a text button) or the line with "Edit". Opened from the kept card's "Add a line" it starts in edit mode: the field (140 characters, a counter "{n} left" in the last 20), "Save" (`button-loading` after `delay-spinner`; on success `sheet-dismiss`), "Delete line" once one exists (no confirm). A failed save keeps the text, shows `inline-notice` and `warn`, and holds a local draft. The sheet is the custom Reanimated sheet with a `KeyboardAvoidingView`, not a native `formSheet`.

### 3.6 Error to retry

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Skeleton to `StateView` | 150 ms cross-fade (`dur-fast`). Skeleton pulse stops on unmount. VoiceOver announces the heading | Tab bar static | none | yes |
| touch-down | "Try again" | `ledge-press` (button) | | `tap` | accepted |
| finger-up | Refetch starts | Nothing visible | | none | second press ignored while loading |
| +150 / 9 | Button | `button-loading` (`delay-spinner`) | | none | |
| success | `StateView` to content | Cross-fade `dur-fast`; incoming content follows the §3.7 new-day or re-open form. The error never consumed the deal, so a first success of the day deals | | none | |
| failure again | Button, area above it | Spinner ends (`dur-fast`); `inline-notice` rises (`dist-nudge`, `dur-base`) above the button | `StateView` unchanged | `warn` on frame 0 | live at once; the next press removes the notice (`dur-fast`) |

### 3.7 Loading to content

The skeleton mirrors the screen (numeral, streak pill, five tiles, card). For the first `delay-spinner` 150 ms of a load Today shows only paper, so a fast load never flashes a skeleton.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Skeleton | `skeleton-pulse`: whole group, opacity to `alpha-skeleton-low` and back on `dur-skeleton` 1400, `ease-inout`. The only loop. Taps do nothing | Tab bar does not pulse | none | tabs yes |
| data | Masthead and track | Skeleton 1 to 0 and content 0 to 1, both `dur-fast` 150, in the same slots. Numeral and tiles do **not** rise | | none | yes |
| data, same day-number | Card, CTA | Cross-fade with the rest. Settled at 150 | | none | yes |
| data + 160, new day-number | Card slot | Skeleton card fades with the rest; `deal-in` plays into the empty slot | | none | |
| data + 320 | CTA | `content-rise` | | none | |
| data + 420 | Today's tile | `today-ring-pulse` | | none | |
| ~data + 820 | Settled | | | none | |

One skeleton, one arrival: the masthead waits for streak and history. A background refetch never shows a skeleton and never animates; values change in place.

### 3.8 App resume and the day rolling over

| Situation | What animates | Notes |
| --- | --- | --- |
| Foreground, same day-number | Nothing | Values refetched in place |
| Foreground, a write failed while suspended | `inline-notice` if the write ended in error; otherwise nothing | Ambiguous failures ask the server (§4) |
| Foreground with a celebration open | Nothing | The overlay persists; Continue still works |
| Foreground on a new day, state was S4 (done) | **Day rollover** (table below) | "Done today" is re-checked on resume |
| Foreground on a new calendar day, still S3 (same day-number, never done) | Nothing | No deal, no "you're late" |
| Day rolled while Today was in the background tab | `day-arrival` on the **next focus** of Today | The stale S4 is never shown |
| Process was killed overnight | Cold launch: §3.1 | |

Day rollover (S4 to S3, Today visible at resume):

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Whole content group | Opacity 1 to 0 over `dur-fast`, `ease-in` | Tab bar and status bar static | none | yes (touch snaps to the end of the sequence) |
| 150 / 9 | New group mounts | `day-arrival` from its own 0: numeral and streak, +80 track, +160 `deal-in`, +320 CTA, +420 `today-ring-pulse` | | none | as §3.1 |
| ~970 / 58 | Settled | | | none | |

---

## 4. Slow and failed write (mark as done)

**Never optimistic** (catalogue `mark-done-commit`). The write resolving is T0; nothing changes before it.

| Case | What the user sees | Haptic | Rule |
| --- | --- | --- | --- |
| Resolves under 150 ms after finger-up | Straight to the overlay. No spinner | `press` at touch-down, `success` at T0 + 420 | `delay-spinner` hides a fast write |
| Slow (150 ms to 10 s) | Label to spinner (`button-loading`); rest of Today live | none more | Second press ignored. If the user switches to Profile, the celebration mounts over whichever tab shows |
| Fails | Spinner ends, label returns, `inline-notice` above the button: "Couldn't save today. Try again." No mint, no streak change, no overlay | `warn` on frame 0 | Button live at once; the next press removes the notice |
| Budget spent | As "Fails". The whole attempt, retries included, is capped at 10 s | `warn` | Abort the request at the budget |
| Response lost but the write landed | Retry or refetch finds the day kept; the celebration mounts from that row, the notice never shows | `success` at the ring burst | A retried insert fails with `23505` (unique per user, program, day): treat it as success and refetch. On any error, ask the server before showing the notice |
| App backgrounded mid-write | On resume the spinner continues, or the outcome applies as above | none | |
| Reflection save fails | Nothing. The pill stays selected | none | Background failure |

---

## 5. Interactions

| Piece | Where | Effect | Haptic | Second tap |
| --- | --- | --- | --- | --- |
| Dealt card, either face | S3 | `ledge-press` (card, `press-card`), `card-flip` | `tap` | Flips back; mid-flip reverses |
| "Mark as done" / "Begin day 1" | S3, S2 | `ledge-press` (button, `press-control`), `mark-done-commit`, `button-loading` | `press` | Ignored while loading; after a failure it retries |
| Kept week tile | S3, S4 | `ledge-press` (tile, `press-sm`), `sheet-open` | `tap` | Ignored while the sheet is opening or open |
| Kept board tile | S5 | As the kept week tile | `tap` | As above |
| Board piece (the week's pips in a slab chip with a chevron; spoken "Board, week {week} of {weeks}") | S2 to S6, right end of the week caption row | `ledge-press` (`press-sm`), then `camera.tabPan` to the board. `hitSlop` to 44 x 44. Inert while `busy` (a celebration or a write); stays on screen but dead during the cascade | `tap` | Ignored while the camera is moving |
| "Add a line" / "Your line" | S4, S5, on the kept card | `ledge-press` (text button), opens the kept-day sheet in edit mode (§3.5). Inert while `busy`. Never prompted, never badged | `tap` | Ignored while the sheet is opening or open |
| Check-in offer's "Check in" | S4 (days 5, 10, 15), S5 (week 4), the board's row, Profile | `ledge-press` (button), the region's content fades and the hand is dealt (`table.draw`); each pick `select`, auto-advance after `delay-advance`; result `score-bars-grow` and `count-up` (no extra haptic). Back icon or Android back leaves without saving | `tap`, then `select` per pick | Ignored while starting |
| Tomorrow card | S4 | **Static**: flat, a card back with no slab. A press that did nothing would break the slab grammar; one that showed the title would spend tomorrow's deal | none | n/a |
| Side deck stack (three card backs, 52 x 72 dp, on a slab, "Draw an extra") | S4, last block | `ledge-press` (`press-sm`), then the extra is drawn into the block's place on `table.draw.shape`, face up by 55% of the flight, no landing beat; the stack and its label fade (`dur-fast`) | `tap` | Ignored once drawn; a touch-down lands a draw in flight |
| Extra card's "Did it" | S4, once drawn | `ledge-press` (button), write to `user_extra_completions` (never optimistic; `button-loading` after `delay-spinner`). On success the spine cross-fades to mint with a check (`dur-base`) and the buttons fade: no scale, pop, plaque, counter, streak or `success`. On failure `inline-notice` and `warn`, buttons stay | `tap` (never `press`) | Ignored while saving |
| Extra card's "Put it back" (draws 1 and 2) / "Not today" (the 3rd) | S4, once drawn | Put it back: the card is thrown (`table.throw`) and the stack returns one card fewer. Not today: the card fades and "That's the deck for today." stays | `tap` | Ignored while leaving |
| Extra card's title | S4, once drawn | Opens the sheet with its why and sources | `tap` | Ignored while opening |
| Board region: kept tile, future week chip, "Check in" row | S10 | Kept tile as on Today. A future week's chip: `sheet-open` with the theme, the outcome and the week's five cards as one `content-rise` block of small card backs, and "The cards turn over on their day." The row's "Check in" starts the check-in | `tap` | As above |
| Today's tile | S3 | **Static**: steady ring and `today-ring-pulse`, no travel | none | n/a |
| Streak piece | S3, S4, S5 | **Static**: a number, not a piece | none | n/a |
| Future tiles, sockets | all | Flat, not pressable | none | n/a |
| Kept card's body | S4, S5 | Static (the diary rows are on the board) | none | n/a |
| "Try again" | S7 | `ledge-press` (button), `button-loading` | `tap`; `warn` if it fails again | Ignored while loading |
| "Finish the quiz" | S8 | `ledge-press` (button) then navigation | `tap` | Ignored once navigating |
| Sheet close button | S9 | `ledge-press` (icon button, `press-sm`), `sheet-dismiss` | `tap` | Ignored while dismissing |
| Scrim | S9 | `sheet-dismiss` | none | Ignored while dismissing |
| Today tab (already on Today) | all | Native: scroll to top | none | Native |
| Profile tab | all | `tab-switch` (native) | none | n/a |
| Continue | celebrations | `ledge-press`, `overlay-fade` exit | `tap` | Ignored once leaving |
| Reflection pills | `celebrate-action` | `select-mark` | `select` on a change only | Re-tap of the selected pill: press travel only |

Every hit area is at least 44 x 44 pt, with `hitSlop` where the piece is smaller.

**Static streak piece and today's tile.** A slab means it presses; a press that did nothing would break that, and one that did something would give the daily screen a second action beside the card.

**Celebrations cover the tab bar.** The celebration is a root route over the tabs, so the tab bar is never tappable beneath it, and one route hosts `celebrate-week`, `celebrate-program` and their cross-fades.

---

## 6. Implementation notes

**Where the overlay mounts.** A root `Stack` route over a `(tabs)` group, `presentation: "transparentModal"`, `animation: "none"`; Reanimated draws `overlay-fade` at its exact duration. Today writes the derived events to a query-cache key (`['pending-celebration']`, not route params) and pushes the route; the host reads them on frame 0.

**Mounting from the payload.** The insert returns `program_id`, `day_number`, `action_id`. A pure function `eventsForCompletion(row, progress)` mirrors the database trigger:
- `day_number >= total_days`: only `program_complete` (no `action_complete`).
- otherwise `action_complete`, plus `week_complete` when `day_number % 5 == 0` (`week_number` = `day_number / 5`).
`isLast` follows from the list. The event queue stays the source of truth for acknowledgement and for a celebration the user never saw (app killed before Continue). Continue never waits on it.

**The cache patch and the fade.** Patch progress and completions at T0 + 150 (overlay opaque), and again in the Continue handler (idempotent) in case Continue lands first. The kept card's `content-rise` starts from a `leaving` flag set at Continue's finger-up, not from mount.

**Reanimated 4.** Shared values written with `.set()` in handlers and effects, read with `.get()` outside worklets; never during render, never in dependency arrays. One `progress` shared value per effect, derived styles in one `useAnimatedStyle`. Card: container translate and z-rotate for `deal-in`; the inner view takes `rotateY` for `card-flip`; `perspective` first in the transform array; `backfaceVisibility: "hidden"` on both faces; toggle `pointerEvents` at 90°. `scheduleOnRN` from `react-native-worklets` for end-of-animation callbacks. `streak-roll` and the kept card use `entering` and `exiting` keyframes; `LinearTransition` for the auto-width piece. Under OS Reduce Motion Reanimated skips to the end value (Snap); Fade forms pass `reduceMotion: ReduceMotion.Never`.

**Gesture handler.** Only the sheet fallback needs `Gesture.Pan` (`sheet-drag`). Touch-down-to-snap is `onTouchStart` capture on the screen, writing one shared `skip`.

**expo-router.** The sheet is a `formSheet` route; the celebration a `transparentModal` route. Today stays mounted under both; entrances do not replay on return. First-focus effects start from `useIsFocused` / `useFocusEffect`, not mount.

**React Compiler.** Every hook before any early return. Render each state through its own component (`StateView`, `DealtCard`, `KeptCard`), never a component held in a variable. Handlers that write shared values are not wrapped in `useCallback`.

**Persistence of `lastDealtDay`.** `expo-sqlite/kv-store` (`getItemSync` / `setItemSync`): a synchronous read means the first render already knows whether to deal. Key `lastDealt:<userId>:<programId>`, value the day-number. Written when `deal-in` starts (a kill mid-deal does not re-deal), written without playing on day 1, and **not** written when the action is missing or the load errored. Clearing local data costs one extra deal.

**Done-today re-evaluation.** "Done today" is re-checked on `AppState` `active` and on tab focus, re-rendering when the result or the calendar day changes. No timer for the 4-hour grace edge.

**Day-number key.** An undone card is not re-dealt on a later calendar day: the key is the day-number, which only advances on completion.

**Haptics.** One per touch, 80 ms floor (`gap-haptic-min`). `success` fires once at the ring-burst frame, or at the skip if earlier. Under Reduce Motion `success` fires once at about 100 ms.

**VoiceOver.** Focus moves only when an arrival ends. Announced: celebration heading at 600, `inline-notice` and `StateView` headings on arrival. Card faces carry their own labels; the hidden face is `accessibilityElementsHidden`. With a screen reader on, Continue is the way out.

---

## 7. Reduce Motion forms

| Effect or beat | Form | End state |
| --- | --- | --- |
| `day-arrival`, `content-rise` | Fade, 100 ms, no delay, no translate | All blocks shown |
| `deal-in` | Fade: card appears in place over 100 ms | Card on screen |
| `today-ring-pulse` | Static: not rendered | Steady ring only |
| Re-open fade, loading to content, error cross-fade | Fade, 100 ms | Content shown |
| `card-flip` | Fade: 100 ms cross-fade between faces, no rotation | Other face shown |
| `ledge-press` | Snap to depth and back | Haptic still fires |
| `button-loading` | Spinner stays; label swap is a Snap | |
| `skeleton-pulse` | Static at full opacity | |
| `inline-notice` | Snap | Notice shown |
| `overlay-fade` | Fade, 100 ms | Overlay up |
| `celebrate-action` | End state after a 100 ms overlay fade; no ring; tile already mint; `success` once at about 100 ms; pills usable from the start | Heading, tile, mint track, pills |
| `streak-roll` | Snap | New number |
| Done blocks (offer, tomorrow, side deck) | Fade, 100 ms, no travel, no delay | Blocks shown |
| `sheet-open`, `sheet-dismiss` | Fade, 100 ms, no slide (native sheet follows the OS) | |
| `sheet-drag` | Unchanged (direct manipulation); release snaps | |
| Day rollover | Fade, 100 ms out then in; `deal-in` as Fade | New day shown |

Haptics are not gated.

---

## 8. Open questions

| # | Question | Default used |
| --- | --- | --- |
| T1 | Where does "Finish the quiz" (S8) go for an onboarded user with no active program? | Button shown; destination undefined |
| T2 | Should day 20 have no `celebrate-action` and no "How did that feel?" (the trigger enqueues only `program_complete`)? | `celebrate-program` only |
| T3 | What are the p95 latency of the completion insert and the server timeout? | 10 s budget, `delay-spinner` 150 ms |
| T4 | Does a `transparentModal` route cover `NativeTabs`' tab bar? | Assumed; fallback: hide the tab bar while celebrating |
| T5 | Is fetching the dimensions of the week's five kept-day actions on Today mount acceptable? | Prefetch with the history titles |
| T6 | Does the native `formSheet` meet the bar on Android? | Reanimated + gesture-handler fallback specified |
