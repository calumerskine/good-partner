import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { ActionCard } from "@/components/ui/action-card";
import { RulerProgress } from "@/components/ui/ruler-progress";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useAction } from "@/hooks/use-action";
import { useAppConfig, useChrome } from "@/hooks/use-app-config";
import { fill } from "@/utils/fill";
import { tagLabel } from "@/utils/theme/visual-style";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { programCounts } from "@/utils/program/program-length";
import type { Program } from "@/utils/sanity/types/program";
import { weakestTwo } from "@/utils/scoring/weakest";
import { useCallback, useState } from "react";
import { Alert, View } from "react-native";
import type { StepScreenProps } from "../step-types";

/**
 * The last onboarding screen, and the one press that writes `user_programs`.
 *
 * Deliberately near-empty — a label, a sentence, an unmarked rule, one card.
 * The ruler is handed over blank (`currentStep={0}`, accent pointed at muted
 * ink, so the numeral reads a grey `00`) so the first thing Today does is put
 * a mark on an object the user has already held. Nothing is explained; that is
 * the teaching. Don't fill this page.
 */
export function BridgeStepScreen({
  step,
  dimensions,
  answers,
  onBack,
  onComplete,
  isFirst,
  isLast,
}: StepScreenProps) {
  const chrome = useChrome();
  const selectedProgram = answers.selectedProgram as Program | null | undefined;
  const dimensionScores = answers.dimensionScores as
    Record<string, number> | undefined;

  const config = useAppConfig();

  // Day 1's action, via the same helper Today uses — it owns the `action-`
  // prefix strip, and a second copy of that regex is a second thing to keep
  // in step.
  const { data: action } = useAction(
    (selectedProgram
      ? computeCurrentDayInfo(1, selectedProgram).actionId
      : null) ?? undefined,
  );

  const [committing, setCommitting] = useState(false);

  const handleCommit = useCallback(async () => {
    if (committing) return;
    setCommitting(true);
    try {
      await onComplete();
    } catch (e) {
      // `handleComplete` is guarded against a double tap, but only the
      // wizard's own `handleNext` path wraps it in an Alert.
      setCommitting(false);
      Alert.alert(
        chrome.genericError.heading,
        e instanceof Error ? e.message : chrome.genericError.body,
      );
    }
    // Not cleared on success: the wizard unmounts.
  }, [committing, onComplete, chrome.genericError.heading, chrome.genericError.body]);

  // Hooks must run before any early return, or the hook order changes between
  // renders when the step type does.
  if (step._type !== "bridgeStep") return null;

  const weakest = dimensionScores
    ? weakestTwo(dimensionScores, dimensions)[0]
    : undefined;
  const weeks = selectedProgram?.weeks.length ?? 0;
  const days = weeks * 5;
  const minutes = action?.estimatedMinutes ?? 0;

  const vars = {
    dimension: weakest?.name ?? "",
    score: weakest?.score ?? 0,
    program: selectedProgram?.name ?? "",
    days,
    weeks,
    minutes,
    action: action?.title ?? "",
  };

  // Every block below can be missing; the title and the CTA cannot. This is
  // the last thing between the user and the app.
  return (
    <ScreenShell
      onNext={handleCommit}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={fill(step.ctaLabel ?? Copy.bridge.ctaLabel, vars)}
      nextLoading={committing}
      // The commit's haptic, on the press frame with the travel.
      nextHaptic="press"
      controlsConfig={step.controlsConfig}
    >
      {weakest ? (
        <FadeIn>
          <ThemedText
            type="overline"
            className="text-accent dark:text-accent-dark"
          >
            {fill(step.contextLabel ?? Copy.bridge.contextLabel, vars)}
          </ThemedText>
        </FadeIn>
      ) : null}

      <FadeIn delay={Motion.stagger.base}>
        <ThemedText type="display">
          {fill(step.title || Copy.bridge.title, vars)}
        </ThemedText>
      </FadeIn>

      {selectedProgram && days > 0 ? (
        <FadeIn delay={Motion.stagger.base * 2}>
          {/* No `reveal` — the bridge's ruler is static and unmarked. The
              draw belongs to Today. The caption says only what the program
              already knows, so it cannot change under the user while the
              action loads. */}
          <RulerProgress
            currentStep={0}
            totalSteps={days}
            accentToken="contentMuted"
            label={fill(chrome.programLength, programCounts(selectedProgram))}
          />
        </FadeIn>
      ) : null}

      {/* Gated on `action` as well as the scores: the authored sentence ends
          in "day one is {minutes} minutes", and an unresolved action would
          print "0 minutes" — the same wrong-thing-rendered the card below
          refuses to show. */}
      {weakest && selectedProgram && action ? (
        <FadeIn delay={Motion.stagger.base * 3}>
          {/* Same accent-ruled aside as Today's "why this matters". */}
          <View className="gap-2 border-l-2 border-accent dark:border-accent-dark pl-4">
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {step.insightLabel ?? Copy.bridge.insightLabel}
            </ThemedText>
            <ThemedText type="body">
              {fill(step.insight ?? Copy.bridge.insight, vars)}
            </ThemedText>
          </View>
        </FadeIn>
      ) : null}

      {/* Nothing in its place while the action loads — a spinner under a
          commit button would flicker a loading state at the worst moment. The
          missing `footer` is the point: this is tomorrow's card, minus the
          button they haven't earned. */}
      {action ? (
        <FadeIn delay={Motion.stagger.base * 4}>
          <ActionCard
            eyebrow={fill(
              step.actionEyebrow ?? Copy.bridge.actionEyebrow,
              vars,
            )}
            meta={
              action.intensityLevel ? (
                <ThemedText
                  type="overline"
                  className="text-accent dark:text-accent-dark"
                >
                  {tagLabel(config.data?.badgeStyles, action.intensityLevel)}
                </ThemedText>
              ) : null
            }
            title={action.title}
            body={action.description}
            style={action.visualStyle}
          />
        </FadeIn>
      ) : null}
    </ScreenShell>
  );
}
