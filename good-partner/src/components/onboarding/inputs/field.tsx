import { useEffect, useRef } from "react";
import type { TextStyle } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { fadeAway, nudgeIn } from "@/components/animation";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";

/**
 * The one text-field box in the app, used by the quiz's text and number fields
 * and the sign-up fields: card shape, no slab, 2px border always.
 *
 * The border is the state — a neutral outline at rest, danger when there is an
 * error to show (the message goes under it, see `FieldError`). Focus is the
 * lavender `FieldFocusRing` drawn over the border, so it can fade. Because the
 * width never changes, nothing shifts when the state does. Error wins over
 * focus: a field you are still typing in keeps saying what is wrong until it
 * is fixed.
 *
 * 12 + 24 + 12 + the 4px of border = the 52px minimum, which lines a field up
 * with the 56px CTA under it. `face` is the one per-field difference: the
 * number field wants tabular figures.
 */
export function fieldClasses(state: { error?: boolean }, face?: string) {
  return cn(
    "min-h-[52px] rounded-card border-[2px] bg-card px-[14px] py-[12px] dark:bg-card-dark",
    "font-gabarito text-[16px] leading-[24px] text-content dark:text-content-dark",
    state.error
      ? "border-danger dark:border-danger-dark"
      : "border-card-ledge dark:border-card-ledge-dark",
    face,
  );
}

/**
 * `field-focus`: the field's border turns lavender over `dur-fast`, ease-out,
 * on focus, and back on blur. No lift, no scale. Drawn as a ring over the
 * field's own border (put it after the `TextInput`, inside a wrapper the size
 * of the field). `field-error` wins: an error takes the ring away at once, and
 * clearing it while focused brings it back at once. Reduce Motion: Snap.
 * `className` reshapes the ring for a field that is not card-shaped (the note
 * card's corners).
 */
export function FieldFocusRing({
  focused,
  error,
  className,
}: {
  focused: boolean;
  error: boolean;
  className?: string;
}) {
  const reduceMotion = useReduceMotion();
  const on = focused && !error;
  const ring = useSharedValue(on ? 1 : 0);
  const hadError = useRef(error);
  useEffect(() => {
    const errorChanged = hadError.current !== error;
    hadError.current = error;
    cancelAnimation(ring);
    if (reduceMotion || errorChanged) {
      ring.set(on ? 1 : 0);
      return;
    }
    ring.set(withTiming(on ? 1 : 0, { duration: Motion.duration.fast, easing: Motion.easing.out }));
  }, [on, error, reduceMotion, ring]);
  const style = useAnimatedStyle(() => ({ opacity: ring.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      className={cn(
        "absolute inset-0 rounded-card border-[2px] border-action-face dark:border-action-face-dark",
        className,
      )}
      style={style}
    />
  );
}

/**
 * The field's inset, as a style rather than classes. On Android a `TextInput`
 * brings its own default padding and the `px-` / `py-` classes did not win
 * against it (the text sat flush with the border); an explicit style does, and
 * it is the same 14 / 12 as the classes, so iOS is unchanged.
 * `includeFontPadding: false` drops the extra ascender space Android adds
 * above the text, so a single line centres in the box. Pass it as `style` on
 * every `TextInput` that wears `fieldClasses`.
 */
export const fieldInputStyle: TextStyle = {
  paddingHorizontal: 14,
  paddingVertical: 12,
  includeFontPadding: false,
};

/** Single-line fields also centre their text vertically on Android. */
export const fieldInputStyleSingle: TextStyle = {
  ...fieldInputStyle,
  textAlignVertical: "center",
};

/**
 * The message under a field in error (`field-error`): a warning glyph and
 * danger text, so colour is never the only cue. It rises 8px into place over
 * `dur-base` and fades out over `dur-fast` when the next keystroke clears it.
 * No shake, no flash. The submit that raised it announces it and fires `warn`;
 * Android also hears it through the live region. Nothing at all without one.
 */
export function FieldError({ message }: { message?: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  if (!message) return null;
  return (
    <Animated.View
      entering={nudgeIn}
      exiting={fadeAway}
      accessibilityLiveRegion="polite"
      className="mt-[4px] flex-row items-center gap-[4px]"
    >
      <Icon name="warn" size={14} color={Colors[scheme].danger} />
      <ThemedText type="caption" role="alert" className="shrink text-danger dark:text-danger-dark">
        {message}
      </ThemedText>
    </Animated.View>
  );
}
