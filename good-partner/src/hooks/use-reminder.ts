import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { Copy } from "@/constants/copy";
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
    void syncReminders(settingsData, progress, { title, body });
  }, [settingsData, progress, title, body]);

  // Permission can be revoked in OS Settings between sessions while the
  // stored preference is still `enabled: true`. Check on load (and whenever
  // enabled flips true) so the switch doesn't sit ON while nothing fires.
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
        setDenied(false);
        persist({ ...settings, enabled: false });
        return;
      }
      void ensureNotificationPermission().then((granted) => {
        setDenied(!granted);
        if (granted) persist({ ...settings, enabled: true });
      });
    },
    [persist, settings],
  );

  const setTime = useCallback(
    (time: string) => persist({ ...settings, time }),
    [persist, settings],
  );

  return { settings, presets, denied, setEnabled, setTime };
}
