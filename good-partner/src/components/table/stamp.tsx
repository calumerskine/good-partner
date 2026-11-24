import { useState, type ReactNode, type RefObject } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue } from "react-native-reanimated";
import { GroundShadow } from "@/components/stage/ground-shadow";
import { Icon } from "@/components/ui/icon";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Depth, Families, Radii } from "@/theme";
import { stampPose } from "./stamp-pose";
import type { Stamp } from "./use-stamp";

const SPRINGS = { thud: Motion.spring.thud, pop: Motion.spring.pop };
const CURVES = { out: Motion.bezier.out, in: Motion.bezier.in, inOut: Motion.bezier.inOut };

/** The mint face's check, as the reference's `.mintface span`. */
const CHECK = 40;

/** Where the card's face ends: above its slab. */
const FACE = { position: "absolute", top: 0, left: 0, right: 0, bottom: Depth.card } as const;

/**
 * The day's card under the commit (`mark-done-commit`): the stamp's pose
 * around the dealt card, and what only exists for the commit — the mint face
 * pressed onto the card with its check, the ink ring on the table where it
 * hit, the dashed footprint it leaves when it is tossed, and its shadow
 * separating in the air. Every one a function of the commit's clock.
 *
 * At rest (`stamp.phase` idle) it is just the card: no transform, nothing
 * drawn — the clock may still read where the last commit ended.
 */
export function StampedCard({
  t,
  geom,
  on,
  cardRef,
  children,
}: Pick<Stamp, "t" | "geom"> & {
  /** A commit is under way (`stamp.phase` not idle, motion allowed). */
  on: boolean;
  /** `stamp.card`: measured at the press. */
  cardRef: RefObject<View | null>;
  children: ReactNode;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [size, setSize] = useState({ w: 0, h: 0 });

  const pose = useDerivedValue(() =>
    stampPose(t.get(), Motion.stamp, SPRINGS, CURVES, geom.get()),
  );
  const air = useDerivedValue(() => (on ? pose.get().air : 0));

  const cardStyle = useAnimatedStyle(() => {
    if (!on) return { opacity: 1, transform: [{ perspective: Motion.stamp.perspective }] };
    const p = pose.get();
    return {
      opacity: p.opacity,
      transform: [
        { perspective: Motion.stamp.perspective },
        { translateX: p.x },
        { translateY: p.y },
        { rotateX: `${p.rx}deg` },
        { scaleX: p.sx },
        { scaleY: p.sy },
      ],
    };
  });
  const mintStyle = useAnimatedStyle(() => ({ opacity: on ? pose.get().mint : 0 }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: on ? pose.get().check : 0 }] }));
  const inkStyle = useAnimatedStyle(() => {
    const p = pose.get();
    return { opacity: on ? p.inkOpacity : 0, transform: [{ scale: p.inkScale }] };
  });
  const footStyle = useAnimatedStyle(() => ({ opacity: on ? pose.get().footprint : 0 }));
  // The shadow follows the card across the table, not its arc, shrinking a
  // little and dropping away as the card rises.
  const shadowStyle = useAnimatedStyle(() => {
    const p = pose.get();
    return {
      opacity: on && p.opacity > 0 ? 1 : 0,
      transform: [
        { translateX: p.x },
        { translateY: p.groundY },
        { scaleX: p.sx * (1 - 0.06 * p.air) },
        { scaleY: p.sy * (1 - 0.1 * p.air) },
      ],
    };
  });

  return (
    <View
      ref={cardRef}
      collapsable={false}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((s) => (s.w === width && s.h === height ? s : { w: width, h: height }));
      }}
    >
      {/* The slot, under the card: the footprint and the ink ring. */}
      <Animated.View
        pointerEvents="none"
        style={[FACE, { borderRadius: Radii.anchor }, footStyle]}
        className="border-[2.5px] border-dashed border-border-strong dark:border-border-strong-dark"
      />
      <Animated.View
        pointerEvents="none"
        style={[FACE, { borderRadius: Radii.anchor }, inkStyle]}
        className="border-[4px] border-done-face dark:border-done-face-dark"
      />
      {on && size.w > 0 ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shadowStyle]}>
          <GroundShadow
            lift={air}
            width={size.w}
            height={size.h - Depth.card}
            radius={Radii.sheet}
            rest={Motion.stamp.shadow.rest}
            peak={Motion.stamp.shadow.peak}
          />
        </Animated.View>
      ) : null}
      <Animated.View style={cardStyle}>
        {children}
        {/* The stamp: a mint face pressed onto the card, its check popping. */}
        <Animated.View
          pointerEvents="none"
          style={[FACE, { borderRadius: Radii.sheet }, mintStyle]}
          className="items-center justify-center border-2 border-done-ledge bg-done-face dark:border-done-ledge-dark dark:bg-done-face-dark"
        >
          <Animated.View style={checkStyle}>
            <Icon name="check" size={CHECK} color={Families.done[scheme].on} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
