import type { ViewStyle } from "react-native";
import type { AnimatedStyle } from "react-native-reanimated";
import { DoneShape } from "./done-card";

/**
 * Today resting on a finished program (`finishedCardR1`, 07 §4.12): the Done card's shape for the whole program, the
 * program's name, the last action's line, and how many actions in how many days.
 */
export function FinishedCard({
  program,
  line,
  stats,
  pose,
}: {
  program: string;
  line: string;
  stats: string;
  /** The beat's poses when action 20 has just been done here. */
  pose?: DonePoses;
}) {
  return <DoneShape top={program} line={line} foot={stats} pose={pose} />;
}

export type DonePoses = {
  card?: AnimatedStyle<ViewStyle>;
  check?: AnimatedStyle<ViewStyle>;
  line?: AnimatedStyle<ViewStyle>;
  title?: AnimatedStyle<ViewStyle>;
  /** The face's colour, navy until the slam, then mint. */
  navy?: AnimatedStyle<ViewStyle>;
};
