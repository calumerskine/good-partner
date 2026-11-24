import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { BURST, burstAt, burstPieces, type BurstKind, type BurstPiece, type Point } from "./cascade-pose";

const CURVES = { out: Motion.bezier.out, in: Motion.bezier.in, inOut: Motion.bezier.inOut };

/** The ring figure's stroke (`.bp.ringp`). */
const RING = 4;

/**
 * The day's own figures leaving today's tile (`celebrate-action`'s burst,
 * `burstClip` in `effects-table.js`): one vocabulary per dimension — rings
 * (presence), a fan (expression), straight lines (initiative), a fall and
 * bounce (resilience), a spiral (curiosity), tidy rows (reliability). In the
 * dimension's face and figure colours and mint, from the tile's centre, every
 * piece a function of the cascade's clock. Decoration: no touches, unseen by
 * the screen reader. An unknown dimension throws rings in the neutral colours.
 */
export function FigureBurst({
  t,
  at,
  dimensionId,
}: {
  t: SharedValue<number>;
  /** The tile's centre, in the layer's coordinates. */
  at: Point;
  dimensionId: string | null;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const { family, known } = resolveDimension(dimensionId);
  const kind: BurstKind = (known && dimensionId ? BURST[dimensionId] : undefined) ?? "rings";
  const roles = Families[family][scheme];
  const colours = [roles.face, roles.figure ?? roles.ledge, Families.done[scheme].face];
  // Seeded as the reference: the id's length.
  const pieces = burstPieces(kind, (dimensionId ?? "").length * 977 + 13);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", left: at.x, top: at.y, width: 0, height: 0 }}
    >
      {pieces.map((p, i) => (
        <Figure key={i} t={t} kind={kind} piece={p} colour={colours[p.colour]} />
      ))}
    </View>
  );
}

function Figure({
  t,
  kind,
  piece,
  colour,
}: {
  t: SharedValue<number>;
  kind: BurstKind;
  piece: BurstPiece;
  colour: string;
}) {
  const style = useAnimatedStyle(() => {
    const p = burstAt(kind, piece, t.get(), CURVES);
    return {
      opacity: p.opacity,
      transform: [
        { translateX: p.x },
        { translateY: p.y },
        { rotate: `${p.rotate}deg` },
        { scaleX: p.sx },
        { scaleY: p.sy },
      ],
    };
  });
  const radius =
    piece.shape === "square" ? piece.w * 0.26 : piece.shape === "bolt" ? 3 : piece.w / 2;
  const ring = piece.shape === "ring";
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: -piece.w / 2,
          top: -piece.h / 2,
          width: piece.w,
          height: piece.h,
          borderRadius: piece.shape === "pill" ? piece.w : radius,
          backgroundColor: ring ? "transparent" : colour,
          borderWidth: ring ? RING : 0,
          borderColor: colour,
        },
        style,
      ]}
    />
  );
}
