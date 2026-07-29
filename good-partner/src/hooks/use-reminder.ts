import { useCallback, useEffect, useState } from "react";
import { Copy } from "@/constants/copy";
import { useProfilePage } from "@/hooks/use-pages";
import { useUserProgress } from "@/hooks/use-user-progress";
import {
  DEFAULT_REMINDER,
  ensureNotificationPermission,
  readReminderSettings,
  syncReminders,
  writeReminderSettings,
  type ReminderSettings,
} from "@/utils/notifications/schedule";
import type { ReminderPreset } from "@/utils/sanity/types/pages";

/**
 * Owns the reminder preference and keeps the scheduled window in step with it.
 *
 * Mounted in `AppShell` (so the rolling window is re-armed on every app open)
 * and in the Profile card (for the switch). Two instances is fine: the sync in
 * `schedule.ts` is serialised, and each run cancels everything before it
 * schedules, so the last writer wins with the correct set.
 */
export function useReminder() {
  const { data: page } = useProfilePage();
  const { data: progress } = useUserProgress();

  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER);
  const [denied, setDenied] = useState(false);

  const presets: readonly ReminderPreset[] = page?.reminderPresets?.length
    ? page.reminderPresets
    : Copy.profile.reminderPresets;

  const title =
    page?.reminderNotificationTitle ?? Copy.profile.reminderNotificationTitle;
  const body =
    page?.reminderNotificationBody ?? Copy.profile.reminderNotificationBody;

  useEffect(() => {
    let active = true;
    readReminderSettings().then((stored) => {
      if (active) setSettings(stored);
    });
    return () => {
      active = false;
    };
  }, []);

  // Re-arms whenever the preference, the progress or the copy changes. The
  // completion mutation on Today writes `userProgressQueryKey` through
  // `setQueryData`, so finishing an action lands here and drops today's
  // reminder without Today needing to know this feature exists.
  useEffect(() => {
    void syncReminders(settings, progress, { title, body });
  }, [settings, progress, title, body]);

  const persist = useCallback((next: ReminderSettings) => {
    setSettings(next);
    void writeReminderSettings(next);
  }, []);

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
