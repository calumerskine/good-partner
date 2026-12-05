import type { ArriveShape, OpenShape, SealShape } from "@/components/table/note-pose";
import type { MomentShape } from "@/components/table/program-pose";
import { Motion } from "@/constants/motion";

/**
 * The ending's motion numbers (14 §5.3). Springs and curves are `Motion`'s, by reference, never copied; the
 * shared kit's tokens stay in `constants/motion.ts`.
 */

/** Catalogue rule 15: a touch inside this many ms of a scene's start is the finger that started it. */
export const GUARD = 400;

/**
 * The program moment (the lab's beat table, section `end`, and `.fx-moment`): ticks from 200 ms, 110 apart,
 * each landing 160 later with its `tick`; the graph at 680; the old score alone at 1150; the bonus at 1500
 * (`triumph`), confetti from it over 2400 with up to 560 of scatter; the title at 1950. `confetti.count` is the
 * lab's 54; 27 is the culling floor (feel-profile), this one constant away.
 */
export const MOMENT: MomentShape = {
  ticks: { at: 200, apart: 110, land: 160, from: 0.4, fade: 80 },
  names: { at: 240, apart: 110, ms: 260, rise: 12 },
  graph: { at: 680, from: 0.82, fade: 200 },
  bonusLine: { at: 1150, ms: 300, rise: 12 },
  bonus: { at: 1500 },
  title: { at: 1950, ms: 360, rise: 12 },
  confetti: { count: 54, spread: 560, ms: 2400, from: -60, fall: 1.04, spin: 540, fadeIn: 0.08, fadeOut: 0.8 },
  settled: 2310,
  end: 4460,
  guard: GUARD,
};

/** The note card's lean at rest, degrees (`.notecard`): picked up to write, it straightens. */
export const LEAN = -1.2;
/** The lean straightening on focus and coming back on blur (ease-out). */
export const STRAIGHTEN_MS = 150;

/** The envelope's turn at rest (`.envelope`), degrees. */
const REST_RZ = -6;

/**
 * The seal (`.sealscene.fx-seal`, handover "Slice 3 as built"), from the press of Seal it: the chrome goes over
 * 150; the card folds in over 420 (gone from 280); the envelope lands shut from 300 on `spring.bounce`; the disc
 * comes down at 860 and is pressed in at 1000 (`thud`, the hit-stop, a 3 px dip released on `spring.settle`); "Opens
 * at action 20" rises from 1200; at 2600 the scene goes on. `back`: the cross-fade to writing after a failed write;
 * `reducedHold`: how long the sealed rest holds under Reduce Motion before it goes on.
 */
export const SEAL: SealShape & { back: number; reducedHold: number } = {
  chrome: { ms: 150 },
  fold: { ms: 420, scale: 0.42, y: 70, fromRz: LEAN, toRz: REST_RZ, fadeAt: 280 },
  envelope: { at: 300, ms: 520, fade: 120, y: -34, fromRz: -11, from: 0.9, restRz: REST_RZ },
  disc: { at: 860, ms: 140, y: -40, fade: 80 },
  press: { at: 1000, ms: 90, dip: 3 },
  label: { at: 1200, ms: 300 },
  go: 2600,
  hitStop: Motion.camera.hitStop,
  spring: { bounce: Motion.spring.bounce, settle: Motion.spring.settle },
  ease: Motion.bezier,
  back: 150,
  reducedHold: 1600,
};

/** The letter coming back (`.letterback.fx-back`): it lands from 120 to 640, silent, and is drawn at 1.3. */
export const BACK: ArriveShape & { scale: number } = {
  at: 120,
  ms: 520,
  fade: 120,
  y: -34,
  rz: -5,
  from: 0.9,
  restRz: REST_RZ,
  spring: Motion.spring.bounce,
  ease: Motion.bezier,
  scale: 1.3,
};

/**
 * The opening (`.openscene.fx-open`), from the press: the seal breaks at 90, the flap opens at 180, the envelope
 * drops away from 260, the note comes out from 300 on `spring.bounce`, the date and title rise at 700, Continue
 * takes the foot at 860, at rest by 960.
 */
export const OPEN: OpenShape = {
  restRz: REST_RZ,
  disc: { at: 90, ms: 120, lift: 6 },
  flap: { at: 180, ms: 120 },
  envelope: { at: 260, ms: 520, drop: 150, rz: -14, to: 0.8 },
  note: { at: 300, ms: 560, y: 46, from: 0.42, fromRz: REST_RZ, rz: LEAN },
  head: 700,
  foot: 860,
  end: 960,
  ease: Motion.bezier,
};

/** The date and title rising as the letter opens (`content-rise`). */
export const OPEN_HEAD = { ms: 260, rise: 12 } as const;
