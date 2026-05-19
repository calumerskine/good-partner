import { Pressable, StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import type { OnboardingQuestionOption } from "@/utils/sanity/types/onboarding";

type Props = {
  options: OnboardingQuestionOption[];
  value: string | undefined;
  onChange: (value: string) => void;
};

export function SelectOneInput({ options, value, onChange }: Props) {
  return (
    <View style={styles.container}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          style={styles.option}
          className={
            option.value === value
              ? "bg-canvas-subtle dark:bg-canvas-subtle-dark"
              : "bg-canvas dark:bg-canvas-dark"
          }
        >
          <ThemedText>{option.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  option: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 8,
    borderCurve: "continuous",
  },
});
