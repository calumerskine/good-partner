import { View } from "react-native";
import { Rise } from "@/components/animation";
import { Sheet } from "@/components/sheet";
import { CardBack } from "@/components/table/card-back";
import { ThemedText } from "@/components/themed-text";
import { DimensionToken } from "./dimension-token";

/** One of the week's five cards, as its small back shows it. */
export type FutureCard = {
  key: string;
  /** The card's dimension, or null for the neutral token. */
  dimensionId: string | null;
  /** Spoken with the minutes: "Presence, 15 min". */
  dimensionName: string;
  /** "15 min"; null when the action has no estimate. */
  minutes: string | null;
};

type FutureWeekSheetProps = {
  open: boolean;
  onClose: () => void;
  /** "Week 3, Taking the lead. Opens on day 11.": the sheet's spoken name. */
  accessibilityLabel: string;
  /** The week's theme: the heading. */
  theme: string;
  /** The week's outcome: the body. Absent leaves it out. */
  outcome?: string | null;
  /** The week's five cards, in day order. */
  cards: FutureCard[];
  /** "The cards turn over on their day." */
  note: string;
};

/**
 * What a week ahead holds (spec §6.6): its theme and outcome, its five cards
 * face down in a row (each with its dimension token and minutes, drawn as one
 * `content-rise` block), and the note that they turn over on their day.
 * Read-only, inside `Sheet`, which owns the scrim, the grabber and the close
 * button (`sheet-open`, `sheet-drag`, `sheet-dismiss`).
 */
export function FutureWeekSheet({
  open,
  onClose,
  accessibilityLabel,
  theme,
  outcome,
  cards,
  note,
}: FutureWeekSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={accessibilityLabel}>
      {/* Clear of the close button the sheet pins to the top right. */}
      <View className="min-h-[44px] justify-center gap-[6px] pr-[56px] pt-[12px]">
        <ThemedText type="heading" accessibilityRole="header">
          {theme}
        </ThemedText>
      </View>
      {outcome ? <ThemedText type="body">{outcome}</ThemedText> : null}
      <Rise>
        <View className="flex-row gap-[8px]">
          {cards.map((card) => (
            <View
              key={card.key}
              accessible
              accessibilityLabel={[card.dimensionName, card.minutes]
                .filter((part): part is string => part !== null && part !== "")
                .join(", ")}
              className="h-[88px] flex-1"
            >
              <CardBack>
                <DimensionToken dimensionId={card.dimensionId} size={28} />
                {card.minutes ? (
                  <ThemedText
                    type="caption"
                    maxFontSizeMultiplier={1.15}
                    numberOfLines={1}
                    className="text-[12px] leading-[16px] text-content-muted dark:text-content-muted-dark"
                  >
                    {card.minutes}
                  </ThemedText>
                ) : null}
              </CardBack>
            </View>
          ))}
        </View>
      </Rise>
      {note ? (
        <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
          {note}
        </ThemedText>
      ) : null}
    </Sheet>
  );
}
