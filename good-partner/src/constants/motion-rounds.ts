/**
 * The numbers of the six rounds and the sealed note (`docs/superpowers/specs/
 * 2026-11-25-onboarding-rounds-and-note-design.md` §6.2–6.7). Kept in a module
 * of its own with no imports so a `.check.mjs` can read the very numbers the
 * app ships; `Motion` (`motion.ts`) spreads them in as `Motion.table.turn`,
 * `.rise` and `Motion.note`. Springs and curves
 * are not here: the pose functions take them in their shapes, and `Motion`
 * adds `spring.settle` and `bezier` when it exposes `Motion.note`.
 */

/** The note card's resting tilt, degrees: picked up to write, it straightens. */
const TILT = -1.2;
/** The sealed envelope's turn, degrees: where the seal leaves it and the park starts. */
const SEALED_RZ = -6;

/**
 * Card 1 to card 2 of a round, `TurnShape` in `step-transition.ts`. Forward:
 * card 1 slides off the left edge over `out.ms` on an ease-in, turned `out.rz`°
 * by the time it is gone, while card 2 comes forward from the `peek` pose over
 * `inMs`. Back: card 2 returns to its peek over `backOutMs` while card 1 comes
 * in from the left over `back.ms`. `live`: how far into a move a touch on an
 * incoming card's option also selects it (the plan's input rule), for a turn,
 * a deck draw (the check-in) and a rise.
 */
export const TURN = {
  inMs: 240,
  backOutMs: 200,
  out: { ms: 220, rz: -4 },
  back: { ms: 240 },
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
