import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useOverrides } from "@/hooks/overrides";
import { useCopy } from "@/hooks/use-copy";
import { useAskHost } from "@/hooks/use-notification-ask";
import { ensureChannel, prepareDevice, registerCategories } from "@/utils/notifications/device";
import { AskSheet } from "./ask-sheet";
import { useClearOnSessionLoss, useNotificationSync } from "./use-notification-sync";
import { useNotificationTaps } from "./use-notification-taps";

/**
 * The planner wired to the device, mounted once in the home scene's overlay (12 §4.9). On mount: the stored list
 * (cleared first when it is another user's), the Android channel and the evening's two actions, the cold-start
 * tap. Then the sync and the taps. It draws nothing but the ask sheet.
 */
export function NotificationsHost(): ReactNode {
  const { userId } = useAuth();
  const sandbox = useOverrides() !== null;
  const words = useCopy().today.notifications;
  const didIt = words.eveningDidIt;
  const notToday = words.eveningNotToday;
  const channelName = words.channelName;

  useEffect(() => {
    if (sandbox || !userId) return;
    void prepareDevice(userId);
  }, [sandbox, userId]);

  useEffect(() => {
    if (sandbox) return;
    void ensureChannel(channelName);
    void registerCategories({ didIt, notToday });
  }, [sandbox, channelName, didIt, notToday]);

  useNotificationSync();
  useNotificationTaps();
  const ask = useAskHost();
  return <AskSheet {...ask} />;
}

/** Draws nothing: clears the device's notifications when a session is lost without a sign-out. Mounted at the root. */
export function NotificationSessionWatch(): ReactNode {
  useClearOnSessionLoss();
  return null;
}
