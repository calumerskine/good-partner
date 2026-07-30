import { View } from "react-native";
import { OptionRow } from "./option-row";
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
    <View className="gap-2">
      {options.map((option) => (
        <OptionRow
          key={option.value}
          role="checkbox"
          label={option.label}
          selected={value.includes(option.value)}
          onPress={() => toggle(option.value)}
        />
      ))}
    </View>
  );
}
