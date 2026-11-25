import type { Ref } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CarrySlot } from "@/components/stage/carry";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Motion } from "@/constants/motion";
import { Families } from "@/theme";
import { CardBack } from "./card-back";
import { springAt } from "./deal-pose";

type DeckProps = {
  /** Cards still in the stack. Up to four are drawn; none draws nothing. */
  count: number;
  /** The count pill under the stack, "{count} left" already filled. Without it
   *  there is no pill (the quiz's deck does not count). */
  label?: string;
  /** Spoken for the pill: "19 cards left in the deck". */
  accessibilityLabel?: string;
  /** A 2pt view at the stack's centre: where a dealt card is drawn from. */
  anchorRef?: Ref<View>;
  /** The deal's clock and when its card leaves the stack: the stack gives
   *  (`deal-in`'s deck, `spring.pop`). */
  give?: { t: SharedValue<number>; at: number };
  /** A carry slot over the stack: the chosen program's card is shelved into
   *  it (`table-flow`'s `toBridge`), and comes back out of it on Back. */
  slot?: string;
};

/** The carry slot the chosen program's card is shelved into (`Deck`'s `slot`). */
export const PROGRAM_SLOT = "program-card";

/** A card in the stack, as the dealt card's scale is measured against it. */
export const DECK_CARD = { w: 150, h: 210 } as const;

/** The reference draws the deck against a 52pt status band; the real band moves it. */
const REFERENCE_STATUS = 52;
/** `.tx .deck`: 150 × 210, 166 above the region's top, 34 past its right edge, turned 9°. */
const W = DECK_CARD.w;
const H = DECK_CARD.h;
const TOP = -166;
const RIGHT = -34;
/** Each card under the top one sits 3pt left and 3pt down (`.dk`). */
const STEP = 3;
/** The stack's cards stand on a 5pt slab of the wash's ledge. */
const SLAB = 5;
const DRAWN = [3, 2, 1, 0] as const;

/** Where the deck's top card rests (unturned), in its region's coordinates. */
function deckTop(insetTop: number) {
  // Only ever lower: a status band shorter than the reference's would lift the
  // stack off the screen, and a drawn card would spend its first ~50 ms of
  // flight out of sight.
  return Math.max(0, insetTop - REFERENCE_STATUS) + TOP;
}

/**
 * The deck's box in a full-screen region's coordinates, computed rather than
 * measured: a card can fly to it before the region that holds it mounts.
 */
export function useDeckRect(): { x: number; y: number; w: number; h: number } {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return { x: width - W - RIGHT, y: deckTop(insets.top), w: W, h: H };
}

/**
 * The program's stack (`deckHTML` in `effects-table.js`): periwinkle card
 * backs with the two-shapes mark, fanned 3pt apart, at the region's top-right
 * edge so most of it is off the table. Where cards are drawn from and thrown
 * back to: Today's deal draws from its centre (`anchorRef`) and the stack gives
 * as the card leaves (`give`).
 *
 * Decoration: it never takes a touch, and only the count is spoken.
 */
export function Deck({ count, label, accessibilityLabel, anchorRef, give, slot }: DeckProps) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduceMotion = useReduceMotion();
  const still = useSharedValue(0);
  const clock = give?.t ?? still;
  const at = give?.at ?? Number.POSITIVE_INFINITY;
  // The stack gives as its top card leaves: it jumps by `give` and springs back.
  // A shelved card lands on the stack (`toBridge`: "the deck lands"): it
  // drops in from `land` and settles on `spring.pop`.
  const landed = useSharedValue(1);
  const land = () => {
    landed.set(0);
    landed.set(withSpring(1, Motion.spring.pop));
  };
  const giveStyle = useAnimatedStyle(() => {
    const dt = clock.get() - at;
    const x = dt < 0 ? 1 : springAt(Motion.spring.pop, dt);
    const { x: gx, y: gy } = Motion.deal.deck.give;
    const { x: lx, y: ly } = Motion.deal.deck.land;
    const l = 1 - landed.get();
    return {
      transform: [
        { translateX: gx * (1 - x) + lx * l },
        { translateY: gy * (1 - x) + ly * l },
        { rotate: "9deg" },
      ],
    };
  });
  const cards = DRAWN.filter((i) => i < Math.min(4, Math.max(0, count)));
  if (cards.length === 0) return null;

  const [lead, ...rest] = (label ?? "").split("{count}");
  // The fanned cards; a slot (`slot`) wraps them so a shelved card can land on them.
  const stack = cards.map((i) => (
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
    ));

  return (
    <Animated.View
      pointerEvents="none"
      accessible={label !== undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={label === undefined}
      importantForAccessibility={label === undefined ? "no-hide-descendants" : "yes"}
      style={[
        {
          position: "absolute",
          top: deckTop(insets.top),
          right: RIGHT,
          width: W,
          height: H,
        },
        giveStyle,
      ]}
    >
      {/* The stack's centre, unmoved by its turn: a dealt card starts here. */}
      <View ref={anchorRef} style={{ position: "absolute", left: W / 2 - 1, top: H / 2 - 1, width: 2, height: 2 }} />
      {slot ? (
        <CarrySlot
          name={slot}
          style={StyleSheet.absoluteFill}
          render={() => <CardBack />}
          onShow={reduceMotion ? undefined : land}
        >
          {stack}
        </CarrySlot>
      ) : (
        stack
      )}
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
    </Animated.View>
  );
}
