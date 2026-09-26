import { Pressable, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { cardClasses } from "@/components/ui/card";

type OptionRowProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** `radio` for select-one, `checkbox` for select-many. */
  role: "radio" | "checkbox";
};

/**
 * One answer in the quiz. Shared by both select inputs — they differ only in
 * how selection is toggled, and in the marker's shape.
 *
 * The box is `cardClasses`; selection takes its border to the accent. The
 * marker carries the same rule at small scale and is the only thing that tells
 * a one-of from a many-of: round for radio, square for checkbox.
 *
 * The label stays `body` whether or not the row is selected, so tapping a row
 * never resizes the text and shifts every row below it.
 */
export function OptionRow({ label, selected, onPress, role }: OptionRowProps) {
  const round = role === "radio";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      className={cn(
        cardClasses(selected),
        "flex-row items-center gap-3 active:opacity-70",
      )}
    >
      <View
        className={cn(
          "h-5 w-5 items-center justify-center border",
          round ? "rounded-pill" : "rounded-sm",
          selected
            ? "border-accent dark:border-accent-dark"
            : "border-border-strong dark:border-border-strong-dark",
          // A checkbox fills solid; a radio keeps its ring and takes a dot, so
          // the two never read as the same control at a glance.
          selected && !round && "bg-accent dark:bg-accent-dark",
        )}
      >
        {selected && round ? (
          <View className="h-2.5 w-2.5 rounded-pill bg-accent dark:bg-accent-dark" />
        ) : null}
      </View>
      <ThemedText type="body" className="flex-1">
        {label}
      </ThemedText>
    </Pressable>
  );
}
