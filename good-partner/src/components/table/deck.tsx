import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";

type DeckProps = {
  /** Cards still in the stack. Up to four are drawn; none draws nothing. */
  count: number;
  /** The count pill under the stack, "{count} left" already filled. Without it
   *  there is no pill (the quiz's deck does not count). */
  label?: string;
  /** Spoken for the pill: "19 cards left in the deck". */
  accessibilityLabel?: string;
};

/** The reference draws the deck against a 52pt status band; the real band moves it. */
const REFERENCE_STATUS = 52;
/** `.tx .deck`: 150 × 210, 166 above the region's top, 34 past its right edge, turned 9°. */
const W = 150;
const H = 210;
const TOP = -166;
const RIGHT = -34;
/** Each card under the top one sits 3pt left and 3pt down (`.dk`). */
const STEP = 3;
/** The stack's cards stand on a 5pt slab of the wash's ledge. */
const SLAB = 5;
const DRAWN = [3, 2, 1, 0] as const;

/**
 * The program's stack (`deckHTML` in `effects-table.js`): periwinkle card
 * backs with the two-shapes mark, fanned 3pt apart, at the region's top-right
 * edge so most of it is off the table. Where cards are drawn from and thrown
 * back to; at rest for now — the draw is Tasks 22–23.
 *
 * Decoration: it never takes a touch, and only the count is spoken.
 */
export function Deck({ count, label, accessibilityLabel }: DeckProps) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const cards = DRAWN.filter((i) => i < Math.min(4, Math.max(0, count)));
  if (cards.length === 0) return null;

  const [lead, ...rest] = (label ?? "").split("{count}");

  return (
    <View
      pointerEvents="none"
      accessible={label !== undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={label === undefined}
      importantForAccessibility={label === undefined ? "no-hide-descendants" : "yes"}
      style={{
        position: "absolute",
        top: insets.top - REFERENCE_STATUS + TOP,
        right: RIGHT,
        width: W,
        height: H,
        transform: [{ rotate: "9deg" }],
      }}
    >
      {cards.map((i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: W,
            height: H,
            transform: [{ translateX: -STEP * i }, { translateY: STEP * i }],
          }}
        >
          <View
            className="rounded-[22px] bg-action-soft-ledge dark:bg-action-soft-ledge-dark"
            style={{ position: "absolute", top: SLAB, left: 0, width: W, height: H }}
          />
          <View
            className="items-center justify-end rounded-[22px] border-[2px] border-action-soft-ledge bg-action-soft pb-[5px] dark:border-action-soft-ledge-dark dark:bg-action-soft-dark"
            style={{ width: W, height: H }}
          >
            <Icon name="pair" size={24} color={Families.action[scheme].face} />
          </View>
        </View>
      ))}
      {label !== undefined ? (
        <View
          className="flex-row rounded-full border-[2px] border-border-strong bg-card px-[10px] py-[1px] dark:border-border-strong-dark dark:bg-card-dark"
          style={{
            position: "absolute",
            left: 12,
            top: H + 12,
            transform: [{ rotate: "-9deg" }],
          }}
        >
          <ThemedText className="text-[13px] leading-[16px] font-gabarito-medium text-content-muted dark:text-content-muted-dark">
            {lead}
            {rest.length > 0 ? (
              <ThemedText className="text-[13px] leading-[16px] font-gabarito-extra-bold">
                {count}
              </ThemedText>
            ) : null}
            {rest.join(String(count))}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}
