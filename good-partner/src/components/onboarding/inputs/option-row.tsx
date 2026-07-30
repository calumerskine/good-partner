import { Pressable, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";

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
 * Selection is marked by the *border* going to ink, not by a fill. A tinted
 * fill on warm paper is barely a shade apart from the canvas, which is what
 * this used to do; a hairline turning solid is unmissable in either scheme
 * and needs no colour to carry it.
 *
 * The marker carries the same rule at small scale — hairline ring → ink — and
 * is the only thing that tells a one-of from a many-of: round for radio,
 * square for checkbox. No glyph: the system has no icon vocabulary, and a tick
 * would be the only one in the app.
 *
 * The label stays `bodySans` whether or not the row is selected. It used to
 * swap to `labelSans` (15/20 against 16/24), so tapping a row resized the text
 * and shifted every row below it by 4px.
 */
export function OptionRow({ label, selected, onPress, role }: OptionRowProps) {
  const round = role === "radio";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      className={cn(
        "flex-row items-center gap-3 rounded-sm border px-4 py-4 active:opacity-70",
        selected
          ? "border-content dark:border-content-dark"
          : "border-border dark:border-border-dark",
      )}
    >
      <View
        className={cn(
          "h-5 w-5 items-center justify-center border",
          round ? "rounded-pill" : "rounded-sm",
          selected
            ? "border-content dark:border-content-dark"
            : "border-border-strong dark:border-border-strong-dark",
          // A checkbox fills solid; a radio keeps its ring and takes a dot, so
          // the two never read as the same control at a glance.
          selected && !round && "bg-content dark:bg-content-dark",
        )}
      >
        {selected && round ? (
          <View className="h-2.5 w-2.5 rounded-pill bg-content dark:bg-content-dark" />
        ) : null}
      </View>
      <ThemedText type="bodySans" className="flex-1">
        {label}
      </ThemedText>
    </Pressable>
  );
}
