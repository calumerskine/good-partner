import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "../themed-text";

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
  const bottomPad = insets.bottom + BottomTabInset + 16;

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: theme.background,
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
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
          padding: 24,
          gap: 24,
        }}
      >
        {children}
      </ScrollView>
      <View
        className="flex-row justify-between px-6 pt-2"
        style={{ paddingBottom: bottomPad }}
      >
        {!isFirst && onBack ? (
          <Pressable onPress={onBack}>
            <ThemedText>Back</ThemedText>
          </Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext}>
          <ThemedText>
            {nextLabel ?? (isLast ? "Get Started" : "Continue")}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}
