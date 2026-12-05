import { View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { gaps } from "@/constants/copy-gaps/onboarding";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCopy } from "@/hooks/use-copy";
import { Colors } from "@/theme";
import { DimPicker } from "../dim-picker";
import { StepHead } from "../step-heading";
import type { StepProps } from "../wizard";

/**
 * Step 3 (§4.4; still `intro`): what the questions are for, how long they
 * take, and the six dimensions to learn by picking one. Continue is live from
 * the start.
 */
export function IntroStep({ s, dispatch, dimensions, handsFree }: StepProps) {
  const I = useCopy().onboarding.intro;
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const muted = Colors[scheme].contentMuted;
  return (
    <ScreenShell>
      <StepHead title={I.title} sub={I.body} />
      <View className="flex-row flex-wrap gap-[14px]">
        <View className="flex-row items-center gap-[6px]">
          <Icon name="clock" size={16} color={muted} />
          <ThemedText type="meta">{I.timeChip}</ThemedText>
        </View>
        <View className="flex-row items-center gap-[6px]">
          <Icon name="check" size={16} color={muted} />
          <ThemedText type="meta">{I.noteChip}</ThemedText>
        </View>
      </View>
      <DimPicker
        dimensions={dimensions}
        selected={s.dim}
        onSelect={(id) => dispatch({ type: "dim", id })}
        groupLabel={gaps.intro.dimensionsA11y}
        announce={handsFree}
      />
    </ScreenShell>
  );
}
