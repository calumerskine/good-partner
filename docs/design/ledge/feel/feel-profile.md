# Feel profile

The reasoning and the intensity ladder behind the motion. Tokens, haptics and named effects are in
`effects-catalog.md`. iOS-first touch app: "focus" means a touch press plus VoiceOver focus; no hit stop,
slow-motion, camera or shake.

---

## 1. Anchor

| Field | Content |
| --- | --- |
| Pitch | A relationship self-improvement app. Take a quiz, get scored on six dimensions (presence, expression, initiative, resilience, curiosity, reliability), be matched to a four-week Program, and complete one small Action a day. Completions trigger celebration screens at three tiers (action, week, program). |
| Fantasy | **Tabletop.** Days are tiles on a board. The day's action is a card dealt onto paper for you. Controls are pieces that sit on a slab and press down into it. When you do the thing, the piece is *kept*: it turns from lavender to mint. |
| Tone | Warm, tactile, chunky, encouraging. |
| Never feels like | A slot machine (variable rewards, payouts for showing up). A streak-anxiety app (loss framing, things that nag). Clinical (alerts, sterile transitions, red flashes). Hyperactive (motion that has no meaning). |
| World materials | Slab and face with a lit top edge. Painted dimension tiles (ground plus figure plus glyph). White card stock on blush paper. A navy night for the two bookends. |
| Hook | **One small action a day, kept.** |
| Colour grammar | Lavender means act or chosen for you. Mint means done. A slab means it presses. |
| Critical signals feedback must carry | (1) Is today's action done? (2) Where am I in the week and the program? (3) What is pressable and what is not (the slab). (4) Something went wrong, and my day is still safe. (5) The streak, softly. |
| Frequency volume rule | Frequency sets volume: the daily one is short and skippable. Haptics follow frequency. |

---

## 2. Feel rules

Each word has an opposite it must not become, and settles one argument.

| Feel word | Must not become | Serves | Settles the argument |
| --- | --- | --- | --- |
| **Weighty** | slow | "tactile, chunky": pieces have mass | "Should the transition run longer to feel substantial?" No. Weight is slab travel (4 / 6 / 10 px) and the landing, never a wait. Press-in stays 90 ms. |
| **Landing** | bouncing | "warm, encouraging": things arrive and rest | "Can the title spring in?" No. One overshoot, only on objects that land (tile, marker, badge, card), never on text, layout or sheets. Cap 12% on pieces, 25% on a marker 24 px or smaller. |
| **Earned** | paid out (slot machine) | the hook: one action, kept | "Confetti on the results screen? A fanfare for opening the app on day 30?" No. Size of feedback follows what the user did. Only completions pay out, and only the program finale uses particles. |
| **Kind** | nagging, clinical | "never streak-anxiety, never clinical" | "Should today's tile bob? Should the field shake? Should a lost streak animate?" No to all three. Nothing moves to ask for attention, errors are noted not scolded, a loss is never animated. |

---

## 3. Signatures

| # | Signature | Carried by | What it shows | Hook it expresses | Why |
| --- | --- | --- | --- | --- | --- |
| S1 | **Kept** | `celebrate-action` (`tile-drop` + `ring-burst` + `kept-flip`); echoed by the week cascade and the program board | The day's own tile lands, a ring in its figure colour bursts once, today's tile on the track flips lavender to mint | "One small action a day, kept." | Turns the colour grammar (act, then done) into motion. A still frame identifies the app. |
| S2 | **The deal** | `deal-in` inside `day-arrival`; `card-flip` | The day's action is dealt onto the paper from above with a slight turn, lands softly, and flips to say why | "One small action a day": you are handed it, chosen for you | Daily, singular, at app open: an occasion once a day without being loud every time (§6). |

**Not signatures.**
- **The ledge press** is the material under every thumb, so it is tuned first in `effects-catalog.md` but never a signature.
- **Welcome** and **program complete** are bookends. Program complete is S1 at scale (the board is S1 twenty times); welcome is atmosphere.

---

## 4. UI presence

**Setting: `Present` as the base.** `Performing` inside four windows (three celebrations and the welcome night). `Invisible`-leaning on quiz questions.

