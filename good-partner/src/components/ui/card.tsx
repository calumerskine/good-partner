import { View, type ViewProps } from "react-native";
import { OnNavyReset, useOnNavy } from "@/components/ui/navy";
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
  // Read before `OnNavyReset` below ends the context.
  const onNavy = useOnNavy();
  return (
    <View
      className={cn(
        "rounded-[20px]",
        // On the navy ground, dark `card` (#191D2D) is darker than the ground
        // and reads as a hole, so the card is lifted to `navy-2` with a
        // `navy-track` outline. The border is transparent in light and the
        // padding is 2px less, so light is pixel-identical.
        onNavy
          ? "border-[2px] border-transparent bg-card p-[16px] dark:border-navy-track-dark dark:bg-navy-2-dark"
          : "bg-card p-[18px] dark:bg-card-dark",
        className,
      )}
      {...rest}
    >
      <OnNavyReset>{children}</OnNavyReset>
    </View>
  );
}
