import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, Platform, useWindowDimensions, type View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Spacing } from "@/theme";

/**
 * The keyboard is up (iOS: about to be). The screens whose footer rides it keep their body's end in view while it
 * is, since the scroll view then no longer insets itself for the keyboard (`keyboardPlan`).
 */
export function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () => setShown(true));
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

/**
 * A footer that rides the keyboard (code review 10, finding 3): the code screen's number pad has no return key, so
 * its only submit must stay above it; the email screens' footers ride too. iOS only: Android resizes the window for
 * the keyboard, which already lifts the footer.
 */
export function KeyboardFooter({ children }: { children: ReactNode }) {
  return Platform.OS === "ios" ? <IosKeyboardFooter>{children}</IosKeyboardFooter> : children;
}

/**
 * Padded by as much as the keyboard covers of it, plus a gap. It follows Reanimated's keyboard height frame by frame,
 * on the keyboard's own curve. Reduce Motion: straight to its place as the keyboard is about to move, no ride.
 */
function IosKeyboardFooter({ children }: { children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const keyboard = useAnimatedKeyboard();
  const { height: windowHeight } = useWindowDimensions();
  const ref = useRef<View>(null);
  // The footer's bottom edge in the window: fixed, since the padding grows it upward. -1 until measured.
  const bottom = useSharedValue(-1);
  // Reduce Motion's keyboard height: its end height, set when the frame is about to change.
  const snapped = useSharedValue(0);

  useEffect(() => {
    if (!reduceMotion) return;
    const change = Keyboard.addListener("keyboardWillChangeFrame", (e) => snapped.set(Math.max(0, windowHeight - e.endCoordinates.screenY)));
    const hide = Keyboard.addListener("keyboardWillHide", () => snapped.set(0));
    return () => {
      change.remove();
      hide.remove();
    };
  }, [reduceMotion, windowHeight, snapped]);

  const style = useAnimatedStyle(() => {
    const height = reduceMotion ? snapped.get() : keyboard.height.get();
    const edge = bottom.get();
    if (edge < 0 || height <= 0) return { paddingBottom: 0 };
    return { paddingBottom: Math.max(0, Math.ceil(edge + Spacing.md - (windowHeight - height))) };
  });

  return (
    <Animated.View ref={ref} onLayout={() => ref.current?.measureInWindow((_x, y, _w, h) => bottom.set(y + h))} style={style}>
      {children}
    </Animated.View>
  );
}
