import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { HUD_ROW, type RegionId, type StageController } from "@/components/stage/stage";
import { IconButton } from "@/components/ui/icon-button";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";

type BoardBackProps = {
  stage: StageController;
  /** The region it belongs to: the board, or wherever a check-in is up. */
  region?: RegionId;
  /** "Back". */
  accessibilityLabel: string;
  onPress: () => void;
};

/**
 * The HUD's top row on the board: the back icon (spec §6.6, "On the board").
 * It fades in over `dur-fast` once the pan down has landed and out over the
 * same as the pan back up starts; Reduce Motion: Snap. Live only while the
 * camera rests on the board. The row floats (`topFloats`): Today, under it for
 * the length of the pan, keeps its own room.
 *
 * A weekly check-in puts the same icon over the region it plays in (spec
 * §6.7): there it leaves the check-in, and fades in as the hand is dealt.
 */
export function BoardBack({ stage, region = "board", accessibilityLabel, onPress }: BoardBackProps) {
  const reduceMotion = useReduceMotion();
  const shown = stage.region === region && stage.leaving === null;
  const opacity = useSharedValue(shown && reduceMotion ? 1 : 0);
  useEffect(() => {
    const to = shown ? 1 : 0;
    cancelAnimation(opacity);
    opacity.set(
      reduceMotion
        ? to
        : withTiming(to, {
            duration: Motion.duration.fast,
            easing: shown ? Motion.easing.out : Motion.easing.in,
          }),
    );
  }, [shown, reduceMotion, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <View
      pointerEvents="box-none"
      className="flex-row items-center px-[20px] pb-[4px] pt-[16px]"
      style={{ height: HUD_ROW }}
    >
      <Animated.View
        pointerEvents={shown ? "auto" : "none"}
        accessibilityElementsHidden={!shown}
        importantForAccessibility={shown ? "auto" : "no-hide-descendants"}
        style={style}
      >
        <IconButton name="back" onPress={onPress} accessibilityLabel={accessibilityLabel} />
      </Animated.View>
    </View>
  );
}
