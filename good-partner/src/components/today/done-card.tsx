import type { RefObject } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import type { BeatPose } from "@/components/table/stamp-pose";
import { Families } from "@/theme";
import type { BeatForm } from "./beat";
import { Burst } from "./burst";
import { spokenJoin } from "@/utils/spoken";

/** The beat as the card draws it: its pose, its clock (the burst) and its form. */
export type DoneBeat = {
  pose: SharedValue<BeatPose>;
  t: SharedValue<number>;
  form: BeatForm;
};

/** The stamp ring's size: the ring and the burst leave from its centre. */
const STAMP = 44;
/** The card's padding: the stamp's centre is this far in from the top left. */
const PAD = { x: 18, y: 18 };

/**
 * The Done card (`doneCardR1`, ledge.css `.donecard`): mint face with its ledge outline, the stamp ring (an ink disc
 * with the check), a meta line over the subhead line, a rule, and a meta foot; read as one status. The finished
 * program's card has the same shape.
 *
 * `beat` plays Did it on it (07 §4.9): the lift and slam, the navy that turns mint at the slam, the check dropping in,
 * the ring and the burst leaving the stamp (full only), the line rising and the foot arriving, all from `beatPose`.
 */
export function DoneShape({
  top,
  line,
  foot,
  beat,
  focusRef,
}: {
  top: string;
  line: string;
  foot: string;
  beat?: DoneBeat | null;
  focusRef?: RefObject<View | null>;
}) {
  const pose = beat?.pose;
  const card = useAnimatedStyle(() => {
    const p = pose?.get();
    return p ? { transform: [{ translateY: p.y }, { scale: p.scale }] } : {};
  });
  const navy = useAnimatedStyle(() => ({
    opacity: pose ? 1 - pose.get().mint : 0,
  }));
  const check = useAnimatedStyle(() => {
    const p = pose?.get();
    return p ? { transform: [{ scale: p.check }] } : {};
  });
  const lineStyle = useAnimatedStyle(() => {
    const p = pose?.get();
    return p
      ? { opacity: p.lineOpacity, transform: [{ translateY: p.lineY }] }
      : {};
  });
  const title = useAnimatedStyle(() => {
    const p = pose?.get();
    return p ? { opacity: p.titleOpacity } : {};
  });
  const ring = useAnimatedStyle(() => {
    const p = pose?.get();
    return p
      ? { opacity: p.ringOpacity, transform: [{ scale: p.ringScale }] }
      : { opacity: 0 };
  });
  return (
    <Animated.View
      ref={focusRef}
      style={card}
      accessible
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
      accessibilityLabel={spokenJoin([top, line, foot])}
    >
      <View className="gap-[14px] overflow-hidden rounded-[20px] border-[2px] border-done-ledge bg-done-face px-[18px] pb-[16px] pt-[18px] dark:border-done-ledge-dark dark:bg-done-face-dark">
        <Animated.View
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-done-on dark:bg-done-on-dark"
          style={check}
        >
          <Icon name="check" size={24} color={Families.done.light.face} />
        </Animated.View>
        <Animated.View className="gap-[4px]" style={lineStyle}>
          <ThemedText
            type="meta"
            className="text-done-on opacity-80 dark:text-done-on-dark"
          >
            {top}
          </ThemedText>
          <ThemedText
            type="subhead"
            className="text-done-on dark:text-done-on-dark"
          >
            {line}
          </ThemedText>
        </Animated.View>
        <Animated.View className="gap-[12px]" style={title}>
          <View className="h-[2px] bg-done-on opacity-[.16] dark:bg-done-on-dark" />
          <ThemedText
            type="meta"
            className="text-done-on opacity-80 dark:text-done-on-dark"
          >
            {foot}
          </ThemedText>
        </Animated.View>
        {beat ? (
          <Animated.View
            pointerEvents="none"
            className="absolute bottom-0 left-0 right-0 top-0 bg-navy dark:bg-navy-dark"
            style={navy}
          />
        ) : null}
      </View>
      {beat?.form === "full" ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: "absolute",
            left: PAD.x + STAMP / 2,
            top: PAD.y + STAMP / 2,
          }}
        >
          <Animated.View
            className="border-done-ledge dark:border-done-ledge-dark"
            style={[
              {
                position: "absolute",
                width: STAMP,
                height: STAMP,
                left: -STAMP / 2,
                top: -STAMP / 2,
                borderRadius: STAMP / 2,
                borderWidth: 3,
              },
              ring,
            ]}
          />
          <Burst t={beat.t} />
        </View>
      ) : null}
    </Animated.View>
  );
}

/** The day's Done card: "Done", the completion's line, the action's title. */
export function DoneCard({
  status,
  line,
  title,
  beat,
  focusRef,
}: {
  status: string;
  line: string;
  title: string;
  beat?: DoneBeat | null;
  focusRef?: RefObject<View | null>;
}) {
  return (
    <DoneShape
      top={status}
      line={line}
      foot={title}
      beat={beat}
      focusRef={focusRef}
    />
  );
}
