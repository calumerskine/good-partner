// Every motion number of S1 Today (07 §4.4, §4.9, §4.10; A §8.6). Shared tokens stay in constants/motion.ts, which
// this file reads and never changes.
import { Motion } from "@/constants/motion";
import { dealContact } from "@/components/table/deal-pose";
import type { BeatShape } from "@/components/table/stamp-pose";
import { BURST } from "./burst-pose";

/** Contact on the deal's clock for a card dealt after the standard lead-in (arrive, One more today). */
const DEAL_CONTACT = Motion.delay.deal + dealContact(Motion.deal);

export const TodayMotion = {
  /** The arrive deal's header: it rises in reading order over `ms` from `distance` low, the pill and title at 0, the
   *  intent at 50, the tiles as one block at 100 (ledge.css `.r1head.fx-arrive`). */
  head: {
    ms: 240,
    distance: Motion.distance.rise,
    at: { pill: 0, title: 0, intent: 50, tiles: 100 },
  },
  /** When the pinned controls rise, from the deal's start: 320 on arrival, contact + 60 after One more today and a
   *  swap. */
  controls: { arrive: 320, dealt: DEAL_CONTACT + 60, ms: Motion.duration.base },
  /** A swap: the old card goes back toward the corner over `ms`, ease-in, face down by 40% of it. */
  swapOut: { ms: 220, x: 120, y: -260, scale: 0.6, turn: 12 },
  /** One more today: Done's blocks under the header fade and drop this far over `duration.fast`, ease-in. */
  oneMoreOut: { y: Motion.distance.nudge, ms: Motion.duration.fast },
  /** The score after the Feedback closes: the spider's step `spider` ms in, the delta's new figure at `delta`. */
  score: { spider: 300, delta: 520 },
  /** `today-ring-pulse` on the current tile, from the deal's start: `Motion.ringPulse.at` (420) on arrival, contact +
   *  10 after One more today; none on a swap. Its shape (1 to `scale.ringPulse`, `alpha.ringPulse` to 0 over
   *  `duration.slow`, ease-out) is the kit's. */
  ringPulse: { arrive: Motion.ringPulse.at, dealt: DEAL_CONTACT + 10 },
  /** The header tile holds its current look this long into the beat before it lands. */
  tile: { full: 340, short: 240 },
  /** A failed Did it: the lifted card settles back over this. */
  failBack: 90,
  /** The burst's cue on the beat's clock (07 §5.2). */
  burstAt: 260,
  /** The Feedback's sheet rises over this once its cue comes (`sheetUp`). */
  feedbackRise: 300,
} as const;

/**
 * 07 risk 2: D §11.4 would open the gate paywall by itself on the next morning's first locked view; the lab opens it
 * only from "Continue my program" and One more today. Kept false (Rulings §5): Today never opens a paywall by itself.
 */
export const AUTO_GATE = false;

/** The beat of Did it's shape (07 §5.2, §5.3; ledge.css `stampBeat` over 460 ms, `dropIn`, `stampWave`, `dip`). */
export const BEAT_SHAPE: BeatShape = {
  lift: { at: 87, scale: 1.02, y: -3 },
  slam: { at: 110, scale: 0.965, y: 3 },
  holdTo: 180,
  rest: 460,
  check: { at: 180, ms: 360 },
  ring: { at: 260, ms: 420, scale: 3.4, opacity: 0.9 },
  line: { full: 560, short: 300, ms: 300, y: 12 },
  title: { full: 620, short: 360, ms: 260 },
  dip: { at: 110, ms: 240, px: 3 },
  curves: {
    out: Motion.bezier.out,
    in: [0.7, 0, 1, 1],
    settle: [0.3, 1.6, 0.5, 1],
    drop: [0.3, 1.6, 0.5, 1],
  },
};

/** The beat's gate: the lift holds at its top here until the write has landed and the view shows the slot done. */
export const BEAT_GATE = 90;

/** The burst's numbers live beside its maths (`burst-pose.ts`, which a node check imports); named here too. */
export const BURST_TIMING = BURST;
