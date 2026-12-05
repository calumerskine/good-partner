import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { ThemedText } from "@/components/themed-text";
import type { EnvelopePose } from "@/components/table/note-pose";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Depth, Families, Radii } from "@/theme";
import { cn } from "@/utils/cn";
import { ledgeClasses } from "@/utils/theme/ledge-state";
import { Icon } from "./icon";

/** The envelope's footprint (§4). */
export const ENVELOPE = { w: 216, h: 142 } as const;

/**
 * The flap (`.envelope::after` / `::before` in `ledge.css`): an
 * outline triangle in the ledge colour, `h` deep, and its face inset `inset`
 * inside it. The top corners follow the envelope's own.
 */
const FLAP = { h: 82, inset: 4 } as const;
/** The seal (`.envseal` in `ledge.css`): a disc `size` across, its top `top` down the envelope, the mark `icon`. */
const DISC = { size: 46, top: 44, icon: 28 } as const;
/** The disc's slab: the app's small press depth, the same as the back icon's. */
const SLAB = Depth.sm;
/** The face's outline and its lit edge (as `Ledge`). */
const EDGE = 2;
const R = Radii.tile;
const W = ENVELOPE.w;

const FLAP_OUTER = `M0,${R} Q0,0 ${R},0 L${W - R},0 Q${W},0 ${W},${R} L${W / 2},${FLAP.h} Z`;
const FLAP_INNER = (() => {
  const i = EDGE + FLAP.inset;
  return `M${i},${R} Q${i},${EDGE} ${R + FLAP.inset},${EDGE} L${W - R - FLAP.inset},${EDGE} Q${W - i},${EDGE} ${W - i},${R} L${W / 2},${FLAP.h - FLAP.inset} Z`;
})();

const DISC_CLASSES = ledgeClasses({ family: "action", tone: "solid", selected: false });

/**
 * The sealed note's envelope (§4): card stock, a darker flap, the label, and
 * the seal — a slab disc, a 46 dp face holding the `pair` mark on a 4 dp slab,
 * in the same material as every pressable piece (`Ledge`). Shared by the note
 * step (the seal, §6.5) and the finale (its return and opening, §6.7).
 *
 * Presentational: it has no clock of its own. Everything comes from `pose`,
 * applied about the envelope's centre: `flap` -1 is open (folded up above the
 * envelope), 1 shut, scaling about its hinge; `disc.press` 0 is up, 1 is the
 * face pressed the full slab depth; `disc.y` lifts the whole disc; `label` is
 * the label's opacity.
 *
 * `scheme`: every colour from that scheme instead of the device's, the card
 * stock and the label included (their classes become styles). The letter's
 * scenes pass `light`: the night ground is the same in both themes, so what
 * lies on it is too. The seal's action colours are the same in both schemes.
 */
export function Envelope({
  pose,
  label,
  scheme: fixed,
}: {
  pose: SharedValue<EnvelopePose>;
  label: string;
  scheme?: "light" | "dark";
}) {
  const device = useColorScheme() === "dark" ? "dark" : "light";
  const scheme = fixed ?? device;
  const colors = Colors[scheme];

  const style = useAnimatedStyle(() => {
    const p = pose.get();
    return {
      opacity: p.opacity,
      transform: [
        { translateX: p.x },
        { translateY: p.y },
        { rotateZ: `${p.rz}deg` },
        { scale: p.scale },
      ],
    };
  });
  const flapStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: pose.get().flap }] }));
  const discStyle = useAnimatedStyle(() => {
    const d = pose.get().disc;
    return { opacity: d.opacity, transform: [{ translateY: d.y }] };
  });
  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pose.get().disc.press * SLAB }],
  }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: pose.get().label }));

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[{ width: ENVELOPE.w, height: ENVELOPE.h }, style]}
    >
      {/* Card stock, flat: the envelope does not press, its seal does. */}
      {fixed ? (
        <View
          className="absolute inset-0 rounded-tile border-[2px]"
          style={{ backgroundColor: colors.card, borderColor: colors.cardLedge }}
        />
      ) : (
        <View className="absolute inset-0 rounded-tile border-[2px] border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark" />
      )}
      <Animated.View
        pointerEvents="none"
        style={[
          { position: "absolute", left: 0, top: 0, width: W, height: FLAP.h, transformOrigin: "top" },
          flapStyle,
        ]}
      >
        <Svg width={W} height={FLAP.h}>
          <Path d={FLAP_OUTER} fill={colors.cardLedge} />
          <Path d={FLAP_INNER} fill={colors.canvas} />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        className="absolute inset-x-0 bottom-[10px] items-center"
        style={labelStyle}
      >
        <ThemedText
          type="overline"
          className="text-center text-content-muted dark:text-content-muted-dark"
          style={fixed ? { color: colors.contentMuted } : undefined}
        >
          {label}
        </ThemedText>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            top: DISC.top,
            left: (W - DISC.size) / 2,
            width: DISC.size,
            height: DISC.size + SLAB,
          },
          discStyle,
        ]}
      >
        <View
          className={DISC_CLASSES.slab}
          style={{
            position: "absolute",
            top: SLAB,
            width: DISC.size,
            height: DISC.size,
            borderRadius: Radii.pill,
          }}
        />
        <Animated.View
          className={cn(DISC_CLASSES.face, DISC_CLASSES.outline, "items-center justify-center")}
          style={[
            { width: DISC.size, height: DISC.size, borderRadius: Radii.pill, borderWidth: EDGE },
            faceStyle,
          ]}
        >
          <View
            className="absolute inset-0 border-lit dark:border-lit-dark"
            style={{ borderTopWidth: EDGE, borderRadius: Radii.pill }}
          />
          <Icon name="pair" size={DISC.icon} color={Families.action[scheme].on} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
