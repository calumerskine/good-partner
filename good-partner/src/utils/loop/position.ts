// §4.3 Position and counts (data model M §4.3).
import type { DayKey } from "@/types/domain";
import type { LoopCompletion, LoopRun, Position, TileState, TodayView } from "./types.ts";
import { DAY, mondayOf, msOfKey } from "./time.ts";

/** The stage on Today is the stage of the card on screen, so a Done card keeps its own. `tiles` are that stage's five
 *  actions, numbered as in the program (stage 2 is 6 to 10): done, current (the open card) or later. A Done card
 *  leaves no tile current until the next card is dealt; a locked or finished user sees the finished stage, all done
 *  (feedback round 2, §1.2). */
export function position({ view, run, key, target, earlier }: {
  view: TodayView;
  run: LoopRun;
  key: DayKey;
  target: number;
  earlier: LoopCompletion[];
}): Position {
  const done = run.completions.length;
  const n = view.kind === "card" || view.kind === "done" ? view.slot : view.kind === "locked" ? view.doneSlot : Math.min(20, Math.max(1, done));
  const stage = Math.ceil(n / 5) as Position["stage"], first = (stage - 1) * 5 + 1;
  const open = view.kind === "card" ? view.slot : 0;
  const tiles = Array.from({ length: 5 }, (_, i) => {
    const t = first + i;
    const state: TileState = t <= done ? "done" : t === open ? "current" : "later";
    return { n: t, state };
  });
  const monday = mondayOf(key);
  // This week counts across runs: an action done on Monday still counts after a new program starts on Thursday.
  return { n, stage, tiles, thisWeek: [...earlier, ...run.completions].filter((c) => c.dayKey >= monday).length, target };
}

/** "20 actions in {days} days": the only place days are counted. */
export function daysTaken(run: LoopRun): number | null {
  const last = run.completions.find((c) => c.slot === 20);
  return last ? (msOfKey(last.dayKey) - msOfKey(run.enrolledOn)) / DAY + 1 : null;
}
