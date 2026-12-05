import { useEffect, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSnapOnTouch } from "@/components/animation";
import { ThemedText } from "@/components/themed-text";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { ONB } from "./motion";

/**
 * The analysis on Results (the lab's `analysisR1`): a card holding a skeleton
 * of three lines while it is written, then two or three sentences. The text
 * rises in when it follows the skeleton on screen, and is at rest when it came
 * from the cache. It is announced to a screen reader once, when it is written.
 */
export function AnalysisBlock({
  status,
  text,
  loadingLabel,
  announce,
}: {
  status: "loading" | "ready" | "fallback";
  text: string;
  loadingLabel: string;
  announce: boolean;
}) {
  const loading = status === "loading" || text.length === 0;
  // Whether this card has shown its skeleton: only then does the text rise in.
  const [sawLoading, setSawLoading] = useState(loading);
  if (loading && !sawLoading) setSawLoading(true);

  // Announced when it is written on this card, not on every visit: Results is keyed, so a return through Back
  // remounts it with the cached text, which is read in its place in the focus order instead.
  useEffect(() => {
    if (!loading && announce && sawLoading) AccessibilityInfo.announceForAccessibility(text);
  }, [loading, announce, sawLoading, text]);

  return (
    <View className="min-h-[108px] rounded-[20px] bg-card p-[18px] dark:bg-card-dark">
      {loading ? (
        <View accessibilityState={{ busy: true }}>
          <SkeletonGroup label={loadingLabel} className="gap-[10px]">
            <Skeleton className="h-[14px] w-full" />
            <Skeleton className="h-[14px] w-[94%]" />
            <Skeleton className="h-[14px] w-[62%]" />
          </SkeletonGroup>
        </View>
      ) : (
        <AnalysisText key={text} text={text} rise={sawLoading} />
      )}
    </View>
  );
}

/** `ONB.analysisRise`: opacity and a rise, ease-out; Reduce Motion a fade. A touch-down lands it. */
function AnalysisText({ text, rise }: { text: string; rise: boolean }) {
  const reduced = useReduceMotion();
  const p = useSharedValue(rise ? 0 : 1);
  useSnapOnTouch([p]);
  useEffect(() => {
    if (!rise) return;
    p.set(
      withTiming(1, {
        duration: reduced ? Motion.reduce.fade : ONB.analysisRise.ms,
        easing: Motion.easing.out,
      }),
    );
  }, [rise, reduced, p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: reduced ? 0 : (1 - p.get()) * ONB.analysisRise.dy }],
  }));
  return (
    <Animated.View style={style}>
      <ThemedText type="body">{text}</ThemedText>
    </Animated.View>
  );
}
