import type { Ref } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A card in the stack, as the dealt card's starting scale is measured against it (`useDeal`). */
export const DECK_CARD = { w: 150, h: 210 } as const;

/** The reference draws the corner against a 52pt status band; a taller real band moves it down. */
const REFERENCE_STATUS = 52;
/** `.r1corner`: 172 by 150, 46 above the region's top and 52 past its right edge, turned −11°, on a 9pt ledge. */
const CORNER = { w: 172, h: 150, top: -46, right: -52, radius: 26, ledge: 9, turn: "-11deg" } as const;

/**
 * Today's corner piece (`todayCornerR1`): a lavender piece cut off by the region's top right corner. It is a
 * decoration, and it is where the day's card is dealt from: `anchorRef` is a 2pt view at its centre, unmoved by its
 * turn, that `useDeal` measures. It never presses, moves or changes, and the screen reader never meets it.
 */
export function Deck({ anchorRef }: { anchorRef?: Ref<View> }) {
  const insets = useSafeAreaInsets();
  const top = Math.max(0, insets.top - REFERENCE_STATUS) + CORNER.top;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        top,
        right: CORNER.right,
        width: CORNER.w,
        height: CORNER.h + CORNER.ledge,
        transform: [{ rotate: CORNER.turn }],
      }}
    >
      <View
        className="bg-action-soft-ledge dark:bg-action-soft-ledge-dark"
        style={{ position: "absolute", top: CORNER.ledge, left: 0, width: CORNER.w, height: CORNER.h, borderRadius: CORNER.radius }}
      />
      <View
        className="bg-action-soft dark:bg-action-soft-dark"
        style={{ width: CORNER.w, height: CORNER.h, borderRadius: CORNER.radius }}
      />
      <View
        ref={anchorRef}
        style={{ position: "absolute", left: CORNER.w / 2 - 1, top: CORNER.h / 2 - 1, width: 2, height: 2 }}
      />
    </View>
  );
}
