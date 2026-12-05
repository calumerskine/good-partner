import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { riseAt, tickAt, type MomentShape } from "@/components/table/program-pose";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Motion } from "@/constants/motion";
import { Families } from "@/theme";

/** The lab's `.sseal .tickdot`: a 22 disc holding a 13 check. */
const DOT = 22;
const CHECK = 13;
/** The night ground is the same in both themes, so the mint on it is too. */
const MINT = Families.done.light;

/**
 * The four stages, done (the lab's `stageSealsR1`): what took the board's place on the program moment. Two
 * columns, each a mint tick dot and the stage's theme; on the moment's clock `t` each dot drops in and lands
 * (`tickAt`) and its name rises beside it. One element to a screen reader, said by `label`.
 */
export function StageSeals({
  t,
  shape,
  themes,
  label,
}: {
  t: SharedValue<number>;
  shape: MomentShape;
  themes: string[];
  label: string;
}) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      className="flex-row flex-wrap"
      style={{ rowGap: 10, columnGap: 16 }}
    >
      {themes.map((theme, i) => (
        <Seal key={i} i={i} t={t} shape={shape} theme={theme} />
      ))}
    </View>
  );
}

function Seal({ i, t, shape, theme }: { i: number; t: SharedValue<number>; shape: MomentShape; theme: string }) {
  const dot = useAnimatedStyle(() => {
    const p = tickAt(t.get(), i, shape, Motion.spring.pop);
    return { opacity: p.opacity, transform: [{ scale: p.scale }] };
  });
  const name = useAnimatedStyle(() => {
    const n = shape.names;
    const p = riseAt(t.get(), n.at + n.apart * i, n.ms, n.rise, Motion.bezier.out);
    return { opacity: p.opacity, transform: [{ translateY: p.y }] };
  });
  return (
    // Two to a row: half the width less half the column gap.
    <View className="flex-row items-center gap-[8px]" style={{ width: "47%" }}>
      <Animated.View
        className="items-center justify-center rounded-pill"
        style={[{ width: DOT, height: DOT, backgroundColor: MINT.face }, dot]}
      >
        <Icon name="check" size={CHECK} color={MINT.on} />
      </Animated.View>
      <Animated.View className="shrink" style={name}>
        <ThemedText className="text-[14px] font-gabarito-semi-bold leading-[18px]" numberOfLines={2}>
          {theme}
        </ThemedText>
      </Animated.View>
    </View>
  );
}
