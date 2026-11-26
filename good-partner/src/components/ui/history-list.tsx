import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Card } from "./card";
import { Section } from "./section";

export type HistoryRow = {
  key: string;
  /** The day-number, for the row that opens its kept-day sheet. */
  day: number;
  /** The day, as the ledger prints it: "07". */
  number: string;
  title: string;
  /** The reflection the user chose, in plain words: "Easy". Never colour-coded. */
  feel: string;
};

type HistoryListProps = {
  /** "Kept so far". */
  label: string;
  rows: HistoryRow[];
};

/**
 * The days kept (`historyV2`): an overline, then a flat card of rows, each a
 * ledger number, the action's title on one line and the chosen reflection,
 * with a 2px rule between rows. Read-only.
 */
export function HistoryList({ label, rows }: HistoryListProps) {
  if (rows.length === 0) return null;
  return (
    <Section label={label}>
      <Card className="px-[18px] py-[6px]">
        {rows.map((row, i) => (
          <View
            key={row.key}
            accessible
            accessibilityLabel={`${row.number}, ${row.title}, ${row.feel}`}
            className={
              i === 0
                ? "flex-row items-center gap-[12px] py-[10px]"
                : "flex-row items-center gap-[12px] border-t-[2px] border-border py-[10px] dark:border-border-dark"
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
            <ThemedText className="text-[13px] leading-[16px] font-gabarito-semi-bold text-content-muted dark:text-content-muted-dark">
              {row.feel}
            </ThemedText>
          </View>
        ))}
      </Card>
    </Section>
  );
}
