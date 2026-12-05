// Every motion number of S1 Today (07 §4.4, §4.9, §4.10; A §8.6). Shared tokens stay in constants/motion.ts, which
// this file reads and never changes.
import { Motion } from "@/constants/motion";
import { dealContact } from "@/components/table/deal-pose";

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
  /** The header tile holds its current look this long into the beat before it lands. */
  tile: { full: 340, short: 240 },
  /** A failed Did it: the lifted card settles back over this. */
  failBack: 90,
  /** The Feedback's sheet rises over this once its cue comes (`sheetUp`). */
  feedbackRise: 300,
} as const;

/**
 * 07 risk 2: D §11.4 would open the gate paywall by itself on the next morning's first locked view; the lab opens it
 * only from "Continue my program" and One more today. Kept false (Rulings §5): Today never opens a paywall by itself.
 */
export const AUTO_GATE = false;
