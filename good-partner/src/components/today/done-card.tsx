import type { ReactNode } from "react";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Families } from "@/theme";
import type { DonePoses } from "./finished-card";

/**
 * The Done card's shape (`doneCardR1`, ledge.css `.donecard`): mint face with its ledge outline, the stamp ring (an
 * ink disc with the check), a meta line over the subhead line, a rule, and a meta foot. Read as one status. `pose`
 * is the beat of Did it: the card's lift and slam, the navy wash that turns mint, the check's drop, the line's rise,
 * the foot's arrival. `over` is drawn over the card (the ring and the burst).
 */
export function DoneShape({
  top,
  line,
  foot,
  pose,
  over,
}: {
  top: string;
  line: string;
  foot: string;
  pose?: DonePoses;
  over?: ReactNode;
}) {
  return (
    <Animated.View
      style={pose?.card}
      accessible
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${top}. ${line}. ${foot}`}
    >
      <View className="gap-[14px] rounded-[20px] border-[2px] border-done-ledge bg-done-face px-[18px] pb-[16px] pt-[18px] dark:border-done-ledge-dark dark:bg-done-face-dark">
        {pose?.navy ? (
          <Animated.View
            pointerEvents="none"
            className="absolute inset-[-2px] rounded-[20px] bg-navy dark:bg-navy-dark"
            style={pose.navy}
          />
        ) : null}
        <Animated.View
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-done-on dark:bg-done-on-dark"
          style={pose?.check}
        >
          <Icon name="check" size={24} color={Families.done.light.face} />
        </Animated.View>
        <Animated.View className="gap-[4px]" style={pose?.line}>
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
        <Animated.View className="gap-[12px]" style={pose?.title}>
          <View className="h-[2px] bg-done-on opacity-[.16] dark:bg-done-on-dark" />
          <ThemedText
            type="meta"
            className="text-done-on opacity-80 dark:text-done-on-dark"
          >
            {foot}
          </ThemedText>
        </Animated.View>
      </View>
      {over}
    </Animated.View>
  );
}
