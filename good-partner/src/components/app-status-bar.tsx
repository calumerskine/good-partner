import { useEffect } from "react";
import { Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "@/hooks/use-color-scheme";

/** How long after a scheme change Android has finished resetting the bar. */
const ANDROID_SETTLE_MS = 150;

/**
 * The one place the status bar's ink is set. Every screen's ground is paper in
 * light and night in dark, so the glyphs go dark on light and light on dark;
 * without a `StatusBar` Android keeps light glyphs on the cream canvas. When a
 * screen can sit on the navy ground in light too (Task 12), this is where that
 * is decided.
 *
 * Android resets the bar's appearance to the theme default as the UI mode
 * changes (a system dark-mode switch, the schedule, the in-app theme cycle),
 * after the first `StatusBar` update has run: going dark → light left light
 * glyphs on paper. So on a scheme change Android re-asserts the style once the
 * reset has landed.
 */
export function AppStatusBar() {
  const scheme = useColorScheme();
  const style = scheme === "dark" ? "light" : "dark";

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const timer = setTimeout(() => StatusBar.setStyle(style), ANDROID_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [style]);

  return <StatusBar style={style} />;
}
