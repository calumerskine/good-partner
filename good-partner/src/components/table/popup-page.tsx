import { View } from "react-native";
import { DimensionTile } from "@/components/ui/dimension-tile";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { resolveDimension } from "@/utils/theme/dimension-style";

type PopupPageProps = {
  /** The program's lead dimension: the tile and the figures' colours. */
  dimensionId: string | null;
  /** The page's width; the reference stages it at 350 and everything scales from it. */
  width: number;
};

/** The reference's stage: 350 × 200, the lead tile 132 at its centre. */
const W = 350;
const H = 200;
const TILE = 132;

type Shape = "disc" | "sq" | "ring" | "pill";
type Role = "edge" | "face" | "figure";

/**
 * `FIGS_WEEK` in `effects-table.js`, back to front: left, top, width, height,
 * shape, colour role, tilt. Paper figures that stand up behind the tile.
 */
const FIGURES: readonly [number, number, number, number, Shape, Role, number][] = [
  [14, 40, 116, 116, "disc", "edge", 0],
  [262, 2, 70, 70, "sq", "face", 14],
  [252, 100, 84, 84, "ring", "figure", 0],
  [2, 150, 104, 34, "pill", "figure", -8],
  [122, -6, 40, 40, "disc", "face", 0],
  [-6, 4, 56, 56, "sq", "figure", -10],
  [302, 150, 46, 46, "disc", "edge", 0],
];

/**
 * The pop-up page of `celebrate-week`, open: the program's lead tile in the
 * middle and seven paper figures in its colours standing up around it. At
 * rest — the doors have hinged open and gone, the slab and ring under the tile
 * have faded, the light sweep has crossed. Task 25 raises it out of the week's
 * row, hinges the doors, stands the figures and runs the sweep.
 *
 * Decoration: the heading beside the badge says what it shows.
 */
export function PopupPage({ dimensionId, width }: PopupPageProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const roles = Families[resolveDimension(dimensionId).family][scheme];
  const colour: Record<Role, string> = {
    edge: roles.softLedge,
    face: roles.face,
    figure: roles.figure ?? roles.ledge,
  };
  const s = Math.min(1, width / W);
  const tile = TILE * s;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="self-center"
      style={{ width: W * s, height: H * s }}
    >
      {FIGURES.map(([left, top, w, h, shape, role, tilt], i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            left: left * s,
            top: top * s,
            width: w * s,
            height: h * s,
            borderRadius: shape === "sq" ? 18 * s : 999,
            backgroundColor: shape === "ring" ? undefined : colour[role],
            borderWidth: shape === "ring" ? 13 * s : 0,
            borderColor: colour[role],
            transform: [{ rotate: `${tilt}deg` }],
          }}
        />
      ))}
      <View
        style={{
          position: "absolute",
          left: (W * s - tile) / 2,
          top: (H * s - tile) / 2,
        }}
      >
        <DimensionTile dimensionId={dimensionId ?? ""} size={tile} />
      </View>
    </View>
  );
}
