# Direction A: The Table (a card game, staged)

Playable draft: `docs/design/ledge/alt/table.html` (+ `table.js`, `table.css`). Baseline being answered: `feel/effects-catalog.md`.
All timings below are the ones in the draft, in ms from the effect's own T0. Haptic names are the catalogue's (§2) plus the proposals marked **new**.

## Pitch

The app's fiction is already a card and board game that was never staged as one. Each day you are dealt one card from your program's deck, you play it in real life, and Mark as done plays it onto your board, where it stays as a kept tile. So the app is **one tabletop seen from above**. Screens are regions of the table; a transition is a camera move across it (pan, push in, pull out); objects that exist in two places (the card, the week track, the deck, the two lowest-score tokens) are the same object and travel; and the camera's distance is the rank of the moment: a day leans in 4.5%, a week drops to the board, a program pulls out to the night table. The feel is borrowed from Balatro (weight, tilt, counters that tick as chips fly into them, escalation by sequence) and from real tabletop (a shadow that separates as a card lifts, a thud on landing).

Staging, not restyling: Ledge v2 palette, tiles, slabs, Gabarito and Phosphor are unchanged. New props are in palette: a periwinkle card back and deck (the existing `--indigo-soft`), a mint seal, a navy mini card, mint/dimension chips. Question cards are flat (outline, no slab: a slab still means "it presses").

Architecture (RN): **one custom "stage" with its own scene graph**, not expo-router transitions. A table `Animated.View` holds regions as absolutely placed 390x844 screens; the camera is one `translate + scale` on it. The top bar, footer CTA and tab bar are HUD outside the table, so they never move and stay live. expo-router is kept for auth and the paywall (a route change is still the right tool there). Navigation state is a plain index into the regions; both tabs stay mounted.

## 1. deal-in

