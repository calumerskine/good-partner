// Pure: `done-arrival.check.mjs` and `today-kind.check.mjs` load this in plain Node.
import type { TodayKind } from "./today-kind.ts";

/**
 * The done state's blocks below the kept card, in reading order (spec §3, §6.3):
 * the week's check-in offer (Task 10), tomorrow's card, the side deck (Task 14).
 */
export const DONE_BLOCKS = ["offer", "tomorrow", "sideDeck"] as const;
export type DoneBlock = (typeof DONE_BLOCKS)[number];

/** Which blocks Today draws: only in the done state, and only those present. */
export function doneBlocks(
  kind: TodayKind,
  present: Partial<Record<DoneBlock, boolean>>,
): DoneBlock[] {
  if (kind !== "done") return [];
  return DONE_BLOCKS.filter((b) => present[b] === true);
}

/** Each beat's start, ms from T0. A block that is absent has none. */
export type DoneSchedule = { kept: number; streak: number } & Record<DoneBlock, number | undefined>;

/**
 * The done state's arrival (spec §6.3): the kept card's `content-rise` at 0,
 * `streak-roll` at `streakAt` (as shipped), then the blocks as a quiet beat
 * after the roll: from `blocksAt`, `stagger` apart, in reading order. An absent
 * block leaves no gap. Timings come in (`Motion.done`, `Motion.stagger.base`),
 * so this stays loadable in Node.
 */
export function doneSchedule(
  blocks: readonly DoneBlock[],
  t: { streakAt: number; blocksAt: number; stagger: number },
): DoneSchedule {
  const present = DONE_BLOCKS.filter((b) => blocks.includes(b));
  const at = (b: DoneBlock) => {
    const i = present.indexOf(b);
    return i < 0 ? undefined : t.blocksAt + t.stagger * i;
  };
  return {
    kept: 0,
    streak: t.streakAt,
    offer: at("offer"),
    tomorrow: at("tomorrow"),
    sideDeck: at("sideDeck"),
  };
}

/**
 * Where the done state's arrival stands:
 * - `rest`: everything in place, nothing plays (a cold launch, a re-open, a
 *   tab return, or Today left before T0).
 * - `wait`: a celebration has kept the day and Today is not yet visible and
 *   uncovered. The blocks are laid out, unshown, so nothing moves at T0.
 * - `play`: T0 has passed; each block present at T0 rises from its `at`. A
 *   block that mounts later is at rest, and once the last beat has landed
 *   (`doneSettleMs`, or a touch-down) the whole state decays to `rest`, so
 *   nothing mounted afterwards ever rises on its own.
 */
export type DoneCue = "rest" | "wait" | "play";
export type DoneArrivalState = {
  day: number;
  cue: DoneCue;
  /** The blocks present at T0: the ones that play. Empty unless `play`. */
  played: readonly DoneBlock[];
};

export type DoneArrivalInput = {
  /** The day-number on screen. */
  day: number;
  /** Today's action is kept (the done state, once the stamp lets go). */
  kept: boolean;
  /** A celebration, or the paywall after one, has the table. */
  celebrating: boolean;
  /** The camera is on Today (or on its way there). */
  focused: boolean;
  /** The camera is not moving. */
  still: boolean;
  /** The done blocks present now (recorded at T0 as the ones that play). */
  blocks: readonly DoneBlock[];
};

const NONE: readonly DoneBlock[] = [];
const at = (day: number, cue: DoneCue, played: readonly DoneBlock[] = NONE): DoneArrivalState => ({
  day,
  cue,
  played,
});

/**
 * One step of the arrival's cue. T0 is the first moment after a celebration
 * that Today is visible and uncovered: Continue's finger-up on an ordinary
 * day, the pan back up landing on days 5, 10 and 15, the paywall's dismissal
 * when it follows. Run in render as a latch, so it is idempotent and returns
 * the same object when nothing changes.
 *
 * A new day-number starts over: whatever the kept day had — its blocks, its
 * arrival — is not the next day's (Review Focus 1).
 */
export function stepDoneArrival(s: DoneArrivalState, i: DoneArrivalInput): DoneArrivalState {
  if (i.day !== s.day) return at(i.day, i.celebrating ? "wait" : "rest");
  if (i.celebrating) return s.cue === "wait" ? s : at(s.day, "wait");
  if (s.cue === "wait") {
    // Today left before T0 (Profile, the finale): at rest when it comes back.
    if (!i.focused) return at(s.day, "rest");
    if (i.still) return i.kept ? at(s.day, "play", [...i.blocks]) : at(s.day, "rest");
    // The camera is still on its way back to Today.
    return s;
  }
  // Played: leaving Today puts it to rest, so a return never plays it again.
  if (s.cue === "play" && (!i.focused || !i.kept)) return at(s.day, "rest");
  return s;
}

/** The arrival has landed (its last beat, or a touch-down): `play` decays to
 *  `rest`, so a block mounted from now on is simply there. */
export function settleDoneArrival(s: DoneArrivalState): DoneArrivalState {
  return s.cue === "play" ? at(s.day, "rest") : s;
}

/** When the last beat has landed, ms from T0: the latest block's start plus
 *  its rise (`duration.base`). */
export function doneSettleMs(schedule: DoneSchedule, rise: number): number {
  const starts = [schedule.kept, ...DONE_BLOCKS.map((b) => schedule[b] ?? 0)];
  return Math.max(...starts) + rise;
}

/**
 * Each piece's own cue. The kept card is already on the table from the
 * action's Continue: on a week's last day it stays at rest while the camera
 * drops away and comes back (it is never hidden), and only the new blocks
 * wait for T0. A block that was not there at T0 is at rest: it never rises
 * late.
 */
export function doneCueFor(s: DoneArrivalState, piece: DoneBlock | "kept"): DoneCue {
  if (piece === "kept") return s.cue === "wait" ? "rest" : s.cue;
  if (s.cue === "play" && !s.played.includes(piece)) return "rest";
  return s.cue;
}
