// What a tap on a notification, or one of the evening's two actions, asks for (12 §4.5, §5.4). Pure: `@/` only as
// types; checked by tap-rules.check.mjs. Where each type then goes is F4's (`nav.handleNotification`).
import type { DayKey } from "@/types/domain";
import type { NotificationType, TodayView } from "@/utils/loop/types";
import { ACTION_DID_IT, ACTION_NOT_TODAY, TAP_MAX_AGE_MS } from "./config.ts";

/** `uid`: the user the notification was set for; null on one with no such field (the old app's). */
export type Tap = { id: string; type: NotificationType; key: DayKey | null; action: "open" | "didIt" | "notToday"; uid: string | null };
export type TapRoute = { kind: "open"; type: NotificationType } | { kind: "didIt" } | { kind: "notToday" } | { kind: "ignore" };

const TYPES: readonly NotificationType[] = ["morning", "reminder", "evening", "stillHere", "day1", "day3", "day7", "day30", "launchEnding"];
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** A system response read into a tap. A notification with no type (the old app's) opens Today as a morning one;
 *  `uid` is the user it was set for. `id` joins the request, the action and the delivery, so the listener and the cold-start read never act twice. */
export function readResponse(r: { requestId: string; actionIdentifier: string; date: number; data: unknown }, defaultAction: string): Tap {
  const data = typeof r.data === "object" && r.data !== null ? (r.data as Record<string, unknown>) : {};
  const type = TYPES.includes(data.type as NotificationType) ? (data.type as NotificationType) : "morning";
  const key = typeof data.key === "string" && DAY_KEY.test(data.key) ? data.key : null;
  const action = r.actionIdentifier === ACTION_DID_IT ? "didIt" : r.actionIdentifier === ACTION_NOT_TODAY ? "notToday" : "open";
  const via = r.actionIdentifier === defaultAction ? "open" : r.actionIdentifier;
  const uid = typeof data.uid === "string" && data.uid ? data.uid : null;
  return { id: `${r.requestId}|${via}|${r.date}`, type, key, action, uid };
}

/** Today's card can still be closed or done from the evening notification. */
const openCard = (view: TodayView) => view.kind === "card" && view.state !== "closed";

/**
 * What the host does with a tap. Did it on today's open card hands Today the intent; tapped later (the next morning)
 * it just opens Today. Not today on today's open card closes the day; anywhere else it is ignored. A plain tap opens
 * what its type opens. A tap on a notification set for another user (one left in the shade by a sign-out) is
 * ignored, so it can never close or open someone else's day; an action with no user is treated the same way. Only
 * a plain tap on the old app's notification, which carries no user, still opens Today.
 */
export function routeTap(tap: Tap, now: { key: DayKey; view: TodayView; userId: string | null }): TapRoute {
  if (tap.uid === null ? tap.action !== "open" : tap.uid !== now.userId) return { kind: "ignore" };
  const today = tap.key === now.key && openCard(now.view);
  if (tap.action === "didIt") return today ? { kind: "didIt" } : { kind: "open", type: "evening" };
  if (tap.action === "notToday") return today ? { kind: "notToday" } : { kind: "ignore" };
  return { kind: "open", type: tap.type };
}

/** A tap that waited too long for the loop: dropped, unless it is a Not today (its stored record carries it). */
export function tapExpired(tap: Pick<Tap, "action">, arrivedAt: number, now: number): boolean {
  return tap.action !== "notToday" && now - arrivedAt > TAP_MAX_AGE_MS;
}

/**
 * The stored Not today record at a drain, judged on its own: sent again while its day, its user and an open card
 * still match (`keep` when this drain already sent one), removed otherwise. An ignored tap never removes it: an old
 * evening's Not today landing in the same drain must not delete today's record before its write is done.
 */
export function recordFate(
  record: { key: DayKey; uid: string | null },
  now: { key: DayKey; view: TodayView; userId: string | null },
  sentThisDrain: boolean,
): "send" | "keep" | "remove" {
  const route = routeTap({ id: "stored", type: "evening", key: record.key, action: "notToday", uid: record.uid }, now);
  if (route.kind !== "notToday") return "remove";
  return sentThisDrain ? "keep" : "send";
}
