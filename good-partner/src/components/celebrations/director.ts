// Type-only `@/` import: `director.check.mjs` loads this in plain Node, which
// cannot resolve the alias — type imports are erased before resolution.
import type { Tier as PlanTier } from "@/utils/program/celebration-plan";

/**
 * What the director can put on the table: the three celebrations, or the
 * error state that stands in for one that could not be built. Any other value
 * (a queue row of a type this build does not know) also draws the error.
 */
export type Tier = PlanTier | "error";

export type DirectorState = {
  tiers: Tier[];
  index: number;
  phase: "idle" | "playing" | "leaving";
  source: "completion" | "recovery";
};

export type DirectorEvent =
  | { type: "completed"; tiers: Tier[] }
  | { type: "recovered"; tiers: Tier[] }
  | { type: "continue" }
  | { type: "left" }
  | { type: "failed" };

export const IDLE: DirectorState = { tiers: [], index: 0, phase: "idle", source: "completion" };

/**
 * The celebrations as one small machine (flows/celebrations-profile.md §2.1).
 *
 * A completion (the row the day's write returned) or a recovery (an
 * unacknowledged queue at launch) starts it; each Continue moves to the next
 * tier, and Continue on the last one leaves. Nothing auto-advances. One
 * celebration at a time: anything that would start a second while one plays,
 * or while it leaves, is dropped — the first is the one the user is looking at.
 *
 * A failure replaces whatever is playing with the error tier, which leaves on
 * its own Continue ("Back to Today").
 */
export function direct(s: DirectorState, e: DirectorEvent): DirectorState {
  switch (e.type) {
    case "completed":
    case "recovered":
      if (s.phase !== "idle" || e.tiers.length === 0) return s;
      return {
        tiers: [...e.tiers],
        index: 0,
        phase: "playing",
        source: e.type === "completed" ? "completion" : "recovery",
      };
    case "continue":
      if (s.phase !== "playing") return s;
      return isLast(s) ? { ...s, phase: "leaving" } : { ...s, index: s.index + 1 };
    case "left":
      return s.phase === "leaving" ? IDLE : s;
    case "failed":
      return { tiers: ["error"], index: 0, phase: "playing", source: s.source };
  }
}

/** The tier on the table, or null when nothing plays. Still set while it leaves. */
export function currentTier(s: DirectorState): Tier | null {
  return s.phase === "idle" ? null : (s.tiers[s.index] ?? null);
}

/** Whether the tier on the table is the last: its Continue leaves. */
export function isLast(s: DirectorState): boolean {
  return s.phase !== "idle" && s.index === s.tiers.length - 1;
}

const DAYS_PER_WEEK = 5;

const positive = (v: unknown): number | null =>
  typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null;

/**
 * The day and week a recovered plan celebrates, read from the queue rows it
 * came from: the day's row carries its day, the week's its week, and the
 * program's means the last day. A later launch may already be on another day,
 * so these come from the rows, not from Today.
 */
export function recoveredDay(
  rows: readonly { event_type: string; payload: unknown }[],
  totalDays: number,
): { day: number; week: number } {
  let day: number | null = null;
  let week: number | null = null;
  for (const r of rows) {
    const p = (r.payload ?? {}) as { day_number?: unknown; week_number?: unknown };
    if (r.event_type === "action_complete") day = positive(p.day_number) ?? day;
    if (r.event_type === "week_complete") week = positive(p.week_number) ?? week;
    if (r.event_type === "program_complete") day = totalDays;
  }
  const d = day ?? (week !== null ? week * DAYS_PER_WEEK : totalDays);
  return { day: d, week: week ?? Math.max(1, Math.ceil(d / DAYS_PER_WEEK)) };
}
