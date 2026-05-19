import { useRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { Button } from "../ui/button";
import { FadeIn } from "@/components/animation";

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

  return (
    <View
      className="flex-1 bg-canvas dark:bg-canvas-dark"
      style={{
        paddingTop: insets.top + 32,
        paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16,
      }}
    >
      {background ? (
        <View style={styles.background} pointerEvents="none">
          {background}
        </View>
      ) : null}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          gap: 24,
        }}
      >
        {children}
      </ScrollView>
      <View
        className="flex flex-col justify-between gap-3"
        style={{ paddingBottom: bottomPad }}
      >
        {animateControls ? (
          <FadeIn visible={showControls} slide={false}>
            <Button onPress={onNext} variant="primary">
              {nextLabel ?? (isLast ? "Get Started" : "Continue")}
            </Button>
            {!isFirst && onBack ? (
              <Button onPress={onBack} variant="text">
                Back
              </Button>
            ) : (
              <View />
            )}
          </FadeIn>
        ) : (
          <>
            <Button onPress={onNext} variant="primary">
              {nextLabel ?? (isLast ? "Get Started" : "Continue")}
            </Button>
            {!isFirst && onBack ? (
              <Button onPress={onBack} variant="text">
                Back
              </Button>
            ) : (
              <View />
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    ...StyleSheet.absoluteFill,
  },
});
