import { Platform, StyleSheet, View, type ViewProps } from "react-native";
import { cn } from "@/utils/cn";

type SurfaceProps = ViewProps & {
  children: React.ReactNode;
  className?: string;
  /** Stronger primary-tint border for best-match / selected cards. */
  emphasized?: boolean;
  /** Drop the lift — for cards that sit inside another surface. */
  flat?: boolean;
};

/**
 * shadow-xs: the card is separated by its border, not by a drop shadow. Just
 * enough lift to sit above the canvas. NativeWind can't express the platform
 * shadow pair, so it lives here as a style — one place, every card.
 */
const styles = StyleSheet.create({
  lift: Platform.select({
    ios: {
      shadowColor: "#1C1917",
      shadowOpacity: 0.04,
      shadowRadius: 3,
      shadowOffset: { width: 0, height: 1 },
    },
    android: { elevation: 1 },
    default: {},
  })!,
});

export function Surface({
  children,
  className,
  emphasized = false,
  flat = false,
  style,
  ...rest
}: SurfaceProps) {
  return (
    <View
      className={cn(
        "rounded-2xl p-5 bg-surface dark:bg-surface-dark border border-border/80 dark:border-border-dark",
        emphasized && "border-primary dark:border-primary-dark",
        className,
      )}
      style={[flat ? null : styles.lift, style]}
      {...rest}
    >
      {children}
    </View>
  );
}
