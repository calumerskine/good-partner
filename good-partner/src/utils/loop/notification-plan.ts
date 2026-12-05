// Notifications (design §10): what is scheduled on the device, the purchase sequence, what a tap opens.
import type { DayKey, WallMs } from "@/types/domain";
import type { DayRow, NotificationType, PlanItem, PurchaseLock, Settings, TodayView } from "./types.ts";
import { addDays, DAY, keyOf, MIN, minutesOf, msOfKey } from "./time.ts";
import { nextMorning } from "./day-key.ts";

/** The mornings set ahead each time the app is used (design §10.1), counted in days from that use. The Today spec's
 *  own proposal for a long absence, adopted in the final lab build: daily for the first five days nobody comes, then
 *  every other day, and on the fifteenth morning one last line ("Your program is still here."). After it, nothing. */
export const MORNING_DAYS: readonly number[] = [1, 2, 3, 4, 5, 7, 9, 11, 13];
export const LAST_CALL_DAY = 15;
export const MORNINGS: number = MORNING_DAYS.length;
/** The evening check is not sent within this many minutes of "I'm on it": said at 19:50 with the check at 20:00, it
 *  would ask "Did you get to it?" ten minutes later. */
export const EVENING_FLOOR = 60;
/** The purchase sequence (FB 26): the mornings of these days after the day stage 1 was finished, then silence. */
export const SEQUENCE: readonly (readonly [NotificationType, number])[] = [["day1", 1], ["day3", 3], ["day7", 7], ["day30", 30]];
/** The price notice goes out this many days before launch pricing ends, or on the first free morning after that. */
export const NOTICE_LEADS: readonly number[] = [3, 2, 1];

/**
 * Everything scheduled on the device from `now` on, rebuilt whenever the app runs. Local only, so it can react to
 * nothing the device does not already know, and it has to hold for a user who never opens the app again.
 * sentToday: how many were already delivered on this day key. lock: null, or what `purchaseSequence` needs when
 * this user has finished stage 1 and has never bought anything. While a card will be open the plan always carries
 * all nine mornings and the last line (the lab's `mornings` input existed only for its checks).
 */
export function notificationPlan({ now, key, view, row, settings, enrolledOn, allowed, sentToday, lock }: {
  now: WallMs;
  key: DayKey;
  view: TodayView;
  row: DayRow | null;
  settings: Settings;
  enrolledOn: DayKey;
  allowed: boolean;
  sentToday: number;
  lock: PurchaseLock | null;
}): PlanItem[] {
  if (!allowed) return [];
  const out: PlanItem[] = [];
  const active = view.kind === "card" && view.state === "active";
  if (active && row?.remindAt && row.remindAt > now) out.push({ type: "reminder", at: row.remindAt, key });
  const evening = msOfKey(keyOf(now)) + minutesOf(settings.evening) * MIN;
  const justSaid = row?.onItAt != null && evening - row.onItAt < EVENING_FLOOR * MIN; // row.onItAt: when "I'm on it" was said
  if (active && !row?.remindAt && !justSaid && evening > now && evening < nextMorning(now, settings, enrolledOn)) out.push({ type: "evening", at: evening, key });
  // At most two a day, counted from what was scheduled: a local notification cannot report that it fired.
  const plan = out.sort((a, b) => a.at - b.at).slice(0, Math.max(0, 2 - sentToday));
  // The morning one goes out on every day a card will be open: not while locked out, not once the run is complete.
  // The same card is still open on a day nobody came, so an absent user gets them further and further apart, then
  // the last line, then nothing.
  const cardTomorrow = view.kind === "card" || (view.kind === "done" && !view.final && !view.opensPaywall);
  const first = nextMorning(now, settings, enrolledOn);
  const on = (type: NotificationType, n: number): PlanItem => ({ type, at: first + (n - 1) * DAY, key: addDays(key, n) });
  if (cardTomorrow) {
    for (const n of MORNING_DAYS) plan.push(on("morning", n));
    plan.push(on("stillHere", LAST_CALL_DAY));
  }
  // Locked out without ever having paid: the daily three have stopped, and the purchase sequence stands in.
  else if (lock) plan.push(...purchaseSequence({ now, settings, ...lock }));
  return plan;
}

/** The day the purchase sequence counts from: the day action 5 was done by someone who has never bought anything
 *  and is now locked out of action 6. Read from the completions, so it needs no stored date (design §10.3).
 *  Null for everyone else: a subscriber, a one-shot holder, and a subscriber who has lapsed ("stops for good"). */
export function sequenceAnchor({ view, completions, everPurchased }: {
  view: TodayView;
  completions: { slot: number; dayKey: DayKey }[];
  everPurchased: boolean;
}): DayKey | null {
  const lockedOut = view.kind === "locked" || (view.kind === "done" && view.opensPaywall);
  if (!lockedOut || everPurchased) return null;
  return completions.find((c) => c.slot === 5)?.dayKey ?? null;
}

/**
 * FB 26. One a day at most, at the morning time, never in the evening. The four reminders go to everyone who
 * allowed notifications; the price notice only to someone who ticked offers, only while launch pricing is the
 * active price, and only if its end date is known. sent: the types already delivered, each of which goes out once.
 * The notice wants the morning three days before the end; when a reminder already has that morning, or it has
 * passed, it takes the next free one that is still before the end.
 */
export function purchaseSequence({ now, anchorKey, settings, offers = false, launch = false, launchEnds = null, sent = [] }: {
  now: WallMs;
  anchorKey: DayKey;
  settings: Settings;
  offers?: boolean;
  launch?: boolean;
  launchEnds?: DayKey | null;
  sent?: NotificationType[];
}): PlanItem[] {
  const morningOf = (key: DayKey) => msOfKey(key) + minutesOf(settings.morning) * MIN;
  const steps = SEQUENCE.map(([type, n]) => ({ type, key: addDays(anchorKey, n) }));
  const out: PlanItem[] = steps.filter((n) => !sent.includes(n.type)).map((n) => ({ ...n, at: morningOf(n.key) })).filter((n) => n.at > now);
  if (offers && launch && launchEnds && !sent.includes("launchEnding")) {
    const taken = steps.map((n) => n.key);
    const key = NOTICE_LEADS.map((lead) => addDays(launchEnds, -lead)).find((k) => k > anchorKey && !taken.includes(k) && morningOf(k) > now);
    if (key) out.push({ type: "launchEnding", key, at: morningOf(key), date: launchEnds });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** What a tap on a notification opens (Today spec, Notifications v2; FB 26's table). The evening one also carries
 *  two actions: Did it opens the Feedback, Not today closes the day without opening the app. */
export const NOTIFICATION_OPENS: Record<NotificationType, "today" | "paywall" | "return"> = {
  morning: "today",
  reminder: "today",
  evening: "today",
  stillHere: "today",
  day1: "paywall",
  day3: "return",
  day7: "return",
  day30: "return",
  launchEnding: "paywall",
};
export function notificationOpens(type: NotificationType): "today" | "paywall" | "return" {
  return NOTIFICATION_OPENS[type] ?? "today";
}

/** Whether a pulled card may offer "Later today": only while fewer than two are set for the day. */
export function canRemindLater({ sentToday, scheduledToday }: { sentToday: number; scheduledToday: number }): boolean {
  return sentToday + scheduledToday < 2;
}
