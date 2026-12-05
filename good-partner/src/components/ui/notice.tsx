import { useEffect } from "react";
import { AccessibilityInfo, Platform, View } from "react-native";
import Animated, { withTiming, type EntryExitAnimationFunction } from "react-native-reanimated";
import { fadeAway } from "@/components/animation";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { PartsMotion } from "./motion";

export type NoticeProps = { text: string };

/** It rises 12 and fades in over 250, ease-out (the lab's `.notice`). Reduce Motion: Reanimated lands it at once. */
const riseIn: EntryExitAnimationFunction = () => {
  "worklet";
  const timing = { duration: PartsMotion.notice.ms, easing: Motion.easing.out };
  return {
    initialValues: { opacity: 0, transform: [{ translateY: PartsMotion.notice.rise }] },
    animations: {
      opacity: withTiming(1, timing),
      transform: [{ translateY: withTiming(0, timing) }],
    },
  };
};

/**
 * A line that answers what the user just did, in place (the lab's
 * `noticeR1`): Ledge has no floating toast. It arrives each time its text
 * changes and leaves over `duration.fast`. A failure is `InlineNotice`'s.
 */
export function Notice({ text }: NoticeProps) {
  // iOS has no live region, so it is told; Android reads the live region once on its own.
  useEffect(() => {
    if (text && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
  if (!text) return null;
  return (
    <View className="items-center" accessibilityLiveRegion="polite">
      <Animated.View
        key={text}
        entering={riseIn}
        exiting={fadeAway}
        className="rounded-[14px] bg-accent-soft px-[14px] py-[8px] dark:bg-accent-soft-dark"
      >
        <ThemedText type="meta" className="text-center text-accent dark:text-accent-dark">
          {text}
        </ThemedText>
      </Animated.View>
    </View>
  );
}