**Bold: dealt from the stack (about 1.1 s).** Deck at the table edge (top right: the program's stack, with its count).

| t | object | motion | haptic |
| --- | --- | --- | --- |
| 0-150 | top card of the deck | wind-up: scale +4%, rotate 9 to 14 degrees, pulled back (7, -9) px | none |
| 150-620 | card | arc, `bezier(.3,.55,.25,1)`: 70 px of height arc, perspective tilt rotateX up to 22 degrees, sway 7 degrees, flip rotateY 180 to 0 finished at 72% of the flight, scale up to +10% at the apex | none |
| 150-620 | ground shadow | detaches as it lifts (offset +30 px, blur 5 to 27 px, alpha .16 to .07), then collapses | none |
| 150-215 | deck | stack gives (spring-pop, 6 px), count 13 to 12 at 210 | none |
| 620 | card, contact | squash (x +3%, y -4.5%), pressed 3 px, `spring-thud`; table ripple under the card (460 ms) | `thud` **new, opt-in** |
| 620 + 26 per tile | week track | each tile hops 3 px (damped jolt), nearest first | none |
| 660 | day numeral | nudges 2 px | none |
| 650-1140 | card | settle: `spring-wobble`, rocks about 1 degree | none |
| touch, live | card | "notices you": tilts toward the finger (5/6 degrees), scale .985, springs back once. Nothing loops on idle | `tap` |

**Restrained: drawn from the top (about 0.95 s).** Same code, other constants: wind 90, flight 340, arc 26, tilt 8, hop 1.5 px, no ripple, no numeral nudge, near-zero squash.
**Pick: bold on the first deal of a program and on the first day of each week; restrained otherwise** (see Risks). Rule 12 (the most frequent event is the quietest) is kept by the calm form plus the existing `lastDealtDay` gate.

## 2. mark-done-commit

**Bold: hold to play, then slam it down (1.28 s + 70 ms hit-stop).**

| t | object | motion | haptic |
| --- | --- | --- | --- |
| 0 (press frame) | button, card, slot | button presses in; card starts to lift; a ring around today's tile starts converging; button fill starts | `tick(0)` |
| 0-560 | card / ring / fill | charge 0 to 1: card -20 px, +5%, rotateX 9; ring scale 2.1 to 1 (locked on at full); button face fills left to right | `tick(1)` 110, `(2)` 220, `(3)` 330, `(4)` 440 |
| 560 | | full charge commits (no release needed) | none |
| 560-630 | card | cock: a 70 ms beat of wind-up | none |
| 630-800 | card | slam to today's tile, `bezier(.55,0,.9,.45)` (accelerates), perspective flattens, folds into the tile's shape | none |
| 800 | played card on the tile | contact squash; **hit-stop 70 ms: the whole table holds** | `press` |
| 800 | table | one zoom, 2.8%, 300 ms, about the contact point (see Rules); week tiles hop 3 px; streak piece nudges | none |
| 860 | tile | stamp: tile turns mint (pop), played card turns over, mint ring on the table | `success` |

The write resolving is the stamp. Held in the demo as 60 ms after contact; in the app, if the write is slower the card rests on the tile, pressed, with a spinner dot, until it resolves. On failure the card lifts back to its slot and `warn` fires (a failure, not an animated loss).
Early release sets the card back (T plays backwards at 2x). **Accessible path:** VoiceOver activate, Switch Control and Enter arrive as a click with no pointer sequence and take the single-tap route: one `tap`, the charge runs in 140 ms, same slam, hit-stop and stamp. Reduce Motion: one tap commits, end state at once.

**Restrained: press and stamp (0.8 s + 50 ms).**

| t | object | motion | haptic |
| --- | --- | --- | --- |
| 0 | card | dips 3.5 px, scale .988, on the press frame (button presses) | `press` |
| 120 | seal | finger-up: a mint seal is released above the card | none |
| 120-280 | seal | descends (ease-in), scale 1.9 to 1, rotate -26 to -12 degrees | none |
| 280 | card, seal | contact; **hit-stop 50 ms**; card thuds 6 px and rocks 0.9 degree; seal squashes and stays; ink ring spreads; table ripple; tiles hop 1.6 px | `success` |

**Pick: A (hold) on days where a week starts or ends and for the first ever commit; B everywhere else.** If one: B, because a hold on a once-a-day button is a tax on a returning user. A is the answer to "mark done is bland" only while it is rare.

## 3. celebrate-action (T0 = the stamp), and how it escalates

**Bold: the cascade (1.24 s).**

| t | object | motion | haptic |
| --- | --- | --- | --- |
| 0 | tile, ring, footer | slot turns mint; mint ring; footer becomes Continue (live from frame 0) | `success` (the stamp's) |
| 20-780 | figures | the dimension's own shapes leave the tile: rings (Presence), a fan (Expression), straight lines (Initiative), a fall and bounce (Resilience), a spiral (Curiosity), tidy rows (Reliability) | none |
| 0-1140 | camera | leans 4.5% toward the week track (320 ms), eases back from 520 | none |
| 100 | plaque | dealt from the tile into the slot the card left (spring-bounce) | none |
| 128-740 | chips | 12 chips in 3 groups of 4 (34 ms apart, 330 ms bezier) to the week counter, the streak piece, the days-kept counter | none |
| 560 / 650 / 740 | counters | each rolls (220 ms) and pops on its last chip | `tick(1)`, `tick(2)`, `tick(3)` |
| 650 + 70 per pill | reflection pills | dealt like small cards (tilt +/-9 degrees, spring-card) | none |
| 1240 | rest | | none |

**Restrained: the keepsake (1.3 s).**

| t | object | motion | haptic |
| --- | --- | --- | --- |
| 0 | sealed card | turns on its edge (160 ms) | none |
| 160-470 | tile | the day's dimension tile (196 px) turns in, lifts | none |
| 470-800 | tile | flies to the track on one arc and shrinks to a tile | none |
| 800 | slot | the tile is filed: slot turns mint (pop), ring, tiles hop 2 px | `tap` |
| 780 | plaque | rises where the card was (content-rise) | none |
| 880 / 970 | counters | roll without chips | `tick(1)` (one tick for the days-kept and week pair), `tick(2)` |
| 1000+ | pills | rise, 70 ms apart | none |

Skip: a tap anywhere that is not a pill or Continue snaps to the end; a pending peak haptic fires once. Continue at any time skips and continues. Reduce Motion: identical end state (verified in the draft: same visible tiles, plaque, pills, counters and footer), no camera, no particles; ticks dropped.
**Pick: bold for the first week, restrained after, with the bold form returning on weekly and personal-best days.** The keepsake is the better daily ritual long term; the cascade is what answers "bland" on days 1 to 7.

**Escalation (week is playable in the draft; program is spec).** The camera's distance is the rank:

| event | camera | what builds | length |
| --- | --- | --- | --- |
| day | leans in 4.5% toward the track | stamp, burst, counters | 1.2 to 1.3 s |
| week (days 5, 10, 15; after the day's) | drops 844 px down the table to the board (4 x 5), pulling out 8% on the way | the fifth tile stamps; the week's five tiles are filed 90 ms apart (`tick(0..4)`); the week badge and the program's dimension tile are dealt (`success`); holds on the board; Continue pans back | 2.1 s (cap 2.5) |
| program (day 20; once) | pulls right out to the **night table** (the one navy screen) | confetti falls once; the board assembles row by row; the emblem is dealt last; "See how you've changed" pans to Profile, the spider drawing from baseline to now | about 3.2 s, CTA at 1.24 s, skippable (as today) |

## 4. Scene transitions

Playable as one click-through (quiz, results, program, bridge, Today, commit, celebrate, Continue, Profile). The HUD stays live: a press during any move snaps it to its end first.

| transition | camera | persists and travels | the move |
| --- | --- | --- | --- |
| question to question | none | progress bar (spring), deck | old card thrown down (380 ms, ease-in); next drawn from the deck, flips, lands. Auto-advance still 350 ms after a single pick |
| last question to results.scores | none | bar leaves | results card dealt; the six bars grow in order, 60 ms apart |
| results.scores to results.program | pan right, 6% pull-out, 560 ms | the two starred tokens fly to the program card, gaining a white rim on navy | tokens cross while the camera moves |
| results.program to bridge | pan right, 560 ms | the program card shrinks to the deck at the table edge | "Choose this program" shelves it; then the bold deal of day 1 |
| bridge to Today | pan right, 600 ms | the day's card and the week track are carried; tab bar rises, footer steps up over it | no deal on Today (the commit set `lastDealtDay`) |
| Today to celebration to Today | day: lean 4.5% and back | all of Today | the celebration is Today, not a route |
| Today to Profile | pan 460 ms, 4% pull-out | tab bar fixed; footer CTA steps away | Today stays as left |

## What changes in the catalogue

- **New principle: camera distance is rank.** Day lean (<=5%), week drop (one region), program pull-out (night). Replaces `overlay-fade` for celebrations that are not routes.
- **Rule 3 amended.** "No camera shake" stays. Add: a whole-scene zoom is allowed once per day on the commit contact (about 2.8%, 300 ms, about the contact point, no translation, no repeat, text never moves relative to other text). It is a zoom, not a shake: one impulse, one axis, decays once.
- **Rule 1 / 12 loosened for the once-a-day commit.** Input is still accepted on the press frame, but the commit gets a 40-80 ms **hit-stop** (the effect clock holds; input is not blocked: a press during it is processed). Presence for once-a-day moments may exceed the daily 1.5 s: the commit is 1.3 s, celebrate 1.3 s, and they overlap at the stamp, 2.3 s total.
- **Rule 9 loosened, optionally.** `thud` (impact Soft, once a day, on the first deal after a foreground) as an opt-in setting. Default off.
- **Haptic rule "one per touch" loosened for a hold only.** `tick(0..4)` is reused as the charge ladder (110 ms apart); no new token needed. Add `thud` (**new**, above). The 80 ms gap rule is measured in real time: `press` and `success` are 60 ms apart on the timeline but 130 ms apart in the hand (the 70 ms freeze sits between).
- **New springs:** `spring-thud` 13/520/1, `spring-wobble` 9/230/1, `spring-push` 22/150/1 clamped. **New curves:** `bez(.55,0,.9,.45)` for the slam.
- **`mark-done-commit`, `celebrate-action`:** Never optimistic stays: the stamp is the write resolving; a slow write leaves the card pressed on the tile with a spinner, a failed one lifts it back with `warn`.
- **`step-advance`:** the card discard and deal replace the slide for quiz steps; reading steps (results, overview) keep a pan.
- **`tab-switch`:** custom (pan) instead of native. See cost.

## RN feasibility and cost

| piece | build | cost |
| --- | --- | --- |
| deal, commit, seal, chips | Reanimated 4 shared values; one transform per object (`perspective` first); a blurred shadow View (Skia `Blur`, or a pre-blurred radial image) | low |
| hold charge | `Gesture.LongPress().minDuration(0)` driving one `charge` shared value; early release reverses it; VoiceOver via `accessibilityActions=[{name:'activate'}]` | low |
| hit-stop | there is no global clock in RN: `withDelay` on everything that starts after contact, contact pose held; or drive the scene from one `t` shared value and freeze it | low, but discipline: do it in one helper |
| burst (14 shapes) + chips (12) | plain Views on one `t`; if a low-end Android drops frames, one Skia `Atlas` for all of them | **medium: the one place Skia may be needed** |
| camera | one `scale` and `translate` on the table View; about the contact point or the track | low |
| carried objects (card, track, tokens) | measure source and target, animate one View in an overlay, reveal the real target on arrival, keep the target `opacity 0` until then | medium: bookkeeping per pair |
| custom tab pan | a custom tab bar over a horizontal pager, both screens mounted | **medium: native tabs cannot do this; costs a rewrite of the tab layout and its a11y** |
| quiz card discard | `exiting` / `entering` layout animations on the keyed step | low |
| React Compiler | write shared values with `.set()` in handlers and effects; all hooks before early returns; no component resolved into a variable | as everywhere |

Android: no shadows (slabs and the ground shadow are Views), perspective first in the transform array, rings as bordered Views.

## Risks

- **Day 15.** Anything that is a performance gets old. Mitigations built in: (1) frequency sets volume, so restrained after week 1; (2) **variation by dimension**: the burst vocabulary differs per dimension (six, playable in the draft); (3) variation by week: the program's dimension tile and the week's row change what is on the board; (4) escalation by rank gives the week and program something the daily one never spends. Not designed: variation by day count; propose "bold on day 1 of a week and on streak milestones (7, 14, 30)".
- **Hold-to-commit** is a tax and a discoverability risk (a tap does nothing but nudge). Mitigations: caption under the button, the VoiceOver path, an assist setting "Tap to play", and Reduce Motion implies tap. If the owner wants the weight without the tax, use B.
- **The table needs structure.** A single stage with mounted regions replaces native tabs and route transitions for onboarding, which touches deep links, back behaviour and screen readers (focus must move to the new heading when a camera move ends, not before). Biggest cost in the direction.
- **Hit-stop with haptics:** hold the `press` haptic to contact; if the OS drops a frame the freeze must not extend. Cap it in code.
- **Reading under a camera zoom.** The 2.8% punch and the 4.5% lean never run while the user is reading a paragraph (the commit has no copy on screen; the celebrate's copy arrives after the lean peaks).
- **A card back and a deck are new objects.** Periwinkle on blush at the top edge; check at low brightness and in dark (done in the draft: reads, but the navy card on dark paper separates weakly, as it already does).
- **One navy anchor per screen:** the deck back is periwinkle, not navy, so Today still has one navy object (the card).

## What was not verified

Real devices (haptics, 60 fps on low-end Android, perspective on Android), VoiceOver, Switch Control, Reduce Motion from the OS (the draft's toggle is the page's), and the hold gesture with a finger (the draft was driven with synthetic pointer events).
