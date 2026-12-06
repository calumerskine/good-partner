// The list the device keeps of what it set (12 §4.2, §5.3): its stored form, its pruning and what it counts. Pure:
// `@/` only as types; checked by device-list.check.mjs.
import type { DayKey } from "@/types/domain";
import type { NotificationType } from "@/utils/loop/types";
import { PURCHASE_TYPES, type DeviceItem } from "./diff-plan.ts";

const VERSION = 1;
const TYPES: readonly NotificationType[] = ["morning", "reminder", "evening", "stillHere", ...PURCHASE_TYPES];
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

const isItem = (x: unknown): x is DeviceItem => {
  if (typeof x !== "object" || x === null) return false;
  const i = x as Record<string, unknown>;
  return (
    typeof i.id === "string" &&
    TYPES.includes(i.type as NotificationType) &&
    typeof i.key === "string" &&
    DAY_KEY.test(i.key) &&
    typeof i.at === "number" &&
    typeof i.fireAt === "number" &&
    typeof i.body === "string" &&
    (i.category === "evening" || i.category === null) &&
    (i.date === undefined || (typeof i.date === "string" && DAY_KEY.test(i.date)))
  );
};

/** The stored list, or empty when there is none, it does not parse, it is another version or another user's. */
export function parseDeviceList(raw: string | null, userId: string): DeviceItem[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as { v?: unknown; userId?: unknown; items?: unknown };
    if (v?.v !== VERSION || v.userId !== userId || !Array.isArray(v.items)) return [];
    return v.items.every(isItem) ? (v.items as DeviceItem[]) : [];
  } catch {
    return [];
  }
}

/** Whose list it is, read on its own: the host clears the device when it is not the signed-in user's. */
export function listOwner(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { v?: unknown; userId?: unknown };
    return v?.v === VERSION && typeof v.userId === "string" ? v.userId : null;
  } catch {
    return null;
  }
}

export function serializeDeviceList(userId: string, items: DeviceItem[]): string {
  return JSON.stringify({ v: VERSION, userId, items });
}

/** What is worth keeping: everything pending, what went out on today's key, and each purchase type that went out
 *  (the latest of each, so at most five), for good. */
export function pruneDeviceList(items: DeviceItem[], now: number, todayKey: DayKey): DeviceItem[] {
  const lastOfType = new Map<NotificationType, DeviceItem>();
  for (const i of items)
    if (i.fireAt <= now && PURCHASE_TYPES.includes(i.type) && (lastOfType.get(i.type)?.fireAt ?? -Infinity) < i.fireAt) lastOfType.set(i.type, i);
  const keep = new Set(lastOfType.values());
  return items.filter((i) => i.fireAt > now || i.key === todayKey || keep.has(i));
}

/** How many went out on this day key. */
export function sentToday(items: DeviceItem[], now: number, key: DayKey): number {
  return items.filter((i) => i.fireAt <= now && i.key === key).length;
}

/** How many are still to go out on this day key. */
export function scheduledToday(items: DeviceItem[], now: number, key: DayKey): number {
  return items.filter((i) => i.fireAt > now && i.key === key).length;
}

/** The types that went out, each once. */
export function sentTypes(items: DeviceItem[], now: number): NotificationType[] {
  return [...new Set(items.filter((i) => i.fireAt <= now).map((i) => i.type))];
}

/**
 * The session went from a user to none outside a sign-out or a delete (a refresh token refused, the account gone):
 * the device must drop that user's reminders, whose taps are already ignored but whose banners would still show
 * (final review M3). A sign-out or delete has cleared and halted the device already; a user switch is
 * `prepareDevice`'s.
 */
export function sessionLossClears(s: { before: string | null; after: string | null; halted: boolean }): boolean {
  return s.before !== null && s.after === null && !s.halted;
}
