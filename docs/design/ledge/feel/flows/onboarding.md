# Onboarding: interaction and feel

Vocabulary: `../effects-catalog.md` (tokens, haptics, effects, transition map). Reasoning and tiers: `../feel-profile.md`. Screen contents: the [Design system](../../index.html#sc-onboarding) page, Onboarding and Paywall. Effects and tokens are cited by catalogue name.

---

## 1. Intent

Onboarding feels **weighty** without being slow, and **kind**: nothing nags, nothing pays out. Four stages. **Night**: welcome is the one place the background lives: a slow glow behind a still logo, and a field of faint periwinkle shapes that come and go. **Daylight**: the preamble and the quiz are `Present` at the low end. The scored middle is six rounds, one per dimension, under a tray of six sockets: the press, the pick, the turn from a round's first card to its second, and one quiet token landing per round are all that run, and a card costs at most 350 ms. The open-text question is an optional note the player can seal in an envelope. **A beat that is earned**: the scores step is the only place numbers grow, as a staircase of bars, not a fanfare; the tokens the player collected fly into its rows. **Arrival**: the bridge is a still page with one lavender button. "Commit to day 1" is the only `press` in the flow, and the first `deal-in` is the reply. Feel words: **Weighty** (slab travel, never a wait), **Landing** (only pieces land: the marker, a round's token, the mini-track discs, the star, the dealt card), **Earned** (size follows what the user did), **Kind** (a validation error is noted, not scolded; a failed write says the answers are safe).

Haptic volume follows frequency. A quiz answer is the most frequent event, so it gets the smallest haptic (`select`). Arrivals are silent in the hands.

---

## 2. Conventions and shared sheets

**Time origin.** `A` is the moment a step change starts: the finger-up on a Continue-type button, or the 350 ms mark of `quiz-auto-advance`. Each entry sheet is `t` from `A` unless it says `T0` (welcome only: the splash overlay unmounting). Frames are at 60 fps (`ms × 0.06`, rounded).

**Persistent chrome** (does not rise, slide or fade with a step): the quiz top row (back icon plus tray), the quiz footer CTA, the status bar. See section 8.

### 2.1 Shared sheet: `step-advance` (forward)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Outgoing step | `step-advance` exit leg: opacity 1 to 0, translateX 0 to `-dist-rise` (12 px), `dur-fast` 150, `ease-in` | Top row and footer CTA stay. Keyboard dismisses on this frame. | none beyond the pressed control's own | Old controls inert from frame 0 (a double Continue cannot skip a step) |
| 0 / 0 | Tray | Unchanged by a forward step (a round end lands a token, 4.4.9) | Back icon still | none | n/a |
| 100 / 6 | Incoming, **question step** | One group: opacity 0 to 1, translateX `dist-slide` (24 px) to 0, `dur-base` 250, `ease-out`, no stagger | Top row still | none | New controls live from 100 ms |
| 100 + 80·n / 6 + 5·n (n capped at 4, so at most 420 / 25) | Incoming, **reading step**, block n | `content-rise`: opacity 0 to 1, translateY `dist-rise` to 0, `dur-base`, `ease-out`. Rows inside a block add `stagger-item` 30, cap six. Footer CTA is the last block. | Blocks below the fold render in place | none | Live from 100 ms; hit-testing follows the transform |
| 350 / 21 | VoiceOver | Focus moves to the step heading once the heading's own block has landed (not after the whole stagger) | | none | |

Skip: a touch-down anywhere on the incoming step snaps its pending blocks to their end state (the whole run is at most 570 ms).

### 2.2 Shared sheet: `step-back`

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Outgoing | Opacity 1 to 0, translateX 0 to +`dist-rise`, `dur-fast`, `ease-in` | Top row stays | `tap` (the icon button, on its press frame) | Old controls inert |
| 0 / 0 | Tray | Unchanged by a back step inside a round; across a round's end the token returns (4.4.9) | | none | |
| 100 / 6 | Previous step | **One group on every step type**: opacity 0 to 1, translateX -`dist-slide` to 0, `dur-base`, `ease-out`. No rise, no stagger (nothing is new). | | none | Live from 100 ms |

A previously given answer shows at rest on return: marker filled, no `select-mark` pop, no `select`.

### 2.3 Control feedback used in this flow

| Control | Effect | Haptic on the press frame | Notes |
| --- | --- | --- | --- |
| Filled button (Get started, Continue, See your program, Choose this program, Create account & start week 1, Start my free week, Create account, Sign in, Continue on the paywall nothing-to-sell state) | `ledge-press` button, `press-control` 6 | `tap` | |
| Commit buttons ("Commit to day 1", paywall Continue when a plan is bought) | `ledge-press` button | `press` | T2. The bridge is the only `press` in onboarding. |
| Option row, checkbox row, plan card | `ledge-press` option plus `select-mark` | `select`, only when the selection changes | |
| Icon button (back) | `ledge-press` icon-button, `press-sm` 4, hit area 44 pt | `tap` | |
| Alt-programme row | `ledge-press` option geometry, **no** `select-mark` (it navigates, it does not select) | `tap` | |
| Text button or link (Preview, Sign in, Restore purchase, Terms, Not now, Retry) | No travel. `Link` pressed style. | none | No haptic on plain text links |
| Dimmed Continue (answer not yet valid) | Travels like a button. No `tap`. Release fires `field-error` plus `warn`. | `warn` only | The catalogue's `ledge-press` `dimmed` state. |

---

## 3. Flow strip

Reference order; the Sanity order may differ (Q1). Transitions depend on step type, not position.

| # | Step | From previous, trigger | Transition effect |
| --- | --- | --- | --- |
| 0 | Splash to **welcome** (night) | Splash overlay ends | `content-rise`; `welcome-ambient` field already populated |
| 1 | welcome to **quiz preamble** | Get started | `night-exit`, then `content-rise` (reading) |
| 1b | welcome to **account** (sign-in mode) | "Already have an account? Sign in" | `night-exit`, then `content-rise` |
| 2 | preamble to **round 1, card 1** | Continue | the hand **rises** in (4.4.9; no deck before the program); plate rises; socket 1 takes the ring |
| 3 | question to question, single pick | Pick | `select-mark`, `delay-advance` 350, then `quiz-auto-advance`: a round's card 1 to card 2 is the **slide**, a round's card 2 to the next round is a **round end** (the hand lifts away, the token flies, the next hand rises), anything else is `step-advance` |
| 4 | question to question, many / number / text | Continue | `button-enable` earlier; `step-advance` |
| 5 | question to previous | Back icon | `step-back`; inside a round the **slide back**; across a round's end the live card **sinks**, the one before comes back down, and the token comes home (4.4.9) |
| 5b | blind spot to **note** | Pick | the note rises in as lined card stock (4.4.10) |
| 6 | note to **results.scores** | "Skip", or "See what we found" after sealing | the park: the envelope flies up to the top-right corner and waits there; the scores card rises; the tray's tokens fly to the score rows (4.5), then the bars |
| 7 | results.scores to **results.program** | See your program | `step-advance` (reading), then **the deck's debut**: the program's card backs slide out from under its card (4.6) |
| 7b | results.program to results.scores | Back icon | `step-back` |
| 8 | results.program to **program overview** | Preview | `step-advance` (reading), a plain pan: the overview's header is the program's card on its deck drawn as it was on the results, and it does not travel; then `mini-track-pop`. Choose this program and an alt row go past the overview |
| 8b | overview to results.program | Back icon | `step-back` |
| 9 | overview to **account** | Create account & start week 1 | the **shelve**, as Choose this program: the card and deck fly to the corner deck and land on the sealed envelope, hiding it; `step-advance` 60 ms in |
| 9b | account (already signed in) | Pass-through | Account never paints. `step-advance` from the previous step lands straight on the next. |
| 10 | account choices to email form | Sign up with email | `inline-reveal` |
| 11 | account to **trial** | Account created | `step-advance` (reading) |
| 12 | trial to **bridge** | Start my free week | `step-advance` (reading). **No purchase, no `success`, no `inline-notice`.** |
| 13 | bridge to **Today** (first run) | Commit to day 1 | `mark-done-commit` (`press`), then a **cut** (the bridge is gone at once, no pan, nothing carried), then Today **arrives fresh**: its blocks `content-rise` in reading order and the tab bar rises last, from the fifth block's start (4.11), **no `deal-in`** (dealt on the bridge) |
| 14 | account sign-in (returning user) to Today | Sign-in succeeds | `overlay-fade` root swap, then Today's normal `day-arrival` or repeat-open fade |
| 15 | Relaunch into a saved step | App open | One 150 ms fade of the whole step. The tray sets without pops. |
| 16 | preamble to welcome | Back icon | `step-back` plus `night-return` |

