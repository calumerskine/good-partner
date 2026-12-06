import { useEffect, useState } from "react";
import { AccessibilityInfo, AppState, Platform } from "react-native";
import { useScreenReader } from "@/hooks/use-screen-reader";

/**
 * Whether nothing may move by itself (09 §4.1): a screen reader is on, or, on
 * Android, any accessibility service is (Switch Access among them; a password
 * manager too, which turns the one tap off: a changeable default). iOS gives
 * React Native no Switch Control flag. Android has no change event for the
 * services, so it is read again whenever the app comes back to the front.
 */
export function useHandsFree(): boolean {
  const reader = useScreenReader();
  const [service, setService] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    let alive = true;
    const read = () => {
      AccessibilityInfo.isAccessibilityServiceEnabled()
        .then((on) => {
          if (alive) setService(on);
        })
        .catch(() => undefined);
    };
    read();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") read();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  return reader || service;
}
