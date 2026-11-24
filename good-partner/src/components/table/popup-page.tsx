import type { Ref } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { DimensionTile } from "@/components/ui/dimension-tile";
import { Icon } from "@/components/ui/icon";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { resolveDimension } from "@/utils/theme/dimension-style";
import {
  doorAngleAt,
  doorsAt,
  figureAt,
  ringAt,
  slabAt,
  sweepAt,
  tileAt,
  tileDropAt,
} from "./week-pose";

const W = Motion.week;
const SP = Motion.spring;
const CURVES = { out: Motion.bezier.out, in: Motion.bezier.in, inOut: Motion.bezier.inOut };

/** The reference's stage: 350 × 200, the lead tile 132 at its centre. */
const STAGE_W = 350;
const STAGE_H = 200;
const TILE = 132;
/** `.door .df` corners on the reference's 132px page. */
const DOOR_RADIUS = 22;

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
/** Light-sweep layers: each figure, then the tile last (and fastest). */
const LAYERS = FIGURES.length + 1;

export type PopupMotion = {
  /** The week's clip clock (`useClip`). */
  t: SharedValue<number>;
  /** The week row's tile centre less this page's tile centre: where the closed page rises from. */
  from: SharedValue<{ dx: number; dy: number }>;
  /** `"hinge"` as specified, or the flat `"drop"` fallback (`Motion.week.style`). */
  style: "hinge" | "drop";
};

type PopupPageProps = {
  /** The program's lead dimension: the tile and the figures' colours. */
  dimensionId: string | null;
  /** The page's width; the reference stages it at 350 and everything scales from it. */
  width: number;
  /** `celebrate-week` playing; without it the page is drawn at rest, open. */
  motion?: PopupMotion;
  /** The lead tile's box, for the week to measure the rise against. */
  tileRef?: Ref<View>;
};

/**
 * The pop-up page of `celebrate-week`: the program's lead tile in the middle
 * and seven paper figures in its colours standing up around it. With
 * `motion`, everything follows the week's clock: the closed mint page rises
 * out of the week's row, its halves hinge open, the tile pops forward on a
 * slab with a ring, the figures stand back to front, one light sweep crosses
 * the layers. Without it — and at the clip's end — it is at rest: the doors
 * gone, the slab and ring faded, the sweep past.
 *
 * Decoration: the heading beside the badge says what it shows.
 */
export function PopupPage({ dimensionId, width, motion, tileRef }: PopupPageProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const roles = Families[resolveDimension(dimensionId).family][scheme];
  const colour: Record<Role, string> = {
    edge: roles.softLedge,
    face: roles.face,
    figure: roles.figure ?? roles.ledge,
  };
  const s = Math.min(1, width / STAGE_W);
  const tile = TILE * s;
  // At rest: the clock parked at the end, so the pieces draw their rest state.
  const restT = useSharedValue<number>(W.end);
  const restFrom = useSharedValue({ dx: 0, dy: 0 });
  const t = motion?.t ?? restT;
  const from = motion?.from ?? restFrom;
  const style = motion?.style ?? "hinge";
  const tileLeft = (STAGE_W * s - tile) / 2;
  const tileTop = (STAGE_H * s - tile) / 2;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="self-center"
      style={{ width: STAGE_W * s, height: STAGE_H * s }}
    >
      {FIGURES.map(([left, top, w, h, shape, role, tilt], i) => (
        <Figure
          key={i}
          t={t}
          i={i}
          stands={style === "hinge"}
          box={{ left: left * s, top: top * s, width: w * s, height: h * s }}
          radius={shape === "sq" ? 18 * s : 999}
          ring={shape === "ring" ? 13 * s : 0}
          colour={colour[role]}
          tilt={tilt}
        />
      ))}
      <View
        ref={tileRef}
        collapsable={false}
        style={{ position: "absolute", left: tileLeft, top: tileTop, width: tile, height: tile }}
      >
        <Slab t={t} size={tile} colour={roles.ledge} />
        <Ring t={t} size={tile} scale={s} colour={colour.figure} />
        <LeadTile t={t} size={tile} drop={style === "drop"} dimensionId={dimensionId} />
      </View>
      {style === "hinge" ? (
        <Doors
          t={t}
          from={from}
          size={tile}
          scale={s}
          box={{ left: tileLeft, top: tileTop }}
          checkColour={Families.done[scheme].on}
        />
      ) : null}
    </View>
  );
}