| Zone | Setting | Reason |
| --- | --- | --- |
| Everything else (Today, Profile, paywall, results, overview, account, bridge) | `Present` | Warm and tactile, so the chunky press and soft arrivals belong. The user answers 10+ questions in a row; `Performing` everywhere puts juice on the most-used action. |
| Quiz question steps, number and text fields | `Present`, low end | Answering is reflective, and the frequency is highest here. Press, select, the group slide and the turn inside a round run, plus the pieces in the ladder below (a token landing, the seal). |
| `celebrate-action`, `celebrate-week`, `celebrate-program` | `Performing` | These are the payoff the user came for, once a day, once a week, once a program. |
| `welcome-ambient` (night bookend) | `Performing` (ambient) | One button, no reading. Glow plus come-and-go field. |

How the setting lands as values:

| Parameter | `Present` band | Chosen | Note |
| --- | --- | --- | --- |
| Press | scale 0.95–0.97 on Instant | **No scale.** Face travels the slab depth in 90 ms | Travel is this app's press. Scale would break the slab metaphor and shift layout. |
| Confirm follow-through | 100–250 ms | Release spring visibly returns in about 190 ms and settles by about 410 ms; input is never held | The visible return is inside the band; the tail is under 1 px on a 6 px slab. |
| Stagger | 15–30 ms per item | **30 ms** per list item, **80 ms** per block | Blocks are 3–5 per screen and reading order matters. Total capped at 320 ms. |
| Overshoot | at most 5% | 3% on layout springs. 11.6% on landing pieces. 22% on the selection marker (about +15% of final size) | Landing objects only (feel word **Landing**). |
| Idle cycle | focused element only, small | **None** on any interactive element. `skeleton-pulse` and the loading spinner are the only loops | Nothing loops where it could read as a control asking to be pressed. One exception: the welcome field (`welcome-ambient`), behind nothing interactive, clear of the copy and button, paused on blur. |
| Scene transition | overlap, 200–400 ms | 250–400 ms, old content exits as new arrives | Night screens use 400 ms. |
| Sound | tick, confirm, cancel | **None** (§9) | |

### The quiz as six rounds (amends the quiz row above)

The quiz is six rounds of two cards under a tray of six sockets (`flows/onboarding.md` §4.4). Adding pieces that land raises the quiz above a bare `Present` low end, so each event gets a tier and a ceiling. Source: `docs/superpowers/specs/2026-11-25-onboarding-rounds-and-note-design.md` §5.

| Event | Tier | How often | Ceiling |
| --- | --- | --- | --- |
| Pick, turn inside a round | T0 | 12 | At most 240 ms, no landing |
| Round end, rounds 2 to 5 | T1 low | 4 | 280 ms flight, pop peak at most 1.06 |
| Round end, round 1 (teaches the move) | T1 | 1 | 380 ms flight, peak 1.12 |
| Round end, round 6 (tray full) | T1 | 1 | 380 ms flight, peak 1.12. The largest landing in the quiz, with no extra ripple |
| Seal (the note) | T1, once | 1 | A press, not a pop: the disc travels its slab and stays down |
| Results (exchange, tokens, bars) | T1, once | 1 | As shipped `results-reveal`, settling at about 1900 ms (exception below) |
| Last-day note | Inside T4 `celebrate-program` | 1 | Player-opened, no haptic of its own beyond the press |

Arrivals stay silent in the hands: a token landing, the seal's contact and the envelope's arrival fire no haptic. The press that opens the note is a `tap`.

