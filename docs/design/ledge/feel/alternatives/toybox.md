# Direction B · Toybox (chunky physical toys)

Playable draft: `docs/design/ledge/alt/toybox.html` (+ `toybox.js`, `toybox.css`; it loads `effects.css` for the toolbar, strip and phone-frame furniture and changes no existing file).
Times below are ms from each effect's own T0 and are read from the playable's clips at 1x.

## The pitch

Ledge is already chunky: every pressable thing is a solid piece on a slab. Take that literally. **Every element is a toy piece with mass, gravity and a spring.** A screen is a *play tray*. Leaving, its pieces crouch, hop and fall off the edge; arriving, the next tray's pieces drop in from the ceiling in reading order and bounce to rest. The top bar, the progress bar and the footer button are *persistent pieces*: they stay put, stay pressable, and wobble when something lands next to them. The two big moments (the commit, the celebration) are rare and loud; everything else is quiet. That contrast is the whole design (feel-patterns: Contrast and Rest; Peggle's extreme fever is the rare big moment, Juice It or Lose It is the everyday squash).

**Weight classes** carry the personality (feel-patterns: Personality; Squash and Stretch):

| Class | What | Restitution | Peak squash | Knocks neighbours | Hit-stop |
| --- | --- | --- | --- | --- | --- |
| `s` sign | text blocks (headline, line, overline) | 0.10 | 0.04 | none, never wobbles | none |
| `l` light | token, pill, option, tile, streak piece | 0.42 | 0.13 | 0.35 | none |
| `m` medium | flat card, week track, kept card | 0.26 | 0.20 | 0.70 | none |
| `h` heavy | dealt card, navy card, celebration tile | 0.16 | 0.34 (giant ×1.3 on the celebration) | 1.00 | 44 ms (70 ms on the celebration) |

**On shake.** Nothing shakes the camera or the screen. Wobbling is a rigid piece knocked by an impact (translate and rotate on the piece, ≤ 12 px hops, ≤ 2.2 px tremble while the card is charging). Text moves only because the piece carrying it moves; `s` pieces never wobble. This is object physics, not screen shake, and is the reason the rule "no camera shake on UI text" is not strained.

## 1. deal-in

Says: *this is yours today*, and it is a physical thing. Silent (arrivals carry no haptic, unchanged). Pressable from frame 0. No idle loop. After-life: a one-off boop (`tap` on press, jelly on release) if you poke it.

### Variant A · Toaster (bold)

| t | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 130 | slot bar (a prop in the table) | opens: scaleX 0.15 to 1, opacity 0 to 1, 150 ms ease-out | none |
| 280 | dealt card (h) | pops up out of the slot: ballistic launch (g 7200), rotates -7° to 0, stretches while fast, clipped below the slot line | none |
| 744 | dealt card | lands 58 px after its apex: squash 1.7× class (≈ 0.82 tall), **hit-stop 44 ms**, rocks on a decaying rotation wobble | none |
| 744 + dx/1.1 | week tiles | hop up to ≈ 11 px with a smaller second bounce; delay grows with horizontal distance (a ripple, nearest first) | none |
| 744 | streak piece (l) | hops from the landing | none |
| 744 | footer button (persistent) | damped wobble 7.5 Hz, ±3.8 px, ±0.6° | none |
| 834 to 1004 | slot bar | closes: scaleX to 0.2, fade | none |
| 1392 | end | | |

### Variant B · Drop (restrained)

| t | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 230 | dealt card (h) | fades in over 90 ms 132 px above rest, falls (g 7200), rotation -4° to 0 | none |
| 422 | dealt card | lands: squash ×0.7, **hit-stop 26 ms**, one small bounce (e 0.13), settles | none |
| 422 + dx/1.1 | week tiles, streak | hop ≈ 4 px, ripple by distance | none |
| 422 | footer button | wobble ±1.9 px | none |
| 1062 | end | | |

**Pick: B for the daily deal, A reserved for the bridge (day 1).** Opening the app is the most frequent event in the product and the catalogue's own rule says it must be the quietest. The first card you are ever dealt gets the toaster; every later day gets the drop. The neighbours react the same way in both, so the room feels like one room.

