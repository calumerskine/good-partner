import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Whether VoiceOver or TalkBack is on, following changes while mounted. Starts
 * `false` and settles on the first read; a caller that must not act before it
 * knows (the quiz's auto-advance) only acts on a later user press, long after.
 */
export function useScreenReader(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isScreenReaderEnabled().then((value) => {
      if (alive) setEnabled(value);
    });
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setEnabled);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  return enabled;
}
