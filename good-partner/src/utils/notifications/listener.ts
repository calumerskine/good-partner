// The response listener, at module scope so it is in place as soon as the bundle loads (12 §4.5): every tap and
// action joins one queue the host drains once the loop is ready. A Not today is also written to storage at once, so
// a write the system cuts short by suspending the app is redone at the next open.
import * as Notifications from "expo-notifications";
import { writeNotToday } from "./device-store";
import { readResponse, type Tap } from "./tap-rules";

const queue: Tap[] = [];
const seen = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

function push(r: Notifications.NotificationResponse): void {
  const tap = readResponse(
    {
      requestId: r.notification.request.identifier,
      actionIdentifier: r.actionIdentifier,
      date: r.notification.date,
      data: r.notification.request.content.data,
    },
    Notifications.DEFAULT_ACTION_IDENTIFIER,
  );
  // Handled here: the system must not hand it back as the cold-start response after a reload (a sign-out's).
  try {
    Notifications.clearLastNotificationResponse();
  } catch {
    // Nothing to clear.
  }
  if (seen.has(tap.id)) return;
  seen.add(tap.id);
  queue.push(tap);
  if (tap.action === "notToday" && tap.key) void writeNotToday({ key: tap.key, at: Date.now(), uid: tap.uid });
  version += 1;
  for (const l of listeners) l();
}

try {
  Notifications.addNotificationResponseReceivedListener(push);
} catch {
  // No native module: no notification can be tapped either.
}

/** Every tap not yet handled, oldest first; the queue is emptied. */
export function takeTaps(): Tap[] {
  return queue.splice(0);
}

/** Bumped by each new tap, for `useSyncExternalStore`. */
export function tapsVersion(): number {
  return version;
}

export function subscribeTaps(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** A cold start: the tap that launched the app joins the queue, then the system forgets it. */
export function readLastResponse(): void {
  try {
    const r = Notifications.getLastNotificationResponse();
    if (r) push(r);
    Notifications.clearLastNotificationResponse();
  } catch {
    // Nothing to read.
  }
}