RN: one shared progress per piece is not enough; each piece is a baked table. Pre-compute `(translateY, scaleX, scaleY, rotate)` per 12 ms with a small fixed-step function (`bakeDrop`) at module load, store it as a flat `Float32Array`, and play it with a single `useDerivedValue` that indexes by a shared clock (`withTiming(duration, { easing: Easing.linear })`). The slot is a `View` with `overflow: hidden` and an absolute bar. Neighbour hops are `withDelay(d, withSequence(withTiming(-A), withTiming(0)))` on the five tiles and the streak piece, about 10 animated views total. **Cheap, no Skia.** The bridge's deal runs the same function on the same card view.

## 2. mark-done-commit

Says: *I am writing this day down, and it costs a little effort.* Input is accepted on the press frame (`press` haptic at touch-down, unchanged). The write begins on release. A tap anywhere not on the button skips to the end state. The hold is a bonus, never a gate.

### Variant A · Plunger (bold, hold)

Hold phase (charge 0 to 1 over 1000 ms; it fires itself at full):

| t (hold) | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 0 | footer button | face sinks to depth 6 px as usual; the charge starts to fill the face from the left | `press` |
| 0 to 1000 | footer button | face sinks to 11 px (past its own slab), squashes (scaleX 1.03, scaleY 0.96); label turns into the charge read: five pips and "Charge 60", then "Max" | none |
| 0 to 1000 | dealt card | squashes under the charge (scaleY down to 0.92) and trembles on its mount, ≤ 2.2 px and ≤ 1.1° at about 8 Hz | none |
| 200, 400, 600, 800, 1000 | | each pip lights | `tick(0)`..`tick(4)` (the ladder) |

Release phase (T0 = finger-up, charge c; the numbers are for c = 1):

| t | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 0 to 72 | card | load: squash to 0.8, button springs back (spring-bounce) | none |
| 72 | card | launches: stretch 1.18 then 1, spins -720° (-360° below c 0.5), follows a projectile arc to the today tile, apex 62 px above it (26 px at c 0.15), flight 1100 ms (760 ms at c 0.15) | `launch` (new token) |
| 72 + 150 | button | spinner (`button-loading`) | none |
| 72 + 0.55 T to 0.77 T | card and ghost tile | card shrinks and fades, a ghost of the real kept tile fades up on the same path | none |
| 1172 | ghost tile | contact: squash 1.32 × 0.62, **hit-stop 70 ms** | `thunk` (new token) |
| 1242 | track | today's lavender tile becomes mint (spring-pop 0.7 to 1); other tiles ripple (≈ 9 px, delay by distance); button wobbles; slot springs closed (spring-settle) | none |
| 1292 | kept card (m) | drops into the vacated slot, lands soft | none |
| 2064 | end | | |

Accessibility: Enter / Space / VoiceOver `activate` commits at charge 0.6 with no hold; a quick tap (< 200 ms) commits at charge 0.15 (the small launch). Reduce Motion: no hold, no charge, no tick; press then release commits, the end state appears (Snap), `success` stays.

### Variant B · Bonk (restrained, single press)

| t | Object | Motion | Haptic |
| --- | --- | --- | --- |
| -150 | footer button | finger-down: huge squash 1.06 × 0.84 anchored at its base, 90 ms ease-out | `press` |
| 0 to 60 | footer button | stretch 0.9 × 1.26, hops 12 px | none |
| 60 to 110 | tray | bonk ring on the table (scale 0.2 to 1.5, 420 ms) and a **hit-stop of about 50 ms** | `launch` |
| 110 + dx/1.2 | week tiles, streak | jolt: hop ≈ 7 px, ripple by distance | none |
| 110 to 254 | dealt card | jumps 16 px with a -1.6° tilt, falls back | none |
| 254 to 308 | dealt card | flattened to 0.74 tall on a **held frame (54 ms)** | none |
| 277 | slot | at the bottom of the squash the dealt card is swapped for the kept card (cartoon swap), kept card pops (spring-pop), slot closes | none |
| 277 to 797 | ghost tile | pops out like a coin, arcs 74 px over the track, 1.5 spins, 520 ms | none |
| 797 | ghost tile | lands squashed 1.3 × 0.62, **hit-stop 50 ms**, hands over to the real tile, which pops mint | `thunk` |
| about 1500 | end | | |

