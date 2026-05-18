import type { ComponentType } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";
import type { StepScreenProps } from "./step-types";
import type { OnboardingStep } from "@/utils/sanity/types/onboarding";
import { WelcomeStepScreen } from "./steps/welcome-step";
import { QuizStepScreen } from "./steps/quiz-step";
import { DimensionsStepScreen } from "./steps/dimensions-step";
import { AccountCreationStepScreen } from "./steps/account-creation-step";
import { SpiderGraphStepScreen } from "./steps/spider-graph-step";
import { ProgramGenerationStepScreen } from "./steps/program-generation-step";
import { ProgramDisplayStepScreen } from "./steps/program-display-step";
import { CommitmentContractStepScreen } from "./steps/commitment-contract-step";
import { PaywallStepScreen } from "./steps/paywall-step";
import { CompletionStepScreen } from "./steps/completion-step";

function PlaceholderStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">Unknown Step</ThemedText>
      <ThemedText themeColor="textSecondary">
        [Unknown step type: {(step as any)._type}]
      </ThemedText>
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
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.two,
  },
  button: { padding: Spacing.two },
});

const STEP_REGISTRY: Record<
  OnboardingStep["_type"],
  ComponentType<StepScreenProps>
> = {
  welcomeStep: WelcomeStepScreen,
  quizStep: QuizStepScreen,
  dimensionsStep: DimensionsStepScreen,
  accountCreationStep: AccountCreationStepScreen,
  spiderGraphStep: SpiderGraphStepScreen,
  programGenerationStep: ProgramGenerationStepScreen,
  programDisplayStep: ProgramDisplayStepScreen,
  commitmentContractStep: CommitmentContractStepScreen,
  paywallStep: PaywallStepScreen,
  completionStep: CompletionStepScreen,
};

export function getStepComponent(type: string): ComponentType<StepScreenProps> {
  return (
    STEP_REGISTRY[type as OnboardingStep["_type"]] ?? PlaceholderStepScreen
  );
}
