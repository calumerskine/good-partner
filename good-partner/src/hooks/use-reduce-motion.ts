import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Whether the OS "reduce motion" setting is on.
 *
 * Consumers must reach the *same end state* instantly rather than skipping the
 * animation's outcome — a ruler that never draws its ticks because motion is
 * off is a bug, not an accommodation.
 *
 * Starts `false` and corrects on the first async read. That means one frame of
 * animation may start before it flips, which is acceptable: the alternative is
 * holding every celebration behind an await.
 */
export function useReduceMotion() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (alive) setEnabled(value);
    });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setEnabled,
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  return enabled;
}
