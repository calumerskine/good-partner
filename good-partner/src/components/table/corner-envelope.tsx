import { View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { parkedPose } from "@/components/table/note-pose";
import { Envelope, ENVELOPE } from "@/components/ui/envelope";
import { Motion } from "@/constants/motion";
import { useDeckRect } from "./deck";

const PARK = Motion.note.exchange;
/** The deck's own turn: the envelope's long axis lies along the deck's. */
const DECK_TURN = (9 * Math.PI) / 180;

/**
 * Where the sealed envelope waits, in the region's coordinates: the centre of
 * the program's deck at the table's top-right corner (`useDeckRect`), nudged
 * `nudge` px up the deck's long axis so the stack, landing on it, covers it
 * whole (on its side it is 142 × 216 inside the deck's 150 × 210; the stack's
 * fanned cards add 9 px below). Where `exchangePose` flies it to and where
 * `CornerEnvelope` draws it.
 */
export function useCornerCentre(): { x: number; y: number } {
  const deck = useDeckRect();
  return {
    x: deck.x + deck.w / 2 + Math.sin(DECK_TURN) * PARK.nudge,
    y: deck.y + deck.h / 2 - Math.cos(DECK_TURN) * PARK.nudge,
  };
}

/**
 * The sealed note's envelope, parked in the table's top-right corner where the
 * quiz's deck used to sit (`onboarding-arrivals-lab.html`, the deck's debut):
 * full size, on its side at the deck's 9°, mostly off the screen. It waits
 * there from the scores until the chosen program's deck shelves into the
 * corner and lands on top of it. The wizard draws it under the steps, so a
 * step's deck covers it. Decoration: nothing to press, nothing to say (the
 * note was announced as it was sealed).
 */
export function CornerEnvelope() {
  const centre = useCornerCentre();
  const pose = useSharedValue(parkedPose(PARK));
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        left: centre.x - ENVELOPE.w / 2,
        top: centre.y - ENVELOPE.h / 2,
      }}
    >
      <Envelope pose={pose} label="" />
    </View>
  );
}
