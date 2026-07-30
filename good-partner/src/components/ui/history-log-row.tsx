import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/utils/cn";
import type { BadgeStyle } from "@/utils/theme/visual-style";

type HistoryLogRowProps = {
  /** Day number. Zero-padded by the caller so the column aligns. */
  step: string;
  title: string;
  /** Tag value — the reflection recorded for the day. */
  tag?: string | null;
  badgeStyles?: BadgeStyle[];
  className?: string;
};

/**
 * One line of the log: `07 │ Eye contact check-in │ INSIGHTFUL`.
 *
 * A ledger, not a list — mono step number, mono tag, a hairline between rows
 * and no bullets or checkmarks. The record is that the day happened; a row of
 * ticks would just repeat what the ruler already says.
 */
export function HistoryLogRow({
  step,
  title,
  tag,
  badgeStyles,
  className,
}: HistoryLogRowProps) {
  return (
    <View
      className={cn(
        "flex-row items-center gap-4 border-t border-border dark:border-border-dark py-3.5",
        className,
      )}
    >
      <ThemedText
        type="ledgerNumber"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {step}
      </ThemedText>
      <ThemedText type="bodySans" numberOfLines={1} className="flex-1">
        {title}
      </ThemedText>
      <StatusBadge value={tag} styles={badgeStyles} />
    </View>
  );
}
