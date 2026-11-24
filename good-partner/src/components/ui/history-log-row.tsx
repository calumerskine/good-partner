import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";

type HistoryLogRowProps = {
  /** Day number. Zero-padded by the caller so the column aligns. */
  step: string;
  title: string;
  /** Tag value — the reflection recorded for the day. */
  tag?: string | null;
  className?: string;
};

/**
 * One line of the log: `07 │ Eye contact check-in │ Insightful`.
 *
 * A ledger, not a list — step number, tag, a hairline between rows
 * and no bullets or checkmarks. The record is that the day happened; a row of
 * ticks would just repeat what the ruler already says.
 */
export function HistoryLogRow({
  step,
  title,
  tag,
  className,
}: HistoryLogRowProps) {
  return (
    <View
      className={cn(
        "flex-row items-center gap-4 border-t border-border dark:border-border-dark py-4",
        className,
      )}
    >
      <ThemedText
        type="ledgerNumber"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {step}
      </ThemedText>
      <ThemedText type="body" numberOfLines={1} className="flex-1">
        {title}
      </ThemedText>
      {tag ? (
        <ThemedText
          type="overline"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {tag}
        </ThemedText>
      ) : null}
    </View>
  );
}
