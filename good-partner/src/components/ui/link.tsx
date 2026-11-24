import { Pressable } from "react-native";
import { cn } from "@/utils/cn";
import { ThemedText } from "../themed-text";
import { useOnNavy } from "./navy";

type LinkProps = {
  onPress: () => void;
  children: React.ReactNode;
  className?: string;
};

/**
 * A caption in the lavender text colour. On navy the lavender would not read,
 * so it takes the navy ink and an underline to stay a link.
 */
export function Link({ onPress, children, className }: LinkProps) {
  const onNavy = useOnNavy();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      hitSlop={{ top: 10, bottom: 10, left: 20, right: 20 }}
      className={cn("items-center active:opacity-60", className)}
    >
      <ThemedText
        type="caption"
        className={
          onNavy
            ? "text-navy-ink underline dark:text-navy-ink-dark"
            : "text-accent dark:text-accent-dark"
        }
      >
        {children}
      </ThemedText>
    </Pressable>
  );
}
