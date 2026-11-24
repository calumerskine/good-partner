import { useEffect, useState } from "react";
import { Dimensions } from "react-native";
import Animated, { Easing, Keyframe } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { markSplashGone } from "@/utils/splash";

const INITIAL_SCALE_FACTOR = Dimensions.get("screen").height / 90;
const DURATION = 600;

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);

  // Today's arrival waits for this (`useSplashGone`). The keyframe's callback
  // is the signal; the timer is a floor in case a skipped entering animation
  // never calls back, so the deal can never be held forever.
  useEffect(() => {
    if (!visible) {
      markSplashGone();
      return;
    }
    const timer = setTimeout(markSplashGone, DURATION);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  const splashKeyframe = new Keyframe({
    0: {
      transform: [{ scale: INITIAL_SCALE_FACTOR }],
      opacity: 1,
    },
    20: {
      opacity: 1,
    },
    70: {
      opacity: 0,
      easing: Easing.elastic(0.7),
    },
    100: {
      opacity: 0,
      transform: [{ scale: 1 }],
      easing: Easing.elastic(0.7),
    },
  });

  return (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        "worklet";
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      className="bg-canvas dark:bg-canvas-dark"
    />
  );
}
