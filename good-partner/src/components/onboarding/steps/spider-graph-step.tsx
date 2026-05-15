import { Pressable, StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StepScreenProps } from "../step-types";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import { SpiderGraph } from "../spider-graph";

function renderDimension(dimension: AppDimension & { answer?: number }) {
  console.log({ dimension });
  return (
    <View key={dimension.id} style={styles.dimension}>
      <ThemedText type="default">{dimension.name}</ThemedText>
      {dimension.answer ? (
        <ThemedText themeColor="textSecondary">{dimension.answer}</ThemedText>
      ) : null}
      {dimension.color ? (
        <View
          style={[
            { backgroundColor: `#${dimension.color}`, width: 50, height: 50 },
          ]}
        />
      ) : null}
    </View>
  );
}

export function SpiderGraphStepScreen({
  step,
  dimensions,
  answers,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  if (step._type !== "spiderGraphStep") return null;
  const s = step;

  const dimensionScores = answers.dimensions as
    | Record<string, number>
    | undefined;
  const dimensionsWithAnswers = dimensions.map((dimension) => ({
    ...dimension,
    answer: dimensionScores?.[dimension.id],
  }));
  const theme = useTheme();
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };

  return (
    <>
      <SpiderGraph
        title={s.title}
        subtitle={s.subtitle}
        dimensions={dimensionsWithAnswers}
        navigation={
          <>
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
          </>
        }
      />
    </>
  );
  // return (
  //   <ScrollView
  //   style={[styles.scrollView, { backgroundColor: theme.background }]}
  //     contentInsetAdjustmentBehavior="automatic"
  //     contentInset={insets}
  //     contentContainerStyle={styles.container}
  //   >
  //     <ThemedText type="subtitle">{s.title}</ThemedText>
  //     {s.subtitle ? <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText> : null}
  //     {/* {dimensionsWithAnswers.map(renderDimension)} */}
  //     <SpiderGraph
  //       title={s.title}
  //       subtitle={s.subtitle}
  //       dimensions={dimensionsWithAnswers}
  //   />
  //     <View style={styles.nav}>
  //       {!isFirst ? (
  //         <Pressable onPress={onBack} style={styles.button}>
  //           <ThemedText>Back</ThemedText>
  //         </Pressable>
  //       ) : (
  //         <View />
  //       )}
  //       <Pressable onPress={onNext} style={styles.button}>
  //         <ThemedText>Continue</ThemedText>
  //       </Pressable>
  //     </View>
  //   </ScrollView>
  // )
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  container: { padding: Spacing.four, gap: Spacing.four },
  dimension: { gap: Spacing.two },
  nav: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.two,
  },
  button: { padding: Spacing.two },
});
