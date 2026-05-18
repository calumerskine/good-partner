import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { SpiderGraph } from "../spider-graph";
import type { StepScreenProps } from "../step-types";
import { ThemedText } from "@/components/themed-text";

export function SpiderGraphStepScreen({
  step,
  dimensions,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "spiderGraphStep") return null;
  const s = step;
  const safeAreaInsets = useSafeAreaInsets();
  const navInset = safeAreaInsets.bottom + BottomTabInset + 8;

  const dimensionScores = answers.dimensions as
    | Record<string, number>
    | undefined;
  const dimensionsWithAnswers = dimensions.map((dimension) => ({
    ...dimension,
    answer: dimensionScores?.[dimension.id],
  }));

  return (
    <SpiderGraph
      title={s.title}
      subtitle={s.subtitle}
      dimensions={dimensionsWithAnswers}
      navInset={navInset}
      navigation={
        <>
          {!isFirst ? (
            <Pressable onPress={onBack}>
              <ThemedText>Back</ThemedText>
            </Pressable>
          ) : (
            <View />
          )}
          <Pressable onPress={onNext}>
            <ThemedText>{isLast ? "Get Started" : "Continue"}</ThemedText>
          </Pressable>
        </>
      }
    />
  );
}