**Pick: A (plunger), with the single-tap alternative built in on day one.** The commit is the only deliberate act of the day, so it earns weight. A short press still works and lands on the same end state. If testing shows people read the hold as a delay, fall back to B, which keeps most of the physical payoff and adds no new behaviour.

RN: `Pressable` with `onPressIn` starting `withTiming(1, { duration: 1000 })` on a shared charge value; `runOnJS(haptics.tick)(step)` on each 0.2 crossing; `onPressOut(charge)` launches; auto-fire at 1. Tremble is `Math.sin` on the UI thread driven by the same value. A11y: `accessibilityActions={[{ name: 'activate' }]}` and `onAccessibilityAction` fire at 0.6. The launch is one precomputed arc: a worklet that samples a quadratic and writes translate, rotate and scale on the card; the ghost tile is the real tile view with a cross-fading opacity. No Skia. **Watch:** the bridge's "Commit to day 1" should stay a plain press (it is the first-run commit, once ever).

## 3. celebrate-action (daily)

Says: *you did it, and then it rests.* Built, then rested: the tile lands, the table is knocked, the shapes burst and fall, the numeral rolls, the pills drop like tokens, and everything clears to the same end state as before. Continue and the pills are pressable from frame 0; a tap on empty space finishes the sequence (the `success` haptic fires once at the skip if it has not already). Settled in about 2.2 s (visible motion ends ≈ 2.1 s; tails run to 2.44 s in the clip).

### Variant A · Piñata (bold)

| t | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 0 to 120 | week track (waiting on the table) | fades in under the paper fade | none |
| 140 to 376 | tile (h, 180 px) | falls from above the screen (g 11000), rotating -6° to 0; its floor shadow grows and sharpens as it comes | none |
| 376 to 446 | tile | giant squash 0.56 tall × 1.4 wide on a **70 ms hit-stop** | none |
| 446 | | contact releases | `success` |
| 446 to 1006 | floor | shockwave ring, flat on the floor (scaleY 0.34), scale 0.25 to 2.6; a second ring in the tile's face colour +100 ms | none |
| 466 + dx/1.1 | week tiles | knocked: hop ≈ 11 px, ripple outward from the tile | none |
| 446 | footer button | wobbles ±4.6 px, ±0.8° | none |
| 446 to 2106 | confetti (30 pieces) | the dimension's figure shapes (circle, rounded square, ring) in figure, face, mint and lavender burst in a fan, g 2500, bounce on the floor line (e 0.46) and the frame walls, rest, then each pops to zero (clear starts at 1706, staggered over 260 ms) | none |
| 636 | day token (l) | drops in with a light bounce | none |
| 696 | day numeral | ones wheel rolls a full lap and lands on the day (spring 14/100, ≈ 700 ms) | `tick(0)`..`tick(3)` at 806, 946, 1106, 1286 |
| 776 | today's track tile | turns mint, spring-pop | `tap` |
| 1046 | title and line (s) | settle 26 px, no wobble | none |
| 1346 + 95 i | three pills (l) | drop in like tokens from 170 px, one bounce | none |
| about 2150 | settled | | |

### Variant B · Plink (restrained)

Same builder, smaller: tile falls from 90 ms, squash ×0.8 with a 24 ms hit-stop, one ring (scale to 1.9), tiles hop ≈ 5 px, footer wobbles ±2.3 px, 12 shapes tumble out of a narrow fan (g 2300, e 0.3) and clear from 1200 ms, a one-notch odometer (`tick(0)` only), pills drop from 90 px. Settled in about 1.4 s; clip tail 1.8 s.

### Escalation

The Week toggle on the celebrate card plays rung 2; rung 3 is spec only.

| | Day | Week (playable sketch) | Program (spec) |
| --- | --- | --- | --- |
| Stage | paper | paper | night screen (navy) |
| Tile | 180 px dimension tile | 168 px lead tile of the program | the emblem falls from higher; the board of 20 tiles hops into place row by row |
| Floor | 1 ring (2 bold) | 3 rings | rings also run up the walls |
| Confetti | 30 (12 calm) | 46 | 90 in two bursts 400 ms apart, piling on the floor until the next screen sweeps them |
| Track | today's tile turns mint | five tiles turn over like dominoes, 100 ms apart, `tick(0..4)` | the whole board domino-flips, `tick` ladder repeating, `triumph` on the emblem's landing |
| Rest | ≈ 2.2 s | ≈ 2.5 s (cap 3.0) | ≈ 4 s, skippable at any frame |

