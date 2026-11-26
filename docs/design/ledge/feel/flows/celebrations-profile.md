# Flow feel: week complete, program complete, Profile

Tokens, haptics and effect names: `effects-catalog.md`. Tiers and reasoning: `feel-profile.md`. The daily `celebrate-action` and Today are in `today.md`.

Notation. `t` is ms from the stated T0; `f` is frames at 60 fps (rounded). "Guard" is the arrival guard (§2.2).

---

## 1. Intent

The feel words (`feel-profile.md` §2) on these three screens.

| Word | Must not become | Here |
| --- | --- | --- |
| **Weighty** | slow | Week and finale get weight from a second haptic channel and a bigger sequence, never a longer wait. The night's 600 ms silence is the app's only deliberate pause, and it is skippable. |
| **Landing** | bouncing | The lead tile, the badge, the emblem and the 20 board tiles land on `spring-bounce` and rest. Text never springs. |
| **Earned** | paid out | Only completions pay out; only the program finale uses particles. Profile pays out nothing: it counts and draws what already happened. |
| **Kind** | nagging, clinical | A failed celebration says "Your day is still kept." Nothing on Profile moves to ask for attention. A dimension that fell is never animated downward. |

Quiet before the loud: the finale holds a bare navy ground until 600 ms; the week holds 200 ms of clear paper before the tile drops.

### Escalation across the three tiers

Each cell is what that column adds. T3 day is `celebrate-action` (`today.md` §3.3).

