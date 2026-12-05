// §4.8 Celebration line (data model M §4.8).
import type { LoopAction } from "./types.ts";

/** First match wins: program end, stage end, first action, back after a gap, vulnerable, then the pools.
 *  recent: lines already shown, newest last. pick: (list) → one of them (the app passes a random pick; a check
 *  passes the first). noRepeat: `todayPage.celebrationLines.noRepeatWithin`. A missing or empty pool reads as
 *  empty, and when every candidate list is empty the line is "": a CMS gap never throws. */
export function celebrationLine({ slot, carried, action, pools, recent, noRepeat, pick }: {
  slot: number;
  carried: boolean;
  action: LoopAction;
  pools: Record<string, string[]>;
  recent: string[];
  noRepeat: number;
  pick: (l: string[]) => string;
}): { pool: string; line: string } {
  const of = (name: string): string[] => pools[name] ?? [];
  const choose = (l: string[]): string => (l.length ? pick(l) : "");
  const fill = (line: string) => line.replaceAll("{5n}", String(slot)).replaceAll("{n}", String(slot / 5));
  if (slot === 20) return { pool: "programEnd", line: choose(of("programEnd")) };
  if (slot % 5 === 0) return { pool: "stageEnd", line: fill(choose(of("stageEnd"))) };
  if (slot === 1) return { pool: "firstAction", line: choose(of("firstAction")) };
  if (carried) return { pool: "backAfterGap", line: choose(of("backAfterGap")) };
  const pool = action.intensity === "vulnerable" ? "vulnerable" : action.feedbackType;
  const lines = pool === "vulnerable" ? of("vulnerable") : [...of(pool), ...of("everyDay")];
  const blocked = recent.slice(-noRepeat);
  const fresh = lines.filter((l) => !blocked.includes(l));
  // A pool shorter than the window (vulnerable has two lines) can run dry: then the one shown longest ago.
  const line = fresh.length ? pick(fresh) : ([...lines].sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0] ?? "");
  return { pool, line };
}
