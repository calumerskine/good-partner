import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import { TodayMotion } from "./motion";
import {
  burstPieces,
  burstPose,
  type Piece,
  type PieceHue,
} from "./burst-pose";

const PIECES = burstPieces(24);

/**
 * The burst of Did it (07 §4.9, full form only): 24 pieces, 6 by 10, radius 2, fanned up and right from the stamp's
 * centre, then dropping and fading. Mint face, mint ledge, the accent and white only. Out of the touch path and the
 * screen reader; drawn from the beat's clock.
 */
export function Burst({ t }: { t: SharedValue<number> }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const hues: Record<PieceHue, string> = {
    mintFace: Families.done[scheme].face,
    mintLedge: Families.done[scheme].ledge,
    accent: Colors[scheme].accent,
    // The lab's white pieces stay white in both themes: the neutral family's light face.
    white: Families.neutral.light.face,
  };
  return (
    <>
      {PIECES.map((p, i) => (
        <BurstPiece key={i} piece={p} t={t} color={hues[p.hue]} />
      ))}
    </>
  );
}

function BurstPiece({
  piece,
  t,
  color,
}: {
  piece: Piece;
  t: SharedValue<number>;
  color: string;
}) {
  const style = useAnimatedStyle(() => {
    const p = burstPose(t.get() - TodayMotion.burstAt, piece);
    return {
      opacity: p.opacity,
      transform: [
        { translateX: p.x },
        { translateY: p.y },
        { rotate: `${p.rotate}deg` },
        { scale: p.scale },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: -3,
          top: -5,
          width: 6,
          height: 10,
          borderRadius: 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
