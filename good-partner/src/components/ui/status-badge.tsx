import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { resolveBadge, type BadgeStyle } from "@/utils/theme/visual-style";

type StatusBadgeProps = {
  /** The raw tag value, e.g. `easy` / `insightful` / `vulnerable`. */
  value?: string | null;
  /** The CMS-authored value → look map, from `config.badgeStyles`. */
  styles?: BadgeStyle[];
  className?: string;
};

/** Renders one CMS-styled tag. Nothing at all when there is no value. */
export function StatusBadge({ value, styles, className }: StatusBadgeProps) {
  const badge = resolveBadge(styles, value);
  if (!badge) return null;

  const text = (
    <ThemedText type="statusBadge" className={badge.textClass}>
      {badge.label}
    </ThemedText>
  );

  // `bare` is a naked word in the accent colour — no box to draw.
  if (!badge.containerClass) {
    return <View className={className}>{text}</View>;
  }

  return (
    <View className={cn("self-start", badge.containerClass, className)}>
      {text}
    </View>
  );
}
