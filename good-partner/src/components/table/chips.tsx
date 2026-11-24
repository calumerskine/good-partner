import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { chipAt, type Point } from "./cascade-pose";

const CURVES = { out: Motion.bezier.out, in: Motion.bezier.in, inOut: Motion.bezier.inOut };
const SIZE = Motion.cascade.chips.size;
/** The ring of ground round a chip (`.tchip`'s 2px canvas shadow). */
const RIM = 2;

/**
 * The cascade's chips (`chipClip` in `effects-table.js`): twelve, in three
 * groups of four, flying from today's tile to the week counter, the streak
 * piece and the days-kept counter, each group arriving together at its
 * `Motion.cascade.chips.arrive`. Dimension face, mint, dimension figure,
 * face. A target that is not on screen (no streak piece yet) gets none.
 */
export function Chips({
  t,
  from,
  targets,
  dimensionId,
}: {
  t: SharedValue<number>;
  /** The tile's centre, in the layer's coordinates. */
  from: Point;
  /** Week, streak, days kept: where each group lands, or null. */
  targets: readonly (Point | null)[];
  dimensionId: string | null;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const { family } = resolveDimension(dimensionId);
  const roles = Families[family][scheme];
  const colours = [roles.face, Families.done[scheme].face, roles.figure ?? roles.ledge, roles.face];
  const rim = Colors[scheme].canvas;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
    >
      {targets.map((to, g) =>
        to
          ? colours.map((c, i) => (
              <Chip
                key={`${g}-${i}`}
                t={t}
                i={i}
                arrive={Motion.cascade.chips.arrive[g] ?? 0}
                from={from}
                to={to}
                colour={c}
                rim={rim}
              />
            ))
          : null,
      )}
    </View>
  );
}

function Chip({
  t,
  i,
  arrive,
  from,
  to,
  colour,
  rim,
}: {
  t: SharedValue<number>;
  i: number;
  arrive: number;
  from: Point;
  to: Point;
  colour: string;
  rim: string;
}) {
  const style = useAnimatedStyle(() => {
    const p = chipAt(t.get(), i, arrive, from, to, Motion.cascade, CURVES);
    return {
      opacity: p.opacity,
      transform: [{ translateX: p.x }, { translateY: p.y }, { scale: p.scale }],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: -SIZE / 2,
          top: -SIZE / 2,
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          backgroundColor: colour,
          borderWidth: RIM,
          borderColor: rim,
        },
        style,
      ]}
    />
  );
}
