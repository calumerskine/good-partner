import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { MetaRow } from "@/components/ui/meta-row";
import { OnNavyProvider } from "@/components/ui/navy";
import type { Intensity } from "@/types/domain";

/**
 * The card after Not today (`actionCardR1` closed, ledge.css `.restcard`): nothing lost, nothing pressing. One flat
 * card on the navy-2 ground, so it cannot be flipped or pushed until the morning: the title, the closed line, the meta
 * line at 80%. The same in both themes.
 */
export function ClosedCard({
  title,
  line,
  meta,
  intensity,
  intensityLabel,
}: {
  title: string;
  line: string;
  meta: string;
  intensity: Intensity;
  intensityLabel: string;
}) {
  return (
    <OnNavyProvider value>
      <View className="gap-[12px] rounded-[20px] bg-navy-2 p-[20px] dark:bg-navy-2-dark">
        <ThemedText type="subhead">{title}</ThemedText>
        <ThemedText
          type="body"
          className="text-navy-muted dark:text-navy-muted-dark"
        >
          {line}
        </ThemedText>
        <View style={{ opacity: 0.8 }}>
          <MetaRow
            text={meta}
            intensity={intensity}
            intensityLabel={intensityLabel}
          />
        </View>
      </View>
    </OnNavyProvider>
  );
}
