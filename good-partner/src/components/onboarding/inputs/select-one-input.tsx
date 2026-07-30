import { View } from "react-native";
import { OptionRow } from "./option-row";
import type { OnboardingQuestionOption } from "@/utils/sanity/types/onboarding";

type Props = {
  options: OnboardingQuestionOption[];
  value: string | undefined;
  onChange: (value: string) => void;
};

export function SelectOneInput({ options, value, onChange }: Props) {
  return (
    <View className="gap-2">
      {options.map((option) => (
        <OptionRow
          key={option.value}
          role="radio"
          label={option.label}
          selected={option.value === value}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}
