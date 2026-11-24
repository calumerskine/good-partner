import { DAYS_PER_WEEK } from "./compute-day.ts";

/** The three celebrations, lowest rank first. */
export type Tier = "action" | "week" | "program";

export type CompletionRow = {
  program_id: number;
  day_number: number;
  action_id: string;
};

export type QueueRow = {
  id: string;
  event_type: "action_complete" | "week_complete" | "program_complete";
  created_at: string;
};

const RANK: Record<Tier, number> = { action: 0, week: 1, program: 2 };

const TIER_OF: Record<QueueRow["event_type"], Tier> = {
  action_complete: "action",
  week_complete: "week",
  program_complete: "program",
};

/**
 * What the day just kept earns, lowest rank first. Derived from the row the
 * insert returned, never from the event queue: the queue is written by a trigger
 * and read by a second request, and either can lag or fail without the day
 * itself having failed.
 *
 * Day 20 plays all three even though the trigger enqueues only the program
 * event for it (spec §8 #9); the queue is only acknowledged, never consulted.
 */
export function eventsForCompletion(row: CompletionRow, totalDays: number): Tier[] {
  const tiers: Tier[] = ["action"];
  if (row.day_number % DAYS_PER_WEEK === 0) tiers.push("week");
  if (row.day_number >= totalDays) tiers.push("program");
  return tiers;
}

/**
 * What an unacknowledged queue plays after the app was killed mid-celebration.
 * Rank order whatever the storage order (day, then week, then program), ties by
 * `created_at`. A recovered program plays alone, the highest tier, because the
 * lower tiers belong to a moment that has passed. Every row is acknowledged
 * either way, so nothing is replayed next launch.
 */
export function planFromQueue(rows: readonly QueueRow[]): {
  tiers: Tier[];
  ackIds: string[];
} {
  const ackIds = rows.map((r) => r.id);
  const sorted = [...rows].sort(
    (a, b) =>
      RANK[TIER_OF[a.event_type]] - RANK[TIER_OF[b.event_type]] ||
      a.created_at.localeCompare(b.created_at),
  );
  const tiers: Tier[] = [];
  for (const r of sorted) {
    const tier = TIER_OF[r.event_type];
    if (!tiers.includes(tier)) tiers.push(tier);
  }
  return { tiers: tiers.includes("program") ? ["program"] : tiers, ackIds };
}
