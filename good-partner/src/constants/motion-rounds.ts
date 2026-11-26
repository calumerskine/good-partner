/**
 * The numbers of the six rounds and the sealed note (`docs/superpowers/specs/
 * 2026-11-25-onboarding-rounds-and-note-design.md` §6.2–6.7). Kept in a module
 * of its own with no imports so a `.check.mjs` can read the very numbers the
 * app ships; `Motion` (`motion.ts`) spreads them in as `Motion.table.turn`,
 * `.round`, `.trayToRows`, `.trayLeave` and `Motion.note`. Springs and curves
 * are not here: the pose functions take them in their shapes, and `Motion`
 * adds `spring.settle` and `bezier` when it exposes `Motion.note`.
 */

/** The note card's resting tilt, degrees: picked up to write, it straightens. */
const TILT = -1.2;
/** The sealed envelope's turn, degrees: where the seal leaves it and the park starts. */
const SEALED_RZ = -6;

/**
 * Card 1 to card 2 of a round, the tuck (`docs/design/ledge/onboarding-arrivals-lab.html`
 * §The tuck), `TurnShape` in `step-transition.ts`. Forward: card 1 dips to the
 * `tuck` pose over `down` ms, its face fading over `face` (from, to), then
 * cross-fades over `swap` ms to the blank card behind card 2 (card 2's peek),
 * which settles from the tuck pose into the `peek` pose over `settle`. Card 2
 * comes forward from the peek over `inMs`. Back (the untuck, capped at 250):
 * card 2 returns to its peek over `backOutMs` while its peek, card 1, dips back
 * to the tuck pose over `back.down`, cross-fades on top over `back.swap` and
 * rises to flat over `back.up`, its face returning. `live`: how far into a move
 * a touch on an incoming card's option also selects it (the plan's input
 * rule), for a turn, a deck draw (the check-in) and a rise.
 */
export const TURN = {
  inMs: 240,
  backOutMs: 200,
  tuck: { x: 12, y: 40, rz: 2.8, scale: 0.97 },
  down: 120,
  swap: 50,
  settle: 180,
  face: [30, 120],
  back: { down: 100, swap: 40, up: 110 },
  peek: { x: 7, y: 10, rz: 2.2 },
  live: { turn: 120, draw: 385, rise: 200 },
} as const;

/**
 * How a quiz card arrives and leaves now that there is no deck before program
 * selection (Rise, `onboarding-arrivals-lab.html`). `rise`: the incoming card
 * starts `at` ms in, `y` px low and turned `rz`°, and comes up over `ms` on
 * `ease` (no overshoot: text never bounces), opaque by `fadeBy` of the way.
 * `lift`: the outgoing card rises `y` px (negative) and shrinks to `scale`
 * over `ms`, fading, on an ease-in. Back: `sink`, the live card drops `y` px
 * and fades over `ms`; `unlift`, the previous card comes back down from the
 * lift's height over `ms`, fading in.
 */
export const RISE = {
  rise: { at: 60, ms: 280, y: 56, rz: 1.2, fadeBy: 0.35, ease: [0.2, 0.9, 0.3, 1] },
  lift: { ms: 160, y: -26, scale: 0.97 },
  sink: { ms: 200, y: 40 },
  unlift: { ms: 240, y: -26 },
} as const;

/**
 * A round's end (§6.3). The hand lifts away (`RISE.lift`); the plate's token
 * flies `flight` ms (`full` for rounds 1 and 6, `low` between) on an arc
 * `lift` px above the straight line, then lands from `popFrom` on a spring
 * (`pop.full` peaks about 1.12; `pop.low`, stiffer in its damping, barely
 * overshoots). `plate`: the next plate rises `rise` px over `riseMs` from
 * `riseAt`, the old name and line fade over `textOutMs`. `ring`: the ring
 * leaves the socket at `at` over `ms`. `back` (§6.4): crossing back over a
 * round's end takes `ms`, nothing flies; the token fades out of its socket
 * over `tokenOut` and into the plate between `tokenIn[0]` and `tokenIn[1]`.
 */