---

## 4. Screens

### 4.1 Welcome (night)

**Entry** (`T0` = splash overlay unmounts; `welcome-ambient` assumes the splash logo sits where the 216 px logo sits)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Ground and status bar | `night` shared value is 1 at mount. No animation: continuity from the splash. Status bar light. | | none | |
| 0 / 0 | Logo (216 px) | `content-rise` block 0 | Glow behind it | none | |
| 80 / 5 | Title | `content-rise` block 1 | | none | |
| 160 / 10 | Body | `content-rise` block 2 | | none | |
| 240 / 14 | Get started, then Sign in link | `content-rise` (last block) | Nothing sits behind the button but the navy fade (`wscrim`) | none | **Live from frame 0** (touch snaps the rise) |
| 0 / 0 | Field (34 shapes) | `welcome-ambient` field: already populated at T0 (negative start delays), each shape on its own `dur-ambient-life` cycle (Medium 8 s, ±30%) | Nothing behind the copy (quiet zone from the measured copy block) | none | not interactive |
| 0 / 0 | Glow (three blurred discs) | `welcome-ambient` glow: drifts over `dur-glow` 14 / 17 / 20 s, alternating | Behind the logo | none | not interactive |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Get started | `ledge-press` button, then `night-exit` | `tap` | Ignored: the step is inert from frame 0 of the exit |
| "Already have an account? Sign in" | Link press, then `night-exit` into the account step in sign-in mode | none | Ignored |
| Field and glow | none (not touchable) | none | |
| Blur or backgrounding | Field and glow pause; resume from the same phase | none | |

