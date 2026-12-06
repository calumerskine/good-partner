import { useQueryClient } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { useAuth } from "@/contexts/auth-context";
import type { Clock } from "@/types/domain";
import { canRemindLater } from "@/utils/loop/notification-plan";
import { fromWall } from "@/utils/loop/time";
import { askDue } from "@/utils/notifications/ask-rules";
import { askSnapshot, closeAsk, openAsk, pendingAsk, settleAsk, subscribeAsk, type AskResult } from "@/utils/notifications/ask-store";
import { readPermission, type PermissionRead } from "@/utils/notifications/device";
import { scheduledToday, sentToday } from "@/utils/notifications/device-list";
import { deviceSnapshot, subscribeDevice } from "@/utils/notifications/device-store";
import { profileQueryKey, updateProfile, type ProfileRow } from "@/utils/supabase/api/profile";
import { useOverrides } from "./overrides";
import { useLoop } from "./use-loop";
import { permissionQueryKey, useNotificationPermission } from "./use-notification-permission";
import { useProfile } from "./use-profile";
import { useSettings } from "./use-settings";

/**
 * The ask before the first reminder (12 §4.6). Today calls `ask()` after Now or Later today is picked and before
 * the card turns Active, then goes on itself. Due while the system has not been asked, the profile is loaded and
 * fewer than two Not nows are counted. `ask()` raises the sheet and resolves once the user is done (after the
 * system prompt when they said yes); not due, it resolves at once from the permission; while one is in flight it
 * returns the same promise. Inside a gallery fixture it resolves `notNow` and raises nothing.
 */
export function useNotificationAsk(): { due: boolean; ask(): Promise<"granted" | "denied" | "notNow"> } {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const sandbox = useOverrides() !== null;
  const permission = useNotificationPermission();
  const profile = useProfile();
  const due = askDue({ status: permission.status, asks: profile.data?.notificationAsks ?? 0, profileLoaded: !!profile.data });

  return {
    due,
    async ask(): Promise<AskResult> {
      if (sandbox) return "notNow";
      const inFlight = pendingAsk();
      if (inFlight) return inFlight;
      // Decided after an await: the permission and the profile from the cache, not the render.
      let read: PermissionRead;
      try {
        read = await qc.ensureQueryData({ queryKey: permissionQueryKey, queryFn: readPermission });
      } catch {
        read = { status: "undetermined", canAskAgain: true };
      }
      const row = userId ? qc.getQueryData<ProfileRow | null>(profileQueryKey(userId)) : null;
      if (!askDue({ status: read.status, asks: row?.notificationAsks ?? 0, profileLoaded: !!row })) {
        return read.status === "granted" ? "granted" : read.status === "denied" ? "denied" : "notNow";
      }
      return openAsk();
    },
  };
}

/**
 * Whether a pulled card may still offer Later today (12 §4.8): false once two are set for today's key, counting
 * what went out and what is pending, from the device's list (the stored one until the session's first pass).
 */
export function useCanRemindLater(): boolean {
  const { userId } = useAuth();
  const loop = useLoop();
  const snapshot = useSyncExternalStore(subscribeDevice, deviceSnapshot);
  const items = snapshot.userId === userId ? snapshot.items : [];
  const now = fromWall(loop.now).getTime();
  return canRemindLater({ sentToday: sentToday(items, now, loop.key), scheduledToday: scheduledToday(items, now, loop.key) });
}

/**
 * @internal The host's side of the ask: whether the sheet is up, the time and the box it holds, and what its two
 * buttons do. "Remind me at" stores a changed time and a changed box (not awaited, errors swallowed), then raises
 * the system prompt and answers with it. "Not now", or any close, counts one more Not now and answers `notNow`; a
 * failed count still answers.
 */
export function useAskHost(): {
  open: boolean;
  time: Clock;
  avoid: Clock;
  offers: boolean;
  onTime(t: Clock): void;
  onOffers(on: boolean): void;
  onRemind(t: Clock): void;
  onNotNow(): void;
} {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const open = useSyncExternalStore(subscribeAsk, askSnapshot);
  const { settings, setMorning, setOffers } = useSettings();
  const permission = useNotificationPermission();

  // Each opening starts from the saved morning and the saved box.
  const [seen, setSeen] = useState(false);
  const [time, setTime] = useState<Clock>(settings.morning);
  const [offers, setOffersHeld] = useState(settings.offers);
  if (open !== seen) {
    setSeen(open);
    if (open) {
      setTime(settings.morning);
      setOffersHeld(settings.offers);
    }
  }

  return {
    open,
    time,
    avoid: settings.evening,
    offers,
    onTime: setTime,
    onOffers: setOffersHeld,
    onRemind(t) {
      if (!open) return;
      closeAsk();
      // A write stamps the day the morning changed: an unchanged time must not be written.
      if (t !== settings.morning && t !== settings.evening) setMorning(t).catch(() => undefined);
      if (offers !== settings.offers) setOffers(offers).catch(() => undefined);
      void permission.request().then((granted) => settleAsk(granted ? "granted" : "denied"));
    },
    onNotNow() {
      if (!open) return;
      closeAsk();
      void (async () => {
        if (userId) {
          const key = profileQueryKey(userId);
          const asks = qc.getQueryData<ProfileRow | null>(key)?.notificationAsks ?? 0;
          try {
            await updateProfile(userId, { notificationAsks: asks + 1 });
          } catch {
            // Not counted: the sheet may come once more than it should.
          }
          await qc.invalidateQueries({ queryKey: key }).catch(() => undefined);
        }
        settleAsk("notNow");
      })();
    },
  };
}
