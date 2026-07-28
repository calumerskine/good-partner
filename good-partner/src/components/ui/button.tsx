import { ActivityIndicator, Pressable, View } from "react-native";
import { cn } from "@/utils/cn";
import { TokenHex } from "@/constants/theme";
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

const baseButtonClasses =
  "w-full min-h-[48px] rounded-2xl flex-row items-center justify-center gap-2 disabled:opacity-50";

const variantStructural: Record<string, string> = {
  filled: "",
  outline: "bg-transparent border",
  text: "bg-transparent",
};

const containerStyles: Record<string, Record<string, string>> = {
  primary: {
    filled:
      "bg-button-primary-fill dark:bg-button-primary-fill-dark active:opacity-80",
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

const loaderColors: Record<string, Record<string, string>> = {
  primary: { filled: "", outline: "#57534E", text: "#57534E" },
  destructive: { filled: "#FFFFFF", outline: "#EF4444", text: "#EF4444" },
  neutral: { filled: "#1C1917", outline: "#57534E", text: "#57534E" },
};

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
  // a white spinner on the light dark-mode button is invisible.
  const loaderColor = hasLogo
    ? scheme === "dark"
      ? TokenHex.dark.content
      : TokenHex.light.content
    : loaderColors[intent][variant] ||
      (scheme === "dark"
        ? TokenHex.dark.buttonPrimaryText
        : TokenHex.light.buttonPrimaryText);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      className={cn(
        baseButtonClasses,
        variantStructural[variant],
        containerClasses,
        className,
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
  );
}
