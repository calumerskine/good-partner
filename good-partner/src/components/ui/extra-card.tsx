import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Families } from "@/theme";
import type { ActionTagsData } from "@/utils/action/action-tags";
import { cn } from "@/utils/cn";
import { haptics } from "@/utils/haptics";
import { FAMILY } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { ActionTags } from "./action-tags";
import { DimensionLabel, DimensionToken } from "./dimension-token";
import { Icon } from "./icon";

type ExtraCardProps = {
  dimensionId: string | null;
  /** The dimension's configured name; "" draws none. */
  dimensionName: string;
  title: string;
  body: string;
  tags: ActionTagsData;
  /** "Did it" landed: the spine is mint and the check is in. */
  done: boolean;
  /** Spoken for the check once done: "Did it". */
  doneLabel: string;
  /** The title opens a sheet with the card's why and sources. */
  onOpenWhy: () => void;
  /** Today is busy (spec §6): the title takes no press. */
  disabled: boolean;
  /** The title's hint: "Why this works". */
  whyHint: string;
};

/** The spine's width: the card's only colour, and lesser than the day card's navy. */
const SPINE = 12;

/**
 * An extra from the side deck (spec §4, §6.5): white card stock with a 12 dp
 * spine in the dimension's colour, the token, the title, the body and the tag
 * line. Lesser than the navy day card on purpose, and flat: the card doesn't
 * press — its title opens the why, and its buttons sit under it.
 *
 * Done (`extra-done`, T0): the spine cross-fades to mint and a check fades in
 * on the corner over `duration.base`. No scale, no pop, no plaque, nothing
 * counted; the button's `tap` was the only haptic. Mounted done, it is at rest.
 * Reduce Motion: Snap.
 */
export function ExtraCard({
  dimensionId,
  dimensionName,
  title,
  body,
  tags,
  done,
  doneLabel,
  onOpenWhy,
  disabled,
  whyHint,
}: ExtraCardProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduced = useReduceMotion();
  const { family } = resolveDimension(dimensionId);
  const mint = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    const to = done ? 1 : 0;
    if (mint.get() === to) return;
    mint.set(
      reduced ? to : withTiming(to, { duration: Motion.duration.base, easing: Motion.easing.out }),
    );
  }, [done, reduced, mint]);
  const mintStyle = useAnimatedStyle(() => ({ opacity: mint.get() }));

  return (
    <View className="overflow-hidden rounded-[20px] border-[2px] border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark">
      <View
        pointerEvents="none"
        className={cn("absolute bottom-0 left-0 top-0", FAMILY[family].faceBg)}
        style={{ width: SPINE }}
      />
      <Animated.View
        pointerEvents="none"
        className={cn("absolute bottom-0 left-0 top-0", FAMILY.done.faceBg)}
        style={[{ width: SPINE }, mintStyle]}
      />
      <View className="gap-[10px] py-[18px] pr-[18px]" style={{ paddingLeft: SPINE + 16 }}>
        <View className="flex-row items-center gap-[10px] pr-[32px]">
          <DimensionToken dimensionId={dimensionId} size={28} />
          <DimensionLabel dimensionId={dimensionId} name={dimensionName} />
        </View>
        <Pressable
          accessibilityRole="header"
          accessibilityHint={whyHint}
          accessibilityState={{ disabled }}
          disabled={disabled}
          hitSlop={8}
          onPressIn={() => {
            if (!disabled) haptics.tap();
          }}
          onPress={onOpenWhy}
          className="self-start active:opacity-60"
        >
          <ThemedText type="heading">{title}</ThemedText>
        </Pressable>
        <ThemedText
          type="body"
          accessibilityLabel={`${body}${tags.a11y}`}
          className="text-content-muted dark:text-content-muted-dark"
        >
          {body}
        </ThemedText>
        <ActionTags tags={tags} tone="paper" />
      </View>
      <Animated.View
        accessible={done}
        accessibilityLabel={doneLabel}
        accessibilityElementsHidden={!done}
        importantForAccessibility={done ? "yes" : "no-hide-descendants"}
        pointerEvents="none"
        className="absolute right-[14px] top-[14px] h-[28px] w-[28px] items-center justify-center rounded-full bg-done-face dark:bg-done-face-dark"
        style={mintStyle}
      >
        <Icon name="check" size={16} color={Families.done[scheme].on} />
      </Animated.View>
    </View>
  );
}

export type ExtraWhyProps = {
  title: string;
  dimensionId: string | null;
  dimensionName: string;
  /** "Why it works". */
  whyLabel: string;
  why?: string;
  /** Every citation in full. */
  sources: string[];
};

/**
 * The extra's why, in a sheet (spec §6.5): its title, its dimension, and under
 * "Why it works" the reason and the full citations. The card itself keeps
 * short; this is where the why lives.
 */
export function ExtraWhy({ title, dimensionId, dimensionName, whyLabel, why, sources }: ExtraWhyProps) {
  return (
    <>
      {/* Clear of the close button the sheet pins to the top right. */}
      <View className="min-h-[44px] flex-row items-start gap-[14px] pr-[56px] pt-[12px]">
        <DimensionToken dimensionId={dimensionId} size={44} />
        <View className="flex-1 gap-[4px]">
          <ThemedText type="heading" accessibilityRole="header">
            {title}
          </ThemedText>
          <DimensionLabel dimensionId={dimensionId} name={dimensionName} />
        </View>
      </View>
      {why || sources.length ? (
        <View className="gap-[6px]">
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {whyLabel}
          </ThemedText>
          {why ? <ThemedText type="body">{why}</ThemedText> : null}
          {sources.map((citation) => (
            <ThemedText
              key={citation}
              type="caption"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {citation}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </>
  );
}
