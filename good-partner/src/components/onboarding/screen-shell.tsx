import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { Button } from "../ui/button";
import { Screen } from "@/components/screen";
import type { ControlsConfig } from "@/utils/sanity/types/onboarding";

type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  nextLoading?: boolean;
  backLabel?: string;
  background?: React.ReactNode;
  controlsConfig?: ControlsConfig;
  /**
   * Screens whose only way forward is an action inside the screen (signing in)
   * opt out of the CTA — otherwise it advances past them.
   */
  showCta?: boolean;
};

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  nextLoading = false,
  backLabel,
  background,
  controlsConfig,
  showCta = true,
}: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = insets.bottom + BottomTabInset;

  const showControls = controlsConfig?.showControls ?? true;
  const showBackBtn = controlsConfig?.showBack === true ? !!onBack : false;
  const ctaLabel = controlsConfig?.ctaLabel ?? nextLabel ?? (isLast ? "Get Started" : "Continue");
  const backBtnLabel = controlsConfig?.backLabel ?? backLabel ?? "Back";

  const controls = showControls ? (
    <>
      {showBackBtn ? (
        <Button onPress={onBack!} variant="text">
          {backBtnLabel}
        </Button>
      ) : (
        <View />
      )}
      {showCta ? (
        <Button onPress={onNext} variant="filled" intent="primary" loading={nextLoading}>
          {ctaLabel}
        </Button>
      ) : null}
    </>
  ) : null;

  const bottomSection = (
    <View
      className={`flex flex-col justify-between gap-3${background ? "" : " bg-canvas dark:bg-canvas-dark"}`}
      style={{
        paddingLeft: insets.left + 24,
        paddingRight: insets.right + 24,
        paddingBottom: bottomPad,
      }}
    >
      {controls}
    </View>
  );

  return (
    <View className={background ? "flex-1" : "flex-1 bg-canvas dark:bg-canvas-dark"}>
      {background ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {background}
        </View>
      ) : null}
      <Screen
        scroll
        style={background ? { backgroundColor: "transparent" } : undefined}
        padding={{ top: 32, x: 24 }}
        contentContainerStyle={{ gap: 24 }}
        edges={["top", "left", "right"]}
      >
        {children}
      </Screen>
      {bottomSection}
    </View>
  );
}
