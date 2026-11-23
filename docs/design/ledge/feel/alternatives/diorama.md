# Motion direction C: Diorama (layered scenes in depth)

Status: draft for review, one of three alternatives to the first motion pass. Evidence: `SPEC` plus a playable HTML draft (`../../alt/diorama.html`, `diorama.js`, `diorama.css`). Nothing here has been felt on a device. Token names, haptics and rules are those of `../effects-catalog.md`; additions are marked **new**.

## The pitch

Each screen is a small stage built from flat layers at different depths: the paper, the set behind, the pieces, the foreground. A scene is **built and struck** like a pop-up book. On arrival the layers stand up from flat (rotateX about a bottom hinge), back to front, spring past upright and settle; on leaving they fold down or the whole set turns like a page. Objects carry their depth: lifting one brings it toward you (it scales up, its face rises, its slab shows deeper) and the layers behind it give a few pixels. Visual identity is untouched: flat colour, slabs, no shadows, no gradients; only staging moves.

One idea runs through all four items: **the day is dealt as a card, folded into the kept tile, and unfolded again as the celebration.** The tile the commit makes is the same object that opens into the pop-up. That is the thing the first pass lacked (each effect was a separate fade, drop or ring).

How the reference draft is built: the solver, `Clip` and timeline strip are copied from `effects.js` (one master clock, speed, Reduce Motion, scrub). 3D is **RN-shaped on purpose**: every animated view carries its own `perspective(...)` in its own transform, nothing uses `transform-style: preserve-3d` (RN has none), faces are two sibling views with backface hidden, and nesting is flat.

## 1. deal-in

| | A · Stand-up (bold) | B · Lift forward (restrained) |
| --- | --- | --- |
| Says | Today's set is built in front of you; the card is the last piece up | One object arrives; the masthead gives a little |
| Lands / settled | about 420 ms / 640 ms | about 410 ms / 560 ms |

**A · Stand-up**

