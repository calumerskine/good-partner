import { useState } from "react";
import { Text, View } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { Icon } from "./icon";
import { useOnNavy } from "./navy";
import { LETTER, RULE, ruleOffsets } from "./paper-rules";

export type LetterPaperProps = {
  /** The day it was written and the question, over the card. Leave both out where a header above says them (the
   *  Me sheet's `SheetHeader`). */
  date?: string;
  title?: string;
  text: string;
  privacy?: string;
  /** `night` (default): light in both themes, for the night ground. `sheet`: the theme's card, ledge, rules and
   *  ink, as the lab's note card in the Me tab's letter sheet. */
  ground?: "night" | "sheet";
};

/** Complete literals per ground, so Tailwind reads each class. */
const GROUND = {
  night: { card: "border-card-ledge bg-card", rule: "bg-border", ink: "text-content" },
  sheet: {
    card: "border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark",
    rule: "bg-border dark:bg-border-dark",
    ink: "text-content dark:text-content-dark",
  },
} as const;

const BORDER = 2;

/**
 * The letter, opened (the lab's `letterOpenR1`): the day it was written and
 * the question it answered on the ground, then the note card leaning on the
 * table, then who can read it. The paper is light in both themes (the night
 * ground is the same in both, so what lies on it is too): its classes carry no
 * `dark:` pair, unless it lies in a sheet (`ground="sheet"`), where it takes
 * the theme's card as the lab draws it there. Its motion belongs to S7.
 */
export function LetterPaper({ date, title, text, privacy, ground = "night" }: LetterPaperProps) {
  const onNavy = useOnNavy();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [height, setHeight] = useState(0);
  const muted = onNavy ? Colors[scheme].navyMuted : Colors[scheme].contentMuted;
  return (
    <View className="gap-[20px]">
      {date || title ? (
        <View className="gap-[8px]">
          {date ? <ThemedText type="overline">{date}</ThemedText> : null}
          {title ? <ThemedText type="display">{title}</ThemedText> : null}
        </View>
      ) : null}
      <View
        className={GROUND[ground].card}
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
        {/* Clipped to the card's inner curves, as the lab's ruled background is: a rule near an edge stops at it. */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            overflow: "hidden",
            borderTopLeftRadius: 6 - BORDER,
            borderTopRightRadius: 20 - BORDER,
            borderBottomRightRadius: 20 - BORDER,
            borderBottomLeftRadius: 20 - BORDER,
          }}
        >
          {ruleOffsets(height, LETTER.first, LETTER.every).map((y) => (
            <View key={y} className={GROUND[ground].rule} style={{ position: "absolute", left: 0, right: 0, top: y, height: RULE }} />
          ))}
        </View>
        {/* A plain Text: ThemedText would carry the dark ink onto paper that stays light on the night ground. */}
        <Text className={cn(objectType.letter, GROUND[ground].ink)}>{text}</Text>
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
