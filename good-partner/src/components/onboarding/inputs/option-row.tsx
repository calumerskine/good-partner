import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Ledge } from "@/components/ui/ledge";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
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
 * press frame, through `Ledge`, and not at all on a row that is already chosen.
 */
export function OptionRow({ label, selected, onPress, role }: OptionRowProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const round = role === "radio";

  return (
    <Ledge
      selected={selected}
      onPress={onPress}
      haptic={selected ? "none" : "select"}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      faceClassName="flex-row items-center gap-[12px] p-[14px]"
    >
      <View
        className={cn(
          "h-[20px] w-[20px] items-center justify-center border-[2px]",
          round ? "rounded-pill" : "rounded-[6px]",
          selected
            ? "border-action-face bg-action-face dark:border-action-face-dark dark:bg-action-face-dark"
            : "border-border-strong dark:border-border-strong-dark",
        )}
      >
        {selected ? (
          round ? (
            <View
              className="h-[8px] w-[8px] rounded-pill bg-action-on dark:bg-action-on-dark"
            />
          ) : (
            <Icon name="check" size={14} color={Families.action[scheme].on} />
          )
        ) : null}
      </View>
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
