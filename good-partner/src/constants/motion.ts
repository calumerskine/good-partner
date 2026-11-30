import { Easing } from "react-native-reanimated";
import { NOTE, RISE, ROUND, TRAY_LEAVE, TRAY_TO_ROWS, TURN } from "./motion-rounds";

/** Hoisted: `Motion.note`'s pose shapes carry them (`note-pose.ts` imports no `Motion`). */
const SETTLE = { damping: 20, stiffness: 180, mass: 1 } as const;
const BEZIER = {
  out: [0.33, 1, 0.68, 1],
  in: [0.32, 0, 0.67, 0],
  inOut: [0.37, 0, 0.63, 1],
  dealFlight: [0.3, 0.55, 0.25, 1],
  /** `ease-fall`: confetti. */
  fall: [0.2, 0.6, 0.4, 1],
} as const;

/**
 * The motion vocabulary. Source: `docs/design/ledge/feel/effects-catalog.md`
 * §1.5. Every duration, delay, curve, spring, stagger and distance in the app
 * comes from here — components never carry literals.
 *
 * Overshoot comes from springs only; no `Easing.back`.
 */
export const Motion = {
  duration: {
    instant: 0, press: 90, fast: 150, base: 250, slow: 400, xslow: 600,
    spin: 800, flipOut: 120, flipIn: 160, sheetOut: 220, fall: 2400, skeleton: 1400, ambientLife: 8000, glow: [14000, 17000, 20000],
  },
  // `stepGuard`: catalogue rule 15's arrival guard, applied to the wizard — the
  // finger that moved the step on is still on the footer, so the next step's
  // HUD ignores presses for its own arrival (`dur-base`). Input only.
  // `deal`: where Today's `deal-in` starts (flows/today.md §3.1, two `stagger.base`
  // steps in) — the moment `lastDealtDay` is written.
  // `triumph`: the gap between the finale's two heavies (catalogue `triumph`).
  delay: { advance: 350, spinner: 150, holdPressMin: 60, hapticGap: 80, stepGuard: 250, deal: 160, triumph: 140 },
  easing: {
    out: Easing.bezier(0.33, 1, 0.68, 1),
    in: Easing.bezier(0.32, 0, 0.67, 0),
    inOut: Easing.bezier(0.37, 0, 0.63, 1),
    fall: Easing.bezier(0.2, 0.6, 0.4, 1),
    linear: Easing.linear,
  },
  spring: {
    settle: SETTLE,
    bounce: { damping: 16, stiffness: 200, mass: 1 },
    pop:    { damping: 16, stiffness: 340, mass: 1 },
    card:   { damping: 18, stiffness: 170, mass: 1 },
    glide:  { damping: 26, stiffness: 240, mass: 1, overshootClamping: true },
    thud:   { damping: 13, stiffness: 520, mass: 1 },
    wobble: { damping: 9,  stiffness: 230, mass: 1 },
    stand:  { damping: 15, stiffness: 190, mass: 1 },
    hinge:  { damping: 17, stiffness: 150, mass: 1 },
  },
  stagger: { item: 30, row: 60, base: 80, tile: 90, stand: 40 },
  distance: { rise: 12, nudge: 8, slide: 24, deal: 48 },
  camera: {
    lean: 1.045,
    pan: { ms: 560, pull: 0.06 },
    tabPan: { ms: 460, pull: 0.04 },
    drop: { ms: 560, pull: 0.08 },
    /** `celebrate-program`: out `out` ms to zoom `k` between Today and the board, in `in` ms. */
    pullOut: { out: 560, in: 540, k: 0.5 },
    hitStop: 70,
  },
  /**
   * `spider-draw` (catalogue): axes, labels and the line overlap into about one
   * second. `*At` is where a phase starts after T0; the fill fades in as the
   * line lands.
   */
  spider: { axes: 250, labels: 300, line: 600, fill: 250, labelsAt: 150, lineAt: 200, fillAt: 600 },
  /**
   * Catalogue §1.4's scales and alphas. `markerFrom`: `select-mark`'s marker
   * start (peaks about 1.15 on `spring.pop`). `popFrom`: the star, the
   * mini-track discs, a kept-tile pop. `squash`: `streak-roll`'s piece.
   * `ringPulse`: `today-ring-pulse`'s ring at its widest.
   */
  scale: { markerFrom: 0.3, popFrom: 0.4, squash: 0.9, ringPulse: 1.22 },
  /** `alpha-skeleton-low` (the pulse's floor); `ringPulse`: the emanating ring's start. */
  alpha: { skeletonLow: 0.45, ringPulse: 0.5 },
  /**
   * `results-reveal` / `score-bars-grow` / `start-here-highlight`, ms after the
   * scores mount: row *i*'s bar starts at `barsAt` + `rowApart` × i (no cap:
   * the last of six is at 1170); a low row's wash at `washAt` + the same; its
   * star `starAfter` after its wash. The scores are a drawn card (`table.draw`,
   * landing at 450 ms), so the bars wait 420 ms past the landing, as the
   * reference's do (bars at 1040 against its landing at 620); the wash
   * follows each bar's `duration.xslow`. Token *i* lands on row *i* as its bar
   * starts (`table.trayToRows`).
   */
  reveal: { barsAt: 870, washAt: 1470, starAfter: 100, rowApart: 60 },
  /** `today-ring-pulse`: after the tile appears. */
  ringPulse: { at: 420 },
  /** `streak-roll`: the number's travel, and the new one's start after the old. */
  roll: { distance: 20, lag: 60 },
  /**
   * The done state's arrival (flows/today.md §3.3c; inner-app spec §6.3), ms
   * from T0 — Today visible and uncovered after a celebration. The kept card
   * rises at 0, `streak-roll` at `streakAt`, and the blocks below it (the
   * check-in offer, tomorrow's card, the side deck) from `blocksAt`,
   * `stagger.base` apart: a quiet beat after the roll.
   */
  done: { streakAt: 200, blocksAt: 600 },
  /**
   * The weekly check-in's result (inner-app spec §6.7), ms from the second
   * pick's auto-advance, as the hand is thrown (`table.throw`): the score row
   * `content-rise`s at `rowAt` with its bar at the day-1 value (the clock waits
   * there for the write: never optimistic); at `growAt` a higher score grows
   * (`score-bars-grow`, `duration.xslow`, with `count-up`) and a same or lower
   * one snaps; the heading and line rise at `headingAt`; "Done" at `doneAt`.
   */
  checkIn: { rowAt: 200, growAt: 420, headingAt: 600, doneAt: 1040 },
  /**
   * `sheet-drag`: upward drag is rubber-banded at `rubber`; a release past
   * `dismissAt` of the sheet's height, or faster than `dismissVelocity` pt/s,
   * dismisses.
   */
  sheet: { rubber: 0.15, dismissAt: 0.3, dismissVelocity: 800 },
  /**
   * `deal-in`, the "calm" constants of `DEAL` in `effects-table.js`: the top
   * card winds up `wind` ms at the deck, flies `flight` ms on an `arc` px arc
   * swaying `sway`° and tilting `tilt`°, lifts `lift` (scale) at the top, is
   * face up by `flipBy` of the flight, and lands with `squash` and a `press` px
   * dip on `spring.thud`, rocking `rock`° on `spring.wobble` for `settle` ms.
   * The deal starts `delay.deal` after it is decided (the lead-in, when
   * `lastDealtDay` is written). `deck`: the stack gives by `give` px on
   * `spring.pop` as the card leaves it, and its count ticks `countAt` ms later;
   * a card shelved onto it lands from `land` px on `spring.pop` (`toBridge`).
   * `hop`: the week track's tiles jolt `nudge` px from contact, nearest first,
   * `lag` ms for every `lagPer` px from the card's centre (a `jolt` of `tau` /
   * `period` over `ms`).
   */
  deal: {
    wind: 90, flight: 340, arc: 26, sway: 2, tilt: 8, lift: 0.04, flipBy: 0.6,
    squash: 0.012, press: 1.5, rock: 0.4, settle: 520, perspective: 1100,
    deck: { give: { x: -6, y: 8 }, land: { x: -6, y: 8 }, countAt: 60 },
    hop: { nudge: 1.5, lag: 26, lagPer: 60, tau: 80, period: 34, ms: 330 },
  },
  /**
   * The card notices you (`bindNotice` in `effects-table.js`): a touch tilts
   * the card toward the finger — `rx`° / `ry`° at the card's edge, scaled to
   * `scale` — over `duration.press`, and on release it springs back on
   * `spring.bounce`. Once per touch, never on idle.
   */
  notice: { rx: 5, ry: 6, scale: 0.985, perspective: 900 },
  /**
   * `card-flip`: the turn about Y on `spring.card`, seen through `perspective`.
   * `style` is the device spike's call — `turn` (as specified) or `fade` (a
   * `duration.fast` cross-fade between faces). Reduce Motion is always the
   * cross-fade, at `reduce.fade`.
   */
  flip: { perspective: 1200, style: "turn" as "turn" | "fade" },
  /**
   * Cubic-bezier control points for curves computed by hand on a moment's
   * clock (a clip's transforms are functions of `t`, not timings). `out`,
   * `in`, `inOut` are `easing.*`'s; `dealFlight` is the deal's flight.
   */
  bezier: BEZIER,
  /**
   * `table-flow` (`effects-table.js`), the onboarding table:
   * - `throw`: the old question card is thrown down and away (`discardClip`):
   *   `ms` on `bezier.in`, to `x`/`y` px, tipped `rx`° and turned `rz`°, its
   *   width scaled by `sx`, seen through `perspective`.
   * - `draw`: the next card drawn from the deck `at` ms in. Deliberately not
   *   `QDEAL`: a quiz deals 15+ cards in a row, and the reference's lively
   *   landing (press, squash, a rock on `wobble`) grew tedious on device. A
   *   quicker, calmer flight that glides into place on its own ease-out, with
   *   no landing beat. The day's deal (`deal`) keeps the full landing.
   * - `night`: `night-exit` / `night-return` — the ground swaps over
   *   `duration.slow`; welcome's content leaves over `duration.fast` by `exitY`
   *   px; the step coming back to welcome leaves by `exitX` and welcome
   *   arrives `returnAt` ms in over `duration.base` from `-distance.slide`.
   * - `carry`: `ms` and `lift` for what travels — the two lowest-score tokens
   *   to the program card (with a white `rim` px ring). `tabRiseAt`: the tab bar
   *   rises from this far into a move that brings it, over `duration.slow`.
   *   `tabArriveAt`: the same rise on Today's fresh arrival from onboarding
   *   (a cut), starting as the fifth and last block does (`Rise` index 4: its
   *   100 ms lead plus four `stagger.base`), so the bar, the largest motion on
   *   screen, comes last.
   */
  table: {
    throw: { ms: 380, x: -80, y: 600, rx: 26, rz: -20, sx: 0.1, perspective: 1000 },
    draw: {
      at: 100,
      shape: {
        wind: 50, flight: 300, arc: 24, sway: 2, tilt: 8, lift: 0.04, flipBy: 0.55,
        squash: 0, press: 0, rock: 0, settle: 0,
      },
    },
    night: { exitY: -12, exitX: 12, returnAt: 100 },
    /** "Choose this program" shelves the program card into the deck at the
     *  table edge (`toBridge`): `ms` on ease-in-out, rising `lift`, turning to
     *  `turn`°, face down by the end. The card leaves on the press; the camera
     *  pans `panAt` ms later. */
    shelve: { ms: 520, lift: 20, turn: 9, panAt: 60 },
    /** The program's deck first seen (`onboarding-arrivals-lab.html`): on the
     *  first landing on the results' program, its card backs slide out from
     *  under the navy card, the top one `at` ms after the pan ends and each
     *  next `apart` later, on `spring.pop`, to their `backs` poses (px, °). */
    debut: {
      at: 80,
      apart: 50,
      backs: [
        { x: 5, y: 7, rz: 1.2 },
        { x: 10, y: 13, rz: 2.4 },
        { x: 15, y: 18, rz: 3.4 },
      ],
    },
    carry: {
      tokens: { ms: 500, lift: 24, rim: 2 },
    },
    tabRiseAt: 120,
    tabArriveAt: 420,
    /** The slide between a round's two cards (`TURN`, `motion-rounds.ts`). */
    turn: TURN,
    /** How a quiz card arrives and leaves with no deck before the program (`RISE`). */
    rise: RISE,
    /** A round's end: the throw, the token's flight and landing (`ROUND`; §6.3). */
    round: ROUND,
    /** The tokens leave the tray for the score rows (`TRAY_TO_ROWS`; §6.6). */
    trayToRows: TRAY_TO_ROWS,
    /** The empty tray leaves after the last token has departed (`TRAY_LEAVE`; §6.6). */
    trayLeave: TRAY_LEAVE,
  },
  /**
   * The sealed note (`NOTE`, `motion-rounds.ts`; §6.5–6.7): the field's limits,
   * and the shapes `sealPose`, `exchangePose`, `arrivePose` and `openPose` take,
   * with their curves (and, for the seal, `spring.settle`) added here.
   */
  note: {
    ...NOTE,
    seal: { ...NOTE.seal, spring: SETTLE, ease: BEZIER },
    exchange: { ...NOTE.exchange, ease: BEZIER },
    arrive: { ...NOTE.arrive, ease: BEZIER },
    open: { ...NOTE.open, ease: BEZIER },
  },
  /**
   * `welcome-ambient`: 34 faint shapes (`welcomeField` in `screens-v2.js`,
   * seed 9, 18–92px) each fading in, drifting and fading out over its own life
   * (`tempo` ± `lifeSpread`; Medium, 8 s, is the default — spec §14 Q2), the
   * fill at `fillAlpha`, a ring's edge at `ringAlpha`. In: 0 → `inAt` of the
   * life; out: `outAt` → 1. The glow's three blooms drift over
   * `duration.glow`.
   */
  welcome: {
    pieces: 34, seed: 9, min: 18, max: 92, tempo: 8000, lifeSpread: 0.3,
    fillAlpha: 0.11, ringAlpha: 0.16, ringEdge: 0.12, inAt: 0.22, outAt: 0.7,
    turn: 14, popFrom: 0.7, outScale: 0.92, quietPad: 24,
  },
  /**
   * `mark-done-commit` (`stampClip` in `effects-table.js`), on the commit's
   * clock. The press frame lifts the card `lift.y` px to `lift.scale` over
   * `lift.ms` (`bezier.out`); it slams `slam.y` px into the table and down by
   * `slam.scale` over `slam.ms` (`bezier.in`): contact at lift + slam, where the
   * clock holds `camera.hitStop` and `thud` fires. While pressed it rocks
   * `thudY` px on `spring.thud`; the face turns mint over `mint.ms` from
   * contact, the check pops at `checkAt` on `spring.pop`, an ink ring spreads
   * `ink.grow` over `ink.ms`, and the table dips `dip.px` (a `jolt` of
   * `dip.tau` / `dip.period`). The clock waits at `waitAt` for the write
   * (`delay.spinner` gives the button its spinner); then the card is tossed
   * onto today's tile over `toss.ms` on `bezier.inOut`, on a `toss.arc` px arc
   * tipped `toss.rx`° at the apex, the footprint it leaves fading in over
   * `footprint` ms. A failed write sets the card back: the clip played
   * backwards over `rewind.ms`, `rewind.after` ms after the `warn`.
   */
  stamp: {
    lift: { ms: 110, y: 12, scale: 0.04 },
    slam: { ms: 60, y: 16, scale: 0.075 },
    thudY: 3,
    mint: { ms: 110 },
    checkAt: 200,
    ink: { ms: 340, grow: 0.09, alpha: 0.9 },
    dip: { px: 3, tau: 80, period: 40 },
    waitAt: 520,
    toss: { ms: 310, arc: 70, rx: 38 },
    footprint: 120,
    rewind: { ms: 520, after: 280 },
    perspective: 900,
    shadow: { rest: 0.18, peak: 0.07, liftAtPress: 0.35 },
  },
  /**
   * `celebrate-action` (`cascadeClip` in `effects-table.js`), T0 = the card
   * landing on today's tile (`success`). The tile is pressed in to `press` and
   * the table holds `camera.hitStop` before it releases on `spring.pop`; a
   * mint ring grows to `shock.to` over `shock.ms`; the other tiles hop
   * (`hop`, nearest the tile first). The dimension's figures leave the tile
   * from T0; the plaque is dealt from the tile into the footprint at
   * `plaqueAt` on `spring.bounce` (from `plaqueFrom` scale, turned
   * `plaqueTurn`°) as the footprint fades over `footprintOut`. Twelve chips:
   * four to each counter, arriving at `chips.arrive` (week, streak, days
   * kept), each flying `chips.flight` ms, `chips.apart` ms apart; each group
   * ends in a roll of `roll` ms, the counter popping from `counterPop` on
   * `spring.pop`, and `tick(1..3)`. The prompt fades in at `promptAt`; the
   * pills are dealt from `pills.at`, `pills.apart` apart on `spring.card`,
   * from `pills.rise` px above, turned `pills.turn`°. The camera leans
   * `camera.lean` toward the track over `lean.in` and eases back from
   * `lean.outAt` over `lean.out`. The reference marks it settled at 1.24 s;
   * the clip runs to `end`, where the last pill's `spring.card` is under a
   * pixel, so a skip (which lands on `end`) leaves nothing a hair askew.
   */
  cascade: {
    press: 0.86,
    shock: { ms: 460, to: 2.6, alpha: 0.75, border: 4, radius: 18 },
    hop: { nudge: 2, lag: 26, lagPer: 60, tau: 80, period: 34, ms: 340 },
    plaqueAt: 100,
    plaqueFrom: 0.16,
    plaqueTurn: -9,
    footprintOut: { at: 100, ms: 160 },
    chips: { arrive: [560, 650, 740], flight: 330, apart: 34, size: 18, perGroup: 4 },
    roll: 220,
    counterPop: 1.24,
    newPop: 0.5,
    promptAt: 630,
    pills: { at: 650, apart: 70, rise: 52, turn: [-9, 4, 8], from: 0.8 },
    lean: { in: 320, outAt: 520, out: 580 },
    end: 1600,
  },
  /**
   * `celebrate-week` (`DEFS["celebrate-week"]` in `effects-table.js`). The
   * clip's 0 is the start of the camera's `drop`; the closed page `rise`s out
   * of the week's row from `from` scale, swelling `bob`; its halves hinge open
   * `door`° at `open` on `spring.hinge` (perspective `perspective`) and fade
   * after `doorsOut`; the lead tile pops at `pop` (`success`) from `tileFrom`
   * on `spring.bounce`, on a `slab` that grows and goes, with a `ring`; the
   * seven figures stand from `figures.from`° on `spring.stand`,
   * `figures.apart` (`stagger.stand`) apart (perspective `standPerspective`);
   * one light `sweeps` the layers; the five tiles are filed from `file`,
   * `files.apart` (`stagger.tile`) apart on `spring.pop`, `tick(0..4)`; the
   * badge drops at `badge`. At rest at `end` (cap 2.5 s). `guard`: a chained
   * week ignores touches for its first 150 ms (rule 15). `style`: `"hinge"`
   * as specified, or `"drop"` — the first pass's tile-drop into the same rest
   * state, the hinge's flat fallback if Android's 3D fails at the spike.
   * Continue pans back up on `camera.tabPan`.
   */
  week: {
    rise: 600,
    open: 840,
    pop: 930,
    sweep: 1160,
    file: 1300,
    badge: 1800,
    end: 2250,
    from: 0.28,
    bob: 0.05,
    bobAt: 120,
    bobMs: 140,
    doorsOut: { at: 280, ms: 140 },
    door: 114,
    perspective: 1000,
    standPerspective: 900,
    tileFrom: 0.8,
    tileAt: 20,
    slab: { ms: 340, y: 14 },
    ring: { ms: 400, from: 0.7, to: 1.35, alpha: 0.9, border: 6, spread: 22 },
    figures: { at: 20, apart: 40, from: 88, fade: 70 },
    sweeps: { apart: 30, ms: 760, less: 60, last: 460, from: -2.6, to: 5.6, width: 0.26, skew: -18, alpha: 0.36 },
    files: { apart: 90, rise: 6, from: 0.55 },
    text: { title: 60, line: 140, ms: 250, rise: 12 },
    guard: 150,
    style: "hinge" as "hinge" | "drop",
  },
  /**
   * `celebrate-program` (`effects-table.js`), on the finale's clock from the
   * pull-out's start (`camera.pullOut`):
   * - `night`: the ground goes navy at `at` over `ms` (night-enter).
   * - `rise`: the closed book rises (`spring.bounce`) from `book.y` px below at
   *   `book.from` scale, sat `book.slide` px left so its cover is centred; it
   *   slides to centre over `book.slideMs` as the cover opens at `open`. The
   *   left page under the cover shows `book.baseAt` ms after `open`.
   * - `gather`: board tile `i` (row r, column c) lifts at
   *   `at + row·r + col·c` and flies `ms` into the book's spine on an arc of
   *   `arc` px, tilting `(c − 2)·tilt`° and shrinking to `to` (swelling by
   *   `swell`), gone over the last `1 − fadeFrom` of its flight; `tick(r)` as
   *   each row lands (`ticks.at + ticks.apart·r`).
   * - `open` / `coverMs`: the cover; `turns` / `turnMs`: one page a week.
   * - `fin`: the last spread — the emblem stands (`spring.stand`, from
   *   `emblem.from`° flat), `heavy` at `fin + heavy[i]` (`triumph`), the six
   *   faces stand `faces.at + faces.apart·i` after it, the title and the line
   *   rise at `text.*`, the board is laid back out a row `lay.row` apart from
   *   `fin + lay.at` (`spring.pop`, from `lay.from`° flat), and the CTA rises at
   *   `fin + cta`.
   * - `caption`: "Week n" under the book, in `inAt` after `open`, out
   *   `outAt` before `fin` (text never turns).
   * - `confetti`: `count` pieces (54, or 27 at the device floor), in `groups`
   *   starting `apart` ms apart from `fin + at`, each falling for `ms` on
   *   `bezier.fall` from `from` px to `fall` of the screen's height, turning
   *   `spin`°; visible between `fadeIn` and `fadeOut` of its fall.
   * - `end`: the last confetti piece gone. `settled` is where the moment is at
   *   rest but for the confetti. `guard`: catalogue rule 15's 400 ms.
   * - `style`: `"book"`, or `"emblem"` — spec §12's emblem-and-board fallback
   *   (no book, the board stays laid out).
   * - `day`: "See how you've changed": daylight over `ms`; the spider draws
   *   `spiderAt` ms after the ground starts to clear.
   */
  program: {
    night: { at: 260, ms: 440 },
    rise: 900,
    open: 1680,
    coverMs: 300,
    turns: [1820, 1950, 2080, 2210],
    turnMs: 240,
    fin: 2460,
    book: { y: 90, from: 0.6, slide: 75, slideMs: 300, baseAt: 150 },
    gather: { at: 1000, row: 90, col: 14, ms: 360, arc: 40, tilt: 9, to: 0.32, swell: 0.12, fadeFrom: 0.85 },
    ticks: { at: 1360, apart: 90 },
    caption: { inAt: 150, inMs: 200, outAt: 40, outMs: 150 },
    emblem: { from: 86, fade: 8 },
    faces: { at: 60, apart: 40, from: 88, fade: 70 },
    heavy: [80, 220],
    text: { title: 140, line: 220, ms: 250, rise: 12 },
    lay: { at: 340, row: 80, from: 82, fade: 6 },
    cta: 440,
    confetti: {
      count: 54 as 54 | 27,
      at: 60,
      groups: 9,
      apart: 60,
      ms: 2400,
      from: -60,
      fall: 1.04,
      spin: 540,
      fadeIn: 0.08,
      fadeOut: 0.8,
      w: 8,
      h: 14,
      r: 2,
    },
    settled: 3300,
    end: 5400,
    guard: 400,
    perspective: 1200,
    standPerspective: 900,
    style: "book" as "book" | "emblem",
    day: { ms: 400, spiderAt: 400 },
  },
  /** Reduce Motion's Fade form: opacity only. */
  reduce: { fade: 100 },
} as const;
