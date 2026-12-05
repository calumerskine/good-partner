import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import type { Intensity } from "@/types/domain";
import { EFFORT_FILLED, EffortBars } from "./effort-meter";
import { useOnNavy } from "./navy";

export type MetaRowProps = { text: string; intensity: Intensity; intensityLabel: string };

/**
 * An action's meta row (the lab's `metaRow`): "5 min · On your own" and the
 * three bars. The same on the card, the closed card and the done-action sheet.
 * One element: the text is its label, the intensity its value.
 */
export function MetaRow({ text, intensity, intensityLabel }: MetaRowProps) {
  const onNavy = useOnNavy();
  return (
    <View
      accessible
      accessibilityLabel={text}
      accessibilityValue={{ text: intensityLabel }}
      className="flex-row flex-wrap items-center gap-[10px]"
    >
      <ThemedText type="meta">{text}</ThemedText>
      <EffortBars filled={EFFORT_FILLED[intensity]} tone={onNavy ? "navy" : "paper"} />
    </View>
  );
}
