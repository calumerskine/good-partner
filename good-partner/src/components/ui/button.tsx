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

type ButtonProps = {
  children: React.ReactNode;
  onPress: () => void;
  className?: string;
  variant?: "filled" | "outline" | "text";
  intent?: "primary" | "destructive" | "neutral";
  logo?: "apple" | "google";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
};

// Near-square, and taller than the usual 48 — this is the one filled shape on
// an otherwise unboxed page, so it has to carry weight.
const baseButtonClasses =
  "w-full min-h-[56px] rounded-sm flex-row items-center justify-center gap-2 disabled:opacity-50";

const variantStructural: Record<string, string> = {
  filled: "",
  outline: "bg-transparent border",
  text: "bg-transparent",
};

const containerStyles: Record<string, Record<string, string>> = {
  primary: {
    // No active:opacity here — the press is the scale below. A solid ink block
    // that dims on touch reads as disabled, not as pressed.
    filled: "bg-button-primary-fill dark:bg-button-primary-fill-dark",
    outline:
      "border-button-primary-fill dark:border-button-primary-fill-dark active:bg-button-primary-fill/10",
    text: "active:opacity-60",
  },
  destructive: {
    filled: "bg-button-destructive-fill active:opacity-80",
    outline:
      "border-button-destructive-outline dark:border-button-destructive-outline-dark active:bg-button-destructive-fill/10",
    text: "active:opacity-60",
  },
  neutral: {
    filled:
      "bg-button-neutral-fill dark:bg-button-neutral-fill-dark active:opacity-80",
    outline:
      "border-button-neutral-outline dark:border-button-neutral-outline-dark active:bg-button-neutral-fill/50",
    text: "active:opacity-60",
  },
};

// Apple's button is Apple's own native component (see ui/apple-button.tsx).
const logoContainerStyles: Record<string, Record<string, string>> = {
  google: {
    outline:
      "bg-transparent border border-border dark:border-border-dark active:bg-canvas-subtle dark:active:bg-canvas-subtle-dark",
  },
};

const textStyles: Record<string, Record<string, string>> = {
  primary: {
    filled: "text-button-primary-text dark:text-button-primary-text-dark",
    outline:
      "text-button-primary-fill dark:text-button-primary-fill-dark",
    text: "text-button-primary-fill dark:text-button-primary-fill-dark",
  },
  destructive: {
    filled: "text-button-destructive-text",
    outline: "text-button-destructive-outline",
    text: "text-button-destructive-outline",
  },
  neutral: {
    filled:
      "text-button-neutral-text dark:text-button-neutral-text-dark",
    outline:
      "text-button-neutral-text dark:text-button-neutral-text-dark",
    text: "text-button-neutral-text dark:text-button-neutral-text-dark",
  },
};

// Google's branding guidelines want the label in title case, not the app's
// uppercase button style.
const logoTextStyles: Record<string, Record<string, string>> = {
  google: {
    outline: "text-content dark:text-content-dark normal-case",
  },
};

const DESTRUCTIVE = "#EF4444";

export function Button({
  children,
  onPress,
  className,
  variant = "filled",
  intent = "primary",
  logo,
  disabled = false,
  loading = false,
  icon,
  iconPosition = "left",
}: ButtonProps) {
  const scheme = useColorScheme();
  const isDisabled = disabled || loading;
  const hasLogo = !!logo;

  const containerClasses = hasLogo
    ? logoContainerStyles[logo]?.[variant] ?? ""
    : containerStyles[intent][variant];

  const textColorClass = hasLogo
    ? logoTextStyles[logo]?.[variant] ??
      "text-content dark:text-content-dark"
    : textStyles[intent][variant];

  // The primary fill inverts between schemes, so its spinner has to follow —
  // a white spinner on the light dark-mode button is invisible. Everything
  // that sits on the canvas (outline, text, logo) uses a canvas-legible ink.
  const c = Colors[scheme === "dark" ? "dark" : "light"];
  const loaderColor =
    intent === "destructive"
      ? variant === "filled"
        ? "#FFFFFF"
        : DESTRUCTIVE
      : !hasLogo && variant === "filled" && intent === "primary"
        ? c.buttonPrimaryText
        : hasLogo
          ? c.content
          : c.contentMuted;

  // Press feedback is a scale, not an opacity fade: a solid ink block that
  // dims reads as disabled. Uses the shared Motion presets.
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
        containerClasses,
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
          className={cn("text-center", textColorClass)}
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
