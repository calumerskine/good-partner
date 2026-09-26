import { View, type ViewProps } from "react-native";
import { cn } from "@/utils/cn";
import { cardClasses } from "./card";

type SurfaceProps = ViewProps & {
  children: React.ReactNode;
  className?: string;
  /** Accent border for best-match / selected cards. */
  emphasized?: boolean;
};

/**
 * A boxed card for comparing several things as discrete objects — the same
 * box as a selection card (`cardClasses`), with no shadow.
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
        cardClasses(emphasized),
        className,
      )}
      {...rest}
    >
      {children}
    </View>
  );
}
