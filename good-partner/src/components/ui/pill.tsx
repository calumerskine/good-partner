import Animated from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { Ledge } from "./ledge";
import { useMarkerPop } from "./select-mark";

type PillProps = {
  children: React.ReactNode;
  icon?: React.ReactNode;
  /** Makes the pill tappable. Omit for a plain badge — and keep it one or the
   *  other: `Ledge` remounts its children when `onPress` comes or goes. */
  onPress?: () => void;
  selected?: boolean;
  className?: string;
  textClassName?: string;
};

/**
 * A small piece on a 4px slab, for choosing one of a few short things. Selected
 * is the piece's own selection (spec §6): the face stays white, the frame and
 * slab turn lavender, the label takes the action ink and a heavier weight.
 *
 * The choice is made in `onPress`, not on press-in: a drag that leaves the
 * pill must release with no action. The `select` haptic still fires on the
 * press frame, through `Ledge`.
 */
export function Pill({
  children,
  icon,
  onPress,
  selected = false,
  className,
  textClassName,
}: PillProps) {
  // `select-mark` on a pill: the frame and slab turn lavender on the press
  // frame (Ledge `selected`); a pill with an icon pops the icon, its marker.
  // The label is text, and text never overshoots.
  const pop = useMarkerPop(selected);
  return (
    <Ledge
      depth="sm"
      radius="pill"
      onPress={onPress}
      selected={selected}
      haptic={selected ? "none" : "select"}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      // `fit`: pills live in wrapping rows, where a face that grows to fill the
      // piece blows the line up (see `Ledge`). It also keeps a plain badge's
      // face as tall as its pressable neighbours' without padding for the slab.
      fit
      className={className}
      faceClassName="flex-row items-center gap-[6px] px-[14px] py-[8px]"
    >
      {icon ? <Animated.View style={pop}>{icon}</Animated.View> : null}
      <ThemedText
        type="label"
        className={cn(
          selected
            ? cn(FAMILY.action.inkText, "font-gabarito-semi-bold")
            : "text-content-muted dark:text-content-muted-dark",
          textClassName,
        )}
      >
        {children}
      </ThemedText>
    </Ledge>
  );
}
