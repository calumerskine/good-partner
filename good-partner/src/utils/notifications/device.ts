// Every `expo-notifications` call the app makes (12 §4.1 to §4.3, §4.7), each wrapped: a missing or degraded
// native module (Expo Go, a simulator) can throw synchronously as well as reject, and a failure here leaves a
// pass degraded, never thrown. `cancelAllScheduledNotificationsAsync` runs only in `clearAll`: through `clearDeviceNotifications`, and
// in `prepareDevice` when the stored list is another user's (12 §4.2).
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { ACTION_DID_IT, ACTION_NOT_TODAY, CATEGORY_EVENING, CHANNEL_ID, NOT_TODAY_OPENS_APP, PLAY_SOUND } from "./config";
import { loadDeviceList, removeDeviceList, removeNotToday, storedOwner } from "./device-store";
import type { DeviceItem } from "./diff-plan";

export type PermissionStatus = "granted" | "denied" | "undetermined";
export type PermissionRead = { status: PermissionStatus; canAskAgain: boolean };

/** Runs `fn`, swallowing a synchronous throw and a rejection alike; `fallback` on either. */
async function safely<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

// A notification that arrives while the app is open still shows: banner and list, no badge. Silent on iOS in the
// foreground; on Android `shouldPlaySound: false` stops the drop-down alert showing at all (review 12 #1).
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: Platform.OS === "android" ? PLAY_SOUND : false,
      shouldSetBadge: false,
    }),
  });
} catch {
  // No native module: nothing will be delivered either.
}

/** Android's one channel, named from the copy. Idempotent; made before any permission request, because on
 *  Android 13 and later the prompt does not appear until a channel exists. */
export async function ensureChannel(name: string): Promise<void> {
  if (Platform.OS !== "android") return;
  await safely(async () => {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name, importance: Notifications.AndroidImportance.DEFAULT });
  }, undefined);
}

/** The evening notification's two actions. Did it opens the app; Not today does not, unless the one constant says. */
export async function registerCategories(words: { didIt: string; notToday: string }): Promise<void> {
  await safely(async () => {
    await Notifications.setNotificationCategoryAsync(CATEGORY_EVENING, [
      { identifier: ACTION_DID_IT, buttonTitle: words.didIt, options: { opensAppToForeground: true } },
      { identifier: ACTION_NOT_TODAY, buttonTitle: words.notToday, options: { opensAppToForeground: NOT_TODAY_OPENS_APP } },
    ]);
  }, undefined);
}

const toStatus = (p: { status: string; canAskAgain: boolean }): PermissionStatus =>
  p.status === "granted" ? "granted" : p.status === "denied" || !p.canAskAgain ? "denied" : "undetermined";

/** What the system says now. `denied` also covers "not asked, but cannot be asked". A failed read is undetermined
 *  and askable, so the ask is not lost to a glitch. */
export async function readPermission(): Promise<PermissionRead> {
  return safely(
    async () => {
      const p = await Notifications.getPermissionsAsync();
      return { status: toStatus(p), canAskAgain: p.canAskAgain };
    },
    { status: "undetermined", canAskAgain: true },
  );
}

/** Raises the system prompt when it still can; the answer, or what stands when it cannot. Never throws. */
export async function requestPermission(channelName: string): Promise<PermissionRead> {
  await ensureChannel(channelName);
  const now = await readPermission();
  if (now.status === "granted" || !now.canAskAgain) return now;
  return safely(
    async () => {
      const p = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
      return { status: toStatus(p), canAskAgain: p.canAskAgain };
    },
    now,
  );
}

/** The identifiers the system holds pending; null when it cannot say. */
export async function pendingIds(): Promise<string[] | null> {
  return safely(async () => (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier), null);
}

/** Cancels, then schedules. An item being set again is cancelled first, so nothing relies on the system replacing
 *  a pending identifier. One failed call does not stop the rest; the ids whose scheduling failed are returned. */
export async function apply(diff: { cancel: string[]; schedule: DeviceItem[] }, userId: string): Promise<string[]> {
  const failed: string[] = [];
  for (const id of diff.cancel) await safely(() => Notifications.cancelScheduledNotificationAsync(id), undefined);
  for (const item of diff.schedule) {
    await safely(() => Notifications.cancelScheduledNotificationAsync(item.id), undefined);
    const set = await safely(
      () =>
        Notifications.scheduleNotificationAsync({
          identifier: item.id,
          content: {
            body: item.body,
            // The user it is for: a tap on it once someone else is signed in does nothing.
            data: { type: item.type, key: item.key, uid: userId, ...(item.date ? { date: item.date } : {}) },
            ...(item.category ? { categoryIdentifier: CATEGORY_EVENING } : {}),
            sound: PLAY_SOUND ? "default" : false,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(item.fireAt), channelId: CHANNEL_ID },
        }),
      null,
    );
    if (set === null) failed.push(item.id);
  }
  return failed;
}

// The old app's serial queue: passes run one at a time, in the order asked, so the last one asked is the one the
// device ends on.
let queue: Promise<void> = Promise.resolve();

export function enqueue(job: () => Promise<void>): Promise<void> {
  queue = queue.then(job).catch(() => undefined);
  return queue;
}

/** Set by a sign-out's clear: no pass may schedule again until a host mounts for a user (the app reloads first). */
let halted = false;

/** Whether passes are stopped by a sign-out or a delete. */
export function deviceHalted(): boolean {
  return halted;
}

/** Nothing scheduled, nothing left in the notification centre, nothing stored. */
async function clearAll(): Promise<void> {
  await safely(() => Notifications.cancelAllScheduledNotificationsAsync(), undefined);
  await safely(() => Notifications.dismissAllNotificationsAsync(), undefined);
  await removeDeviceList();
  await removeNotToday();
}

/** A host has mounted for this user: passes may run again, and before the first one the device is cleared if its
 *  stored list is another user's (the second line of defence after sign-out), then the list is loaded. */
export function prepareDevice(userId: string): Promise<void> {
  halted = false;
  return enqueue(async () => {
    const owner = await storedOwner();
    if (owner !== null && owner !== userId) await clearAll();
    await loadDeviceList(userId);
  });
}

/** Leaves nothing scheduled, nothing delivered in the notification centre and nothing stored, for sign-out and delete account (amendment A2). Waits for a pass in
 *  flight, and stops any later one, so nothing of this user's lands after it. */
export async function clearDeviceNotifications(): Promise<void> {
  halted = true;
  await enqueue(clearAll);
}