**Pick: A, with a decay rule.** Days 1 to 5 get the piñata, then it steps down to B's parameters until the week and program moments, which go bigger. This is the one rare big moment a day, so contrast matters: if everything is loud, nothing is.

RN: tile, ring and pieces are baked tables on shared values. **Confetti is the expensive item.** The page precomputes 30 trajectories at mount (about 2 ms) and plays them as keyframes. In RN, either precompute the same arrays and render one Skia `Atlas`/`Group` of 30 sprites driven by one shared clock (preferred: one Canvas for ≈ 2 s, no per-piece view), or fall back to 12 `View`s for the calm variant. **Do not run a live sim per frame in JS**; the floor/wall bounce is closed-form per step and is cheap to bake, and a baked path is deterministic (screenshots and Reduce Motion match). Odometer: a clipped column of digits with a `translateY` spring. Pills reuse `ledge-press`.

## 4. Scene transitions

Stage choice: a **single-screen stage** (keyed tray), not expo-router pushes. The wizard already swaps by `key` in `wizard.tsx` and `transitionDirection` is passed but unused; give the keyed `StepScreen` `exiting` and `entering` built from the baked tables, and keep the top row, the footer button and the tab bar *outside* the keyed view so they persist. Tabs stay native; the Today to Profile slide is an `entering`/`exiting` pair on the screen content.

| Move | A · Hop and drop (bold) | B · Settle (restrained) |
| --- | --- | --- |
| Leaving a tray | each piece crouches 90 ms (squash 0.84), hops 26 px, falls off the bottom behind the footer (gravity 9000 px/s²), 36 ms apart, top to bottom | crouch 60 ms, hop 10 px, falls 130 px while fading over 220 ms, 24 ms apart |
| Arriving | pieces fall from the ceiling in reading order, 56 ms apart from T 190, weight class decides the bounce and squash; heavy pieces hit-stop | pieces fall 90 px with a 90 ms fade, 40 ms apart from T 150, bounce ×0.6, squash ×0.6 |
| Persistent chrome | the footer button and the progress bar wobble from each landing (amplitude by weight and distance); the footer button changes label with a pop; chrome that leaves falls away; chrome that arrives pops up from the floor | same at half amplitude |
| Quiz answer | the answer's marker leaves its option as a ball, arcs 70 px into the progress bar (430 ms), is absorbed; the bar springs (spring-bounce) and wobbles; for multi-select each chosen option sends a ball, 90 ms apart | same |
| Results scores to program | scores card (m) drops; the six bars grow in on spring-bounce, 70 ms apart, after it lands | same, smaller |
| Bridge | the dealt card gets the toaster (variant A of `deal-in`) | the drop |
| Today to celebration | the Today tray falls away, `addCelebrate` runs on the new tray from T 190 | same, plink |
| Celebration to Today | Continue; the celebration pieces fall away, Today (kept) drops in, kept card lands | |
| Today and Profile | the tray leans against its own acceleration and slides sideways with inertia, 34 ms lag per piece, arrives on spring-bounce with a lean that settles; the selected tab piece pops | |

Input: the new tray, the top bar and the footer take touches from frame 0 (the outgoing tray is inert via `pointerEvents="none"`); tapping empty space finishes any running effect. **Pick: A for onboarding (the user sees it once), the slide for the tabs, B's pacing as the default once the program is running.**

RN: `Animated.View` per piece with `entering`/`exiting` custom `Keyframe`-like worklets reading the baked tables; the hit-testing of `exiting` views must be verified on device (the catalogue already flags this). 5 to 8 pieces per tray, each one view and one animated style, plus the chrome. The ball is one absolutely positioned view above the tray. **Cost: moderate; the risk is the count of simultaneous animated views, not any single effect.**

## What changes in the catalogue

New tokens:

