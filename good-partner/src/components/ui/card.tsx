import { View, type ViewProps } from "react-native";
import { OnNavyReset } from "@/components/ui/navy";
import { cn } from "@/utils/cn";

type CardProps = ViewProps & {
  children: React.ReactNode;
  className?: string;
};

/**
 * A flat white card, radius 20 (the `sheet` radius), padding 18. A slab means
 * it presses, and a card does not, so there is no slab and no outline. It
 * replaces `Surface` and `cardClasses`. It is a light surface wherever it
 * stands, so on a `NavyScreen` it ends the navy context for its children.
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
      <OnNavyReset>{children}</OnNavyReset>
    </View>
  );
}
