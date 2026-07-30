import { Pressable } from "react-native";
import { cn } from "@/utils/cn";
import { ThemedText } from "../themed-text";

type LinkProps = {
  onPress: () => void;
  children: React.ReactNode;
  className?: string;
};

export function Link({ onPress, children, className }: LinkProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      hitSlop={{ top: 10, bottom: 10, left: 20, right: 20 }}
      className={cn("items-center", className)}
    >
      <ThemedText
        type="captionSans"
        className="underline text-content-muted dark:text-content-muted-dark"
      >
        {children}
      </ThemedText>
    </Pressable>
  );
}
