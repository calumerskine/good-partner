import { useEffect, useRef, type ReactNode } from "react";
import { BackHandler, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { HUD_ROW } from "@/components/stage/stage";
import { IconButton } from "@/components/ui/icon-button";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { PAYWALL } from "./motion";

/** The footer's floor where there is no home indicator, as `FullScreenFrame`'s. */
const FOOTER_FLOOR = 22;

/**
 * The soft offer's layer (13 §4.4, round 3 §5): a scrim over a dimmed Today and a panel that rises from below and
 * slides back down onto it. The host mounts it bare, so this draws the scrim, the panel and both motions, and calls
 * `onLeft` only after its exit has played (`leaving`). The scrim takes no press: the offer closes by its close icon,
 * its dismiss link or Android's back. Two cues each way (architecture §8.6):
 * - in, `sheet-open`: the panel rises on `spring.glide`; the scrim fades in over `duration.base`, ease-out;
 * - out, `sheet-dismiss`: both leave over `duration.sheetOut`, ease-in.
 * Reduce Motion: the panel and scrim fade over `reduce.fade`, no slide (the `Sheet`'s own form).
 * The host already counts it modal (`useModalOverlay`), so Today leaves the screen reader under it.
 */
export function OverLayer({
  leaving,
  onLeft,
  onClose,
  closeLabel,
  closeDisabled,
  footer,
  sheet,
  children,
}: {
  leaving: boolean;
  onLeft(): void;
  onClose(): void;
  closeLabel: string;
  closeDisabled: boolean;
  footer: ReactNode;
  /** Drawn over the whole layer (the other options sheet). */
  sheet?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const panel = useSharedValue(0);
  const scrim = useSharedValue(0);

  const leftRef = useRef(onLeft);
  const closeRef = useRef(onClose);
  useEffect(() => {
    leftRef.current = onLeft;
    closeRef.current = onClose;
  });

  useEffect(() => {
    const left = () => leftRef.current();
    const done = (finished?: boolean) => {
      "worklet";
      if (finished) scheduleOnRN(left);
    };
    if (!leaving) {
      if (reduceMotion) {
        panel.set(1);
        scrim.set(withTiming(1, { duration: PAYWALL.over.reduceMs }));
      } else {
        panel.set(withSpring(1, Motion.spring.glide));
        scrim.set(withTiming(1, { duration: PAYWALL.over.scrimInMs, easing: Motion.easing.out }));
      }
      return;
    }
    const ms = reduceMotion ? PAYWALL.over.reduceMs : PAYWALL.over.outMs;
    if (!reduceMotion) panel.set(withTiming(0, { duration: ms, easing: Motion.easing.in }));
    scrim.set(withTiming(0, { duration: ms, easing: Motion.easing.in }, done));
  }, [leaving, reduceMotion, panel, scrim]);

  // Android's back is the close icon. Registered after the host's swallow (a layout effect), so it wins; a sheet
  // opened over the layer registers later still and wins over this.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion ? scrim.get() : 1,
    transform: [{ translateY: (1 - panel.get()) * height }],
  }));

  return (
    <View pointerEvents={leaving ? "none" : "box-none"} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, scrimStyle]}>
        <View className="flex-1 bg-scrim dark:bg-scrim-dark" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        className="absolute bottom-0 left-0 right-0 rounded-t-[28px] bg-canvas dark:bg-canvas-dark"
        style={[{ top: insets.top + PAYWALL.overTopGap }, panelStyle]}
      >
        <View className="justify-center px-[16px]" style={{ height: HUD_ROW }}>
          <View className="self-start">
            <IconButton name="x" onPress={onClose} accessibilityLabel={closeLabel} disabled={closeDisabled} />
          </View>
        </View>
        <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6">
          {children}
        </ScrollView>
        <View className="px-5 pt-3.5" style={{ paddingBottom: Math.max(insets.bottom, FOOTER_FLOOR) }}>
          {footer}
        </View>
      </Animated.View>
      {sheet}
    </View>
  );
}
