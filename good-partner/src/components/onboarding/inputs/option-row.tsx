import { ThemedText } from "@/components/themed-text";
import { Ledge } from "@/components/ui/ledge";
import { SelectMarker } from "@/components/ui/select-mark";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";

type OptionRowProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** `radio` for select-one, `checkbox` for select-many. */
  role: "radio" | "checkbox";
};

/**
 * One answer in the quiz, shared by both select inputs. A white piece on a 6px
 * slab; selected, its frame and slab turn lavender and the piece stays raised
 * (`Ledge` `selected`). The marker carries the choice a second way, so colour
 * is never the only sign: a filled disc with a white dot for a radio, a filled
 * square with a tick for a checkbox, and a heavier label.
 *
 * The choice is made in `onPress`, never on press-in: a drag that leaves the
 * row must release with no action. The `select` haptic still fires on the
 * press frame, through `Ledge`, and not at all on a radio that is already chosen.
 */
export function OptionRow({ label, selected, onPress, role }: OptionRowProps) {
  const round = role === "radio";

  return (
    <Ledge
      selected={selected}
      onPress={onPress}
      // `select` only when the selection changes: re-tapping a chosen radio
      // changes nothing; un-ticking a checkbox does.
      haptic={selected && round ? "none" : "select"}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      faceClassName="flex-row items-center gap-[12px] p-[14px]"
    >
      {/* `select-mark`: the fill on the press frame, the dot or tick pops. */}
      <SelectMarker selected={selected} round={round} />
      {/* The one place a screen asks for a heavier weight: the family class,
          not a weight class. The row grows by a hair when it is chosen. */}
      <ThemedText
        type="body"
        className={cn(
          "flex-1",
          selected && cn(FAMILY.action.inkText, "font-gabarito-semi-bold"),
        )}
      >
        {label}
      </ThemedText>
    </Ledge>
  );
}
