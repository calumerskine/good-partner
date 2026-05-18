import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { FadeIn } from "../animation";
import { Motion } from "@/constants/motion";
import { Button } from "../ui/button";

type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  background?: React.ReactNode;
};

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  background,
}: ScreenShellProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = insets.bottom + BottomTabInset;

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: theme.background,
        paddingTop: insets.top + 32,
        paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16,
      }}
    >
      {background && (
        <View className="absolute inset-0" pointerEvents="none">
          {background}
        </View>
      )}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          gap: 24,
        }}
      >
        {children}
      </ScrollView>
      <FadeIn delay={Motion.stagger.base * 3}>
        <View
          className="flex flex-col-reverse justify-between gap-3"
          style={{ paddingBottom: bottomPad }}
        >
          {!isFirst && onBack ? (
            <Button onPress={onBack} variant="text">
              Back
            </Button>
          ) : (
            <View />
          )}
          <Button onPress={onNext} variant="primary">
            {nextLabel ?? (isLast ? "Get Started" : "Continue")}
          </Button>
        </View>
      </FadeIn>
    </View>
  );
}