| t (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 0 | numeral + streak (back layer) | stands from 66 deg, `spring-card`, hinge at bottom, opacity 90 | none |
| 50 | week track base | same | none |
| 120 + 40i | five tiles | stand from 80 deg, `spring-pop` | none |
| 190 | the card | lies flat (88 deg, scale .94), stands, leans about 11 deg past upright (**new** `spring-stand`), rises 12 px and 1.03 at the apex, settles | none |
| 330 / 350 / 370 | numeral, track, history | dip 4 / 4 / 3 px as the card comes forward, spring back | none |
| 330 | footer CTA | stands from 62 deg, pressable from here | none |
| any time | card | leans up to 5 deg toward the finger (gesture), springs back on release | none |

**B · Lift forward**

| t (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 160 | the card | translateY 36 to 0, rotateX 20 to 0, scale .9 to 1 on `spring-card`; opacity `dur-fast` | none |
| 300 / 320 | numeral, track | dip 3 px once | none |
| 320 | footer CTA | rises 12 px, `dur-base` | none |

Neither has a loop. Both are skippable by touch (snap) and the lean works in both. **Pick: B as the daily default, A on the first deal of each week** (days 1, 6, 11, 16). Reason: the deal is the most frequent event in the app (rule 12); A is 20 animated views every morning and will be skipped by day 15. Used four times in a program it stays a surprise. If the owner wants one only: A, because B alone is still "a card that fades in".

## 2. mark-done-commit

Never optimistic is kept: the press starts the effect, the **write pending is a visible hover**, the landing waits for the write, and a failed write plays the effect backwards with `warn`. The draft has a "Write: fails" switch.

**A · Fold and drop (bold)**

| t (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 0 | button; card | button `ledge-press`; the card is swapped for a rig and lifts 14 px, scale 1.05 (110 ms), its footprint appears as a dashed outline, slab shows deeper | `press` |
| 120–380 | top half | folds forward onto the bottom half (rotateX 0 to -180, own perspective 1100); the mint inside shows | none |
| 385 | crease | swap to the two-column rig | `tick(0)` |
| 400–650 | left half | folds onto the right (rotateY 0 to 180) | none |
| 650 | check | pops on the mint square | `tick(1)` |
| 660–920 | tile | shrinks to about half and hovers over its slot | none |
| 150 | button | `button-loading` after `delay-spinner` | none |
| 920–1000 | wait | tile holds in the air while the write is pending | none |
| 1000–1130 | tile | drops on the slot (ease-in) | none |
| 1130 | slot | press-in to .86, **hit-stop 70 ms**, release `spring-pop`, slot turns mint, ring, neighbours dip 3 px. **T0 of celebrate-action** | `thud` (**new**) |
| 1250 | footprint | the "Kept for today" card stands in it | none |

Failure: at 1000 `warn`, `inline-notice`, and the fold plays backwards to the dealt card (about 1.2 s); the button is usable throughout.

**B · Stamp (restrained)**

| t (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 0 | button; card | `ledge-press`; card lifts a hair (12 px, 1.04) | `press` |
| 110–170 | card | slams flat: face onto its slab, scale .965 | none |
| 170 | impact | **hit-stop 70 ms**; a mint ring spreads on the paper; the face turns mint with the check; neighbours dip 3 px | `thud` |
| 300–700 | wait | card stays pressed and mint while the write is pending | none |
| 700–1010 | card | tosses to its slot on an arc (rotateX 38 deg at the apex, shrinking to tile size) | none |
| 1010 | slot | as A: press-in, hit-stop, release, ring | `thud` |
| 1130 | footprint | kept card stands | none |

Single tap in both. A **hold-to-stamp** (charge ring, 400 ms) is possible on B later and would have to keep this tap as the accessible alternative; the draft does not build it. **Pick: A.** It is the only moment in the app the user does something deliberate once a day, and the fold is the origin of the tile that the celebration then opens. Cost is real (see feasibility); B is the fallback if the split views misbehave on Android.

## 3. celebrate-action (daily), with week and program

T0 is the tile landing in its slot (end of `mark-done-commit`), not the write: the commit already carried the write, so the celebration starts with the tile that was just made.

**A · Pop-up page (bold)**

| t (ms) | Object | Motion | Haptic |
| --- | --- | --- | --- |
| 0 | pop-up page | stands up out of the board (rotateX 78 to 0, `spring-stand`), Today tilts back and fades | none |
| 0–240 | closed mint tile | grows out of the slot to centre, comes forward (`spring-bounce`, lift bump) | none |
| 240 | the page | two halves hinge open (±114 deg, **new** `spring-hinge`), their insides show, they fade by 660 | none |
| 260, 300, 340, 380, 420 | five paper figures | stand up back to front (`spring-stand`), each drifts 6 to 16 px sideways as it stands (parallax) | none |
| 330 | day tile | pops forward .8 to 1.12 to 1 (`spring-bounce`) on a slab that grows to 14 px and back; ring burst | `success` |
| 560–1000 | light sweep | one skewed translucent band crosses every layer; back layers slower | none |
| 640 / 720 | title, line | `content-rise` (text never rotates) | none |
| 800 | counter | split-flap flip 6 to 7 (120 + 150 ms) | `tap` at 920 |
| 980 + 40i | week track | tiles stand | none |
| 1200 + 60i | reflection pills | stand from flat; live from here | `select` on pick |
| 1500 | rest | everything stops; springs finish by about 1.8 s | none |

**B · Stand-up tile (restrained):** 190 tile stands from flat (84 deg, `spring-stand`) on a growing slab, `success` at 190, two figures stand at 110 / 150, one sweep at 330, title 520, flip 640 (`tap` 760), track 800, pills 960, rest 1300.

Skip: tap anywhere that is not Continue or a visible pill snaps to the end (`success` fires once at the skip if it has not). Reduce Motion: 100 ms fade, the same end state (pixel-identical in the draft for all variants); `success` once at about 100 ms. **Pick: A.** B is the cheap floor if the doors are cut.

**Escalation (playable sketches in the draft, A's grammar)**

| Tier | What changes | Beats that differ |
| --- | --- | --- |
| Day | tile 196, five figures, one sweep, one flip | as above |
| Week | the program's lead tile (168) opens from the same closed tile; seven figures reaching past the tile's width; the counter flips weeks 1 to 2 | five tiles turn mint at 1000 + 90i with `tick(0..4)` (existing ladder), W2 badge drops at 1560 (`spring-bounce`), settled about 2.0 s |
| Program | the night screen is the book: a closed navy book rises (200), opens at the centre (520), the lavender emblem stands up from the fold (560), six small figures in the six dimension faces stand around it (640 + 40i), confetti falls once (existing 54 pieces), the 4 x 5 board unfolds a row at a time (1000 + 70r), CTA last (1380) | `triumph` at 720 and 860; settled about 1.7 s |

Escalation is by **spread and parts**, never by a new move: the daily has one hinge and five layers, the week seven, the program adds a whole second scene. That keeps frequency and tier aligned.

## 4. Scene transitions (mini click-through in the draft, all real)

| From to | Effect | What happens | Haptic | Input live |
| --- | --- | --- | --- | --- |
| question to question (and the last question to results) | `page-turn` | old page turns away on its left edge (rotateY 0 to -88, 240 ms, ease-in, persp 1400); new options stand up 50 ms apart from 90 ms; the quiz top row stays, its bar springs | `select` on pick | 100 ms |
| question to previous | `page-turn-back` | the previous page turns back over (280 ms) | `tap` on the icon | 100 ms |
| results.scores to results.program, program to bridge | `set-slide` | old set slides back into depth (translateY -16, rotateX 14, scale .9, fades) while the new set rises forward (`spring-card`, from 60 ms); nearer pieces travel further; score bars grow in order | none | 100 ms |
| bridge to Today (first run) | `card-keeps-its-place` | the set around the card is struck nearest-piece-first (fold down, 40 ms apart); the card travels to Today's card position (`spring-card`, 120–520 ms) and is swapped for Today's own; Today's layers stand up around it (250+); tab bar stands; footer flips "Commit to day 1" to "Mark as done" | `press` 0, `tap` 520 | 120 ms |
| Today to celebration | `mark-done-commit` then `popup-rise` | the fold above; at the landing the celebration stands up out of the board while Today tilts back | as above | Continue live from frame 0 |
| celebration to Today | `popup-strike` | the page folds down into the board (rotateX 80, 240 ms, ease-in); Today comes forward; the kept card stands in the footprint; tab bar stands; footer folds away | `tap` | 100 ms |
| Today to Profile and back | `turntable` | both sets sit on a turntable: out set turns -60 deg, slides 38% and shrinks to .84; the other turns to face you (`spring-card`, from 30 ms); tab bar stays, the active tile swaps at 90 ms | `tap` | 80 ms |

Footer button and top row are persistent chrome: the footer flips its label (95 ms swap), slides to its new seat when the tab bar comes or goes, stands up or folds down; a press during a transition skips it first, then acts. Reduce Motion: a 100 ms cross-fade, no rotation, no perspective, no parallax.

## 5. What changes in the catalogue

**New tokens.** `spring-stand` 15 / 190 / 1 (zeta .54, +13%, within 2% by about 530 ms): things that stand up. `spring-hinge` 17 / 150 / 1 (zeta .69, +5%): doors. `rot-stand` 84 to 90 deg flat, hinge at the bottom edge. `persp` 900 to 1100 px, per element (never shared). `stagger-stand` 40 to 60 ms. `hit-stop` 70 ms (a hold, not a slow-down). `lift-card` 14 px with scale 1.05 and a revealed slab. `dur-turn` 260 ms. **Haptic** `thud` = `Haptics.impactAsync(ImpactFeedbackStyle.Rigid)`, for a landing or stamp; never in the same 80 ms as `success` (the draft keeps them 200+ ms apart).

**Effects replaced or reshaped.** `deal-in` (stand-up or lift-forward; the card's first frame is flat). `mark-done-commit` (the fold or stamp, minimum about 1.1 s to the landing; the write may take longer, never shorter than the fold). `tile-drop` and `ring-burst` (daily): the tile pops forward on a transient slab inside the doors-open; the ring stays. `kept-flip` (daily) is gone: the slot turned mint at the landing, before the celebration. `overlay-fade` for celebrations becomes `popup-rise` / `popup-strike`. `step-advance` gains `page-turn` for questions and `set-slide` for reading steps. `tab-switch` (native) becomes `turntable`.

**Rules added.** (a) Text never rotates past about 60 degrees and never while moving over 260 ms; text rises and fades, only pieces stand up. (b) Perspective is per element; no effect may need a shared 3D context. (c) A slab only appears on an object while it is lifted (transient), except where a slab is already part of the piece; static content stays flat (rule 11 untouched). (d) One signature moment per screen still holds: Today's is the fold, not the deal.

## 6. RN feasibility and cost

| Piece | Build | Cost and risk |
| --- | --- | --- |
| Stand-up / lift (deal-in, pills, tiles, layers) | Reanimated 4 `transform: [{ perspective }, { rotateX }]` with `transformOrigin: "50% 100%"`; perspective first for Android | cheap; verify hinge origin on Android (`transformOrigin` needs RN 0.73+, fine on 0.85) |
| Two-sided hinge (doors, fold flaps) | two sibling Views per door, `backfaceVisibility: "hidden"`, the back with a translate pair around `rotateY(180)` | moderate; verify backface hidden on both platforms (Android differs, flagged in the catalogue's `card-flip`) |
| Fold (mark-done A) | needs split views: the card's content twice, each clipped (`overflow: hidden` plus a counter-offset child); step 1 is two Views, step 2 a flat group with rotateY | **expensive and the riskiest item**: the card subtree renders twice for 650 ms; text must stay crisp under a 3D transform on a low-end Android; if it flickers, fall back to B |
| Pop-up page (celebrate A) | about 25 animated Views, one clock; light sweep = skewed translucent View per layer, clipped | moderate; sweeps are the first cut if frames drop; Skia not required |
| Confetti, board | as the existing catalogue | unchanged |
| Page-turn, set-slide, turntable | a **single-screen "stage"** for onboarding (the wizard is already state-driven, `wizard.tsx` swaps by key), keyed `entering` / `exiting` wrappers with custom keyframes | turntable on tabs: either the tab navigator's custom scene animation (check what the installed `@react-navigation/bottom-tabs` exposes) or render both tab bodies inside the stage and drive the tab bar ourselves; **not verified** |
| Celebrations | stay overlays (root-level), as now | the pop-up rise needs the underlying Today kept mounted |
| Haptics | named tokens only; `thud` new | `tick(i)` flattens on Android as before |

Everything is `Reanimated` shared values on one progress; no Skia needed; no gesture-handler beyond the card lean.

## 7. Risks

- **Getting old by day 15.** Stand-up on every deal will. Mitigation: B daily, A first deal of a week; the fold stays daily because it is a once-a-day deliberate act and about one second.
- **Time to celebration.** The fold gives a minimum of about 1.1 s between press and celebration, even when the write returns in 100 ms. That is the price of the signature moment; the fold is skippable (a tap jumps to the hover), the write is never skipped.
- **3D on Android.** Per-element perspective is the safe form, but backface culling, clipping of rotated Views (`overflow: hidden` on a rotated parent) and perspective origin differ; every hinge needs a device pass. Reduce Motion is the safety valve and is pixel-identical to the end state.
- **Legibility while layers rotate.** Text is on pieces that stand from 62 to 66 degrees at most, with opacity rising in the first 90 ms; headings never rotate. The page-turn old page is gone by 88 degrees (before its back would show). The quiz is the risky place: answers must be readable within 100 ms; they are (the pieces stand 62 degrees at the steepest).
- **Fold needs a second copy of the card.** If the card content changes size (long text on a small phone) the quarter-view geometry must be measured at press time, which the draft does.
- **Too much for a wellbeing app.** Warm, but 25 animated views at the celebration is loud for a quiet product; the restrained variants exist for that reason and should stay shippable.
- **Tab turntable and VoiceOver.** The outgoing set must be inert and hidden from the accessibility tree from the first frame; focus moves to the new heading when the arrival ends (rule from the catalogue).

## 8. What the draft cannot show honestly

Real springs on device (the solver is the same as the baseline's), haptics, backface behaviour and text sharpness on Android, frame cost of the fold on a floor-spec phone, and whether the minimum 1.1 s commit reads as ceremony or as lag. All of it needs a device pass before the owner decides.