| Channel | T3 day | T3 week adds | T4 finale adds |
| --- | --- | --- | --- |
| Ground | paper | nothing (a cross-fade from the day's overlay) | navy night (`night-enter`): the only ground change besides welcome |
| Hero object | day's 196 px dimension tile | the **program's** lead tile (168 px), a different colour from the day's | 132 px lavender emblem (two-shapes mark) |
| Sequence | tile, ring, copy, one tile turns | five tiles turn in turn (`stagger-tile` 90), then the badge | board of 20 mint tiles in four rows (`stagger-row` 60) |
| Particles | one `ring-burst` | none new | `confetti-fall`, 54 pieces, once |
| Haptic | `success` + one `tap` | `tick(0..4)` ladder | `triumph` (two heavy impacts, 140 ms apart), no `success`, no ladder |
| Colour | lavender to mint on one tile | five tiles lavender to mint | navy field; every tile mint on arrival |
| Settled by | 1.5 s | 2.0 s (cap 2.5) | 1.5 s composed; confetti gone by 3.6 s |
| Silence before peak | 200 ms | 200 ms | 600 ms |
| Exit | `overlay-fade` to Today | `overlay-fade` to Today or paywall | `night-exit` to Profile |
| Frequency | daily | every fifth day | once per program |

---

## 2. Rules

### 2.1 Chaining

**Queue in fixed rank order: action, week, program. Never merge; week never replaces action. The finale supersedes both.**

| Case | Rule |
| --- | --- |
| Days 5, 10, 15 | Two events: `action_complete` then `week_complete`. Days 1 to 19 enqueue one action each. |
| Day 20 | `program_complete` only: no action, no week. |
| Order | Both rows share a `created_at`, so the client sorts by rank (action 0, week 1, program 2), then `created_at`. |
| Playback | Head of the queue plays; dismissing it promotes the next. `isLast` picks "Continue" or "Done". |
| Why not replace action with week | Day 5's "Mark as done" would get no acknowledgement of its own, and the reflection pills would be lost every fifth day. |
| Why not merge | The week reads as bigger only after the smaller thing finishes on its own and the user chooses to move on (`feel-profile.md` §6 rule 4). |
| Contrast between two T3s | The user's own Continue; 200 ms of clear paper; a different lead tile colour; the channels the day lacks (`tick` ladder, five-tile cascade, badge). Nothing auto-advances. |
| A week alone | Only in recovery (app killed before Continue). Opens by `overlay-fade` from Today instead of a cross-fade. Otherwise identical. |

**Never play a lower tier before the finale.** If `program_complete` is present, action and week events from the same program are acknowledged silently and only the finale plays (§3.3).

### 2.2 Arrival guard (catalogue rule 15)

The finger that raised the overlay is still on the glass, where the new overlay's CTA sits. A double-tap would dismiss an unseen celebration.

| Where | Guard | Length |
| --- | --- | --- |
| Chained week (cross-fade from the action) | Continue and tap-to-skip ignore touch-downs for `dur-fast` 150 | The cross-fade |
| Finale from Today | Tap-to-skip ignores touch-downs for `dur-slow` 400 (all of `night-enter`) | The CTA is not visible yet |
| Week or day from Today | As `today.md` | |

Input only, never motion, so unchanged under Reduce Motion.

### 2.3 The finale's CTA comes last

The CTA is hidden and inert until `content-rise` at 1240: it is not pressable before the mark it acknowledges has landed. A touch on its place earlier is a skip. After a skip it is visible and live at once.

### 2.4 Mounting before data

The celebration mounts on frame 0 from a snapshot derived from the completion (`today.md` §6). Active progress is `null` once day 20 completes the program, so the snapshot carries everything the finale needs.

| Snapshot field | Used by | Source at T0 |
| --- | --- | --- |
| `tiers` (`['action']`, `['action','week']`, `['program']`) | consumer, `isLast`, CTA label | `eventsForCompletion` |
| `weekNumber` (`day / 5`) | week heading | derived |
| `programName`, `total` (20), `programId` | finale heading, board size (`total / 5` rows), stats | progress, copied **before** the patch |
| `leadDimensionId` | week tile, `ring-burst` colour | the program's primary dimension |
| `weekOutcome` | "Quality of attention, kept" label | the program's week entry |
| Event ids | acknowledgement only | queue fetch; arrives later, never gates |

---

## 3. Beat sheets

"Input live?" says what a touch does at that moment.

### 3.1 Week complete (`celebrate-week`), chained after the day

T0 is the finger-up of Continue on `celebrate-action`. Days 5, 10 and 15.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? | Skip result |
| --- | --- | --- | --- | --- | --- | --- |
| press-in | Continue on the day's overlay | `ledge-press` (button, `press-control` 6) | Day overlay settled or skipped | `tap` | | |
| 0 / 0 | Overlay layers | `overlay-fade` cross-fade: day content out `dur-fast` `ease-in`; week shell in on the same paper. No exit, so Today never shows | Today covered and inert | none | Guard 150 on Continue and skip | |
| 200 / 12 | Lead tile, 168 px, program's lead dimension | `tile-drop`: `spring-bounce`, `scale-drop-from` 0 to peak 1.12 at 469 | Blank paper; copy waits | none | Continue, skip | Tile at rest |
| 420 / 25 | Ring in the lead dimension's figure colour | `ring-burst`: `scale-ring` 0.7 to 1.35, `dur-slow` | Tile still | `success` | Continue, skip | Not drawn; `success` once at the skip if not yet fired |
| 600 / 36 | "Week N complete" | `content-rise` | | none | | Shown |
| 680 / 41 | The line | `content-rise` | | none | | Shown |
| 760 / 46 | Five lavender tiles and "Week N of 4" | `content-rise` (one block) | All five lavender | none | | Shown, already mint |
| 1040 + 90i / 62, 68, 73, 78, 84 (i = 0 to 4) | Tile i | `kept-flip`: out half `dur-flip-out` 120 `ease-in`, in half `dur-flip-in` 160 `ease-out`; `stagger-tile` 90 | Other tiles still | `tick(i)` at 1160 + 90i (f70, 75, 80, 86, 91) | | All five mint; pending ticks cancelled |
| 1700 / 102 | W badge, 64 px mint | `badge-drop`: `spring-bounce` | Last turn ended at 1680 | none | | At rest |
| 1780 / 107 | "Quality of attention, kept" | `content-rise` | | none | | Shown |
| 2030 / 122 | Settled | | | none | Continue | |
| Continue finger-up, week 1 on trial | Overlay to paywall | `overlay-fade` 250 cross-fade, no exit | Today covered | none | | |
| Continue finger-up, otherwise | Overlay to Today | `overlay-fade` exit `dur-fast` `ease-in`. Acknowledge fired, not awaited. `streak-roll` and the kept card belong to Today (`today.md` §3.3c) | Today already kept | none | | |

- The fifth tile (the day just kept) shows lavender again so the cascade ends on `tick(4)`, the Medium peak. It reads as a recap because the track is a new screen.
- With a paywall to follow, the CTA reads "Continue", not "Done".
- VoiceOver: heading announced at 600; the five tiles are one element ("Days 6 to 10, all kept"); focus to the heading at settle; `accessibilityViewIsModal`.

### 3.2 Program complete (`celebrate-program`), finale

T0 is the insert resolving on day 20. No `celebrate-action` precedes it.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? | Skip result |
| --- | --- | --- | --- | --- | --- | --- |
| press-in | "Mark as done" | `mark-done-commit` | | `press` | | |
| 0 / 0 | Navy ground over Today | `night-enter`: opacity 0 to 1, `dur-slow`, `ease-out` | Today covered, inert; cache patch at 150 as `today.md` | none | Guard 400: all touches ignored | |
| 200 / 12 | Status bar | to light, animated | | none | | |
| 400 to 600 | The hold | Navy, nothing else | | none | Skip accepted from 400 | |
| 600 / 36 | "{Program}, complete" | `content-rise` | | none | | Shown |
| 680 / 41 | The line | `content-rise` | | none | | Shown |
| 700 / 42 | Emblem, 132 px lavender, two-shapes mark | `emblem-drop`: `spring-bounce`, `scale-drop-from` 0, reaches 1 at 886, peaks 1.12 at 970 | Title, line in | none | | At rest |
| 700 / 42 | Confetti, 54 pieces in the six dimension faces | `confetti-fall`: `dur-fall` 2400, `ease-fall`; piece delay (i mod 9) x 60 | Behind text, `pointerEvents: none`. Starts on the emblem's first frame | none | | Removed |
| 890 / 53 | Emblem landing | | Emblem at 1.0 | `triumph` heavy 1 | | Unfired heavies fire once at the skip frame, 140 apart |
| 900 / 54 | W1 to W4 labels | `content-rise` | | none | | Shown |
| 950 + 60r / 57, 61, 64, 68 (r = 0 to 3) | Board rows, five mint tiles each | `board-assemble`: `spring-bounce`; `stagger-row` 60; a row's five tiles land together | Emblem peak at 970 | none | | At rest |
| 1030 / 62 | Second heavy | | Row 0 mid-flight; nothing lands here (row 0 reaches 1 at 1136) | `triumph` heavy 2 | | |
| 1240 / 74 | CTA "See how you've changed" | `content-rise` | | none | CTA live from here; a touch on its place earlier is a skip | Visible and live |
| 1490 / 89 | Composed | | | none | | |
| 3580 / 215 | Confetti unmounted | 700 + 480 + 2400 | | none | | Removed at skip |
| any time from 400 | Skip | Tap anywhere but the visible CTA: ground at 1, text, emblem, board and CTA at rest, confetti removed | | `triumph` once if not yet fired | | |
| Under load | Cull | Confetti halves to 27 pieces. Haptics, emblem, text, board are never culled | | | | |

No reflection pills and no ring on day 20: `triumph`, the emblem and confetti are already three.

#### 3.2.1 The sealed note returns (only with a note, and only on the first completed program)

The note the player sealed at the end of the quiz is a private sentence about their relationship, and this screen may be seen by whoever is beside them. So it **never plays on its own**: the envelope arrives with its seal intact, and the player opens it with a press. The CTA keeps its cue (`fin` + 440) and is never held for the note. A player who moves on leaves it sealed. Opening sets `profiles.onboarding_note_opened_at`; an unopened note stays in the data. With no note, an unread note (the query has not resolved when the cue fires) or a note on a later program, the finale is exactly as above, with no envelope and no reflow.

Times on the finale clip, book style (the default), with `fin` = 2460:

| t ms / f@60 | Target | Effect | Haptic |
| --- | --- | --- | --- |
| 3000 (`fin` + 540) / 180 | Envelope | Slides out from behind the book, 40 dp down and right into the caption slot, turning -6 to 0 degrees, 320 ms, `ease-out`. Seal disc up, label "Opens on your last day". The caption fades out over 150 if it shares the slot | none |
| 3320 / 199 | Settled | The envelope is a button, "Open your note". It rests: nothing bobs or pulses to ask for the tap. A press during the slide only snaps it | |
| `O` (the press) | Seal disc | Pressed: the face travels its slab (`ledge-press`, 4 dp) | `tap` |
| `O` + 90 to 210 | Seal disc | **Breaks:** lifts 6 dp and fades. No pop | none |
| `O` + 180 to 300 | Flap | Opens (scaleY 1 to -1) | none |
| `O` + 260 to 660 | Note card | Slides 60 dp up out of the envelope over the heading, growing 0.9 to 1 and turning to 1.6 degrees, `ease-out`. Overline "You wrote this on {date}", then the note in quotes. The envelope fades and drops 8 dp under it (`O` + 260 to 500, `ease-in`) | none |
| `O` + 660 / 40 | Rest | Focus moves to the note card | |

Space for the card is reserved from mount when a note exists, so nothing reflows mid-clip or on open. The card is white stock with navy text in both themes, because the ground is the night. A touch skip, and `settle`, leave the envelope at rest and still sealed with the CTA live; a skip never opens it. Reduce Motion: the envelope fades in at its cue; opening is a press (the face still travels, which is touch feedback), then a 100 ms cross-fade to the card. The note is never in a notification, share image, analytics payload, log or error report, and its query is kept out of any persisted cache.

### 3.3 Triple-fire (defensive)

Case: the queue holds `action_complete` (day 20), `week_complete` (week 4) and `program_complete`, from a stale queue or a changed trigger.

| Rule | Detail |
| --- | --- |
| Plays | The finale only (§3.2). Mounts straight to the night: **no paper flash**. |
| Why | A paper T3 before the T4 spends the finale's silence, and the board already shows all 20 days and four weeks. |
| Lower tiers | Acknowledged silently in one batch with the finale's id, when it mounts. No `celebration_shown` for them. |
| Haptics | `triumph` only. |
| Sorting | Rank sort puts program last; the supersede rule drops the others first, so the head is the finale. |
| Reverse | A week event recovered alone on a later launch still plays (§2.1). |

### 3.4 Night-exit to Profile (overlay side)

T0 is the finger-up of "See how you've changed".

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| press-in | CTA | `ledge-press` (button) | | `tap` | |
| 0 / 0 | Night content and falling confetti | `night-exit`: opacity 1 to 0, translateY 0 to -`dist-rise` 12, `dur-fast`, `ease-in` | | none | Profile live from 150 |
| 0 / 0 | Tab | Profile focused under the overlay, scrolled to top. Stat "last seen" reset to 0 | Hidden by the overlay | none | |
| 0 to 400 / 24 | Ground | navy to paper, `dur-slow`, `ease-out`, as an opacity fade of the overlay | Profile revealed | none | |
| 200 / 12 | Status bar | to dark | | none | |
| 400 / 24 | Overlay | Unmounts | | none | |

### 3.5 Profile entry from the finale (Profile side)

Same T0. Nothing else moves after 400, so Profile has the first 1.3 s to itself.

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 150 / 9 | Navy identity card (avatar, email, situation, Pro pill) with stat tiles | `content-rise` (block 0): the night leaves as a navy card arrives | Overlay still fading above | none | All Profile controls live from 150; touch-down snaps pending blocks and draws |
| 150 / 9 | "Actions done" and "Day streak" | `count-up`: 0 to value, `dur-xslow`, `ease-out`, ends 750. Focus tile does not count | Tiles flat and static | none | |
| 230 / 14 | "Your six dimensions" card | `content-rise` (block 1). Axes, labels and the **baseline polygon** drawn at rest | | none | |
| 310 / 19 | "Strongest" and "Where to grow" notes | `content-rise` (block 2, last; the rest render in place) | Flat cards | none | |
| 400 / 24 | "Now" polygon | `spider-draw` baseline to now: gained vertices move from baseline radius to current over 900 ms, `ease-out`, ends 1300. Fallen vertices are drawn at their value from frame 0. Fill fades in `dur-base` from 1000 | Baseline static, muted | none | |
| 1300 / 78 | Settled | | | none | |
| settle | VoiceOver focus | To the identity card. The spider's label carries final values and changes | | none | |

When "now" is missing or equals baseline (§10 F1): plain `spider-draw` from 400.

### 3.6 Profile tab entry

| Case | What plays | Haptic |
| --- | --- | --- |
| First focus of the session, data cached | T0 is focus. Navy card `content-rise` at 0; stats `count-up` 0 to 600; spider card `content-rise` at 80 with plain `spider-draw` (axes 80 to 330, labels from 230, polygon from 280 over `dur-xslow`, fill from 680; settled about 1.0 s); notes at 160. Rest renders in place | none |
| First focus, data not cached | `skeleton-pulse`, then a `dur-fast` cross-fade to content. No `content-rise` after the skeleton; `count-up` and `spider-draw` start with the cross-fade | none |
| Repeat focus, nothing changed | Nothing. Content does not replay; scroll kept | none |
| Repeat focus, a stat rose since last seen | That number counts from the last seen value, `dur-xslow`, `ease-out`. A stat that fell snaps | none |
| Touch-down during arrival | Snaps pending blocks, counts and the draw | none |

Last-seen values live in memory only (a fresh session counts from 0).

---

## 4. Haptic timelines

No two events share a frame; every gap is at least `gap-haptic-min` 80 ms unless specified.

| Flow | Timeline (ms from T0) | Gaps and checks |
| --- | --- | --- |
| Week, chained | `tap` Continue press-in (before T0) · 420 `success` · 1160 `tick(0)` · 1250 `tick(1)` · 1340 `tick(2)` · 1430 `tick(3)` · 1520 `tick(4)` | `success` to first tick 740. Ticks 90 apart. Badge at 1700 has no haptic. First turn at 1160 aligns with `tick(0)` |
| Week, recovered alone | 420 `success` · 1160 to 1520 ticks | No `tap` seam |
| Finale | `press` Mark as done (before T0) · 890 `triumph` heavy 1 · 1030 `triumph` heavy 2 | Heavies 140 apart. No haptic on `night-enter`, confetti, board or CTA. Emblem lands 886; row 0 lands 1136 |
| Triple-fire | As the finale | |
| Night-exit and Profile | `tap` CTA press-in (before T0) | Arrivals are silent (`feel-profile.md` §6 rule 1) |
| Profile tab entry | none | `count-up` and `spider-draw` carry no haptic |
| Celebration error | none | Not a failed press, nothing celebrated |
| Reduce Motion | Week: `success` once at about 100 · Finale: `triumph` once at about 100 | `tick` ladder dropped |

A skip fires the unfired peak token (`success` or `triumph`) once, at the skip frame, and cancels pending ticks and the second heavy.

---

## 5. Error and early-mount states

### 5.1 No loading state

The shell mounts from the snapshot (§2.4). The queue only supplies acknowledgement ids. "Done" means the snapshot's tiers are exhausted, never "queue empty". No celebration has a loading state.

| Beat | Behaviour |
| --- | --- |
| T0 | Shell, copy, tile colour, board size all from the snapshot. CMS copy from the cached Today page, with built-in celebration copy as fallback |
| Queue arrives later | Ids bind to tiers. Nothing visible changes |
| Continue before ids bind | Allowed. Acknowledgement is sent when ids arrive |
| Queue fetch fails | Nothing visible. Acknowledgement retries; a leftover event is recovered on a later launch |
| Queue has an unplanned tier | Appended by rank if its slot has not passed; otherwise left for recovery |

### 5.2 Celebration error state

Shows only when a shell cannot be built: a recovered event with no snapshot and a failed fetch, an unknown event type, or a render error inside the celebration (caught by an error boundary around the host).

| t ms / f@60 | Target | Effect + token | Neighbours | Haptic | Input live? |
| --- | --- | --- | --- | --- | --- |
| 0 / 0 | Opaque paper ground | `overlay-fade` `dur-fast`. Always paper, even for the finale | Today covered | none | Back to Today yes |
| 0 to 150 | `StateView` error mark, "Couldn't load your celebration.", "Your day is still kept." | Single `content-rise` group. Mark static | | none | |
| press-in | "Back to Today" | `ledge-press` (button) | | `tap` | |
| finger-up | Overlay | `overlay-fade` exit `dur-fast` `ease-in` | Today already kept (the write succeeded) | none | |

Reduce Motion: Fade 100 ms. Back to Today does not acknowledge the event; recovery or the next completion handles it.

### 5.3 Acknowledgement

| Point | Rule |
| --- | --- |
| Batch ack | One request for all ids, not one per tier |
| Failure | Un-acknowledged ids stay unprocessed and roll back locally |
| Analytics | `celebration_shown` per tier on screen, with `tier`; none for silently acknowledged tiers |

---

## 6. Profile states and elements

### 6.1 Elements

| Block | Pressable? | Effect | Haptic |
| --- | --- | --- | --- |
| Navy identity card (avatar, email, situation, Pro pill) | No: flat, one anchor a screen | `content-rise` | none |
| Stat tiles (Actions done, Day streak, Focus) | No: flat. A slab means it presses | `count-up` on the two numbers; Focus is a token and name | none |
| Spider card | No | `spider-draw` (plain, or baseline to now after the finale) | none |
| "Strongest", "Where to grow" notes | No: flat cards | `content-rise` if in the first viewport | none |
| Daily reminder: switch | Native | `switch-toggle`; time chips `inline-reveal` | iOS native; Android `select` |
| Daily reminder: time pills | Yes | `ledge-press` (pill, `press-sm` 4), `select-mark` | `select` |
| "Manage subscription" outline button | Yes | `ledge-press` (button); Customer Center is native | `tap` |
| "Sign out" text link | Yes (link) | `overlay-fade` 250 root swap, then `welcome-ambient` | none |

Profile has no history list or kept card; those live on Today, where only kept tiles on the week track and the board open the kept-day sheet (`today.md` §3.5). History rows and the kept card are flat.

### 6.2 States

| State | Reference frame | Arrival | Motion | Haptic | Exits |
| --- | --- | --- | --- | --- | --- |
| Full | `profile.full` | §3.6 or §3.5 | As above | none | |
| No scores | `profile.no-scores` | Navy card with `—` in all three stats; "Your six dimensions" card holds a `StateView` (sparkle mark, "They appear here once you finish the quiz.", outline "Take the quiz"). `content-rise` for first-viewport blocks. No `count-up`, no spider | Sparkle mark static | `tap` on the button | "Take the quiz" destination undefined (§10 F3) |
| Loading | `profile.loading` | `skeleton-pulse` shaped like the screen: card with avatar and name bars, three stat bars, one 300 px chart bar, pulsing as one unit; tab bar static | The only idle loop | none | `dur-fast` cross-fade to Full, No scores or Error. No `content-rise` after it |
| Error | `profile.error` | `StateView` error mark, "Couldn't load your profile.", "Check your connection and try again.", footer "Try again" | Cross-fade `dur-fast` from loading | none on arrival | "Try again": `ledge-press` `tap`, `button-loading` after `delay-spinner`, refetches. Success cross-fades to content and plays §3.6. A second failure ends the spinner with `warn` once; no `inline-notice` |
| Partial: scores loaded, stats unavailable | not in the reference | Missing stats show `—`, never 0; the rest as Full | none | none | |

A failed profile fetch is an Error, never No scores: a user with scores is never told to take the quiz.

### 6.3 Stats after the program

Profile stats are lifetime: count and streak over all the user's completions, any program, so they never read 0 after day 20. `Focus` follows the lowest current score.

---

## 7. Implementation notes

**Host.** The celebration route (`today.md` §6): `presentation: "transparentModal"`, `animation: "none"`. Reanimated opacity carries `overlay-fade` (150), `night-enter` (400) and `night-exit` (400) at exact durations, and Today shows through while the ground fades in. `night-exit` calls `router.navigate('/profile')` at T0 under the route, then dismisses the route at 400 with no animation.

**Clock and cues.** One shared `clock` per celebration (`withTiming(duration, linear)`) plus a cue list (`{ at, fire }`), read with `useAnimatedReaction` and `scheduleOnRN`. Haptics fire on their visual's frame, locked to the animation, never a `setTimeout`. Skip sets one `skip` shared value every effect reads, cancels future cues, and fires the unfired peak once. `triumph` is two cues (890, 1030); the second is cancelled on unmount.

**Mount and unmount.** Confetti `Canvas` mounts at 700 and unmounts at 3580, on skip or on exit. Board 20 `Animated.View`s plus 4 labels, emblem 1, confetti 54: under the 90-node budget. No `LinearTransition` inside celebrations. The overlay unmounts only after its exit completes.

**Confetti (Skia).** One `Canvas` behind content, `pointerEvents="none"`. 54 `RoundedRect`s (8 x 14, radius 2), each in a `Group` whose transform and opacity derive from the clock in a worklet; positions from the catalogue's formulas. 27 pieces if frames drop. A single `Atlas` only if the device floor needs it.

**Spider (Skia).** The baseline variant takes two radii arrays: `r_i = gain_i ? lerp(base_i, now_i, p) : now_i`. The baseline is a second static `Path`, muted, strokeless. Labels and axes at rest. Triggered from focus, with the finale's 400 ms offset passed in because focus fires at T0 under the overlay.

**`count-up`.** Animated `TextInput` with `useAnimatedProps({ text })`, `editable={false}`, `fontVariant: ["tabular-nums"]`; the final value is the `accessibilityLabel`.

**Reduce Motion in code.** Reanimated skips to the end value (Snap). The 100 ms Fade forms pass `reduceMotion: ReduceMotion.Never`. Seed the hook synchronously.

**React Compiler.** Every hook before any early return, including the error branch. The error state renders through its own component. Shared values: `.set()` in handlers and effects, `.get()` outside worklets, never during render or in dependency arrays. Handlers that write shared values are not wrapped in `useCallback`. The snapshot is read into state in an effect, not hydrated in render.

**VoiceOver.** Celebration heading announced when it rises (600); modal; Continue always focusable; no auto-dismiss. Finale board is one element ("Twenty days, every one kept"). Profile: focus to the identity card at settle; spider and stat labels carry final values.

---

## 8. Reduce Motion forms

Same end state always. Haptics are not gated; sequences collapse to one peak token.

| Effect | Form | Result |
| --- | --- | --- |
| `overlay-fade` (week, error) | Fade | 100 ms |
| `night-enter` | Fade | Navy over 100 ms; everything shown |
| `tile-drop`, `emblem-drop`, `board-assemble`, `badge-drop` | Snap | At rest |
| `ring-burst`, `confetti-fall` | Static | Not rendered |
| `kept-flip` | Snap | All five tiles mint |
| `content-rise` | Fade | 100 ms, no delay, no translate |
| `night-exit` | Fade | 100 ms to Profile |
| `count-up`, `spider-draw` (plain and baseline) | Snap | Final numbers; both polygons drawn, baseline muted |
| `skeleton-pulse` | Static | Opacity 1 |
| Guard (§2.2) | Unchanged | Input, not motion |
| Haptics | Collapse | Week: `success` once at about 100. Finale: `triumph` once at about 100. Ladder dropped |

---

## 9. Check on a device

- Whether the second T3 on day 5 reads as a step up or as "again".
- Whether the fifth tile going lavender again reads as a recap.
- Whether confetti on the emblem's first frame (700) muddies the landing (fallback: 760).
- Whether 600 ms of navy silence feels long on a second program.
- Whether the count-up and the spider drawing together is too much.
- Whether the week's 168 px hero tile reads as a step up from the day's 196 px.

---

## 10. Open questions

| # | Question | Default used |
| --- | --- | --- |
| F1 | Where does "now" come from? Dimension scores are written once, at onboarding | Falls back to plain `spider-draw` when "now" is missing or equal |
| F2 | Should day 20 have no reflection? (`today.md` T2) | No pills on the finale |
| F3 | Where does "Take the quiz" go for an onboarded user with no scores? | Shown; destination undefined |
| F4 | After the finale, does a user re-enrol, and which program do Today and Profile read? | Lifetime stats; Today reads the completed program |
| F5 | Does `transparentModal` with `animation: "none"` cover `NativeTabs`, and does the status bar style animate inside it on iOS? | Assumed |
| F6 | What is the device floor for 54 confetti pieces plus 21 animated tiles? | 27-piece cull |
