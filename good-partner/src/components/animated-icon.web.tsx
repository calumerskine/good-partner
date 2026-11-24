import { useEffect } from "react";
import { markSplashGone } from "@/utils/splash";

/** No splash on the web: it is gone from the first frame. */
export function AnimatedSplashOverlay() {
  useEffect(() => markSplashGone(), []);
  return null;
}
