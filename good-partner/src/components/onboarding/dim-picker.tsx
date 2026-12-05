import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform, Pressable, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Families } from "@/theme";
import type { DimensionId } from "@/types/domain";
import { cn } from "@/utils/cn";
import type { Dimension } from "@/utils/sanity/types/app-config";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { ONB } from "./motion";

const TOKEN = 44;
/** How far the picked token sits pressed in: its ledge's depth. */
const PRESS = 4;
const RING = 3;

/**
 * The Intro's six dimensions as pieces that select, and one line about the one
 * picked (the lab's `dimPickerR1`). It asks nothing: it is where the six words
 * are learned. The picked token sits pressed in with a ring and its name in
 * content; the line under the hairline cross-fades. The line's box is as tall
 * as the tallest of the six, measured from all six laid out unseen, so the card
 * never changes height. Nothing moves by itself.
 */
export function DimPicker({
  dimensions,
  selected,
  onSelect,
  groupLabel,
  announce,
}: {
  /** Config order. */
  dimensions: Dimension[];
  selected: DimensionId;
  onSelect(id: DimensionId): void;
  groupLabel: string;
  /** A screen reader is on: iOS has the description announced (Android reads the live region). */
  announce: boolean;
}) {
  const [heights, setHeights] = useState<Record<string, number>>({});
  const tallest = Math.max(0, ...Object.values(heights));
  const current = dimensions.find((d) => d.id === selected) ?? dimensions[0];
  const rows = [dimensions.slice(0, 3), dimensions.slice(3, 6)];

  const pick = (d: Dimension) => {
    onSelect(d.id);
    if (announce && Platform.OS === "ios" && d.id !== selected) {
      AccessibilityInfo.announceForAccessibility(d.description);
    }
  };

  return (
    <View className="gap-[16px] rounded-[20px] bg-card p-[16px] dark:bg-card-dark">
      <View className="gap-[14px]" accessibilityRole="radiogroup" accessibilityLabel={groupLabel}>
        {rows.map((row) => (
          <View key={row.map((d) => d.id).join()} className="flex-row gap-[8px]">
            {row.map((d) => (
              <Pick key={d.id} dimension={d} selected={d.id === current?.id} onPress={() => pick(d)} />
            ))}
          </View>
        ))}
      </View>
      <View className="border-t-2 border-border pt-[16px] dark:border-border-dark" style={{ minHeight: tallest }}>
        {/* The six lines, unseen, for the box's height. */}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 16, opacity: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {dimensions.map((d) => (
            <View
              key={d.id}
              style={{ position: "absolute", left: 0, right: 0 }}
              onLayout={(e) => {
                const h = Math.ceil(e.nativeEvent.layout.height) + 18;
                if (heights[d.id] !== h) setHeights((was) => ({ ...was, [d.id]: h }));
              }}
            >
              <Line dimension={d} />
            </View>
          ))}
        </View>
        {current ? (
          <Animated.View key={current.id} entering={FadeIn.duration(ONB.dimLine)} accessibilityLiveRegion="polite">
            <Line dimension={current} />
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

function Line({ dimension }: { dimension: Dimension }) {
  return (
    <View className="gap-[4px]">
      <ThemedText type="label" className="font-gabarito-bold">
        {dimension.name}
      </ThemedText>
      <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
        {dimension.description}
      </ThemedText>
    </View>
  );
}

/** One token: on its slab, or pressed in with the ring when picked (`Motion.spring.glide`: pressed, not landed). */
function Pick({ dimension, selected, onPress }: { dimension: Dimension; selected: boolean; onPress(): void }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduced = useReduceMotion();
  const { family } = resolveDimension(dimension.id);
  const press = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    press.set(reduced ? (selected ? 1 : 0) : withSpring(selected ? 1 : 0, Motion.spring.glide));
  }, [selected, reduced, press]);
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: press.get() * PRESS }] }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={dimension.name}
      className="flex-1 items-center gap-[8px] pt-[2px]"
    >
      <View style={{ width: TOKEN, height: TOKEN + PRESS }}>
        {/* The slab: the token's ledge, gone under it once pressed in. */}
        <View
          style={{
            position: "absolute",
            top: PRESS,
            width: TOKEN,
            height: TOKEN,
            borderRadius: TOKEN / 2,
            backgroundColor: Families[family][scheme].ledge,
          }}
        />
        <Animated.View style={face}>
          {selected ? (
            <View
              pointerEvents="none"
              className="rounded-full border-content dark:border-content-dark"
              style={{ position: "absolute", top: -2 * RING, left: -2 * RING, right: -2 * RING, bottom: -2 * RING, borderWidth: RING }}
            >
              <View className="flex-1 rounded-full border-card dark:border-card-dark" style={{ borderWidth: RING }} />
            </View>
          ) : null}
          <DimensionToken dimensionId={dimension.id} size={TOKEN} />
        </Animated.View>
      </View>
      <ThemedText
        type="default"
        numberOfLines={1}
        className={cn(
          "text-[14px] leading-[18px]",
          selected
            ? "font-gabarito-extra-bold text-content dark:text-content-dark"
            : "font-gabarito-semi-bold text-content-muted dark:text-content-muted-dark",
        )}
      >
        {dimension.name}
      </ThemedText>
    </Pressable>
  );
}
