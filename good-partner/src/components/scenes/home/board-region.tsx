import { View } from "react-native";

/**
 * The board: the region one screen below Today, where the week's celebration
 * drops the camera and the program's finale lays out the 4 × 5 board (spec §9).
 *
 * Empty in this build. Nothing goes here yet — Task 16 lays the board out and
 * Task 18's celebrations move the camera to it. The old Programs routes were
 * not moved here: spec §7 removes them (they were unreachable from any screen).
 */
export function BoardRegion() {
  return <View className="flex-1" />;
}
