import { View, type ViewProps } from "react-native";
import { cn } from "@/utils/cn";

type SurfaceProps = ViewProps & {
  children: React.ReactNode;
  className?: string;
  /** Stronger ink border for best-match / selected cards. */
  emphasized?: boolean;
};

/**
 * A boxed card: hairline border, near-square corners, no shadow.
 *
 * The drop shadow is gone on purpose. A shadow implies the card is floating
 * above a surface; this system reads as ink on paper, where the only thing
 * separating one block from another is a rule.
 */
export function Surface({
  children,
  className,
  emphasized = false,
  ...rest
}: SurfaceProps) {
  return (
    <View
      className={cn(
        "rounded-card p-5 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark",
        emphasized && "border-content dark:border-content-dark",
        className,
      )}
      {...rest}
    >
      {children}
    </View>
  );
}
