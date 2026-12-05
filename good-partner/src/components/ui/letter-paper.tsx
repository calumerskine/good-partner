import { useState } from "react";
import { Text, View } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { Icon } from "./icon";
import { useOnNavy } from "./navy";
import { LETTER, RULE, ruleOffsets } from "./paper-rules";

export type LetterPaperProps = { date: string; title: string; text: string; privacy?: string };

const BORDER = 2;

/**
 * The letter, opened (the lab's `letterOpenR1`): the day it was written and
 * the question it answered on the ground, then the note card leaning on the
 * table, then who can read it. The paper is light in both themes (the night
 * ground is the same in both, so what lies on it is too): its classes carry no
 * `dark:` pair. Its motion belongs to S7.
 */
export function LetterPaper({ date, title, text, privacy }: LetterPaperProps) {
  const onNavy = useOnNavy();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [height, setHeight] = useState(0);
  const muted = onNavy ? Colors[scheme].navyMuted : Colors[scheme].contentMuted;
  return (
    <View className="gap-[20px]">
      <View className="gap-[8px]">
        <ThemedText type="overline">{date}</ThemedText>
        <ThemedText type="display">{title}</ThemedText>
      </View>
      <View
        className="border-card-ledge bg-card"
        style={{
          borderWidth: BORDER,
          borderTopLeftRadius: 6,
          borderTopRightRadius: 20,
          borderBottomRightRadius: 20,
          borderBottomLeftRadius: 20,
          paddingTop: 22,
          paddingHorizontal: 20,
          paddingBottom: 26,
          minHeight: 184,
          transform: [{ rotate: "-1.2deg" }],
        }}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height - BORDER * 2)}
      >
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
          {ruleOffsets(height, LETTER.first, LETTER.every).map((y) => (
            <View key={y} className="bg-border" style={{ position: "absolute", left: 0, right: 0, top: y, height: RULE }} />
          ))}
        </View>
        {/* A plain Text: ThemedText would carry the dark ink onto paper that stays light. */}
        <Text className={cn(objectType.letter, "text-content")}>{text}</Text>
      </View>
      {privacy ? (
        <View className="flex-row items-center gap-[6px] px-[4px]">
          <Icon name="lock" size={14} color={muted} />
          <ThemedText type="meta" className="shrink">
            {privacy}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}
