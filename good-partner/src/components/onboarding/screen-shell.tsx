import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { Button } from "../ui/button";
import { FadeIn } from "@/components/animation";
import { Screen } from "@/components/screen";

type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  background?: React.ReactNode;
  showControls?: boolean;
};

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  background,
  showControls = true,
}: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = insets.bottom + BottomTabInset;
  // Only animate controls if they started hidden — avoids flash-in on screens
  // where controls are always visible.
  const animateControls = useRef(!showControls).current;

  const controls = (
    <>
      <Button onPress={onNext} variant="primary">
        {nextLabel ?? (isLast ? "Get Started" : "Continue")}
      </Button>
      {/* {!isFirst && onBack ? (
        <Button onPress={onBack} variant="text">
          Back
        </Button>
      ) : (
        <View />
      )} */}
    </>
  );

  const bottomSection = (
    <View
      className="flex flex-col justify-between gap-3"
      style={{
        paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16,
        paddingBottom: bottomPad,
      }}
    >
      {controls}
    </View>
  );

  return (
    <View className="flex-1">
      {background ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {background}
        </View>
      ) : null}
      <Screen
        scroll
        style={background ? { backgroundColor: "transparent" } : undefined}
        padding={{ top: 32, x: 16 }}
        contentContainerStyle={{ padding: 16, gap: 24 }}
        edges={["top", "left", "right"]}
      >
        {children}
      </Screen>
      {animateControls ? (
        <FadeIn visible={showControls} slide={false}>
          {bottomSection}
        </FadeIn>
      ) : (
        bottomSection
      )}
    </View>
  );
}
