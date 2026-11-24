import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

/**
 * Whether the OS "reduce motion" setting is on.
 *
 * Consumers must reach the *same end state* instantly rather than skipping the
 * animation's outcome — a ruler that never draws its ticks because motion is
 * off is a bug, not an accommodation.
 *
 * Seeded from Reanimated's synchronous read of the setting, so the first
 * render already knows and no animation starts for a frame before it flips.
 * That read is taken once at app start; the change listener keeps the value
 * current when the user toggles the setting while the app is running.
 */
export function useReduceMotion() {
  const system = useReducedMotion();
  const [enabled, setEnabled] = useState<boolean>(system);

  useEffect(() => {
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setEnabled,
    );
    return () => sub.remove();
  }, []);

  return enabled;
}
