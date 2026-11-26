import { Pressable, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { Card } from "./card";
import type { HistoryRow } from "./history-list";
import { Icon } from "./icon";
import { Section } from "./section";

/** A kept day in the diary: the log's row, plus what else the day holds. */
export type DiaryRow = HistoryRow & {
  /** The day has a line (spec §6.4): a `note` glyph says so, the text never shows. */
  hasLine: boolean;
  /** An extra card was drawn that day (spec §6.5): "+1 extra" after the word. */
  extra: boolean;
};

type DiaryListProps = {
  /** "The diary". */
  label: string;
  rows: DiaryRow[];
  /** A row opens its day's kept-day sheet. Omit for read-only rows. */
  onPress?: (day: number) => void;
  /** Rows take no press (Today is busy, spec §6): drawn as they are. */
  disabled?: boolean;
  /** "+1 extra". */
  extraLabel: string;
  /** Spoken for a row with a line: "has a line". Never the line itself. */
  noteLabel: string;
  /** Leads each row's spoken label: "Day {day}". */
  dayLabel: string;
};

/**
 * The diary (`historyV2` on the board, spec §6.6): the old "Kept so far" list,
 * newest first. Each row is a ledger number, the action's title on one line
 * and the chosen reflection, with a `note` glyph before it when the day has a
 * line and "+1 extra" after it when an extra was drawn. A row opens the day's
 * kept-day sheet, the only place a line's text is shown.
 */
export function DiaryList({
  label,
  rows,
  onPress,
  disabled = false,
  extraLabel,
  noteLabel,
  dayLabel,
}: DiaryListProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  if (rows.length === 0) return null;
  return (
    <Section label={label}>
      <Card className="px-[18px] py-[6px]">
        {rows.map((row, i) => {
          // Only the parts there are: no stray separator without a reflection.
          const feel = [row.feel, row.extra ? extraLabel : ""]
            .filter((part) => part !== "")
            .join(" · ");
          return (
            <Pressable
              key={row.key}
              accessibilityRole={onPress ? "button" : undefined}
              accessible
              // "Day 7, Phone-free first 10 minutes, insightful, has a line" (spec §8).
              accessibilityLabel={[
                fill(dayLabel, { day: row.day }),
                row.title,
                row.feel,
                row.hasLine ? noteLabel : null,
                row.extra ? extraLabel : null,
              ]
                .filter((part) => part !== null && part !== "")
                .join(", ")}
              disabled={!onPress || disabled}
              onPress={
                onPress
                  ? () => {
                      haptics.tap();
                      onPress(row.day);
                    }
                  : undefined
              }
              className={
                i === 0
                  ? "min-h-[44px] flex-row items-center gap-[12px] py-[10px]"
                  : "min-h-[44px] flex-row items-center gap-[12px] border-t-[2px] border-border py-[10px] dark:border-border-dark"
              }
            >
              <ThemedText
                type="ledgerNumber"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {row.number}
              </ThemedText>
              <ThemedText type="body" numberOfLines={1} className="flex-1">
                {row.title}
              </ThemedText>
              {row.hasLine ? (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Icon
                    name="note"
                    size={16}
                    color={Colors[scheme].contentMuted}
                  />
                </View>
              ) : null}
              {feel !== "" ? (
                <ThemedText className="text-[13px] leading-[16px] font-gabarito-semi-bold text-content-muted dark:text-content-muted-dark">
                  {feel}
                </ThemedText>
              ) : null}
            </Pressable>
          );
        })}
      </Card>
    </Section>
  );
}
