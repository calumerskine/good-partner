import { View } from "react-native";
import { OptionRow } from "@/components/onboarding/inputs/option-row";
import { ThemedText } from "@/components/themed-text";
import { useStepHeading } from "./step-heading";

/**
 * One question, one plain card (the lab's `questionCardR1`): the title, then
 * its options as radios. No dimension, no colour, no plate: a quiz question
 * never names its dimension. The blind spot is the same card with six options.
 */
export function QuizCard({
  title,
  options,
  picked,
  onPick,
}: {
  title: string;
  options: { value: string; label: string }[];
  picked: string | null;
  onPick(value: string): void;
}) {
  const heading = useStepHeading();
  return (
    <View className="gap-[16px] rounded-[20px] border-2 border-card-ledge bg-card px-[18px] pb-[18px] pt-[22px] dark:border-card-ledge-dark dark:bg-card-dark">
      <ThemedText ref={heading} type="subhead" accessibilityRole="header">
        {title}
      </ThemedText>
      <View className="gap-[10px]" accessibilityRole="radiogroup" accessibilityLabel={title}>
        {options.map((o) => (
          <OptionRow key={o.value} role="radio" label={o.label} selected={picked === o.value} onPress={() => onPick(o.value)} />
        ))}
      </View>
    </View>
  );
}
