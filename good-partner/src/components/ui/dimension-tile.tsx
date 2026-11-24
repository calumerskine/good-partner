import { View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { Icon } from "./icon";

type DimensionTileProps = {
  dimensionId: string;
  /** The tile's side. Radius, figures and glyph all scale from it. */
  size: number;
};

/**
 * A dimension's tile (`dimTile`): its colour as the ground, two figure shapes
 * in its figure colour (a circle breaking the bottom-right corner, a small
 * tilted square top-left), and the glyph on a disc of the ground colour at the
 * centre, which masks the figure behind it. Decoration only: no text, hidden
 * from screen readers.
 */
export function DimensionTile({ dimensionId, size }: DimensionTileProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const { family, glyph } = resolveDimension(dimensionId);
  const roles = Families[family][scheme];
  // The neutral family has no figure of its own: its slab colour stands in.
  const figure = roles.figure ?? roles.ledge;
  const disc = size * 0.46;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn("items-center justify-center overflow-hidden", FAMILY[family].faceBg)}
      style={{ width: size, height: size, borderRadius: size * 0.13 }}
    >
      <View
        style={{
          position: "absolute",
          width: size * 0.74,
          height: size * 0.74,
          right: -size * 0.22,
          bottom: -size * 0.24,
          borderRadius: size,
          backgroundColor: figure,
        }}
      />
      <View
        style={{
          position: "absolute",
          width: size * 0.22,
          height: size * 0.22,
          left: size * 0.12,
          top: size * 0.12,
          borderRadius: size * 0.22 * 0.26,
          backgroundColor: figure,
          transform: [{ rotate: "18deg" }],
        }}
      />
      <View
        className={cn("items-center justify-center", FAMILY[family].faceBg)}
        style={{ width: disc, height: disc, borderRadius: disc / 2 }}
      >
        <Icon name={glyph} size={Math.round(disc * 0.78)} color={roles.on} />
      </View>
    </View>
  );
}