**Exit** (`night-exit`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Night content, field and glow | Opacity 1 to 0, translateY 0 to -12 px (`dist-rise`), `dur-fast`, `ease-in` | Field loops stop | the CTA's own (`tap`) | Old controls inert |
| 0 / 0 | Ground | `night` 1 to 0: navy to paper (dark: dark paper) over `dur-slow` 400, `ease-out` | | none | |
| 150 / 9 | Next step | `content-rise` begins (so the new step arrives at 150, not 100) | At 150 ms the ground is about 75% paper | none | New controls live from 150 |
| 200 / 12 | Status bar | To dark | | none | |

**States**
- Loading (flow or SQLite still loading): the night ground alone, logo at rest in its final position, no text. Past `delay-spinner`, still nothing else.
- Error (flow failed): cross-fade (`dur-fast`) from night to a paper `StateView` (error) with a "Try again" button that runs `button-loading`.
- Signed-in users (`session`) never see this step (`minStep` = 1).
- A relaunch lands on the saved step, not welcome.

**Reduce Motion:** Field and glow shown still (Static). Blocks Fade 100 ms. `night-exit` is a 100 ms fade; the ground swaps with it. Haptics unchanged.

---

### 4.2 The "Already have an account? Sign in" path

Welcome link to account step (`_signInMode` true), then to Today or to a returning-but-unfinished user.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Welcome | `night-exit` (4.1) | | none (link) | |
| 150 / 9 | Account step in sign-in mode | `content-rise`, as 4.8 entry shifted by 50 ms. Buttons read "Sign in with Google", "Sign in with email"; title and subtitle are sign-in copy, not "Save your program". | | none | Live from 150 |
| sign-in succeeds, profile has `onboarding_completed_at` | AppShell flips to tabs on `refreshProfile` | `overlay-fade` root swap (enter `dur-base`, exit `dur-fast`), then Today runs `day-arrival` for a new day-number, or the 150 ms repeat-open fade | Wizard is not stepped through | none | |
| sign-in succeeds, not onboarded, no quiz data | `postAuthRoute` = restart; `handleGoToStart` | `step-advance` to the preamble (or Q1 when `session` skips the preamble) | | none | |

- **Back** from the account step returns to the screen the user came from: welcome, via `step-back` plus `night-return`. The wizard keeps a history trail (section 8).
- A failed sign-in uses the account step's `inline-notice` (4.8). Wrong credentials are not a `field-error` (the fields were valid).

---

### 4.3 Quiz preamble

Its own step (`${_key}:preamble`, section 8). Contents: back icon, display title, subtitle, two meta chips (4 to 6 minutes, No wrong answers), a card of the six dimension tokens, Continue.

**Entry** (arrives from `night-exit`, so block times are from `A` + 150)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 150 / 9 | Back icon | Appears with block 0 (no separate rise) | | none | |
| 150 / 9 | Title and subtitle | `content-rise` block 0 | | none | |
| 230 / 14 | Meta chips | `content-rise` block 1 | | none | |
| 310 / 19 | Six-token card | `content-rise` block 2; the six tokens add `stagger-item` 30 each (310 to 460) | | none | |
| 390 / 23 | Continue | `content-rise` block 3 (last) | | none | Live from 150 |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Continue | `ledge-press`, then `step-advance` (question entrance) | `tap` | Ignored |
| Back icon | `ledge-press` icon-button, then `step-back` plus `night-return` to welcome | `tap` | Ignored |
| Six tokens, chips | Static (flat, no slab), no feedback | none | |

**Exit:** `step-advance` exit leg (2.1) at `A`.

**States:** none (static content). With no preamble in the CMS, welcome goes straight to Q1.

**Reduce Motion:** Fade 100 ms, no stagger. `night-return` is a 100 ms fade.

---

### 4.4 Quiz questions

One persistent frame (the HUD's top row: back icon and tray; the footer Continue) around a keyed group. The group holds the heading, optional subtext and the input as a single block. Three kinds of screen share it: the relationship cards and the blind spot (a single card each, 4.4.1 to 4.4.8), the **rounds** (4.4.9) and the **note** (4.4.10).

**The tray.** A pill of six 28 dp sockets beside the back icon (`bg-card`, gap 6, padding 5), on screen from the first relationship card to the last quiz step, preamble included. It replaced the progress bar and never changes shape mid-quiz. On the relationship cards and the preamble it shows six empty sockets with no ring, hidden from assistive tech. When round 1 opens, socket 1 takes a 2.5 dp dashed lavender ring (fade, `dur-fast` 150). A socket holds its dimension's token exactly when the player is past that round: it shows position, never a score. It reads "{done} of 6 rounds done". `quizStep.showProgressBar` in Sanity is **no longer read**. Hydration after a relaunch sets the tray without pops. Landing and leaving: `tray-token-land` in the catalogue.

#### 4.4.1 Entry, any question (from `A`)

As the question row of 2.1: old group out 0 to 150, new group in 100 to 350. Continue is **dimmed** (opacity 0.5, still pressable) unless the question is already answered.

#### 4.4.2 `select_one`, auto-advance

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Tapped option | `ledge-press` option, `press-control` 6. `select-mark`: frame and slab lavender at `dur-instant`; marker 0.3 to about 1.15 to 1 on `spring-pop` | Previous selection snaps off on the same frame | `select` on the press frame, only if the pick changed | Yes |
| 0 / 0 | Continue | `button-enable`: opacity 0.5 to 1 over `dur-fast` | | none | Yes (an early Continue press advances at once and cancels the timer) |
| 190 / 11 | Marker | Peak about 1.15 | | none | |
| 283 / 17 | Marker | Within 5% of rest | | none | |
| 350 / 21 | `delay-advance` ends | `quiz-auto-advance`: `step-advance` begins (exit leg 0, entrance 100); Continue dims back to 0.5 over `dur-fast` (reverse of `button-enable`) | | none | Old group inert |
| 450 / 27 | Next question | Group arrives (2.1) | | none | Live |
| 700 / 42 | Settled | | | | |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Option, changed | As the sheet above | `select` | A different option inside 350 ms restarts the 350 ms from the new pick. Marker moves; no second advance. |
| Option, already selected (e.g. returned by back) | Press travel only. No pop. No timer. | none | Use Continue |
| Continue (dimmed, nothing picked) | Travel, then `field-error` (message row "Please choose one", `selectOneError`) | `warn` | A second failed press re-announces and re-fires `warn`; the message does not re-animate |
| Continue (ready) | `ledge-press`, `step-advance` at once | `tap` | Ignored |
| Back icon | `step-back`; cancels a pending timer | `tap` | |

**Screen reader or Switch Control on:** no timer; Continue is the only advance. See catalogue `quiz-auto-advance`.

#### 4.4.3 `select_many`

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Checkbox row (select) | `ledge-press` option, `select-mark` (tick 0.3 to about 1.15 to 1 on `spring-pop`) | `select` | Toggles off |
| Checkbox row (deselect) | Un-fills over `dur-fast`, no pop | `select` | |
| First valid selection | `button-enable` on Continue (`dur-fast`) | none | Clearing all reverses it |
| Continue | `step-advance` at once (0 ms) | `tap` | Ignored |

No auto-advance. Entry: the group (heading, caption "Choose all that apply", rows) slides as one piece.

#### 4.4.4 `number`

| Control | Effect | Haptic | Notes |
| --- | --- | --- | --- |
| Field tap | `field-focus`: border to lavender over `dur-fast`. No lift. | none | No autofocus on arrival: the keyboard and the slide would compete |
| Typing | none. Tabular numerals. | none | Valid when the value is finite; `button-enable` fires on the first valid keystroke |
| Continue | Keyboard dismisses on frame 0 with the exit leg; `step-advance` | `tap` | |

#### 4.4.5 `text`

As `number`, valid when the trimmed text is non-empty. Return inserts a newline (multiline). `keyboardShouldPersistTaps="handled"` so a Continue tap never needs two touches.

#### 4.4.6 Validation error (all types)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Continue (dimmed) | Travels with `ledge-press`, no `tap` | | none on press | |
| release | Field border (text, number only) | `field-error`: border to danger red at `dur-instant` | | `warn`, once | Yes |
| release | Message row | Mounts under the input: Phosphor `warning` icon plus danger text; opacity 0 to 1, translateY `dist-nudge` 8 to 0, `dur-base`, `ease-out` | Siblings and footer push on `LinearTransition` with `spring-settle` | | Yes |
| release | Focus | Moves to the field (or to the message for option groups); VoiceOver announces the message | | | |
| next keystroke or pick | Clear | Border back to the focus colour at once; message fades `dur-fast` | | none | |

No shake, no red flash. The pick or keystroke that clears the error also clears it for `button-enable`.

#### 4.4.7 Back

`step-back` (2.2). Back is the persistent icon on the top row. Hardware back on Android runs the same handler. On Q1, back goes to the preamble.

#### 4.4.8 Exit

Forward: 2.1 exit leg. Back: 2.2. After the note, the results step has no top row, so the tray leaves with the exchange (4.5).

**States**
- Pre-answered (return or resume): marker at rest, Continue ready, the tray at its place, no timer.
- Disabled: none. A dimmed Continue is live (`ledge-press` `dimmed`).
- Empty: n/a. A question with no options is a CMS error caught by `check:content`.

**Reduce Motion:** Group Fade 100 ms (no translate). Marker appears filled. Enable is Snap. The 350 ms timer is unchanged (timing, not motion). `field-error` message appears at once. For the rounds and the note see 4.4.9 and 4.4.10.

#### 4.4.9 Rounds

Six rounds in `config.dimensions` order (so socket *i*, score row *i* and the preamble's token *i* are the same place). There is no deck before the program (`../../onboarding-arrivals-lab.html`): cards **rise** into place. A round is a **plate** (the dimension's 56 dp token, its name as `heading` and a one-line summary as `caption`) over a **hand** of two cards that rises as one object: card 2 peeks out behind card 1, offset (7, 10) dp and turned 2.2 degrees (card 2, once in front, has no card behind it), and two 14 x 6 pips at the top of each card say which is in front (no "1 of 2" text). Single picks auto-advance after `delay-advance` 350, as 4.4.2; the footer's Continue stays on every card. The plate's accessibility label carries the round just done: "Presence done. Expression: Saying what you feel and need." (round 1 has no prefix). The peeking card is hidden from assistive tech until it comes forward. At 360 x 780 dp with font scale 1.15 the full plate fits; on a short screen or at larger type it collapses to one line (32 dp token and the name).

`A` is the 350 ms mark of the auto-advance, or Continue's finger-up. Times in ms from `A`.

**A round opens** (relationship card 3 to round 1, or round *n* to *n* + 1)

| t ms / f@60 | Target | Effect | Haptic |
| --- | --- | --- | --- |
| 60 to 340 / 4 to 20 | Hand | Rises as one object from 56 dp low, turned 1.2 degrees, to flat: `Motion.table.rise` (`bezier(.2,.9,.3,1)`, no overshoot), opaque by 35% of the way. From the preamble, the preamble fades (`dur-fast`) | none |
| 40 to 280 / 2 to 17 | Plate | Rises 10 dp and fades in, `ease-out`, no overshoot (text and a flat token) | none |
| 240 to 390 / 14 to 23 | Next socket | Dashed ring fades in (round 1's at once) | none |
| 340 / 20 | Settled | Card 1's options are live (a touch on one picks it from 200 in); focus goes to the plate, then the question | |

**Inside a round: card 1 to card 2** (the slide; seen six times, so at most 240 ms, no flight, no landing; `Motion.table.turn`)

| t ms / f@60 | Target | Effect | Haptic |
| --- | --- | --- | --- |
| 0 to 220 / 0 to 13 | Card 1 (on top) | Slides off the left edge, a screen's width, turning to -4 degrees as it goes, `ease-in`. Nothing fades: it is a whole card, words and pips, the whole way | none (the pick's `select` fired) |
| 0 to 240 / 0 to 14 | Card 2 | Comes forward from its peek pose (7, 10 dp, 2.2 degrees) to flat, `ease-out`. Already on the table, so it does not fly | none |
| 0 | Pips | Card 2 carries its own, the second filled | |
| 240 / 14 | Settled | Card 2's options are live (from 120); focus moves to its question. Nothing is behind card 2 | |

Back (the slide back, 240): card 2 returns to its peek (200, `ease-in-out`) while card 1 comes in from the left over it (240, `ease-out`, the slide played in reverse), a whole card the whole way.

An incoming card is not drawn at rest for a frame before its move: it holds its own pose back until the wizard has reset the move's clock.

**Round end: card 2 answered.** The round's one landing. `F` is the flight: 380 for rounds 1 and 6, 280 for rounds 2 to 5 (the ladder is in `../feel-profile.md` section 4).

| t ms / f@60 | Target | Effect | Haptic |
| --- | --- | --- | --- |
| 0 to 160 / 0 to 10 | The hand | Lifts 26 dp, scales to 0.97 and fades, `ease-in` (`rise.lift`): everything in a round's end travels up, toward the tray | none |
| 0 to F | Plate token | Lifts off the plate and arcs to its socket (arc 28 dp for rounds 1 and 6, 16 dp for rounds 2 to 5), shrinking 56 to 28 dp, `ease-out`. The plate's name and line fade out over the first 150 | none |
| F | Token in socket | **Lands** on `spring-pop` from 0.55: peak 1.12 for rounds 1 and 6, 1.06 or less for rounds 2 to 5. Settles within 5% by about F + 180. The ring leaves this socket on the same frame | **none** |
| 60 onward | Next round, or the blind-spot card after round 6 | The round-opens sheet, or a rise with no plate | |
| 380 / 23 | Settled | (the token's full flight; 340 for the card) | |

The peaks are targets: measure the real `spring-pop` from 0.55 on a device and tune the spring, not the number.

**Back**

| From to | Effect | Haptic |
| --- | --- | --- |
| Card 2 back to card 1 | Card 2 returns to its peek pose (200, `ease-in-out`); card 1 comes in from the left (240, `ease-out`); pip 2 empties; card 1 shows its answer at rest | `tap` |
| Round *n* card 1 back to round *n* - 1 card 2 | Capped at 250 ms, nothing flies: the token fades out of its socket (150) as it fades in on the plate (100 to 250), the ring moves back at once, hand *n* is undrawn to the deck and card 2 of round *n* - 1 unthrows (380, as shipped); the plate cross-fades | `tap` |
| Round 1 card 1 back to the preamble | The ring fades from socket 1; plate and hand leave as the shipped `undraw` | `tap` |
| Blind spot back to round 6 card 2 | Token 6 returns to the plate as above, so the tray is no longer full | `tap` |

**Input rule.** A touch-down while a move runs snaps every running move to its end state, flights included. If the incoming card is past halfway (from 120 ms into a turn, from 385 ms into a draw), a touch on one of its options snaps the move **and selects** that option, so a fast player never loses a tap. Earlier, the touch only snaps. The back icon and the footer are live throughout.

**Reduce Motion:** card moves are the shipped 100 ms fades; the turn is a 100 ms cross-fade; the round-end token **appears in its socket** with a 100 ms fade (no flight, no pop). The tray's filled sockets, the pips and the heading text carry every state, so nothing depends on motion.

**Errors and edge states:** a dimmed Continue is as 4.4.6 and changes nothing in the tray. A relaunch mid-round sets the tray without pops (filled up to the current round, ring on it) and shows the plate and hand at rest with the cursor's card in front. A round with one card (a content error `check:content` catches) shows a hand of one: no peek, a single pip.

#### 4.4.10 The note and the seal

The open-text question is a note on lined card stock, and it is **optional**: the footer says "Skip" while the field is empty, "Seal it" once it holds non-space text, and "See what we found" once sealed (150 ms cross-fade between labels). The card is full width, 220 dp minimum (140 on a short screen or at larger type), with one squared corner, leaning -1.2 degrees at rest, its words on the rules (19/34). It is drawn from the deck like any card, with no autofocus (the keyboard and the draw would compete).

**Writing**

| Moment | Effect | Haptic |
| --- | --- | --- |
| Field focus | The card straightens from -1.2 to 0 degrees over 150 ms (`ease-out`) and `field-focus` runs; it leans back on blur. The whole card turns, never the field alone (a rotated `TextInput` misplaces its caret on Android) | none |
| Keyboard open | The body scrolls so the caret line and the counter sit above the keyboard; the footer rides above the keyboard | none |
| Typing | At 130 characters a counter shows under the card: "{n} left". The limit is 160 | none |
| Skip | Clears the note and goes on: a `deck` move to results, with the tray's tokens as 4.5 and no envelope | `tap` |

**Seal** (`A` = the press on "Seal it"; plays once)

| t ms / f@60 | Target | Effect | Haptic |
| --- | --- | --- | --- |
| 0 | Keyboard, field | Keyboard dismisses, the field goes read-only; the footer relabels to "See what we found" and is **live from 0** | `tap` |
| 0 to 150 | Question heading | Exit leg (fades, 12 dp left) | |
| 0 to 220 | Note card | Folds towards the envelope's footprint (`ease-in`); its lines and words fade 0 to 160 | |
| 140 to 220 | Envelope | Cross-fades in over the folded card, flap open | |
| 220 to 360 | Flap | Closes (scaleY -1 to 1, `ease-in-out`), dipping 2 dp as it shuts | |
| 360 to 510 | Seal disc | Fades in above the flap, raised on its slab, and **holds still 150 ms**: the one held beat in the quiz | |
| 510 to 600 | Seal disc | **Presses in** (contact at 600): the face travels the full 4 dp slab depth on `ease-in` and stays down. The envelope dips 3 dp on contact and releases on `spring-settle` | **none** |
| 600 to 860 | Envelope | Turns 0 to -6 degrees and settles; the label "Opens on your last day" fades in 700 to 850 | |
| 760 | Heading | `content-rise`: "Sealed" | |
| 860 | Settled | | |

Every other landing in the quiz pops; this one presses and stays down, which makes it the once-only beat without making it louder. A press on the footer before 860 snaps the seal to its end and goes on. **Back from sealed** cross-fades (150, no reverse fold) to the writing state with the text intact; back again goes to the blind spot. The sealed flag is never stored: a kill and relaunch, or back from results, arrives in the writing state with the text.

**Reduce Motion:** the seal is a 100 ms cross-fade from the note card to the sealed envelope with the disc already pressed in; back is the same fade the other way.

**Privacy:** the note never enters a notification, share image, analytics payload, log or error report.

---

### 4.5 Results, step 1: scores (`results.scores`)

Contents: display title, subtitle, one card: overline "Your scores", "Start here" legend (star), six score rows (token, name, bar, number), the insight paragraph; footer "See your program". No back icon: the quiz is finished.

`A` is the press on "See what we found" (or on Skip, which drops the envelope rows below). `R0` = the step's arrival = `A + 100`. The scores card rises like any card (in place by `A + 340`).

**The park, then the tokens** (times from `A`; this replaces the start of `results-reveal`)

| t ms / f@60 | Target | Effect | Haptic |
| --- | --- | --- | --- |
| 0 | | | `tap` |
| 0 to 460 / 0 to 28 | Envelope | Arcs up to the table's top-right corner, where the quiz's deck used to sit (the deck box: right -34, top -166, 150 x 210), 24 dp above the line at the middle, `ease-out`. Keeps its size; turns from -6 to -81 degrees (on its side at the deck's 9, so the deck can cover it); its label and "Sealed" fade by 120. It **waits there** (`CornerEnvelope`) through the scores, the program and the overview, until the chosen program's deck shelves into the corner and lands on it | none |
| 60 to 340 / 4 to 20 | Scores card | Rises (as a question card) | none |
| 450 + 60 *i* / 27 + 4 *i* | Token *i* | Lifts from its socket and travels to row *i*'s token slot: 420 ms, lift 24, `ease-out` (`Motion.table.trayToRows`). No pop: the row is a slot, and the bar is the beat | none |
| 750 to 1010 / 45 to 61 | Tray pill (now empty) | Fades and lifts 14 dp after the last token departs (`trayLeave`) | none |
| 870 + 60 *i* | Bar *i* and count *i* | Start **as token *i* lands** (below) | none |

With no note (Skip), the envelope rows drop out and the tokens still travel. The program card's token carry (scores row to program card, 4.6) then continues the same tokens' journey.

**Entry** (`results-reveal`; times from `R0`; add 100 ms for time from `A`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Title and subtitle | `content-rise` block 0 | | none | Footer is live from `R0` |
| 160 / 10 | Scores card (frame, overline, legend, empty bars, names, tokens, insight) | `content-rise` block (`results-reveal` places it at 160) | Rows are not staggered; the bars carry the stagger | none | |
| 870 + 60·i from `A` (`Motion.reveal.barsAt`, `rowApart`; no cap), i = 0 to 5 | Bar fill i | `score-bars-grow`: fill translates from -100% to 0 inside a rounded `overflow: hidden` track, `dur-xslow` 600, `ease-out`. Rows in dimension order, not score order. Each starts as its token lands. | Numbers count in step | none | |
| same as bar | Number i | `count-up`: 0 to score over `dur-xslow`, `ease-out`, integers, tabular numerals | | none | |
| bar-end for each low row (`washAt` 1470 + 60·i) | The two lowest rows | `start-here-highlight`: neutral wash fades in over `dur-base`; star `scale-pop-from` 0.4 to 1 on `spring-pop` from +100 ms; name weight changes at once | Other rows unchanged | none | |
| 1170 from `A` | Last bar starts | | | | |
| about 1900 from `A` | Settled | Worst case: a low row is index 5, wash at 1770, star within 5% at about 1900 | | | |
| 240 / 14 | Footer "See your program" | `content-rise` last block (after the card it acts on) | | none | Live from `R0`, as 2.1 |

**Recorded exception.** Results settles at about 1900 ms against the 1570 to 1700 of the other reveals (`../feel-profile.md` section 4): it is the one earned reveal, it plays once, and a touch snaps it.

The insight paragraph is part of the card block and does not animate separately. Score values and the "Start here" rows are in the accessibility tree from `R0` with final values (`count-up` sets the final value as the `accessibilityLabel`).

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Anywhere (touch-down) | Snaps the exchange, the tokens in flight (they land in their rows), bars, numbers and start-here to final | none | Does not block the touch's own action |
| See your program | `ledge-press`, then `step-advance` | `tap` | Ignored |
| Rows, bars, tokens | Static (flat) | none | |

**Exit:** `step-advance` exit leg. Bars and numbers are already final or snap to final on the first frame of the exit.

**States**
- Scores missing (`dimensionScores` recovery path): a `skeleton-pulse` of the card's shape (six rows), not a spinner and not text. It cross-fades (`dur-fast`) to the card when the scores resolve, then `results-reveal` starts from its first beat. No footer while it shows.
- Fewer than two scores: the card renders without the "Start here" legend or highlight; bars still grow.
- Programmes prefetch (`usePrograms`) while this step is on screen, so 4.6 never waits.

**Reduce Motion:** Fade 100 ms, then final state: the envelope fades out as the scores fade in, the tokens appear in their rows, bars full length, numbers final, wash and star in place. No `spring-pop` on the star.

---

### 4.6 Results, step 2: program (`results.program`)

Contents: back icon, display "Your program", subtitle naming the two lowest dimensions, **one navy anchor card** (Best match tab with star, two dimension tokens, programme name, reason, meta, "Choose this program" and "Preview"), then "Or start with" and one alt row. Nothing scrolls.

**Entry** (from `A`, reading step)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 100 / 6 | Back icon, title, subtitle | `content-rise` block 0 | | none | |
| 180 / 11 | Navy card | `content-rise` block 1 (the card rises as one piece; its buttons and tokens do not stagger inside it) | One navy anchor per screen | none | Live from 100 |
| 260 / 16 | "Or start with" and the alt row | `content-rise` block 2 | | none | |

**The deck's debut** (first landing by advancing; `Motion.table.debut`; times from the pan's end). This is the first deck the player sees: there is none in the quiz.

| t ms | Target | Effect | Haptic |
| --- | --- | --- | --- |
| 80 / 130 / 180 | Three card backs | Slide out from under the navy card, top one first, to (5, 7, 1.2), (10, 13, 2.4), (15, 18, 3.4) dp and degrees, on `spring-pop`. A touch lands them | none |

Back to this screen (from the overview or the account), the deck is at rest. Reduce Motion: at rest.

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Choose this program | `ledge-press` button; writes `selectedProgram` (and the recovered scores if needed); the **shelve**: the card and its deck fly into the corner deck, face down, landing on the sealed envelope if one waits there; `step-advance` past the overview 60 ms in | `tap` | Ignored |
| Preview | Text button, then `step-advance` with that programme: a plain pan, the header's card and deck drawn as on the results (no `morph`, nothing carried) | none | Ignored |
| Alt row | `ledge-press` option geometry, then `step-advance` with that programme | `tap` | Ignored |
| Back icon | `step-back` to `results.scores` (bars and numbers render final, no replay) | `tap` | |

**Exit:** `step-advance` exit leg. The choice is written on release, so returning from the overview finds it still marked.

**States**
- Programmes loading (prefetch missed): `skeleton-pulse` in the navy card and alt row slots, cross-fade `dur-fast` to content. Title and back icon live meanwhile. If no programme is eligible, ranked-order fallback; the card rises as normal.
- Error loading programmes: paper `StateView` (error) in the card slot with "Try again" (`button-loading`); back stays live.

**Reduce Motion:** Fade 100 ms, no stagger.

---

### 4.7 Program overview

Contents: back icon; **the program's card on its deck** as the header (the results' navy card without its buttons: Best match tab, tokens, name as the screen's heading, reason, meta; `onboarding-arrivals-lab.html`); the tagline if set; **mini-track** (four dimension discs with connectors); the four-week path; footer "Create account & start week 1", which **shelves** the card and deck into the corner deck as "Choose this program" does (so the deck is on screen at every step from the program on).

**Entry** (from `A`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 to 560 | The card and its deck | On the pan with the rest of the screen, not risen: drawn as they were on the results, nothing carried | | none | |
| 180 / 11 | Mini-track frame and connectors | `content-rise` block 1; connectors are static | | none | |
| 180 + 90·k / 11 + 5·k, k = 0 to 3 | Disc k | `mini-track-pop`: scale `scale-pop-from` 0.4 to 1 on `spring-pop` (peak about 1.13), `stagger-tile` left to right | Path below rises normally | none | |
| 260 / 16 | Path rows | `content-rise` block 2; the four rows add `stagger-item` 30 (first viewport only) | The path discs do not pop (avoids doubling the mini-track) | none | |
| 340 / 20 | Footer | `content-rise` last block | | none | Live from 100 |
| about 540 / 32 | Last disc within 5% | | | | |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Create account & start week 1 | `ledge-press`, then `step-advance` | `tap` (it records nothing; the commit is the bridge) | Ignored |
| Back icon | `step-back` to `results.program` | `tap` | |
| Mini-track discs, path rows | Static (flat) | none | |

**Exit:** `step-advance` exit leg.

**States:** a null `selectedProgram` (resume edge): the head renders without the name and the path slot is empty; the step is otherwise live.

**Reduce Motion:** Fade 100 ms; discs appear at once.

---

### 4.8 Account creation

Contents: back icon, title, subtitle, Apple, Google, "or", "Sign up with email", "Already have an account? Sign in". No footer. The Apple button is the HIG custom button on `ledge-press`.

**Entry** (from `A`; or `A` + 150 from welcome; held until the session check resolves, see states)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 100 / 6 | Back icon, title, subtitle | `content-rise` block 0 | | none | |
| 180 / 11 | Apple, Google, "or", email button | `content-rise` block 1; four rows at `stagger-item` 30 | | none | Live from 100 |
| 260 / 16 | Sign-in link | `content-rise` block 2 | | none | |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Apple, Google | `ledge-press` button, release starts the request, `button-loading` after `delay-spinner` on that button. Sibling auth buttons and the back icon go inert (disabled look: 50%, no travel) while a request is in flight | `tap` | Ignored while loading |
| Provider sheet cancelled | Spinner ends. No notice, no haptic (a cancel is not a failure). | none | |
| Sign up with email | `ledge-press`, then `inline-reveal`: the button fades `dur-fast`, the two fields rise (`dist-nudge`, `dur-base`, `stagger-item` 30) in its place, and the sign-in link shifts on `LinearTransition` `spring-settle` | `tap` | Button is gone |
| Email field | Focus moves here as the reveal starts; `field-focus` | none | |
| Create account / Sign in button | Dimmed until email and password are valid. Dimmed press: `field-error` on the first invalid field plus `warn`. Valid press: `ledge-press`, `button-loading`. | `tap` or `warn` | Ignored while loading |
| Sign in / Sign up link | Labels swap at once (Snap). No haptic. | none | Toggles back |
| Failure (any request) | `inline-notice` directly above the control group that failed (above Apple for social, above the submit for email): rise `dist-nudge`, `dur-base`; `warn`; the previous notice is removed first (`dur-fast`). "Retry" appears inside it when `retryUserId` is set and runs `button-loading`. | `warn` | |
| Sign-up needs email confirmation | Informational `inline-notice`, **no `warn`** (nothing failed) | none | |
| Success | `step-advance` (reading) to the trial, or `overlay-fade` root swap for a returning user | none | |

**Exit:** `step-advance` exit leg. Keyboard dismisses at `A`. The account is created on release, before the exit begins, so nothing is lost if the app is killed.

**States**
- Loading (the session check): content holds at opacity 0 until `supabase.auth.getSession()` resolves (a local read), then runs the entry sheet. An already-signed-in user never sees the form: `syncAndAdvance` runs and the next step arrives straight over the exit leg.
- Pending: only the pressed button shows `button-loading`; siblings dim.
- Error: `inline-notice` as above. No `Alert`: the notice sits above the control, clear of the keyboard.
- Disabled: only while a request is in flight.
- Empty: n/a.

**Reduce Motion:** Fade 100 ms; `inline-reveal` is a Snap; spinners stay.

---

### 4.9 Trial

Contents: back icon, display "Your first week is on us", subtitle, a timeline card (Today, Day 5, Day 7), footer "Start my free week". It promises the week and sells nothing.

**Entry** (from `A`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 100 / 6 | Back icon, title, subtitle | `content-rise` block 0 | | none | |
| 180 / 11 | Timeline card | `content-rise` block 1; the three rows add `stagger-item` 30 (180, 210, 240) | The line and dots are static | none | |
| 260 / 16 | Footer | `content-rise` last block | | none | Live from 100 |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Start my free week | `ledge-press`, then `step-advance` | `tap` (not `press`: no record changes) | Ignored |
| Back icon | `step-back`. When `session` is set the wizard skips the account step, so back lands on the overview (section 8, item 2). | `tap` | |

**Exit:** `step-advance` exit leg.

**States:** none. No loading, no error, no `success`.

**Reduce Motion:** Fade 100 ms.

---

### 4.10 Bridge

Contents: back icon, the program's deck at the top right (no count), dimension chip for the lowest score, display "Your first action", the week track (five tiles, today lavender, no ring, **no caption row**), the dealt card (navy front, dealt with `deal-in`), "Why this one" card, then **the board**: "The board" overline, "{weeks} weeks · {days} daily actions", and a row of five per week under its theme line (week 1 "· now" with its outcome; weeks ahead plain, "Day {n}" at the right, no press). Footer "Start day 1". The quietest screen in the flow.

**Entry** (from `A`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 100 / 6 | Back icon, chip, title | `content-rise` block 0 (chip and title at `stagger-item` 30) | | none | |
| 180 / 11 | Week track | `content-rise` block 1. **No `today-ring-pulse`**: Today owns it a moment later. | | none | |
| 260 / 16 | "Why this one" card | `content-rise` block 2 | | none | |
| 340 / 20 | Dealt card | **`deal-in`** in block 3's slot (`dist-deal`, `rot-deal`, `spring-card`); lands at about 590. The bridge's signature beat. | | none | Pressable from its frame 0 (`card-flip`, `tap`) |
| 420 / 25 | The board | `content-rise` block 5, under the fold on most phones. Nothing on it presses. | | none | |
| 420 / 25 | Footer | `content-rise` last block (cap 320 + 100) | | none | Live from 100 |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Dealt card | `ledge-press` card, `press-card` 10, then `card-flip` | `tap` | Flips back |
| Commit to day 1 | `mark-done-commit` (4.11) | `press` | Ignored while loading |
| Back icon | `step-back`. Inert while a commit is in flight. | `tap` | |

**Exit:** the handoff (4.11). Back uses 2.2.

**States**
- Action not yet loaded: the dealt-card slot is empty, no spinner (a spinner under a commit button flickers at the worst moment). The card deals in when `useAction` resolves. The "Why this one" card waits for the action too; both rise together.
- Commit loading and error: 4.11.

**Reduce Motion:** Fade 100 ms; `card-flip` is a 100 ms cross-fade between faces.

---

### 4.11 Handoff: "Commit to day 1" to the first Today

Onboarding ends and the daily loop begins.

**Sequence** (`P` = touch-down on Commit; `W` = the moment `handleComplete` resolves, including `invalidateQueries`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| P + 0 / 0 | Commit button | `ledge-press` button, `press-control` 6 | Back icon and card go inert (`committing`) | **`press`** (medium impact) on the press frame (`onPressIn`) | Button live |
| P + release | Write starts | `saveOnboardingAnswers`, `completeOnboarding`, `refreshProfile`, `invalidateQueries` | Bridge content does not move | none | Repeat presses ignored |
| release + 150 / 9 | Commit button | `button-loading` (`delay-spinner`): label fades, spinner fades in, face rests. Skipped if `W` comes sooner. | | none | |
| W + 0 / 0 | The cut | The profile refresh flips the app to home and the camera cuts to Today in the same render: the bridge is gone at once, with no pan, no fade and nothing carried over | Today is already its first-run self on its first frame (data-ready, below) | none | |
| W + 100 + 80·i / 6 + 5·i, i = 0 to 4 | Today's blocks | `content-rise` in reading order, 12 dp over `dur-base` 250: the numeral and streak (0), the week track (1), the card already in place (2; **no `deal-in`**: dealt on the bridge), the day's first-run button (`firstRunCta`) in the content under the card (3), "Shuffle" when there is one (4). `today-ring-pulse` on today's tile follows the tile's own appearance | | none | Card pressable and button live as each lands |
| W + 420 / 25 | Tab bar | Rises from below over `dur-slow` 400, `ease-out` (`Motion.table.tabArriveAt`): last, starting with the fifth block, so the largest motion on screen does not lead the week track | | none | |
| W + 820 / 49 | Settled | The tab bar has landed (the last block landed at W + 670) | | none | |
| W + 350 / 21 | VoiceOver | Focus moves to Today's "Day 1" numeral | | | |

**Nothing is carried.** The bridge's card and track stay on the bridge; Today draws its own, the card on its face and the track with its caption ("Week 1 · {theme}") and Board piece. The arrival is the open day's, not the app's: the first open day Today draws with it spends it, so a later mount of that day (a day roll-over, a tab return, a relaunch) is in place and does not rise again. If what Today drew was not an open day (an error, no program), the arrival is cleared once the camera has left Today.

The press is `press` on frame 0 and the arrival is silent: **haptics answer a touch or a record change, never an arrival.** The commit is the record change, so the haptic is already spent. The cut comes when the profile refresh flips the app to home.

**What Today must receive**

| # | Today receives | Why |
| --- | --- | --- |
| 1 | `userProgress` fresh (`completedActions` 0, `currentDay` 1, the programme with its weeks), the latest program, the profile row (scores, living situation) and the program's completions, all in the query cache before the cut. `handleComplete` awaits `invalidateQueries` on the first three and a `prefetchQuery` of the completions, then `refreshProfile`, which flips the app to home. Day 1's action was fetched for the bridge; the Today page copy is read by Today itself. | No skeleton, no "no active program" flash over the deal. If any is still missing at mount, Today holds `T0` on the plain canvas for up to `delay-spinner` before it shows a skeleton. |
| 2 | `lastDealtDay = 1` **already set**: "Commit to day 1" writes it (same key as `today.md`, `lastDealt:<user>:<program>`) when the commit succeeds, so "deal on a new day-number" skips day 1 with no special case. | The card was dealt on the bridge; dealing it again would repeat. |
| 3 | No `success` on arrival. | Haptics never answer an arrival. |
| 4 | The `firstRunCta` copy for the day's button ("Begin day 1" in Studio, "Mark day 1 done" as the fallback). | |
| 5 | `useReduceMotion` seeded synchronously. | An async seed can play one frame of motion. |
| 6 | The status bar already dark (set when welcome's night ended). | |
| 7 | Today tab selected (the index redirect to `/today`). | |
| 8 | `onboarding_completed` already fired by the wizard. Today fires nothing on arrival. | |

**Failure** (a write or a refetch throws)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic |
| --- | --- | --- | --- | --- |
| release + n | Commit button | `button-loading` ends; face back to rest | | none |
| same frame | Notice | `inline-notice` directly above the button ("Couldn't save. Try again."): rise `dist-nudge`, `dur-base`; `accessibilityRole="alert"` | Siblings push on `LinearTransition` | `warn` |
| | State | The user stays on the bridge, back icon and card live again. Nothing is optimistic: no enrolment shown, no wizard fade started. The next press removes the notice (`dur-fast`). | | |

**Reduce Motion:** The cut is the same. Today's blocks fade in together over 100 ms with no stagger and no travel, the tab bar is simply there, and the ring is absent; `press` and `warn` unchanged.

---

### 4.12 Paywall (outside the wizard, same vocabulary)

The paywall (`components/paywall/paywall-screen.tsx`) mounts after onboarding: dismissible after the first week's five actions, and a hard gate on day 8. Contents: display title, subtitle, one navy pitch card with three ticks, two plan cards (Annual preselected, Monthly), links (Restore purchase, Terms, Privacy, and Not now where dismissible), footer Continue plus a billing caption. The RevenueCat-hosted paywall (`hostedPaywall`) has no choreography beyond `overlay-fade`.

**Arrival** (all three states share it; `T0` = the overlay mounting)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Overlay | `overlay-fade` enter `dur-base` 250, `ease-out`: week celebration cross-fades onto it (prompt), or a root swap (gate). Opaque canvas. | Beneath screen inert | none | Live from frame 0 |
| 0 / 0 | Title and subtitle | `content-rise` block 0 | | none | |
| 80 / 5 | Navy pitch card | `content-rise` block 1; ticks at `stagger-item` 30 | One navy anchor | none | |
| 160 / 10 | Plan cards (or state slot) | `content-rise` block 2; two rows at `stagger-item` 30 | | none | |
| 240 / 14 | Links | `content-rise` block 3 | | none | |
| 320 / 19 | Footer Continue and caption | `content-rise` last block | | none | |

**Prompt** (`paywall.prompt`): all of the above plus "Not now".

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Plan card | `ledge-press` option plus `select-mark` (plan variant). The preselected plan has no pop on arrival. | `select`, only on change | Re-tap of the selected plan: travel only |
| Continue | `ledge-press`, then `button-loading` after `delay-spinner` (the native store sheet covers it). Success: `success`, then `overlay-fade` exit `dur-fast` to Today. Cancelled: spinner ends, nothing else (no notice, no haptic). | `press` (T2, purchase confirm), then `success` on purchase | Ignored while loading |
| Restore purchase | Link; spins the Continue button. Success: `success`, dismiss. Failure: `inline-notice` plus `warn`. | none on press | |
| Not now | Link; `overlay-fade` exit | none | |
| Terms, Privacy | Link; opens the browser | none | |

**Gate** (`paywall.gate`): as the prompt with **no Not now**. Failure shows `inline-notice` ("Purchase failed. Please try again.") with `warn`, directly above the footer button. When the entitlement flips, the gate lifts by `overlay-fade` root swap (enter 250) to tabs; Today then runs its normal `day-arrival`.

**Nothing to sell** (`paywall.nothing-to-sell`): the plans slot holds a `StateView` (offline mark with a wifi-slash badge, "Plans aren't available right now") which rises as block 2. Continue is the way through: `tap`, no purchase; prompt leaves by `overlay-fade` exit, gate by the session bypass and an `overlay-fade` root swap. No `warn` (an empty store is not caused by a touch).

**States**

| State | Treatment |
| --- | --- |
| Loading plans (`isLoading`) | `skeleton-pulse` over two plan-card shapes. Continue is dimmed and **not** live (`disabled`: it would dismiss the gate). Cross-fade `dur-fast` to the plans, or to the `StateView`. `button-enable` on the footer when plans resolve. |
| Purchase pending | `button-loading` on Continue; plan cards inert |
| Purchase error | `inline-notice` plus `warn` |
| Nothing to sell | As above |
| Hosted paywall | No choreography; `overlay-fade` only |

**Reduce Motion:** Fade 100 ms; `success` unchanged; skeleton static at full opacity.

---

## 5. Haptic ledger for the whole flow

| Moment | Haptic |
| --- | --- |
| Any filled button, icon button, alt row, card | `tap` |
| Option, checkbox, plan card, only when the selection changes | `select` |
| Failed submit (validation or request after a press) | `warn` |
| Commit to day 1 | `press` |
| Purchase confirm, then success | `press`, then `success` |
| Arrivals, `results-reveal`, `deal-in`, `welcome-ambient`, `night-exit` | none |
| Links, text buttons, typing, scroll, disabled controls | none |

One `warn` per failed release; a `tap` and a `warn` never share a touch (a dimmed Continue fires `warn` only). `haptics.ts` enforces `gap-haptic-min` 80 ms.

---

## 6. VoiceOver and accessibility summary

| Moment | Rule |
| --- | --- |
| Step change | Focus to the heading once its own block has landed (350 ms from `A`). No effect moves a focused element out from under it. |
| Auto-advance | Off when a screen reader or Switch Control is on: Continue is the only way on. |
| Errors | `announceForAccessibility` on `field-error`, `inline-notice`; `accessibilityRole="alert"` |
| Results | Rows read final values from the start; the star row says "Start here" |
| Selection | `accessibilityRole` radio or checkbox with `accessibilityState={{ selected }}`; the marker shape is the non-colour cue |
| Hit areas | Back icon and every button at least 44 pt (`hitSlop`) |
| Dimmed Continue | Not `accessibilityState.disabled`: it is live, and the error explains itself |

---

## 7. Reduce Motion, summary

Same end state always. Group slides and blocks become a 100 ms fade (Fade). Press travel, marker pop, `tray-token-land` (the token appears in its socket with a 100 ms fade), `score-bars-grow`, `count-up`, `mini-track-pop`, `start-here-highlight`, `button-enable` become Snap. The `welcome-ambient` field and glow are shown still. The `night` ground swap and `overlay-fade` are 100 ms. Spinners stay. Haptics are unchanged. `delay-advance` is unchanged. `deal-in` is a 100 ms fade of the card in place and `today-ring-pulse` is not drawn.

---

## 8. Implementation: the wizard and step shell

Reanimated 4, expo-router. The wizard is state-driven (not routes); `AppShell` in `app/_layout.tsx` owns the root swap.

1. **Tokens and haptics.** `constants/motion.ts` matches catalogue section 1.6; `utils/haptics.ts` provides `tap`, `warn`, `tick` with the 80 ms gap; `Rise` defaults to `Motion.easing.out`. `useReduceMotion` seeds from the synchronous Reanimated value.
2. **Wizard history and direction.** A trail of indices: advance pushes, back pops, and back skips `accountCreationStep` when `session` is set. Direction is written to a shared value in the handler before `setCurrentStep`: `directionSV.set(isBack ? -1 : 1)`. The exit worklet needs the direction **at unmount time**, and the unmounting element's props are from its last render, so a prop read would exit the wrong way on back. Handlers that write shared values are not wrapped in `useCallback`.
3. **Flattened steps** in `flatten-steps.ts`: a preamble is its own step (`${_key}:preamble`). Results are two steps, `results.scores` and `results.program`, each a step in the Sanity flow. `getStepId`, the quiz counters in `wizard.tsx` (`quizCount` skips the preamble) and `flatten-steps.check.mjs` follow. This is the resume contract; both functions change together.
4. **`StepTransition`** wraps the keyed step: an `Animated.View` with `entering` and `exiting` as small worklets (not a built-in preset) that read `directionSV` and `reduceMotion`. Exit: opacity 1 to 0 and translateX to `-dist-rise * dir`, `dur-fast`, `ease-in`. Enter, forward on a question step or any back: group slide `dist-slide`; enter, forward on a reading step: none (blocks drive). Under Reduce Motion pass `ReduceMotion.Never` and run the 100 ms opacity path directly. `pointerEvents="none"` on the exiting element; verify on device that an exiting view cannot take a touch.
5. **Frame key vs step key.** `wizard.tsx` keys `StepScreen` by `frameKey(step)`: the constant `"quiz"` for question steps, the step id for every other type. `QuizStepScreen` stays mounted from question to question and renders its own `StepTransition key={stepId}` around the group. Per-question local state (`error`) lives in a `QuestionBody` child keyed by the step id so it resets. The top row and footer stay still without leaving `ScreenShell`.
6. **`ScreenShell`** has a `topRow` slot (back icon plus tray) rendered outside the transition; a `footerState` of `ready`, `dimmed` or `loading` with an `onDimmedPress`; and a `skip` signal (shared value set from `onTouchStartCapture`) that `Rise` and the results clock read. Back is the top-row icon, never a text button.
7. **`Rise`** reads the transition context: forward reading step, block n, delay `100 + min(80·n, 320)`; question or back, no per-block animation. Footer last. Steps advance through the exit leg, never `setTimeout(onNext, ...)`.
8. **Quiz auto-advance** lives in `QuizStepScreen`: `select_one` `onChange` writes the answer and, if the value changed and no screen reader is active, starts a timer held in a ref (`delay-advance`). The timer clears in the effect cleanup, on back, on a new pick and on Continue; an `advancedRef` guard blocks a double advance. Read `AccessibilityInfo.isScreenReaderEnabled()` and subscribe to `screenReaderChanged`.
9. **The tray** is state the wizard writes (`useTrayWriter`, `StepHud.tray`: `filled`, `now`, `landing`), computed from the flat step list by `trayHeld` in `rounds.ts`, and drawn by `Tray` (`ui/tray.tsx`) in the top row. A round's token is one `CarrySlot` (`tok:<dimension>`) on the plate and one in its socket, so a round end carries it across; the first hydrated value is set at rest. `ProgressCtx` and `QuizBar` are gone, and `quizStep.showProgressBar` is not read.
10. **Results** owns one clock shared value per row (`useResultsClock`): bars are translated fills inside rounded `overflow: hidden` tracks, numbers use `Animated.createAnimatedComponent(TextInput)` with `useAnimatedProps({ text })` and `editable={false}`, the star uses `spring-pop`. The `skip` signal calls `cancelAnimation` and sets final values.
11. **Night ground.** `wizard.tsx` holds `night` as a shared value (1 when the current step is welcome). Ground uses `interpolateColor(night, [0, 1], [canvas, navy])` from `Colors`, so dark mode is right. `night-exit` is `night.set(withTiming(0, { duration: Motion.duration.slow, easing: Motion.easing.out }))`; the status-bar switch at 200 ms is driven from `useAnimatedReaction` with `scheduleOnRN`, not a `setTimeout`.
12. **Welcome field and glow.** Per catalogue `welcome-ambient`: a seeded layout of 34 `Animated.View`s, each on one Reanimated loop offset by its own phase; the glow in one Skia canvas (or a pre-rendered blurred image); the quiet zone from the copy block's `onLayout`. Pause on blur and on backgrounding; Static under Reduce Motion.
13. **Cut and fresh arrival** in `AppStage` (`app/index.tsx`): the wizard and Today are two regions of one stage, and the hand-off is `go("today")`, a cut. `fresh` is set in the commit that starts it, so Today mounts already knowing it; the first open day to mount with it reports it spent (`onArrived`). The stage rises the tab bar (`tabsArrive`) as it appears. Bridge `handleCommit` calls `haptics.press()` from `onPressIn`.
14. **Today first run** persists `lastDealtDay`; no ruler reveal and no arrival `success`; `useDayArrival()` handles the first-run form.

React Compiler rules for every item: shared values are written in handlers and effects with `.set()` and read with `.get()` outside worklets; hooks run before any early return; `StepScreen` stays the single resolver, so nothing resolves a step component into a render-scoped variable; `StepTransition` and `Rise` take `children` and do not return a chosen component. No timer is created during render.

---

## 9. Open questions

| # | Question | Why it matters | Default used |
| --- | --- | --- | --- |
| Q1 | What is the order of the live Sanity onboarding flow? The wizard's comments put the account step at index 1 ("runs before the quiz"); the Design system page and this doc put it after the overview. | Decides whether 4.8 follows welcome or the overview, and how often the signed-in pass-through runs. | Reference order |
| Q2 | Is `completeOnboarding` plus `saveOnboardingAnswers` safe to run twice? (A retry after a failed `refreshProfile` repeats both.) | The bridge's `inline-notice` invites an immediate retry. | Assumed idempotent |