export const ROUND = {
  flight: { full: 380, low: 280 },
  lift: { full: 28, low: 16 },
  popFrom: 0.55,
  pop: {
    full: { damping: 25, stiffness: 1000, mass: 1 },
    low: { damping: 35, stiffness: 1000, mass: 1 },
  },
  plate: { riseAt: 40, riseMs: 240, rise: 10, textOutMs: 150 },
  ring: { at: 240, ms: 150 },
  back: { ms: 250, tokenOut: 150, tokenIn: [100, 250] },
} as const;

/**
 * The tokens leave the tray for the score rows (§6.6): token *i* starts at
 * `at` + `apart`·*i*, flies `ms` on ease-out and lifts `lift` px. Token *i*
 * lands at `at` + `ms` + `apart`·*i*, which is `Motion.reveal.barsAt` for the
 * first: bar *i* starts as token *i* lands.
 */
export const TRAY_TO_ROWS = { at: 450, ms: 420, lift: 24, apart: 60 } as const;

/** The empty tray pill leaves once the sixth token has departed (`at` = the last departure). */
export const TRAY_LEAVE = { at: 750, ms: 260, lift: 14 } as const;

/**
 * The note (§6.5–6.7). The field takes `max` characters and shows its counter
 * from `counterAt`; the card straightens from `tilt`° over `straightenMs` on
 * focus; the footer's label cross-fades over `labelFadeMs`.
 *
 * `seal` (`sealPose`, ends at `end`): the heading leaves over `heading.ms`
 * (12 px left); the card folds to `fold.scale` over `fold.ms`, its text gone by
 * `fold.textMs`, the card itself fading from `fold.fadeAt`; the envelope fades
 * in over `envelope`; the flap closes over `flap`, the envelope dipping
 * `flap.dip` px for `flap.dipMs` from `flap.dipAt`; the disc fades in over
 * `disc` and holds still until `press.at`; it presses in over `press.ms` (the
 * contact is `press.at` + `press.ms`) and stays down, the envelope dipping
 * `press.dip` px and releasing on the spring; the envelope then turns to
 * `turn.rz`° over `turn.ms`; the label fades in over `label`. `titleAt`: when
 * "Sealed" rises.
 *
 * `exchange` (`exchangePose`, the park): leaving sealed for the scores, the
 * envelope flies up to the table's top-right corner, where the program's deck
 * will land (`useDeckRect`), over `ms` on an ease-out, `lift` px above the
 * straight line at the middle, keeping its size and turning from `fromRz` to
 * `rz`° (on its side at the deck's 9°, so the deck covers it whole), its
 * label gone by `labelMs`. It waits there, `nudge` px up the deck's long
 * axis, until the deck lands on it (`CornerEnvelope`).
 *
 * `arrive` (`arrivePose`): the sealed envelope slides out from behind the book
 * `dx` / `dy` px over `ms`, turning from `rz`° to 0, `at` ms after `fin`.
 *
 * `open` (`openPose`, ends at `end`): the disc presses over `press.ms`, lifts
 * `disc.lift` px and fades over `disc`; the flap opens over `flap`; the note
 * rises `note.y` px from `note.from` scale, turning to `note.rz`°, over
 * `note`; the envelope fades and drops `envelope.drop` px over `envelope`.
 */
export const NOTE = {
  max: 160,
  counterAt: 130,
  tilt: TILT,
  straightenMs: 150,
  labelFadeMs: 150,
  seal: {
    end: 860,
    titleAt: 760,
    heading: { ms: 150, x: -12 },
    fold: { ms: 220, scale: 0.65, textMs: 160, fadeAt: 140, fromRz: TILT },
    envelope: { at: 140, ms: 80 },
    flap: { at: 220, ms: 140, dip: 2, dipAt: 340, dipMs: 20 },
    disc: { at: 360, ms: 40 },
    press: { at: 510, ms: 90, dip: 3 },
    turn: { ms: 260, rz: SEALED_RZ },
    label: { at: 700, ms: 150 },
  },
  exchange: { ms: 460, lift: 24, fromRz: SEALED_RZ, rz: -81, labelMs: 120, nudge: 5 },
  arrive: { at: 540, ms: 320, dx: 40, dy: 40, rz: SEALED_RZ },
  open: {
    end: 660,
    press: { ms: 90 },
    disc: { at: 90, ms: 120, lift: 6 },
    flap: { at: 180, ms: 120 },
    note: { at: 260, ms: 400, y: 60, from: 0.9, rz: 1.6 },
    envelope: { at: 260, ms: 240, drop: 8 },
  },
} as const;
