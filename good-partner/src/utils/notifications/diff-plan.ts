// What the device holds against what the plan wants (12 §5.2). Pure: `@/` only as types; checked by
// diff-plan.check.mjs.
import type { DayKey, WallMs } from "@/types/domain";
import type { NotificationType } from "@/utils/loop/types";

/** One notification as the device sets it: the plan's item with its words, its real instant and its id. */
export type DeviceItem = {
  id: string;
  type: NotificationType;
  key: DayKey;
  at: WallMs;
  /** Epoch ms: when the system fires it. */
  fireAt: number;
  body: string;
  category: "evening" | null;
  date?: DayKey;
};

/** The stored list, and the ids the system reports pending (null when it could not say). */
export type DeviceSet = { items: DeviceItem[]; pendingIds: string[] | null };

/** Far under iOS's 64; the plan never comes near it. */
export const MAX_PENDING = 60;

/** Each of these goes out once, ever. */
export const PURCHASE_TYPES: readonly NotificationType[] = ["day1", "day3", "day7", "day30", "launchEnding"];

/**
 * What to cancel, what to schedule, and the list to keep. An item is passed (it went out) once `fireAt <= now`.
 * Wanted items are cleaned first: none at or before now, no purchase type already passed, no repeated id, the
 * earliest `MAX_PENDING`. A pending id not wanted is cancelled (the old app's too); a wanted item not pending, or
 * pending with other words, is scheduled. `next` is the passed items, then the cleaned list.
 */
export function diffPlan(
  set: DeviceSet,
  wanted: DeviceItem[],
  now: number,
): { cancel: string[]; schedule: DeviceItem[]; next: DeviceItem[] } {
  const passed = set.items.filter((i) => i.fireAt <= now);
  const passedTypes = new Set(passed.map((i) => i.type));
  const seen = new Set<string>();
  const cleaned = wanted
    .filter((i) => i.fireAt > now)
    .filter((i) => !(PURCHASE_TYPES.includes(i.type) && passedTypes.has(i.type)))
    .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
    .sort((a, b) => a.fireAt - b.fireAt)
    .slice(0, MAX_PENDING);
  const pending = set.pendingIds ?? set.items.filter((i) => i.fireAt > now).map((i) => i.id);
  const pendingSet = new Set(pending);
  const wantedIds = new Set(cleaned.map((i) => i.id));
  const stored = new Map(set.items.map((i) => [i.id, i]));
  const cancel = [...new Set(pending)].filter((id) => !wantedIds.has(id));
  const schedule = cleaned.filter((i) => !pendingSet.has(i.id) || stored.get(i.id)?.body !== i.body);
  return { cancel, schedule, next: [...passed, ...cleaned] };
}

/** The list to keep once the schedule calls are done: an item whose call failed was never set, so it is left out
 *  (else, once its time passed, it would count as gone out, and a purchase type would never be offered again). */
export function keptAfterApply(next: DeviceItem[], failed: readonly string[]): DeviceItem[] {
  if (failed.length === 0) return next;
  const out = new Set(failed);
  return next.filter((i) => !out.has(i.id));
}
