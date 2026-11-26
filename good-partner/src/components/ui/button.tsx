import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Depth, Families, Radii } from "@/theme";
import { cn } from "@/utils/cn";
import { haptics } from "@/utils/haptics";
import { FAMILY, type FamilyName } from "@/utils/theme/family";
import { ThemedText } from "../themed-text";
import { Ledge } from "./ledge";
import { useOnNavy } from "./navy";
import { Spinner } from "./spinner";

type Variant = "filled" | "outline" | "text";
type Intent = "primary" | "success" | "destructive" | "neutral";

type ButtonProps = {
  children: React.ReactNode;
  onPress: () => void;
  className?: string;
  variant?: Variant;
  intent?: Intent;
  /** Half opacity, no travel, no haptic, no press. */
  disabled?: boolean;
  /** Half opacity, but still travels and fires `onPress`: the press runs
   *  validation that explains itself. No haptic on the press frame. */
  dimmed?: boolean;
  /** Catalogue `button-loading`: presses are ignored, and the label gives way
   *  to a spinner once the request has outlasted `Motion.delay.spinner`. */
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  /** Fires on press-in. A commit that changes the record is `press`. */
  haptic?: "tap" | "press" | "none";
  /** The label cross-fades when this changes (the HUD's footer, keyed on its
   *  label): the old one out, the new one in, over `labelFadeMs`. Only the
   *  look: the press is the new label's from the frame it changes. */
  labelKey?: string;
  /** Default `Motion.duration.fast`. */
  labelFadeMs?: number;
};

/**
 * Full width, 56px, 24px corners (spec §1.2). Exported because Apple's own
 * sign-in button is a native component that cannot take a class and still has
 * to match the stack it sits in.
 */
export const ButtonHeight = 56;

/** A filled button's family. */
const FILLED_FAMILY: Record<Intent, FamilyName> = {
  primary: "action",
  success: "done",
  destructive: "destructive",
  neutral: "neutral",
};

/**
 * The family whose ink an outline or text button's label is drawn in. The
 * reference draws both in the content ink, so the two intents that have no
 * colour of their own (`primary`, `neutral`) read as ink; `success` and
 * `destructive` carry their meaning into the label.
 */
const INK_FAMILY: Record<Intent, FamilyName> = {
  primary: "neutral",
  success: "done",
  destructive: "destructive",
  neutral: "neutral",
};

