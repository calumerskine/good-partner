import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { Ledge } from "./ledge";
import { SelectMarker } from "./select-mark";

export type PickRowProps = {
  label: string;
  selected: boolean;
  onPress(): void;
  /** `radio`: pick one, a round marker. `check`: pick many, a square one. */
  kind: "radio" | "check";
  disabled?: boolean;
};

/**
 * A selectable option with a marker (the lab's `pick`): the Feedback's
 * options, the ask's offers. `OptionRow`'s shape: a soft neutral piece, 52
 * high at least, the marker then the label; selected, the frame and slab turn
 * lavender and the label takes the action ink. The shape of the marker is the
 * non-colour cue. The choice is made on release; the `select` haptic fires on
 * the press frame, and not on a radio already chosen.
 */
export function PickRow({ label, selected, onPress, kind, disabled = false }: PickRowProps) {
  const round = kind === "radio";
  return (
    <Ledge
      tone="soft"
      family="neutral"
      selected={selected}
      onPress={onPress}
      disabled={disabled}
      haptic={selected && round ? "none" : "select"}
      accessibilityRole={round ? "radio" : "checkbox"}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      faceClassName="min-h-[52px] flex-row items-center gap-[12px] p-[14px]"
    >
      <SelectMarker selected={selected} round={round} />
      <ThemedText type="label" className={cn("flex-1", selected && FAMILY.action.inkText)}>
        {label}
      </ThemedText>
    </Ledge>
  );
}
