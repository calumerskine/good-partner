import { View } from "react-native";
import { cn } from "@/utils/cn";

/**
 * A block in `canvas-subtle`, shaped by the caller like the thing it stands
 * in for. Static for now: the pulse (`skeleton-pulse`) lands with the motion
 * pass. Hidden from the screen reader; the screen announces its own loading.
 */
export function Skeleton({ className }: { className: string }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn(
        "rounded-[12px] bg-canvas-subtle dark:bg-canvas-subtle-dark",
        className,
      )}
    />
  );
}
