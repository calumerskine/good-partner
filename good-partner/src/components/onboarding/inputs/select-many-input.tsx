import { Pressable, StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import type { OnboardingQuestionOption } from "@/utils/sanity/types/onboarding";

type Props = {
  options: OnboardingQuestionOption[];
  value: string[];
  onChange: (value: string[]) => void;
};

export function SelectManyInput({ options, value, onChange }: Props) {
  function toggle(optionValue: string) {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  }

  return (
    <View style={styles.container}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => toggle(option.value)}
          style={styles.option}
          className={
            value.includes(option.value)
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
