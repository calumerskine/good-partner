import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import { cn } from "@/utils/cn";
import { Icon, type IconName } from "./icon";
import { Ledge } from "./ledge";
import { useOnNavy } from "./navy";

type IconButtonProps = {
  name: IconName;
  onPress: () => void;
  /** Required: an icon alone says nothing to a screen reader. */
  accessibilityLabel: string;
  /** On the navy ground: the `navy-2` face and the `navy-ink` glyph. Defaults
   *  to whether the button sits inside a `NavyCard` or `NavyScreen`. */
  onNavy?: boolean;
  /** Takes no press, fades, and is announced disabled. */
  disabled?: boolean;
};

/**
 * Back and close. A 40px disc on a 4px slab; `Ledge` grows the hit area to the
 * 44pt minimum around it.
 */
export function IconButton({
  name,
  onPress,
  accessibilityLabel,
  onNavy: onNavyProp,
  disabled = false,
}: IconButtonProps) {
  const onNavyContext = useOnNavy();
  const onNavy = onNavyProp ?? onNavyContext;
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const color = onNavy ? Colors[scheme].navyInk : Families.neutral[scheme].on;

  return (
    <Ledge
      family="neutral"
      tone="solid"
      depth="sm"
      radius="pill"
      onPress={onPress}
      disabled={disabled}
      onNavy={onNavy}
      accessibilityLabel={accessibilityLabel}
      // `self-start`: the piece is a Pressable, which a column parent would
      // otherwise stretch to full width. `fit`: a self-aligned piece with the
      // face's grow is blown up to the height on offer (see `Ledge`).
      className="self-start"
      fit
      faceClassName={cn(
        "h-[40px] w-[40px] items-center justify-center",
        onNavy &&
          "border-navy-track bg-navy-2 dark:border-navy-track-dark dark:bg-navy-2-dark",
      )}
      slabClassName={
        onNavy ? "bg-navy-track dark:bg-navy-track-dark" : undefined
      }
    >
      <Icon name={name} size={22} color={color} />
    </Ledge>
  );
}
