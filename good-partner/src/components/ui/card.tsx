import { View, type ViewProps } from "react-native";
import { cn } from "@/utils/cn";

type CardProps = ViewProps & {
  children: React.ReactNode;
  className?: string;
};

/**
 * A flat white card, radius 20 (the `sheet` radius), padding 18. A slab means
 * it presses, and a card does not, so there is no slab and no outline. It
 * replaces `Surface` and `cardClasses`.
 */
export function Card({ children, className, ...rest }: CardProps) {
  return (
    <View
      className={cn(
        "rounded-[20px] bg-card p-[18px] dark:bg-card-dark",
        className,
      )}
      {...rest}
    >
      {children}
    </View>
  );
}
