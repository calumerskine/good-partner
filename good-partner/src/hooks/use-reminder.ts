import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { Copy } from "@/constants/copy";
import { track } from "@/utils/analytics";
import { useProfilePage } from "@/hooks/use-pages";
import { useUserProgress } from "@/hooks/use-user-progress";
import {
  DEFAULT_REMINDER,
  ensureNotificationPermission,
  hasNotificationPermission,
  readReminderSettings,
  reminderQueryKey,
  syncReminders,
  writeReminderSettings,
  type ReminderSettings,
} from "@/utils/notifications/schedule";
import type { ReminderPreset } from "@/utils/sanity/types/pages";

/**
 * Owns the reminder preference and keeps the scheduled window in step with it.
 *
 * Mounted in `AppShell` (so the rolling window is re-armed on every app open)
 * and in the Profile card (for the switch). Two instances is safe because the
 * setting lives in a shared react-query cache entry (`reminderQueryKey`):
 * `persist` writes through `setQueryData`, so both instances observe the same
 * value in the same tick — one instance can never re-arm against a stale
 * preference the other already changed.
 */
export function useReminder() {
  const { data: page } = useProfilePage();
  const { data: progress } = useUserProgress();
  const queryClient = useQueryClient();

  const { data: settingsData } = useQuery({
    queryKey: reminderQueryKey,
    queryFn: readReminderSettings,
    // AsyncStorage is the only source of truth and `persist` already writes
    // both the cache and storage together, so there is nothing to go stale
    // against. Without this, the client-default 5-minute staleTime lets a
    // `refetchOnMount` re-read AsyncStorage after a failed write and revert
    // an in-memory preference change (see the comment in
    // `writeReminderSettings`).
    staleTime: Infinity,
  });
  const settings = settingsData ?? DEFAULT_REMINDER;

  const [denied, setDenied] = useState(false);

  const presets: readonly ReminderPreset[] = page?.reminderPresets?.length
    ? page.reminderPresets
    : Copy.profile.reminderPresets;

  const title =
    page?.reminderNotificationTitle ?? Copy.profile.reminderNotificationTitle;
  const body =
    page?.reminderNotificationBody ?? Copy.profile.reminderNotificationBody;

  // Re-arms whenever the preference, the progress or the copy changes. The
  // completion mutation on Today writes `userProgressQueryKey` through
  // `setQueryData`, so finishing an action lands here and drops today's
  // reminder without Today needing to know this feature exists. Guarded on
  // the settings query having actually resolved — syncing against
  // `DEFAULT_REMINDER` before the stored value loads would cancel whatever
  // was already scheduled and leave a window with nothing armed.
  useEffect(() => {
    if (settingsData === undefined) return;
    // `progress` is `undefined` for "not known yet" (in flight, or errored
    // with no prior success) and `null` for the genuine "no active program".
    // AsyncStorage always resolves before the Supabase progress fetch, so on
    // every cold start there is a tick where `settingsData` is ready and
    // `progress` is still `undefined`. Syncing then — while enabled — would
    // cancel a live window that nothing is guaranteed to re-arm if the fetch
    // never succeeds (e.g. offline). Syncing while disabled is a pure cancel
    // and is always safe, so only the enabled+unknown case is gated.
    if (settingsData.enabled && progress === undefined) return;
    void syncReminders(settingsData, progress, { title, body });
  }, [settingsData, progress, title, body]);

  // Permission can be revoked in OS Settings between sessions while the
  // stored preference is still `enabled: true`. Check on load (and whenever
  // enabled flips true). This only sets `denied` for the banner — it does
  // not clear `settings.enabled` — so the switch stays visibly ON under a
  // "blocked" banner rather than silently flipping off behind the user.
  useEffect(() => {
    if (settingsData?.enabled !== true) return;
    let active = true;
    hasNotificationPermission().then((granted) => {
      if (active) setDenied(!granted);
    });
    return () => {
      active = false;
    };
  }, [settingsData?.enabled]);

  // `Linking.openSettings()` (in ReminderCard) sends the user to OS Settings
  // without killing the app on iOS. If they grant permission there and swipe
  // back, nothing above re-runs — `settingsData?.enabled` hasn't changed —
  // so `denied` would stay true and nothing would get scheduled until the
  // next full launch. Re-check on foreground, same AppState pattern as
  // `utils/supabase/client.ts`.
  //
  // The re-sync is gated on the `denied` -> granted transition specifically,
  // not fired on every foreground: `syncReminders` cancels all pending
  // notifications before it does anything else, so calling it unconditionally
  // on each foreground (a) opens a zero-pending window on every app open for
  // no reason (this hook is mounted twice, so the Profile screen alone would
  // do two full cancel-and-rebuild passes per foreground) and (b) with
  // `progress` still `undefined` — e.g. offline, since nothing wires
  // `focusManager` to `AppState` to retry the Supabase fetch on foreground —
  // wipes the 14-day window and never rearms it, exactly the bug the guard
  // below and in the main effect exists to prevent. Do not "simplify" this
  // back to firing on every foreground.
  useEffect(() => {
    let active = true;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" || settingsData?.enabled !== true) return;
      hasNotificationPermission().then((granted) => {
        if (!active) return;
        const wasDenied = denied;
        setDenied(!granted);
        if (wasDenied && granted && progress !== undefined) {
          void syncReminders(settingsData, progress, { title, body });
        }
      });
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [settingsData, progress, title, body, denied]);

  const persist = useCallback(
    (next: ReminderSettings) => {
      queryClient.setQueryData(reminderQueryKey, next);
      void writeReminderSettings(next);
    },
    [queryClient],
  );

  const setEnabled = useCallback(
    (next: boolean) => {
      if (!next) {
        track("reminder_toggled", { enabled: false, granted: true });
        setDenied(false);
        persist({ ...settings, enabled: false });
        return;
      }
      void ensureNotificationPermission().then((granted) => {
        // `granted: false` is the interesting row: the user asked for reminders
        // and the OS said no, which leaves the switch visibly on under a blocked
        // banner. Opting in and being refused is a different story from never
        // opting in, and the two are indistinguishable without this.
        track("reminder_toggled", { enabled: granted, granted });
        setDenied(!granted);
        if (granted) persist({ ...settings, enabled: true });
      });
    },
    [persist, settings],
  );

  const setTime = useCallback(
    (time: string) => {
      // A preset label, not a free-text time — see `reminderPresets`.
      track("reminder_time_changed", { time });
      persist({ ...settings, time });
    },
    [persist, settings],
  );

  return { settings, presets, denied, setEnabled, setTime };
}
