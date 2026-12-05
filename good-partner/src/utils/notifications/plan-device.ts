// From F2's plan to the device's terms (12 §4.1 steps 3 and 4, §4.4, §5.1): the planner's inputs assembled as the
// lab's `derive` does, and each item given its words, its instant and its id. Pure: `@/` only as types; checked by
// plan-device.check.mjs.
import type { DayKey, WallMs } from "@/types/domain";
import type { DayRow, NotificationType, PlanItem, PurchaseLock, Settings, TodayView } from "@/utils/loop/types";
import { fill } from "../fill.ts";
import { notificationPlan, sequenceAnchor } from "../loop/notification-plan.ts";
import { msOfKey } from "../loop/time.ts";
import { sentToday, sentTypes } from "./device-list.ts";
import type { DeviceItem } from "./diff-plan.ts";

export type NotificationLines = Record<NotificationType, string>;

/** The nine lines, one per type: the daily three and the last line from Today, the purchase sequence from the
 *  paywall. No line is ever built from an action, a program, a stage or a name. */
export function linesOf(copy: {
  today: { notifications: Record<"morning" | "reminder" | "evening" | "stillHere", string> };
  paywall: { reminders: Record<"day1" | "day3" | "day7" | "day30" | "launchEnding", string> };
}): NotificationLines {
  const n = copy.today.notifications;
  const r = copy.paywall.reminders;
  return {
    morning: n.morning,
    reminder: n.reminder,
    evening: n.evening,
    stillHere: n.stillHere,
    day1: r.day1,
    day3: r.day3,
    day7: r.day7,
    day30: r.day30,
    launchEnding: r.launchEnding,
  };
}

/** "6 December" in the device's locale: the day and the long month of a day key. */
export function longDate(key: DayKey, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(msOfKey(key)));
}

/** The item's line. Only the price notice is filled: `{date}`, the day launch pricing ends. */
export function textOf(item: PlanItem, lines: NotificationLines, longDateOf: (key: DayKey) => string): string {
  const line = lines[item.type];
  return item.type === "launchEnding" && item.date ? fill(line, { date: longDateOf(item.date) }) : line;
}

/** `gp.<type>.<key>.<fireAt>`: a new instant (a time-zone or daylight-saving change) is a new id. */
export function itemId(type: NotificationType, key: DayKey, fireAt: number): string {
  return `gp.${type}.${key}.${fireAt}`;
}

export function toDeviceItems(
  plan: PlanItem[],
  lines: NotificationLines,
  o: { fireAt: (at: WallMs) => number; longDate: (key: DayKey) => string },
): DeviceItem[] {
  return plan.map((p) => {
    const fireAt = o.fireAt(p.at);
    return {
      id: itemId(p.type, p.key, fireAt),
      type: p.type,
      key: p.key,
      at: p.at,
      fireAt,
      body: textOf(p, lines, o.longDate),
      category: p.type === "evening" ? "evening" : null,
      ...(p.date ? { date: p.date } : {}),
    };
  });
}

/** What decides whether a pass is due: the ids (type, key, instant) and the words, in order. */
export function signatureOf(items: DeviceItem[]): string {
  return items.map((i) => `${i.id}|${i.body}`).join("\n");
}

/** The purchase sequence's lock, or null: none for anyone not locked out without a purchase, and none with offers
 *  off when the reminders need them (Arch §12 row 17's safe form). */
export function lockOf(i: {
  view: TodayView;
  completions: { slot: number; dayKey: DayKey }[];
  everPurchased: boolean;
  offers: boolean;
  launch: boolean;
  launchEnds: DayKey | null;
  sent: NotificationType[];
  remindersNeedOffers: boolean;
}): PurchaseLock | null {
  const anchorKey = sequenceAnchor({ view: i.view, completions: i.completions, everPurchased: i.everPurchased });
  if (anchorKey === null || (i.remindersNeedOffers && !i.offers)) return null;
  return { anchorKey, offers: i.offers, launch: i.launch, launchEnds: i.launchEnds, sent: i.sent };
}

/** What should be set on the device now: the lab's `derive` feeding F2's `notificationPlan`. `items` is the list
 *  the device keeps; what in it has passed is what went out. No run: nothing. */
export function wantedPlan(i: {
  now: WallMs;
  key: DayKey;
  view: TodayView;
  row: DayRow;
  settings: Settings & { offers: boolean };
  run: { enrolledOn: DayKey; completions: { slot: number; dayKey: DayKey }[] } | null;
  allowed: boolean;
  everPurchased: boolean;
  launch: boolean;
  launchEnds: DayKey | null;
  items: DeviceItem[];
  nowEpoch: number;
  remindersNeedOffers: boolean;
}): PlanItem[] {
  if (!i.run) return [];
  const { morning, evening, morningChangedOn } = i.settings;
  return notificationPlan({
    now: i.now,
    key: i.key,
    view: i.view,
    row: i.row,
    settings: { morning, evening, morningChangedOn },
    enrolledOn: i.run.enrolledOn,
    allowed: i.allowed,
    sentToday: sentToday(i.items, i.nowEpoch, i.key),
    lock: lockOf({
      view: i.view,
      completions: i.run.completions,
      everPurchased: i.everPurchased,
      offers: i.settings.offers,
      launch: i.launch,
      launchEnds: i.launchEnds,
      sent: sentTypes(i.items, i.nowEpoch),
      remindersNeedOffers: i.remindersNeedOffers,
    }),
  });
}
