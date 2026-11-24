import { BlurMask, Canvas, RoundedRect } from "@shopify/react-native-skia";
import type { ReactElement } from "react";
import { View } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Radii } from "@/theme";

/** Room around the piece for the blur and the drop to spread into. */
const PAD = 40;

/**
 * The shadow a paper piece casts on the table (`.cshadow` in
 * `effects-table.css`, and the carry's drop shadow in `effects-table.js`).
 * `lift` is how far the piece is off the table, 0..1: as it rises the shadow
 * drops away (6 → 32px), spreads (blur 5 → 25) and fades. Sits behind the piece
 * at the piece's size; takes no touches.
 *
 * `rest` and `peak` are its opacity on the table and fully lifted: a dealt
 * card rests on a shadow (0.16 → 0.07, the defaults); a carried copy has none
 * until it leaves the table (`rest` 0, `peak` 0.28). Dark ground is near black,
 * so the same shadow there is the canvas at about three times the alpha.
 *
 * Skia, not a View: a View's blur filter is Android-only.
 */
export function GroundShadow({
  lift,
  width,
  height,
  radius = Radii.anchor,
  rest = 0.16,
  peak = 0.07,
}: {
  lift: SharedValue<number>;
  width: number;
  height: number;
  radius?: number;
  rest?: number;
  peak?: number;
}): ReactElement {
  const dark = useColorScheme() === "dark";
  const color = dark ? Colors.dark.canvas : Colors.light.navy;
  const gain = dark ? 3 : 1;

  const y = useDerivedValue(() => PAD + 6 + 26 * lift.get());
  const blur = useDerivedValue(() => 5 + 20 * lift.get());
  const opacity = useDerivedValue(() => {
    const a = lift.get();
    return Math.min(0.6, (rest + (peak - rest) * a) * gain);
  });

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: -PAD,
        top: -PAD,
        width: width + PAD * 2,
        height: height + PAD * 2,
      }}
    >
      <Canvas style={{ flex: 1 }}>
        <RoundedRect
          x={PAD}
          y={y}
          width={width}
          height={height}
          r={radius}
          color={color}
          opacity={opacity}
        >
          <BlurMask blur={blur} style="normal" />
        </RoundedRect>
      </Canvas>
    </View>
  );
}