export function Button({
  children,
  onPress,
  className,
  variant = "filled",
  intent = "primary",
  disabled = false,
  dimmed = false,
  loading = false,
  icon,
  iconPosition = "left",
  haptic = "tap",
  labelKey,
  labelFadeMs = Motion.duration.fast,
}: ButtonProps) {
  const scheme = useColorScheme();
  const onNavy = useOnNavy();

  // A request that finishes inside `delay.spinner` never shows a spinner, so a
  // fast write does not flicker. The timer lives in an effect; its cleanup
  // also resets, so the next load starts from the label.
  const [spinnerReady, setSpinnerReady] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSpinnerReady(true), Motion.delay.spinner);
    return () => {
      clearTimeout(timer);
      setSpinnerReady(false);
    };
  }, [loading]);
  const spinner = loading && spinnerReady;

  const filled = variant === "filled";
  const familyName = filled ? FILLED_FAMILY[intent] : INK_FAMILY[intent];
  const family = FAMILY[familyName];
  const roles = Families[familyName][scheme === "dark" ? "dark" : "light"];
  // An outline or text button has no face of its own, so on navy its ink
  // (navy on navy) gives way to the navy ink.
  const onNavyInk = !filled && onNavy;
  const labelClass = filled
    ? family.onText
    : onNavyInk
      ? "text-navy-ink dark:text-navy-ink-dark"
      : family.inkText;
  const spinnerColor = filled
    ? roles.on
    : onNavyInk
      ? Colors[scheme === "dark" ? "dark" : "light"].navyInk
      : roles.ink;

  // Never undefined while loading: `Ledge` remounts its children when
  // `onPress` appears or disappears, which would restart the spinner.
  const handlePress = () => {
    if (loading) return;
    onPress();
  };

  const content = (
    <ButtonContent
      icon={icon}
      iconPosition={iconPosition}
      labelClass={labelClass}
      spinner={spinner}
      spinnerColor={spinnerColor}
      labelKey={labelKey}
      labelFadeMs={labelFadeMs}
    >
      {children}
    </ButtonContent>
  );

  if (filled) {
    return (
      <Ledge
        family={FILLED_FAMILY[intent]}
        tone="solid"
        radius="button"
        depth="control"
        onPress={handlePress}
        // Loading holds the face at rest like `disabled`, but is not dimmed.
        disabled={disabled || loading}
        dimmed={dimmed}
        faded={disabled || dimmed}
        haptic={haptic}
        className={cn("w-full", className)}
        faceClassName="min-h-[56px] items-center justify-center px-[16px] py-[14px]"
      >
        {content}
      </Ledge>
    );
  }

  const inert = disabled || loading;
  const faded = disabled || dimmed;
  return (
    <Pressable
      onPress={handlePress}
      onPressIn={() => {
        if (inert || dimmed || haptic === "none") return;
        haptics[haptic]();
      }}
      disabled={inert}
      accessibilityRole="button"
      accessibilityState={{ disabled: inert }}
      needsOffscreenAlphaCompositing={faded}
      className={cn(
        "w-full items-center justify-center px-[16px]",
        variant === "outline"
          ? cn(
              "min-h-[56px] border-2",
              onNavy
                ? "border-navy-track dark:border-navy-track-dark"
                : "border-card-ledge dark:border-card-ledge-dark",
            )
          : "min-h-[44px]",
        faded && "opacity-50",
        !inert && "active:opacity-60",
        className,
      )}
      // The outline sits as high as a filled button's face plus its slab, so a
      // stack of the two keeps its rhythm.
      style={
        variant === "outline"
          ? { borderRadius: Radii.button, marginBottom: Depth.control }
          : undefined
      }
    >
      {content}
    </Pressable>
  );
}

function ButtonContent({
  children,
  icon,
  iconPosition,
  labelClass,
  spinner,
  spinnerColor,
  labelKey,
  labelFadeMs,
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
  iconPosition: "left" | "right";
  labelClass: string;
  spinner: boolean;
  spinnerColor: string;
  labelKey?: string;
  labelFadeMs: number;
}) {
  const chrome = useChrome();
  return (
    <View className="max-w-full items-center justify-center">
      {/* Stays laid out under the spinner, so the button never resizes. */}
      <View
        className={cn(
          "max-w-full flex-row items-center justify-center gap-[8px]",
          spinner && "opacity-0",
        )}
        accessibilityElementsHidden={spinner}
        importantForAccessibility={spinner ? "no-hide-descendants" : "auto"}
      >
        {icon && iconPosition === "left" ? icon : null}
        {labelKey === undefined ? (
          <ThemedText type="button" className={cn("shrink text-center", labelClass)}>
            {children}
          </ThemedText>
        ) : (
          // A new key mounts a new label: it fades in while the old one fades
          // out where it was. Not on the button's own mount or unmount. Reduce
          // Motion: the system setting skips both, a swap.
          <LayoutAnimationConfig skipEntering skipExiting>
            <Animated.View
              key={labelKey}
              entering={FadeIn.duration(labelFadeMs)}
              exiting={FadeOut.duration(labelFadeMs)}
              className="shrink"
            >
              <ThemedText type="button" className={cn("text-center", labelClass)}>
                {children}
              </ThemedText>
            </Animated.View>
          </LayoutAnimationConfig>
        )}
        {icon && iconPosition === "right" ? icon : null}
      </View>
      {spinner ? (
        <Animated.View
          entering={FadeIn.duration(Motion.duration.fast)}
          className="absolute inset-0 items-center justify-center"
          accessibilityLiveRegion="polite"
          accessibilityLabel={chrome.loading}
        >
          <Spinner color={spinnerColor} />
        </Animated.View>
      ) : null}
    </View>
  );
}
