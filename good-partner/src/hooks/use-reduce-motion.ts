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
 * That read is taken once at app start, so a setting toggled since then would
 * be stale for every later mount: each instance re-reads the live value on
 * mount (a no-op in the common case) and the change listener follows toggles
 * from there.
 */
export function useReduceMotion() {
  const system = useReducedMotion();
  const [enabled, setEnabled] = useState<boolean>(system);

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