- Gravity: `gravity-toy` 9000 px/s² (drops, hops), `gravity-confetti` 2500 px/s², `gravity-launch` 7200 px/s² for pops.
- Weight classes `s l m h` with the restitution, squash, knock and hit-stop values above as a table the effects read, so a new piece is tuned by choosing a class, not by writing a spring.
- Hit-stop: `dur-hitstop` 44 ms (heavy), 70 ms (celebration tile), 26 to 54 ms (restrained). Allowed on objects, never on the screen.
- Springs: `spring-jelly` 9 / 300 / 1 (boop, tab pop), `spring-roll` 14 / 100 / 1 (odometer, ζ 0.7), the rest unchanged (`settle`, `bounce`, `pop`).
- Haptics: **new** `launch` = `impactAsync(Light | Medium | Heavy)` by charge (< 0.4, < 0.8, else), `thunk` = `impactAsync(Rigid)` at a heavy landing. `tick(step)` is reused for the charge ladder (0 to 4, 200 ms apart, well above `gap-haptic-min`). The only `press` stays on the press frame; `success` stays at the celebration's contact release, not at the hit-stop start, so they sit at least 80 ms apart from `launch`/`thunk`.
- Persistent pieces: a tray / chrome split in `Wizard`, and a `react(impacts)` helper that bakes the damped wobble.

Rules to add or loosen:

- **Add:** text never wobbles (`s` class). Add: wobble amplitude is bounded (≤ 12 px for pieces, ≤ 4.6 px for chrome, ≤ 2.2 px tremble); it is a rigid body, never the whole screen.
- **Add:** a hold is a bonus, never a gate; every hold has a single-tap and an `activate` path.
- **Loosen:** `step-advance` becomes tray-out plus tray-in (two-way) instead of a 150 ms fade plus a 24 px slide; a first touch is possible from T 190, not T 100, but the new controls are live from frame 0.
- **Loosen:** the daily celebration cap from 1.5 s to 2.2 s (days 1 to 5), then it steps down to the Plink set (≈ 1.4 s).
- **Unchanged:** arrivals silent; `press` once a day; no idle loops; every effect has a Reduce Motion form; no flashes (the only bright change is a single ring and a tile turning mint).

## RN feasibility and cost

| Item | Technique | Cost | Flag |
| --- | --- | --- | --- |
| deal-in | baked table per piece, shared clock | cheap | none |
| commit A | shared charge value, arc worklet, ghost tile | low to moderate | hold needs the a11y path |
| commit B | baked sequence on release | cheap | none |
| celebrate | baked tables, rings, confetti | moderate | **confetti**: precomputed trajectories, one Skia Atlas, or 12 Views for the calm set; live sim not recommended |
| transitions | keyed tray with `entering`/`exiting`, chrome outside | moderate | simultaneous view count, `exiting` hit-testing on device |

Reduce Motion: every tween collapses to its end state, ticks drop out, `success` stays; the celebration's rings, confetti and shadows are omitted (they are decoration), and the odometer, tile, pills and mint tile land at the same end state. Verified in the playable (Snap).

## Risks

1. **Childish for a relationship app.** The chunky world is already the brand, but physics can read as a toy shop. Keep it warm: the palette and glyphs are untouched, the *rare* moments are loud, the daily deal is calm, and text never bounces. The celebration copy stays adult ("Another day kept"). No faces, no sound effects, no cartoon words ("bonk" is the design name only).
2. **Old by day 15.** The commit and the celebration repeat daily. The decay rule (piñata days 1 to 5, then plink; plunger stays but a quick tap is as good), the weekly and program escalation as the places the big sequence returns to, and an optional "calm" setting that just selects the restrained parameter set.
3. **Hold discoverability.** A hint line ("Hold to charge, or just tap") is shown; a short tap is not penalised; telemetry on tap versus hold decides whether to keep the plunger.
4. **Cost and time-to-first-touch.** Transitions are 1.0 to 1.8 s end-to-end but input is live from frame 0 and a tap skips. The longest tails are bounce settling, not visible motion. Honest mid-range risk: a tray of 8 animated views on a low-end Android.
5. **Persistent-piece reactions under VoiceOver.** The wobble is on independent properties and is skipped under Reduce Motion; there is no change to the accessibility tree.
6. **Not verified here:** the real haptics (diamonds only), React Native performance, the device feel of the baked tables versus Reanimated springs (these are equations, not the same integrator), and dark mode on a physical device (checked in the browser only).
