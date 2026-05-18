import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { BottomTabInset, Spacing } from "@/constants/theme";
import type { StepScreenProps } from "../step-types";
import { useTheme } from "@/hooks/use-theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function WelcomeStepScreen({
  step,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  if (step._type !== "welcomeStep") return null;
  const welcomeStep = step;
  const theme = useTheme();
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };
  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentInsetAdjustmentBehavior="automatic"
      contentInset={insets}
      contentContainerStyle={styles.container}
    >
      <View style={styles.questions}>
        <ThemedText type="subtitle">{welcomeStep.title}</ThemedText>
        <ThemedText type="default">{welcomeStep.subtitle}</ThemedText>
      </View>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}>
            <ThemedText>Back</ThemedText>
          </Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}>
          <ThemedText>Continue</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  container: { padding: Spacing.four, gap: Spacing.four },
  questions: { gap: Spacing.four },
  question: { gap: Spacing.two },
  nav: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.two,
  },
  button: { padding: Spacing.two },
});
