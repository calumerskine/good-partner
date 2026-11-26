import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { isTodaysActionDone } from "@/utils/program/done-today";
import { nextReminderDates } from "./reminder-dates";

const STORAGE_KEY = "reminder";
const ANDROID_CHANNEL_ID = "daily-reminder";

export type ReminderSettings = {
  enabled: boolean;
  /** 24-hour "HH:MM" in the device's own timezone. */
  time: string;
};

/** Off by default. A reminder is opt-in — never surprise a new user with one. */
export const DEFAULT_REMINDER: ReminderSettings = {
  enabled: false,
  time: "19:00",
};

/**
 * The progress facts the scheduler needs. `null` means "no active program" —
 * a real, resolved state. `undefined` means "not known yet" (query in
 * flight, or errored with no prior successful fetch) — it is not a synonym
 * for `null`. The caller is responsible for not syncing on `undefined` while
 * the reminder is enabled; doing so would cancel a live window with nothing
 * guaranteed to re-arm it.
 */
export type ReminderProgress =
  | {
      lastCompletedAt: string | null;
      completedActions: number;
      totalActions: number;
    }
  | null
  | undefined;

export type ReminderContent = { title: string; body: string };

// A reminder that arrives while the app is open should still show a banner —
// otherwise it is silently swallowed and the user thinks the feature is broken.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

if (Platform.OS === "android") {
  // Android 8+ drops any notification posted to a channel that does not
  // exist. Wrapped in try/catch, not just `.catch`, because a missing or
  // stubbed native module (e.g. Expo Go, where expo-notifications has been
  // degraded since SDK 53) can throw synchronously rather than reject — an
  // uncaught throw here is import-time, and this module is imported
  // transitively from `_layout.tsx`, so it would crash the whole app on
  // launch. If channel creation silently fails, `scheduleNotificationAsync`
  // still resolves successfully later and notifications simply never post.
  try {
    void Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: "Daily reminder",
      importance: Notifications.AndroidImportance.DEFAULT,
    }).catch(() => {});
  } catch {
    // See above: swallow synchronous throws the same as async rejections.
  }
}

export const reminderQueryKey = ["reminder"] as const;

export async function readReminderSettings(): Promise<ReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER;
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    return { ...DEFAULT_REMINDER, ...parsed };
  } catch {
    return DEFAULT_REMINDER;
  }
}

export async function writeReminderSettings(
  settings: ReminderSettings,
): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // A preference that fails to persist still applies for the rest of this
    // session, and is lost on relaunch. `persist` writes the react-query
    // cache as well as storage, and the `["reminder"]` query carries
    // `staleTime: Infinity` (set in `useReminder`), so no refetch can re-read
    // AsyncStorage mid-session and silently revert the choice to the stale
    // stored value.
  }
}

export async function hasNotificationPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

/** Grants, or asks once if the OS has not been asked yet. */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.status === "granted") return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === "granted";
  } catch {
    return false;
  }
}

async function applySync(
  settings: ReminderSettings,
  progress: ReminderProgress,
  content: ReminderContent,
): Promise<void> {
  try {
    // This module is the only writer, so cancelling everything first keeps the
    // pending set exactly equal to what the current state calls for.
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.enabled) return;
    if (!progress) return;
    if (progress.completedActions >= progress.totalActions) return;
    if (!(await hasNotificationPermission())) return;

    const dates = nextReminderDates(
      new Date(),
      settings.time,
      isTodaysActionDone(progress.lastCompletedAt),
    );

    for (const date of dates) {
      await Notifications.scheduleNotificationAsync({
        content: { title: content.title, body: content.body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: ANDROID_CHANNEL_ID,
        },
      });
    }
  } catch {
    // Degraded to "no reminders", the same posture as the RevenueCat paths.
  }
}

// ponytail: serialise, don't dedupe. Two callers can overlap (the hook is
// mounted in both AppShell and the Profile card); interleaved cancel/schedule
// pairs would leave duplicates. Chaining makes the last caller win, which is
// the correct answer since each run starts by cancelling everything. Swap for a
// debounce if this ever runs often enough to matter.
let queue: Promise<void> = Promise.resolve();

export function syncReminders(
  settings: ReminderSettings,
  progress: ReminderProgress,
  content: ReminderContent,
): Promise<void> {
  queue = queue.then(() => applySync(settings, progress, content));
  return queue;
}

/**
 * Drops every scheduled reminder, for sign-out. Signed out there is no
 * progress to sync against, so `useReminder` would otherwise never touch the
 * window again and the last account's nudges would keep arriving.
 */
export async function cancelReminders(): Promise<void> {
  await queue.catch(() => {});
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