**Recorded exception: results settles at about 1900 ms**, against the 1570 to 1700 ms of the other T1 reveals. It is the one earned reveal (the tray's six tokens become the score rows, then the bars), it plays once, and a touch snaps it. Nothing else in a T1 sequence may run this long.

---

## 5. Profile and frame rate

- **Profile:** mobile casual: motion, system haptics, reward reveals. No juice on the most-used action. Watch for haptics blurring together, polish that can't be skipped, and reveals that keep getting bigger.
- **Target:** 60 fps, honouring 120 Hz ProMotion. All timings are authored in ms; frames at 60 fps are given beside them.
- **Lowest supported:** open (§12). Default: a 2019-class iPhone and a mid-range Android on the New Architecture.
- **Time manipulation:** none.

---

## 6. Intensity ladder

Rules that make the ladder work:
1. **Haptics answer a touch or a record change. A scene arriving on its own is silent in the hands.** (App open, deal-in, results reveal, welcome.) The "rarer never below more frequent" check applies to input-caused events.
2. Positive haptic strength rises with tier: `select` < `tap` < `press` < `success` < `triumph`.
3. Errors run on a side rail (`warn`, colour, inline text) capped at T1 motion. They are never animated as a loss.
4. Escalation inside a tier uses one channel. Week complete's five tiles rise by haptic step and order; they do not get bigger.
5. A new higher-tier event preempts lower-tier motion beneath it. Celebrations are full-screen overlays that cover Today.

| Tier | Name | Events in this app | Frequency | Motion | Haptic | Colour change | Particles | Sound |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **T0** | Touch | Press-in and release of any piece (button, option, pill, icon button, tile, card). Select an option, pill, plan. Switch toggle. Field focus. Tab switch. Step advance and back. Quiz auto-advance (350 ms after a single pick). Content rise. Tray ring fade, and the turn inside a quiz round. Skeleton. | Constant: dozens per session | Travel to slab depth (4/6/10 px). Translate at most 24 px. Fades. Marker pop at most 1.15. | `select` where a selection changes; `tap` where a button, icon button, tile or card is pressed; never both | State only: selected frame, focus border | none | none |
| **T1** | Arrive | `day-arrival` (masthead rise, `deal-in`, `today-ring-pulse`). `results-reveal` (bars, count-up, start-here). `mini-track-pop`. `card-flip`. `sheet-open`. `streak-roll`. `welcome-ambient` field. Field error and inline notice. | A few per session; `deal-in` once a day | Staggered sequences up to 1 s. Spring overshoot up to 12% on objects. Travel up to 48 px. | none for arrivals (silent in the hands). `warn` on an error. The touch that caused it keeps its own T0 haptic. | Wash and star on start-here rows; red border on error | one emanating ring (`today-ring-pulse`) | none |
| **T2** | Commit | `mark-done-commit`: the press that changes the record ("Mark as done", "Begin day 1", "Commit to day 1"). Purchase confirm. | Once a day | The ordinary press, then `button-loading` after 150 ms | `press` (medium impact), on the press frame | none | none | none |
| **T3** | Keep | `celebrate-action` (daily) and `celebrate-week` (weekly) | Once a day; once a week | Tile drop (0 to 1.12 to 1), ring burst, copy rise, kept flip. Settled in 1.5 s (day), 2.5 s cap (week). | `success` on the ring burst; week adds `tick` ladder on each tile turn | lavender to mint | one ring burst | none |
| **T4** | Finale | `celebrate-program` (night screen) | Once per program (about once a month) | Night screen, emblem drop, board assemble, confetti falls once | `triumph` (two heavy impacts) on the emblem landing | navy night field | 54 confetti pieces, once | none |

Differences between neighbours (each pair differs on at least two channels):
- T0 vs T1: sequencing and stagger; travel distance; overshoot. T1 vs T2: a haptic exists; a state (loading) exists.
- T2 vs T3: scale, colour flip, ring, copy, full-screen overlay. T3 vs T4: particles, a different ground (navy), a second haptic, board.

Checks. No frequent event is above T2. T4 has one event. Rarer events are never below more frequent ones on any channel for input-caused events (rule 1). The welcome arrival sits at T1 with no haptic by rule 1.

**Inner-app events (2026-11-26).** The done state's blocks, the board, the line, the side deck and the weekly check-in each sit at or below an existing event of the same frequency. No tier gains a channel. Spec: `docs/superpowers/specs/2026-11-25-inner-app-extensions-design.md` §5.

| Event | Tier | How often | Motion | Haptic |
| --- | --- | --- | --- | --- |
| Tag line, sources line, theme lines, profile sections (years together, how it's felt, blind spot) | none | always | Arrive with their parent, never on their own. Profile's new sections are static: `profile-arrival` is not built in code, so there is no stagger to join | none |
| Tomorrow card appears | T0 | once a day | `content-rise` with the done state's blocks (the done arrival, `flows/today.md` §3.3c). No flight | none |
| Board pan | T0 | on demand | `camera.tabPan` | `tap` (the piece) |
| Future week sheet | T1 | on demand | `sheet-open`. Five face-down mini cards `content-rise` as one block (no draw) | `tap` (the chip) |
| Kept-day sheet in edit mode | T1 | on demand | `sheet-open` (as shipped) | `tap` (the button) |
| Side deck draw | T1 low | at most 3 a day, optional | `table.draw.shape`, face up by 55%, no landing beat | `tap` (the stack) |
| Put back | T0 | at most 2 a day | `table.throw` | `tap` |
| Extra done | T0 | at most 1 a day | Spine to mint and the check in, cross-faded over `dur-base`. No scale, no pop | `tap` (the button) only |
| Check-in cards | T0 | weekly | the quiz's draw and throw | `select` per pick |
| Check-in result | T1 | weekly | `score-bars-grow` and `count-up` on one row (a higher score only; same or lower snaps, rule 3) | none (the pick's `select` answered the touch) |

Checks. No new event is above T1. Nothing optional fires `success`, `triumph`, `tick`, `press` or `thud`. The extra's "done" is below the day's keep on every channel: no plaque, chips, ring, counter or pop. **One deal-like flight a day at most:** the morning `deal-in`; tomorrow's card *appears*, it isn't dealt.

**Quiet before the loud.** T4's contrast is a 600 ms navy hold before any text, then the emblem lands, then confetti. T3's is the 200 ms beat of clear paper before the tile drops.

**Non-goal.** No streak-milestone celebrations (7, 30, 100 days). They would add a fourth reward tier and push toward streak anxiety. The only streak motion is `streak-roll` going up.

---

## 7. Channel budget

| Tier | Particles | Concurrent animated nodes (up to) | Haptic events in the sequence | Screen-space effects | Settled by | Skippable |
| --- | --- | --- | --- | --- | --- | --- |
| T0 | 0 | 12 per screen (first viewport only) | at most 1 | 0 | 350 ms after input | not needed |
| T1 | 0 (one emanating ring) | 16 | 0 (arrival), 1 `warn` | 0 | 1.0 s (results: about 1.7 s) | any touch snaps to end |
| T2 | 0 | 2 | 1 `press` | 0 | n/a (hands off to T3) | n/a |
| T3 | 1 ring burst | 30 | 1 `success` + at most 5 `tick` | 0 (no full-screen flash) | 1.5 s day, 2.5 s week | tap anywhere |
| T4 | 54 confetti in one Skia canvas, no ring | 90 (54 in one canvas) | 2 heavy | 1 (navy field fades in) | 1.5 s composed, confetti unmounted at 3.58 s | tap anywhere |

Never: shake, full-screen flash, camera movement, time scaling. Flashes at most 3 per second, and none are planned.

---

## 8. Mixing priority

Collisions resolve like this.

| Order | Wins | Over |
| --- | --- | --- |
| 1 | Error (`warn`, inline text) | anything else on the same screen |
| 2 | T4 / T3 overlay | the screen beneath it; the beneath screen's motion stops or is hidden |
| 3 | The user's current touch feedback (press, select) | arrival sequences still running |
| 4 | Arrival sequences (T1) | `welcome-ambient` field and glow |

- **Haptics:** one pattern at a time. A new event cancels pending ticks. Minimum 80 ms between separate haptics, except the specified `triumph` gap (140 ms) and the `tick` ladder (90 ms).
- **Double events** (day 5 enqueues action then week): played one after the other in rank order (action → week → program), never stacked or merged. Each gets its full beat sheet; the second starts when the first is dismissed. Day 20 enqueues only `program_complete`, so the finale plays alone.
- **Culling order if frames drop:** (1) `welcome-ambient` field (halve the shape count first, then stop the glow drift), (2) `confetti-fall` halves to 27 pieces, (3) `ring-burst`, (4) `count-up` jumps to final. **Never culled:** haptics, `tile-drop`, `kept-flip`, text. They carry the meaning.

---

## 9. Sound

**No UI sound.**

| Reason | Detail |
| --- | --- |
| Context | The app is about a private relationship, used in bed, on the sofa, near the partner. An unexpected chime is a social risk the haptic is not. |
| Slot-machine risk | Sound is the strongest accelerant of "paid out". The anchor says never. |
| Cost | There is no audio library. `expo-audio` means a native rebuild, silent-switch handling and a volume channel, for a feature the anchor does not call for. |
| Coverage | Motion, colour and haptics already carry every critical signal. Sound would carry none, which is the safe state. |
| Frequency | The most-used events (press, select) must be quiet, and quiet here means silent. |

**What would change it.** Testers calling the celebration flat. Then exactly two sounds, behind the ringer switch, with their own volume: `kept` (T3, one soft wooden note on the ring burst) and `finale` (T4, a short three-note resolve on the emblem landing). Never on T0–T2. Never the only carrier of information.

---

## 10. Reduce Motion policy

Source of truth: the OS Reduce Motion setting. Same end state, always. Three forms, chosen per effect:

| Form | When | What it is |
| --- | --- | --- |
| **Snap** | State changes and presses | End state at once. No travel, scale, spring. |
| **Fade** | A screen, overlay or block that would otherwise pop in | Opacity only, **100 ms**, no translation. |
| **Static** | Ambient, particles, ring | Not rendered. Nothing replaces it. |

| Channel | Cosmetic / mechanical | Default | Reduce Motion on | Information preserved by |
| --- | --- | --- | --- | --- |
| Press travel | cosmetic | 90 ms in, spring out | snaps to depth and back | slab visible or hidden; haptic |
| Marker pop, ring pulse | cosmetic | spring | marker appears filled, no ring | frame, marker fill, tick or dot |
| Content rise, step transitions | cosmetic | rise 12 px, slide 24 px | 100 ms fade, no translation | the content |
| Celebrations (scale, ring, confetti, flips) | cosmetic. Length does not block: Continue is live once the arrival guard (catalogue rule 15) clears; the finale CTA appears at 1240 ms and a tap anywhere skips to it | full sequence | end state at once after a 100 ms overlay fade; no ring, no confetti; tile already mint | text, mint tile, check icon, haptic |
| Count-up, bar grow, spider draw | cosmetic | animated | final value and length at once | the numbers |
| Ambient (`welcome-ambient`) | cosmetic | come-and-go field and glow drift (loops, pauses on blur) | field and glow shown still (Static) | nothing |
| Loops | functional | skeleton pulse | skeleton static at full opacity; spinner stays (native `ActivityIndicator`, the platform convention) | spinner is the only in-flight signal |
| Haptics | cosmetic | per token | **unchanged, not gated.** Sequences collapse to their single peak token (`success`, `triumph`); `tick` ladders are dropped | visual and text |
| Flash | none exist | none | none | n/a |

Rules.
- Haptics are **not** gated on Reduce Motion. A haptic is not motion, and for a user who turned animation off it is the only feedback left. Under Reduce Motion the sequence collapses to one peak token so a cascade does not become a buzz with no visual.
- No loop ever replaces itself with a bounce or a pulse.
- Reanimated animations default to skipping to their end value when the OS setting is on. That equals **Snap**. Effects that want **Fade** pass `reduceMotion: ReduceMotion.Never` and use the 100 ms path themselves.
- Seed `useReduceMotion` from the synchronous Reanimated value and keep the change listener, so no frame of motion starts before the async read.

---

## 11. Haptics policy (summary)

Tokens, call mapping and frames live in `effects-catalog.md` §2.
- Every haptic goes through `utils/haptics.ts` (platform guard plus swallowed rejection). Not gated on Reduce Motion.
- A haptic is fired on the **press frame** for touches, never on release, and on the **visible impact frame** for events (`success` on the ring burst, `triumph` on the emblem landing, `tick` on each tile turn).
- One haptic per touch: `select` or `tap` or `press`, never two.
- No haptic on: disabled controls, plain text links, scroll, typing, tab switches (native), arrivals.
- Respect the OS: iOS "System Haptics" off silences `expo-haptics`. Android behaves per device. No in-app toggle (§12).
- Never within 80 ms of the previous haptic, except the two specified patterns.

---

## 12. Open questions

| # | Question | Why it matters | Default used |
| --- | --- | --- | --- |
| Q1 | What is the lowest supported device (iPhone and Android)? | Sets whether 54 confetti pieces and 90 animated nodes hold 60 fps | 2019-class iPhone, mid-range Android, New Architecture |
| Q2 | Is an in-app haptics switch wanted, beyond the OS setting? | A reduced-effects setting usually offers intensity and off | No in-app switch |
| Q3 | Streak milestones (7, 30, 100): wanted or never? | Would add a reward tier | Never |
| Q4 | No sound: confirmed? | §9 | No sound |
