import { Pressable, View } from "react-native";
import { cn } from "@/utils/cn";
import { ThemedText } from "../themed-text";

type PillProps = {
  children: React.ReactNode;
  icon?: React.ReactNode;
  /** Makes the pill tappable. Omit for a plain badge. */
  onPress?: () => void;
  selected?: boolean;
  className?: string;
  textClassName?: string;
};

const base =
  "flex-row items-center gap-1.5 rounded-pill px-3.5 py-2 border border-border dark:border-border-dark";

export function Pill({
  children,
  icon,
  onPress,
  selected = false,
  className,
  textClassName,
}: PillProps) {
  const content = (
    <>
      {icon}
      <ThemedText
        type="labelSans"
        className={cn(
          "text-content-muted dark:text-content-muted-dark",
          // Tracks the ink fill, which inverts between schemes.
          selected && "text-canvas dark:text-canvas-dark",
          textClassName,
        )}
      >
        {children}
      </ThemedText>
    </>
  );

  const classes = cn(
    base,
    selected &&
      "bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark",
    className,
  );

  if (!onPress) return <View className={classes}>{content}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(classes, "active:opacity-70")}
    >
      {content}
    </Pressable>
  );
}
