import { View } from "react-native";
import { Rise } from "@/components/animation";
import { Sheet } from "@/components/sheet";
import { CardBack } from "@/components/table/card-back";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { DimensionToken } from "./dimension-token";
import { Icon } from "./icon";

/** One of the week's five cards, as its small back shows it. */
export type FutureCard = {
  key: string;
  /** The card's dimension, or null for the neutral token. */
  dimensionId: string | null;
  /** Spoken with the minutes: "Presence, 15 min". */
  dimensionName: string;
  /** "15 min"; null when the action has no estimate. */
  minutes: string | null;
  /**
   * How the card lies: `down` for a day still ahead; face up (`today`, kept or
   * not, and `kept` for a day before it) once its day has come.
   */
  face: "down" | "today" | "kept";
  /** The action's title, shown on today's card only; a kept day is a check. "" while it loads. */
  title: string;
  /** Spoken for a face-up card: "Day 3, kept"; today's card adds its title. */
  dayLabel: string;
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
 * What a week holds (spec §6.6): its theme and outcome, and its five cards in
 * a row, drawn as one `content-rise` block. A day still ahead lies face down
 * (its dimension token and minutes); today's card and the days before it are
 * turned over — a kept day is card stock with a mint check and nothing else;
 * today's is card stock with the token and the title, and a lavender edge.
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
          {cards.map((card) =>
            card.face === "down" ? (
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
            ) : (
              <FaceUpCard key={card.key} card={card} />
            ),
          )}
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

/**
 * A small card turned over: white card stock. Kept: one mint check in the
 * middle, nothing else. Today: the dimension token and the title in up to
 * three lines, the card's edge in lavender.
 */
function FaceUpCard({ card }: { card: FutureCard }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  if (card.face === "kept") {
    return (
      <View
        accessible
        accessibilityLabel={card.dayLabel}
        className="h-[88px] flex-1 items-center justify-center rounded-[12px] border-[2px] border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark"
      >
        <View className="h-[28px] w-[28px] items-center justify-center rounded-full bg-done-face dark:bg-done-face-dark">
          <Icon name="check" size={16} color={Families.done[scheme].on} />
        </View>
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityLabel={[card.dayLabel, card.title].filter(Boolean).join(", ")}
      className="h-[88px] flex-1 items-center justify-center gap-[6px] rounded-[12px] border-[2px] border-action-face bg-card px-[4px] dark:border-action-face-dark dark:bg-card-dark"
    >
      <DimensionToken dimensionId={card.dimensionId} size={28} />
      <ThemedText
        type="caption"
        maxFontSizeMultiplier={1.15}
        numberOfLines={3}
        className="text-center text-[11px] leading-[14px]"
      >
        {card.title}
      </ThemedText>
    </View>
  );
}