/** One paper figure, standing up about its bottom edge (`spring-stand`). */
function Figure({
  t,
  i,
  stands,
  box,
  radius,
  ring,
  colour,
  tilt,
}: {
  t: SharedValue<number>;
  i: number;
  stands: boolean;
  box: { left: number; top: number; width: number; height: number };
  radius: number;
  ring: number;
  colour: string;
  tilt: number;
}) {
  const style = useAnimatedStyle(() => {
    const f = figureAt(t.get(), i, W, SP.stand);
    // The flat fallback: they fade in where they stand, nothing turns.
    if (!stands) return { opacity: f.opacity, transform: [{ rotate: `${tilt}deg` }] };
    return {
      opacity: f.opacity,
      transform: [
        { perspective: W.standPerspective },
        { rotateX: `${f.rotateX}deg` },
        { translateX: f.dx },
        { rotate: `${tilt}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          ...box,
          borderRadius: radius,
          overflow: "hidden",
          transformOrigin: "50% 100%",
        },
        style,
      ]}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: radius,
            backgroundColor: ring > 0 ? undefined : colour,
            borderWidth: ring,
            borderColor: colour,
          },
        ]}
      />
      <Sweep t={t} layer={i} width={box.width} />
    </Animated.View>
  );
}

/** One layer's light stripe (`sweep`), clipped by the layer it crosses. */
function Sweep({ t, layer, width }: { t: SharedValue<number>; layer: number; width: number }) {
  const stripe = width * W.sweeps.width;
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: sweepAt(t.get(), layer, LAYERS, W, CURVES) * stripe },
      { skewX: `${W.sweeps.skew}deg` },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      className="bg-navy-ink dark:bg-navy-ink-dark"
      style={[
        { position: "absolute", top: "-10%", bottom: "-10%", left: 0, width: stripe, opacity: W.sweeps.alpha },
        style,
      ]}
    />
  );
}

/** The slab the tile pops forward on: it grows under it and goes. */
function Slab({ t, size, colour }: { t: SharedValue<number>; size: number; colour: string }) {
  const style = useAnimatedStyle(() => {
    const l = slabAt(t.get(), W);
    return { opacity: l.opacity, transform: [{ translateY: l.y }] };
  });
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: size * 0.13, backgroundColor: colour },
        style,
      ]}
    />
  );
}

/** The ring in the tile's figure colour, once, at the pop. */
function Ring({ t, size, scale, colour }: { t: SharedValue<number>; size: number; scale: number; colour: string }) {
  const spread = W.ring.spread * scale;
  const style = useAnimatedStyle(() => {
    const r = ringAt(t.get(), W, CURVES);
    return { opacity: r.opacity, transform: [{ scale: r.scale }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: -spread,
          top: -spread,
          width: size + spread * 2,
          height: size + spread * 2,
          borderRadius: 999,
          borderWidth: W.ring.border,
          borderColor: colour,
        },
        style,
      ]}
    />
  );
}

/** The program's lead tile: revealed by the doors and popped forward, or dropped in (the fallback). */
function LeadTile({
  t,
  size,
  drop,
  dimensionId,
}: {
  t: SharedValue<number>;
  size: number;
  drop: boolean;
  dimensionId: string | null;
}) {
  const style = useAnimatedStyle(() => {
    const p = drop ? tileDropAt(t.get(), W, SP.bounce) : tileAt(t.get(), W, SP.bounce);
    return { opacity: p.opacity, transform: [{ scale: p.scale }] };
  });
  return (
    <Animated.View
      style={[
        { width: size, height: size, borderRadius: size * 0.13, overflow: "hidden", transformOrigin: "50% 100%" },
        style,
      ]}
    >
      <DimensionTile dimensionId={dimensionId ?? ""} size={size} />
      <Sweep t={t} layer={LAYERS - 1} width={size} />
    </Animated.View>
  );
}

/**
 * The closed mint page: two halves over the tile, risen out of the week's row
 * and hinged open from the middle (`spring-hinge`). Each half is a front and a
 * back plane, each with its own perspective, each hidden when it faces away —
 * no shared 3D context, as the reference builds it.
 */
function Doors({
  t,
  from,
  size,
  scale,
  box,
  checkColour,
}: {
  t: SharedValue<number>;
  from: SharedValue<{ dx: number; dy: number }>;
  size: number;
  scale: number;
  box: { left: number; top: number };
  checkColour: string;
}) {
  const style = useAnimatedStyle(() => {
    const d = doorsAt(t.get(), W, SP.bounce, from.get());
    return {
      opacity: d.opacity,
      transform: [{ translateX: d.x }, { translateY: d.y }, { scale: d.scale }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: box.left, top: box.top, width: size, height: size }, style]}
    >
      <Door t={t} side="l" size={size} scale={scale} checkColour={checkColour} />
      <Door t={t} side="r" size={size} scale={scale} checkColour={checkColour} />
    </Animated.View>
  );
}

function Door({
  t,
  side,
  size,
  scale,
  checkColour,
}: {
  t: SharedValue<number>;
  side: "l" | "r";
  size: number;
  scale: number;
  checkColour: string;
}) {
  const left = side === "l";
  const h = size / 2;
  // The back plane turns about the half's own centre to face the other way.
  const cx = left ? h / 2 : -h / 2;
  const sgn = left ? -1 : 1;
  const r = DOOR_RADIUS * scale;
  const check = size * 0.46;
  const origin = left ? "0% 50%" : "100% 50%";
  const radii = left
    ? { borderTopLeftRadius: r, borderBottomLeftRadius: r }
    : { borderTopRightRadius: r, borderBottomRightRadius: r };

  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: W.perspective }, { rotateY: `${sgn * doorAngleAt(t.get(), W, SP.hinge)}deg` }],
  }));
  const back = useAnimatedStyle(() => ({
    transform: [
      { perspective: W.perspective },
      { rotateY: `${sgn * doorAngleAt(t.get(), W, SP.hinge)}deg` },
      { translateX: cx },
      { rotateY: "180deg" },
      { translateX: -cx },
    ],
  }));

  const plane = {
    position: "absolute" as const,
    left: left ? 0 : h,
    top: 0,
    width: h,
    height: size,
    transformOrigin: origin,
    backfaceVisibility: "hidden" as const,
    ...radii,
  };

  return (
    <>
      <Animated.View
        className="border-[2px] border-done-ledge bg-card dark:border-done-ledge-dark dark:bg-card-dark"
        style={[plane, back]}
      />
      <Animated.View
        className="border-[2px] border-done-ledge bg-done-face dark:border-done-ledge-dark dark:bg-done-face-dark"
        style={[plane, left ? { borderRightWidth: 0 } : { borderLeftWidth: 0 }, { overflow: "hidden" }, front]}
      >
        {/* The page's own ledge, inside its bottom edge. */}
        <View
          className="absolute bottom-0 left-0 right-0 bg-done-ledge dark:bg-done-ledge-dark"
          style={{ height: 9 * scale }}
        />
        {/* One check across the seam: each half shows its half of it. */}
        <View
          style={{
            position: "absolute",
            width: check,
            height: check,
            top: (size - check) / 2 - 2,
            left: left ? h - check / 2 - 2 : -check / 2,
          }}
        >
          <Icon name="check" size={check} color={checkColour} />
        </View>
      </Animated.View>
    </>
  );
}

