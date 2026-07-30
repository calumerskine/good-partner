import { ActivityIndicator, Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { cn } from "@/utils/cn";
import { Motion } from "@/constants/motion";
import { Colors } from "@/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { ThemedText } from "../themed-text";

type Variant = "filled" | "outline" | "text";
type Intent = "primary" | "destructive" | "neutral";

type ButtonProps = {
  children: React.ReactNode;
  onPress: () => void;
  className?: string;
  /**
   * Extra classes for the label. Exists for Google's brand guidelines, which
   * want the label in title case rather than the app's uppercase button style.
   */
  textClassName?: string;
  variant?: Variant;
  intent?: Intent;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
};

/**
 * Near-square, and taller than the usual 48 — this is the one filled shape on
 * an otherwise unboxed page, so it has to carry weight. Exported because
 * Apple's own sign-in button is a native component that cannot take a class
 * and still has to match the stack it sits in.
 */
export const ButtonHeight = 56;

const baseButtonClasses =
  "w-full min-h-[56px] rounded-sm flex-row items-center justify-center gap-2";

/**
 * Press feedback lives here, not per intent, because it is the same gesture
 * whatever the button means. A filled button gets the scale alone — a solid
 * ink block that dims on touch reads as disabled, not as pressed — and the
 * unfilled variants dim, because a 2% scale on a hairline outline is invisible.
 *
 * It used to be a per-intent `active:bg-…/10` tint, which had no dark half:
 * ink at 10% over the dark canvas is nothing, so half the app's buttons had no
 * press state in dark mode at all.
 */
const variantStructural: Record<Variant, string> = {
  filled: "",
  outline: "bg-transparent border active:opacity-60",
  text: "bg-transparent active:opacity-60",
};

const containerStyles: Record<Intent, Record<Variant, string>> = {
  primary: {
    filled: "bg-button-primary-fill dark:bg-button-primary-fill-dark",
    outline: "border-button-primary-fill dark:border-button-primary-fill-dark",
    text: "",
  },
  destructive: {
    filled: "bg-button-destructive-fill",
    outline:
      "border-button-destructive-outline dark:border-button-destructive-outline-dark",
    text: "",
  },
  neutral: {
    filled: "bg-button-neutral-fill dark:bg-button-neutral-fill-dark",
    outline:
      "border-button-neutral-outline dark:border-button-neutral-outline-dark",
    text: "",
  },
};

const textStyles: Record<Intent, Record<Variant, string>> = {
  primary: {
    filled: "text-button-primary-text dark:text-button-primary-text-dark",
    outline: "text-button-primary-fill dark:text-button-primary-fill-dark",
    text: "text-button-primary-fill dark:text-button-primary-fill-dark",
  },
  destructive: {
    filled: "text-button-destructive-text",
    // Without the dark pair this is #DC2626 on the dark canvas — 3.1:1.
    outline:
      "text-button-destructive-outline dark:text-button-destructive-outline-dark",
    text: "text-button-destructive-outline dark:text-button-destructive-outline-dark",
  },
  neutral: {
    filled: "text-button-neutral-text dark:text-button-neutral-text-dark",
    outline: "text-button-neutral-text dark:text-button-neutral-text-dark",
    text: "text-button-neutral-text dark:text-button-neutral-text-dark",
  },
};

export function Button({
  children,
  onPress,
  className,
  textClassName,
  variant = "filled",
  intent = "primary",
  disabled = false,
  loading = false,
  icon,
  iconPosition = "left",
}: ButtonProps) {
  const scheme = useColorScheme();
  const isDisabled = disabled || loading;

  // The primary fill inverts between schemes, so its spinner has to follow —
  // a white spinner on the light dark-mode button is invisible. Every other
  // spinner matches the label it replaces; it used to be `contentMuted` on an
  // outline button whose label is full ink.
  const c = Colors[scheme === "dark" ? "dark" : "light"];
  const loaderColor =
    intent === "destructive"
      ? variant === "filled"
        ? "#FFFFFF"
        : c.danger
      : variant === "filled" && intent === "primary"
        ? c.buttonPrimaryText
        : c.content;

  // The scale half of the press (see `variantStructural` for the rest), on the
  // shared Motion presets.
  const press = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.value * 0.02 }],
  }));
  // Not wrapped in useCallback: passing `press` as a dependency makes the
  // React Compiler treat it as frozen, and a shared value exists to be written.
  const setPressed = (to: number, duration: number) => {
    press.value = withTiming(to, { duration, easing: Motion.easing.standard });
  };

  return (
    <Animated.View style={pressStyle} className={cn("w-full", className)}>
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(1, Motion.duration.fast)}
      onPressOut={() => setPressed(0, Motion.duration.base)}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      className={cn(
        baseButtonClasses,
        variantStructural[variant],
        containerStyles[intent][variant],
        // Applied as a plain class, not `disabled:opacity-50`: the pseudo-class
        // reads a `disabled` *prop*, and a button that is only `loading` sets
        // that prop too — which faded the spinner along with everything else.
        disabled && "opacity-50",
      )}
    >
      <View
        className={cn(
          "flex-row items-center justify-center gap-2",
          loading && "opacity-0",
        )}
        accessibilityElementsHidden={loading}
      >
        {icon && iconPosition === "left" && icon}
        <ThemedText
          type="button"
          className={cn(
            "text-center",
            textStyles[intent][variant],
            textClassName,
          )}
        >
          {children}
        </ThemedText>
        {icon && iconPosition === "right" && icon}
      </View>
      {loading && (
        <View
          className="absolute inset-0 items-center justify-center"
          accessibilityLiveRegion="polite"
          accessibilityLabel="Loading"
        >
          <ActivityIndicator color={loaderColor} />
        </View>
      )}
    </Pressable>
    </Animated.View>
  );
}
