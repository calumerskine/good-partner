# Onboarding: interaction and feel

Vocabulary: `../effects-catalog.md` (tokens, haptics, effects, transition map). Reasoning and tiers: `../feel-profile.md`. Screen contents: the [Design system](../../index.html#sc-onboarding) page, Onboarding and Paywall. Effects and tokens are cited by catalogue name.

---

## 1. Intent

Onboarding feels **weighty** without being slow, and **kind**: nothing nags, nothing pays out. Four stages. **Night**: welcome is the one place the background lives: a slow glow behind a still logo, and a field of faint periwinkle shapes that come and go. **Daylight**: the preamble and the quiz are `Present` at the low end: only the press, the pick and a 24 px group slide run; a question costs at most 350 ms. **A beat that is earned**: the scores step is the only place numbers grow, as a staircase of bars, not a fanfare. **Arrival**: the bridge is a still page with one lavender button. "Commit to day 1" is the only `press` in the flow, and the first `deal-in` is the reply. Feel words: **Weighty** (slab travel, never a wait), **Landing** (only pieces land: the marker, the mini-track discs, the star, the dealt card), **Earned** (size follows what the user did), **Kind** (a validation error is noted, not scolded; a failed write says the answers are safe).

Haptic volume follows frequency. A quiz answer is the most frequent event, so it gets the smallest haptic (`select`). Arrivals are silent in the hands.

---

## 2. Conventions and shared sheets

**Time origin.** `A` is the moment a step change starts: the finger-up on a Continue-type button, or the 350 ms mark of `quiz-auto-advance`. Each entry sheet is `t` from `A` unless it says `T0` (welcome only: the splash overlay unmounting). Frames are at 60 fps (`ms × 0.06`, rounded).

**Persistent chrome** (does not rise, slide or fade with a step): the quiz top row (back icon plus bar), the quiz footer CTA, the status bar. See section 8.

### 2.1 Shared sheet: `step-advance` (forward)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Outgoing step | `step-advance` exit leg: opacity 1 to 0, translateX 0 to `-dist-rise` (12 px), `dur-fast` 150, `ease-in` | Top row and footer CTA stay. Keyboard dismisses on this frame. | none beyond the pressed control's own | Old controls inert from frame 0 (a double Continue cannot skip a step) |
| 0 / 0 | `progress-spring` | Bar to its new % on `spring-settle` (question to question only) | Back icon still | none | n/a |
| 100 / 6 | Incoming, **question step** | One group: opacity 0 to 1, translateX `dist-slide` (24 px) to 0, `dur-base` 250, `ease-out`, no stagger | Top row still | none | New controls live from 100 ms |
| 100 + 80·n / 6 + 5·n (n capped at 4, so at most 420 / 25) | Incoming, **reading step**, block n | `content-rise`: opacity 0 to 1, translateY `dist-rise` to 0, `dur-base`, `ease-out`. Rows inside a block add `stagger-item` 30, cap six. Footer CTA is the last block. | Blocks below the fold render in place | none | Live from 100 ms; hit-testing follows the transform |
| 350 / 21 | VoiceOver | Focus moves to the step heading once the heading's own block has landed (not after the whole stagger) | | none | |

Skip: a touch-down anywhere on the incoming step snaps its pending blocks to their end state (the whole run is at most 570 ms).

### 2.2 Shared sheet: `step-back`

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Outgoing | Opacity 1 to 0, translateX 0 to +`dist-rise`, `dur-fast`, `ease-in` | Top row stays | `tap` (the icon button, on its press frame) | Old controls inert |
| 0 / 0 | `progress-spring` | Bar retreats on `spring-settle` with `overshootClamping` | | none | |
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
| 2 | preamble to **question 1** | Continue | `step-advance` (question entrance); bar track fades in with the group |
| 3 | question to question, single pick | Pick | `select-mark`, `delay-advance` 350, then `quiz-auto-advance` (`step-advance` + `progress-spring`) |
| 4 | question to question, many / number / text | Continue | `button-enable` earlier; `step-advance` + `progress-spring` |
| 5 | question to previous | Back icon | `step-back` + `progress-spring` |
| 6 | last question to **results.scores** | Pick or Continue | `step-advance` (reading), then `results-reveal` |
| 7 | results.scores to **results.program** | See your program | `step-advance` (reading) |
| 7b | results.program to results.scores | Back icon | `step-back` |
| 8 | results.program to **program overview** | Choose this program / Preview / alt row | `step-advance` (reading), then `mini-track-pop` |
| 8b | overview to results.program | Back icon | `step-back` |
| 9 | overview to **account** | Create account & start week 1 | `step-advance` (reading) |
| 9b | account (already signed in) | Pass-through | Account never paints. `step-advance` from the previous step lands straight on the next. |
| 10 | account choices to email form | Sign up with email | `inline-reveal` |
| 11 | account to **trial** | Account created | `step-advance` (reading) |
| 12 | trial to **bridge** | Start my free week | `step-advance` (reading). **No purchase, no `success`, no `inline-notice`.** |
| 13 | bridge to **Today** (first run) | Commit to day 1 | `mark-done-commit` (`press`), then `overlay-fade` root swap (wizard to tabs), then `day-arrival` first-run form, **no `deal-in`** (dealt on the bridge) |
| 14 | account sign-in (returning user) to Today | Sign-in succeeds | `overlay-fade` root swap, then Today's normal `day-arrival` or repeat-open fade |
| 15 | Relaunch into a saved step | App open | One 150 ms fade of the whole step. Bar sets without springing. |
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

One persistent frame (`QuizFrame`: back icon, bar, footer Continue) around a keyed group. The group holds the heading, optional subtext and the input as a single block.

**Progress bar.** `progress-spring` to `quizCount / total` on every question change. The bar track appears with the Q1 group (opacity only, `dur-base`, part of the group, no translate) and springs from 0. Hydration after a relaunch sets the value without springing.

#### 4.4.1 Entry, any question (from `A`)

As the question row of 2.1: old group out 0 to 150, new group in 100 to 350. Continue is **dimmed** (opacity 0.5, still pressable) unless the question is already answered.

#### 4.4.2 `select_one`, auto-advance

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Tapped option | `ledge-press` option, `press-control` 6. `select-mark`: frame and slab lavender at `dur-instant`; marker 0.3 to about 1.15 to 1 on `spring-pop` | Previous selection snaps off on the same frame | `select` on the press frame, only if the pick changed | Yes |
| 0 / 0 | Continue | `button-enable`: opacity 0.5 to 1 over `dur-fast` | | none | Yes (an early Continue press advances at once and cancels the timer) |
| 190 / 11 | Marker | Peak about 1.15 | | none | |
| 283 / 17 | Marker | Within 5% of rest | | none | |
| 350 / 21 | `delay-advance` ends | `quiz-auto-advance`: `step-advance` begins (exit leg 0, entrance 100); `progress-spring` begins; Continue dims back to 0.5 over `dur-fast` (reverse of `button-enable`) | | none | Old group inert |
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
| Continue | `step-advance` at once (0 ms), `progress-spring` | `tap` | Ignored |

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

Forward: 2.1 exit leg. Back: 2.2. The last question's exit leg also dismisses the bar's track (chrome of the old frame; the new step has no top row).

**States**
- Pre-answered (return or resume): marker at rest, Continue ready, bar at its value, no timer.
- Disabled: none. A dimmed Continue is live (`ledge-press` `dimmed`).
- Empty: n/a. A question with no options is a CMS error caught by `check:content`.

**Reduce Motion:** Group Fade 100 ms (no translate). Marker appears filled. Bar and enable are Snap. The 350 ms timer is unchanged (timing, not motion). `field-error` message appears at once.

---

### 4.5 Results, step 1: scores (`results.scores`)

Contents: display title, subtitle, one card: overline "Your scores", "Start here" legend (star), six score rows (token, name, bar, number), the insight paragraph; footer "See your program". No back icon: the quiz is finished.

`R0` = the step's arrival = `A + 100`. After the final question's auto-advance, `R0` is 450 ms after the pick.

**Entry** (`results-reveal`; times from `R0`; add 100 ms for time from `A`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Title and subtitle | `content-rise` block 0 | | none | Footer is live from `R0` |
| 160 / 10 | Scores card (frame, overline, legend, empty bars, names, tokens, insight) | `content-rise` block (`results-reveal` places it at 160) | Rows are not staggered; the bars carry the stagger | none | |
| 400 + min(80·i, 320) / 24 to 43, i = 0 to 5 | Bar fill i | `score-bars-grow`: fill translates from -100% to 0 inside a rounded `overflow: hidden` track, `dur-xslow` 600, `ease-out`. Rows in dimension order, not score order. Rows 4 and 5 both start at 720 (the cap). | Numbers count in step | none | |
| same as bar | Number i | `count-up`: 0 to score over `dur-xslow`, `ease-out`, integers, tabular numerals | | none | |
| bar-end for each low row (1000 + min(80·i, 320)) | The two lowest rows | `start-here-highlight`: neutral wash fades in over `dur-base`; star `scale-pop-from` 0.4 to 1 on `spring-pop` from +100 ms; name weight changes at once | Other rows unchanged | none | |
| 1320 / 79 | Last bar lands | | | | |
| about 1570 to 1700 / 94 to 102 | Settled | Worst case: a low row is index 4 or 5, wash done at 1570, star within 5% at about 1700 | | | |
| 240 / 14 | Footer "See your program" | `content-rise` last block (after the card it acts on) | | none | Live from `R0`, as 2.1 |

The insight paragraph is part of the card block and does not animate separately. Score values and the "Start here" rows are in the accessibility tree from `R0` with final values (`count-up` sets the final value as the `accessibilityLabel`).

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Anywhere (touch-down) | Snaps bars, numbers and start-here to final | none | Does not block the touch's own action |
| See your program | `ledge-press`, then `step-advance` | `tap` | Ignored |
| Rows, bars, tokens | Static (flat) | none | |

**Exit:** `step-advance` exit leg. Bars and numbers are already final or snap to final on the first frame of the exit.

**States**
- Scores missing (`dimensionScores` recovery path): a `skeleton-pulse` of the card's shape (six rows), not a spinner and not text. It cross-fades (`dur-fast`) to the card when the scores resolve, then `results-reveal` starts from its first beat. No footer while it shows.
- Fewer than two scores: the card renders without the "Start here" legend or highlight; bars still grow.
- Programmes prefetch (`usePrograms`) while this step is on screen, so 4.6 never waits.

**Reduce Motion:** Fade 100 ms, then final state: bars full length, numbers final, wash and star in place. No `spring-pop` on the star.

---

### 4.6 Results, step 2: program (`results.program`)

Contents: back icon, display "Your program", subtitle naming the two lowest dimensions, **one navy anchor card** (Best match tab with star, two dimension tokens, programme name, reason, meta, "Choose this program" and "Preview"), then "Or start with" and one alt row. Nothing scrolls.

**Entry** (from `A`, reading step)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 100 / 6 | Back icon, title, subtitle | `content-rise` block 0 | | none | |
| 180 / 11 | Navy card | `content-rise` block 1 (the card rises as one piece; its buttons and tokens do not stagger inside it) | One navy anchor per screen | none | Live from 100 |
| 260 / 16 | "Or start with" and the alt row | `content-rise` block 2 | | none | |

**Interactions**

| Control | Effect | Haptic | Second tap |
| --- | --- | --- | --- |
| Choose this program | `ledge-press` button; writes `selectedProgram` (and the recovered scores if needed), then `step-advance` | `tap` | Ignored |
| Preview | Text button, then `step-advance` with that programme | none | Ignored |
| Alt row | `ledge-press` option geometry, then `step-advance` with that programme | `tap` | Ignored |
| Back icon | `step-back` to `results.scores` (bars and numbers render final, no replay) | `tap` | |

**Exit:** `step-advance` exit leg. The choice is written on release, so returning from the overview finds it still marked.

**States**
- Programmes loading (prefetch missed): `skeleton-pulse` in the navy card and alt row slots, cross-fade `dur-fast` to content. Title and back icon live meanwhile. If no programme is eligible, ranked-order fallback; the card rises as normal.
- Error loading programmes: paper `StateView` (error) in the card slot with "Try again" (`button-loading`); back stays live.

**Reduce Motion:** Fade 100 ms, no stagger.

---

### 4.7 Program overview

Contents: back icon, overline "Your program", display programme name, meta chips; **mini-track** (four dimension discs with connectors); the four-week path; footer "Create account & start week 1".

**Entry** (from `A`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 100 / 6 | Back icon, overline, name, meta | `content-rise` block 0 | | none | |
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

Contents: back icon, dimension chip for the lowest score, display "One action a day. Starting now.", the week track (Week 1 of 4, today lavender, no ring), "Why this one" card, the dealt card (navy front, dealt with `deal-in`), footer "Commit to day 1". The quietest screen in the flow.

**Entry** (from `A`)

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 100 / 6 | Back icon, chip, title | `content-rise` block 0 (chip and title at `stagger-item` 30) | | none | |
| 180 / 11 | Week track | `content-rise` block 1. **No `today-ring-pulse`**: Today owns it a moment later. | | none | |
| 260 / 16 | "Why this one" card | `content-rise` block 2 | | none | |
| 340 / 20 | Dealt card | **`deal-in`** in block 3's slot (`dist-deal`, `rot-deal`, `spring-card`); lands at about 590. The bridge's signature beat. | | none | Pressable from its frame 0 (`card-flip`, `tap`) |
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
| W + 0 / 0 | Wizard layer | `overlay-fade` exit: opacity 1 to 0 over `dur-fast` 150, `ease-in`; inert from frame 0 | Tabs layer mounts beneath, fully data-ready | none | |
| W + 0 / 0 | Tabs layer | `overlay-fade` enter: opacity 0 to 1 over `dur-base` 250, `ease-out`, on an opaque canvas so the window never shows | | none | |
| W + 100 / 6 | Today | First-run form: numeral `content-rise` at T0; the week track at T0 + 80; the card already in place, `content-rise` at T0 + 160 (**no `deal-in`**: dealt on the bridge); footer "Begin day 1" at T0 + 320; `today-ring-pulse` at T0 + 420. No streak piece (streak 0). | Native tab bar already in place | none | Card pressable from T0 + 160; footer live from T0 |
| W + 100 + 820 / 55 | Settled | | | none | |
| W + 350 / 21 | VoiceOver | Focus moves to Today's "Day 1" numeral | | | |

The press is `press` on frame 0 and the arrival is silent: **haptics answer a touch or a record change, never an arrival.** The commit is the record change, so the haptic is already spent. The root swap starts when `onComplete` sets `onboardingDone`.

**What Today must receive**

| # | Today receives | Why |
| --- | --- | --- |
| 1 | `userProgress` fresh (`completedActions` 0, `currentDay` 1, the programme with its weeks), `useAction` for day 1, the Today page copy, all in the query cache before the tabs mount. `handleCommit` awaits `invalidateQueries` and `ensureQueryData` for the Today page copy. | No skeleton, no "no active program" flash over the deal. If any is still missing at mount, Today holds `T0` on the plain canvas for up to `delay-spinner` before it shows a skeleton. |
| 2 | `lastDealtDay = 1` **already set**: "Commit to day 1" writes it (same key as `today.md`, `lastDealt:<user>:<program>`) when the commit succeeds, so "deal on a new day-number" skips day 1 with no special case. | The card was dealt on the bridge; dealing it again would repeat. |
| 3 | No `success` on arrival. | Haptics never answer an arrival. |
| 4 | `firstRunCopy` strings ("Begin day 1" and its caption). | |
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

**Reduce Motion:** The wizard and tabs layers cross-fade over 100 ms; Today shows its end state (card dealt, ring absent); `press` and `warn` unchanged.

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

Same end state always. Group slides and blocks become a 100 ms fade (Fade). Press travel, marker pop, `progress-spring`, `score-bars-grow`, `count-up`, `mini-track-pop`, `start-here-highlight`, `button-enable` become Snap. The `welcome-ambient` field and glow are shown still. The `night` ground swap and `overlay-fade` are 100 ms. Spinners stay. Haptics are unchanged. `delay-advance` is unchanged. `deal-in` is a 100 ms fade of the card in place and `today-ring-pulse` is not drawn.

---

## 8. Implementation: the wizard and step shell

Reanimated 4, expo-router. The wizard is state-driven (not routes); `AppShell` in `app/_layout.tsx` owns the root swap.

1. **Tokens and haptics.** `constants/motion.ts` matches catalogue section 1.6; `utils/haptics.ts` provides `tap`, `warn`, `tick` with the 80 ms gap; `Rise` defaults to `Motion.easing.out`. `useReduceMotion` seeds from the synchronous Reanimated value.
2. **Wizard history and direction.** A trail of indices: advance pushes, back pops, and back skips `accountCreationStep` when `session` is set. Direction is written to a shared value in the handler before `setCurrentStep`: `directionSV.set(isBack ? -1 : 1)`. The exit worklet needs the direction **at unmount time**, and the unmounting element's props are from its last render, so a prop read would exit the wrong way on back. Handlers that write shared values are not wrapped in `useCallback`.
3. **Flattened steps** in `flatten-steps.ts`: a preamble is its own step (`${_key}:preamble`). Results are two steps, `results.scores` and `results.program`, each a step in the Sanity flow. `getStepId`, the quiz counters in `wizard.tsx` (`quizCount` skips the preamble) and `flatten-steps.check.mjs` follow. This is the resume contract; both functions change together.
4. **`StepTransition`** wraps the keyed step: an `Animated.View` with `entering` and `exiting` as small worklets (not a built-in preset) that read `directionSV` and `reduceMotion`. Exit: opacity 1 to 0 and translateX to `-dist-rise * dir`, `dur-fast`, `ease-in`. Enter, forward on a question step or any back: group slide `dist-slide`; enter, forward on a reading step: none (blocks drive). Under Reduce Motion pass `ReduceMotion.Never` and run the 100 ms opacity path directly. `pointerEvents="none"` on the exiting element; verify on device that an exiting view cannot take a touch.
5. **Frame key vs step key.** `wizard.tsx` keys `StepScreen` by `frameKey(step)`: the constant `"quiz"` for question steps, the step id for every other type. `QuizStepScreen` stays mounted from question to question and renders its own `StepTransition key={stepId}` around the group. Per-question local state (`error`) lives in a `QuestionBody` child keyed by the step id so it resets. The top row and footer stay still without leaving `ScreenShell`.
6. **`ScreenShell`** has a `topRow` slot (back icon plus bar) rendered outside the transition; a `footerState` of `ready`, `dimmed` or `loading` with an `onDimmedPress`; and a `skip` signal (shared value set from `onTouchStartCapture`) that `Rise` and the results clock read. Back is the top-row icon, never a text button.
7. **`Rise`** reads the transition context: forward reading step, block n, delay `100 + min(80·n, 320)`; question or back, no per-block animation. Footer last. Steps advance through the exit leg, never `setTimeout(onNext, ...)`.
8. **Quiz auto-advance** lives in `QuizStepScreen`: `select_one` `onChange` writes the answer and, if the value changed and no screen reader is active, starts a timer held in a ref (`delay-advance`). The timer clears in the effect cleanup, on back, on a new pick and on Continue; an `advancedRef` guard blocks a double advance. Read `AccessibilityInfo.isScreenReaderEnabled()` and subscribe to `screenReaderChanged`.
9. **Progress** is a shared value on `ProgressCtx`, set with `withSpring(target, Motion.spring.settle)` (clamped on back), and set without animation on the first hydrated value. The bar lives in the top row.
10. **Results** owns one clock shared value per row (`useResultsClock`): bars are translated fills inside rounded `overflow: hidden` tracks, numbers use `Animated.createAnimatedComponent(TextInput)` with `useAnimatedProps({ text })` and `editable={false}`, the star uses `spring-pop`. The `skip` signal calls `cancelAnimation` and sets final values.
11. **Night ground.** `wizard.tsx` holds `night` as a shared value (1 when the current step is welcome). Ground uses `interpolateColor(night, [0, 1], [canvas, navy])` from `Colors`, so dark mode is right. `night-exit` is `night.set(withTiming(0, { duration: Motion.duration.slow, easing: Motion.easing.out }))`; the status-bar switch at 200 ms is driven from `useAnimatedReaction` with `scheduleOnRN`, not a `setTimeout`.
12. **Welcome field and glow.** Per catalogue `welcome-ambient`: a seeded layout of 34 `Animated.View`s, each on one Reanimated loop offset by its own phase; the glow in one Skia canvas (or a pre-rendered blurred image); the quiet zone from the copy block's `onLayout`. Pause on blur and on backgrounding; Static under Reduce Motion.
13. **Root swap and handoff** in `AppShell`: `Wizard` and the tabs layer sit in `Animated.View`s with `exiting` (150, `ease-in`) and `entering` (250, `ease-out`), both over an opaque canvas. **Verify on device** that `NativeTabs` follows the opacity of a JS wrapper; if not, hold the native tab bar hidden until the wizard layer has gone. Bridge `handleCommit` calls `haptics.press()` from `onPressIn`.
14. **Today first run** persists `lastDealtDay`; no ruler reveal and no arrival `success`; `useDayArrival()` handles the first-run form.

React Compiler rules for every item: shared values are written in handlers and effects with `.set()` and read with `.get()` outside worklets; hooks run before any early return; `StepScreen` stays the single resolver, so nothing resolves a step component into a render-scoped variable; `StepTransition` and `Rise` take `children` and do not return a chosen component. No timer is created during render.

---

## 9. Open questions

| # | Question | Why it matters | Default used |
| --- | --- | --- | --- |
| Q1 | What is the order of the live Sanity onboarding flow? The wizard's comments put the account step at index 1 ("runs before the quiz"); the Design system page and this doc put it after the overview. | Decides whether 4.8 follows welcome or the overview, and how often the signed-in pass-through runs. | Reference order |
| Q2 | Is `completeOnboarding` plus `saveOnboardingAnswers` safe to run twice? (A retry after a failed `refreshProfile` repeats both.) | The bridge's `inline-notice` invites an immediate retry. | Assumed idempotent |
